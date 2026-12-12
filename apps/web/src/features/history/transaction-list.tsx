import type { Transaction } from '@stakeflow/shared';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StatusBadge, TypeLabel } from './badges';
import { eventAmount, formatTimestamp, shortHash, type Tokens } from './presentation';

/** The amount of the event that gives the transaction its type, and how many events follow. */
function summary(transaction: Transaction, tokens: Tokens): string {
  const event = transaction.events.find((item) => item.type === transaction.type);
  const amount = eventAmount(event, tokens) ?? '—';
  const others = transaction.events.length - 1;
  return others > 0 ? `${amount} (+${others} more)` : amount;
}

function DetailsButton({
  transaction,
  onSelect,
}: {
  transaction: Transaction;
  onSelect: (transaction: Transaction) => void;
}) {
  return (
    <Button
      variant="outline"
      size="sm"
      className="h-11 lg:h-8"
      aria-haspopup="dialog"
      onClick={() => onSelect(transaction)}
    >
      Details
      <span className="sr-only">of transaction {shortHash(transaction.hash)}</span>
    </Button>
  );
}

/** A table when the container is wide enough, otherwise stacked cards. */
export function TransactionList({
  transactions,
  tokens,
  onSelect,
}: {
  transactions: Transaction[];
  tokens: Tokens;
  onSelect: (transaction: Transaction) => void;
}) {
  return (
    <div className="@container">
      <div className="hidden overflow-hidden rounded-md border @3xl:block">
        <Table>
          <TableHeader className="bg-secondary">
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Transaction hash</TableHead>
              <TableHead className="hidden @4xl:table-cell">Block</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>
                <span className="sr-only">Details</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((transaction) => (
              <TableRow key={transaction.hash} className="h-14">
                <TableCell>
                  <TypeLabel type={transaction.type} />
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {summary(transaction, tokens)}
                </TableCell>
                <TableCell className="font-mono" title={transaction.hash}>
                  {shortHash(transaction.hash)}
                </TableCell>
                <TableCell className="hidden tabular-nums @4xl:table-cell">
                  {transaction.blockNumber ?? '—'}
                </TableCell>
                <TableCell>{formatTimestamp(transaction.blockTimestamp)}</TableCell>
                <TableCell>
                  <StatusBadge status={transaction.status} />
                </TableCell>
                <TableCell className="text-right">
                  <DetailsButton transaction={transaction} onSelect={onSelect} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul className="flex flex-col gap-3 @3xl:hidden">
        {transactions.map((transaction) => (
          <li key={transaction.hash} className="flex flex-col gap-2 rounded-md border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <TypeLabel type={transaction.type} />
              <StatusBadge status={transaction.status} />
            </div>
            <p className="break-words tabular-nums">{summary(transaction, tokens)}</p>
            <p className="text-muted-foreground text-sm">
              {formatTimestamp(transaction.blockTimestamp)} · Block {transaction.blockNumber}
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground font-mono text-sm">
                {shortHash(transaction.hash)}
              </span>
              <DetailsButton transaction={transaction} onSelect={onSelect} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
