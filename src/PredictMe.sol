// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface AggregatorV3Interface {
    function latestRoundData()
        external
        view
        returns (
            uint80 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        );
}

/**
 * @title PredictMe
 * @notice Prediction market on Base. Crypto markets auto-resolve via Chainlink.
 *         Politics/sports markets resolved by admin.
 */
contract PredictMe {
    // ─────────────────────────────────────────────
    //  Types
    // ─────────────────────────────────────────────
    enum Category { CRYPTO, POLITICS, SPORTS, OTHER }
    enum Status   { OPEN, CLOSED, RESOLVED, CANCELLED }

    struct Market {
        uint256 id;
        address creator;
        string  question;
        string  optionA;       // e.g. "Yes" / "Higher"
        string  optionB;       // e.g. "No"  / "Lower"
        Category category;
        Status   status;

        // Crypto-specific
        address priceFeed;     // Chainlink feed address (0x0 if not crypto)
        int256  targetPrice;   // Target price to compare against
        bool    resolveAbove;  // true = resolves A if price >= target

        // Timing
        uint256 bettingDeadline;  // no more bets after this
        uint256 resolutionTime;   // when to resolve

        // Pool
        uint256 poolA;
        uint256 poolB;
        uint8   outcome;       // 1=A wins, 2=B wins, 0=unresolved

        uint256 createdAt;
    }

    struct Bet {
        uint8   option;   // 1 or 2
        uint256 amount;
        bool    claimed;
    }

    // ─────────────────────────────────────────────
    //  State
    // ─────────────────────────────────────────────
    address public admin;
    uint256 public feeBps = 200; // 2%
    uint256 public marketCount;

    mapping(uint256 => Market) public markets;
    // marketId => user => Bet
    mapping(uint256 => mapping(address => Bet)) public bets;

    uint256 public constant MIN_BET = 0.0001 ether;
    uint256 public constant MIN_DURATION = 1 hours;

    // ─────────────────────────────────────────────
    //  Events
    // ─────────────────────────────────────────────
    event MarketCreated(uint256 indexed id, address creator, string question, Category category);
    event BetPlaced(uint256 indexed marketId, address indexed user, uint8 option, uint256 amount);
    event MarketResolved(uint256 indexed marketId, uint8 outcome);
    event Claimed(uint256 indexed marketId, address indexed user, uint256 amount);
    event MarketCancelled(uint256 indexed marketId);

    // ─────────────────────────────────────────────
    //  Constructor
    // ─────────────────────────────────────────────
    constructor(address _admin) {
        admin = _admin;
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Not admin");
        _;
    }

    // ─────────────────────────────────────────────
    //  Create Market
    // ─────────────────────────────────────────────
    function createMarket(
        string calldata question,
        string calldata optionA,
        string calldata optionB,
        Category category,
        uint256 bettingDeadline,
        uint256 resolutionTime,
        address priceFeed,
        int256  targetPrice,
        bool    resolveAbove
    ) external returns (uint256) {
        require(bettingDeadline > block.timestamp + MIN_DURATION, "Deadline too soon");
        require(resolutionTime >= bettingDeadline, "Resolution before deadline");
        require(bytes(question).length > 0, "Empty question");

        if (category == Category.CRYPTO) {
            require(priceFeed != address(0), "Need price feed for crypto");
        }

        uint256 id = ++marketCount;
        markets[id] = Market({
            id: id,
            creator: msg.sender,
            question: question,
            optionA: optionA,
            optionB: optionB,
            category: category,
            status: Status.OPEN,
            priceFeed: priceFeed,
            targetPrice: targetPrice,
            resolveAbove: resolveAbove,
            bettingDeadline: bettingDeadline,
            resolutionTime: resolutionTime,
            poolA: 0,
            poolB: 0,
            outcome: 0,
            createdAt: block.timestamp
        });

        emit MarketCreated(id, msg.sender, question, category);
        return id;
    }

    // ─────────────────────────────────────────────
    //  Place Bet
    // ─────────────────────────────────────────────
    function placeBet(uint256 marketId, uint8 option) external payable {
        Market storage m = markets[marketId];
        require(m.id != 0, "Market not found");
        require(m.status == Status.OPEN, "Market not open");
        require(block.timestamp < m.bettingDeadline, "Betting closed");
        require(option == 1 || option == 2, "Invalid option");
        require(msg.value >= MIN_BET, "Bet too small");
        require(bets[marketId][msg.sender].amount == 0, "Already bet");

        bets[marketId][msg.sender] = Bet({
            option: option,
            amount: msg.value,
            claimed: false
        });

        if (option == 1) {
            m.poolA += msg.value;
        } else {
            m.poolB += msg.value;
        }

        emit BetPlaced(marketId, msg.sender, option, msg.value);
    }

    // ─────────────────────────────────────────────
    //  Resolve — Crypto (anyone can call after resolutionTime)
    // ─────────────────────────────────────────────
    function resolveCrypto(uint256 marketId) external {
        Market storage m = markets[marketId];
        require(m.id != 0, "Market not found");
        require(m.category == Category.CRYPTO, "Not a crypto market");
        require(m.status == Status.OPEN, "Already resolved");
        require(block.timestamp >= m.resolutionTime, "Too early");
        require(m.priceFeed != address(0), "No price feed");

        (, int256 price,,,) = AggregatorV3Interface(m.priceFeed).latestRoundData();

        uint8 outcome;
        if (m.resolveAbove) {
            outcome = price >= m.targetPrice ? 1 : 2;
        } else {
            outcome = price < m.targetPrice ? 1 : 2;
        }

        _resolve(m, outcome);
    }

    // ─────────────────────────────────────────────
    //  Resolve — Admin (politics, sports, other)
    // ─────────────────────────────────────────────
    function resolveAdmin(uint256 marketId, uint8 outcome) external onlyAdmin {
        Market storage m = markets[marketId];
        require(m.id != 0, "Market not found");
        require(m.status == Status.OPEN, "Already resolved");
        require(outcome == 1 || outcome == 2, "Invalid outcome");

        _resolve(m, outcome);
    }

    function _resolve(Market storage m, uint8 outcome) internal {
        m.status = Status.RESOLVED;
        m.outcome = outcome;
        emit MarketResolved(m.id, outcome);
    }

    // ─────────────────────────────────────────────
    //  Claim Winnings
    // ─────────────────────────────────────────────
    function claim(uint256 marketId) external {
        Market storage m = markets[marketId];
        require(m.status == Status.RESOLVED, "Not resolved");

        Bet storage b = bets[marketId][msg.sender];
        require(b.amount > 0, "No bet");
        require(!b.claimed, "Already claimed");
        require(b.option == m.outcome, "You lost");

        b.claimed = true;

        uint256 totalPool = m.poolA + m.poolB;
        uint256 winningPool = m.outcome == 1 ? m.poolA : m.poolB;

        // payout proportional to share of winning pool
        uint256 grossPayout = (b.amount * totalPool) / winningPool;
        uint256 fee = (grossPayout * feeBps) / 10000;
        uint256 payout = grossPayout - fee;

        // send fee to admin
        (bool feeOk,) = admin.call{value: fee}("");
        require(feeOk, "Fee transfer failed");

        (bool ok,) = msg.sender.call{value: payout}("");
        require(ok, "Transfer failed");

        emit Claimed(marketId, msg.sender, payout);
    }

    // ─────────────────────────────────────────────
    //  Cancel Market (admin only — full refund)
    // ─────────────────────────────────────────────
    function cancelMarket(uint256 marketId) external onlyAdmin {
        Market storage m = markets[marketId];
        require(m.status == Status.OPEN, "Cannot cancel");
        m.status = Status.CANCELLED;
        emit MarketCancelled(marketId);
    }

    function refund(uint256 marketId) external {
        Market storage m = markets[marketId];
        require(m.status == Status.CANCELLED, "Not cancelled");

        Bet storage b = bets[marketId][msg.sender];
        require(b.amount > 0 && !b.claimed, "Nothing to refund");

        b.claimed = true;
        (bool ok,) = msg.sender.call{value: b.amount}("");
        require(ok, "Refund failed");
    }

    // ─────────────────────────────────────────────
    //  Views
    // ─────────────────────────────────────────────
    function getMarket(uint256 marketId) external view returns (Market memory) {
        return markets[marketId];
    }

    function getBet(uint256 marketId, address user) external view returns (Bet memory) {
        return bets[marketId][user];
    }

    function getMarkets(uint256 from, uint256 to) external view returns (Market[] memory) {
        require(to <= marketCount && from >= 1 && from <= to, "Invalid range");
        Market[] memory result = new Market[](to - from + 1);
        for (uint256 i = from; i <= to; i++) {
            result[i - from] = markets[i];
        }
        return result;
    }

    // ─────────────────────────────────────────────
    //  Admin
    // ─────────────────────────────────────────────
    function setAdmin(address newAdmin) external onlyAdmin {
        admin = newAdmin;
    }

    function setFeeBps(uint256 newFee) external onlyAdmin {
        require(newFee <= 500, "Max 5%");
        feeBps = newFee;
    }
}
