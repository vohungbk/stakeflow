# StakeFlow

Non-custodial ERC-20 staking dApp for the Ethereum Sepolia testnet. Portfolio project: test tokens only, no real funds, no audit.

Current state: M3 technical foundation is complete. In M4, contract tests (M4.2) and wallet connection (M4.4) are implemented, and the contracts are deployed on Sepolia (M4.3). The web app does not read or write contracts yet. Plan and status: [M4 roadmap](docs/roadmap/M4-integration-product-implementation.md).

## Requirements

- Node.js 24.15 or later in the 24.x line (`.nvmrc` has 24.24.0)
- pnpm 11.29.0, provided by Corepack
- PostgreSQL 18, running locally

## Setup

```bash
corepack enable pnpm
```

```bash
pnpm install
```

`pnpm -v` must print `11.29.0` inside the repository. If it prints another version, a global pnpm comes first in your `PATH`. Use `corepack pnpm` instead, or remove the global one.

Local development needs only a PostgreSQL connection string for the API. No RPC URL, wallet key or API key is needed. An RPC URL for the web app is optional. Those are for Sepolia only, see [packages/contracts/README.md](packages/contracts/README.md#environment-variables).

## Database

1. Start PostgreSQL and create a database:

```bash
createdb stakeflow
```

2. Copy the environment file and set `DATABASE_URL`, with your user and password if the server needs them:

```bash
cp apps/api/.env.example apps/api/.env
```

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

## Commands

Run from the repository root.

| Command             | Action                          |
| ------------------- | ------------------------------- |
| `pnpm dev`          | Start web and API in watch mode |
| `pnpm build`        | Compile contracts, build apps   |
| `pnpm lint`         | Lint all packages               |
| `pnpm typecheck`    | Type check apps and contracts   |
| `pnpm format`       | Format files with Prettier      |
| `pnpm format:check` | Check formatting                |

Contract commands, ABI export, local deployment and Sepolia deployment: [packages/contracts/README.md](packages/contracts/README.md). The first compile downloads the Solidity compiler.

To run one app: `pnpm --filter @stakeflow/web dev` or `pnpm --filter @stakeflow/api dev`. To build one package, replace `dev` with `build`. The contracts package name is `@stakeflow/contracts`.

| App | URL                   | What it does now                                                     |
| --- | --------------------- | -------------------------------------------------------------------- |
| web | http://localhost:3000 | Wallet connection. Pages show placeholders. No contract or API calls |
| api | http://localhost:3001 | Health endpoints and the event indexer (off by default)              |

If port 3000 is busy, Next.js picks another port and prints it. The API does not: set `PORT` in `apps/api/.env`, and set `CORS_ORIGIN` to the web URL.

## Environment

The API reads `apps/api/.env`. The web app reads `apps/web/.env.local`, which is optional (copy `apps/web/.env.example`).

| Variable                      | App | Default                              | Secret |
| ----------------------------- | --- | ------------------------------------ | ------ |
| `DATABASE_URL`                | api | None. The API needs it               | Yes    |
| `PORT`                        | api | `3001`                               | No     |
| `CORS_ORIGIN`                 | api | `http://localhost:3000`              | No     |
| `INDEXER_ENABLED`             | api | `false`                              | No     |
| `SEPOLIA_RPC_URL`             | api | None. Needed when the indexer is on  | Yes    |
| `INDEXER_*` (other)           | api | See `apps/api/.env.example`          | No     |
| `NEXT_PUBLIC_API_URL`         | web | `http://localhost:3001`              | No     |
| `NEXT_PUBLIC_SEPOLIA_RPC_URL` | web | Public RPC of Viem's `sepolia` chain | No     |

`NEXT_PUBLIC_SEPOLIA_RPC_URL` is visible in the browser and fixed at build time. Security risk: a key inside this URL can be copied. Use a separate key, restricted by origin, and never a server key. The public RPC is for development only.

## Wallet

Configuration is in `apps/web/src/lib/wagmi.ts`: Wagmi with Viem, Ethereum Sepolia only, injected wallets only. WalletConnect and RainbowKit are not included.

- Wallets that announce themselves through EIP-6963 are listed by name. A wallet that only sets `window.ethereum` is listed as "Browser wallet".
- On a phone, open the app in the browser of a wallet app.
- On another network the app shows "Wrong network" and a switch action. It never switches without a click. If a wallet cannot switch, select Sepolia inside the wallet.
- Disconnect ends the session in the app. Some wallets still list the site as connected until you remove it in the wallet.
- A connected wallet is not treated as an admin. Admin access stays unavailable until the contract owner is read on chain.

Manual check, with a browser wallet such as MetaMask:

1. Run `pnpm --filter @stakeflow/web dev` and open http://localhost:3000. The header shows "Connect wallet".
2. Reject the connection request, then connect. The header shows the shortened address.
3. Change the account in the wallet. The address updates without a reload.
4. Select another network. Reject the switch, then accept it.
5. Reload the page. The session returns. Disconnect and reload. The wallet stays disconnected.
6. Repeat the connection at mobile width, and in a browser with no wallet.

## Health endpoints

| Endpoint              | Meaning                    | Response                                                                          |
| --------------------- | -------------------------- | --------------------------------------------------------------------------------- |
| `GET /health/live`    | The API process is running | 200 `{"status":"ok"}`                                                             |
| `GET /health/ready`   | The API reaches PostgreSQL | 200 `{"status":"ok","database":"up"}`, or 503 with `code: "DATABASE_UNAVAILABLE"` |
| `GET /health/indexer` | Indexer progress           | 200 with state and block numbers, or 503 when halted                              |

Readiness checks the connection only, not that migrations are applied.

Rules:

- Names are `UPPER_SNAKE_CASE`. Only values that are safe to publish use the `NEXT_PUBLIC_` prefix.
- Each app owns its own `.env` file. Add a variable to `.env.example` and to the validation schema (`apps/api/src/modules/config/env.ts`) in the same change.
- Invalid values stop the API at startup.
- Never commit `.env` files, private keys or real credentials.
- Planned variables for later milestones are listed in `docs/architecture/security-architecture.md`.

## Structure and ownership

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

## API layout

| Module in `apps/api/src/modules` | Content                                    |
| -------------------------------- | ------------------------------------------ |
| `config/`                        | Environment validation                     |
| `database/`                      | Prisma service                             |
| `health/`                        | Liveness, readiness and indexer status     |
| `chain/`                         | The only RPC client (Viem)                 |
| `indexer/`                       | Sepolia event indexer. See its `README.md` |
| `transactions/`                  | History API. See its `README.md`           |

## Web app layout

| Path in `apps/web/src`                     | Content                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------ |
| `app/`                                     | Routes: `/dashboard`, `/staking`, `/transactions`, `/admin`, `/settings` |
| `components/ui/`                           | shadcn/ui components                                                     |
| `components/layout/`, `components/states/` | App shell and shared states                                              |
| `features/`                                | wallet, pool, position, staking, history, admin                          |
| `lib/`                                     | Constants and utilities                                                  |

Design tokens are in `app/globals.css`. The theme is dark only. The first build downloads the Inter font from Google Fonts.
