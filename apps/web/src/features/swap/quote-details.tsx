import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { SlippageControl, type Slippage } from './slippage-control';

/** There is no quote source yet. A missing figure is shown as missing, never as a sample. */
function Rows({ labels, className }: { labels: string[]; className: string }) {
  return (
    <dl className="flex flex-col gap-2">
      {labels.map((label) => (
        <div key={label} className="flex items-center justify-between gap-2">
          <dt className={cn('text-muted-foreground', className)}>{label}</dt>
          <dd className={cn('font-medium', className)}>
            <span aria-hidden>—</span>
            <span className="sr-only">Not available</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function hint(hasAmount: boolean): string {
  return hasAmount
    ? 'Quotes are not available yet.'
    : 'Enter an amount. Quotes are not available yet.';
}

export function QuoteCard({ slippage, hasAmount }: { slippage: Slippage; hasAmount: boolean }) {
  return (
    <section aria-labelledby="quote-title">
      <Card className="gap-2 p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 id="quote-title" className="text-lg font-semibold">
            Quote details
          </h2>
          <span className="text-info text-xs font-medium tracking-wide uppercase">Unavailable</span>
        </div>
        <p className="text-muted-foreground text-xs">{hint(hasAmount)}</p>
        <Rows
          labels={['Exchange rate', 'Minimum received', 'Price impact', 'Network fee']}
          className="text-sm"
        />
        <div className="border-t pt-2">
          <SlippageControl slippage={slippage} />
        </div>
        <div className="bg-secondary flex flex-col gap-1.5 rounded-md border px-3 py-2.5">
          <p className="text-sm font-semibold">Route &amp; provider</p>
          <p className="text-muted-foreground text-xs font-medium">Not available yet</p>
        </div>
      </Card>
    </section>
  );
}

/** The mobile design puts a shorter version inside the swap card. */
export function CompactQuote({ slippage, hasAmount }: { slippage: Slippage; hasAmount: boolean }) {
  return (
    <div className="bg-secondary flex flex-col gap-2 rounded-md border p-3">
      <p className="text-muted-foreground text-xs">{hint(hasAmount)}</p>
      <Rows labels={['Exchange rate', 'Price impact', 'Network fee']} className="text-xs" />
      <SlippageControl slippage={slippage} compact />
      <p className="text-muted-foreground text-xs font-medium">Route: not available yet</p>
    </div>
  );
}
