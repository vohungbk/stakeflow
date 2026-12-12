# StakeFlow - Database Schema

> M3.4. The schema is in `apps/api/prisma/schema.prisma`. It follows ADR 0004 and `data-flow.md`, section 5.

The indexed tables are a read model that can be rebuilt from the chain. It holds no rewards, permissions or keys. The only balances are the historical observations of M5.6, which cannot be rebuilt and are never read as the current balance.

## Tables

| Table                 | Content                       | Key                                                                                           |
| --------------------- | ----------------------------- | --------------------------------------------------------------------------------------------- |
| `indexed_events`      | One row per contract event    | Surrogate `id`. Unique on chain ID, transaction hash, log index                               |
| `indexer_checkpoints` | The last processed block      | Chain ID and contract address                                                                 |

Choices made in M3.4:

- `uint256` amounts are `NUMERIC(78,0)`.
- `account` and `amount` are optional, because pause and unpause events have no amount, and may have no account.
- `event_type` is text. An enum would need the M4 event names.
- `last_finalized_block` is empty until a block is known to be finalized.
- Two indexes beside the unique key: history by account, and removal by block after a reorganization.

Choices made in M4.8:

- Added to `indexed_events`: `transaction_index`, `data` (decoded arguments), `processing_status` and `created_at`. A stored row is always `PROCESSED`. Finality is the `finalized` column.
- Added to `indexer_checkpoints`: `last_finalized_block_hash`.
- Addresses are stored in lower case.
- Confirmation depth and rollback limit: see the [indexer README](../../apps/api/src/modules/indexer/README.md#confirmation-policy-d7).

Choices made in M4.9:

- History filters, pagination and admin events: see the [transactions README](../../apps/api/src/modules/transactions/README.md).
- No new column or index. The wallet filter uses the account index, the detail query uses the unique key. The event type filter runs on the rows of one wallet.

Added in M5.6 (see the [portfolio README](../../apps/api/src/modules/portfolio/README.md)):

| Table                       | Content                          | Key                                                      |
| --------------------------- | -------------------------------- | -------------------------------------------------------- |
| `tracked_wallets`           | Wallets to collect, and schedule | Chain ID and address                                     |
| `portfolio_snapshots`       | One valuation per interval       | Surrogate `id`. Unique on chain ID, address and interval |
| `portfolio_snapshot_assets` | Balance and price of each asset  | Snapshot and asset ID                                    |

- USD values and prices are exact decimal strings. Raw balances are `NUMERIC(78,0)`.
- Snapshots are inserted once and never updated.
