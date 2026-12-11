'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { amountRead, symbolOr } from '@/features/contracts/format-read';
import { readText } from '@/features/contracts/read';
import { usePool } from '@/features/contracts/use-pool';
import { useWalletPosition } from '@/features/contracts/use-wallet-position';
import { PositionList } from '@/features/position/position-list';
import { readiness, useWallet, type Readiness } from '@/features/wallet/use-wallet';
import { NETWORK_NAME } from '@/lib/constants';
import { TransactionSteps } from './transaction-steps';

const MODES = [
  {
    value: 'stake',
    label: 'Stake',
    description: (symbol: string) => `Add ${symbol} to the staking pool.`,
    available: 'Available in wallet',
    note: 'Staking can need two wallet transactions: first approve, then stake.',
  },
  {
    value: 'unstake',
    label: 'Unstake',
    description: (symbol: string) => `Withdraw ${symbol} from the staking pool.`,
    available: 'Available to unstake',
    note: 'You can unstake up to your staked balance.',
  },
];

const NEXT_STEPS: Record<Readiness, string> = {
  disconnected: 'Connect a wallet to continue.',
  'wrong-network': `Switch to ${NETWORK_NAME} to continue.`,
  ready: 'Staking actions are not available yet.',
};

export function StakingWorkspace() {
  const nextStep = NEXT_STEPS[readiness(useWallet())];
  const [mode, setMode] = useState('stake');
  const { stakingToken, paused } = usePool();
  const { walletBalance, stakedBalance } = useWalletPosition();
  const symbol = symbolOr(stakingToken, '');
  const isPaused = paused.status === 'ready' && paused.value;

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
      {/* On narrow screens the position stays above the form. */}
      <div className="flex flex-col gap-4 xl:order-last">
        <PositionList />
        {/* The M2 unstake variant is not verified, so steps show for staking only. */}
        {mode === 'stake' ? <TransactionSteps /> : null}
      </div>
      <section aria-labelledby="manage-heading">
        <Card>
          <CardContent className="flex flex-col gap-4">
            <h2 id="manage-heading" className="text-2xl font-semibold">
              Manage stake
            </h2>
            <Tabs value={mode} onValueChange={setMode} className="gap-5">
              <TabsList>
                {MODES.map((item) => (
                  <TabsTrigger key={item.value} value={item.value} className="px-5">
                    {item.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {MODES.map((item) => (
                <TabsContent key={item.value} value={item.value} className="flex flex-col gap-3">
                  <p className="text-muted-foreground text-sm">
                    {item.description(symbol || 'tokens')}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={`${item.value}-amount`}>Amount to {item.value}</Label>
                    <Button variant="outline" size="sm" disabled>
                      Max
                    </Button>
                  </div>
                  <div className="relative">
                    <Input
                      id={`${item.value}-amount`}
                      inputMode="decimal"
                      placeholder="0.00"
                      className="h-12 pr-14 lg:h-12"
                      aria-describedby={`${item.value}-available ${item.value}-note`}
                      disabled
                    />
                    <span className="text-muted-foreground pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-semibold">
                      {symbol}
                    </span>
                  </div>
                  <p id={`${item.value}-available`} className="text-muted-foreground text-xs">
                    {item.available}:{' '}
                    {readText(
                      amountRead(
                        item.value === 'stake' ? walletBalance : stakedBalance,
                        stakingToken,
                      ),
                    )}
                  </p>
                  <p
                    id={`${item.value}-note`}
                    className="bg-info-surface rounded-md border p-4 text-sm"
                  >
                    {item.note}{' '}
                    {item.value === 'stake' && isPaused
                      ? 'The pool is paused, so new stakes are blocked.'
                      : nextStep}
                  </p>
                  <Button className="h-12 lg:h-12" disabled>
                    {item.label}
                  </Button>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
