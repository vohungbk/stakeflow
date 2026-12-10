import { SectionCard } from '@/components/section-card';
import { Badge } from '@/components/ui/badge';
import {
  CHAIN_ID,
  NETWORK_NAME,
  POOL_NAME,
  TOKEN_NAME,
  TOKEN_SYMBOL,
  UNAVAILABLE,
} from '@/lib/constants';

const FIELDS = [
  { label: 'Staking token', value: TOKEN_SYMBOL, detail: `${TOKEN_NAME} · ERC-20` },
  { label: 'Reward token', value: UNAVAILABLE },
  { label: 'Total staked', value: UNAVAILABLE },
  { label: 'Network', value: NETWORK_NAME, detail: `Testnet · Chain ID ${CHAIN_ID}` },
];

export function AdminPoolOverview() {
  return (
    <SectionCard
      id="admin-pool-heading"
      title="Pool overview"
      description={POOL_NAME}
      aside={<Badge variant="neutral">Status unavailable</Badge>}
    >
      <dl className="grid gap-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-4">
        {FIELDS.map((field) => (
          <div key={field.label} className="flex flex-col gap-1">
            <dt className="text-muted-foreground text-xs">{field.label}</dt>
            <dd className="text-lg font-semibold">{field.value}</dd>
            {field.detail ? (
              <dd className="text-muted-foreground text-sm">{field.detail}</dd>
            ) : null}
          </div>
        ))}
      </dl>
    </SectionCard>
  );
}
