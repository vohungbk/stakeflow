'use client';

import { useConnections, useDisconnect } from 'wagmi';

/**
 * Ends every connection. Reloading can restore more than one authorized wallet, and ending
 * only the current one would show the next wallet as connected.
 */
export function useDisconnectWallet() {
  const connections = useConnections();
  const { mutate } = useDisconnect();

  return () => {
    for (const { connector } of connections) mutate({ connector });
  };
}
