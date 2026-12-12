# ADR 0004 - On-chain data and indexing

- Status: Accepted (approved 2026-12-10). The confirmation depth is deferred.
- Date: 2026-12-10

## Context

The UI needs current state and a transaction history. Current state is a contract read. History is hard to query directly over RPC.

## Decision

- Current state: the browser reads contracts directly.
- History: the backend polls `eth_getLogs` and stores events in PostgreSQL.
- Idempotency key: chain ID, transaction hash, log index.
- Checkpoint: block number, block hash and last finalized block, per chain and contract, updated in the same database transaction as the events.
- Reorg: on a checkpoint hash mismatch, delete rows above the last finalized block and reindex. Mark finalized rows with the `finalized` tag after checking their block hash.
- Confirmation depth is configurable. Its value is deferred.
- The database is an indexed read model, not a source of truth.
- ERC-20 Approval events are not indexed.
- `uint256` values are stored as `NUMERIC(78,0)` and sent as strings.

## Conceptual data

| Record | Content |
|---|---|
| Indexed event | chain ID, contract, event type, account, amount, transaction hash, log index, block number, block hash, block time, finalized flag |
| Checkpoint | chain ID, contract, block number, block hash, last finalized block, updated time |

This is not a schema. Schema and migrations belong to a later milestone.

## Alternatives

| Option | Why not |
|---|---|
| WebSocket subscriptions only | Misses events during disconnects. Still needs backfill |
| The Graph or hosted indexer | Extra external service, hides the work to demonstrate |
| Browser reads logs directly | Provider range limits, no checkpoint, slow history |
| Store balances in the database | Risk of overriding on-chain state |

## Consequences

- History lags the chain by the poll interval and confirmation depth.
- The database can be rebuilt from the deployment block.
- Exception since M5.6: portfolio history snapshots record past balances. They cannot be rebuilt and never stand in for on-chain state.
