# StakeFlow — Business Requirements

> Product Definition · M1 · Version 1.0 · Status: Proposed baseline

## 1. Business opportunity

Web3 projects that distribute token incentives often need a clear interface for users to deposit supported tokens, track accrued rewards, and withdraw their positions. StakeFlow demonstrates a focused staking product that could later serve as a reusable foundation for project-specific staking experiences.

For this first project, the primary business objective is **portfolio and capability validation**, not immediate revenue generation.

## 2. Business objectives

| ID | Objective | Intended outcome |
|---|---|---|
| BO-01 | Demonstrate Web3 full-stack capability | A reviewer can inspect a working dApp and its architecture |
| BO-02 | Demonstrate smart contract integration | Core user actions execute against deployed Sepolia contracts |
| BO-03 | Demonstrate reliable transaction UX | Users can understand approval, pending, success, and failure states |
| BO-04 | Demonstrate blockchain data handling | Contract events are indexed and exposed through a backend API |
| BO-05 | Create a reusable foundation | The codebase can support later enhancements without rebuilding the MVP |

## 3. Target market and users

### Initial audience
- Upwork clients seeking Web3 frontend and dApp integration.
- Early-stage Web3 teams evaluating a developer's implementation skills.
- Developers reviewing the repository as a technical portfolio.

### Product personas

**Persona A — Wallet user**
- Has a browser wallet such as MetaMask.
- Wants to stake test ERC-20 tokens.
- Needs to understand how much is staked and what rewards are claimable.
- Expects to sign transactions personally.

**Persona B — Pool administrator**
- Is the designated owner/admin of the staking contract.
- Needs to fund the reward pool.
- Needs a controlled way to pause and resume staking operations.
- Must be able to verify administrative actions on-chain.

## 4. Value proposition

**For wallet users:** a simple, transparent staking experience with visible transaction status and on-chain verification.

**For protocol teams:** a demonstrable reference implementation for an ERC-20 staking interface and its supporting indexing services.

## 5. Business model hypotheses (future, not MVP commitments)

These are possible directions, not validated revenue forecasts:

1. **Implementation services:** build or customize staking dApps for Web3 clients.
2. **White-label delivery:** adapt the interface and configuration for a specific token project.
3. **Integration services:** connect an existing staking contract to a frontend and analytics backend.
4. **Hosted SaaS:** potentially offer managed dashboards for multiple projects, subject to security, operational, and legal review.

The MVP will not charge fees, custody funds, or launch a commercial staking service.

## 6. Stakeholders

| Stakeholder | Interest / responsibility |
|---|---|
| Product owner | Scope, priorities, acceptance decisions |
| Developer | Frontend, backend, contracts, deployment |
| Wallet user | Uses staking and reward workflows |
| Contract admin | Performs privileged contract operations |
| RPC / hosting providers | Infrastructure availability |
| Blockchain explorer | Public transaction verification |

## 7. Business requirements

| ID | Requirement | Priority |
|---|---|---|
| BR-01 | Product must be a non-custodial dApp | Must |
| BR-02 | MVP must run on Ethereum Sepolia | Must |
| BR-03 | User must be able to connect a supported wallet | Must |
| BR-04 | User must be able to stake and unstake the supported ERC-20 token | Must |
| BR-05 | User must be able to view pending and claimable rewards | Must |
| BR-06 | User must be able to claim funded rewards | Must |
| BR-07 | User must be able to verify transactions using an explorer | Must |
| BR-08 | Admin must be able to fund rewards | Must |
| BR-09 | Admin must be able to pause and resume supported operations | Must |
| BR-10 | Backend must index relevant contract events | Must |
| BR-11 | Dashboard must distinguish unavailable, loading, and zero-value states | Must |
| BR-12 | Product must clearly identify the Sepolia testnet and test-token nature of the product | Must |
| BR-13 | Product should provide basic transaction filters and history | Should |
| BR-14 | Product may support multiple pools in a later release | Later |

## 8. Key business rules

1. Only the configured staking token can be deposited.
2. Users must approve the staking contract before it can transfer ERC-20 tokens, unless sufficient allowance already exists.
3. Approval and stake are separate transactions in the standard ERC-20 flow.
4. A user can only unstake up to their recorded staking balance.
5. Rewards accrue according to the contract's documented reward-rate and reward-per-token mechanism.
6. Rewards can only be claimed to the user's wallet when the contract has sufficient reward-token funding.
7. Only the authorized contract administrator can perform privileged operations.
8. Pausing must have explicitly defined effects. At minimum, new stakes and selected admin-sensitive operations may be paused; withdrawal and reward-claim behavior must be deliberately specified rather than accidentally blocked.
9. The UI must not present an estimated APR as guaranteed yield.
10. Indexed backend records are for history and analytics. The contract remains authoritative for current positions and rewards.

## 9. Business risks

| Risk | Impact | Mitigation |
|---|---|---|
| Reward math defects | Incorrect reward accounting | Define formulas and edge cases before implementation; conduct focused review |
| Contract vulnerability | Loss or lock of tokens | Testnet-only scope, OpenZeppelin primitives, threat review; no audit claim |
| RPC outage or rate limits | Reads and indexing may fail | Retry, health status, configurable provider |
| Indexer misses events | Incomplete history | Checkpoints, backfill, idempotency, reorg handling |
| Wallet/network mismatch | User cannot transact | Detect chain and provide switch-network guidance |
| Misleading APR display | User misunderstanding | Label as estimate and document calculation |
| Free-tier changes | Demo availability affected | Keep provider configuration replaceable |

## 10. Business success measures

For the portfolio MVP, measure delivery outcomes rather than speculative financial metrics:

- All core user flows can be demonstrated on Sepolia.
- All privileged operations enforce contract-level permissions.
- Transaction hashes link to the correct explorer.
- Indexed history reconciles with contract events for the demo period.
- A new reviewer can run the project using the README.
- The live demo and screenshots clearly communicate testnet status.

## 11. Explicit exclusions

No token sale, fundraising, investment solicitation, guaranteed yield, real-money operation, mainnet launch, paid subscription, or production audit is part of this project.
