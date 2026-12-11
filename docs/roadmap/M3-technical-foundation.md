# M3 - Technical Foundation

## 1. Objective

Define the architecture, then initialize an empty but working project foundation. No product features.

## 2. Parts

| Part | Content | Status |
|---|---|---|
| M3.1 | Architecture and Technical Decisions | Approved by the product owner on 2026-12-10 |
| M3.2 | Monorepo Foundation | Implemented, awaiting review |
| M3.3 | Frontend Foundation | Implemented, awaiting review |
| M3.4 | Backend and Database Foundation | Implemented, awaiting review |
| M3.5 | Smart Contract Workspace | Approved by the product owner on 2026-12-11 |
| M3.6 | Integration and Foundation Review | Approved by the product owner on 2026-12-11 |

The M3.2 brief moved the app skeletons, environment example and README into M3.2. Shared packages are created only when an implementation needs them. CI is not assigned to a part yet.

### M3.5 checklist

The M3.5 brief moved the minimum contract specification and the staking contract from M4 into M3.5. This replaces the "no staking or reward feature" line in section 4 for the contract only.

- [x] Contract decisions confirmed by the product owner (token, reward, pause, admin)
- [x] `packages/contracts` with Hardhat 3, Solidity 0.8.39, OpenZeppelin 5.6.1
- [x] Staking contract and mock ERC-20 token
- [x] Ignition deployment, deployment record, ABI export
- [x] Compile, type check, lint, build and format check pass locally
- [x] Manual verification on a local Hardhat node
- [ ] Sepolia deployment and source verification
- [ ] Automated contract tests (excluded by the M3.5 brief, required by ADR 0003 and the security architecture)
- [x] Product owner review

### M3.4 checklist

- [x] Module boundaries: config, database, health, chain, indexer, transactions
- [x] Prisma 7 with the PostgreSQL adapter, environment validation, lifecycle handling
- [x] Initial migration for indexed events and indexer checkpoints
- [x] Liveness and readiness endpoints, readiness 503 without a database
- [x] Type check, lint, build and format check pass locally
- [x] Migration and endpoints checked on PostgreSQL 16.3
- [ ] Checked on PostgreSQL 18, the pinned version
- [ ] Product owner review

Not part of M3.4: indexing, RPC access, history endpoints, RPC and indexer lag in health, API schemas in `packages/shared`, and tests. Open schema points are in `docs/architecture/database-schema.md`.

### M3.3 checklist

The database foundation belongs to M3.4 and the smart contract workspace to M3.5.

- [x] Design tokens from the M2 Figma variables, dark only
- [x] Desktop sidebar, mobile bottom navigation, header
- [x] Wallet and network UI placeholders
- [x] shadcn/ui components and shared states
- [x] Dashboard, Staking, Transactions, Admin, Settings
- [x] Admin access states, with no controls unless authorized
- [x] Keyboard review, loading and error states checked
- [x] Type check, lint, build and manual check at 1440px and 390px
- [x] Comparison with the Figma file (partial, see M3.3.1)
- [ ] Product owner review

### M3.2 checklist

- [x] pnpm workspace and Turborepo
- [x] Shared TypeScript and ESLint presets (`packages/config`)
- [x] Prettier, `.editorconfig`, `.gitignore`, version pins
- [x] `.DS_Store` removed from tracking
- [x] `apps/web` and `apps/api` skeletons
- [x] API environment validation and `.env.example`
- [x] README
- [x] Install, lint, type check, build and format check pass locally
- [ ] Verified from a fresh clone
- [ ] Product owner review

### M3.3.1 Figma design alignment

Implemented, awaiting review. Colors come from the Figma variables. M1 and the decisions in section 5.2 still apply, so there is no Approval filter and there is one reward value.

Compared with Figma: Foundation (tokens), desktop Dashboard (disconnected), Staking (approval required), Transactions, Admin, Admin states, Settings, and the mobile disconnected Dashboard.

Awaiting Figma verification:

- All other mobile screens. Their layout is the desktop content stacked in one column.
- Other Staking variants, including Unstake. Transaction steps show for Stake only.
- Connected, pending, success, error and paused states, dialogs and toasts.
- Component details in the Foundation page below the primary and secondary buttons.

## 3. M3.1 deliverables

- [x] `docs/architecture/system-architecture.md`
- [x] `docs/architecture/technology-stack.md`
- [x] `docs/architecture/repository-structure.md`
- [x] `docs/architecture/data-flow.md`
- [x] `docs/architecture/security-architecture.md`
- [x] `docs/architecture/integration-strategy.md`
- [x] `docs/adr/0001-modular-monolith.md`
- [x] `docs/adr/0002-web3-wallet-integration.md`
- [x] `docs/adr/0003-smart-contract-tooling.md`
- [x] `docs/adr/0004-onchain-data-and-indexing.md`
- [x] `docs/roadmap/M3-technical-foundation.md`
- [x] Final reconciliation
- [x] Product owner approval of Recommended items (2026-12-10)

## 4. M3 foundation exit criteria

- Given a fresh clone, when the developer follows the README, then install, lint, type check and build succeed.
- Given the skeleton API, when health is requested, then it reports database connectivity.
- Given the repository, when it is scanned, then no secret is committed.
- No staking, reward, wallet or indexing feature is implemented.

## 5. M3.1 final reconciliation

### 5.1 Decisions confirmed

These come from M1 or from the M3.1 briefs.

- M1 is the primary product scope and the implementation baseline.
- Modular monolith, non-custodial, Sepolia only, contracts authoritative.
- The database is an indexed read model.
- The frontend owns immediate transaction feedback. The indexer owns confirmed event history.
- Approval is an on-chain transaction, not a history category.
- Prefer stable releases. Prisma stays on the stable 7 line.

### 5.2 Conflicts resolved

M1 and M2 documents are not edited for these points. Implementation follows the resolution.

| ID | Discrepancy | Resolution |
|---|---|---|
| C-01 | The M2 screen spec has Approval as a history type and filter. FR-09 and US-11 do not | No Approval category or filter |
| C-02 | M2 history has a Status column and M2 lists rejected and reverted states. These produce no contract events | History shows indexed and finalized state. Rejected and reverted appear only in transaction feedback |
| C-03 | M2 lists Pending and Claimable rewards separately. BR-05 says "pending and claimable" and FR-04 says "pending/claimable", without defining two metrics. US-08 describes pending rewards as what is claimable | One value, labelled "Pending rewards" |
| C-04 | PRD section 6 mentions app preferences in Settings. M2 forbids unrelated preferences, and M1 names none | Wallet address, network, network status, disconnect |
| C-05 | M2 is completed in Figma, but the checklist is unchecked and no link or handoff export is in the repository | Completion recorded in the M2 roadmap with a URL placeholder |
| C-06 | M1 documents say "Proposed" although the M1 criteria are complete | Status recorded in the M1 roadmap |

Any other design element without an M1 requirement is not implemented without a PRD change.

If M4 introduces a claimable amount that differs from pending rewards (funding limit, PRD section 11), the PRD must be changed first.

### 5.3 Deferred decisions

| Decision | When |
|---|---|
| Token arrangement, reward model, pause behavior, rate updates, admin model, funding limits, APR display, test token distribution, exact event names, Solidity version | M4 |
| Confirmation policy (indexer depth, UI count) | Before indexer implementation |
| Admin events versus the history address filter | API specification |
| Hosting, RPC provider | Deployment milestone (RPC provider is needed before indexer work) |
| End-to-end test tool | When the UI exists |

### 5.4 Version compatibility decisions

See `docs/architecture/technology-stack.md`. Summary: Node 24, TypeScript 6.0.3, Next.js 16.5.1, NestJS 12.6.3, Prisma 7.10.1, ESLint 10.16.0 without `eslint-config-next`, Hardhat 3.25.0, PostgreSQL 18.

### 5.5 Remaining prerequisites for M3.2

1. M3.1 documents committed.
2. Node 24.15 or later (local: 24.22.1) and Corepack for pnpm 11.29.0 (local pnpm: 10.2.0).

The Figma URL and the M4 decisions do not block M3.2.

## 6. M3 completion summary

### 6.1 M3.6 checklist

- [x] Frozen-lockfile install, type check, lint, build and format check pass on a fresh clone
- [x] Web, API and contracts build alone and through the root workflow
- [x] API `dev`, `build` and `typecheck` scripts generate the Prisma client, so they work alone on a fresh clone
- [x] Exported ABIs match the compiled artifacts
- [x] Web and API can import the contracts package, checked in a temporary copy. No dependency was added
- [x] Setup documentation reviewed
- [x] Product owner review

### 6.2 Implemented

- Next.js frontend foundation and UI, with placeholder content.
- NestJS backend foundation with health endpoints.
- PostgreSQL and Prisma schema foundation.
- Smart contract workspace and local deployment.
- Contract ABI export.

### 6.3 Deferred, not yet integrated

- Frontend wallet connection and contract reads and writes.
- Frontend to API transaction history integration.
- Sepolia event indexer.
- Contract unit, fuzz and invariant tests required by ADR 0003.
- Sepolia deployment and source verification.

## 7. Next milestone

M4. It covers what remains of the contract work: review of `docs/architecture/smart-contract-spec.md` and contract tests.

Prerequisites:

- Owner review of the parts that still await it (section 2).
- Migrations and endpoints checked on PostgreSQL 18.
- Before Sepolia deployment: an approved reward rate, an RPC provider, a funded testnet-only wallet and an Etherscan API key.
- Before the indexer: the confirmation policy.
