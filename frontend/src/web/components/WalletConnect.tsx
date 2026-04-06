import { useAccount, useConnect, useDisconnect, useBalance } from 'wagmi';
import { useState } from 'react';

export function WalletConnect() {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { data: balance } = useBalance({ address });
  const [open, setOpen] = useState(false);

  if (isConnected && address) {
    return (
      <div className="relative">
        <button onClick={() => setOpen(!open)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm border border-[#30363d] bg-[#21262d] hover:bg-[#2d333b] transition-colors text-[#e6edf3]">
          <span className="w-2 h-2 rounded-full bg-green-400 shrink-0" />
          <span>{address.slice(0, 6)}...{address.slice(-4)}</span>
          {balance && <span className="text-[#8b949e] text-xs">{parseFloat(balance.formatted).toFixed(4)} ETH</span>}
        </button>
        {open && (
          <div className="absolute right-0 top-full mt-1 bg-[#161b22] border border-[#30363d] rounded-md py-1 z-50 min-w-[140px] shadow-xl">
            <button onClick={() => { disconnect(); setOpen(false); }}
              className="w-full text-left px-3 py-2 text-sm text-[#f85149] hover:bg-[#21262d]">
              Disconnect
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      {connectors.slice(0, 2).map(c => (
        <button key={c.uid} onClick={() => connect({ connector: c })}
          disabled={isPending}
          className="btn-primary text-sm px-4 py-1.5">
          {isPending ? 'Connecting...' : 'Connect Wallet'}
        </button>
      ))}
    </div>
  );
}
