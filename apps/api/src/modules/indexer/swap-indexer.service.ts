import { HttpException, HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import type { ApiError, ApiErrorCode, SwapRegistration } from '@stakeflow/shared';
import { setTimeout as sleep } from 'node:timers/promises';
import type { Prisma, SwapTransaction } from '../../generated/prisma/client.js';
import { ChainService, type ChainReceipt, type ChainTransaction } from '../chain/chain.service.js';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';
import { PrismaService } from '../database/prisma.service.js';
import { blockWindows, readWindows } from './block-windows.js';
import { describeError } from './describe-error.js';
import {
  ASSETS,
  identifySwap,
  NATIVE_ASSET_ID,
  NATIVE_LOG_ADDRESS,
  readSwapLogs,
  SWAP_TARGETS,
  TOKEN_ADDRESSES,
} from './swap-parser.js';

/** A submitted transaction can take a moment to reach the RPC provider. */
const LOOKUP_ATTEMPTS = 4;
const LOOKUP_DELAY_MS = 1500;
/** A transaction the RPC no longer knows after this long was dropped. */
const DROPPED_AFTER_MS = 24 * 60 * 60_000;
const RECONCILE_BATCH = 25;
/** Bounds the topic list of the log query. */
const MAX_WALLETS = 500;

/**
 * The only writer of `swap_transactions`. Rows come from two sources: the app registers the hash
 * it submitted (the only way to learn of a reverted swap, which has no logs), and the indexer
 * finds successful swaps of known wallets in its block ranges. Both are checked against the chain.
 */
@Injectable()
export class SwapIndexerService {
  private readonly logger = new Logger(SwapIndexerService.name);

  constructor(
    private readonly chain: ChainService,
    private readonly prisma: PrismaService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /** Idempotent. Stores the swap as pending and reads its receipt once. */
  async register({ chainId, hash, wallet, tokenOut }: SwapRegistration): Promise<void> {
    const key = { chainId_transactionHash: { chainId, transactionHash: hash } };
    const existing = await this.prisma.swapTransaction.findUnique({ where: key });
    if (existing) {
      if (existing.walletAddress !== wallet) throw notASwap();
      return;
    }

    let tx: ChainTransaction | null = null;
    try {
      for (let attempt = 1; !tx && attempt <= LOOKUP_ATTEMPTS; attempt += 1) {
        if (attempt > 1) await sleep(LOOKUP_DELAY_MS);
        tx = await this.chain.findTransaction(hash as `0x${string}`);
      }
    } catch (error) {
      this.logger.warn(`Swap lookup failed. ${describeError(error)}`);
      throw failure(
        HttpStatus.SERVICE_UNAVAILABLE,
        'CHAIN_UNAVAILABLE',
        'The chain is not reachable.',
      );
    }
    if (!tx) {
      throw failure(
        HttpStatus.NOT_FOUND,
        'TRANSACTION_NOT_FOUND',
        'The transaction is not known yet.',
      );
    }

    const call = identifySwap(tx, wallet);
    if (!call) throw notASwap();

    const output = ASSETS.find((asset) => asset.id === tokenOut && asset.id !== call.tokenIn);
    // A token output must be named by the calldata. The native asset has no address to check.
    const named =
      output &&
      (output.id === NATIVE_ASSET_ID ||
        tx.input.toLowerCase().includes((output.contractAddress as string).slice(2).toLowerCase()));

    const row = await this.prisma.swapTransaction.upsert({
      where: key,
      update: {},
      create: {
        chainId,
        transactionHash: hash,
        walletAddress: wallet,
        fromAddress: tx.from.toLowerCase(),
        toAddress: (tx.to ?? '').toLowerCase(),
        tokenIn: call.tokenIn,
        tokenOut: named ? output.id : null,
        amountIn: call.amountIn?.toString() ?? null,
        nonce: tx.nonce,
      },
    });

    // The reconciliation loop reads it again, so a failure here loses nothing.
    await this.refresh(row).catch((error: unknown) =>
      this.logger.warn(`Swap check failed, will retry. ${describeError(error)}`),
    );
  }

  /** Swaps of known wallets in a block range, for the indexer to store with its checkpoint. */
  async discover(
    fromBlock: bigint,
    toBlock: bigint,
    windowSize: bigint,
    concurrency: number,
  ): Promise<Prisma.SwapTransactionCreateManyInput[]> {
    const chainId = this.env.INDEXER_CHAIN_ID;
    const wallets = await this.knownWallets();
    if (wallets.length === 0) return [];

    const perWindow = await readWindows(
      blockWindows(fromBlock, toBlock, windowSize),
      concurrency,
      (window) =>
        this.chain.getTransferLogs(
          [...TOKEN_ADDRESSES, NATIVE_LOG_ADDRESS],
          wallets,
          SWAP_TARGETS,
          window.fromBlock,
          window.toBlock,
        ),
    );
    const logs = perWindow.flat();

    const found = new Map(logs.map((log) => [log.transactionHash, log.args.from?.toLowerCase()]));
    const rows: Prisma.SwapTransactionCreateManyInput[] = [];

    for (const [hash, wallet] of found) {
      const [tx, receipt] = await Promise.all([
        this.chain.findTransaction(hash),
        this.chain.findReceipt(hash),
      ]);
      // Read again with the next attempt, so the checkpoint does not move past a swap.
      if (!wallet || !tx || !receipt) throw new Error(`Cannot read the swap ${hash}`);

      const call = identifySwap(tx, wallet);
      const amounts = call && readSwapLogs(call, tx, receipt.logs, wallet);
      if (!amounts) continue;

      const block = await this.chain.getBlock(receipt.blockNumber);
      if (block.hash !== receipt.blockHash) throw new Error(`Block ${block.number} changed`);

      rows.push({
        chainId,
        transactionHash: hash,
        walletAddress: wallet,
        fromAddress: tx.from.toLowerCase(),
        toAddress: (tx.to ?? '').toLowerCase(),
        nonce: tx.nonce,
        tokenIn: amounts.tokenIn,
        tokenOut: amounts.tokenOut,
        amountIn: amounts.amountIn.toString(),
        amountOut: amounts.amountOut?.toString() ?? null,
        fee: feeOf(tx, receipt, wallet),
        status: 'confirmed',
        blockNumber: receipt.blockNumber,
        blockHash: receipt.blockHash,
        blockTime: new Date(Number(block.timestamp) * 1000),
        transactionIndex: receipt.transactionIndex,
        submittedAt: new Date(Number(block.timestamp) * 1000),
      });
    }

    return rows;
  }

  /**
   * Checks the swaps that are not final against their receipts. This also covers a
   * reorganization, because the receipt is then gone or in another block. A failed read keeps the
   * stored state and is tried again.
   */
  async reconcile(): Promise<void> {
    const rows = await this.prisma.swapTransaction.findMany({
      where: {
        chainId: this.env.INDEXER_CHAIN_ID,
        finalized: false,
        checkedAt: { lte: new Date(Date.now() - this.env.INDEXER_POLL_INTERVAL_MS) },
      },
      orderBy: { checkedAt: 'asc' },
      take: RECONCILE_BATCH,
    });

    for (const row of rows) {
      try {
        await this.refresh(row);
      } catch (error) {
        this.logger.warn(`Swap check failed, will retry. ${describeError(error)}`);
        // To the back of the queue, so one failing row does not block the others.
        await this.prisma.swapTransaction.updateMany({
          where: { id: row.id },
          data: { checkedAt: new Date() },
        });
      }
    }
  }

  private async knownWallets(): Promise<`0x${string}`[]> {
    const found = await this.prisma.$queryRaw<{ wallet: `0x${string}` }[]>`
      SELECT wallet_address AS wallet FROM tracked_wallets WHERE chain_id = ${this.env.INDEXER_CHAIN_ID}
      UNION SELECT wallet_address FROM swap_transactions WHERE chain_id = ${this.env.INDEXER_CHAIN_ID}
      UNION SELECT account FROM indexed_events
        WHERE chain_id = ${this.env.INDEXER_CHAIN_ID} AND account IS NOT NULL
      LIMIT ${MAX_WALLETS}`;
    return found.map((row) => row.wallet);
  }

  /** Brings one row to the state of the chain. A row that turns out not to be a swap is removed. */
  private async refresh(row: SwapTransaction): Promise<void> {
    const hash = row.transactionHash as `0x${string}`;
    const where = { id: row.id };
    const unmined = {
      status: 'pending' as const,
      finalized: false,
      amountOut: null,
      fee: null,
      blockNumber: null,
      blockHash: null,
      blockTime: null,
      transactionIndex: null,
      checkedAt: new Date(),
    };

    const receipt = await this.chain.findReceipt(hash);
    const tx = await this.chain.findTransaction(hash);

    if (!receipt) {
      // Replaced (speed up or cancel) or dropped: it was never executed, so it is not a failure.
      const gone =
        !tx &&
        ((await this.chain.getNonce(row.fromAddress as `0x${string}`)) > row.nonce ||
          Date.now() - row.submittedAt.getTime() > DROPPED_AFTER_MS);
      if (gone) await this.prisma.swapTransaction.deleteMany({ where });
      else await this.prisma.swapTransaction.updateMany({ where, data: unmined });
      return;
    }

    const head = await this.chain.getHeadNumber();
    if (head - receipt.blockNumber < BigInt(this.env.INDEXER_CONFIRMATIONS)) {
      await this.prisma.swapTransaction.updateMany({ where, data: unmined });
      return;
    }

    const finalized = await this.chain.getFinalizedBlockNumber();
    const block = await this.chain.getBlock(receipt.blockNumber);
    if (!tx || block.hash !== receipt.blockHash) {
      throw new Error(`Block ${receipt.blockNumber} changed while the swap was read`);
    }

    const mined = {
      finalized: receipt.blockNumber <= finalized,
      fee: feeOf(tx, receipt, row.walletAddress),
      blockNumber: receipt.blockNumber,
      blockHash: receipt.blockHash,
      blockTime: new Date(Number(block.timestamp) * 1000),
      transactionIndex: receipt.transactionIndex,
      checkedAt: new Date(),
    };

    if (receipt.status === 'reverted') {
      await this.prisma.swapTransaction.updateMany({
        where,
        data: { ...mined, status: 'failed', amountOut: null },
      });
      return;
    }

    const call = identifySwap(tx, row.walletAddress);
    const amounts = call && readSwapLogs(call, tx, receipt.logs, row.walletAddress);
    if (!amounts) {
      this.logger.warn(`Removed ${hash}: the wallet paid no swap input`);
      await this.prisma.swapTransaction.deleteMany({ where });
      return;
    }

    await this.prisma.swapTransaction.updateMany({
      where,
      data: {
        ...mined,
        status: 'confirmed',
        tokenIn: amounts.tokenIn,
        tokenOut: amounts.tokenOut ?? row.tokenOut,
        amountIn: amounts.amountIn.toString(),
        amountOut: amounts.amountOut?.toString() ?? null,
      },
    });
  }
}

/** Null when another account, such as a bundler, paid it. */
function feeOf(tx: ChainTransaction, receipt: ChainReceipt, wallet: string): string | null {
  return tx.from.toLowerCase() === wallet
    ? (receipt.gasUsed * receipt.effectiveGasPrice).toString()
    : null;
}

function notASwap(): HttpException {
  return failure(
    HttpStatus.UNPROCESSABLE_ENTITY,
    'NOT_A_SWAP',
    'This is not a swap of this wallet.',
  );
}

function failure(status: HttpStatus, code: ApiErrorCode, message: string): HttpException {
  return new HttpException({ code, message } satisfies ApiError, status);
}
