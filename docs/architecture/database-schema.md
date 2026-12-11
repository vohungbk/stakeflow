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

## Open points

| Point                                                                  | Decide before            |
| ---------------------------------------------------------------------- | ------------------------ |
| Whether the contract events need other columns (`smart-contract-spec.md`, section 6) | Indexer implementation |
| Stored address form (lower case or EIP-55 checksum). Only one is used  | Indexer implementation   |
| Confirmation depth and reorganization limits                           | Indexer implementation   |
| History filters, pagination and how admin events combine with accounts | API specification        |
| Index for the event type filter                                        | API specification        |
