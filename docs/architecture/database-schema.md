# StakeFlow - Database Schema

> M3.4. The schema is in `apps/api/prisma/schema.prisma`. It follows ADR 0004 and `data-flow.md`, section 5.

The database is an indexed read model. It can be rebuilt from the chain. It holds no balances, rewards, permissions or keys.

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

## Open points

| Point                                                                  | Decide before            |
| ---------------------------------------------------------------------- | ------------------------ |
| History filters, pagination and how admin events combine with accounts | API specification        |
| Index for the event type filter                                        | API specification        |
