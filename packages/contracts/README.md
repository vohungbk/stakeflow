# @stakeflow/contracts

Solidity contracts for StakeFlow. Local Hardhat network and Ethereum Sepolia only. Test tokens only, no real funds, no mainnet. Not audited.

Specification: [smart-contract-spec.md](../../docs/architecture/smart-contract-spec.md).

## Layout

| Path                   | Content                                          |
| ---------------------- | ------------------------------------------------ |
| `contracts/`           | `StakeFlowStaking`, `mocks/MockERC20`            |
| `test/`                | Solidity tests. `test/helpers/` is shared code   |
| `ignition/modules/`    | Deployment module                                |
| `scripts/`             | ABI export, deployment record                    |
| `deployments/`         | Public addresses and deployment blocks per chain |
| `src/`                 | Package entry point. `src/generated/` is built   |
| `artifacts/`, `cache/` | Hardhat output, not committed                    |

## Commands

Prefix each with `pnpm --filter @stakeflow/contracts`.

| Command             | Action                                   |
| ------------------- | ---------------------------------------- |
| `compile`           | Compile. ABIs are in `artifacts/`        |
| `build`             | Compile, export ABIs, build `dist/`      |
| `typecheck`, `lint` | Checks. Run `build` before `typecheck`   |
| `clean:build`       | Remove artifacts, cache and build output |
| `node:local`        | Start a local chain on `127.0.0.1:8545`  |
| `deploy:local`      | Deploy to the running local chain        |
| `deploy:sepolia`    | Deploy to Sepolia                        |
| `verify:sepolia`    | Verify the source on Etherscan           |

The first compile downloads the Solidity compiler.

## Tests

Tests are Solidity tests on the Hardhat 3 runner. They use `forge-std` (pinned tag), and need no second toolchain. Prefix each command with `pnpm --filter @stakeflow/contracts`, or run everything from the root with `pnpm test`.

| Command          | Runs                                    |
| ---------------- | --------------------------------------- |
| `test`           | The complete suite                      |
| `test:unit`      | Behavior of the staking and mock token  |
| `test:revert`    | Reverts, reentrancy and boundary values |
| `test:fuzz`      | Fuzz tests, 1,000 runs each             |
| `test:invariant` | Invariants, 256 runs of 100 calls each  |

The seed is fixed in `hardhat.config.ts`, so a run is repeatable.

Properties covered:

- Principal: the contract holds exactly `totalStaked`, and a user can take back only their own deposit.
- Rewards: claimed, pending and unreleased rewards never exceed the funding, or the rate multiplied by the staked time. Nothing accrues after the budget is used.
- Accounting: `totalStaked` equals the sum of positions, and every user can leave and claim at any point.

Known precision limit: if the released amount times `1e18` is below `totalStaked`, that amount is lost as dust. It needs a very low reward rate.

## ABI export

`build` compiles, writes `src/generated/abis.ts` and builds `dist/`. There is no manual step. The generated files are not committed.

The package exports `stakeFlowStakingAbi` and `mockErc20Abi`, and the files in `deployments/` as `@stakeflow/contracts/deployments/<chainId>.json`.

No app depends on this package yet. To use it, add `"@stakeflow/contracts": "workspace:*"` to the app's `dependencies` and run `pnpm install`. Turborepo then builds the contracts before the app. Run the app through the root commands, for example `pnpm build --filter=@stakeflow/web`.

## Local deployment

In one terminal:

```bash
pnpm --filter @stakeflow/contracts node:local
```

In a second terminal:

```bash
pnpm --filter @stakeflow/contracts deploy:local
```

This deploys two mock tokens and the staking contract, owned by the first local account, and writes `deployments/31337.json`. Each run starts a fresh local deployment record. Both local files are ignored by git.

The pool starts with no reward budget. As owner: `mint` reward tokens, `approve` the staking contract, then call `fundRewards`.

## Sepolia deployment

Not performed yet.

Needed:

- A Sepolia RPC URL from any provider. The project has not chosen one.
- A new wallet used only for testnet, with Sepolia ETH for gas.
- An Etherscan API key for verification.
- An approved reward rate. It cannot change later.

1. Store the secrets in the encrypted Hardhat keystore:

```bash
pnpm --filter @stakeflow/contracts exec hardhat keystore set SEPOLIA_RPC_URL
```

```bash
pnpm --filter @stakeflow/contracts exec hardhat keystore set SEPOLIA_DEPLOYER_PRIVATE_KEY
```

```bash
pnpm --filter @stakeflow/contracts exec hardhat keystore set ETHERSCAN_API_KEY
```

2. Deploy and verify:

```bash
pnpm --filter @stakeflow/contracts deploy:sepolia
```

```bash
pnpm --filter @stakeflow/contracts verify:sepolia
```

3. Commit `deployments/11155111.json` and `ignition/deployments/chain-11155111/`.

Ignition resumes an existing Sepolia deployment. A second run does not create new contracts.

### Other reward rate or owner

Create a parameters file, for example `ignition/parameters.json`:

```json
{ "StakeFlowModule": { "rewardRate": "10000000000000000n", "owner": "0x..." } }
```

`rewardRate` is in wei of the reward token per second. Then run:

```bash
pnpm --filter @stakeflow/contracts exec hardhat ignition deploy ignition/modules/StakeFlow.ts --network sepolia --parameters ignition/parameters.json
```

```bash
pnpm --filter @stakeflow/contracts exec hardhat run scripts/record-deployment.ts --network sepolia
```

## Environment variables

| Name                           | Needed for         | Secret |
| ------------------------------ | ------------------ | ------ |
| `SEPOLIA_RPC_URL`              | Sepolia commands   | Yes    |
| `SEPOLIA_DEPLOYER_PRIVATE_KEY` | Sepolia deployment | Yes    |
| `ETHERSCAN_API_KEY`            | `verify:sepolia`   | Yes    |

Hardhat reads an environment variable first, then the keystore. It does not load `.env` files. Local commands need none of these.
