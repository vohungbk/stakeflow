'use client';

import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useConnection, WagmiProvider } from 'wagmi';
import { wagmiConfig } from '@/lib/wagmi';

/** Drops cached data when the selected account changes or the wallet disconnects. */
function AccountCacheReset() {
  const { address } = useConnection();
  const queryClient = useQueryClient();
  const previous = useRef(address);

  useEffect(() => {
    if (previous.current && previous.current !== address) queryClient.removeQueries();
    previous.current = address;
  }, [address, queryClient]);

  return null;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <AccountCacheReset />
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  );
}
