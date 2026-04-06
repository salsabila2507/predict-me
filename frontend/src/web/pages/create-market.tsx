import { useState } from 'react';
import { useNavigate } from '@/lib/router';
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther } from 'viem';
import { AMM_ABI, AMM_CONTRACTS, ANIME_CHARACTERS } from '@/lib/amm-contract';
import { useNetwork } from '@/lib/network-context';

export default function CreateMarket() {
  const navigate = useNavigate();
  const { network } = useNetwork();
  const CONTRACT_ADDRESS = AMM_CONTRACTS[network];
  const isDeployed = CONTRACT_ADDRESS !== '0x0000000000000000000000000000000000000000';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [outcomes, setOutcomes] = useState(['Yes', 'No']);
  const [deadline, setDeadline] = useState('');
  const [liquidity, setLiquidity] = useState('0.001');
  const [character, setCharacter] = useState('fire');

  const { writeContract, data: txHash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  const addOutcome = () => { if (outcomes.length < 5) setOutcomes([...outcomes, '']); };
  const removeOutcome = (i: number) => { if (outcomes.length > 2) setOutcomes(outcomes.filter((_, idx) => idx !== i)); };
  const updateOutcome = (i: number, v: string) => setOutcomes(outcomes.map((o, idx) => idx === i ? v : o));

  const isValid = title.length > 0 && title.length <= 100 && outcomes.every(o => o.length > 0) && deadline && parseFloat(liquidity) >= 0.001;

  const handleCreate = () => {
    if (!isValid || !isDeployed) return;
    writeContract({
      address: CONTRACT_ADDRESS, abi: AMM_ABI, functionName: 'createMarket',
      args: [title, description, outcomes, BigInt(Math.floor(new Date(deadline).getTime() / 1000)), character],
      value: parseEther(liquidity),
    });
  };

  if (isSuccess) return (
    <div className="max-w-lg mx-auto text-center py-20">
      <div className="text-4xl mb-4">✓</div>
      <h2 className="text-xl font-semibold text-[#e6edf3] mb-2">Market Created</h2>
      <p className="text-[#8b949e] text-sm mb-6">Your market is now live on Base.</p>
      <button onClick={() => navigate('/')} className="btn-primary px-6 py-2">View Markets</button>
    </div>
  );

  return (
    <div className="max-w-lg mx-auto">
      <button onClick={() => navigate('/')} className="text-sm text-[#8b949e] hover:text-[#e6edf3] mb-4 flex items-center gap-1">
        ← Markets
      </button>
      <h1 className="text-xl font-semibold text-[#e6edf3] mb-6">Create Market</h1>

      <div className="space-y-5">
        {/* Title */}
        <div>
          <div className="flex justify-between mb-1.5">
            <label className="text-xs font-medium text-[#8b949e] uppercase tracking-wide">Question</label>
            <span className="text-xs text-[#484f58]">{title.length}/100</span>
          </div>
          <input maxLength={100} className="pm-input" placeholder="Will BTC close above $100k by end of Q2 2025?"
            value={title} onChange={e => setTitle(e.target.value)} />
        </div>

        {/* Description */}
        <div>
          <label className="text-xs font-medium text-[#8b949e] uppercase tracking-wide block mb-1.5">Description <span className="normal-case text-[#484f58]">(optional)</span></label>
          <textarea className="pm-input resize-none" rows={2} placeholder="Add context..."
            value={description} onChange={e => setDescription(e.target.value)} />
        </div>

        {/* Outcomes */}
        <div>
          <label className="text-xs font-medium text-[#8b949e] uppercase tracking-wide block mb-1.5">
            Outcomes <span className="normal-case text-[#484f58]">({outcomes.length}/5)</span>
          </label>
          <div className="space-y-2">
            {outcomes.map((o, i) => (
              <div key={i} className="flex gap-2">
                <input className="pm-input flex-1" placeholder={`Outcome ${i + 1}`}
                  value={o} onChange={e => updateOutcome(i, e.target.value)} />
                {outcomes.length > 2 && (
                  <button onClick={() => removeOutcome(i)}
                    className="px-3 rounded-md bg-[#21262d] border border-[#30363d] text-[#8b949e] hover:text-[#f85149] transition-colors">
                    ×
                  </button>
                )}
              </div>
            ))}
            {outcomes.length < 5 && (
              <button onClick={addOutcome}
                className="w-full py-2 rounded-md border border-dashed border-[#30363d] text-sm text-[#484f58] hover:text-[#8b949e] hover:border-[#484f58] transition-all">
                + Add outcome
              </button>
            )}
          </div>
        </div>

        {/* Deadline + Liquidity */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-[#8b949e] uppercase tracking-wide block mb-1.5">Deadline</label>
            <input type="datetime-local" className="pm-input" value={deadline}
              onChange={e => setDeadline(e.target.value)} style={{ colorScheme: 'dark' }} />
          </div>
          <div>
            <label className="text-xs font-medium text-[#8b949e] uppercase tracking-wide block mb-1.5">Liquidity (ETH)</label>
            <input type="number" step="0.001" min="0.001" className="pm-input"
              value={liquidity} onChange={e => setLiquidity(e.target.value)} />
            <p className="text-xs text-[#484f58] mt-1">Min 0.001 ETH</p>
          </div>
        </div>

        {/* Theme */}
        <div>
          <label className="text-xs font-medium text-[#8b949e] uppercase tracking-wide block mb-1.5">Theme</label>
          <div className="grid grid-cols-5 gap-1.5">
            {ANIME_CHARACTERS.map(c => (
              <button key={c.id} onClick={() => setCharacter(c.id)}
                className="flex flex-col items-center gap-1 p-2 rounded-md border text-sm transition-all"
                style={character === c.id
                  ? { borderColor: '#2f81f7', background: 'rgba(47,129,247,0.1)', color: '#2f81f7' }
                  : { borderColor: '#30363d', background: '#21262d', color: '#8b949e' }}>
                <span>{c.emoji}</span>
                <span className="text-[10px]">{c.label}</span>
              </button>
            ))}
          </div>
        </div>

        <button onClick={handleCreate} disabled={!isValid || !isDeployed || isPending || isConfirming}
          className="btn-primary w-full py-2.5">
          {isPending || isConfirming ? 'Creating...' : 'Create Market'}
        </button>
      </div>
    </div>
  );
}
