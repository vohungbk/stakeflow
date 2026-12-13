import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { WalletRecentTransactions } from '@/features/history/wallet-recent-transactions';
import { PoolOverview } from '@/features/pool/pool-overview';
import { PositionSummary } from '@/features/position/position-summary';
import { QuickActions } from '@/features/position/quick-actions';
import { DashboardWalletCard } from '@/features/wallet/dashboard-wallet-card';
import { APP_NAME } from '@/lib/constants';
import { env } from '@/lib/env';
import { pageMetadata, SITE_DESCRIPTION } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  description: SITE_DESCRIPTION,
  path: '/dashboard',
  index: true,
});

// The dashboard is the home page: `/` redirects here.
const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${env.siteUrl}/#website`,
      url: `${env.siteUrl}/`,
      name: APP_NAME,
      inLanguage: 'en',
    },
    {
      '@type': 'WebApplication',
      '@id': `${env.siteUrl}/#app`,
      url: `${env.siteUrl}/dashboard`,
      name: APP_NAME,
      description: SITE_DESCRIPTION,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      browserRequirements: 'Requires JavaScript. Transactions need an Ethereum wallet on Sepolia.',
      isPartOf: { '@id': `${env.siteUrl}/#website` },
    },
  ],
};

export default function DashboardPage() {
  return (
    <>
      {/* Every value is a constant, so nothing here needs HTML escaping. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <PageHeader
        title="Dashboard"
        description="Track the staking pool, your position, and recent activity."
      />
      <div className="flex flex-col gap-4 lg:gap-6">
        <DashboardWalletCard />
        <PoolOverview />
        {/* The mobile design has the quick actions above the balances. */}
        <div className="max-lg:order-1">
          <PositionSummary />
        </div>
        <QuickActions />
        <div className="max-lg:order-2">
          <WalletRecentTransactions />
        </div>
      </div>
    </>
  );
}
