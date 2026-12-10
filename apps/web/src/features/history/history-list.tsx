import { Check, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { explorerTxUrl } from '@/lib/explorer';
import type { HistoryEntry, HistoryEventType } from './types';

const TYPE_LABELS: Record<HistoryEventType, string> = {
  stake: 'Stake',
  unstake: 'Unstake',
  claim: 'Claim',
  'reward-funding': 'Reward funding',
};

function StatusBadge({ status }: { status: HistoryEntry['status'] }) {
  return status === 'finalized' ? (
    <Badge variant="success">
      <Check aria-hidden />
      Finalized
    </Badge>
  ) : (
    <Badge variant="info">
      <Clock aria-hidden />
      Indexed
    </Badge>
  );
}

/** Links only a well-formed transaction hash, so placeholder values stay plain text. */
function TransactionHash({ hash }: { hash: string }) {
  const url = explorerTxUrl(hash);

  return url ? (
    <a href={url} target="_blank" rel="noreferrer" className="rounded-sm underline">
      {hash}
    </a>
  ) : (
    hash
  );
}

/** Table on wide screens, stacked list on narrow screens. */
export function HistoryList({ entries }: { entries: HistoryEntry[] }) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-md border md:block">
        <Table>
          <TableHeader className="bg-secondary">
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Transaction hash</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Timestamp</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((entry) => (
              <TableRow key={entry.id} className="h-14">
                <TableCell>{TYPE_LABELS[entry.type]}</TableCell>
                <TableCell className="text-right tabular-nums">{entry.amount}</TableCell>
                <TableCell className="font-mono">
                  <TransactionHash hash={entry.hash} />
                </TableCell>
                <TableCell>
                  <StatusBadge status={entry.status} />
                </TableCell>
                <TableCell>{entry.timestamp}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul className="flex flex-col gap-3 md:hidden">
        {entries.map((entry) => (
          <li key={entry.id} className="flex flex-col gap-2 rounded-md border p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{TYPE_LABELS[entry.type]}</span>
              <StatusBadge status={entry.status} />
            </div>
            <p className="tabular-nums">{entry.amount}</p>
            <p className="text-muted-foreground font-mono text-sm break-all">
              <TransactionHash hash={entry.hash} />
            </p>
            <p className="text-muted-foreground text-sm">{entry.timestamp}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
