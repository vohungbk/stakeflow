import type { Metadata } from 'next';
import { TransactionHistory } from '@/features/history/transaction-history';

export const metadata: Metadata = { title: 'Transaction History' };

export default function TransactionsPage() {
  return <TransactionHistory />;
}
