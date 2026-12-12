import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { PortfolioDashboard } from '@/features/portfolio/dashboard/portfolio-dashboard';

export const metadata: Metadata = { title: 'Portfolio' };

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
