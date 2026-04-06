// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title PredictMeAMM
 * @notice Anime-themed prediction market with constant-product AMM on Base.
 *         Anyone can create a market by depositing initial liquidity.
 *         Users buy/sell outcome shares; prices shift with demand.
 *         Winning share-holders claim proportional payout after resolution.
 */
contract PredictMeAMM is ReentrancyGuard {

    // ─── Constants ────────────────────────────────────────────────────────────
    uint256 public constant MIN_LIQUIDITY   = 0.001 ether;
    uint256 public constant MIN_BET         = 0.0001 ether;
    uint256 public constant MAX_BET         = 1 ether;
    uint256 public constant MIN_DEADLINE    = 2 hours;
    uint256 public constant MAX_DEADLINE    = 90 days;
    uint256 public constant RESOLUTION_WINDOW = 7 days;
    uint256 public constant CREATOR_FEE_BPS = 200;   // 2 %
    uint256 public constant PLATFORM_FEE_BPS = 50;   // 0.5 %
    uint8   public constant MAX_OUTCOMES    = 5;

    // ─── Storage ──────────────────────────────────────────────────────────────
    address public owner;
    address public feeCollector;
    address public oracle;

    uint256 public marketCount;

    struct Market {
        uint256 id;
        string  title;
        string  description;
        string[] outcomes;          // 2-5 outcome labels
        address creator;
        uint256 createdAt;
        uint256 deadline;
        bool    resolved;
        uint8   winningOutcome;
        uint256 totalTraded;        // cumulative ETH volume
        string  themeCharacter;     // e.g. "naruto"
        bool    creatorFeeClaimed;
        // reserves stored separately: reserves[marketId][outcomeIdx]
    }

    struct Position {
        uint8   outcomeIndex;
        uint256 shares;             // 1e18 units
        uint256 averageEntryPrice;  // in basis points (0-10000 = 0-100%)
        bool    claimed;
    }

    mapping(uint256 => Market)                          public markets;
    mapping(uint256 => mapping(uint8 => uint256))       public reserves;   // marketId → outcomeIdx → ETH reserve
    mapping(address => mapping(uint256 => Position[]))  public positions;  // user → marketId → positions

    // ─── Events ───────────────────────────────────────────────────────────────
    event MarketCreated(uint256 indexed id, address indexed creator, string title, string themeCharacter);
    event SharesBought(uint256 indexed marketId, address indexed buyer, uint8 outcomeIndex, uint256 shares, uint256 ethSpent, uint256 newPrice);
    event SharesSold(uint256 indexed marketId, address indexed seller, uint8 outcomeIndex, uint256 sharesSold, uint256 ethReceived, uint256 newPrice);
    event MarketResolved(uint256 indexed marketId, uint8 winningOutcome);
    event WinningsClaimed(uint256 indexed marketId, address indexed winner, uint256 ethClaimed);
    event CreatorFeeClaimed(uint256 indexed marketId, address indexed creator, uint256 amount);

    // ─── Constructor ──────────────────────────────────────────────────────────
    constructor(address _feeCollector) {
        owner = msg.sender;
        feeCollector = _feeCollector;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    // ─── Create Market ────────────────────────────────────────────────────────
    function createMarket(
        string calldata title,
        string calldata description,
        string[] calldata outcomes,
        uint256 deadline,
        string calldata themeCharacter
    ) external payable nonReentrant returns (uint256) {
        require(bytes(title).length > 0 && bytes(title).length <= 100, "Title 1-100 chars");
        require(outcomes.length >= 2 && outcomes.length <= MAX_OUTCOMES, "2-5 outcomes");
        require(deadline >= block.timestamp + MIN_DEADLINE, "Deadline too soon");
        require(deadline <= block.timestamp + MAX_DEADLINE, "Deadline too far");
        require(msg.value >= MIN_LIQUIDITY, "Min 0.001 ETH liquidity");

        uint256 id = ++marketCount;
        Market storage m = markets[id];
        m.id             = id;
        m.title          = title;
        m.description    = description;
        m.creator        = msg.sender;
        m.createdAt      = block.timestamp;
        m.deadline       = deadline;
        m.themeCharacter = themeCharacter;
        m.resolved       = false;

        // copy outcomes
        for (uint8 i = 0; i < outcomes.length; i++) {
            m.outcomes.push(outcomes[i]);
        }

        // split initial liquidity equally across outcomes
        uint256 perOutcome = msg.value / outcomes.length;
        for (uint8 i = 0; i < outcomes.length; i++) {
            reserves[id][i] = perOutcome;
        }

        emit MarketCreated(id, msg.sender, title, themeCharacter);
        return id;
    }

    // ─── Buy Shares ───────────────────────────────────────────────────────────
    function buyShares(
        uint256 marketId,
        uint8   outcomeIndex,
        uint256 minSharesOut
    ) external payable nonReentrant {
        Market storage m = markets[marketId];
        require(m.id != 0, "Market not found");
        require(!m.resolved, "Market resolved");
        require(block.timestamp < m.deadline, "Betting closed");
        require(outcomeIndex < m.outcomes.length, "Invalid outcome");
        require(msg.value >= MIN_BET, "Below min bet");
        require(msg.value <= MAX_BET, "Above max bet");

        // platform fee
        uint256 platformFee = (msg.value * PLATFORM_FEE_BPS) / 10000;
        uint256 netEth      = msg.value - platformFee;

        // AMM: calculate shares
        uint256 oldReserve = reserves[marketId][outcomeIndex];
        uint256 totalReserve = _totalReserves(marketId, m.outcomes.length);

        // shares = netEth / current_price  where price = reserve[X] / total
        // = netEth * total / reserve[X]
        uint256 shares = (netEth * totalReserve) / oldReserve;
        require(shares >= minSharesOut, "Slippage too high");

        // update reserve
        reserves[marketId][outcomeIndex] = oldReserve + netEth;
        m.totalTraded += msg.value;

        // current price in bps after trade
        uint256 newTotal   = _totalReserves(marketId, m.outcomes.length);
        uint256 newPriceBps = (reserves[marketId][outcomeIndex] * 10000) / newTotal;

        // store position
        positions[msg.sender][marketId].push(Position({
            outcomeIndex:      outcomeIndex,
            shares:            shares,
            averageEntryPrice: newPriceBps,
            claimed:           false
        }));

        // send platform fee
        if (platformFee > 0) {
            (bool ok,) = feeCollector.call{value: platformFee}("");
            require(ok, "Fee transfer failed");
        }

        emit SharesBought(marketId, msg.sender, outcomeIndex, shares, msg.value, newPriceBps);
    }

    // ─── Sell Shares ──────────────────────────────────────────────────────────
    function sellShares(
        uint256 marketId,
        uint8   outcomeIndex,
        uint256 sharesToSell,
        uint256 minEthOut
    ) external nonReentrant {
        Market storage m = markets[marketId];
        require(m.id != 0, "Market not found");
        require(!m.resolved, "Market resolved");
        require(block.timestamp < m.deadline, "Betting closed");
        require(sharesToSell > 0, "Zero shares");

        // verify user has enough shares
        uint256 userShares = _getUserShares(msg.sender, marketId, outcomeIndex);
        require(userShares >= sharesToSell, "Not enough shares");

        uint256 totalReserve = _totalReserves(marketId, m.outcomes.length);
        uint256 oldReserve   = reserves[marketId][outcomeIndex];

        // ETH value = sharesToSell * price = sharesToSell * reserve[X] / total
        uint256 grossEth = (sharesToSell * oldReserve) / totalReserve;
        uint256 platformFee = (grossEth * PLATFORM_FEE_BPS) / 10000;
        uint256 netEth = grossEth - platformFee;
        require(netEth >= minEthOut, "Slippage too high");

        // update reserve
        reserves[marketId][outcomeIndex] = oldReserve - grossEth;
        m.totalTraded += grossEth;

        // reduce shares from positions (FIFO)
        _reduceShares(msg.sender, marketId, outcomeIndex, sharesToSell);

        uint256 newTotal = _totalReserves(marketId, m.outcomes.length);
        uint256 newPriceBps = newTotal > 0
            ? (reserves[marketId][outcomeIndex] * 10000) / newTotal
            : 0;

        // send platform fee
        if (platformFee > 0) {
            (bool feeOk,) = feeCollector.call{value: platformFee}("");
            require(feeOk, "Fee transfer failed");
        }
        (bool ok,) = msg.sender.call{value: netEth}("");
        require(ok, "Transfer failed");

        emit SharesSold(marketId, msg.sender, outcomeIndex, sharesToSell, netEth, newPriceBps);
    }

    // ─── Resolve Market ───────────────────────────────────────────────────────
    function resolveMarket(uint256 marketId, uint8 winningOutcomeIndex) external {
        Market storage m = markets[marketId];
        require(m.id != 0, "Market not found");
        require(!m.resolved, "Already resolved");
        require(block.timestamp >= m.deadline, "Too early");
        require(block.timestamp <= m.deadline + RESOLUTION_WINDOW, "Resolution window passed");
        require(msg.sender == m.creator || msg.sender == oracle, "Not authorized");
        require(winningOutcomeIndex < m.outcomes.length, "Invalid outcome");

        m.resolved       = true;
        m.winningOutcome = winningOutcomeIndex;

        emit MarketResolved(marketId, winningOutcomeIndex);
    }

    // ─── Claim Winnings ───────────────────────────────────────────────────────
    function claimWinnings(uint256 marketId) external nonReentrant {
        Market storage m = markets[marketId];
        require(m.resolved, "Not resolved");

        uint256 totalPool       = _totalReserves(marketId, m.outcomes.length);
        uint256 winningReserve  = reserves[marketId][m.winningOutcome];
        require(winningReserve > 0, "Empty winning pool");

        // sum user's winning shares
        uint256 userWinShares = 0;
        Position[] storage userPos = positions[msg.sender][marketId];
        for (uint256 i = 0; i < userPos.length; i++) {
            if (userPos[i].outcomeIndex == m.winningOutcome && !userPos[i].claimed) {
                userWinShares += userPos[i].shares;
                userPos[i].claimed = true;
            }
        }
        require(userWinShares > 0, "No winning shares");

        // payout = (userShares / winningReserve) * totalPool * (1 - creatorFee)
        uint256 grossPayout = (userWinShares * totalPool) / winningReserve;
        uint256 creatorFee  = (grossPayout * CREATOR_FEE_BPS) / 10000;
        uint256 netPayout   = grossPayout - creatorFee;

        (bool ok,) = msg.sender.call{value: netPayout}("");
        require(ok, "Transfer failed");

        emit WinningsClaimed(marketId, msg.sender, netPayout);
    }

    // ─── Claim Creator Fee ────────────────────────────────────────────────────
    function claimCreatorFee(uint256 marketId) external nonReentrant {
        Market storage m = markets[marketId];
        require(m.resolved, "Not resolved");
        require(msg.sender == m.creator, "Not creator");
        require(!m.creatorFeeClaimed, "Already claimed");

        m.creatorFeeClaimed = true;
        uint256 totalPool  = _totalReserves(marketId, m.outcomes.length);
        uint256 fee        = (totalPool * CREATOR_FEE_BPS) / 10000;

        (bool ok,) = msg.sender.call{value: fee}("");
        require(ok, "Transfer failed");

        emit CreatorFeeClaimed(marketId, msg.sender, fee);
    }

    // ─── Views ────────────────────────────────────────────────────────────────
    function getCurrentPrice(uint256 marketId, uint8 outcomeIndex) external view returns (uint256) {
        Market storage m = markets[marketId];
        require(m.id != 0, "Market not found");
        uint256 total = _totalReserves(marketId, m.outcomes.length);
        if (total == 0) return 0;
        return (reserves[marketId][outcomeIndex] * 100) / total;
    }

    function getMarketDetails(uint256 marketId) external view returns (
        string memory title,
        string memory description,
        string[] memory outcomes,
        address creator,
        uint256 deadline,
        bool resolved,
        uint8 winningOutcome,
        uint256 totalTraded,
        string memory themeCharacter,
        uint256[] memory reserveList
    ) {
        Market storage m = markets[marketId];
        require(m.id != 0, "Market not found");
        uint256 n = m.outcomes.length;
        uint256[] memory r = new uint256[](n);
        for (uint8 i = 0; i < n; i++) r[i] = reserves[marketId][i];
        return (m.title, m.description, m.outcomes, m.creator, m.deadline,
                m.resolved, m.winningOutcome, m.totalTraded, m.themeCharacter, r);
    }

    function getUserPositions(address user, uint256 marketId) external view returns (Position[] memory) {
        return positions[user][marketId];
    }

    function getUserPortfolio(address user) external view returns (
        uint256 totalInvested,
        uint256 marketsCreated
    ) {
        for (uint256 i = 1; i <= marketCount; i++) {
            if (markets[i].creator == user) marketsCreated++;
        }
        // totalInvested approximate from positions (shares * entryPrice / 10000)
        for (uint256 i = 1; i <= marketCount; i++) {
            Position[] storage ps = positions[user][i];
            for (uint256 j = 0; j < ps.length; j++) {
                totalInvested += (ps[j].shares * ps[j].averageEntryPrice) / 10000;
            }
        }
    }

    function getAllMarkets() external view returns (uint256[] memory) {
        uint256[] memory ids = new uint256[](marketCount);
        for (uint256 i = 0; i < marketCount; i++) ids[i] = i + 1;
        return ids;
    }

    function getMarketReserves(uint256 marketId) external view returns (uint256[] memory) {
        uint256 n = markets[marketId].outcomes.length;
        uint256[] memory r = new uint256[](n);
        for (uint8 i = 0; i < n; i++) r[i] = reserves[marketId][i];
        return r;
    }

    // ─── Admin ────────────────────────────────────────────────────────────────
    function setOracle(address _oracle) external onlyOwner { oracle = _oracle; }
    function setFeeCollector(address _fc) external onlyOwner { feeCollector = _fc; }
    function transferOwnership(address newOwner) external onlyOwner { owner = newOwner; }

    // ─── Internal ─────────────────────────────────────────────────────────────
    function _totalReserves(uint256 marketId, uint256 n) internal view returns (uint256 total) {
        for (uint8 i = 0; i < n; i++) total += reserves[marketId][i];
    }

    function _getUserShares(address user, uint256 marketId, uint8 outcomeIndex) internal view returns (uint256 total) {
        Position[] storage ps = positions[user][marketId];
        for (uint256 i = 0; i < ps.length; i++) {
            if (ps[i].outcomeIndex == outcomeIndex && !ps[i].claimed) total += ps[i].shares;
        }
    }

    function _reduceShares(address user, uint256 marketId, uint8 outcomeIndex, uint256 amount) internal {
        Position[] storage ps = positions[user][marketId];
        uint256 remaining = amount;
        for (uint256 i = 0; i < ps.length && remaining > 0; i++) {
            if (ps[i].outcomeIndex == outcomeIndex && !ps[i].claimed) {
                if (ps[i].shares <= remaining) {
                    remaining -= ps[i].shares;
                    ps[i].shares = 0;
                } else {
                    ps[i].shares -= remaining;
                    remaining = 0;
                }
            }
        }
    }
}
