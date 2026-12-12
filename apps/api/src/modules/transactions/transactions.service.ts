import { Inject, Injectable } from '@nestjs/common';
import deployment from '@stakeflow/contracts/deployments/11155111.json' with { type: 'json' };
import {
  assetId,
  SWAP_CHAIN_ID,
  type Transaction,
  type TransactionEvent,
  type TransactionListQuery,
  type TransactionListResponse,
  type TransactionType,
} from '@stakeflow/shared';
import { Prisma, type IndexedEvent } from '../../generated/prisma/client.js';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';
import { PrismaService } from '../database/prisma.service.js';
import { ASSETS } from '../indexer/swap-parser.js';
import { toSwapTransaction } from './swap-mapper.js';
import { classifyEvent, eventNames, eventNamesOfToken } from './transaction-classifier.js';

/** Registry assets of the two pool tokens. */
const POOL_ASSET_IDS = {
  staking: assetId(SWAP_CHAIN_ID, deployment.contracts.stakingToken.address),
  reward: assetId(SWAP_CHAIN_ID, deployment.contracts.rewardToken.address),
};

/**
 * Read-only history over the indexed events and the swaps. The indexer removes or updates rows of
 * replaced blocks, so every stored row counts as canonical.
 */
@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /** The configured chain and contract. Never taken from the request. */
  private get scope() {
    return {
      chainId: this.env.INDEXER_CHAIN_ID,
      contractAddress: this.env.INDEXER_STAKING_ADDRESS.toLowerCase(),
    };
  }

  async list(query: TransactionListQuery): Promise<TransactionListResponse> {
    const { wallet, page, limit, type } = query;
    const matches = this.matches(query);

    // One snapshot, so the total, the page and its rows agree while the indexer writes.
    const { total, found, rows, swaps, summary } = await this.prisma.$transaction(
      async (tx) => {
        const [count] = await tx.$queryRaw<{ total: number }[]>`
          SELECT COUNT(*)::int AS total FROM (${matches}) AS history`;
        const found = await tx.$queryRaw<{ hash: string; source: 'staking' | 'swap' }[]>`
          SELECT hash, source FROM (${matches}) AS history
          ORDER BY block_number DESC NULLS FIRST, transaction_index DESC, time DESC, hash DESC
          LIMIT ${limit} OFFSET ${(page - 1) * limit}`;
        const hashes = (source: 'staking' | 'swap') =>
          found.filter((row) => row.source === source).map((row) => row.hash);
        // Every event of the wallet in these transactions, also those the type filter skipped.
        const rows = await tx.indexedEvent.findMany({
          where: {
            ...this.scope,
            account: wallet,
            transactionHash: { in: hashes('staking') },
            eventType: { in: eventNames() },
          },
          orderBy: { logIndex: 'asc' },
        });
        const swaps = await tx.swapTransaction.findMany({
          where: { chainId: this.scope.chainId, transactionHash: { in: hashes('swap') } },
        });
        const [summary] = await tx.$queryRaw<NonNullable<TransactionListResponse['summary']>[]>`
          SELECT COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status IN ('confirmed', 'finalized'))::int AS successful,
            COUNT(*) FILTER (WHERE status = 'pending')::int AS pending
          FROM (${this.matches({ wallet, page, limit, category: 'all' })}) AS history`;

        return { total: count?.total ?? 0, found, rows, swaps, summary };
      },
      { isolationLevel: 'RepeatableRead' },
    );

    const events = new Map<string, IndexedEvent[]>();
    for (const row of rows) {
      events.set(row.transactionHash, [...(events.get(row.transactionHash) ?? []), row]);
    }
    const swapByHash = new Map(swaps.map((swap) => [swap.transactionHash, swap]));
    const totalPages = Math.ceil(total / limit);

    return {
      data: found.map(({ hash, source }) => {
        const swap = swapByHash.get(hash);
        return source === 'swap' && swap
          ? toSwapTransaction(swap)
          : this.toTransaction(events.get(hash) ?? [], type);
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1 && total > 0,
      },
      summary,
    };
  }

  /** Null when neither a supported event of the contract nor a swap has this hash. */
  async findByHash(hash: string): Promise<Transaction | null> {
    const rows = await this.prisma.indexedEvent.findMany({
      where: { ...this.scope, transactionHash: hash, eventType: { in: eventNames() } },
      orderBy: { logIndex: 'asc' },
    });
    if (rows.length > 0) return this.toTransaction(rows);

    const swap = await this.prisma.swapTransaction.findUnique({
      where: { chainId_transactionHash: { chainId: this.scope.chainId, transactionHash: hash } },
    });
    return swap ? toSwapTransaction(swap) : null;
  }

  /**
   * One row per matching transaction of the wallet, from both sources. Values are bound
   * parameters. The SQL text holds no input.
   */
  private matches(query: TransactionListQuery): Prisma.Sql {
    const { wallet, type, status, category, token, search, since, fromBlock, toBlock } = query;
    const { chainId, contractAddress } = this.scope;

    const events = [
      Prisma.sql`chain_id = ${chainId}`,
      Prisma.sql`contract_address = ${contractAddress}`,
      Prisma.sql`account = ${wallet}`,
    ];
    const swaps = [Prisma.sql`chain_id = ${chainId}`, Prisma.sql`wallet_address = ${wallet}`];
    const never = Prisma.sql`FALSE`;

    // A type names one side. Without it, the category does.
    const names = type === 'swap' || (!type && category === 'trading') ? [] : eventNames(type);
    events.push(names.length > 0 ? Prisma.sql`event_type IN (${Prisma.join(names)})` : never);
    if (type ? type !== 'swap' : category === 'staking') swaps.push(never);

    const hashPrefix = search?.toLowerCase().startsWith('0x') ? search.toLowerCase() : undefined;
    if (hashPrefix) {
      events.push(Prisma.sql`starts_with(transaction_hash, ${hashPrefix})`);
      swaps.push(Prisma.sql`starts_with(transaction_hash, ${hashPrefix})`);
    }

    // The token filter and a symbol search both narrow to registry assets.
    const symbol = hashPrefix ? undefined : search?.toLowerCase();
    const filters = [
      token ? [token] : undefined,
      symbol
        ? ASSETS.filter((asset) => asset.symbol.toLowerCase().includes(symbol)).map((a) => a.id)
        : undefined,
    ];
    for (const ids of filters) {
      if (!ids) continue;
      const tokenEvents = (['staking', 'reward'] as const).flatMap((role) =>
        ids.includes(POOL_ASSET_IDS[role]) ? eventNamesOfToken(role) : [],
      );
      events.push(
        tokenEvents.length > 0 ? Prisma.sql`event_type IN (${Prisma.join(tokenEvents)})` : never,
      );
      swaps.push(
        ids.length > 0
          ? Prisma.sql`(token_in IN (${Prisma.join(ids)}) OR token_out IN (${Prisma.join(ids)}))`
          : never,
      );
    }

    const outer = [Prisma.sql`TRUE`];
    if (status === 'success') outer.push(Prisma.sql`status IN ('confirmed', 'finalized')`);
    else if (status) outer.push(Prisma.sql`status = ${status}`);
    if (since) outer.push(Prisma.sql`time >= ${new Date(since)}`);
    if (fromBlock !== undefined) outer.push(Prisma.sql`block_number >= ${fromBlock}`);
    if (toBlock !== undefined) outer.push(Prisma.sql`block_number <= ${toBlock}`);

    return Prisma.sql`
      SELECT * FROM (
        SELECT transaction_hash AS hash, 'staking' AS source,
          MAX(block_number) AS block_number, MAX(transaction_index) AS transaction_index,
          MAX(block_time) AS time,
          CASE WHEN bool_and(finalized) THEN 'finalized' ELSE 'confirmed' END AS status
        FROM indexed_events WHERE ${Prisma.join(events, ' AND ')}
        GROUP BY transaction_hash
        UNION ALL
        SELECT transaction_hash, 'swap', block_number, transaction_index,
          COALESCE(block_time, submitted_at),
          CASE WHEN status = 'confirmed' AND finalized THEN 'finalized' ELSE status::text END
        FROM swap_transactions WHERE ${Prisma.join(swaps, ' AND ')}
      ) AS combined
      WHERE ${Prisma.join(outer, ' AND ')}`;
  }

  /**
   * Builds one transaction from its rows, in log order. `type` and `walletAddress` come from the
   * first event, or from the first event of the requested type.
   */
  private toTransaction(rows: IndexedEvent[], type?: TransactionType): Transaction {
    const events = rows
      .map(classifyEvent)
      .filter((event): event is TransactionEvent => event !== null);
    const primary = events.find((event) => event.type === type) ?? events[0];
    const row = rows[0];
    if (!row || !primary) throw new Error('A transaction needs at least one supported event');

    return {
      hash: row.transactionHash,
      type: primary.type,
      walletAddress: primary.walletAddress,
      blockNumber: row.blockNumber.toString(),
      blockTimestamp: row.blockTime.toISOString(),
      transactionIndex: row.transactionIndex,
      status: rows.every((event) => event.finalized) ? 'finalized' : 'confirmed',
      contractAddress: row.contractAddress,
      events,
    };
  }
}
