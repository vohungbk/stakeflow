import { cn } from '@/lib/utils';
import { assetFallbackLabel } from '../assets';

/** No verified logo exists, so every asset gets a text icon. */
export function AssetIcon({ symbol, className }: { symbol: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'bg-selected text-selected-foreground flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
        className,
      )}
    >
      {assetFallbackLabel({ symbol })}
    </span>
  );
}
