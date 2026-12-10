import { SectionCard } from '@/components/section-card';
import { Button } from '@/components/ui/button';

export function QuickActions() {
  return (
    <SectionCard
      id="actions-heading"
      title="Quick actions"
      description="Connect your wallet to enable staking actions."
      aside={
        <div className="grid w-full grid-cols-3 gap-3 md:w-auto" role="group" aria-label="Actions">
          {['Stake', 'Unstake', 'Claim'].map((label) => (
            <Button key={label} variant="outline" className="md:w-28" disabled>
              {label}
            </Button>
          ))}
        </div>
      }
    />
  );
}
