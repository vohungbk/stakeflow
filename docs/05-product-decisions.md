# StakeFlow — Product Decisions & Assumptions

> Product Definition · M1 · Version 1.0

This is the decision log for choices that affect product scope. Update it when a decision is confirmed or changed.

| ID | Topic | M1 baseline | Status |
|---|---|---|---|
| PD-01 | Product type | Single-pool non-custodial ERC-20 staking dApp | Proposed |
| PD-02 | Network | Ethereum Sepolia only | Proposed |
| PD-03 | Asset type | Mock ERC-20 test tokens only | Proposed |
| PD-04 | Token arrangement | Separate staking and reward mock tokens. Mock tokens have a public mint, capped at 1,000 per call | Confirmed (M3.5, 2026-12-11) |
| PD-05 | User custody | User wallet signs all user transactions | Proposed |
| PD-06 | Staking lock | No lock-up period; immediate unstake | Proposed |
| PD-07 | Rewards | Reward rate fixed at deployment, shared by the pool, with reward-per-token accounting. Rewards are released only from the funded budget and only while someone stakes | Confirmed (M3.5, 2026-12-11) |
| PD-08 | Reward funding | Admin funds the reward token. Accrual stops when the budget is used, so pending rewards are always funded | Confirmed (M3.5, 2026-12-11) |
| PD-09 | Admin | Single owner, two-step ownership transfer, renounce disabled | Confirmed (M3.5, 2026-12-11) |
| PD-10 | Pause policy | Pause blocks new stakes only. Unstake, claim and funding stay available, and rewards keep accruing | Confirmed (M3.5, 2026-12-11) |
| PD-11 | Backend role | Indexing, history, analytics; not source of truth for balances/rewards | Proposed |
| PD-12 | APR | Estimate only; omit if reliable inputs are unavailable | Proposed |
| PD-13 | Commercial model | No monetization in MVP; portfolio and service-lead generation first | Proposed |
| PD-14 | Security posture | Testnet demo; no independent audit claim; no real funds | Fixed MVP constraint |

## Assumptions to validate during implementation

1. A supported injected wallet is sufficient for the first demo; additional wallet connectors can be added later.
2. Sepolia RPC and faucet access will be available during development and demo.
3. The backend can run as a separate NestJS service.
4. A free-tier PostgreSQL provider or local PostgreSQL can support the demo.
5. The frontend can read critical current state directly from the contracts.
6. The indexer can use RPC log queries and block checkpoints for the MVP.
7. The design will use a single pool and avoid introducing a pool factory.

## Change control

Any change to network, token model, reward accounting, custody model, or admin permissions must be reflected in:
- This decision log.
- PRD functional requirements.
- Smart contract specification.
- Architecture documentation.
- Relevant milestone acceptance criteria.
