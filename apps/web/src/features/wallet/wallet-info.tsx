import { SectionCard } from '@/components/section-card';
import { NetworkIndicator } from '@/components/layout/network-indicator';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CHAIN_ID } from '@/lib/constants';

export function WalletInfo() {
  return (
    <div className="flex flex-col gap-6">
      <SectionCard
        id="wallet-heading"
        title="Connected wallet"
        description="The wallet currently connected to StakeFlow."
        aside={<Badge variant="neutral">Not connected</Badge>}
      >
        <dl className="flex flex-col gap-1 border-t pt-4 text-sm sm:flex-row sm:justify-between">
          <dt className="text-muted-foreground font-semibold">Wallet address</dt>
          <dd className="font-medium">Not connected</dd>
        </dl>
      </SectionCard>
      <SectionCard
        id="network-heading"
        title="Current network"
        description={`Chain ID ${CHAIN_ID} · Testnet only. Network status is unknown until a wallet is connected.`}
        aside={<NetworkIndicator />}
      />
      <SectionCard
        id="session-heading"
        title="Wallet session"
        description="Disconnecting ends this wallet session. It does not change your on-chain position."
        aside={
          <Button variant="outline" disabled>
            Disconnect wallet
          </Button>
        }
      />
    </div>
  );
}
