# Indexer module

Reads the events of the staking contract on Sepolia and stores them in PostgreSQL. It is off unless `INDEXER_ENABLED=true`. Run exactly one enabled instance.

## Parts

| File                                             | Responsibility                                                         |
| ------------------------------------------------ | ---------------------------------------------------------------------- |
| `../chain/chain.service.ts`                      | The only RPC client. Event ABIs                                        |
| `event-fetcher.service.ts`                       | Read one block range and check that the chain did not change meanwhile |
| `event-decoder.ts`, `event-processor.service.ts` | Logs to rows                                                           |
| `indexer-store.service.ts`                       | Events and checkpoint, changed in one database transaction             |
| `reorg.service.ts`                               | Reorganization detection, rollback and finality                        |
| `indexer.service.ts`                             | Polling loop, retry, shutdown, status                                  |
| `block-windows.ts`, `indexer-error.ts`           | Range splitting and error kinds                                        |

## Events

`Staked`, `Unstaked`, `RewardsClaimed`, `RewardsFunded`, `Paused`, `Unpaused`. Ownership events are not indexed (D8: the MVP has no ownership UI). Token `Transfer` and `Approval` events are not indexed. `RewardsFunded` covers funding.

## Swaps

`swap-indexer.service.ts` is the only writer of `swap_transactions`, one row per transaction. `swap-parser.ts` recognizes a swap of the Uniswap proxy flow. The proxy emits no event, so a swap is a proxy call (or a router call with a native input), also when a smart account wraps it, plus the token movements in the receipt.

| Source       | How                                                                         | Covers                        |
| ------------ | --------------------------------------------------------------------------- | ----------------------------- |
| Registration | `POST /api/v1/transactions/swaps` with the submitted hash, checked on-chain | Pending, successful, reverted |
| Block ranges | `Transfer` logs from known wallets to the router or proxy, same checkpoint  | Successful only               |

- Known wallets: tracked for portfolio history, or already in the history. At most 500.
- Each poll rechecks up to 25 rows that are not final. This handles RPC failures and reorganizations.
- `confirmed` needs `INDEXER_CONFIRMATIONS` blocks. A replaced or dropped transaction is removed, not marked failed.
- Before EIP-7708 a native transfer has no log. A native output is then read from the WETH unwrap, and a native input is not found by block ranges.
- A reverted swap has no log. Without a registration it is not listed.
- The checkpoint is shared with staking, so blocks already processed are not read again. Register an older swap by its hash.
- Nothing is rechecked while the indexer is off or halted.

## Confirmation policy (D7)

| Rule                                                   | Value                                                              |
| ------------------------------------------------------ | ------------------------------------------------------------------ |
| A block is indexed when it is this far behind the head | `INDEXER_CONFIRMATIONS`, default 12 (about 2.5 minutes)            |
| A row is marked `finalized`                            | At or below the `finalized` block, after its block hash is checked |
| Rollback limit                                         | The last finalized block                                           |
| Reorganization below the last finalized block          | The indexer halts and `/health/indexer` returns 503                |

Why 12: Sepolia reorganizations are usually a few blocks deep. Finality takes much longer (about 13 minutes or more), which is too slow for history. So rows show up early and are marked finalized later.

On each poll, the checkpoint block hash is compared with the chain. On a mismatch, rows above the last finalized block are deleted and read again. With no finalized block yet, indexing starts again from the start block.

## Operation

- Idempotency: unique key on chain ID, transaction hash and log index. Repeated rows are skipped.
- The checkpoint moves only in the transaction that stores the events of the range.
- Batch: up to 10 × `INDEXER_CONCURRENCY` windows of `INDEXER_BLOCK_RANGE` blocks, at most `INDEXER_CONCURRENCY` log queries at once, stored with one checkpoint. A failed query stores nothing. With the defaults and a range of 10, one batch is 300 blocks.
- Pace: at most `INDEXER_LOG_QUERIES_PER_SECOND` log queries are started per second, default 5.
- Retry: one RPC call is retried up to 5 times with exponential backoff. A failed batch is retried from 1 to 60 seconds apart, without an attempt limit.
- After a rate limit the batch and the parallel queries shrink, the range stays. After a timeout or another RPC error the parallel queries shrink, then the range. All grow back after success.
- A range the provider rejects is not tried again until a restart.
- Status: `GET /health/indexer`, with head, last processed block, lag, last success and the kind of the last error.
- `INDEXER_START_BLOCK` applies only without a checkpoint.
- Rebuild: stop the API, delete the rows of `indexed_events` and `indexer_checkpoints`, start again.
