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
import { AssetIcon } from '@/features/portfolio/dashboard/asset-icon';
import { NETWORK_NAME } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { StatusBadge, TypeLabel } from './badges';
import { eventAmount, formatTimestamp, shortHash, swapAmount, type Tokens } from './presentation';

/** The network column is narrow. Every listed transaction is on Sepolia. */
const NETWORK = NETWORK_NAME.replace('Ethereum ', '');

/** The assets and amounts of one row. A swap shows input and output. */
export function describe(transaction: Transaction, tokens: Tokens) {
  const { swap } = transaction;
  if (swap) {
    const paid = swapAmount(swap.amountIn, swap.tokenIn) ?? '—';
    const received = swapAmount(swap.amountOut, swap.tokenOut) ?? '—';
    return {
      symbol: null,
      asset: `${swap.tokenIn.symbol}/${swap.tokenOut?.symbol ?? '—'}`,
      amount: `${paid} → ${received}`,
    };
  }

  const event = transaction.events.find((item) => item.type === transaction.type);
  const token = event?.token ? tokens[event.token] : undefined;
  const symbol = token?.symbol.status === 'ready' ? token.symbol.value : null;
  const text = eventAmount(event, tokens);
  const amount = text && symbol ? text.replace(` ${symbol}`, '') : (text ?? '—');
  const others = transaction.events.length - 1;

  return {
    symbol,
    asset: symbol ?? '—',
    amount: others > 0 ? `${amount} (+${others} more)` : amount,
  };
}

function Asset({ symbol, asset }: { symbol: string | null; asset: string }) {
  return (
    <span className="flex items-center gap-2 font-semibold">
      {symbol ? <AssetIcon symbol={symbol} className="size-8" /> : null}
      {asset}
    </span>
  );
}

function ViewButton({
  transaction,
  onSelect,
}: {
  transaction: Transaction;
  onSelect: (transaction: Transaction) => void;
}) {
  return (
    <Button
      variant="link"
      size="sm"
      className="text-info h-11 px-1 lg:h-8"
      aria-haspopup="dialog"
      onClick={() => onSelect(transaction)}
    >
      View
      <span className="sr-only">transaction {shortHash(transaction.hash)}</span>
    </Button>
  );
}

/** The history columns. A table when the container is wide enough, otherwise stacked cards. */
export function HistoryTable({
  transactions,
  tokens,
  selectedHash,
  onSelect,
}: {
  transactions: Transaction[];
  tokens: Tokens;
  selectedHash: string | undefined;
  onSelect: (transaction: Transaction) => void;
}) {
  const rows = transactions.map((transaction) => ({
    transaction,
    ...describe(transaction, tokens),
  }));

  return (
    <div className="@container">
      <div className="hidden @4xl:block">
        <Table>
          <TableHeader>
            <TableRow>
              {['Type', 'Asset', 'Amount', 'Network', 'Date & time', 'Status', 'Tx hash'].map(
                (heading) => (
                  <TableHead key={heading} className="text-muted-foreground text-xs uppercase">
                    {heading}
                  </TableHead>
                ),
              )}
              <TableHead>
                <span className="sr-only">Details</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ transaction, symbol, asset, amount }) => (
              <TableRow
                key={transaction.hash}
                className={cn('h-14', transaction.hash === selectedHash && 'bg-selected')}
              >
                <TableCell>
                  <TypeLabel type={transaction.type} />
                </TableCell>
                <TableCell>
                  <Asset symbol={symbol} asset={asset} />
                </TableCell>
                <TableCell className="tabular-nums">{amount}</TableCell>
                <TableCell className="text-muted-foreground text-xs">{NETWORK}</TableCell>
                <TableCell className="text-muted-foreground text-xs">
                  {formatTimestamp(transaction.blockTimestamp)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={transaction.status} />
                </TableCell>
                <TableCell
                  className="text-muted-foreground font-mono text-xs"
                  title={transaction.hash}
                >
                  {`${transaction.hash.slice(0, 6)}…${transaction.hash.slice(-4)}`}
                </TableCell>
                <TableCell className="text-right">
                  <ViewButton transaction={transaction} onSelect={onSelect} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul className="flex flex-col gap-3 @4xl:hidden">
        {rows.map(({ transaction, symbol, asset, amount }) => (
          <li key={transaction.hash} className="flex flex-col gap-2 rounded-md border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <TypeLabel type={transaction.type} />
              <StatusBadge status={transaction.status} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Asset symbol={symbol} asset={asset} />
              <p className="break-words tabular-nums">{amount}</p>
            </div>
            <p className="text-muted-foreground text-sm">
              {formatTimestamp(transaction.blockTimestamp)} · {NETWORK}
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground font-mono text-sm">
                {shortHash(transaction.hash)}
              </span>
              <ViewButton transaction={transaction} onSelect={onSelect} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
