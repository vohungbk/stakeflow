import type { SwapDetails, Transaction } from '@stakeflow/shared';
import type { SwapTransaction } from '../../generated/prisma/client.js';
import { ASSETS } from '../indexer/swap-parser.js';

function asset(id: string): SwapDetails['tokenIn'] {
  const found = ASSETS.find((entry) => entry.id === id);
  if (!found) throw new Error(`Unknown asset ${id} in a stored swap`);
  return { assetId: found.id, symbol: found.symbol, decimals: found.decimals };
}

export function toSwapTransaction(row: SwapTransaction): Transaction {
  const status = row.status === 'confirmed' && row.finalized ? 'finalized' : row.status;

  return {
    hash: row.transactionHash,
    type: 'swap',
    walletAddress: row.walletAddress,
    blockNumber: row.blockNumber?.toString() ?? null,
    blockTimestamp: (row.blockTime ?? row.submittedAt).toISOString(),
    transactionIndex: row.transactionIndex ?? 0,
    status,
    contractAddress: row.toAddress,
    events: [],
    swap: {
      tokenIn: asset(row.tokenIn),
      tokenOut: row.tokenOut ? asset(row.tokenOut) : null,
      // toFixed keeps every digit. toString switches to exponent notation for large values.
      amountIn: row.amountIn?.toFixed(0) ?? null,
      amountOut: row.amountOut?.toFixed(0) ?? null,
      fee: row.fee?.toFixed(0) ?? null,
      from: row.fromAddress,
      to: row.toAddress,
    },
  };
}
