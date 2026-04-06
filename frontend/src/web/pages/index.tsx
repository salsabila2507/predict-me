import { useState } from 'react';
import { useReadContract } from 'wagmi';
import { WagmiProvider } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { config } from '@/lib/wagmi';
import { CONTRACTS, CONTRACT_ABI, CATEGORY_LABELS, CATEGORY_ICONS } from '@/lib/contract';
import { NetworkProvider, useNetwork } from '@/lib/network-context';
import { WalletConnect } from '@/components/WalletConnect';
import { NetworkSwitcher } from '@/components/NetworkSwitcher';
import { MarketCard } from '@/components/MarketCard';
import { CreateMarketModal } from '@/components/CreateMarketModal';

const queryClient = new QueryClient();

const DEMO_MARKETS = [
  {
    id: BigInt(1), creator: '0x1234...5678',
    question: 'Will ETH reach $10,000 before end of 2025?',
    optionA: 'Yes 🚀', optionB: 'No 📉', category: 0, status: 0,
    priceFeed: '0x71041dddad3595F9CEd3DcCFBe3D1F4b0a16Bb70' as `0x${string}`,
    targetPrice: BigInt(1000000000000), resolveAbove: true,
    bettingDeadline: BigInt(Math.floor(Date.now() / 1000) + 86400 * 30),
    resolutionTime: BigInt(Math.floor(Date.now() / 1000) + 86400 * 35),
    poolA: BigInt('2500000000000000000'), poolB: BigInt('1800000000000000000'),
    outcome: 0, createdAt: BigInt(Math.floor(Date.now() / 1000)),
  },
  {
    id: BigInt(2), creator: '0xabcd...ef01',
    question: 'Will Bitcoin hit $200k in 2025?',
    optionA: 'To the moon 🌕', optionB: 'No chance ❌', category: 0, status: 0,
    priceFeed: '0xCCADC697c55bbB68dc5bCdf8d3CBe83CdD4E071E' as `0x${string}`,
    targetPrice: BigInt(20000000000000), resolveAbove: true,
    bettingDeadline: BigInt(Math.floor(Date.now() / 1000) + 86400 * 60),
    resolutionTime: BigInt(Math.floor(Date.now() / 1000) + 86400 * 65),
    poolA: BigInt('5000000000000000000'), poolB: BigInt('3200000000000000000'),
    outcome: 0, createdAt: BigInt(Math.floor(Date.now() / 1000)),
  },
  {
    id: BigInt(3), creator: '0x9876...4321',
    question: 'Who wins the 2028 US Presidential Election?',
    optionA: 'Republican 🔴', optionB: 'Democrat 🔵', category: 1, status: 2,
    priceFeed: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    targetPrice: BigInt(0), resolveAbove: false,
    bettingDeadline: BigInt(Math.floor(Date.now() / 1000) - 86400 * 10),
    resolutionTime: BigInt(Math.floor(Date.now() / 1000) - 86400 * 5),
    poolA: BigInt('8000000000000000000'), poolB: BigInt('6500000000000000000'),
    outcome: 1, createdAt: BigInt(Math.floor(Date.now() / 1000) - 86400 * 30),
  },
  {
    id: BigInt(4), creator: '0x5555...aaaa',
    question: 'Will Brazil win the 2026 FIFA World Cup?',
    optionA: 'Hexa! ⚽', optionB: 'Not a chance 😂', category: 2, status: 0,
    priceFeed: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    targetPrice: BigInt(0), resolveAbove: false,
    bettingDeadline: BigInt(Math.floor(Date.now() / 1000) + 86400 * 180),
    resolutionTime: BigInt(Math.floor(Date.now() / 1000) + 86400 * 200),
    poolA: BigInt('1200000000000000000'), poolB: BigInt('3400000000000000000'),
    outcome: 0, createdAt: BigInt(Math.floor(Date.now() / 1000)),
  },
  {
    id: BigInt(5), creator: '0xdead...beef',
    question: 'Will Base become a top 3 L2 by TVL before 2026?',
    optionA: 'Based 🔵', optionB: 'Not yet', category: 0, status: 0,
    priceFeed: '0x71041dddad3595F9CEd3DcCFBe3D1F4b0a16Bb70' as `0x${string}`,
    targetPrice: BigInt(0), resolveAbove: false,
    bettingDeadline: BigInt(Math.floor(Date.now() / 1000) + 86400 * 90),
    resolutionTime: BigInt(Math.floor(Date.now() / 1000) + 86400 * 100),
    poolA: BigInt('9000000000000000000'), poolB: BigInt('2000000000000000000'),
    outcome: 0, createdAt: BigInt(Math.floor(Date.now() / 1000)),
  },
  {
    id: BigInt(6), creator: '0xface...cafe',
    question: 'Will Indonesia qualify for the 2026 FIFA World Cup?',
    optionA: 'Garuda flies! 🦅', optionB: 'Not this time', category: 2, status: 0,
    priceFeed: '0x0000000000000000000000000000000000000000' as `0x${string}`,
    targetPrice: BigInt(0), resolveAbove: false,
    bettingDeadline: BigInt(Math.floor(Date.now() / 1000) + 86400 * 45),
    resolutionTime: BigInt(Math.floor(Date.now() / 1000) + 86400 * 50),
    poolA: BigInt('4200000000000000000'), poolB: BigInt('1100000000000000000'),
    outcome: 0, createdAt: BigInt(Math.floor(Date.now() / 1000)),
  },
];

function App() {
  const [showCreate, setShowCreate] = useState(false);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const { network, isTestnet } = useNetwork();
  const CONTRACT_ADDRESS = CONTRACTS[network];
  const isDeployed = CONTRACT_ADDRESS !== '0x0000000000000000000000000000000000000000';

  const { data: marketCount } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: 'marketCount',
    query: { enabled: isDeployed, refetchInterval: 10000 },
  });

  const { data: onchainMarkets } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: 'getMarkets',
    args: marketCount && marketCount > BigInt(0) ? [BigInt(1), marketCount] : undefined,
    query: { enabled: isDeployed && !!marketCount && marketCount > BigInt(0), refetchInterval: 10000 },
  });

  const markets = isDeployed ? (onchainMarkets ?? []) : DEMO_MARKETS;
  const filtered = activeCategory !== null ? markets.filter(m => m.category === activeCategory) : markets;
  const totalVol = markets.reduce((acc, m) => acc + Number(m.poolA + m.poolB) / 1e18, 0);

  return (
    <div className="min-h-screen" style={{ background: '#0a0a12' }}>

      {/* Animated BG blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full opacity-10 blur-3xl"
          style={{ background: '#ff2d78', animation: 'float 8s ease-in-out infinite' }} />
        <div className="absolute top-1/3 -right-40 w-80 h-80 rounded-full opacity-8 blur-3xl"
          style={{ background: '#00f5ff', animation: 'float 10s ease-in-out infinite reverse' }} />
        <div className="absolute bottom-20 left-1/3 w-64 h-64 rounded-full opacity-6 blur-3xl"
          style={{ background: '#bf5fff', animation: 'float 12s ease-in-out infinite' }} />
        <div className="absolute inset-0 opacity-[0.02]"
          style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23fff' fill-opacity='1'%3E%3Cpath d='M0 0h1v1H0V0zm10 0h1v1h-1V0zm10 0h1v1h-1V0zm10 0h1v1h-1V0zm10 0h1v1h-1V0zM0 10h1v1H0v-1zm10 0h1v1h-1v-1zm10 0h1v1h-1v-1zm10 0h1v1h-1v-1zm10 0h1v1h-1v-1zM0 20h1v1H0v-1zm10 0h1v1h-1v-1zm10 0h1v1h-1v-1zm10 0h1v1h-1v-1zm10 0h1v1h-1v-1zM0 30h1v1H0v-1zm10 0h1v1h-1v-1zm10 0h1v1h-1v-1zm10 0h1v1h-1v-1zm10 0h1v1h-1v-1z'/%3E%3C/g%3E%3C/svg%3E")` }} />
      </div>

      {/* NAV */}
      <nav className="sticky top-0 z-40 border-b"
        style={{ background: 'rgba(10,10,18,0.85)', backdropFilter: 'blur(20px)', borderColor: 'rgba(255,255,255,0.05)' }}>
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg font-black"
              style={{ background: 'linear-gradient(135deg, #ff2d78, #bf5fff)', boxShadow: '0 0 20px rgba(255,45,120,0.5)' }}>
              🔮
            </div>
            <div>
              <div className="font-black text-sm tracking-tight">
                <span className="grad-pink-cyan">PREDICT ME</span>
                <span className="text-white/30 font-normal text-xs"> if you can</span>
              </div>
              <div className="text-[10px] text-white/20 font-mono tracking-widest uppercase">Base · Onchain</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <NetworkSwitcher />
            <WalletConnect />
            <button onClick={() => setShowCreate(true)} className="btn-anime px-4 py-2 rounded-xl">
              + Create
            </button>
          </div>
        </div>
      </nav>

      {/* CONTENT */}
      <div className="max-w-6xl mx-auto px-4 pt-14 pb-6 relative">
        {/* HERO */}
        <div className="flex flex-col lg:flex-row items-center gap-8 mb-14">
          <div className="flex-1 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-mono mb-5"
              style={{ borderColor: 'rgba(0,245,255,0.2)', background: 'rgba(0,245,255,0.05)', color: '#00f5ff' }}>
              <span className="w-1.5 h-1.5 rounded-full bg-[#00f5ff] animate-ping" />
              {isTestnet ? 'Base Sepolia Testnet' : 'Base Mainnet'} · {markets.filter(m => m.status === 0).length} markets open
            </div>
            <h1 className="text-5xl lg:text-6xl font-black leading-none mb-4 tracking-tight">
              <span className="grad-pink-cyan">予測</span><br />
              <span className="text-white">Predict &</span><br />
              <span className="grad-cyan-purple">Earn</span>
            </h1>
            <p className="text-white/30 text-sm font-mono max-w-xs lg:max-w-sm mb-6">
              Bet on anything. Markets resolve automatically. Winners take the pool.
            </p>
            <div className="flex gap-4 justify-center lg:justify-start">
              {[
                { label: 'Markets', val: markets.length, color: '#ff2d78' },
                { label: 'Open', val: markets.filter(m => m.status === 0).length, color: '#00f5ff' },
                { label: 'Volume', val: `${totalVol.toFixed(1)} ETH`, color: '#bf5fff' },
              ].map(({ label, val, color }) => (
                <div key={label} className="text-center">
                  <div className="text-2xl font-black" style={{ color }}>{val}</div>
                  <div className="text-xs text-white/30 font-mono uppercase tracking-widest">{label}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative w-48 h-48 lg:w-64 lg:h-64 shrink-0 float-anim">
            <div className="absolute inset-0 rounded-full opacity-30 blur-2xl"
              style={{ background: 'radial-gradient(circle, #ff2d78, #bf5fff, transparent)' }} />
            <img src="/mascot.png" alt="Predict-chan" className="relative w-full h-full object-contain drop-shadow-2xl" />
          </div>
        </div>

        {/* Testnet banner */}
        {isTestnet && (
          <div className="mb-4 rounded-xl px-4 py-3 flex items-center gap-3"
            style={{ background: 'rgba(255,230,0,0.05)', border: '1px solid rgba(255,230,0,0.15)' }}>
            <span className="text-[#ffe600]">🧪</span>
            <p className="text-xs text-[#ffe600]/70 font-mono">
              TESTNET — Base Sepolia. Free transactions. Get test ETH at{' '}
              <a href="https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet" target="_blank" rel="noreferrer"
                className="underline text-[#ffe600]">faucet.base.org</a>.
            </p>
          </div>
        )}

        {/* Not deployed banner */}


        {/* Category filter */}
        <div className="flex gap-2 mb-6 flex-wrap">
          <button
            onClick={() => setActiveCategory(null)}
            className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest border transition-all"
            style={{
              borderColor: activeCategory === null ? '#ff2d78' : 'rgba(255,255,255,0.08)',
              background: activeCategory === null ? 'rgba(255,45,120,0.15)' : 'rgba(255,255,255,0.03)',
              color: activeCategory === null ? '#ff2d78' : 'rgba(255,255,255,0.4)',
              boxShadow: activeCategory === null ? '0 0 16px rgba(255,45,120,0.3)' : 'none',
            }}
          >
            All · {markets.length}
          </button>
          {CATEGORY_LABELS.map((label, i) => {
            const colors = ['#00f5ff', '#bf5fff', '#ffe600', '#ff2d78'];
            const active = activeCategory === i;
            const c = colors[i];
            return (
              <button
                key={label}
                onClick={() => setActiveCategory(i)}
                className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest border transition-all"
                style={{
                  borderColor: active ? c : 'rgba(255,255,255,0.08)',
                  background: active ? `${c}18` : 'rgba(255,255,255,0.03)',
                  color: active ? c : 'rgba(255,255,255,0.4)',
                  boxShadow: active ? `0 0 16px ${c}40` : 'none',
                }}
              >
                {CATEGORY_ICONS[i]} {label} · {markets.filter(m => m.category === i).length}
              </button>
            );
          })}
        </div>

        {/* Markets grid */}
        {filtered.length === 0 ? (
          <div className="text-center py-24">
            <div className="text-6xl mb-4 float-anim">🔮</div>
            <p className="text-white/20 font-mono text-sm">No markets here. Create the first one.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((market) => (
              <MarketCard key={String(market.id)} market={market as any} />
            ))}
          </div>
        )}

        {/* Deploy guide */}
        {false && (
          <div className="mt-12 corner-decor rounded-2xl p-6"
            style={{ background: 'linear-gradient(135deg, #10101e, #0a0a12)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <h3 className="font-black text-sm grad-pink-cyan mb-1 uppercase tracking-widest">⚡ Deploy Guide</h3>
            <p className="text-xs text-white/20 font-mono mb-4">
              {isTestnet ? '→ Base Sepolia (testnet — free)' : '→ Base Mainnet (real ETH)'}
            </p>
            <div className="space-y-2">
              <div className="flex gap-3 items-start">
                <span className="text-[#ff2d78] font-mono text-xs mt-0.5 shrink-0">$</span>
                <code className="text-white/40 text-xs font-mono break-all">cd predict-me {'&&'} cp .env.example .env</code>
              </div>
              <div className="flex gap-3 items-start">
                <span className="text-[#ff2d78] font-mono text-xs mt-0.5 shrink-0">$</span>
                <code className="text-white/40 text-xs font-mono break-all">
                  {isTestnet
                    ? 'forge script script/Deploy.s.sol --rpc-url https://sepolia.base.org --broadcast'
                    : 'forge script script/Deploy.s.sol --rpc-url https://mainnet.base.org --broadcast'}
                </code>
              </div>
              <div className="flex gap-3 items-start">
                <span className="text-[#ff2d78] font-mono text-xs mt-0.5 shrink-0">→</span>
                <code className="text-white/40 text-xs font-mono break-all">
                  {isTestnet
                    ? 'Paste address into contract.ts → CONTRACTS.testnet'
                    : 'Paste address into contract.ts → CONTRACTS.mainnet'}
                </code>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 text-center">
          <p className="text-xs text-white/10 font-mono">PREDICT ME IF YOU CAN · ONCHAIN ON BASE · 予測市場</p>
        </div>
      </div>

      {showCreate && (
        <CreateMarketModal
          onClose={() => setShowCreate(false)}
          onCreated={() => setRefreshKey(k => k + 1)}
        />
      )}
    </div>
  );
}

export default function Index() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <NetworkProvider>
          <App />
        </NetworkProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
