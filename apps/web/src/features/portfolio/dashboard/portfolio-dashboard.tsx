'use client';

import { TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { SectionCard } from '@/components/section-card';
import { ErrorState } from '@/components/states/error-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ConnectWalletPrompt } from '@/features/wallet/connect-wallet-prompt';
import { SwitchNetworkButton } from '@/features/wallet/switch-network-button';
import { WalletMenu } from '@/features/wallet/wallet-menu';
import { NETWORK_NAME } from '@/lib/constants';
import { usePortfolioValuation } from '../use-portfolio-valuation';
import { AllocationPanel } from './allocation-panel';
import { AssetsTable } from './assets-table';
import { OverviewPanel } from './overview-panel';
import { RecentActivity } from './recent-activity';

function Notice({ children }: { children: string }) {
  return (
    <p
      role="status"
      className="bg-warning-surface text-warning flex items-center gap-2 rounded-md px-4 py-3 text-sm"
    >
      <TriangleAlert className="size-4 shrink-0" aria-hidden />
      {children}
    </p>
  );
}

function LoadingBody() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Loading portfolio</span>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
      <Skeleton className="h-56" />
    </div>
  );
}

export function PortfolioDashboard() {
  const portfolio = usePortfolioValuation();
  const { status, valuation } = portfolio;

  let body;
  if (status === 'disconnected') {
    body = (
      <SectionCard id="portfolio-connect" title="Wallet not connected">
        <ConnectWalletPrompt
          description="Connect your wallet to view your holdings and their value."
          action={<WalletMenu variant="default" />}
        />
      </SectionCard>
    );
  } else if (status === 'connecting' || status === 'loading') {
    body = <LoadingBody />;
  } else if (status === 'unsupported-network') {
    body = (
      <SectionCard
        id="portfolio-network"
        title="Wrong network"
        description={`Switch your wallet to ${NETWORK_NAME} to view your portfolio.`}
      >
        <SwitchNetworkButton />
      </SectionCard>
    );
  } else if (status === 'error' || !valuation) {
    body = (
      <ErrorState
        title="Could not load your balances"
        description="The network did not return your balances. No values are shown. Try again."
        action={
          <Button variant="outline" onClick={() => void portfolio.refetch()}>
            Retry
          </Button>
        }
      />
    );
  } else {
    body = (
      <>
        {portfolio.pricesUnavailable ? (
          <Notice>
            Market prices are unavailable. Balances are shown without USD values. Try again later.
          </Notice>
        ) : null}
        {portfolio.priceRefreshFailed ? (
          <Notice>
            Prices could not be refreshed. The last known prices are shown and are marked stale when
            they are old.
          </Notice>
        ) : null}
        {/* Below `lg` the two panels join the outer stack, so the assets can sit between them. */}
        <div className="contents gap-6 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <OverviewPanel valuation={valuation} />
          <div className="flex flex-col *:flex-1 max-lg:order-1">
            <AllocationPanel valuation={valuation} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 lg:hidden">
          <Button className="h-12" asChild>
            <Link href="/trade">Trade tokens</Link>
          </Button>
          <Button variant="outline" className="h-12" asChild>
            <Link href="/transactions">View activity</Link>
          </Button>
        </div>
        <AssetsTable valuation={valuation} />
        {portfolio.attribution ? (
          <p className="text-muted-foreground -mt-3 text-xs">
            <a
              href={portfolio.attribution.url}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2"
            >
              {portfolio.attribution.text}
            </a>
          </p>
        ) : null}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      {body}
      <div className="empty:hidden max-lg:order-2">
        <RecentActivity />
      </div>
    </div>
  );
}
