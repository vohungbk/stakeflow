# StakeFlow - System Architecture

> M3.1 - Architecture and Technical Decisions - Version 1.0 - Status: Approved 2026-12-10

## 1. Status labels

All architecture documents use these labels. The product owner approved the Recommended items on 2026-12-10. Deferred and Open items are not covered by that approval.

| Label | Meaning |
|---|---|
| Confirmed | Fixed by an approved M1/M2 constraint or by the M3.1 brief |
| Recommended | Proposed by this milestone. Needs product owner approval |
| Open | Not decided. The owner milestone is named |

## 2. Repository state at M3.1

- The repository contains documentation only. No application, package, contract, infrastructure or integration exists.
- M1 documents `docs/00` to `docs/05` are present.
- M2 documents `docs/06` to `docs/08` and `docs/roadmap/M2-ui-ux-design.md` are present.
- M2 is completed in Figma, as reported by the product owner. The repository has no Figma link or export, so the file was not inspected. See `docs/roadmap/M2-ui-ux-design.md`.

## 3. System context

```mermaid
flowchart LR
  user([Wallet user])
  admin([Contract admin])
  wallet[Injected wallet]
  web[apps/web<br/>Next.js]
  api[apps/api<br/>NestJS API + indexer]
  db[(PostgreSQL)]
  rpc[Sepolia RPC provider]
  chain[Sepolia<br/>ERC-20 tokens + Staking contract]
  explorer[Sepolia Etherscan]

  user --> web
  admin --> web
  web <-->|sign and send| wallet
  wallet --> chain
  web -->|contract reads| rpc
  web -->|history, read only| api
  api -->|logs, blocks| rpc
  api --> db
  rpc --> chain
  web -.link.-> explorer
```

## 4. Component responsibilities

| Component | Responsibilities | Must not |
|---|---|---|
| Smart contracts | Custody of staked tokens, reward accounting, admin authorization, pause state, event emission | Depend on the backend |
| Web | UI, wallet connection, contract reads, transaction submission through the wallet, transaction lifecycle UI | Hold keys, compute authoritative rewards, enforce authorization |
| API | Read-only REST access to indexed history and indexer status | Sign or send transactions, serve balances or rewards as authoritative |
| Indexer (module inside API) | Read contract events, store them idempotently, keep a checkpoint, handle reorgs | Write to the chain |
| PostgreSQL | Indexed events and indexer checkpoint | Store private keys or authoritative balances |
| Wallet | Key custody, user consent, signing, broadcasting | - |
| RPC provider | Chain access for web and API | - |

## 5. Principles (Confirmed)

1. Modular monolith backend. No microservices. See ADR 0001.
2. Non-custodial. The user wallet signs every transaction.
3. Contracts are authoritative for on-chain state. Database data never overrides it.
4. The backend indexes events for history queries only.
5. Ethereum Sepolia only (chain ID 11155111). No mainnet support.
6. No unnecessary infrastructure: no queue, no cache server, no message broker.

## 6. Backend modules (Recommended)

| Module | Responsibility |
|---|---|
| `config` | Load and validate environment variables at startup |
| `database` | Prisma client and connection lifecycle |
| `chain` | Viem public client, contract addresses, ABIs |
| `indexer` | Polling loop, decoding, reorg handling, checkpoint |
| `transactions` | History queries and REST endpoints |
| `health` | Liveness, database, RPC and indexer lag |

Rules:

- `transactions` reads what `indexer` writes. They share the database schema, not internal services.
- Only `chain` creates RPC clients.

## 7. Frontend areas (Recommended)

Routes follow the M2 screens: Dashboard, Staking, Transactions, Admin, Settings. Wallet, contract and API code is grouped by feature. See `repository-structure.md`.

## 8. Open questions

| Question | Owner milestone |
|---|---|
| Token arrangement, reward model, pause behavior, rate changes, admin transfer policy, funding limits, APR display (PRD section 11) | M4 |
| Confirmation policy: indexer depth and UI confirmation count | Before indexer implementation |
| Hosting for web, API and database | Deployment milestone |
