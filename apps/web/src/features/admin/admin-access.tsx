import { Network, ShieldQuestion, ShieldX } from 'lucide-react';
import { EmptyState } from '@/components/states/empty-state';
import { ConnectWalletPrompt } from '@/features/wallet/connect-wallet-prompt';
import { SwitchNetworkButton } from '@/features/wallet/switch-network-button';
import { NETWORK_NAME } from '@/lib/constants';
import { AdminControls } from './admin-controls';

/**
 * Presentation only. The caller compares the wallet with the on-chain owner, and the contract
 * remains the only authority.
 */
export type AdminAccess =
  | { status: 'disconnected' }
  | { status: 'wrong-network' }
  | { status: 'loading' }
  | { status: 'unavailable' }
  | { status: 'denied'; address: string }
  | { status: 'authorized'; address: `0x${string}` };

export function AdminAccessView({ access }: { access: AdminAccess }) {
  switch (access.status) {
    case 'disconnected':
      return (
        <ConnectWalletPrompt description="Only the contract administrator wallet can run admin operations." />
      );
    case 'wrong-network':
      return (
        <EmptyState
          icon={Network}
          title="Wrong network"
          description={`Switch your wallet to ${NETWORK_NAME} to use admin operations.`}
          action={<SwitchNetworkButton />}
        />
      );
    case 'loading':
      return (
        <EmptyState
          icon={ShieldQuestion}
          title="Checking permission"
          description="Reading the contract owner."
        />
      );
    case 'unavailable':
      return (
        <EmptyState
          icon={ShieldQuestion}
          title="Permission unavailable"
          description="The contract owner could not be read, so admin permission cannot be checked."
        />
      );
    case 'denied':
      return (
        <EmptyState
          icon={ShieldX}
          title="Access denied"
          description="This wallet does not have admin permission."
          action={<p className="font-mono text-sm break-all">{access.address}</p>}
        />
      );
    case 'authorized':
      // The key drops the entered amount and any open dialog of the previous account.
      return <AdminControls key={access.address} account={access.address} />;
  }
}
