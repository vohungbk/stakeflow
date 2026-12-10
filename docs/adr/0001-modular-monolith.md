# ADR 0001 - Modular monolith backend

- Status: Accepted (required by the M3.1 brief)
- Date: 2026-12-10

## Context

The backend does two things: index contract events and serve read queries. There is one contract, one chain and demo-level traffic.

## Decision

One NestJS application with separate modules. The indexer runs in the same process as the API. One PostgreSQL database.

## Rules

- Modules expose services through NestJS module exports only.
- Only the indexer module writes indexed data and checkpoints.
- The indexer can be switched on or off by configuration. Run exactly one active indexer.

## Alternatives

| Option | Why not |
|---|---|
| Separate indexer service | Extra deployment and configuration without a current need |
| Microservices with a queue | Premature |
| Next.js route handlers only | A long-running indexer does not fit request-based hosting, and the stack goal includes NestJS |
| Hosted indexer or subgraph | Removes the portfolio indexing work |

## Consequences

- Simple to run and deploy.
- A host that sleeps idle processes will pause indexing. The checkpoint and backfill recover it. Consider this when choosing hosting.
- Split the indexer into its own entrypoint later only if scaling the API needs it.
