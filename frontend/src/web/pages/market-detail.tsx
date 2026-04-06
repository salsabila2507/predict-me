import { useParams } from 'wouter';
import { useNavigate } from '@/lib/router';
import { useReadContract } from 'wagmi';
import { AMM_ABI, AMM_CONTRACTS } from '@/lib/amm-contract';
import { useNetwork } from '@/lib/network-context';
import { DEMO_MARKETS } from '@/lib/demo-markets';
import { TradingPanel } from '@/components/TradingPanel';
import { formatEther } from 'viem';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

function timeLeft(deadline: bigint): string {
  const now = BigInt(Math.floor(Date.now() / 1000));
  if (deadline <= now) return 'Ended';
  const diff = Number(deadline - now);
  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  if (days > 0) return `${days}d ${hours}h left`;
  return `${hours}h ${Math.floor((diff % 3600) / 60)}m left`;
}

function mockPriceHistory(reserveList: bigint[]) {
  const total = reserveList.reduce((a, b) => a + b, BigInt(0));
  if (total === 0) return [];
  const currentPct = Number(reserveList[0]) / Number(total) * 100;
  return Array.from({ length: 24 }, (_, i) => {
    const noise = (Math.sin(i * 0.7) * 6) + (Math.cos(i * 0.4) * 4);
    return { t: `${24 - i}h`, v: Math.max(5, Math.min(95, currentPct - 8 + (i / 23 * 8) + noise)) };
  }).reverse();
}

const barColors = ['#3fb950', '#f85149', '#2f81f7', '#e3b341', '#bc8cff'];

export default function MarketDetail() {
  const params = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { network } = useNetwork();
  const CONTRACT_ADDRESS = AMM_CONTRACTS[network];
  const isDeployed = CONTRACT_ADDRESS !== '0x0000000000000000000000000000000000000000';
  const marketId = BigInt(params.id ?? '1');

  const { data: details, refetch } = useReadContract({
    address: CONTRACT_ADDRESS, abi: AMM_ABI, functionName: 'getMarketDetails',
    args: [marketId],
    query: { enabled: isDeployed, refetchInterval: 5000 },
  });

  const demo = DEMO_MARKETS.find(m => m.id === marketId);
  const title = details?.[0] ?? demo?.title ?? '';
  const description = details?.[1] ?? demo?.description ?? '';
  const outcomes = (details?.[2] ?? demo?.outcomes ?? []) as string[];
  const creator = details?.[3] ?? demo?.creator ?? '';
  const deadline = details?.[4] ?? demo?.deadline ?? BigInt(0);
  const resolved = details?.[5] ?? demo?.resolved ?? false;
  const winningOutcome = Number(details?.[6] ?? demo?.winningOutcome ?? 0);
  const totalTraded = details?.[7] ?? demo?.totalTraded ?? BigInt(0);
  const themeCharacter = (details?.[8] ?? demo?.themeCharacter ?? 'fire') as string;
  const reserveList = Array.from((details?.[9] ?? demo?.reserveList ?? []) as bigint[]);

  const total = reserveList.reduce((a: bigint, b: bigint) => a + b, BigInt(0));
  const priceHistory = mockPriceHistory(reserveList);

  if (!title) return (
    <div className="text-center py-16 text-[#8b949e]">
      <p>Market not found.</p>
      <button onClick={() => navigate('/')} className="mt-3 text-[#2f81f7] text-sm hover:underline">← Back</button>
    </div>
  );

  return (
    <div>
      {/* Back */}
      <button onClick={() => navigate('/')}
        className="flex items-center gap-1 text-sm text-[#8b949e] hover:text-[#e6edf3] mb-4 transition-colors">
        ← Markets
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left */}
        <div className="lg:col-span-2 space-y-4">
          {/* Title + meta */}
          <div>
            <h1 className="text-xl font-semibold text-[#e6edf3] mb-2">{title}</h1>
            <div className="flex flex-wrap gap-3 text-xs text-[#8b949e]">
              {resolved ? (
                <span className="tag" style={{ color: '#56d364', borderColor: '#238636', background: 'rgba(35,134,54,0.15)' }}>Resolved</span>
              ) : (
                <span className="tag" style={{ color: '#e3b341', borderColor: '#9e6a03', background: 'rgba(158,106,3,0.1)' }}>
                  {timeLeft(deadline)}
                </span>
              )}
              <span>Vol: {parseFloat(formatEther(totalTraded)).toFixed(4)} ETH</span>
              <span>Pool: {parseFloat(formatEther(total)).toFixed(4)} ETH</span>
              <span>By: {String(creator).slice(0, 6)}...{String(creator).slice(-4)}</span>
            </div>
            {description && <p className="text-sm text-[#8b949e] mt-2">{description}</p>}
          </div>

          {/* Outcomes */}
          <div className="rounded-md border border-[#30363d] overflow-hidden">
            <div className="px-4 py-2 border-b border-[#30363d] text-xs text-[#8b949e] font-medium uppercase tracking-wide">
              Outcomes
            </div>
            {outcomes.map((o, i) => {
              const reserve = reserveList[i] ?? BigInt(0);
              const pct = total > 0 ? Math.round(Number(reserve) / Number(total) * 100) : Math.round(100 / outcomes.length);
              const isWinner = resolved && winningOutcome === i;
              const color = barColors[i] ?? '#2f81f7';
              return (
                <div key={i} className={`px-4 py-3 border-b border-[#21262d] last:border-0 ${isWinner ? 'bg-[#0f2419]' : ''}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium" style={{ color: isWinner ? color : '#e6edf3' }}>
                      {isWinner && '✓ '}{o}
                    </span>
                    <span className="text-sm font-bold" style={{ color }}>{pct}%</span>
                  </div>
                  <div className="outcome-bar">
                    <div className="outcome-bar-fill" style={{ width: `${pct}%`, background: color }} />
                  </div>
                  <div className="text-xs text-[#8b949e] mt-1">
                    {parseFloat(formatEther(reserve)).toFixed(4)} ETH in pool
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chart */}
          {priceHistory.length > 0 && (
            <div className="rounded-md border border-[#30363d] p-4">
              <p className="text-xs text-[#8b949e] font-medium uppercase tracking-wide mb-3">{outcomes[0]} · 24h</p>
              <ResponsiveContainer width="100%" height={140}>
                <LineChart data={priceHistory} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                  <XAxis dataKey="t" tick={{ fontSize: 10, fill: '#484f58' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#484f58' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#161b22', border: '1px solid #30363d', borderRadius: 6, fontSize: 12 }}
                    labelStyle={{ color: '#8b949e' }}
                    formatter={(v: number) => [`${v.toFixed(1)}%`, outcomes[0]]}
                  />
                  <Line type="monotone" dataKey="v" stroke="#2f81f7" strokeWidth={1.5} dot={false} activeDot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Right: Trading panel */}
        <div>
          <TradingPanel
            marketId={marketId} outcomes={outcomes} reserveList={reserveList}
            themeCharacter={themeCharacter} resolved={resolved as boolean}
            winningOutcome={winningOutcome} deadline={deadline} onSuccess={refetch}
          />
        </div>
      </div>
    </div>
  );
}
