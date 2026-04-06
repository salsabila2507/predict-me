import { useEffect, useState } from 'react';
import { createPublicClient, http } from 'viem';
import { base, baseSepolia } from 'wagmi/chains';
import { AMM_ABI, AMM_CONTRACTS } from '@/lib/amm-contract';
import { useNetwork } from '@/lib/network-context';
import { DEMO_MARKETS } from '@/lib/demo-markets';

export type MarketData = {
  id: bigint;
  title: string;
  description: string;
  outcomes: string[];
  creator: `0x${string}`;
  deadline: bigint;
  resolved: boolean;
  winningOutcome: number;
  totalTraded: bigint;
  themeCharacter: string;
  reserveList: bigint[];
};

const clients = {
  testnet: createPublicClient({ chain: baseSepolia, transport: http('https://sepolia.base.org') }),
  mainnet: createPublicClient({ chain: base, transport: http('https://mainnet.base.org') }),
};

export function useMarkets() {
  const { network } = useNetwork();
  const CONTRACT_ADDRESS = AMM_CONTRACTS[network];
  const isDeployed = CONTRACT_ADDRESS !== '0x0000000000000000000000000000000000000000';

  const [markets, setMarkets] = useState<MarketData[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isDeployed) {
      setMarkets(DEMO_MARKETS.map(m => ({
        ...m,
        creator: m.creator as `0x${string}`,
        winningOutcome: m.winningOutcome as number,
        outcomes: [...m.outcomes],
        reserveList: [...m.reserveList],
      })));
      return;
    }

    const client = clients[network];

    async function fetchMarkets() {
      setIsLoading(true);
      try {
        const count = await client.readContract({
          address: CONTRACT_ADDRESS,
          abi: AMM_ABI,
          functionName: 'marketCount',
        }) as bigint;

        if (count === BigInt(0)) {
          setMarkets(DEMO_MARKETS.map(m => ({ ...m, creator: m.creator as `0x${string}`, winningOutcome: m.winningOutcome as number, outcomes: [...m.outcomes], reserveList: [...m.reserveList] })));
          return;
        }

        const results = await Promise.all(
          Array.from({ length: Number(count) }, (_, i) =>
            client.readContract({
              address: CONTRACT_ADDRESS,
              abi: AMM_ABI,
              functionName: 'getMarketDetails',
              args: [BigInt(i + 1)],
            }).catch(() => null)
          )
        );

        const parsed: MarketData[] = results
          .filter(Boolean)
          .map((d: any, i) => ({
            id: BigInt(i + 1),
            title: d[0],
            description: d[1],
            outcomes: Array.from(d[2] as string[]),
            creator: d[3] as `0x${string}`,
            deadline: d[4] as bigint,
            resolved: d[5] as boolean,
            winningOutcome: Number(d[6]),
            totalTraded: d[7] as bigint,
            themeCharacter: d[8] as string,
            reserveList: Array.from(d[9] as bigint[]),
          }));

        setMarkets(parsed);
      } catch (e) {
        console.error('Failed to fetch markets:', e);
        // fallback to demo
        setMarkets(DEMO_MARKETS.map(m => ({ ...m, creator: m.creator as `0x${string}`, winningOutcome: m.winningOutcome as number, outcomes: [...m.outcomes], reserveList: [...m.reserveList] })));
      } finally {
        setIsLoading(false);
      }
    }

    fetchMarkets();
    const interval = setInterval(fetchMarkets, 15000);
    return () => clearInterval(interval);
  }, [network, CONTRACT_ADDRESS, isDeployed]);

  return { markets, isLoading, count: markets.length };
}
