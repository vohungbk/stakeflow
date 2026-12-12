'use client';

import { NetworkIndicator } from '@/components/layout/network-indicator';
import { SectionCard } from '@/components/section-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CHAIN_ID } from '@/lib/constants';
import { SwitchNetworkButton } from './switch-network-button';
import { readiness, useWallet, type Wallet } from './use-wallet';
import { useDisconnectWallet } from './use-disconnect-wallet';

const STATUS_LABEL = {
  disconnected: 'Not connected',
  connecting: 'Connecting',
  connected: 'Connected',
};

function networkDescription(wallet: Wallet): string {
  const supported = `Supported: chain ID ${CHAIN_ID}, testnet only.`;
  if (wallet.status !== 'connected') {
    return `${supported} Network status is unknown until a wallet is connected.`;
  }
  if (wallet.network === 'sepolia') return `${supported} Your wallet is on this network.`;
  if (wallet.network === 'unsupported') {
    return `${supported} Your wallet is on another network, chain ID ${wallet.chainId}.`;
  }
  return `${supported} Your wallet did not report its network.`;
}

export function WalletInfo() {
  const wallet = useWallet();
  const disconnect = useDisconnectWallet();
  const connected = wallet.status === 'connected';

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <SectionCard
        id="wallet-heading"
        title="Connected wallet"
        description="The wallet currently connected to StakeFlow."
        aside={
          <Badge variant={connected ? 'success' : 'neutral'}>{STATUS_LABEL[wallet.status]}</Badge>
        }
      >
        <dl className="flex flex-col gap-1 border-t pt-4 text-sm sm:flex-row sm:justify-between">
          <dt className="text-muted-foreground font-semibold">Wallet address</dt>
          <dd className={connected ? 'font-mono font-medium break-all' : 'font-medium'}>
            {connected ? wallet.address : STATUS_LABEL[wallet.status]}
          </dd>
        </dl>
      </SectionCard>
      <SectionCard
        id="network-heading"
        title="Current network"
        description={networkDescription(wallet)}
        aside={<NetworkIndicator />}
      >
        {readiness(wallet) === 'wrong-network' ? <SwitchNetworkButton /> : null}
      </SectionCard>
      <SectionCard
        id="session-heading"
        title="Wallet session"
        description="Disconnecting ends this wallet session. It does not change your on-chain position."
        aside={
          <Button
            variant="outline"
            className="max-lg:h-12 max-lg:w-full"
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
