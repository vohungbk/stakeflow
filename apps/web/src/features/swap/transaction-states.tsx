import { Check, Clock, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

const pending = (
  <Badge variant="info">
    <Clock aria-hidden />
    Pending
  </Badge>
);

/** The static legend of the design. It does not reflect any transaction. */
export function TransactionStates() {
  return (
    <section aria-labelledby="states-title">
      <Card className="gap-2 p-6">
        <h2 id="states-title" className="text-lg font-semibold">
          Transaction states
        </h2>
        <p className="text-muted-foreground text-xs font-medium">
          Examples only · no active transaction
        </p>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <dt>Approval pending</dt>
            <dd>{pending}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt>Swap confirmation</dt>
            <dd>
              <Badge variant="neutral">
                <span aria-hidden className="bg-muted-foreground size-2 rounded-full" />
                Review
              </Badge>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt>Transaction pending</dt>
            <dd>{pending}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">Outcomes</dt>
            <dd className="flex gap-2">
              <Badge variant="success">
                <Check aria-hidden />
                Success
              </Badge>
              <Badge variant="neutral" className="bg-destructive-surface text-destructive">
                <X aria-hidden />
                Failed
              </Badge>
            </dd>
          </div>
        </dl>
      </Card>
    </section>
  );
}
