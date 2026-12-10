import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { WalletInfo } from '@/features/wallet/wallet-info';

export const metadata: Metadata = { title: 'Settings' };

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        description="Review your wallet connection and current network."
      />
      <WalletInfo />
    </>
  );
}
