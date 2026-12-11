import { ArrowUpRight } from 'lucide-react';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { TransactionHistory } from '@/features/history/transaction-history';
import { NETWORK_NAME } from '@/lib/constants';
import { SEPOLIA_EXPLORER_URL } from '@/lib/explorer';

export const metadata: Metadata = { title: 'Transaction History' };

export default function TransactionsPage() {
  return (
    <>
      <PageHeader
        title="Transaction History"
        description={`View your on-chain staking and reward activity on ${NETWORK_NAME}.`}
      />
      <TransactionHistory />
      <Button variant="link" className="text-selected-foreground mt-3 px-0 has-[>svg]:px-0" asChild>
        <a href={SEPOLIA_EXPLORER_URL} target="_blank" rel="noreferrer">
          View Sepolia explorer
          <ArrowUpRight aria-hidden />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </Button>
    </>
  );
}
