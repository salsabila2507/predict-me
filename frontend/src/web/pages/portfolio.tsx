import { useAccount } from 'wagmi';
import { useNavigate } from '@/lib/router';

export default function Portfolio() {
  const { address } = useAccount();
  const navigate = useNavigate();

  if (!address) return (
    <div className="text-center py-16">
      <p className="text-[#8b949e] text-sm mb-3">Connect wallet to view your portfolio</p>
      <button onClick={() => navigate('/')} className="btn-secondary text-sm px-4 py-2">← Back to Markets</button>
    </div>
  );

  return (
    <div className="max-w-2xl">
      <h1 className="text-xl font-semibold text-[#e6edf3] mb-1">Portfolio</h1>
      <p className="text-sm text-[#8b949e] mb-6">{address.slice(0, 6)}...{address.slice(-4)}</p>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {[
          { label: 'Positions', val: '—' },
          { label: 'P&L', val: '—' },
          { label: 'Volume', val: '—' },
        ].map(({ label, val }) => (
          <div key={label} className="rounded-md border border-[#30363d] p-4">
            <div className="text-xl font-semibold text-[#e6edf3]">{val}</div>
            <div className="text-xs text-[#8b949e] mt-1">{label}</div>
          </div>
        ))}
      </div>

      {/* Positions placeholder */}
      <div className="rounded-md border border-[#30363d]">
        <div className="px-4 py-2 border-b border-[#30363d] text-xs text-[#8b949e] font-medium uppercase tracking-wide">
          Open Positions
        </div>
        <div className="px-4 py-10 text-center text-sm text-[#484f58]">
          No open positions yet.{' '}
          <button onClick={() => navigate('/')} className="text-[#2f81f7] hover:underline">Browse markets →</button>
        </div>
      </div>
    </div>
  );
}
