'use client';

import { useSwitchChain } from 'wagmi';
import { sepolia } from 'wagmi/chains';
import { Button } from '@/components/ui/button';
import { switchErrorMessage } from './errors';
import { readiness, useWallet } from './use-wallet';
import { cn } from '@/lib/utils';

type SwitchProps = {
  className?: string;
  variant?: 'default' | 'outline';
  label?: string;
};

function SwitchAction({
  className,
  variant = 'outline',
  label = 'Switch to Sepolia',
}: SwitchProps) {
  const { mutate, isPending, error } = useSwitchChain();

  return (
    <div className={cn('flex flex-col items-start gap-1', className && 'items-stretch')}>
      <Button
        variant={variant}
        className={className}
        disabled={isPending}
        onClick={() => mutate({ chainId: sepolia.id })}
      >
        {isPending ? 'Switching…' : label}
      </Button>
      {error ? (
        <p role="alert" className="text-warning text-xs">
          {switchErrorMessage(error)}
        </p>
      ) : null}
    </div>
  );
}

/** Renders only on a wrong network. It switches only when the user selects it. */
export function SwitchNetworkButton(props: SwitchProps) {
  const wallet = useWallet();

  if (wallet.status !== 'connected' || readiness(wallet) !== 'wrong-network') return null;
  // The key drops the error of the previous account.
  return <SwitchAction key={wallet.address} {...props} />;
}
