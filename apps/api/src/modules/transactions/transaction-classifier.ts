import type { TokenRole, TransactionEvent, TransactionType } from '@stakeflow/shared';
import type { IndexedEvent } from '../../generated/prisma/client.js';
import type { StakingLog } from '../chain/chain.service.js';

/**
 * The only place that interprets indexed events. A new event of the indexer does not compile
 * until it has an entry here.
 */
const EVENTS: Record<StakingLog['eventName'], { type: TransactionType; token: TokenRole | null }> =
  {
    Staked: { type: 'stake', token: 'staking' },
    Unstaked: { type: 'unstake', token: 'staking' },
    RewardsClaimed: { type: 'claim_rewards', token: 'reward' },
    RewardsFunded: { type: 'fund_rewards', token: 'reward' },
    Paused: { type: 'pause', token: null },
    Unpaused: { type: 'unpause', token: null },
  };

/** Contract events that move one pool token. */
export function eventNamesOfToken(token: TokenRole): string[] {
  return Object.entries(EVENTS)
    .filter(([, event]) => event.token === token)
    .map(([name]) => name);
}

/** Stored event names of one type, or of every supported type. */
export function eventNames(type?: TransactionType): string[] {
  return Object.entries(EVENTS)
    .filter(([, event]) => type === undefined || event.type === type)
    .map(([name]) => name);
}

/** Null for an unsupported event. */
export function classifyEvent(row: IndexedEvent): TransactionEvent | null {
  if (!Object.hasOwn(EVENTS, row.eventType)) return null;
  const { type, token } = EVENTS[row.eventType as StakingLog['eventName']];

  return {
    type,
    eventName: row.eventType,
    logIndex: row.logIndex,
    // The actor in the event arguments. For fund, pause and unpause this is the owner.
    walletAddress: row.account,
    // toFixed keeps every digit. toString switches to exponent notation for large values.
    amount: row.amount?.toFixed(0) ?? null,
    token,
  };
}
