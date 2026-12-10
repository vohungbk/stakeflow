import { Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { EmptyState } from '@/components/states/empty-state';

export function ConnectWalletPrompt({
  description,
  action,
}: {
  description: string;
  action?: ReactNode;
}) {
  return (
    <EmptyState
      icon={Wallet}
      title="Wallet not connected"
      description={description}
      action={action}
    />
  );
}
