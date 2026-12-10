# Indexer module

Boundary only. Nothing is read from the chain yet.

## Responsibilities (M3.1, ADR 0004)

- Poll contract logs through the `chain` module. It creates no RPC client itself.
- Decode known events and store them idempotently (chain ID, transaction hash, log index).
- Move the checkpoint in the same database transaction as the events.
- Handle reorganizations and mark finalized rows.
- Be the only writer of `indexed_events` and `indexer_checkpoints`.
- Run as one instance, switched on or off by configuration.

## Not implemented

Polling, decoding, checkpoint logic, retry, backfill, reorganization handling and finality.
They need the M4 contract events and the confirmation policy, which is not decided.
The design is in `docs/architecture/data-flow.md`, section 5.
