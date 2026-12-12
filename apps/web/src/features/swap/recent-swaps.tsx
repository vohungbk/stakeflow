import Link from 'next/link';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export function RecentSwaps() {
  return (
    <section aria-labelledby="recent-swaps-title">
      <Card className="gap-2.5 px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="recent-swaps-title" className="text-lg font-semibold">
            Recent swaps
          </h2>
          <Link href="/transactions" className="text-info text-sm font-semibold">
            View transaction history →
          </Link>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              {['Pair', 'Amount', 'Status', 'Date'].map((heading) => (
                <TableHead key={heading} className="text-muted-foreground text-xs uppercase">
                  {heading}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell colSpan={4} className="text-muted-foreground py-6 text-center">
                Your swaps are listed in the transaction history.
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Card>
    </section>
  );
}
