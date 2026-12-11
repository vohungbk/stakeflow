'use client';

import { isAddressEqual } from 'viem';
import { usePool } from '@/features/contracts/use-pool';
import { useWallet } from '@/features/wallet/use-wallet';
import { AdminAccessView, type AdminAccess } from './admin-access';

/** Only the wallet that equals the on-chain `owner()` sees the admin controls. */
export function WalletAdminAccess() {
  const wallet = useWallet();
  const { owner } = usePool();

  let access: AdminAccess;
  if (wallet.status !== 'connected') access = { status: 'disconnected' };
  else if (wallet.network !== 'sepolia') access = { status: 'wrong-network' };
  else if (owner.status !== 'ready') access = { status: owner.status };
  else if (isAddressEqual(owner.value, wallet.address))
    access = { status: 'authorized', address: wallet.address };
  else access = { status: 'denied', address: wallet.address };

  return <AdminAccessView access={access} />;
}
