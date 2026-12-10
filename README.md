# StakeFlow

Non-custodial ERC-20 staking dApp for the Ethereum Sepolia testnet. Portfolio project: test tokens only, no real funds, no audit.

Current state: M3.3 frontend foundation. No product feature is implemented.

## Requirements

- Node.js 24.15 or later in the 24.x line (`.nvmrc` has 24.24.0)
- pnpm 11.29.0, provided by Corepack

## Setup

```bash
corepack enable pnpm
```

```bash
pnpm install
```

`pnpm -v` must print `11.29.0` inside the repository. If it prints another version, a global pnpm comes first in your `PATH`. Use `corepack pnpm` instead, or remove the global one.

No RPC key, database or other credential is needed at this stage.

## Commands

Run from the repository root.

| Command             | Action                          |
| ------------------- | ------------------------------- |
| `pnpm dev`          | Start web and API in watch mode |
| `pnpm build`        | Build both apps                 |
| `pnpm lint`         | Lint all packages               |
| `pnpm typecheck`    | Type check both apps            |
| `pnpm format`       | Format files with Prettier      |
| `pnpm format:check` | Check formatting                |

To run one app: `pnpm --filter @stakeflow/web dev` or `pnpm --filter @stakeflow/api dev`.

| App | URL                   | What it does now                                                      |
| --- | --------------------- | --------------------------------------------------------------------- |
| web | http://localhost:3000 | Five pages with placeholder content. No wallet, contract or API calls |
| api | http://localhost:3001 | Starts with no endpoints. Every path returns 404                      |

If port 3000 is busy, Next.js picks another port and prints it. The API does not: set `PORT` in `apps/api/.env`, and set `CORS_ORIGIN` to the web URL.

## Environment

The API works without a `.env` file. To change a default:

```bash
cp apps/api/.env.example apps/api/.env
```

| Variable      | App | Default                 |
| ------------- | --- | ----------------------- |
| `PORT`        | api | `3001`                  |
| `CORS_ORIGIN` | api | `http://localhost:3000` |

Rules:

- Names are `UPPER_SNAKE_CASE`. Only values that are safe to publish use the `NEXT_PUBLIC_` prefix.
- Each app owns its own `.env` file. Add a variable to `.env.example` and to the validation schema (`apps/api/src/config/env.ts`) in the same change.
- Invalid values stop the API at startup.
- Never commit `.env` files, private keys or real credentials.
- Planned variables for later milestones are listed in `docs/architecture/security-architecture.md`.

## Structure and ownership

| Path              | Package             | Owns                               | May import   |
| ----------------- | ------------------- | ---------------------------------- | ------------ |
| `apps/web`        | `@stakeflow/web`    | Next.js UI                         | `packages/*` |
| `apps/api`        | `@stakeflow/api`    | NestJS API, later the indexer      | `packages/*` |
| `packages/config` | `@stakeflow/config` | TypeScript and ESLint presets      | No app       |
| `docs`            | -                   | Product and architecture documents | -            |

Apps never import each other. `packages/contracts` and `packages/shared` are added when they have content. See `docs/architecture/repository-structure.md`.

Pinned versions and their reasons: `docs/architecture/technology-stack.md`.

## Web app layout

| Path in `apps/web/src`                     | Content                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------ |
| `app/`                                     | Routes: `/dashboard`, `/staking`, `/transactions`, `/admin`, `/settings` |
| `components/ui/`                           | shadcn/ui components                                                     |
| `components/layout/`, `components/states/` | App shell and shared states                                              |
| `features/`                                | wallet, pool, position, staking, history, admin                          |
| `lib/`                                     | Constants and utilities                                                  |

Design tokens are in `app/globals.css`. The theme is dark only. The first build downloads the Inter font from Google Fonts.
