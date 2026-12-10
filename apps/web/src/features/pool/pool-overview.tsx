import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { POOL_NAME, TOKEN_NAME, TOKEN_SYMBOL, UNAVAILABLE } from '@/lib/constants';

// FR-03 values. The M2 pool card does not show them. Total staked and status are above.
// Addresses, funding and rate stay unavailable until the contracts exist.
const DETAILS = [
  { label: 'Staking token', value: `${TOKEN_NAME} (${TOKEN_SYMBOL})` },
  { label: 'Staking token address', value: UNAVAILABLE },
  { label: 'Reward token', value: UNAVAILABLE },
  { label: 'Reward funding', value: UNAVAILABLE },
  { label: 'Reward rate', value: UNAVAILABLE },
];

function PoolGraphic() {
  return (
    <svg viewBox="0 0 186 102" className="text-primary hidden h-24 w-44 sm:block" aria-hidden>
      {[1, 0.8, 0.6, 0.4].map((scale) => (
        <path
          key={scale}
          d="M93 1 185 51 93 101 1 51Z"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.6"
          vectorEffect="non-scaling-stroke"
          transform={`translate(93 51) scale(${scale}) translate(-93 -51)`}
        />
      ))}
      <path d="M93 41 111 51 93 61 75 51Z" className="fill-focus" />
    </svg>
  );
}

export function PoolOverview() {
  return (
    <section aria-labelledby="pool-heading">
      <Card>
        <CardContent className="flex flex-col gap-6 lg:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-2">
              <p className="text-selected-foreground text-xs font-medium tracking-wide uppercase">
                Pool overview
              </p>
              <h2 id="pool-heading" className="text-2xl font-semibold">
                {POOL_NAME}
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <Badge variant="neutral">Status unavailable</Badge>
                <span className="text-muted-foreground text-sm">ERC-20 staking</span>
              </div>
            </div>
            <PoolGraphic />
            <div className="flex flex-col gap-1 md:items-end">
              <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                Total staked in pool
              </p>
              <p className="text-3xl font-bold tabular-nums lg:text-4xl">{UNAVAILABLE}</p>
              <p className="text-muted-foreground text-sm">Across all pool participants</p>
            </div>
          </div>
          <dl className="grid gap-4 border-t pt-4 sm:grid-cols-3">
            {DETAILS.map((detail) => (
              <div key={detail.label} className="flex flex-col gap-1">
                <dt className="text-muted-foreground text-xs">{detail.label}</dt>
                <dd className="text-sm font-semibold break-all">{detail.value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </section>
  );
}
