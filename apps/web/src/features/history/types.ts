export type HistoryEventType = 'stake' | 'unstake' | 'claim' | 'reward-funding';

/** Admin events show only under "all" (US-11). Approval is not a history category. */
export type HistoryFilter = 'all' | 'stake' | 'unstake' | 'claim';

export interface HistoryEntry {
  id: string;
  type: HistoryEventType;
  amount: string;
  hash: string;
  status: 'indexed' | 'finalized';
  timestamp: string;
}
