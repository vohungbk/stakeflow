'use client';

import { useWallet } from '@/features/wallet/use-wallet';
import { AdminAccessView } from './admin-access';

/**
 * A connected wallet is not an admin. Until the contract owner is read on chain, access stays
 * unavailable for every connected wallet.
 */
export function WalletAdminAccess() {
  const wallet = useWallet();

  return (
    <AdminAccessView
      access={{ status: wallet.status === 'connected' ? 'unavailable' : 'disconnected' }}
    />
  );
}
