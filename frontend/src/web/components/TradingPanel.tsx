import { useState } from 'react';
import { useWriteContract, useWaitForTransactionReceipt, useReadContract, useAccount } from 'wagmi';
import { parseEther, formatEther } from 'viem';
import { AMM_ABI, AMM_CONTRACTS } from '@/lib/amm-contract';
import { useNetwork } from '@/lib/network-context';

interface Props {
  marketId: bigint;
  outcomes: string[];
  reserveList: bigint[];
  themeCharacter: string;
  resolved: boolean;
  winningOutcome: number;
  deadline: bigint;
  onSuccess?: () => void;
}

export function TradingPanel({ marketId, outcomes, reserveList, resolved, winningOutcome, deadline, onSuccess }: Props) {
  const { address } = useAccount();
  const { network } = useNetwork();
  const CONTRACT_ADDRESS = AMM_CONTRACTS[network];
  const isDeployed = CONTRACT_ADDRESS !== '0x0000000000000000000000000000000000000000';

  const [mode, setMode] = useState<'buy' | 'sell'>('buy');
  const [selectedOutcome, setSelectedOutcome] = useState(0);
  const [amount, setAmount] = useState('');

  const { data: userPositions, refetch } = useReadContract({
    address: CONTRACT_ADDRESS, abi: AMM_ABI, functionName: 'getUserPositions',
    args: address ? [address, marketId] : undefined,
    query: { enabled: !!address && isDeployed, refetchInterval: 5000 },
  });

  const { writeContract, data: txHash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  const total = reserveList.reduce((a, b) => a + b, BigInt(0));
  const bettingOpen = !resolved && BigInt(Math.floor(Date.now() / 1000)) < deadline;
  const canResolve = !resolved && BigInt(Math.floor(Date.now() / 1000)) >= deadline;

  const userShares = userPositions?.filter(p => !p.claimed && p.outcomeIndex === selectedOutcome)
    .reduce((a, p) => a + p.shares, BigInt(0)) ?? BigInt(0);

  const estimatedShares = () => {
    if (!amount || !reserveList[selectedOutcome]) return null;
    try {
      const eth = parseEther(amount);
      const fee = (eth * BigInt(50)) / BigInt(10000);
      const net = eth - fee;
      return formatEther((net * total) / reserveList[selectedOutcome]);
    } catch { return null; }
  };

  const barColors = ['#3fb950', '#f85149', '#2f81f7', '#e3b341', '#bc8cff'];

  if (!address) return (
    <div className="rounded-md p-4 text-center text-sm text-[#8b949e] border border-[#30363d]">
      Connect wallet to trade
    </div>
  );

  return (
    <div className="rounded-md border border-[#30363d] overflow-hidden">
      {/* Resolved state */}
      {resolved && (
        <div className="p-4 border-b border-[#30363d]">
          <div className="text-sm text-[#56d364] font-medium mb-3">
            ✓ Resolved: {outcomes[winningOutcome]}
          </div>
          <button onClick={() => writeContract({ address: CONTRACT_ADDRESS, abi: AMM_ABI, functionName: 'claimWinnings', args: [marketId] })}
            disabled={isPending || isConfirming}
            className="btn-primary w-full">
            {isPending || isConfirming ? 'Claiming...' : 'Claim Winnings'}
          </button>
        </div>
      )}

      {/* Resolve button */}
      {canResolve && (
        <div className="p-4 border-b border-[#30363d] space-y-2">
          <p className="text-xs text-[#8b949e] mb-2">Market ended — select winner:</p>
          {outcomes.map((o, i) => (
            <button key={i} onClick={() => writeContract({ address: CONTRACT_ADDRESS, abi: AMM_ABI, functionName: 'resolveMarket', args: [marketId, i] })}
              disabled={isPending}
              className="btn-secondary w-full text-sm">
              {o} wins
            </button>
          ))}
        </div>
      )}

      {/* Trade */}
      {bettingOpen && (
        <div className="p-4 space-y-4">
          {/* Buy/Sell toggle */}
          <div className="flex gap-1 p-0.5 rounded-md bg-[#21262d]">
            {(['buy', 'sell'] as const).map(m => (
              <button key={m} onClick={() => setMode(m)}
                className="flex-1 py-1.5 rounded text-sm font-medium capitalize transition-all"
                style={mode === m ? { background: '#2f81f7', color: '#fff' } : { color: '#8b949e' }}>
                {m}
              </button>
            ))}
          </div>

          {/* Outcomes */}
          <div className="space-y-1">
            {outcomes.map((o, i) => {
              const pct = total > 0 ? Math.round(Number(reserveList[i]) / Number(total) * 100) : Math.round(100 / outcomes.length);
              return (
                <button key={i} onClick={() => setSelectedOutcome(i)}
                  className="w-full flex justify-between items-center px-3 py-2 rounded-md text-sm border transition-all"
                  style={selectedOutcome === i
                    ? { borderColor: barColors[i], background: `${barColors[i]}15`, color: barColors[i] }
                    : { borderColor: '#30363d', background: 'transparent', color: '#8b949e' }}>
                  <span>{o}</span>
                  <span className="font-semibold">{pct}%</span>
                </button>
              );
            })}
          </div>

          {/* Amount input */}
          {mode === 'buy' ? (
            <div className="space-y-2">
              <div className="flex gap-2">
                <input placeholder="0.00 ETH" value={amount} onChange={e => setAmount(e.target.value)}
                  className="pm-input flex-1" />
                <div className="flex gap-1">
                  {['0.01', '0.1', '0.5'].map(v => (
                    <button key={v} onClick={() => setAmount(v)}
                      className="px-2 py-1 rounded text-xs bg-[#21262d] border border-[#30363d] text-[#8b949e] hover:text-[#e6edf3] transition-colors">
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              {estimatedShares() && (
                <p className="text-xs text-[#8b949e]">≈ {parseFloat(estimatedShares()!).toFixed(4)} shares</p>
              )}
            </div>
          ) : (
            <div className="px-3 py-2 rounded-md bg-[#21262d] text-sm">
              <div className="text-[#8b949e] text-xs mb-1">Your shares</div>
              <div className="text-[#e6edf3] font-medium">{parseFloat(formatEther(userShares)).toFixed(4)}</div>
            </div>
          )}

          <button
            onClick={() => mode === 'buy'
              ? writeContract({ address: CONTRACT_ADDRESS, abi: AMM_ABI, functionName: 'buyShares', args: [marketId, selectedOutcome, BigInt(0)], value: parseEther(amount || '0') })
              : writeContract({ address: CONTRACT_ADDRESS, abi: AMM_ABI, functionName: 'sellShares', args: [marketId, selectedOutcome, userShares, BigInt(0)] })
            }
            disabled={isPending || isConfirming || (mode === 'buy' && !amount) || (mode === 'sell' && userShares === BigInt(0))}
            className="btn-primary w-full">
            {isPending || isConfirming ? 'Confirming...' : mode === 'buy' ? 'Buy Shares' : 'Sell Shares'}
          </button>

          {isSuccess && <p className="text-xs text-[#56d364] text-center">Transaction confirmed ✓</p>}
        </div>
      )}
    </div>
  );
}
