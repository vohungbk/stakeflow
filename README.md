# StakeFlow

Stake, track and swap on Ethereum Sepolia from your own wallet.

**[Live demo](https://stakeflow-dapp.vercel.app/dashboard)** · **[GitHub repository](https://github.com/vohungbk/stakeflow)**

> **Testnet only.** StakeFlow runs on Ethereum Sepolia with test tokens. There are no real funds and no mainnet deployment. The contracts are not audited.

## Overview

StakeFlow is a non-custodial DeFi dApp and a portfolio project. It combines staking, portfolio tracking, market data, token swaps and transaction history in one web app.

- **Non-custodial:** every transaction is signed in your wallet. The backend holds no private key and no user funds.
- **Stake:** deposit the test token `sfSTK` and earn `sfRWD`.
- **Track:** see wallet balances, the staking position, USD valuation and its history.
- **Swap:** trade supported test assets through Uniswap.
- **Review:** follow staking and swap transactions, with links to the Sepolia explorer.

**Demo walkthrough:** connect a wallet on Sepolia, get test tokens (call `mint` on the [staking token](https://sepolia.etherscan.io/address/0x35e130D85A3db791924D901c9bD2da2255dAaa36#writeContract), at most 1,000 per call, gas needs Sepolia ETH), stake and claim on Staking, view holdings on Portfolio, swap on Trade (depends on Sepolia liquidity), and follow each transaction on Transactions.

The demo API runs on a free plan. After 15 minutes without requests, the first request takes about a minute.

## Screenshots

### Dashboard

![Dashboard with the staking pool overview, personal balances and recent transactions](docs/screenshots/dashboard.png)

_Staking pool, personal position and recent activity._

### Portfolio

![Portfolio page with total value, performance chart, asset allocation and asset table](docs/screenshots/portfolio.png)

_Valuation, history and allocation. Assets without a market price are not counted._

### Swap

![Trade page with the swap form, quote details and slippage control](docs/screenshots/swap.png)

_Token swap form with quote details and slippage control._

### Transactions

![Transaction History page with summary cards, filters and the transaction table](docs/screenshots/transactions.png)

_Indexed history with filters and search._

## Features

| Area         | Details                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| Wallet       | Injected wallets (EIP-6963), account changes, wrong network detection and switch action                           |
| Staking      | ERC-20 approval, stake, unstake, claim rewards, pool and position data read from the contract                     |
| Portfolio    | Balances of Sepolia ETH, `sfSTK`, `sfRWD` and test `USDC`, allocation, opt-in value history                       |
| Market data  | CoinGecko prices through the API. Only ETH has a market price, the test tokens are shown as unpriced              |
| Swap         | Uniswap quotes on Sepolia, slippage control, approval and swap signed in the wallet. Depends on Sepolia liquidity |
| Transactions | Staking and swap history, filters by type, status and date, search by token or hash, detail view, explorer links  |
| Settings     | Connected address, current network, network switch and disconnect                                                 |
| Admin        | Pause, unpause and fund rewards. Shown only to the on-chain `owner()`                                             |

## Technology stack

| Layer          | Technology                                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------------------------- |
| Frontend       | Next.js 16 (App Router), React 19, TypeScript, Wagmi, Viem, TanStack Query, Tailwind CSS, shadcn/ui, Recharts |
| Backend        | NestJS 12, TypeScript, Viem, Zod                                                                              |
| Database       | PostgreSQL 18, Prisma 7                                                                                       |
| Blockchain     | Solidity 0.8.39, OpenZeppelin Contracts, Hardhat 3, Ethereum Sepolia                                          |
| Infrastructure | pnpm workspaces, Turborepo, Vercel (web), Render (API), Neon (database)                                       |

Pinned versions and their reasons: [docs/architecture/technology-stack.md](docs/architecture/technology-stack.md).

## Architecture

```mermaid
flowchart LR
    User([User]) --> Web[Web app<br/>Next.js on Vercel]
    Web -->|sign| Wallet[Injected wallet]
    Wallet -->|transactions| Chain[(Ethereum Sepolia)]
    Web -->|balances and contract reads| Chain
    Web -->|REST| API[API and indexer<br/>NestJS on Render]
    API -->|events, receipts, balances| Chain
    API --> DB[(PostgreSQL)]
    API --> CoinGecko[CoinGecko]
    API --> Uniswap[Uniswap API]
```

- **Web app:** connects the wallet, reads balances and staking data from the contracts, and asks the wallet to sign each transaction.
- **API:** serves prices, swap quotes and unsigned swap transactions, transaction history and portfolio history. It never signs.
- **Smart contract:** `StakeFlowStaking` is a single pool with a fixed reward rate paid from a funded budget.
- **Indexer:** reads the staking contract events into PostgreSQL, detects chain reorganizations and continues from a checkpoint.
- **Swap history:** the Uniswap proxy emits no event, so swaps are registered by hash or found through token transfers, then checked on-chain.

More detail: [system architecture](docs/architecture/system-architecture.md), [data flow](docs/architecture/data-flow.md), [security](docs/architecture/security-architecture.md), [indexer](apps/api/src/modules/indexer/README.md).

## Getting started

### Prerequisites

- Node.js 24.15 or later in the 24.x line (`.nvmrc` has 24.24.0)
- pnpm 11.29.0, provided by Corepack
- PostgreSQL 18, running locally

### Installation

```bash
corepack enable pnpm
```

```bash
pnpm install
```

`pnpm -v` must print `11.29.0` inside the repository. If it prints another version, a global pnpm comes first in your `PATH`. Use `corepack pnpm` instead, or remove the global one.

Local development needs only a PostgreSQL connection string for the API. The indexer and history need a Sepolia RPC URL, and swaps need a Uniswap API key. No wallet key is needed. Those are for Sepolia only, see [packages/contracts/README.md](packages/contracts/README.md#environment-variables).

### Environment configuration

```bash
cp apps/api/.env.example apps/api/.env
```

```bash
cp apps/web/.env.example apps/web/.env.local
```

The web file is optional. See [Environment variables](#environment-variables).

### Database migration

1. Start PostgreSQL and create a database:

```bash
createdb stakeflow
```

2. Set `DATABASE_URL` in `apps/api/.env`, with your user and password if the server needs them.

3. Apply the migrations:

```bash
pnpm --filter @stakeflow/api db:migrate:deploy
```

| Command (`pnpm --filter @stakeflow/api <name>`) | Action                                               |
| ----------------------------------------------- | ---------------------------------------------------- |
| `db:generate`                                   | Generate the Prisma client into `src/generated`      |
| `db:migrate:dev --name <name>`                  | Create a migration from schema changes, and apply it |
| `db:migrate:deploy`                             | Apply the committed migrations                       |
| `db:status`                                     | Show migrations that are not applied                 |

The `dev`, `build` and `typecheck` scripts generate the client first.

Prisma stays on version 7. Do not follow its notice to install `prisma@latest`, which is a version 8 prerelease.

The schema is described in `docs/architecture/database-schema.md`.

### Development

Build the shared packages once, because the apps import their compiled output:

```bash
pnpm --filter "./packages/*" build
```

```bash
pnpm dev
```

Run from the repository root.

| Command             | Action                          |
| ------------------- | ------------------------------- |
| `pnpm dev`          | Start web and API in watch mode |
| `pnpm build`        | Compile contracts, build apps   |
| `pnpm lint`         | Lint all packages               |
| `pnpm test`         | Run the contract tests          |
| `pnpm typecheck`    | Type check apps and contracts   |
| `pnpm format`       | Format files with Prettier      |
| `pnpm format:check` | Check formatting                |

Contract commands, ABI export, local deployment and Sepolia deployment: [packages/contracts/README.md](packages/contracts/README.md). The first compile downloads the Solidity compiler.

To run one app: `pnpm --filter @stakeflow/web dev` or `pnpm --filter @stakeflow/api dev`. To build one package, replace `dev` with `build`. The contracts package name is `@stakeflow/contracts`.

| App | URL                   | What it does                                     |
| --- | --------------------- | ------------------------------------------------ |
| web | http://localhost:3000 | Staking, portfolio, swap, history and admin      |
| api | http://localhost:3001 | Health, indexer, history, market, swap endpoints |

If port 3000 is busy, Next.js picks another port and prints it. The API does not: set `PORT` in `apps/api/.env`, and set `CORS_ORIGIN` to the web URL.

<details>
<summary>Wallet behavior and manual check</summary>

Configuration is in `apps/web/src/lib/wagmi.ts`: Wagmi with Viem, Ethereum Sepolia only, injected wallets only. WalletConnect and RainbowKit are not included.

- Wallets that announce themselves through EIP-6963 are listed by name. A wallet that only sets `window.ethereum` is listed as "Browser wallet".
- On a phone, open the app in the browser of a wallet app.
- On another network the app shows "Wrong network" and a switch action. It never switches without a click. If a wallet cannot switch, select Sepolia inside the wallet.
- Disconnect ends the session in the app. Some wallets still list the site as connected until you remove it in the wallet.
- A connected wallet is not treated as an admin. Admin controls appear only for the on-chain `owner()`.

Manual check, with a browser wallet such as MetaMask:

1. Run `pnpm --filter @stakeflow/web dev` and open http://localhost:3000. The header shows "Connect wallet".
2. Reject the connection request, then connect. The header shows the shortened address.
3. Change the account in the wallet. The address updates without a reload.
4. Select another network. Reject the switch, then accept it.
5. Reload the page. The session returns. Disconnect and reload. The wallet stays disconnected.
6. Repeat the connection at mobile width, and in a browser with no wallet.

</details>

## Environment variables

The API reads `apps/api/.env`. The web app reads `apps/web/.env.local`, which is optional (copy `apps/web/.env.example`).

| Variable                                      | App | Default                              | Secret | In production               |
| --------------------------------------------- | --- | ------------------------------------ | ------ | --------------------------- |
| `DATABASE_URL`                                | api | None. The API needs it               | Yes    | Render                      |
| `SEPOLIA_RPC_URL`                             | api | None. Needed by indexer and history  | Yes    | Render                      |
| `UNISWAP_API_KEY`                             | api | None. Swaps are unavailable          | Yes    | Render                      |
| `COINGECKO_API_KEY`                           | api | None. Lower rate limit               | Yes    | Render, optional            |
| `CORS_ORIGIN`                                 | api | `http://localhost:3000`              | No     | Render, required            |
| `TRUST_PROXY_HOPS`                            | api | `0`                                  | No     | `render.yaml`               |
| `INDEXER_ENABLED`, `HISTORY_ENABLED`          | api | `false`                              | No     | `render.yaml`               |
| `PORT`                                        | api | `3001`                               | No     | Set by Render               |
| `INDEXER_*`, `HISTORY_*`, `MARKET_*` (others) | api | See `apps/api/.env.example`          | No     | Only if changed             |
| `NEXT_PUBLIC_API_URL`                         | web | `http://localhost:3001`              | No     | Vercel, required            |
| `NEXT_PUBLIC_SEPOLIA_RPC_URL`                 | web | Public RPC of Viem's `sepolia` chain | No     | Vercel, keyless RPC URL     |
| `NEXT_PUBLIC_SITE_URL`                        | web | `https://stakeflow-dapp.vercel.app`  | No     | Vercel, set on a new domain |

`NEXT_PUBLIC_SEPOLIA_RPC_URL` is visible in the browser and fixed at build time. Security risk: a key inside this URL can be copied. Use a separate key, restricted by origin, and never a server key. The public RPC is for development only.

Rules:

- Names are `UPPER_SNAKE_CASE`. Only values that are safe to publish use the `NEXT_PUBLIC_` prefix.
- Each app owns its own `.env` file. Add a variable to `.env.example` and to the validation schema (`apps/api/src/modules/config/env.ts`) in the same change.
- Invalid values stop the API at startup.
- Never commit `.env` files, private keys or real credentials.

Contract deployment variables (`SEPOLIA_RPC_URL`, `SEPOLIA_DEPLOYER_PRIVATE_KEY`, `ETHERSCAN_API_KEY`) are described in [packages/contracts/README.md](packages/contracts/README.md#environment-variables). Store them in the Hardhat keystore.

## Network and deployment

Network: Ethereum Sepolia, chain ID `11155111`. Live demo: https://stakeflow-dapp.vercel.app/dashboard

| Contract           | Address                                                                                                                              |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `StakeFlowStaking` | [`0xc6174B93E97819333Ec37d71Cb767aEb0Fa21489`](https://sepolia.etherscan.io/address/0xc6174B93E97819333Ec37d71Cb767aEb0Fa21489#code) |
| `sfSTK`            | [`0x35e130D85A3db791924D901c9bD2da2255dAaa36`](https://sepolia.etherscan.io/address/0x35e130D85A3db791924D901c9bD2da2255dAaa36#code) |
| `sfRWD`            | [`0xD6b7E8A7DE0D57CA578DAb5183f3D0bb29d2aE4A`](https://sepolia.etherscan.io/address/0xD6b7E8A7DE0D57CA578DAb5183f3D0bb29d2aE4A#code) |

Free plans only.

| Part     | Host                                                                  | Public URL                              |
| -------- | --------------------------------------------------------------------- | --------------------------------------- |
| Web      | Vercel Hobby, root directory `apps/web` (`apps/web/vercel.json`)      | https://stakeflow-dapp.vercel.app       |
| API      | Render free web service (`render.yaml`), with indexer and history     | https://stakeflow-api-uj98.onrender.com |
| Database | Neon Free PostgreSQL                                                  | Not public                              |
| Chain    | Ethereum Sepolia, chain ID 11155111. Browser and API each use one RPC | -                                       |

Browser -> Vercel (pages). Browser -> Render (API) -> Neon, Sepolia RPC, Uniswap, CoinGecko. Wallet -> Sepolia: every transaction is signed in the wallet. The API holds no key and signs nothing.

Contract addresses and explorer links: [packages/contracts/README.md](packages/contracts/README.md#sepolia-deployment). All three are verified on Etherscan, and their runtime bytecode matches the recorded build (checked 2026-12-12).

<details>
<summary>Deployment runbook, checks, free plan limits and troubleshooting</summary>

### First deployment

1. Push `main`. Render and Vercel build from GitHub.
2. **Neon:** create a project. Copy the **direct** connection string (connection pooling off), with `sslmode=require`. The pooled one rejects the `timezone` startup option of the history module.
3. **Render:** New > Blueprint, select the repository. Enter `DATABASE_URL`, `SEPOLIA_RPC_URL`, `UNISWAP_API_KEY`, `COINGECKO_API_KEY` and `CORS_ORIGIN` (the Vercel URL, set it after step 4 if unknown). `INDEXER_BLOCK_RANGE` is `10`, the Alchemy free limit. A provider with a larger limit allows a larger value.
4. **Vercel:** import the repository, root directory `apps/web`, Node.js 24.x. Set `NEXT_PUBLIC_API_URL` (the Render URL) and `NEXT_PUBLIC_SEPOLIA_RPC_URL` (a keyless RPC such as `https://ethereum-sepolia-rpc.publicnode.com`, a URL with a key stops the build). Deploy.
5. Set `CORS_ORIGIN` on Render to the exact Vercel production URL and redeploy.

The Render build runs `prisma migrate deploy` before the new version starts, so keep migrations backward compatible. Redeploy: push to `main`. A changed `NEXT_PUBLIC_` value needs a new Vercel build. Roll back with the previous deploy in each dashboard. Migrations are not rolled back.

### Checks after a deployment

| Check                       | Expected                                               |
| --------------------------- | ------------------------------------------------------ |
| `GET <api>/health/live`     | `{"status":"ok"}`                                      |
| `GET <api>/health/ready`    | `"database":"up"`                                      |
| `GET <api>/health/indexer`  | `"state":"synced"` after the backfill                  |
| Web dashboard               | Pool values load, no CORS error in the browser console |
| Restart the Render service  | The indexer continues from its checkpoint              |
| 121 API reads in one minute | 429 for that client only, not for a second network     |

If a second network also gets 429, `TRUST_PROXY_HOPS` is too low for the proxy chain. Raise it by one.

### Indexer startup and recovery

It checks the chain ID, then continues from the checkpoint in PostgreSQL, or from the deployment block on an empty database. Writes are idempotent. RPC failures are retried with a backoff of at most 60 seconds, fewer parallel queries and a smaller block range. A changed finalized block halts it and `/health/indexer` answers 503, see `apps/api/src/modules/indexer/README.md`.

### Free plan limits

Checked 2026-12-12 from provider pages and third-party summaries. Confirm on the pricing pages.

- **Render:** the service sleeps after 15 minutes without requests, and the next one waits about a minute. 750 instance hours per month, no persistent disk, limited bandwidth.
- **Sleep stops background work:** the indexer and history pause, then the indexer catches up. History has gaps. Pending quotes are lost on restart.
- **Neon:** 100 compute hours per month, scale to zero after 5 minutes. The running indexer keeps the database awake, so **do not add a keep-alive ping**: an always-on API would use about 180 hours and suspend the database.
- **Vercel Hobby:** non-commercial use only.
- **RPC:** the Alchemy free plan limits `eth_getLogs` to 10 blocks and the compute units per second, shared by every user of one key. Public RPCs rate limit and have no uptime guarantee.
- **CoinGecko and Uniswap:** rate limited. A missing price or route is shown as unavailable.
- **Database access:** Neon has a public endpoint, protected by password and TLS only.

### Rotating credentials

Create the new value, save it in the Render dashboard (the service redeploys), check the health endpoints, then delete the old one. Database: reset the role password in Neon. RPC, Uniswap, CoinGecko: create a new key in the provider dashboard. Change a key at once if it appears in a log, a commit or a chat.

### Troubleshooting

| Symptom                                     | Cause and fix                                                         |
| ------------------------------------------- | --------------------------------------------------------------------- |
| API exits with `Invalid environment ...`    | The named variable is missing or malformed                            |
| Web shows "API cannot be reached"           | API asleep (wait a minute), or `CORS_ORIGIN` differs from the web URL |
| `/health/ready` returns 503                 | Wrong `DATABASE_URL`, or the Neon compute quota is used up            |
| Indexer stays in `error`                    | See `lastError.kind`. Range limit: set `INDEXER_BLOCK_RANGE` to 10    |
| Swaps "not set up on the server"            | `UNISWAP_API_KEY` is missing or rejected                              |
| Vercel build stops on `NEXT_PUBLIC_API_URL` | Set it in the Vercel project, then redeploy                           |

### Health endpoints

| Endpoint              | Meaning                    | Response                                                                          |
| --------------------- | -------------------------- | --------------------------------------------------------------------------------- |
| `GET /health/live`    | The API process is running | 200 `{"status":"ok"}`                                                             |
| `GET /health/ready`   | The API reaches PostgreSQL | 200 `{"status":"ok","database":"up"}`, or 503 with `code: "DATABASE_UNAVAILABLE"` |
| `GET /health/indexer` | Indexer progress           | 200 with state and block numbers, or 503 when halted                              |

Readiness checks the connection only, not that migrations are applied.

</details>

## Project structure

| Path                 | Package                | Owns                               | May import        |
| -------------------- | ---------------------- | ---------------------------------- | ----------------- |
| `apps/web`           | `@stakeflow/web`       | Next.js UI                         | `packages/*`      |
| `apps/api`           | `@stakeflow/api`       | NestJS API and indexer module      | `packages/*`      |
| `packages/shared`    | `@stakeflow/shared`    | API request and response schemas   | `packages/config` |
| `packages/config`    | `@stakeflow/config`    | TypeScript and ESLint presets      | No app            |
| `packages/contracts` | `@stakeflow/contracts` | Solidity, deployment, ABIs         | `packages/config` |
| `docs`               | -                      | Product and architecture documents | -                 |

Apps never import each other. `packages/shared` holds the API schemas. See `docs/architecture/repository-structure.md`.

Pinned versions and their reasons: `docs/architecture/technology-stack.md`.

<details>
<summary>API modules and web app layout</summary>

### API layout

| Module in `apps/api/src/modules` | Content                                    |
| -------------------------------- | ------------------------------------------ |
| `config/`                        | Environment validation                     |
| `database/`                      | Prisma service                             |
| `health/`                        | Liveness, readiness and indexer status     |
| `chain/`                         | The only RPC client (Viem)                 |
| `indexer/`                       | Sepolia event indexer. See its `README.md` |
| `transactions/`                  | History API. See its `README.md`           |
| `market/`                        | Price API. See its `README.md`             |
| `portfolio/`                     | History snapshots. See its `README.md`     |
| `swap/`                          | Swap quotes. See its `README.md`           |

### Web app layout

| Path in `apps/web/src`                     | Content                                                                                          |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `app/`                                     | Routes: `/trade`, `/dashboard`, `/portfolio`, `/staking`, `/transactions`, `/admin`, `/settings` |
| `components/ui/`                           | shadcn/ui components                                                                             |
| `components/layout/`, `components/states/` | App shell and shared states                                                                      |
| `features/`                                | wallet, pool, position, staking, portfolio, swap, history, admin                                 |
| `lib/`                                     | Constants and utilities                                                                          |

Design tokens are in `app/globals.css`. The theme is dark only. The first build downloads the Inter font from Google Fonts.

</details>

## License

No license file has been added to this repository yet, so no permission to reuse, modify or redistribute the code is granted for the project as a whole. The Solidity sources carry their own `SPDX-License-Identifier: MIT` headers.
