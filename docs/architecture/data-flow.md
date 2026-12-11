# StakeFlow - Data Flow

> M3.1 - Version 1.0 - Status: Approved 2026-12-10 unless marked

## 1. Source of truth (Confirmed, PRD section 7)

| Data | Source | Read by |
|---|---|---|
| Address, active chain | Wallet | Web |
| Token balance, allowance | ERC-20 contract | Web, direct RPC |
| Staked balance, rewards (shown as pending rewards), total staked, pause state, admin identity | Staking contract | Web, direct RPC |
| Transaction history | Indexed events in PostgreSQL | Web, through API |
| Display preferences | Browser | Web |

The API does not expose balance, position or reward endpoints. This prevents database data from replacing contract data.

## 2. Frontend and backend communication

- REST over HTTPS, JSON, read only. No write endpoints in the MVP.
- Candidate endpoints: transaction list (filter by address and event type, paginated), indexer status, health. Final shapes belong to the API specification.
- `uint256` values are decimal strings in JSON. Never JSON numbers.
- Addresses are validated and stored in one normalized form.
- Request and response schemas live in `packages/shared`.

## 3. Wallet connection

```mermaid
stateDiagram-v2
  [*] --> Disconnected
  Disconnected --> Unavailable: no injected provider
  Disconnected --> Connecting: Connect Wallet
  Connecting --> Disconnected: rejected
  Connecting --> WrongNetwork: chain is not Sepolia
  Connecting --> Connected: chain is Sepolia
  WrongNetwork --> Connected: switch accepted
  Connected --> WrongNetwork: chain changed
  Connected --> Connected: account changed, user data refetched
  Connected --> Disconnected: disconnect
```

- Public pool reads work without a wallet, through the configured Sepolia RPC.
- Writes are disabled unless the wallet chain is 11155111.
- No message signing and no server session. Wallet connection is not backend authentication.

## 4. Transaction lifecycle

```mermaid
sequenceDiagram
  participant U as User
  participant W as Web
  participant K as Wallet
  participant C as Sepolia
  participant I as Indexer
  participant D as Database

  W->>C: read balance, allowance
  alt allowance below amount
    W->>C: simulate approve
    W->>K: request approve
    K->>C: broadcast
    W->>C: wait for receipt
    W->>C: read allowance again
  end
  W->>C: simulate stake
  W->>K: request stake
  U->>K: confirm
  K->>C: broadcast
  K-->>W: transaction hash
  W->>C: wait for receipt
  W->>C: refetch position, balances, pool
  I->>C: poll logs
  I->>D: store event and checkpoint
  W->>D: history through API
```

Unstake, claim, fund, pause and unpause follow the same pattern. Reward funding may also need an approval step. This depends on the M4 contract design.

### 4.1 Status model

| Status | Meaning | Detected by | Contract event | In indexed history |
|---|---|---|---|---|
| Connection rejected | User declines the wallet connection. No transaction exists | Web, wallet error | No | No |
| Signature rejected | User declines the signing request. Nothing is broadcast | Web, wallet error | No | No |
| Submitted | The wallet returned a transaction hash | Web | Not yet | No |
| Pending | The hash is known and no receipt exists yet | Web, RPC | Not yet | No |
| Confirmed | Successful receipt that meets the confirmation policy | Web. Later the indexer | Yes, for staking, claim and admin operations | Yes, after indexing. Approval is excluded |
| Reverted | The receipt status is reverted | Web, RPC | No. Reverted execution emits no logs | No |

Supporting states: idle, simulating, awaiting signature, and:

| State | Entered when | UI |
|---|---|---|
| replaced | The wallet speeds up, cancels or replaces | Follow the new hash. Cancelled is not success |
| unknown | The wait timed out or the RPC failed | "Status unknown", explorer link, check again. Not a failure |

A simulation that fails stops the action before the signing request. It is not an on-chain revert and has no hash.

### 4.2 Responsibilities

| Concern | Frontend (wallet and RPC) | Backend (indexer and API) |
|---|---|---|
| Scope | The transaction this browser started | Confirmed contract events from any client |
| Timing | Immediate | Delayed by polling and confirmation policy |
| Rejected, pending, reverted | Shows them | Does not know them |
| Current balances and rewards | Reads the contract | Does not serve them |
| History | Does not create rows | Owns history rows |

Rules:

- Success is never shown before a successful receipt (Confirmed).
- The confirmation count for UI success is deferred. Keep it a configuration value.
- Allowance strategy: Recommended exact amount, not unlimited.
- Recommended: keep pending hashes in browser storage so a reload can resume the status check.
- Approval is an on-chain transaction with its own lifecycle in the transaction feedback. It is not a history category.

## 5. Indexing

The database is an indexed read model. It is not a source of truth and can be rebuilt from the chain.

### 5.1 Block scanning

- Start at the contract deployment block. Later runs start after the checkpoint.
- Scan upward in ranges. The range size is configurable.
- The upper bound is the head minus the confirmation depth. The depth is configurable. Its value is deferred.
- One indexer instance in the MVP.

### 5.2 Event processing

1. Read the checkpoint and verify its block hash (section 5.5).
2. Read the hash of the range end block, fetch logs, then read the hash again. Discard the batch if it changed.
3. Filter by contract address and known events. Decode with the ABI.
4. Order by block number and log index. Read block timestamps.
5. In one database transaction: insert events, then move the checkpoint.

Events: Stake, Unstake, RewardsClaimed, reward funding, pause and unpause. Exact names and fields are deferred to M4. ERC-20 Approval is not indexed.

### 5.3 Duplicate prevention

- Unique key on chain ID, transaction hash and log index.
- Insert and ignore on conflict, so a repeated range is harmless.

### 5.4 Retry

- Retry with exponential backoff and an upper limit on the delay.
- Never advance the checkpoint after a failure.
- Reduce the range when the provider rejects it as too large.
- Report lag and the last error through the status endpoint.

### 5.5 Reorganization

- Keep the checkpoint block hash and the last finalized block.
- When the checkpoint hash no longer matches the chain, delete rows above the last finalized block and scan again from there.
- Before marking rows finalized (`finalized` block tag), check their block hash against the chain. Rescan on mismatch.
- Finalized rows are not rolled back.

### 5.6 Confirmation policy

Indexer (D7, set in M4.8): 12 confirmations by default, finality from the `finalized` block tag. Details: [indexer README](../../apps/api/src/modules/indexer/README.md#confirmation-policy-d7). The UI confirmation count (D6) is separate.

## 6. Status synchronization

| Layer | Meaning | Shown as |
|---|---|---|
| Receipt (web) | Transaction included, successful or reverted | Feedback modal, current position |
| Indexed (API) | Event stored | History row |
| Finalized (API) | Block is finalized | History row finality |

- A confirmed transaction may not appear in history yet. Show the indexer delay. Do not insert a local fake row (FR-09).

## 7. History scope

- Filters: All, Stake, Unstake, Claim (US-11).
- Admin events are displayed (FR-09) under All. How they combine with the address filter is decided in the API specification.
- Approval is not included.

## 8. Error handling

| Error | Handling |
|---|---|
| User rejected | Neutral message, no failure record |
| Insufficient balance or allowance | Block before submission |
| Wrong network | Disable writes, offer switch |
| Revert | Map contract custom errors to plain messages |
| RPC unavailable | Show data as unavailable, never as zero. Do not show stale values as current |
| API unavailable | History shows an error state. Staking actions keep working |
| Indexer delayed | Delay notice on history and recent activity |

API errors use one JSON shape with a stable code and a safe message. No stack traces or RPC URLs in responses.
