import { Inject, Injectable } from '@nestjs/common';
import type {
  Transaction,
  TransactionEvent,
  TransactionListQuery,
  TransactionListResponse,
  TransactionType,
} from '@stakeflow/shared';
import { Prisma, type IndexedEvent } from '../../generated/prisma/client.js';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';
import { PrismaService } from '../database/prisma.service.js';
import { classifyEvent, eventNames } from './transaction-classifier.js';

/**
 * Read-only history over the indexed events. A reorganization deletes rows, so every stored row
 * counts as canonical.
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
    const where = this.listFilter(query);

    // One snapshot, so the total, the page and its events agree while the indexer writes.
    const { total, hashes, rows } = await this.prisma.$transaction(
      async (tx) => {
        const [count] = await tx.$queryRaw<{ total: number }[]>`
          SELECT COUNT(DISTINCT transaction_hash)::int AS total FROM indexed_events WHERE ${where}`;
        const found = await tx.$queryRaw<{ hash: string }[]>`
          SELECT transaction_hash AS hash FROM indexed_events WHERE ${where}
          GROUP BY transaction_hash
          ORDER BY MAX(block_number) DESC, MAX(transaction_index) DESC, transaction_hash DESC
          LIMIT ${limit} OFFSET ${(page - 1) * limit}`;
        const hashes = found.map((row) => row.hash);
        // Every event of the wallet in these transactions, also those the type filter skipped.
        const rows = await tx.indexedEvent.findMany({
          where: {
            ...this.scope,
            account: wallet,
            transactionHash: { in: hashes },
            eventType: { in: eventNames() },
          },
          orderBy: { logIndex: 'asc' },
        });

        return { total: count?.total ?? 0, hashes, rows };
      },
      { isolationLevel: 'RepeatableRead' },
    );

    const byHash = new Map<string, IndexedEvent[]>(hashes.map((hash) => [hash, []]));
    for (const row of rows) byHash.get(row.transactionHash)?.push(row);
    const totalPages = Math.ceil(total / limit);

    return {
      data: hashes.map((hash) => this.toTransaction(byHash.get(hash) ?? [], type)),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1 && total > 0,
      },
    };
  }

  /** Null when no supported event of the configured contract has this hash. */
  async findByHash(hash: string): Promise<Transaction | null> {
    const rows = await this.prisma.indexedEvent.findMany({
      where: { ...this.scope, transactionHash: hash, eventType: { in: eventNames() } },
      orderBy: { logIndex: 'asc' },
    });

    return rows.length === 0 ? null : this.toTransaction(rows);
  }

  /** Values are bound parameters. The SQL text holds no input. */
  private listFilter({ wallet, type, status, fromBlock, toBlock }: TransactionListQuery) {
    const { chainId, contractAddress } = this.scope;
    const conditions = [
      Prisma.sql`chain_id = ${chainId}`,
      Prisma.sql`contract_address = ${contractAddress}`,
      Prisma.sql`account = ${wallet}`,
      Prisma.sql`event_type IN (${Prisma.join(eventNames(type))})`,
    ];

    if (status) conditions.push(Prisma.sql`finalized = ${status === 'finalized'}`);
    if (fromBlock !== undefined) conditions.push(Prisma.sql`block_number >= ${fromBlock}`);
    if (toBlock !== undefined) conditions.push(Prisma.sql`block_number <= ${toBlock}`);

    return Prisma.join(conditions, ' AND ');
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
