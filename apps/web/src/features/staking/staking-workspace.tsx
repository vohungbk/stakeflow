'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { symbolOr } from '@/features/contracts/format-read';
import { usePool } from '@/features/contracts/use-pool';
import { PositionList } from '@/features/position/position-list';
import { useTransaction } from '@/features/transactions/store';
import { TransactionStatus } from '@/features/transactions/transaction-status';
import { readiness, useWallet, type Readiness } from '@/features/wallet/use-wallet';
import { NETWORK_NAME } from '@/lib/constants';
import { ClaimRewards } from './claim-rewards';
import { StakeForm } from './stake-form';
import { UnstakeForm } from './unstake-form';

const NEXT_STEPS: Record<Readiness, string | undefined> = {
  disconnected: 'Connect a wallet to continue.',
  'wrong-network': `Switch to ${NETWORK_NAME} to continue.`,
  ready: undefined,
};

export function StakingWorkspace() {
  const wallet = useWallet();
  const ready = readiness(wallet);
  const account = wallet.status === 'connected' && ready === 'ready' ? wallet.address : undefined;
  const [mode, setMode] = useState('stake');
  const symbol = symbolOr(usePool().stakingToken, 'tokens');
  const transaction = useTransaction(account);
  const nextStep = NEXT_STEPS[ready];
  // A new key drops the entered amount and any open dialog of the previous account.
  const formKey = account ?? 'none';

  return (
    <div className="grid items-start gap-4 lg:gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
      {/* The mobile design has the form first. A narrow desktop keeps the position above it. */}
      <div className="flex flex-col gap-4 max-lg:order-last xl:order-last">
        <PositionList />
        <ClaimRewards key={formKey} account={account} />
      </div>
      <section aria-labelledby="manage-heading">
        <Card>
          <CardContent className="flex flex-col gap-4">
            <h2 id="manage-heading" className="text-2xl font-semibold">
              Manage stake
            </h2>
            {nextStep ? (
              <p className="bg-info-surface rounded-md border p-4 text-sm">{nextStep}</p>
            ) : null}
            <Tabs value={mode} onValueChange={setMode} className="gap-5">
              <TabsList className="max-lg:w-full">
                <TabsTrigger value="stake" className="px-5">
                  Stake
                </TabsTrigger>
                <TabsTrigger value="unstake" className="px-5">
                  Unstake
                </TabsTrigger>
              </TabsList>
              <TabsContent value="stake" className="flex flex-col gap-3">
                <p className="text-muted-foreground text-sm">Add {symbol} to the staking pool.</p>
                <StakeForm key={formKey} account={account} />
              </TabsContent>
              <TabsContent value="unstake" className="flex flex-col gap-3">
                <p className="text-muted-foreground text-sm">
                  Withdraw {symbol} from the staking pool.
                </p>
                <UnstakeForm key={formKey} account={account} />
              </TabsContent>
            </Tabs>
            {account && transaction ? (
              <TransactionStatus account={account} state={transaction} />
            ) : null}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
