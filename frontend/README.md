# Predict Me — Onchain Prediction Market

A mini app for Base where users can bet on real-world outcomes using onchain prediction markets.

## Stack

- **Frontend**: React + Vite + TypeScript
- **Styling**: Tailwind CSS v4
- **Web3**: wagmi + viem (Base Sepolia)
- **Backend API**: Hono on Cloudflare Workers
- **Smart Contract**: Solidity, deployed on Base Sepolia

## Contract

- **Address**: `0x6ce733DE3D531fa12309F3103A415D43a279623A`
- **Network**: Base Sepolia (chainId 84532)

## Deploy to Vercel

> **Note**: This project uses `@cloudflare/vite-plugin` for the API layer. For Vercel deployment, only the **frontend** is deployed as a static site. The API proxy runs on Cloudflare Workers separately.

### Frontend (Vercel)

1. Connect this repo to Vercel
2. Set **Root Directory** to `frontend`
3. **Build Command**: `bun run build`
4. **Output Directory**: `dist`
5. **Install Command**: `bun install`

### Environment Variables (Vercel)

```
VITE_CONTRACT_ADDRESS=0x6ce733DE3D531fa12309F3103A415D43a279623A
VITE_CHAIN_ID=84532
```

### API (Cloudflare Workers)

Deploy the worker separately:

```bash
cd frontend
bun install
bunx wrangler deploy
```

## Local Dev

```bash
cd frontend
bun install
bun dev
```

## Smart Contract

```bash
# Install Foundry
curl -L https://foundry.paradigm.xyz | bash
foundryup

# Build
forge build

# Test
forge test

# Deploy
forge script script/Deploy.s.sol --rpc-url <RPC_URL> --private-key <PRIVATE_KEY> --broadcast
```
