'use client';

import type { IndexerStatus } from '@stakeflow/shared';
import { ApiRequestError } from '@/lib/api';
import { cn } from '@/lib/utils';
import { formatTimestamp } from './presentation';
import type { useIndexerStatus } from './queries';

/** Blocks behind the confirmed head that are still normal between two polls. */
const LAG_TOLERANCE = 10;
/** Longer than the retry backoff of the indexer, so a stuck indexer is not shown as healthy. */
const STALE_AFTER_MS = 5 * 60_000;

const DELAY = 'Recent activity may take time to appear.';

function describe(status: IndexerStatus, checkedAt: number): { text: string; healthy: boolean } {
  const { state, confirmations, lagBlocks, lastProcessedBlock, lastSuccessAt } = status;
  const block = lastProcessedBlock ? ` Indexed up to block ${lastProcessedBlock}.` : '';
  const warn = (text: string) => ({ text: `${text}${block}`, healthy: false });

  if (state === 'halted') return warn('Indexing has stopped. New activity is not being added.');
  if (state === 'disabled') return warn('Indexing is turned off. New activity is not being added.');
  if (state === 'error') return warn(`Indexing is failing. ${DELAY}`);

  const stale = !lastSuccessAt || checkedAt - Date.parse(lastSuccessAt) > STALE_AFTER_MS;
  const behind = lagBlocks !== null && Number(lagBlocks) - confirmations > LAG_TOLERANCE;
  if (state !== 'synced' || stale || behind) return warn(`Indexing is behind. ${DELAY}`);

  return {
    text: `Indexer up to date.${block} Last synced ${formatTimestamp(lastSuccessAt)}.`,
    healthy: true,
  };
}

/** One line about the indexer. It never reports healthy without a current status. */
export function IndexerNotice({
  query: { data, error, dataUpdatedAt },
}: {
  query: ReturnType<typeof useIndexerStatus>;
}) {
  let notice: { text: string; healthy: boolean } | undefined;

  if (error) {
    // The API answers 503 only when the indexer is halted.
    const halted = error instanceof ApiRequestError && error.status === 503;
    notice = {
      text: halted
        ? 'Indexing has stopped. New activity is not being added.'
        : `Indexing status is unavailable. ${DELAY}`,
      healthy: false,
    };
  } else if (data) {
    notice = describe(data, dataUpdatedAt);
  }

  return (
    <p
      role="status"
      className={cn(
        'min-h-4 text-xs',
        notice && !notice.healthy ? 'text-warning' : 'text-muted-foreground',
      )}
    >
      {notice?.text}
    </p>
  );
}
