import { useState } from 'react';
import { useNavigate } from '@/lib/router';
import { useNetwork } from '@/lib/network-context';
import { useMarkets } from '@/hooks/useMarkets';
import { AnimeCard } from '@/components/AnimeCard';
import { formatEther } from 'viem';

const FILTERS = ['All', 'Open', 'Resolved'];

export default function Marketplace() {
  const navigate = useNavigate();
  const { isTestnet } = useNetwork();
  const { markets, isLoading } = useMarkets();
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

  const now = BigInt(Math.floor(Date.now() / 1000));

  const filtered = markets.filter(m => {
    if (search && !m.title.toLowerCase().includes(search.toLowerCase())) return false;
    if (filter === 'Open') return !m.resolved && m.deadline > now;
    if (filter === 'Resolved') return m.resolved;
    return true;
  });

  const totalVol = markets.reduce((a, m) => a + Number(m.totalTraded) / 1e18, 0);
  const openCount = markets.filter(m => !m.resolved && m.deadline > now).length;

  return (
    <div>
      {/* Testnet banner */}
      {isTestnet && (
        <div className="mb-4 px-3 py-2 rounded-md text-xs flex items-center gap-2"
          style={{ background: 'rgba(158,106,3,0.1)', border: '1px solid rgba(158,106,3,0.3)', color: '#e3b341' }}>
          <span>⚠</span>
          <span>Testnet — Base Sepolia. Get free ETH at </span>
          <a href="https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet" target="_blank" rel="noreferrer" className="underline">faucet.base.org</a>
        </div>
      )}

      {/* Stats row */}
      <div className="flex items-center gap-6 mb-5 text-sm text-[#8b949e]">
        <span><span className="text-[#e6edf3] font-medium">{markets.length}</span> markets</span>
        <span><span className="text-[#e6edf3] font-medium">{openCount}</span> open</span>
        <span><span className="text-[#e6edf3] font-medium">{totalVol.toFixed(3)}</span> ETH volume</span>
      </div>

      {/* Search + filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <input
          className="pm-input flex-1"
          placeholder="Search markets..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="flex gap-1">
          {FILTERS.map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className="px-3 py-1.5 rounded-md text-sm transition-all"
              style={filter === f
                ? { background: '#2f81f7', color: '#fff' }
                : { background: '#21262d', color: '#8b949e', border: '1px solid #30363d' }}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="text-center py-16 text-[#8b949e] text-sm">Loading markets...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-[#8b949e] text-sm">No markets found.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map(m => (
            <AnimeCard key={String(m.id)} market={m} onClick={() => navigate(`/market/${m.id}`)} />
          ))}
        </div>
      )}
    </div>
  );
}
