import { SectionCard } from '@/components/section-card';
import { UNAVAILABLE } from '@/lib/constants';

const ROWS = ['Wallet balance', 'Staked amount', 'Pending rewards'];

export function PositionList() {
  return (
    <SectionCard id="position-heading" title="Your position">
      <dl className="divide-y">
        {ROWS.map((label) => (
          <div key={label} className="flex items-center justify-between gap-2 py-3">
            <dt className="text-muted-foreground text-sm">{label}</dt>
            <dd className="font-medium tabular-nums">{UNAVAILABLE}</dd>
          </div>
        ))}
      </dl>
    </SectionCard>
  );
}
