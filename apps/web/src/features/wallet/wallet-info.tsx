'use client';

import { NetworkIndicator } from '@/components/layout/network-indicator';
import { SectionCard } from '@/components/section-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CHAIN_ID, NETWORK_NAME } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { SwitchNetworkButton } from './switch-network-button';
import { useWallet, type Wallet } from './use-wallet';
import { useDisconnectWallet } from './use-disconnect-wallet';

const STATUS_LABEL = {
  disconnected: 'Not connected',
  connecting: 'Connecting',
  connected: 'Connected',
};

function networkDescription(wallet: Wallet): string {
  const supported = `Chain ID ${CHAIN_ID} · Testnet only`;
  if (wallet.status !== 'connected') {
    return `${supported}. Network status is unknown until a wallet is connected.`;
  }
  if (wallet.network === 'sepolia') return supported;

  const expected = `Expected: ${NETWORK_NAME} · Chain ID ${CHAIN_ID}`;
  if (wallet.network === 'unsupported') {
    return `${expected}. Your wallet is on chain ID ${wallet.chainId}.`;
  }
  return `${expected}. Your wallet did not report its network.`;
}

function WrongNetworkCard({ title }: { title: string }) {
  return (
    <section aria-labelledby="wrong-network-heading">
      <Card className="border-warning bg-warning-surface gap-4">
        <CardContent className="flex flex-col gap-4">
          <h2 id="wrong-network-heading" className="text-warning text-lg font-semibold">
            {title}
          </h2>
          <p>Switch to {NETWORK_NAME} to use StakeFlow on the supported testnet.</p>
          <SwitchNetworkButton
            variant="default"
            label={`Switch to ${NETWORK_NAME}`}
            className="h-12 lg:h-12"
          />
        </CardContent>
      </Card>
    </section>
  );
}

/** Below `lg` the badge sits beside the title and the address is stacked, as in the mobile design. */
function ConnectedWalletCard({ wallet }: { wallet: Wallet }) {
  const connected = wallet.status === 'connected';

  return (
    <section aria-labelledby="wallet-heading">
      <Card className="gap-4">
        <CardContent className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-4 lg:gap-y-1">
          <h2 id="wallet-heading" className="text-lg font-semibold">
            Connected wallet
          </h2>
          <Badge variant={connected ? 'success' : 'neutral'} className="gap-2 p-2 lg:row-span-2">
            <span className="size-2 rounded-full bg-current" aria-hidden />
            {STATUS_LABEL[wallet.status]}
          </Badge>
          <p className="text-muted-foreground col-span-2 text-sm lg:col-span-1">
            The wallet currently connected to StakeFlow.
          </p>
        </CardContent>
        <CardContent>
          <dl className="flex flex-col gap-2 text-xs font-medium tracking-wide lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:border-t lg:pt-4 lg:tracking-normal">
            <dt className="text-muted-foreground lg:text-sm lg:font-semibold">Wallet address</dt>
            <dd className={cn('lg:text-base', connected && 'break-all')}>
              {connected ? wallet.address : STATUS_LABEL[wallet.status]}
            </dd>
          </dl>
        </CardContent>
      </Card>
    </section>
  );
}

export function WalletInfo() {
  const wallet = useWallet();
  const disconnect = useDisconnectWallet();
  const connected = wallet.status === 'connected';

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      {wallet.status === 'connected' && wallet.network !== 'sepolia' ? (
        <WrongNetworkCard
          title={wallet.network === 'unsupported' ? 'Wrong network' : 'Network unknown'}
        />
      ) : null}
      <ConnectedWalletCard wallet={wallet} />
      <SectionCard
        id="network-heading"
        title="Current network"
        description={networkDescription(wallet)}
        aside={<NetworkIndicator />}
      />
      <SectionCard
        id="session-heading"
        title="Wallet session"
        description="Disconnecting ends this wallet session. It does not change your on-chain position."
        aside={
          <Button
            variant="outline"
            className="h-12 max-lg:w-full lg:h-12"
            disabled={!connected}
            onClick={disconnect}
          >
            Disconnect wallet
          </Button>
        }
      />
    </div>
  );
}
