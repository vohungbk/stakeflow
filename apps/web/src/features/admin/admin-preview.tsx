'use client';

import { SectionCard } from '@/components/section-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { symbolOr } from '@/features/contracts/format-read';
import { usePool } from '@/features/contracts/use-pool';

/** Disabled layout of the admin controls. Render it only for an authorized admin. It has no handlers. */
export function AdminPreview() {
  const symbol = symbolOr(usePool().rewardToken, '');

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,4fr)_minmax(0,3fr)]">
      <SectionCard
        id="funding-heading"
        title="Fund rewards"
        description={`Deposit ${symbol || 'reward tokens'} into the pool's reward balance.`}
      >
        <Label htmlFor="reward-amount">Reward amount</Label>
        <div className="relative">
          <Input
            id="reward-amount"
            inputMode="decimal"
            placeholder="0.00"
            className="h-12 pr-14 lg:h-12"
            aria-describedby="reward-hint"
            disabled
          />
          <span className="text-muted-foreground pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-semibold">
            {symbol}
          </span>
        </div>
        <p id="reward-hint" className="text-muted-foreground text-xs">
          Enter the amount of {symbol || 'reward tokens'} to fund.
        </p>
        <Button className="h-12 lg:h-12" disabled>
          Review funding
        </Button>
      </SectionCard>
      <SectionCard
        id="controls-heading"
        title="Pool controls"
        description="Review the requested change before confirming it in your wallet."
      >
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled>
            Pause pool
          </Button>
          <Button variant="outline" disabled>
            Unpause pool
          </Button>
        </div>
        <div className="flex flex-col gap-2 border-t pt-4 text-sm">
          <h3 className="font-semibold">Authorized admin view</h3>
          <p className="text-muted-foreground">
            Only authorized administrators can submit these operations. The smart contract makes the
            final authorization decision.
          </p>
        </div>
      </SectionCard>
    </div>
  );
}
