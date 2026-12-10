# StakeFlow - Repository Structure

> M3.1 - Version 1.0 - Status: Approved 2026-12-10. Only `docs/` exists today.

```text
stakeflow/
  apps/
    web/                     Next.js App Router
      src/
        app/                 routes: dashboard, staking, transactions, admin, settings
        components/ui/       shadcn/ui components
        features/            wallet, pool, position, staking, history, admin
        lib/                 wagmi config, API client, env validation
    api/                     NestJS
      src/
        modules/             config, database, chain, indexer, transactions, health
      prisma/                schema and migrations (later milestone)
      prisma.config.ts
  packages/
    contracts/               Hardhat project
      contracts/             Solidity sources
      test/
      ignition/modules/      deployment modules
      deployments/           public addresses and deployment block per chain
      src/                   exported ABIs and addresses for consumers
    shared/                  API request/response schemas and shared types
    config/                  tsconfig and ESLint presets
  docs/
    architecture/
    adr/
    roadmap/
  .env.example               one per app is also allowed
  .gitignore
  pnpm-workspace.yaml
  turbo.json
  package.json
```

## Dependency rules

| From | May import | Must not import |
|---|---|---|
| `apps/web` | `packages/contracts` (ABI, addresses), `packages/shared`, `packages/config` | `apps/api`, Prisma |
| `apps/api` | `packages/contracts` (ABI, addresses), `packages/shared`, `packages/config` | `apps/web` |
| `packages/contracts` | `packages/config` | Any app, `packages/shared` |
| `packages/shared` | `packages/config` | Any app, React, NestJS, Prisma |

## Conventions

- Package scope: `@stakeflow/*`.
- ABIs are generated from compiled artifacts and exported `as const` for Viem type inference. Do not hand-copy ABIs.
- Turborepo task order: contracts build before web and API build.
- Do not add a UI package. Only one app renders UI.

## Existing documents

Keep the numbered documents in `docs/`. New architecture documents go to `docs/architecture/` and `docs/adr/`.
