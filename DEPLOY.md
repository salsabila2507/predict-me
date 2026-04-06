# Deploy Guide — Predict Me If You Can

## Prerequisites
- Foundry installed (forge, cast)
- Base mainnet ETH for gas (~$5-10 worth)
- Private key of your wallet

## Steps

### 1. Setup env
```bash
cd predict-me
cp .env.example .env
# Edit .env — paste your private key (no 0x prefix)
```

### 2. Build & test
```bash
export PATH="$HOME/.foundry/bin:$PATH"
forge build
forge test
```

### 3. Deploy to Base mainnet
```bash
forge script script/Deploy.s.sol \
  --rpc-url https://mainnet.base.org \
  --broadcast \
  --verify \
  --etherscan-api-key $BASESCAN_API_KEY
```

Or without verification:
```bash
forge script script/Deploy.s.sol \
  --rpc-url https://mainnet.base.org \
  --broadcast
```

### 4. Update frontend
After deployment, copy the contract address from the output and update:
```
frontend/src/web/lib/contract.ts
→ CONTRACT_ADDRESS = '0xYOUR_DEPLOYED_ADDRESS'
```

### 5. Run frontend
```bash
cd frontend
bun dev
```

## Chainlink Price Feeds (Base Mainnet)
- ETH/USD: 0x71041dddad3595F9CEd3DcCFBe3D1F4b0a16Bb70
- BTC/USD: 0xCCADC697c55bbB68dc5bCdf8d3CBe83CdD4E071E

More feeds: https://docs.chain.link/data-feeds/price-feeds/addresses?network=base

## Admin Functions
As admin (0xdAA4f80C7cDfAf5eeA1CA960b00803b3c806ae76) you can:
- Resolve politics/sports markets: `resolveAdmin(marketId, outcome)` where outcome=1 for optionA wins, 2 for optionB wins
- Cancel a market: `cancelMarket(marketId)`
- Update fee: `setFeeBps(200)` (200 = 2%)

Use cast to call admin functions:
```bash
# Resolve market 3, option 1 wins
cast send $CONTRACT_ADDRESS "resolveAdmin(uint256,uint8)" 3 1 \
  --rpc-url https://mainnet.base.org \
  --private-key $PRIVATE_KEY
```
