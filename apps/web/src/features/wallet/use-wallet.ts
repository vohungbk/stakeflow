'use client';

import { useSyncExternalStore } from 'react';
import { useConnection } from 'wagmi';
import { sepolia } from 'wagmi/chains';

/** `unknown` means the wallet did not report a usable chain ID. */
export type WalletNetwork = 'sepolia' | 'unsupported' | 'unknown';

export type Wallet =
  | { status: 'disconnected' }
  | { status: 'connecting' }
  | {
      status: 'connected';
      address: `0x${string}`;
      network: WalletNetwork;
      chainId: number | undefined;
    };

const subscribeToNothing = () => () => {};

/**
 * False on the server and while a component hydrates. Wagmi can restore a connection before a
 * Suspense boundary hydrates, and showing it then would not match the server HTML.
 */
function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}

/**
 * The network comes from the wallet connection. `useChainId` is not used, because it keeps the
 * configured chain when the wallet is on an unsupported one.
 */
export function useWallet(): Wallet {
  const { address, chainId, status } = useConnection();
  const hydrated = useHydrated();

  if (!hydrated) return { status: 'disconnected' };
  if (status === 'connecting' || status === 'reconnecting') return { status: 'connecting' };
  if (status !== 'connected') return { status: 'disconnected' };

  let network: WalletNetwork = 'unknown';
  if (Number.isSafeInteger(chainId)) {
    network = chainId === sepolia.id ? 'sepolia' : 'unsupported';
  }

  return { status: 'connected', address, network, chainId };
}

/** Whether the wallet can be used. An unsupported or unknown network is a wrong network. */
export type Readiness = 'disconnected' | 'wrong-network' | 'ready';

export function readiness(wallet: Wallet): Readiness {
  if (wallet.status !== 'connected') return 'disconnected';
  return wallet.network === 'sepolia' ? 'ready' : 'wrong-network';
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
