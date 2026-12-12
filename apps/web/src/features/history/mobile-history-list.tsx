import type { Transaction } from '@stakeflow/shared';
import { ArrowRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { MobileStatusBadge, TypeBadge } from './badges';
import { describe } from './history-table';
import { formatUtc, type Tokens } from './presentation';

/** The transaction cards of the mobile design. The whole card opens the details. */
export function MobileHistoryList({
  transactions,
  tokens,
  onSelect,
}: {
  transactions: Transaction[];
  tokens: Tokens;
  onSelect: (transaction: Transaction) => void;
}) {
  return (
    <ul className="flex flex-col gap-2">
      {transactions.map((transaction) => {
        const { symbol, asset, amount } = describe(transaction, tokens);

        return (
          <li key={transaction.hash}>
            <Card className="relative gap-2 p-3">
              <div className="flex items-center justify-between gap-2">
                <TypeBadge type={transaction.type} />
                <MobileStatusBadge status={transaction.status} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2">
                <p className="text-sm font-semibold break-words tabular-nums">
                  {symbol ? `${asset} · ${amount} ${symbol}` : null}
                  {!symbol && transaction.swap ? `${asset} · ${amount}` : null}
                  {!symbol && !transaction.swap ? amount : null}
                </p>
                <p className="text-muted-foreground text-xs font-medium">
                  {formatUtc(transaction.blockTimestamp, true)}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground text-xs font-medium">
                  {`${transaction.hash.slice(0, 6)}…${transaction.hash.slice(-4)}`}
                </span>
                <button
                  type="button"
                  className="text-info focus-visible:after:ring-ring/50 flex items-center gap-1 text-sm font-semibold outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-[3px]"
                  onClick={() => onSelect(transaction)}
                >
                  View details
                  <span className="sr-only">of transaction {transaction.hash.slice(0, 10)}</span>
                  <ArrowRight className="size-4" aria-hidden />
                </button>
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
