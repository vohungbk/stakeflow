# StakeFlow - Technology Stack

> M3.1 - Version 1.1 - Status: Approved 2026-12-10
> Package ranges were read from the npm registry on 2026-12-10. Support policies were read from official documentation. Nothing is installed yet.

## 1. Pinned versions

| Area | Package | Pin |
|---|---|---|
| Runtime | Node.js LTS | 24.24.0 (`engines`: `>=24.15 <25`) |
| Package manager | pnpm | 11.29.0 |
| Task runner | turbo | 2.11.14 |
| Language | typescript | 6.0.3 |
| Web | next | 16.5.1 |
| UI runtime | react, react-dom | 19.3.1 |
| Styling | tailwindcss, shadcn CLI | 4.3.5, 4.24.1 |
| Wallet | wagmi, viem | 3.7.12, 2.58.10 |
| Async state | @tanstack/react-query | 5.108.7 |
| API | @nestjs/core, @nestjs/common | 12.6.3 |
| API tooling | @nestjs/cli, @nestjs/schematics | 12.0.15, 12.0.17 |
| ORM | prisma, @prisma/client, @prisma/adapter-pg | 7.10.1 |
| Database | PostgreSQL | 18 |
| Contracts | Solidity | 0.8.x, exact version set in M4 |
| Contract libraries | @openzeppelin/contracts | 5.6.1 |
| Contract tooling | hardhat, @nomicfoundation/hardhat-toolbox-viem | 3.25.0, 5.0.7 |
| Lint | eslint, @eslint/js | 10.16.0, 10.0.1 |
| Lint plugins | typescript-eslint, @next/eslint-plugin-next, eslint-plugin-react-hooks | 8.75.0, 16.5.1, 7.1.1 |
| Tests (web, API) | vitest | 5.1.2 |
| Validation | zod | 4.6.7 |

Packages that are not listed (for example Hardhat toolbox peers) are pinned by the lockfile when installed.

## 2. Declared requirements

| Package | Node.js | TypeScript | Other |
|---|---|---|---|
| next 16.5.1 | >=20.9 | - | React ^18.2 or ^19 |
| @nestjs/core 12.6.3 | >=20 | - | ESM packages |
| @nestjs/cli 12.0.15 | >=20.11 | depends on ~6.0.2 | - |
| @nestjs/schematics 12.0.17 | ^22.22.3, ^24.15 or >=26 | ^6.0.0 | - |
| typescript-eslint 8.75.0 | ^18.18, ^20.9 or >=21.1 | >=4.8.4 <6.1.0 | ESLint 8, 9 or 10 |
| eslint 10.16.0 | ^20.19, ^22.13 or >=24 | - | - |
| eslint-config-next 16.5.1 | - | >=4.8.4 <6.1.0 | ESLint >=9 |
| prisma, @prisma/client 7.10.1 | ^20.19, ^22.12 or >=24 | >=5.4.0 | PostgreSQL 9.6 to 18 |
| hardhat 3.25.0 | >=22.13 (documentation) | no declared range | - |
| wagmi 3.7.12 | - | >=5.9.3 | Viem 2, TanStack Query 5 |
| vitest 5.1.2 | ^22.12, ^24 or >=26 | - | Vite 6, 7 or 8 |
| pnpm 11.29.0 | >=22.13 | - | - |

## 3. Compatibility decisions

| Decision | Reason |
|---|---|
| Node 24, not 26 | Both are LTS. Every range above includes 24.15 or later, and 24 is the older, longer-used line. The local machine has 24.22.1 |
| TypeScript 6.0.3 | It satisfies every declared range above |
| Not TypeScript 7.0 | 7.0.2 is outside the ranges of `typescript-eslint`, `eslint-config-next`, `@nestjs/cli` and `@nestjs/schematics` |
| Prisma 7.10.1 | Latest stable Prisma 7. The `latest` tag of the `prisma` CLI points to `8.0.0-rc.42`, a prerelease. Never install it with `@latest` |
| ESLint 10, not 9 | ESLint 9 reached end of life on 2026-08-06 |
| No `eslint-config-next` | Its bundled `react`, `jsx-a11y` and `import` plugins do not declare ESLint 10 support. Compose a flat config from the plugins in section 1 instead |
| Solidity 0.8.x | OpenZeppelin Contracts 5.x targets `^0.8` |
| pnpm 11 | Conservative choice over major 12. The local machine has 10.2.0, so use Corepack and `packageManager` |

Trade-off of the lint decision: React, accessibility and import rules from `eslint-config-next` are not available. Review when those plugins support ESLint 10.

## 4. Consequences of the chosen versions

- NestJS 12 and Prisma 7 ship as ESM. Build `apps/api` as ESM.
- Prisma 7 needs a driver adapter, `prisma.config.ts`, the `prisma-client` generator and an explicit output path.
- Next.js 16 uses Turbopack by default. `middleware` is renamed to `proxy`. The MVP needs neither custom webpack nor middleware.
- Hardhat 3 configuration and plugins differ from Hardhat 2. See ADR 0003.

## 5. Version policy

- Pin Node with `.nvmrc` and `engines`. Pin pnpm with `packageManager`.
- Use exact versions and commit `pnpm-lock.yaml`.
- Pin the Solidity compiler to an exact version.
- Upgrade major versions in a dedicated change.
- Declared ranges are not a proof of compatibility. M3.2 and M3.3 must pass install, type check, lint and build.

## 6. Not included

RainbowKit or other wallet kits, WalletConnect, Redux, Redis, message queues, The Graph, hosted indexers, Kubernetes. None is required by M1.

## 7. Testing tools

Vitest for web and API. Hardhat test runner for contracts (Solidity tests and TypeScript tests with Viem). An end-to-end browser tool is deferred until the UI exists.
