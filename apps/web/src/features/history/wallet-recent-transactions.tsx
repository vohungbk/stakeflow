'use client';

import { useWallet } from '@/features/wallet/use-wallet';
import { RecentTransactions } from './recent-transactions';

/** No history source exists yet, so a connected wallet shows it as unavailable, not as empty. */
export function WalletRecentTransactions() {
  const wallet = useWallet();

  return (
    <RecentTransactions
      activity={{ status: wallet.status === 'connected' ? 'unavailable' : 'disconnected' }}
    />
  );
}
