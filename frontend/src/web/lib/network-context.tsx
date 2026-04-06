import { createContext, useContext, useState, ReactNode } from 'react';
import type { Network } from './contract';

interface NetworkCtx {
  network: Network;
  setNetwork: (n: Network) => void;
  isTestnet: boolean;
}

const Ctx = createContext<NetworkCtx>({
  network: 'testnet',
  setNetwork: () => {},
  isTestnet: true,
});

export function NetworkProvider({ children }: { children: ReactNode }) {
  const [network, setNetwork] = useState<Network>('testnet');
  return (
    <Ctx.Provider value={{ network, setNetwork, isTestnet: network === 'testnet' }}>
      {children}
    </Ctx.Provider>
  );
}

export function useNetwork() {
  return useContext(Ctx);
}
