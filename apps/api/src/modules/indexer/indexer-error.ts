export type IndexerErrorKind =
  | 'range-limit'
  | 'rate-limit'
  | 'timeout'
  | 'rpc-auth'
  | 'rpc'
  | 'database'
  | 'finalized-reorg'
  | 'wrong-chain'
  | 'other';

/** Public text. Provider and database messages stay in the log, they can name hosts or keys. */
export const ERROR_MESSAGES: Record<IndexerErrorKind, string> = {
  'range-limit': 'The RPC provider rejected the block range of a log query.',
  'rate-limit': 'The RPC provider limited the request rate.',
  timeout: 'A request timed out.',
  'rpc-auth': 'The RPC provider rejected the credentials.',
  rpc: 'An RPC request failed.',
  database: 'A database request failed.',
  'finalized-reorg': 'A finalized block changed. The indexer needs manual action.',
  'wrong-chain': 'The RPC serves another chain.',
  other: 'Indexing failed.',
};

const RANGE_LIMIT =
  /up to a \d+ block range|range (is )?too (large|wide)|exceeds? (the )?(max(imum)? )?(block )?range|max(imum)? (block )?range|query returned more than/i;

/** `description` is the output of `describeError`. */
export function errorKind(error: unknown, description: string): IndexerErrorKind {
  const { name = '', status } = (error ?? {}) as { name?: string; status?: number };

  if (name === 'FinalizedReorgError') return 'finalized-reorg';
  if (name === 'WrongChainError') return 'wrong-chain';
  if (name.startsWith('Prisma')) return 'database';
  if (RANGE_LIMIT.test(description)) return 'range-limit';
  if (status === 429 || /rate limit|too many requests|compute units/i.test(description)) {
    return 'rate-limit';
  }
  if (status === 401 || status === 403) return 'rpc-auth';
  if (/timeout|timed out|took too long/i.test(description)) return 'timeout';
  return /Rpc|Http|WebSocket|BlockNotFound/.test(name) ? 'rpc' : 'other';
}

/** The limit a provider names in its rejection, when it names one. */
export function statedRangeLimit(description: string): bigint | undefined {
  const match = /up to a (\d+) block range/i.exec(description)?.[1];
  return match && BigInt(match) > 0n ? BigInt(match) : undefined;
}
