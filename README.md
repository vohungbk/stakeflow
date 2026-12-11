# StakeFlow

Non-custodial ERC-20 staking dApp for the Ethereum Sepolia testnet. Portfolio project: test tokens only, no real funds, no audit.

Current state: M3 technical foundation, in review. The web app, API and contracts build together but are not integrated yet. Implemented and deferred work: [M3 completion summary](docs/roadmap/M3-technical-foundation.md#6-m3-completion-summary).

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

Local development needs only a PostgreSQL connection string for the API. No RPC URL, wallet key or API key is needed. Those are for Sepolia only, see [packages/contracts/README.md](packages/contracts/README.md#environment-variables).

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

| App | URL                   | What it does now                                                      |
| --- | --------------------- | --------------------------------------------------------------------- |
| web | http://localhost:3000 | Five pages with placeholder content. No wallet, contract or API calls |
| api | http://localhost:3001 | Health endpoints only                                                 |

If port 3000 is busy, Next.js picks another port and prints it. The API does not: set `PORT` in `apps/api/.env`, and set `CORS_ORIGIN` to the web URL.

## Environment

The API reads `apps/api/.env`.

| Variable       | App | Default                 | Secret |
| -------------- | --- | ----------------------- | ------ |
| `DATABASE_URL` | api | None. The API needs it  | Yes    |
| `PORT`         | api | `3001`                  | No     |
| `CORS_ORIGIN`  | api | `http://localhost:3000` | No     |

## Health endpoints

| Endpoint            | Meaning                    | Response                                                                          |
| ------------------- | -------------------------- | --------------------------------------------------------------------------------- |
| `GET /health/live`  | The API process is running | 200 `{"status":"ok"}`                                                             |
| `GET /health/ready` | The API reaches PostgreSQL | 200 `{"status":"ok","database":"up"}`, or 503 with `code: "DATABASE_UNAVAILABLE"` |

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
| `packages/config`    | `@stakeflow/config`    | TypeScript and ESLint presets      | No app            |
| `packages/contracts` | `@stakeflow/contracts` | Solidity, deployment, ABIs         | `packages/config` |
| `docs`               | -                      | Product and architecture documents | -                 |

Apps never import each other. `packages/shared` is added when it has content. See `docs/architecture/repository-structure.md`.

Pinned versions and their reasons: `docs/architecture/technology-stack.md`.

## API layout

| Module in `apps/api/src/modules` | Content                                  |
| -------------------------------- | ---------------------------------------- |
| `config/`                        | Environment validation                   |
| `database/`                      | Prisma service                           |
| `health/`                        | Liveness and readiness                   |
| `chain/`                         | Boundary only. Later the RPC client      |
| `indexer/`                       | Boundary only. See its `README.md`       |
| `transactions/`                  | Boundary only. Later the history queries |

## Web app layout

| Path in `apps/web/src`                     | Content                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------ |
| `app/`                                     | Routes: `/dashboard`, `/staking`, `/transactions`, `/admin`, `/settings` |
| `components/ui/`                           | shadcn/ui components                                                     |
| `components/layout/`, `components/states/` | App shell and shared states                                              |
| `features/`                                | wallet, pool, position, staking, history, admin                          |
| `lib/`                                     | Constants and utilities                                                  |

Design tokens are in `app/globals.css`. The theme is dark only. The first build downloads the Inter font from Google Fonts.
