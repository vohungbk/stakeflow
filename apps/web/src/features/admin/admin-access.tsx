import { ShieldQuestion, ShieldX } from 'lucide-react';
import { EmptyState } from '@/components/states/empty-state';
import { ConnectWalletPrompt } from '@/features/wallet/connect-wallet-prompt';
import { AdminPreview } from './admin-preview';

/**
 * Presentation only. Nothing here decides who is an admin. A later milestone
 * supplies the value, and the contract remains the only authority.
 */
export type AdminAccess =
  | { status: 'disconnected' }
  | { status: 'unavailable' }
  | { status: 'denied'; address: string }
  | { status: 'authorized' };

export function AdminAccessView({ access }: { access: AdminAccess }) {
  switch (access.status) {
    case 'disconnected':
      return (
        <ConnectWalletPrompt description="Only the contract administrator wallet can run admin operations." />
      );
    case 'unavailable':
      return (
        <EmptyState
          icon={ShieldQuestion}
          title="Permission unavailable"
          description="Admin permission cannot be checked yet."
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
      return <AdminPreview />;
  }
}
