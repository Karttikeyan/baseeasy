'use client';
import '@rainbow-me/rainbowkit/styles.css';
import { RainbowKitProvider, connectorsForWallets } from '@rainbow-me/rainbowkit';
import { metaMaskWallet, coinbaseWallet, rainbowWallet, walletConnectWallet } from '@rainbow-me/rainbowkit/wallets';
import { WagmiProvider, createConfig, http } from 'wagmi';
import { base, baseSepolia, avalanche, polygon, optimism, arbitrum, bsc, gnosis, linea, mantle, metis, scroll, zkSync, polygonZkEvm } from 'wagmi/chains';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { farcasterFrame } from '@farcaster/frame-wagmi-connector';

const connectors = connectorsForWallets(
  [
    {
      groupName: 'Popular',
      wallets: [metaMaskWallet, coinbaseWallet, rainbowWallet, walletConnectWallet],
    },
  ],
  {
    appName: 'Creator Vault',
    projectId: 'c8d3ddd30c603291c8faad3b27058cee',
  }
);

export const wagmiConfig = createConfig({
  connectors: [...connectors, farcasterFrame()],
  chains: [base, baseSepolia, avalanche, polygon, optimism, arbitrum, bsc, gnosis, linea, mantle, metis, scroll, zkSync, polygonZkEvm],
  transports: {
    [base.id]: http(),
    [baseSepolia.id]: http(),
    [avalanche.id]: http(),
    [polygon.id]: http(),
    [optimism.id]: http(),
    [arbitrum.id]: http(),
    [bsc.id]: http(),
    [gnosis.id]: http(),
    [linea.id]: http(),
    [mantle.id]: http(),
    [metis.id]: http(),
    [scroll.id]: http(),
    [zkSync.id]: http(),
    [polygonZkEvm.id]: http(),
  },
  ssr: true,
});

const queryClient = new QueryClient();

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
