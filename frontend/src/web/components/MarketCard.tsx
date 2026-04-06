import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, formatEther } from 'viem';
import { CONTRACTS, CONTRACT_ABI, CATEGORY_ICONS, CATEGORY_LABELS, STATUS_LABELS } from '@/lib/contract';
import { useNetwork } from '@/lib/network-context';
import { Input } from '@/components/ui/input';
import { useState } from 'react';

type Market = {
  id: bigint;
  creator: string;
  question: string;
  optionA: string;
  optionB: string;
  category: number;
  status: number;
  bettingDeadline: bigint;
  resolutionTime: bigint;
  poolA: bigint;
  poolB: bigint;
  outcome: number;
};

function timeLeft(deadline: bigint): string {
  const now = BigInt(Math.floor(Date.now() / 1000));
  if (deadline <= now) return 'Ended';
  const diff = Number(deadline - now);
  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  if (days > 0) return `${days}d ${hours}h`;
  const mins = Math.floor((diff % 3600) / 60);
  return `${hours}h ${mins}m`;
}

function poolPercent(a: bigint, b: bigint): [number, number] {
  const total = Number(a + b);
  if (total === 0) return [50, 50];
  return [Math.round(Number(a) / total * 100), Math.round(Number(b) / total * 100)];
}

const CATEGORY_COLORS: Record<number, { border: string; bg: string; text: string; glow: string }> = {
  0: { border: 'border-[#00f5ff]/30', bg: 'bg-[#00f5ff]/10', text: 'text-[#00f5ff]', glow: 'rgba(0,245,255,0.15)' },
  1: { border: 'border-[#bf5fff]/30', bg: 'bg-[#bf5fff]/10', text: 'text-[#bf5fff]', glow: 'rgba(191,95,255,0.15)' },
  2: { border: 'border-[#ffe600]/30', bg: 'bg-[#ffe600]/10', text: 'text-[#ffe600]', glow: 'rgba(255,230,0,0.15)' },
  3: { border: 'border-[#ff2d78]/30', bg: 'bg-[#ff2d78]/10', text: 'text-[#ff2d78]', glow: 'rgba(255,45,120,0.15)' },
};

export function MarketCard({ market }: { market: Market }) {
  const { address } = useAccount();
  const { network } = useNetwork();
  const CONTRACT_ADDRESS = CONTRACTS[network];
  const [betAmount, setBetAmount] = useState('');
  const [selectedOption, setSelectedOption] = useState<1 | 2 | null>(null);
  const cat = CATEGORY_COLORS[market.category] ?? CATEGORY_COLORS[3];

  const { data: userBet, refetch } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: 'getBet',
    args: address ? [market.id, address] : undefined,
    query: { enabled: !!address && CONTRACT_ADDRESS !== '0x0000000000000000000000000000000000000000' },
  });

  const { writeContract, data: txHash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  const handleBet = () => {
    if (!selectedOption || !betAmount) return;
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: 'placeBet',
      args: [market.id, selectedOption],
      value: parseEther(betAmount),
    });
  };

  const handleClaim = () => {
    writeContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: 'claim', args: [market.id] });
  };

  const handleResolve = () => {
    writeContract({ address: CONTRACT_ADDRESS, abi: CONTRACT_ABI, functionName: 'resolveCrypto', args: [market.id] });
  };

  const [pctA, pctB] = poolPercent(market.poolA, market.poolB);
  const totalPool = formatEther(market.poolA + market.poolB);
  const isOpen = market.status === 0;
  const isResolved = market.status === 2;
  const bettingOpen = isOpen && BigInt(Math.floor(Date.now() / 1000)) < market.bettingDeadline;
  const canResolve = market.category === 0 && isOpen && BigInt(Math.floor(Date.now() / 1000)) >= market.resolutionTime;
  const userWon = isResolved && userBet && Number(userBet.amount) > 0 && userBet.option === market.outcome && !userBet.claimed;
  const isDeployed = CONTRACT_ADDRESS !== '0x0000000000000000000000000000000000000000';

  const statusStyle: Record<number, string> = {
    0: 'text-green-400 border-green-400/30 bg-green-400/10',
    1: 'text-yellow-400 border-yellow-400/30 bg-yellow-400/10',
    2: 'text-[#00f5ff] border-[#00f5ff]/30 bg-[#00f5ff]/10',
    3: 'text-red-400 border-red-400/30 bg-red-400/10',
  };

  return (
    <div
      className="corner-decor rounded-2xl p-5 transition-all duration-300 cursor-default relative overflow-hidden group"
      style={{
        background: 'linear-gradient(135deg, rgba(16,16,30,0.95) 0%, rgba(10,10,18,0.98) 100%)',
        border: '1px solid rgba(255,255,255,0.06)',
        boxShadow: `0 4px 24px rgba(0,0,0,0.6), 0 0 0 1px ${cat.glow}`,
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.boxShadow = `0 8px 40px rgba(0,0,0,0.7), 0 0 0 1px ${cat.glow}, 0 0 30px ${cat.glow}`;
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.boxShadow = `0 4px 24px rgba(0,0,0,0.6), 0 0 0 1px ${cat.glow}`;
      }}
    >
      {/* BG decoration */}
      <div className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-5 blur-2xl pointer-events-none"
        style={{ background: cat.text.replace('text-[', '').replace(']', '') }} />

      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`text-xs px-2 py-0.5 rounded-full border font-bold uppercase tracking-wider ${cat.border} ${cat.bg} ${cat.text}`}>
            {CATEGORY_ICONS[market.category]} {CATEGORY_LABELS[market.category]}
          </span>
          <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${statusStyle[market.status]}`}>
            {STATUS_LABELS[market.status]}
          </span>
        </div>
        {bettingOpen && (
          <span className="text-xs text-white/30 font-mono">⏱ {timeLeft(market.bettingDeadline)}</span>
        )}
      </div>

      {/* Question */}
      <h3 className="text-white/90 font-semibold text-sm mb-4 leading-relaxed tracking-wide">
        {market.question}
      </h3>

      {/* Pool bar */}
      <div className="mb-4">
        <div className="flex justify-between text-xs mb-1.5">
          <span className="text-[#ff2d78] font-bold">{market.optionA} · {pctA}%</span>
          <span className="text-[#00f5ff] font-bold">{pctB}% · {market.optionB}</span>
        </div>
        <div className="h-2 rounded-full bg-white/5 overflow-hidden flex bar-shimmer">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${pctA}%`,
              background: 'linear-gradient(90deg, #ff2d78, #bf5fff)',
              boxShadow: '2px 0 8px rgba(255,45,120,0.6)',
            }}
          />
          <div
            className="h-full flex-1 rounded-r-full"
            style={{ background: 'linear-gradient(90deg, #bf5fff, #00f5ff)' }}
          />
        </div>
        <p className="text-xs text-white/20 mt-1.5 text-center font-mono">
          {parseFloat(totalPool).toFixed(4)} ETH pool
        </p>
      </div>

      {/* Resolved */}
      {isResolved && (
        <div className="mb-3 text-center py-2 rounded-xl bg-[#00f5ff]/10 border border-[#00f5ff]/20">
          <span className="text-xs font-bold text-[#00f5ff] uppercase tracking-wider">
            ✦ Winner: {market.outcome === 1 ? market.optionA : market.optionB}
          </span>
        </div>
      )}

      {/* User bet display */}
      {userBet && Number(userBet.amount) > 0 && (
        <div className="mb-3 text-xs text-white/40 text-center font-mono">
          Your bet: {formatEther(userBet.amount)} ETH → {userBet.option === 1 ? market.optionA : market.optionB}
          {userBet.claimed && ' ✓ claimed'}
        </div>
      )}

      {/* Bet UI */}


      {isDeployed && address && bettingOpen && !(userBet && Number(userBet.amount) > 0) && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {[{ opt: 1 as const, label: market.optionA, color: '#ff2d78' }, { opt: 2 as const, label: market.optionB, color: '#00f5ff' }].map(({ opt, label, color }) => (
              <button
                key={opt}
                onClick={() => setSelectedOption(opt)}
                className="py-2 px-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all"
                style={{
                  borderColor: selectedOption === opt ? color : 'rgba(255,255,255,0.08)',
                  background: selectedOption === opt ? `${color}22` : 'rgba(255,255,255,0.03)',
                  color: selectedOption === opt ? color : 'rgba(255,255,255,0.5)',
                  boxShadow: selectedOption === opt ? `0 0 16px ${color}44` : 'none',
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              placeholder="0.001 ETH"
              value={betAmount}
              onChange={(e) => setBetAmount(e.target.value)}
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-xs font-mono focus:outline-none focus:border-[#ff2d78]/50"
            />
            <button
              onClick={handleBet}
              disabled={!selectedOption || !betAmount || isPending || isConfirming}
              className="btn-anime px-4 py-2 rounded-xl text-xs disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isPending || isConfirming ? '...' : 'BET'}
            </button>
          </div>
          {isSuccess && (
            <p className="text-xs text-green-400 text-center font-bold animate-pulse">✦ Bet placed! ✦</p>
          )}
        </div>
      )}

      {isDeployed && userWon && (
        <button
          onClick={handleClaim}
          disabled={isPending || isConfirming}
          className="btn-anime w-full py-2.5 rounded-xl text-xs disabled:opacity-40"
        >
          {isPending || isConfirming ? '...' : '✦ CLAIM WINNINGS ✦'}
        </button>
      )}

      {isDeployed && canResolve && (
        <button
          onClick={handleResolve}
          disabled={isPending}
          className="w-full mt-2 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border border-[#00f5ff]/20 text-[#00f5ff]/50 hover:bg-[#00f5ff]/10 transition-all"
        >
          ✦ Finalize Market ✦
        </button>
      )}

      {!address && isDeployed && bettingOpen && (
        <p className="text-xs text-white/20 text-center font-mono">connect wallet to bet</p>
      )}
    </div>
  );
}
