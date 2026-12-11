# M4 - Integration and Product Implementation

> Status: Plan approved by the product owner on 2026-12-11. M4.2 and M4.4 are implemented. M4.3 is deployed, verified and funded on Sepolia; its manual verification is open. The other milestones are not implemented. The decisions in section 5 stay open until confirmed one by one.
> M4.1 is this plan. Implementation starts at M4.2.

## 1. M3 baseline

| Area | Exists | Does not exist |
|---|---|---|
| `packages/contracts` | `StakeFlowStaking`, `MockERC20`, Ignition module, local deployment, ABI export | Automated tests, Sepolia deployment, `deployments/11155111.json` |
| `apps/web` | Five pages with placeholders, shared states, explorer link helper | Wagmi, Viem, TanStack Query, any contract or API call. History shows sample data |
| `apps/api` | Config validation, Prisma service, health (database only), empty `chain`, `indexer`, `transactions` modules | RPC client, indexing, history endpoints |
| Database | `indexed_events`, `indexer_checkpoints`, initial migration | Any writer or reader. Checked on PostgreSQL 16.3 only |
| Packages | `config`, `contracts` | `packages/shared`. No app depends on `contracts` yet |

## 2. Objective and scope

Deliver a working StakeFlow MVP on Ethereum Sepolia with mock tokens.

| Workstream | Content | Milestones |
|---|---|---|
| A. Contract tests | Unit, revert, fuzz and invariant tests (ADR 0003). TypeScript integration tests of ADR 0003 are not planned | M4.2 |
| B. Wallet | Injected wallet with Wagmi and Viem, network handling | M4.4 |
| C. Web contract integration | Reads, user transactions, admin operations | M4.5, M4.6, M4.7 |
| D. Indexer | NestJS module that indexes staking events | M4.8 |
| E. History | Read API and Transactions page | M4.9, M4.10 |
| Release | Sepolia deployment, end-to-end verification | M4.3, M4.11 |

Fixed constraints: Sepolia only, mock tokens, non-custodial, injected wallets only, contracts authoritative, database is a read model, the backend holds no private key and sends no transaction, no APR claim without a defined basis.

Not in M4: mainnet, WalletConnect, RainbowKit, new product features, UI redesign, microservices, hosted indexers.

## 3. Order and dependencies

```mermaid
flowchart LR
  A[M4.2 Contract tests] --> B[M4.3 Sepolia deployment]
  W[M4.4 Wallet] --> R[M4.5 Contract reads]
  B --> R
  R --> T[M4.6 User transactions]
  T --> AD[M4.7 Admin]
  B --> I[M4.8 Indexer]
  I --> H[M4.9 History API]
  H --> P[M4.10 History UI]
  W --> P
  AD --> E[M4.11 End-to-end check]
  P --> E
```

- M4.2 and M4.4 can start now.
- M4.8 and M4.9 do not depend on the web work.
- This replaces the order in `integration-strategy.md` section 4 for M4: the web contract work does not wait for the indexer.

## 4. Milestones

Each milestone ends with: root `typecheck`, `lint`, `build` and `format:check` pass, tests of that milestone pass, README and `.env.example` updated where needed, owner review.

### M4.2 - Contract test suite

- **Goal:** Prove the contract behavior before any public deployment.
- **Status:** Approved by the product owner on 2026-12-11.
- **Depends on:** M3. **Decisions:** none.
- **Scope:**
  - Solidity tests with the Hardhat 3 runner, which supports fuzz and invariant tests. Add `forge-std` as a dev dependency, pinned to an exact version.
  - Unit: constructor, stake, unstake, claim, `fundRewards`, pause and unpause, two-step ownership transfer, disabled renounce, views, events, mock mint cap.
  - Reverts: every error in `smart-contract-spec.md` section 7 that the contract or mock can raise. Reentrancy through a test-only malicious token.
  - Boundaries: zero and one wei, full unstake, empty budget, exhausted budget, no stakers, refunding after exhaustion, rate limits.
  - Fuzz: amounts, elapsed time, several stakers, funding sizes. Rewards stay proportional within rounding.
  - Invariants, over random sequences of all actions and time changes:
    - `totalStaked` equals the sum of staked balances.
    - Staking token balance of the contract is at least `totalStaked`.
    - Reward token balance covers `availableRewards` plus all pending rewards.
    - Claimed plus pending plus available never exceeds funded.
  - No integration tests. The M4.2 brief excludes them.
  - A `test` script and a Turborepo `test` task.
- **Files:** `packages/contracts/test/`, `packages/contracts/hardhat.config.ts`, package scripts, `turbo.json`, lockfile.
- **Acceptance:**
  - Given a fresh clone, when `pnpm test` runs, then unit, revert, fuzz and invariant tests all run and pass.
  - Given the invariant tests, when they finish, then they report calls on stake, unstake, claim and fund, not only reverted calls.
  - Given a test finds a contract defect, when it is confirmed, then the owner approves the contract change before it is made.
- **Manual verification:** Run the tests. Check the reported fuzz and invariant run counts. Break one rule locally (for example allow `stake` while paused) and see a failure, then restore.
- **Out of scope:** Contract changes without a defect, external audit.

### M4.3 - Sepolia deployment and verification

- **Goal:** Public, verified, funded contracts.
- **Status:** Deployed, verified and funded on Sepolia. D1 to D5 were set by the owner. Addresses: [contracts README](../../packages/contracts/README.md#sepolia-deployment). Open: the manual verification below (stake, unstake, `pause` from a non-owner) and owner review.
- **Depends on:** M4.2. **Decisions:** D1 to D5.
- **Scope:** Hardhat keystore secrets, `preflight:sepolia`, `deploy:sepolia`, `verify:sepolia`, `fund:sepolia`, commit the deployment records. Procedure: [contracts README](../../packages/contracts/README.md#sepolia-deployment).
- **Files:** `packages/contracts/deployments/11155111.json`, `ignition/deployments/chain-11155111/`, `ignition/parameters/sepolia.json`, contracts README.
- **Acceptance:**
  - Given the approved rate and owner, when the deployment completes, then `rewardRate()` and `owner()` on chain match them.
  - Given the deployed contracts, when opened in Etherscan, then the source is verified.
  - Given the funding transaction, when it is confirmed, then `availableRewards()` is above zero.
  - Given the commit, when it is scanned, then it holds no key, RPC URL or API key.
- **Manual verification:** Read `rewardRate`, `owner`, token addresses on Etherscan. Mint, approve, stake and unstake once. Try `pause` from a non-owner and see it revert.
- **Out of scope:** Web, API, hosting.

### M4.4 - Wallet connection and network handling

- **Goal:** Connect an injected wallet and show the correct network state.
- **Status:** Implemented. Waiting for owner review. Checked with a simulated EIP-1193 provider only, not with a real wallet extension.
- **Depends on:** M3. **Decisions:** none (D4 for the web RPC key; a public RPC can be used for development).
- **Scope:** Wagmi, Viem, TanStack Query at the pinned versions, `injected` connector only, providers with server rendering support, web env validation, connect, disconnect, account change, chain change, switch-network request, wrong-network and no-wallet states, header, Settings and Admin prompts.
- **Files:** `apps/web/src/lib/` (wagmi config, env), `apps/web/src/features/wallet/`, `components/layout/`, `app/layout.tsx`, `apps/web/.env.example` (new), `package.json`.
- **Acceptance:**
  - Given a wallet on Sepolia, when I connect, then the header shows the shortened address.
  - Given I reject the request, when the wallet closes, then the app stays disconnected and shows a neutral message.
  - Given a wallet on another chain, when connected, then a wrong-network state shows with a switch action, and write actions are disabled.
  - Given a connected wallet, when the account or chain changes, then the UI updates without a reload.
- **Manual verification:** Connect and disconnect. Reject the request. Open in a browser with no wallet. Switch account and chain in the wallet.
- **Out of scope:** Contract calls, message signing, backend session.

### M4.5 - Contract reads

- **Goal:** Replace placeholders with on-chain data.
- **Depends on:** M4.3, M4.4. **Decisions:** D4.
- **Scope:** Add `@stakeflow/contracts` to the web app. Read token name, symbol, decimals and address, `totalStaked`, `availableRewards`, `rewardRate`, `paused`, wallet balances, allowance, `stakedBalance`, `pendingRewards`, `owner`. Replace the `TKN` constants with on-chain metadata and show the reward token where the UI now shows the staking symbol. Loading, unavailable, error and zero states.
- **Files:** `apps/web/src/features/{pool,position,staking,admin}/`, `lib/constants.ts`, contract config module.
- **Acceptance:**
  - Given no wallet, when I open Dashboard, then public pool values are shown.
  - Given a connected wallet, when data loads, then balance, staked amount and pending rewards match the contract.
  - Given the RPC fails, when values cannot be read, then they show as unavailable, never as zero.
  - Given a non-owner wallet, when I open Admin, then access is denied.
- **Manual verification:** Compare values with Etherscan. Block the RPC URL. Use a wallet with no tokens and no position.
- **Out of scope:** Transactions, APR, USD values.

### M4.6 - Approve, stake, unstake, claim

- **Goal:** Complete user staking flows.
- **Depends on:** M4.5. **Decisions:** D6.
- **Scope:** Amount validation and MAX, exact-amount approval, simulate, sign, wait for receipt, replacement handling, states from `data-flow.md` section 4.1, error mapping for custom errors, refetch after confirmation, explorer link. Claim and quick actions on Dashboard. Demo instructions for test tokens (D9).
- **Files:** `apps/web/src/features/staking/`, `features/position/`, a transaction lifecycle module, README.
- **Acceptance:**
  - Given allowance below the amount, when I stake, then approval is a separate step and stake is enabled after the allowance is read again.
  - Given a submitted transaction, when no receipt exists, then it shows as pending, not as success.
  - Given I reject the signature, when the wallet closes, then no success or failure record appears.
  - Given the pool is paused, when I open Staking, then stake is disabled and unstake and claim work.
  - Given zero pending rewards, when I view Claim, then it is disabled.
- **Manual verification:** Full approve, stake, claim, unstake. Edge cases: too many decimals, amount above balance, speed up or cancel in the wallet, reload while pending.
- **Out of scope:** Unlimited approval, permit, batching.

### M4.7 - Admin operations

- **Goal:** Fund, pause and unpause from the Admin page.
- **Depends on:** M4.6 (lifecycle module). **Decisions:** none.
- **Scope:** Reward token approval and `fundRewards`, `pause`, `unpause`, confirmation dialogs that explain the effect, pause status from the contract.
- **Files:** `apps/web/src/features/admin/`.
- **Acceptance:**
  - Given the owner wallet, when funding is confirmed, then the available reward funding increases by the amount.
  - Given the owner pauses, when confirmed, then new stakes are blocked and unstake and claim still work.
  - Given a non-owner calls the contract directly, when sent, then it reverts.
- **Manual verification:** Fund, pause, unpause. Edge cases: amount above the owner balance, account switch while the dialog is open.
- **Out of scope:** Ownership transfer UI, rate changes, fund recovery.

### M4.8 - Event indexer

- **Goal:** Store staking contract events reliably.
- **Depends on:** M4.3. **Decisions:** D4, D7, D8.
- **Scope:** Viem client in `chain` with chain ID check at startup, block-range polling from the deployment block, decode `Staked`, `Unstaked`, `RewardsClaimed`, `RewardsFunded`, `Paused`, `Unpaused` and the ownership events chosen in D8, insert and checkpoint in one database transaction, duplicate-safe inserts, backoff and range reduction, reorganization and finality handling per `data-flow.md` section 5 and D7, on/off switch, RPC and lag in health. Vitest tests with a fake chain client.
- **Files:** `apps/api/src/modules/{chain,indexer,health,config}/`, `apps/api/.env.example`, `package.json`, `prisma/` only if D8 needs a column, `database-schema.md`.
- **Acceptance:**
  - Given an empty database, when the indexer starts, then it backfills from the deployment block.
  - Given a restart, when it resumes, then it starts after the checkpoint and creates no duplicate.
  - Given an RPC failure, when a batch fails, then the checkpoint does not move.
  - Given a changed block hash at the checkpoint, when detected, then rows above the last finalized block are replaced.
- **Manual verification:** Make a stake and find its row. Stop and restart. Reset the database and backfill. Use a wrong RPC chain and see startup stop. Reorganization is verified by automated tests, because it cannot be forced on Sepolia.
- **Out of scope:** WebSocket subscriptions, token `Transfer` and `Approval` events, multiple instances.

### M4.9 - History API

- **Status:** Implemented. Waiting for owner review. D10 is option (a). Changed from the scope below: page and limit pagination instead of a cursor, indexer status stays at `/health/indexer`, and no Vitest tests. See the [transactions README](../../apps/api/src/modules/transactions/README.md).
- **Goal:** Read-only history endpoints.
- **Depends on:** M4.8. **Decisions:** D10.
- **Scope:** `packages/shared` with zod request and response schemas (`data-flow.md` section 2). Transaction list with account and event type filters and cursor pagination on block number and log index. Indexer status endpoint. Amounts as decimal strings, one stored address form (recommended: lower case), page size limit, one error shape. Vitest tests.
- **Files:** `packages/shared/` (new), `apps/api/src/modules/transactions/`.
- **Acceptance:**
  - Given indexed events, when I request a wallet, then only matching rows return, newest first.
  - Given more rows than the page size, when I follow the cursor, then no row repeats or is missing.
  - Given an invalid address or filter, when requested, then 400 with a stable code.
  - Given the database is down, when requested, then a safe error with no internal detail.
- **Manual verification:** `curl` each filter and a second page. Invalid address. Compare rows with Etherscan.
- **Out of scope:** Write endpoints, balance or reward endpoints, authentication.

### M4.10 - Transaction history UI

- **Goal:** Replace sample data with indexed history.
- **Depends on:** M4.4, M4.9.
- **Scope:** API client, Transactions page and Dashboard recent activity, All, Stake, Unstake, Claim filters, pagination, admin event labels, indexed or finalized state, connect prompt, empty, loading, error and delay states, Sepolia explorer links. Remove `sample-data.ts` and `sample-notice.tsx`.
- **Files:** `apps/web/src/features/history/`, `app/transactions/page.tsx`, `app/dashboard/page.tsx`, `apps/web/.env.example`.
- **Acceptance:**
  - Given an indexed stake, when I open Transactions, then it shows type, amount, hash, time and state, with a working link.
  - Given a confirmed but not indexed transaction, when I view history, then a delay notice is possible and no local row is invented.
  - Given the API is down, when I open the page, then an error state shows and staking still works.
- **Manual verification:** Stake and watch the row appear. Empty wallet. Empty filter. Stop the indexer, then the API.
- **Out of scope:** Transaction detail view, export, rejected, reverted or approval rows.

### M4.11 - End-to-end verification and documentation

- **Goal:** Confirm the MVP against `04-acceptance-criteria.md`.
- **Depends on:** M4.7, M4.10.
- **Scope:** Run journeys A, B and C of the PRD on Sepolia, at desktop and mobile widths. Reconcile history with contract events. Record known limitations. Update README and the M4 status.
- **Files:** README, this document.
- **Acceptance:** Section 7 of this document is met.
- **Out of scope:** New features. Defects found are fixed in the milestone that owns them.

### Separate task - PostgreSQL 18 compatibility

Apply migrations and run the API and indexer on PostgreSQL 18. It does not block M4 work. It blocks M4 completion only if the deployment target uses PostgreSQL 18.

## 5. Decision checklist

Never put private keys or API keys in source, commits, logs or documents.

### 5.1 Blocking before Sepolia deployment (M4.3)

| ID | Decision | Notes |
|---|---|---|
| D1 | Reward rate | Decided: 0.001 token per second. The local demo uses 0.01 token per second, which is 864 per day. The mock mint gives 1,000 per call, so a budget needs one call for about each 27.8 hours at that rate. The rate cannot change later |
| D2 | Deployer and owner wallet | Decided: `0x3C36726D0106927FBC07dAeA25e699158b29de36` is deployer and owner |
| D3 | Etherscan API key | Set in the Hardhat keystore |
| D4 | RPC provider | Deployment URL is set in the Hardhat keystore. The web and API keys are still open. Separate keys for the web app (public, restrict by origin) and for API and deployment (secret). The provider's log range limit affects indexer settings |
| D5 | Initial reward budget | Decided and funded: 3,000 `sfRWD` |

### 5.2 Blocking before a specific implementation milestone

| ID | Decision | Blocks | Notes |
|---|---|---|---|
| D6 | Confirmations before the web shows success | M4.6 | Deferred in `data-flow.md`. No value is set |
| D7 | Indexer confirmation depth and reorganization policy | M4.8 | The mechanism is in ADR 0004. The depth and the limit of a rollback are open. Also: what happens if a reorganization reaches below the last finalized block |
| D8 | Ownership events | M4.8 | `indexed_events` has one `account` column, but these events have two addresses. Options: (a) do not index them, (b) store the new owner only, (c) add a column. Recommended: (a), the MVP has no ownership UI |
| D10 | Admin events and the wallet filter | M4.9 | (a) only events of the connected wallet, (b) also all pool admin events. Recommended: (a) |

### 5.3 Non-blocking or deferrable

| ID | Decision | Recommendation |
|---|---|---|
| D9 | How users get test tokens | Documented `mint` call through Etherscan. A mint button would be a new feature and needs a PRD change |
| D11 | APR display | Keep APR out of the MVP. Two different tokens with no price source give no reliable percentage. Show the reward rate |
| D12 | Hosting of web, API and database | Decide before the public demo. See section 8 |
| D13 | API rate limiting and content security policy | With D12 |

No open contract behavior blocks integration. Known limits: the rate is fixed, there is no rescue function, and reward tokens sent with a plain `transfer` are lost.

## 6. Dependencies added in M4

| Package | Where | Milestone |
|---|---|---|
| `forge-std` | contracts (dev) | M4.2 |
| `wagmi`, `viem`, `@tanstack/react-query` | web | M4.4 |
| `@stakeflow/contracts` | web, api | M4.5, M4.8 |
| `viem`, `vitest` | api | M4.8 |
| `@stakeflow/shared` with `zod` | web, api | M4.9 |

Versions follow `technology-stack.md`. Check them again at install time.

## 7. M4 completion criteria

- Given the contracts, when tests run, then unit, revert, fuzz and invariant tests pass.
- Given Sepolia, when the deployment is checked, then the contracts are verified, funded and recorded in the repository.
- Given an injected wallet on Sepolia, when the user follows the journey, then approve, stake, claim and unstake work.
- Given the owner wallet, when it uses Admin, then funding, pause and unpause work, and other wallets are rejected by the contract.
- Given confirmed events, when the indexer has processed them, then the history matches the chain with no duplicates.
- Given a failed or rejected transaction, when shown, then it is never a success.
- Given the README, when a new developer follows it, then the app runs locally against Sepolia.
- Given the repository, when scanned, then it holds no secret.

## 8. Risks and deferred items

| Risk | Mitigation |
|---|---|
| A test finds a contract defect after deployment | M4.2 before M4.3. A fix needs a new deployment and new records |
| Wrong reward rate | D1 approved in writing. Redeploy is the only fix. A very low rate also loses rewards to rounding |
| Reward budget runs out during the demo | Show funding. Document how the owner funds |
| RPC limits or outage | Configurable URL, range reduction, backoff, unavailable states |
| History lags or differs after a reorganization | Finality state, delay notice, rebuild from the deployment block |
| Web work waits for deployment | M4.4 runs in parallel. D1 to D5 are needed early |
| Public RPC key in the browser | Separate restricted key |

Deferred after M4:

- Hosting, screenshots, recorded walkthrough and architecture diagram (`04-acceptance-criteria.md` section 9). The MVP is not release-ready until these are done or listed as limitations.
- Browser end-to-end test tool.
- Ownership transfer UI, transaction detail view, mint button.
- Multiple pools, other wallets, other chains, external audit.
