# StakeFlow - Integration Strategy

> M3.1 - Version 1.0 - Status: Approved 2026-12-10

## 1. Integration points

| Integration | Mechanism | Contract between sides |
|---|---|---|
| Web to wallet | Wagmi with the injected connector | EIP-1193 provider |
| Web to chain | Viem through Wagmi, HTTP RPC | Generated ABIs and addresses |
| Web to API | REST read only | Schemas in `packages/shared` |
| API to chain | Viem public client, polling | Same ABIs and addresses |
| API to database | Prisma with `@prisma/adapter-pg` | Prisma schema, owned by `apps/api` |
| Contracts to consumers | Build output of `packages/contracts` | ABI, address, deployment block |
| Web to explorer | Links only | Explorer base URL in chain config |

## 2. Smart contract boundaries

- Web may call: view functions, `approve`, `stake`, `unstake`, `claim`, and admin functions through the admin wallet. Names are placeholders until M4.
- API may call: view functions, block and log queries. It has no wallet client.
- Contract interface changes require: new ABI export, indexer review, web review, and new deployment records.

## 3. Sepolia configuration

| Item | Value |
|---|---|
| Chain ID | 11155111 (Confirmed) |
| Chain definition | `sepolia` from `viem/chains` |
| Explorer | `https://sepolia.etherscan.io` |
| Allowed chains in Wagmi | Sepolia only |
| Local development | Hardhat simulated network for contract tests |

- The API checks the RPC chain ID at startup and stops on mismatch.
- A redeployment changes the address and deployment block. The checkpoint is keyed by chain ID and contract address, so old data is not mixed with new data.
- Test tokens come from a documented mint or faucet flow. The mock tokens have a public, capped `mint` (M3.5).

## 4. Delivery order

1. Foundation: workspace, apps and packages skeletons, CI checks.
2. M4 contract specification.
3. Contract implementation, tests, Sepolia deployment, ABI export.
4. Indexer and read API against the real events.
5. Web integration with wallet and contracts.
6. Web history integration, end-to-end check, deployment.

Web UI work from M2 can start with typed placeholders after step 1, but must not invent contract behavior.

## 5. External dependency failures

| Dependency | Failure effect | Response |
|---|---|---|
| RPC provider | Reads and indexing fail | Configurable URL, retry, health status |
| Database | History unavailable | Error state. Wallet actions still work |
| API | History unavailable | Same as above |
| Wallet | No writes | Public reads still shown |
| Explorer | Links fail | No effect on app state |
