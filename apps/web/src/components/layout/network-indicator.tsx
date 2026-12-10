import { NETWORK_NAME } from '@/lib/constants';

/** Names the supported network. It does not report a wallet connection. */
export function NetworkIndicator() {
  return (
    <span className="bg-background inline-flex h-9 items-center gap-2 rounded-md border px-4 text-sm font-semibold">
      <span className="bg-success size-2 rounded-full" aria-hidden />
      {NETWORK_NAME}
    </span>
  );
}
