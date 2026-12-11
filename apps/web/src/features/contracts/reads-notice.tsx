'use client';

import { Button } from '@/components/ui/button';
import { deployment } from '@/lib/contracts';
import { NETWORK_NAME } from '@/lib/constants';
import { useRefreshContractReads } from './query';

/** Explains why values are unavailable. Renders nothing while reads work. */
export function ReadsNotice({ failed, isFetching }: { failed: boolean; isFetching: boolean }) {
  const refresh = useRefreshContractReads();

  if (!deployment) {
    return (
      <p role="alert" className="text-warning text-sm">
        The {NETWORK_NAME} deployment record is missing or incomplete.
      </p>
    );
  }

  if (!failed) return null;

  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-warning text-sm">Could not read some values from {NETWORK_NAME}.</p>
      <Button variant="outline" size="sm" disabled={isFetching} onClick={() => void refresh()}>
        {isFetching ? 'Retrying…' : 'Retry'}
      </Button>
    </div>
  );
}
