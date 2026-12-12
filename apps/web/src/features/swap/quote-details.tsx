import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { SupportedAsset } from '@/features/portfolio';
import { cn } from '@/lib/utils';
import { FIGURES, quoteBadge, quoteFigures, quoteStateText, type Figure } from './quote-figures';
import { SlippageControl, type Slippage } from './slippage-control';
import type { SwapQuoteState } from './use-swap-quote';

interface QuoteProps {
  quote: SwapQuoteState;
  slippage: Slippage;
  hasAmount: boolean;
  from: SupportedAsset | undefined;
  to: SupportedAsset | undefined;
}

/** A missing figure is shown as missing, never as zero or a sample. */
function Rows({
  labels,
  values,
  className,
}: {
  labels: readonly Figure[];
  values: Partial<Record<Figure, string>>;
  className: string;
}) {
  return (
    <dl className="flex flex-col gap-2">
      {labels.map((label) => (
        <div key={label} className="flex items-center justify-between gap-2">
          <dt className={cn('text-muted-foreground', className)}>{label}</dt>
          <dd className={cn('text-right font-medium', className)}>
            {values[label] ?? (
              <>
                <span aria-hidden>—</span>
                <span className="sr-only">Not available</span>
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function StateText({ quote, hasAmount }: { quote: SwapQuoteState; hasAmount: boolean }) {
  const warning = quote.status === 'error' || (quote.status === 'ready' && quote.expired);

  return (
    <div className="flex items-center justify-between gap-2">
      <p
        role="status"
        className={cn('text-xs', warning ? 'text-warning' : 'text-muted-foreground')}
      >
        {quoteStateText(quote, hasAmount)}
      </p>
      {warning ? (
        <Button variant="outline" size="xs" onClick={quote.refresh}>
          Refresh
        </Button>
      ) : null}
    </div>
  );
}

function routeText(quote: SwapQuoteState): string {
  return (quote.status === 'ready' && quote.data.route) || 'Not available';
}

export function QuoteCard({ quote, slippage, hasAmount, from, to }: QuoteProps) {
  return (
    <section aria-labelledby="quote-title">
      <Card className="gap-2 p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 id="quote-title" className="text-lg font-semibold">
            Quote details
          </h2>
          <span className="text-info text-xs font-medium tracking-wide uppercase">
            {quoteBadge(quote)}
          </span>
        </div>
        <StateText quote={quote} hasAmount={hasAmount} />
        <Rows labels={FIGURES} values={quoteFigures(quote, from, to)} className="text-sm" />
        <div className="border-t pt-2">
          <SlippageControl slippage={slippage} />
        </div>
        <div className="bg-secondary flex flex-col gap-1.5 rounded-md border px-3 py-2.5">
          <p className="text-sm font-semibold">Route &amp; provider</p>
          <p className="text-muted-foreground text-xs font-medium break-words">
            Uniswap · {routeText(quote)}
          </p>
        </div>
      </Card>
    </section>
  );
}

/** The mobile design puts a shorter version inside the swap card. */
export function CompactQuote({ quote, slippage, hasAmount, from, to }: QuoteProps) {
  return (
    <div className="bg-secondary flex flex-col gap-2 rounded-md border p-3">
      <StateText quote={quote} hasAmount={hasAmount} />
      <Rows
        labels={['Exchange rate', 'Price impact', 'Network fee']}
        values={quoteFigures(quote, from, to)}
        className="text-xs"
      />
      <SlippageControl slippage={slippage} compact />
      <p className="text-muted-foreground text-xs font-medium break-words">
        Route: {routeText(quote)}
      </p>
    </div>
  );
}
