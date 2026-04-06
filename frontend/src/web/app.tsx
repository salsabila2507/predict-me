import { Route, Switch, useLocation } from 'wouter';
import { WagmiProvider } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { config } from '@/lib/wagmi';
import { NetworkProvider } from '@/lib/network-context';
import { WalletConnect } from '@/components/WalletConnect';
import { NetworkSwitcher } from '@/components/NetworkSwitcher';
import { AgentFeedback, RunableBadge } from '@runablehq/website-runtime';

import Marketplace from './pages/marketplace';
import MarketDetail from './pages/market-detail';
import CreateMarket from './pages/create-market';
import Portfolio from './pages/portfolio';

const queryClient = new QueryClient();

function Layout() {
  const [location, navigate] = useLocation();

  const navLinks = [
    { path: '/', label: 'Markets' },
    { path: '/create', label: 'Create' },
    { path: '/portfolio', label: 'Portfolio' },
  ];

  return (
    <div className="min-h-screen bg-[#0d1117]">
      {/* Nav */}
      <nav className="border-b border-[#21262d] sticky top-0 z-40 bg-[#0d1117]">
        <div className="max-w-6xl mx-auto px-4 h-12 flex items-center justify-between gap-4">
          {/* Logo */}
          <button onClick={() => navigate('/')} className="flex items-center gap-2 shrink-0">
            <img src="/icon.png" alt="logo" className="w-6 h-6 rounded-md" />
            <span className="font-semibold text-[#e6edf3] text-sm">Predict Me</span>
          </button>

          {/* Nav links */}
          <div className="flex items-center gap-1">
            {navLinks.map(({ path, label }) => {
              const active = path === '/' ? location === '/' : location.startsWith(path);
              return (
                <button key={path} onClick={() => navigate(path)}
                  className="px-3 py-1.5 rounded-md text-sm transition-colors"
                  style={active ? { color: '#e6edf3', background: '#21262d' } : { color: '#8b949e' }}>
                  {label}
                </button>
              );
            })}
          </div>

          {/* Right */}
          <div className="flex items-center gap-2 shrink-0">
            <NetworkSwitcher />
            <WalletConnect />
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        <Switch>
          <Route path="/" component={Marketplace} />
          <Route path="/market/:id" component={MarketDetail} />
          <Route path="/create" component={CreateMarket} />
          <Route path="/portfolio" component={Portfolio} />
        </Switch>
      </main>

      {import.meta.env.DEV && <AgentFeedback />}
      <RunableBadge />
    </div>
  );
}

export default function App() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <NetworkProvider>
          <Layout />
        </NetworkProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
