import { formatEther } from 'viem';

export type MarketSummary = {
  id: bigint;
  title: string;
  outcomes: string[];
  themeCharacter: string;
  deadline: bigint;
  resolved: boolean;
  winningOutcome: number;
  totalTraded: bigint;
  reserveList: bigint[];
};

const CATEGORY_COLORS: Record<string, string> = {
  fire: '#f85149', ice: '#79c0ff', storm: '#d2a8ff', void: '#8b949e',
  bloom: '#ff7b72', ocean: '#56d364', gold: '#e3b341', shadow: '#8b949e',
  nova: '#bc8cff', crimson: '#f85149',
};

function timeLeft(deadline: bigint): string {
  const now = BigInt(Math.floor(Date.now() / 1000));
  if (deadline <= now) return 'Ended';
  const diff = Number(deadline - now);
  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  if (days > 0) return `${days}d`;
  return `${hours}h`;
}

export function AnimeCard({ market, onClick }: { market: MarketSummary; onClick: () => void }) {
  const total = market.reserveList.reduce((a, b) => a + b, BigInt(0));
  const isEnded = BigInt(Math.floor(Date.now() / 1000)) >= market.deadline;
  const vol = parseFloat(formatEther(market.totalTraded));

  return (
    <div onClick={onClick} className="market-card group">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <h3 className="text-[#e6edf3] font-medium text-sm leading-snug line-clamp-2 flex-1">
          {market.title}
        </h3>
        {market.resolved ? (
          <span className="tag shrink-0" style={{ color: '#56d364', borderColor: '#238636', background: 'rgba(35,134,54,0.15)' }}>Resolved</span>
        ) : isEnded ? (
          <span className="tag shrink-0" style={{ color: '#e3b341', borderColor: '#9e6a03', background: 'rgba(158,106,3,0.15)' }}>Ended</span>
        ) : (
          <span className="text-[#8b949e] text-xs shrink-0">{timeLeft(market.deadline)}</span>
        )}
      </div>

      {/* Outcomes */}
      <div className="space-y-2 mb-3">
        {market.outcomes.slice(0, 3).map((outcome, i) => {
          const reserve = market.reserveList[i] ?? BigInt(0);
          const pct = total > 0 ? Math.round(Number(reserve) / Number(total) * 100) : Math.round(100 / market.outcomes.length);
          const isWinner = market.resolved && market.winningOutcome === i;
          const barColor = i === 0 ? '#3fb950' : i === 1 ? '#f85149' : '#2f81f7';

          return (
            <div key={i}>
              <div className="flex justify-between items-center mb-1">
                <span className={`text-xs ${isWinner ? 'font-semibold' : 'text-[#8b949e]'}`}
                  style={{ color: isWinner ? barColor : undefined }}>
                  {isWinner && '✓ '}{outcome}
                </span>
                <span className="text-xs font-semibold" style={{ color: barColor }}>{pct}%</span>
              </div>
              <div className="outcome-bar">
                <div className="outcome-bar-fill" style={{ width: `${pct}%`, background: barColor }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between text-xs text-[#8b949e] pt-2 border-t border-[#21262d]">
        <span>${(vol * 2000).toFixed(0)} vol</span>
        <span className="text-[#2f81f7] group-hover:text-[#388bfd]">Trade →</span>
      </div>
    </div>
  );
}
