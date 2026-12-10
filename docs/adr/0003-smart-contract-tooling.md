# ADR 0003 - Smart contract tooling

- Status: Accepted (approved 2026-12-10)
- Date: 2026-12-10

## Context

M1 requires Solidity contracts on Sepolia, OpenZeppelin primitives and reviewable reward logic.

## Decision

- Hardhat 3 in `packages/contracts`, ESM, TypeScript.
- Viem toolbox, so tests and apps use the same library.
- Solidity tests for unit, fuzz and invariant checks. TypeScript tests for integration flows.
- Hardhat Ignition for deployment. Record address and deployment block.
- Hardhat keystore for the deployer key.
- Source verification on Etherscan.
- OpenZeppelin Contracts 5.x. Compiler pinned to one exact 0.8.x version.
- ABIs exported to consumers by a build step.

## Alternatives

| Option | Why not |
|---|---|
| Foundry | Strong testing, but adds a second toolchain outside pnpm. The brief proposes Hardhat |
| Hardhat 2 | Older line. New project should start on 3 |

## Consequences

- Many online examples target Hardhat 2 and do not apply.
- This ADR sets tooling only. Contract design and economics belong to M4.
