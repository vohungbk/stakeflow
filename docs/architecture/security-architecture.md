# StakeFlow - Security Architecture

> M3.1 - Version 1.0 - Testnet only. No audit and no production safety claim.

## 1. Trust boundaries

| Boundary | Trust |
|---|---|
| Contract | Enforces all value movement and permissions |
| Wallet | Holds user keys. The app never sees them |
| Browser | Untrusted. UI checks are for usability only |
| API | Holds no keys and no authority over funds |
| Database | Rebuildable from chain events |
| RPC provider | Third party. Can be slow, wrong or unavailable |

## 2. Admin authorization (Confirmed)

- The contract is the only authority. Every privileged function checks it.
- The web app reads admin identity from the contract to show or hide Admin, and shows access denied otherwise.
- The API has no admin endpoints and no admin role.
- Recommended: a single owner (PD-09). Decided in M3.5: `Ownable2Step`, renounce disabled.

## 3. Threats and controls

| Threat | Control |
|---|---|
| Reentrancy, unsafe token transfers | OpenZeppelin `ReentrancyGuard` and `SafeERC20`, checks-effects-interactions |
| Reward math errors | Specification first (M4), unit, fuzz and invariant tests |
| Unauthorized admin call | On-chain access control, tests for non-admin calls |
| Claims above funding | Accrual only from the funded budget (`smart-contract-spec.md`) |
| Unlimited allowance abuse | Request the exact amount (Recommended) |
| Wrong chain transaction | Chain check before every write |
| Fake token or contract address | Addresses come from versioned deployment files, not user input |
| XSS leading to malicious signature requests | React escaping, no raw HTML injection, content security policy, minimal third-party scripts |
| API abuse | Input validation, pagination limits, rate limiting, CORS allow list |
| SQL injection | Prisma parameterized queries, no string-built SQL |
| Supply chain | Lockfile, few dependencies, review of install scripts, dependency audit |

## 4. Environment variables and secrets

| Variable (proposed name) | Used by | Secret |
|---|---|---|
| `NEXT_PUBLIC_SEPOLIA_RPC_URL` | web | No. Visible in the browser |
| `NEXT_PUBLIC_API_URL` | web | No |
| `DATABASE_URL` | api | Yes |
| `SEPOLIA_RPC_URL` | api, contracts | Yes |
| `INDEXER_POLL_INTERVAL_MS`, `INDEXER_BLOCK_RANGE`, `INDEXER_CONFIRMATIONS` | api | No |
| `CORS_ORIGIN`, `PORT` | api | No |
| `SEPOLIA_DEPLOYER_PRIVATE_KEY` | contracts | Yes. Hardhat keystore, not a plain `.env` file |
| `ETHERSCAN_API_KEY` | contracts verification | Yes |

Contract addresses and deployment blocks are public. Keep them in `packages/contracts/deployments`, not in environment variables.

Rules:

- Anything with the `NEXT_PUBLIC_` prefix is public and is fixed at build time.
- Security risk: an RPC key used in the browser can be copied. Use a separate key for the web app, restrict it by origin if the provider supports it, and never reuse the API key.
- Validate variables at startup and fail fast.
- Commit `.env.example` with empty or public values only.
- Use a dedicated testnet deployer wallet that never holds real funds.
- No private key in web or API, including deployment hosts.

## 5. Current repository findings

- No `.gitignore` exists. Add one before any `.env` file or dependency is created (first task of M3.2).
- `.DS_Store` is committed at the repository root. Remove it from tracking.

## 6. Privacy

Wallet addresses and events are public on-chain data. The history API needs no authentication. Do not collect email, profile or other personal data.

## 7. Not included

User accounts, passwords, Sign-In with Ethereum, server sessions, custody, KYC.
