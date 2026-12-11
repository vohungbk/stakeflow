import type { StakingLog } from '../chain/chain.service.js';
import type { Prisma } from '../../generated/prisma/client.js';

export interface DecodedEvent {
  eventType: StakingLog['eventName'];
  account: string;
  amount: string | null;
  data: Prisma.InputJsonObject;
}

/** Throws on an incomplete log, so the checkpoint does not move past an event that was not read. */
export function decodeStakingLog(log: StakingLog): DecodedEvent {
  const args = log.args as { account?: string; amount?: bigint };
  const hasAmount = log.eventName !== 'Paused' && log.eventName !== 'Unpaused';

  if (!args.account || (hasAmount && args.amount === undefined)) {
    throw new Error(
      `Cannot decode ${log.eventName} in transaction ${log.transactionHash}, log ${log.logIndex}`,
    );
  }

  const account = args.account.toLowerCase();
  const amount = hasAmount ? String(args.amount) : null;

  return {
    eventType: log.eventName,
    account,
    amount,
    data: amount === null ? { account } : { account, amount },
  };
}
