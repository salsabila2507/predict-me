import { useState } from 'react';
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { CONTRACTS, CONTRACT_ABI, PRICE_FEEDS } from '@/lib/contract';
import { useNetwork } from '@/lib/network-context';

interface Props {
  onClose: () => void;
  onCreated: () => void;
}

const INPUT_CLS = "w-full bg-[#0a0a12] border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm font-mono focus:outline-none focus:border-[#ff2d78]/60 transition-colors placeholder:text-white/20";
const LABEL_CLS = "block text-xs font-bold uppercase tracking-widest text-white/40 mb-2";

export function CreateMarketModal({ onClose, onCreated }: Props) {
  const [question, setQuestion] = useState('');
  const [optionA, setOptionA] = useState('Yes');
  const [optionB, setOptionB] = useState('No');
  const [category, setCategory] = useState(0);
  const [daysDeadline, setDaysDeadline] = useState('7');
  const [daysResolution, setDaysResolution] = useState('8');
  const [selectedFeed, setSelectedFeed] = useState('ETH/USD');
  const [targetPrice, setTargetPrice] = useState('');
  const [resolveAbove, setResolveAbove] = useState(true);

  const { network } = useNetwork();
  const CONTRACT_ADDRESS = CONTRACTS[network];
  const feeds = PRICE_FEEDS[network];
  const { writeContract, data: txHash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash });

  const isCrypto = category === 0;

  const handleCreate = () => {
    const now = Math.floor(Date.now() / 1000);
    const bettingDeadline = BigInt(now + parseInt(daysDeadline) * 86400);
    const resolutionTime = BigInt(now + parseInt(daysResolution) * 86400);
    const priceFeed = isCrypto ? feeds[selectedFeed].address : '0x0000000000000000000000000000000000000000' as `0x${string}`;
    const target = isCrypto && targetPrice ? BigInt(Math.round(parseFloat(targetPrice) * 1e8)) : BigInt(0);

    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: 'createMarket',
      args: [question, optionA, optionB, category, bettingDeadline, resolutionTime, priceFeed, target, resolveAbove],
    });
  };

  const categories = [
    { icon: '💰', label: 'Crypto', val: 0, color: '#00f5ff' },
    { icon: '🗳️', label: 'Politics', val: 1, color: '#bf5fff' },
    { icon: '⚽', label: 'Sports', val: 2, color: '#ffe600' },
    { icon: '🌐', label: 'Other', val: 3, color: '#ff2d78' },
  ];

  if (isSuccess) {
    return (
      <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-50 p-4">
        <div className="corner-decor rounded-2xl p-10 text-center max-w-sm w-full"
          style={{ background: 'linear-gradient(135deg, #10101e, #0a0a12)', border: '1px solid rgba(255,45,120,0.2)', boxShadow: '0 0 80px rgba(255,45,120,0.2)' }}>
          <div className="text-6xl mb-4 float-anim">✦</div>
          <h3 className="font-black text-2xl grad-pink-cyan mb-2">Market Created!</h3>
          <p className="text-white/40 text-sm mb-6 font-mono">Your prediction is now live on Base.</p>
          <button
            onClick={() => { onCreated(); onClose(); }}
            className="btn-anime w-full py-3 rounded-xl"
          >
            View Markets
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="corner-decor rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto"
        style={{ background: 'linear-gradient(135deg, #10101e 0%, #0a0a12 100%)', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 24px 80px rgba(0,0,0,0.9), 0 0 40px rgba(255,45,120,0.1)' }}>

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-black text-xl grad-pink-cyan">Create Market</h2>
            <p className="text-xs text-white/30 font-mono mt-0.5">Deploy your prediction onchain</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-white/40 hover:text-white transition-all flex items-center justify-center text-lg">
            ×
          </button>
        </div>

        <div className="space-y-5">
          {/* Category */}
          <div>
            <label className={LABEL_CLS}>Category</label>
            <div className="grid grid-cols-4 gap-2">
              {categories.map(({ icon, label, val, color }) => (
                <button
                  key={val}
                  onClick={() => setCategory(val)}
                  className="py-3 rounded-xl text-xs font-bold uppercase tracking-wide border transition-all flex flex-col items-center gap-1.5"
                  style={{
                    borderColor: category === val ? color : 'rgba(255,255,255,0.07)',
                    background: category === val ? `${color}18` : 'rgba(255,255,255,0.03)',
                    color: category === val ? color : 'rgba(255,255,255,0.4)',
                    boxShadow: category === val ? `0 0 20px ${color}30` : 'none',
                  }}
                >
                  <span className="text-xl">{icon}</span>
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Question */}
          <div>
            <label className={LABEL_CLS}>Question</label>
            <textarea
              placeholder="Will ETH reach $10,000 before 2026?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className={INPUT_CLS + " resize-none"}
              rows={2}
            />
          </div>

          {/* Options */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLS}>Option A</label>
              <input value={optionA} onChange={(e) => setOptionA(e.target.value)} className={INPUT_CLS} />
            </div>
            <div>
              <label className={LABEL_CLS}>Option B</label>
              <input value={optionB} onChange={(e) => setOptionB(e.target.value)} className={INPUT_CLS} />
            </div>
          </div>

          {/* Crypto oracle config */}
          {isCrypto && (
            <div className="rounded-xl p-4 space-y-3"
              style={{ background: 'rgba(0,245,255,0.04)', border: '1px solid rgba(0,245,255,0.15)' }}>
              <p className="text-xs font-bold text-[#00f5ff] uppercase tracking-widest">
                ⚡ Auto-Resolution
              </p>
              <div>
                <label className={LABEL_CLS}>Price Feed</label>
                <select
                  value={selectedFeed}
                  onChange={(e) => setSelectedFeed(e.target.value)}
                  className={INPUT_CLS}
                >
                  {Object.keys(feeds).map(key => (
                    <option key={key} value={key} className="bg-[#0a0a12]">{key}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={LABEL_CLS}>Target Price (USD)</label>
                <input
                  placeholder="e.g. 4000"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Option A wins if price is...</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { val: true, label: '≥ Target (Above)', color: '#22c55e' },
                    { val: false, label: '< Target (Below)', color: '#ff4455' },
                  ].map(({ val, label, color }) => (
                    <button
                      key={String(val)}
                      onClick={() => setResolveAbove(val)}
                      className="py-2 rounded-xl text-xs font-bold border transition-all"
                      style={{
                        borderColor: resolveAbove === val ? color : 'rgba(255,255,255,0.07)',
                        background: resolveAbove === val ? `${color}18` : 'transparent',
                        color: resolveAbove === val ? color : 'rgba(255,255,255,0.4)',
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!isCrypto && (
            <div className="rounded-xl p-3 text-xs text-[#ffe600]/60 font-mono"
              style={{ background: 'rgba(255,230,0,0.05)', border: '1px solid rgba(255,230,0,0.15)' }}>
              ⚡ This market will be resolved automatically after the event ends.
            </div>
          )}

          {/* Timing */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLS}>Betting closes (days)</label>
              <input type="number" value={daysDeadline} min="1"
                onChange={(e) => setDaysDeadline(e.target.value)} className={INPUT_CLS} />
            </div>
            <div>
              <label className={LABEL_CLS}>Ends in (days)</label>
              <input type="number" value={daysResolution} min="1"
                onChange={(e) => setDaysResolution(e.target.value)} className={INPUT_CLS} />
            </div>
          </div>

          <button
            onClick={handleCreate}
            disabled={!question || isPending || isConfirming || CONTRACT_ADDRESS === '0x0000000000000000000000000000000000000000'}
            className="btn-anime w-full py-3 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isPending || isConfirming ? 'Creating...' : '✦ Create Market ✦'}
          </button>


        </div>
      </div>
    </div>
  );
}
