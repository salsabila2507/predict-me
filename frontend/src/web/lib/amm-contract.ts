import type { Network } from './contract';

export const AMM_CONTRACTS: Record<Network, `0x${string}`> = {
  testnet: '0x6ce733DE3D531fa12309F3103A415D43a279623A',
  mainnet: '0x0000000000000000000000000000000000000000',
};

export const AMM_ABI = [
  // createMarket
  { name: 'createMarket', type: 'function', stateMutability: 'payable',
    inputs: [
      { name: 'title', type: 'string' }, { name: 'description', type: 'string' },
      { name: 'outcomes', type: 'string[]' }, { name: 'deadline', type: 'uint256' },
      { name: 'themeCharacter', type: 'string' },
    ], outputs: [{ name: '', type: 'uint256' }] },
  // buyShares
  { name: 'buyShares', type: 'function', stateMutability: 'payable',
    inputs: [
      { name: 'marketId', type: 'uint256' }, { name: 'outcomeIndex', type: 'uint8' },
      { name: 'minSharesOut', type: 'uint256' },
    ], outputs: [] },
  // sellShares
  { name: 'sellShares', type: 'function', stateMutability: 'nonpayable',
    inputs: [
      { name: 'marketId', type: 'uint256' }, { name: 'outcomeIndex', type: 'uint8' },
      { name: 'sharesToSell', type: 'uint256' }, { name: 'minEthOut', type: 'uint256' },
    ], outputs: [] },
  // resolveMarket
  { name: 'resolveMarket', type: 'function', stateMutability: 'nonpayable',
    inputs: [{ name: 'marketId', type: 'uint256' }, { name: 'winningOutcomeIndex', type: 'uint8' }],
    outputs: [] },
  // claimWinnings
  { name: 'claimWinnings', type: 'function', stateMutability: 'nonpayable',
    inputs: [{ name: 'marketId', type: 'uint256' }], outputs: [] },
  // claimCreatorFee
  { name: 'claimCreatorFee', type: 'function', stateMutability: 'nonpayable',
    inputs: [{ name: 'marketId', type: 'uint256' }], outputs: [] },
  // getCurrentPrice
  { name: 'getCurrentPrice', type: 'function', stateMutability: 'view',
    inputs: [{ name: 'marketId', type: 'uint256' }, { name: 'outcomeIndex', type: 'uint8' }],
    outputs: [{ name: '', type: 'uint256' }] },
  // getMarketDetails
  { name: 'getMarketDetails', type: 'function', stateMutability: 'view',
    inputs: [{ name: 'marketId', type: 'uint256' }],
    outputs: [
      { name: 'title', type: 'string' }, { name: 'description', type: 'string' },
      { name: 'outcomes', type: 'string[]' }, { name: 'creator', type: 'address' },
      { name: 'deadline', type: 'uint256' }, { name: 'resolved', type: 'bool' },
      { name: 'winningOutcome', type: 'uint8' }, { name: 'totalTraded', type: 'uint256' },
      { name: 'themeCharacter', type: 'string' }, { name: 'reserveList', type: 'uint256[]' },
    ] },
  // getUserPositions
  { name: 'getUserPositions', type: 'function', stateMutability: 'view',
    inputs: [{ name: 'user', type: 'address' }, { name: 'marketId', type: 'uint256' }],
    outputs: [{ name: '', type: 'tuple[]', components: [
      { name: 'outcomeIndex', type: 'uint8' }, { name: 'shares', type: 'uint256' },
      { name: 'averageEntryPrice', type: 'uint256' }, { name: 'claimed', type: 'bool' },
    ]}] },
  // getAllMarkets
  { name: 'getAllMarkets', type: 'function', stateMutability: 'view',
    inputs: [], outputs: [{ name: '', type: 'uint256[]' }] },
  // marketCount
  { name: 'marketCount', type: 'function', stateMutability: 'view',
    inputs: [], outputs: [{ name: '', type: 'uint256' }] },
  // reserves
  { name: 'reserves', type: 'function', stateMutability: 'view',
    inputs: [{ name: 'marketId', type: 'uint256' }, { name: 'outcomeIndex', type: 'uint8' }],
    outputs: [{ name: '', type: 'uint256' }] },
] as const;

export const ANIME_CHARACTERS = [
  { id: 'fire',    label: 'Fire',    emoji: '🔥' },
  { id: 'ice',     label: 'Ice',     emoji: '❄️' },
  { id: 'storm',   label: 'Storm',   emoji: '⚡' },
  { id: 'void',    label: 'Void',    emoji: '🌑' },
  { id: 'bloom',   label: 'Bloom',   emoji: '🌸' },
  { id: 'ocean',   label: 'Ocean',   emoji: '🌊' },
  { id: 'gold',    label: 'Gold',    emoji: '✨' },
  { id: 'shadow',  label: 'Shadow',  emoji: '🖤' },
  { id: 'nova',    label: 'Nova',    emoji: '💫' },
  { id: 'crimson', label: 'Crimson', emoji: '🩸' },
];

export const CHAR_COLORS: Record<string, { from: string; to: string; accent: string }> = {
  fire:    { from: '#ff4400', to: '#ff8800', accent: '#ff6600' },
  ice:     { from: '#00aaff', to: '#aaddff', accent: '#88ccff' },
  storm:   { from: '#6600ff', to: '#aa44ff', accent: '#9933ff' },
  void:    { from: '#111111', to: '#333333', accent: '#888888' },
  bloom:   { from: '#ff66aa', to: '#ffaacc', accent: '#ff44aa' },
  ocean:   { from: '#006699', to: '#00aacc', accent: '#00ccee' },
  gold:    { from: '#cc8800', to: '#ffcc00', accent: '#ffbb00' },
  shadow:  { from: '#1a1a2e', to: '#2d2d44', accent: '#6666aa' },
  nova:    { from: '#cc00ff', to: '#ff44ff', accent: '#dd22ff' },
  crimson: { from: '#880000', to: '#cc2222', accent: '#ff3333' },
};
