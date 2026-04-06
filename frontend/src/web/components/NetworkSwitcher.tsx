import { useNetwork } from '@/lib/network-context';
import { useSwitchChain } from 'wagmi';
import { base, baseSepolia } from 'wagmi/chains';

export function NetworkSwitcher() {
  const { network, setNetwork } = useNetwork();
  const { switchChain } = useSwitchChain();

  const handleSwitch = (n: 'mainnet' | 'testnet') => {
    setNetwork(n);
    switchChain({ chainId: n === 'mainnet' ? base.id : baseSepolia.id });
  };

  return (
    <div className="flex items-center gap-1 p-0.5 rounded-md bg-[#21262d] border border-[#30363d]">
      {(['testnet', 'mainnet'] as const).map(n => (
        <button key={n} onClick={() => handleSwitch(n)}
          className="px-3 py-1 rounded text-xs font-medium transition-all capitalize"
          style={network === n
            ? { background: '#2f81f7', color: '#fff' }
            : { color: '#8b949e' }}>
          {n === 'testnet' ? 'Testnet' : 'Mainnet'}
        </button>
      ))}
    </div>
  );
}
