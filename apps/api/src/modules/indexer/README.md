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

## Events

`Staked`, `Unstaked`, `RewardsClaimed`, `RewardsFunded`, `Paused`, `Unpaused`. Ownership events are not indexed (D8: the MVP has no ownership UI). Token `Transfer` and `Approval` events are not indexed. `RewardsFunded` covers funding.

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
- Retry: exponential backoff up to 60 seconds. The block range is halved after a failure and grows back after success.
- Status: `GET /health/indexer`.
- `INDEXER_START_BLOCK` applies only without a checkpoint.
- Rebuild: stop the API, delete the rows of `indexed_events` and `indexer_checkpoints`, start again.
