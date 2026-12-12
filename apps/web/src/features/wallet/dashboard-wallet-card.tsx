'use client';

import { SectionCard } from '@/components/section-card';
import { Badge } from '@/components/ui/badge';
import { NETWORK_NAME } from '@/lib/constants';
import { SwitchNetworkButton } from './switch-network-button';
import { shortAddress, useWallet } from './use-wallet';
import { WalletMenu } from './wallet-menu';

export function DashboardWalletCard() {
  const wallet = useWallet();

  if (wallet.status !== 'connected') {
    // The M2 mobile dashboard leads with the connect prompt.
    return (
      <SectionCard
        id="connect-heading"
        title="Wallet not connected"
        description="Connect your wallet to view balances and transactions."
        sectionClassName="lg:hidden"
      >
        <WalletMenu variant="default" />
      </SectionCard>
    );
  }

  if (wallet.network !== 'sepolia') {
    return (
      <SectionCard
        id="connect-heading"
        title="Wrong network"
        description={`Switch your wallet to ${NETWORK_NAME} to use StakeFlow.`}
        aside={<Badge variant="warning">{shortAddress(wallet.address)}</Badge>}
      >
        <SwitchNetworkButton />
      </SectionCard>
    );
  }

  return (
    <SectionCard
      id="connect-heading"
      title="Wallet connected"
      // The mobile header already names the wallet, and the mobile design has no such card.
      sectionClassName="max-lg:hidden"
      description={`${shortAddress(wallet.address)} on ${NETWORK_NAME}.`}
      aside={<Badge variant="success">Connected</Badge>}
    />
  );
}
