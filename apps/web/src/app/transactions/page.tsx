import { ArrowUpRight } from 'lucide-react';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { SectionCard } from '@/components/section-card';
import { Button } from '@/components/ui/button';
import { SampleNotice } from '@/features/history/sample-notice';
import { TransactionHistory } from '@/features/history/transaction-history';
import { NETWORK_NAME } from '@/lib/constants';
import { SEPOLIA_EXPLORER_URL } from '@/lib/explorer';

export const metadata: Metadata = { title: 'Transactions' };

export default function TransactionsPage() {
  return (
    <>
      <PageHeader
        title="Transactions"
        description={`Review staking and reward activity on ${NETWORK_NAME}.`}
      />
      <SectionCard
        id="history-heading"
        title="Transaction history"
        description="New on-chain events can take some time to appear."
        aside={
          <Button variant="link" className="text-selected-foreground px-0 has-[>svg]:px-0" asChild>
            <a href={SEPOLIA_EXPLORER_URL} target="_blank" rel="noreferrer">
              View Sepolia explorer
              <ArrowUpRight aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </Button>
        }
      >
        <SampleNotice />
        <TransactionHistory />
      </SectionCard>
    </>
  );
}
