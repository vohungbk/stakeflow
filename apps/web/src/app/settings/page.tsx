import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { WalletInfo } from '@/features/wallet/wallet-info';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Settings',
  description: 'Review your wallet connection and current network in StakeFlow.',
  path: '/settings',
  index: false,
});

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
