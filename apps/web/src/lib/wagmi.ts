import { createConfig, http, injected } from 'wagmi';
import { sepolia } from 'wagmi/chains';
import { env } from './env';

/**
 * Sepolia only, injected wallets only. Wagmi also adds one connector for each wallet that
 * announces itself through EIP-6963.
 */
export const wagmiConfig = createConfig({
  chains: [sepolia],
  connectors: [injected()],
  // The server has no wallet. State is restored from storage after mount.
  ssr: true,
  transports: { [sepolia.id]: http(env.sepoliaRpcUrl) },
});

declare module 'wagmi' {
  interface Register {
    config: typeof wagmiConfig;
  }
}
