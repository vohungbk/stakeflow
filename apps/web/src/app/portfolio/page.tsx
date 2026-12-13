import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { PortfolioDashboard } from '@/features/portfolio/dashboard/portfolio-dashboard';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Portfolio',
  description:
    'Track the wallet balances, staking position and USD value of your Ethereum Sepolia test assets in one place.',
  path: '/portfolio',
  index: false,
});

export default function PortfolioPage() {
  return (
    <>
      <PageHeader
        title="Portfolio"
        description="Track wallet holdings, portfolio performance, and recent activity."
      />
      <PortfolioDashboard />
    </>
  );
}
