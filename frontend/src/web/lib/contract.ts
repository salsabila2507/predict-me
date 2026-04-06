// ─── Contract addresses per network ───────────────────────────────────────────
export const CONTRACTS: Record<'mainnet' | 'testnet', `0x${string}`> = {
  mainnet: '0x0000000000000000000000000000000000000000', // update after mainnet deploy
  testnet: '0x0000000000000000000000000000000000000000', // update after testnet deploy
};

export const CONTRACT_ABI = [
  {
    name: 'createMarket',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'question', type: 'string' },
      { name: 'optionA', type: 'string' },
      { name: 'optionB', type: 'string' },
      { name: 'category', type: 'uint8' },
      { name: 'bettingDeadline', type: 'uint256' },
      { name: 'resolutionTime', type: 'uint256' },
      { name: 'priceFeed', type: 'address' },
      { name: 'targetPrice', type: 'int256' },
      { name: 'resolveAbove', type: 'bool' },
    ],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    name: 'placeBet',
    type: 'function',
    stateMutability: 'payable',
    inputs: [
      { name: 'marketId', type: 'uint256' },
      { name: 'option', type: 'uint8' },
    ],
    outputs: [],
  },
  {
    name: 'resolveCrypto',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'marketId', type: 'uint256' }],
    outputs: [],
  },
  {
    name: 'claim',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'marketId', type: 'uint256' }],
    outputs: [],
  },
  {
    name: 'getMarket',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'marketId', type: 'uint256' }],
    outputs: [
      {
        name: '',
        type: 'tuple',
        components: [
          { name: 'id', type: 'uint256' },
          { name: 'creator', type: 'address' },
          { name: 'question', type: 'string' },
          { name: 'optionA', type: 'string' },
          { name: 'optionB', type: 'string' },
          { name: 'category', type: 'uint8' },
          { name: 'status', type: 'uint8' },
          { name: 'priceFeed', type: 'address' },
          { name: 'targetPrice', type: 'int256' },
          { name: 'resolveAbove', type: 'bool' },
          { name: 'bettingDeadline', type: 'uint256' },
          { name: 'resolutionTime', type: 'uint256' },
          { name: 'poolA', type: 'uint256' },
          { name: 'poolB', type: 'uint256' },
          { name: 'outcome', type: 'uint8' },
          { name: 'createdAt', type: 'uint256' },
        ],
      },
    ],
  },
  {
    name: 'getBet',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'marketId', type: 'uint256' },
      { name: 'user', type: 'address' },
    ],
    outputs: [
      {
        name: '',
        type: 'tuple',
        components: [
          { name: 'option', type: 'uint8' },
          { name: 'amount', type: 'uint256' },
          { name: 'claimed', type: 'bool' },
        ],
      },
    ],
  },
  {
    name: 'marketCount',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    name: 'getMarkets',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'from', type: 'uint256' },
      { name: 'to', type: 'uint256' },
    ],
    outputs: [
      {
        name: '',
        type: 'tuple[]',
        components: [
          { name: 'id', type: 'uint256' },
          { name: 'creator', type: 'address' },
          { name: 'question', type: 'string' },
          { name: 'optionA', type: 'string' },
          { name: 'optionB', type: 'string' },
          { name: 'category', type: 'uint8' },
          { name: 'status', type: 'uint8' },
          { name: 'priceFeed', type: 'address' },
          { name: 'targetPrice', type: 'int256' },
          { name: 'resolveAbove', type: 'bool' },
          { name: 'bettingDeadline', type: 'uint256' },
          { name: 'resolutionTime', type: 'uint256' },
          { name: 'poolA', type: 'uint256' },
          { name: 'poolB', type: 'uint256' },
          { name: 'outcome', type: 'uint8' },
          { name: 'createdAt', type: 'uint256' },
        ],
      },
    ],
  },
] as const;

// ─── Chainlink price feeds ────────────────────────────────────────────────────
export const PRICE_FEEDS: Record<'mainnet' | 'testnet', Record<string, { address: `0x${string}`; label: string }>> = {
  mainnet: {
    'ETH/USD': { address: '0x71041dddad3595F9CEd3DcCFBe3D1F4b0a16Bb70', label: 'ETH/USD' },
    'BTC/USD': { address: '0xCCADC697c55bbB68dc5bCdf8d3CBe83CdD4E071E', label: 'BTC/USD' },
    'LINK/USD': { address: '0xb1aE1A8A16b4c2F49F4cD9c77B8C5895E4E08B78', label: 'LINK/USD' },
  },
  testnet: {
    'ETH/USD': { address: '0x4aDC67696bA383F43DD60A9e78F2C97Fbbfc7cb1', label: 'ETH/USD' },
    'BTC/USD': { address: '0x0FB99723Aee6f420beAD13e6bBB79b7E6F034298', label: 'BTC/USD' },
    'LINK/USD': { address: '0x56a43EB56Da12C0dc1D972ACb089c06a5dEF8e69', label: 'LINK/USD' },
  },
};

export const CATEGORY_LABELS = ['Crypto', 'Politics', 'Sports', 'Other'];
export const CATEGORY_ICONS = ['💰', '🗳️', '⚽', '🌐'];
export const STATUS_LABELS = ['Open', 'Closed', 'Resolved', 'Cancelled'];

export type Network = 'mainnet' | 'testnet';
