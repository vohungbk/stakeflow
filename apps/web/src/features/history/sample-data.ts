import type { HistoryEntry } from './types';

/**
 * Illustrative layout data only. These are not blockchain records,
 * so there are no real hashes and no explorer links.
 */
export const SAMPLE_HISTORY: HistoryEntry[] = [
  {
    id: 'sample-1',
    type: 'stake',
    amount: '100.00 TEST',
    hash: 'sample-hash-1',
    status: 'finalized',
    timestamp: 'Sample date 1',
  },
  {
    id: 'sample-2',
    type: 'unstake',
    amount: '25.00 TEST',
    hash: 'sample-hash-2',
    status: 'indexed',
    timestamp: 'Sample date 2',
  },
  {
    id: 'sample-3',
    type: 'reward-funding',
    amount: '500.00 TEST',
    hash: 'sample-hash-3',
    status: 'finalized',
    timestamp: 'Sample date 3',
  },
];
