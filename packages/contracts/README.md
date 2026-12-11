# @stakeflow/contracts

Solidity contracts for StakeFlow. Local Hardhat network and Ethereum Sepolia only. Test tokens only, no real funds, no mainnet. Not audited.

Specification: [smart-contract-spec.md](../../docs/architecture/smart-contract-spec.md).

## Layout

| Path                   | Content                                          |
| ---------------------- | ------------------------------------------------ |
| `contracts/`           | `StakeFlowStaking`, `mocks/MockERC20`            |
| `test/`                | Solidity tests. `test/helpers/` is shared code   |
| `ignition/modules/`    | Deployment module                                |
| `scripts/`             | ABI export, record, preflight, funding           |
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
| `preflight:local`   | Read-only checks on the local chain      |
| `fund:local`        | Fund local rewards. Dry run by default   |
| `preflight:sepolia` | Read-only checks on Sepolia              |
| `deploy:sepolia`    | Preflight, then deploy. Needs approval   |
| `verify:sepolia`    | Verify the source on Etherscan           |
| `fund:sepolia`      | Fund Sepolia rewards. Dry run by default |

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

This deploys two mock tokens and the staking contract, owned by the first local account, with the demo reward rate from `ignition/parameters/local.json` (0.01 token per second). It writes `deployments/31337.json`. Each run starts a fresh local deployment record. Both local record files are ignored by git.

The pool starts with no reward budget. To rehearse the Sepolia steps on the local chain:

```bash
pnpm --filter @stakeflow/contracts preflight:local
```

```bash
CONFIRM_FUNDING=31337 pnpm --filter @stakeflow/contracts fund:local
```

## Sepolia deployment

Deployed, verified on Etherscan and funded. Record: `deployments/11155111.json`.

| Contract              | Address                                                                                                                              | Block    |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| Staking token `sfSTK` | [`0x35e130D85A3db791924D901c9bD2da2255dAaa36`](https://sepolia.etherscan.io/address/0x35e130D85A3db791924D901c9bD2da2255dAaa36#code) | 12315085 |
| Reward token `sfRWD`  | [`0xD6b7E8A7DE0D57CA578DAb5183f3D0bb29d2aE4A`](https://sepolia.etherscan.io/address/0xD6b7E8A7DE0D57CA578DAb5183f3D0bb29d2aE4A#code) | 12315085 |
| `StakeFlowStaking`    | [`0xc6174B93E97819333Ec37d71Cb767aEb0Fa21489`](https://sepolia.etherscan.io/address/0xc6174B93E97819333Ec37d71Cb767aEb0Fa21489#code) | 12315090 |

- Owner and deployer: `0x3C36726D0106927FBC07dAeA25e699158b29de36`.
- Reward rate: 0.001 `sfRWD` per second.
- Initial funding: 3,000 `sfRWD`, [`fundRewards` transaction](https://sepolia.etherscan.io/tx/0x391a83100a4dc341d4d660eea9f43a0767fbccf32a7db56c499c32552714366f).

The steps below describe how it was done and how to repeat it.

**Approval gate:** every step that sends a transaction needs explicit approval from the project owner, each time. Available credentials are not an approval.

| Step      | Sends transactions       | Approval |
| --------- | ------------------------ | -------- |
| Configure | No                       | D1 to D5 |
| Preflight | No                       | No       |
| Deploy    | Yes, 3 contracts         | Required |
| Verify    | No, publishes the source | Required |
| Fund      | Yes, mint, approve, fund | Required |

### Decisions

| ID  | Decision        | Where it goes                                  |
| --- | --------------- | ---------------------------------------------- |
| D1  | Reward rate     | `StakeFlowModule.rewardRate` in `sepolia.json` |
| D2  | Deployer, owner | Keystore key, `StakeFlowModule.owner`          |
| D3  | Etherscan key   | `ETHERSCAN_API_KEY`                            |
| D4  | RPC provider    | `SEPOLIA_RPC_URL`                              |
| D5  | Reward budget   | `StakeFlowFunding.rewardBudget`                |

Units: both tokens have 18 decimals, and amounts in the parameters file are wei with an `n` suffix.

- `rewardRate` is the constructor argument `rewardRate_`: reward wei per second for the whole pool, from 1 to `type(uint128).max`. It cannot change after deployment.
- `rewardBudget` is the argument of `fundRewards`. It lasts `rewardBudget / rewardRate` seconds of staked time. Nothing is released while nobody stakes.
- `mint` creates at most 1,000 tokens per call, so the funding script sends one `mint` transaction per 1,000 tokens.

### 1. Configure

Use a new wallet for testnet only. The owner must be the deployer, because the funding script signs with the deployer key.

Store the secrets in the encrypted Hardhat keystore. An exported environment variable overrides the keystore.

```bash
pnpm --filter @stakeflow/contracts exec hardhat keystore set SEPOLIA_RPC_URL
```

```bash
pnpm --filter @stakeflow/contracts exec hardhat keystore set SEPOLIA_DEPLOYER_PRIVATE_KEY
```

```bash
pnpm --filter @stakeflow/contracts exec hardhat keystore set ETHERSCAN_API_KEY
```

Copy `ignition/parameters/sepolia.example.json` to `ignition/parameters/sepolia.json` and fill in the approved values. The file holds public values only.

### 2. Preflight

```bash
pnpm --filter @stakeflow/contracts preflight:sepolia
```

It compiles, then stops on: a missing or malformed secret, a chain ID other than 11155111, invalid parameters, an owner other than the deployer, a low balance, or `HARDHAT_IGNITION_CONFIRM_DEPLOYMENT` being set. It prints the deployer address, never a secret. The ETH estimate covers deployment and funding, with a factor of 2.

It does not check that D1 to D5 are approved, or that the wallet holds no real funds. Check these by hand.

### 3. Deploy (approval required)

```bash
pnpm --filter @stakeflow/contracts deploy:sepolia
```

Order: `MockERC20` staking token (`sfSTK`), `MockERC20` reward token (`sfRWD`), then `StakeFlowStaking(stakingToken, rewardToken, rewardRate, owner)`. The two tokens do not depend on each other.

Ignition asks for confirmation before it sends. Then the addresses and transaction hashes are printed and saved to `deployments/11155111.json`. The full record is in `ignition/deployments/chain-11155111/`. Commit both.

Ignition resumes an existing Sepolia deployment. A second run does not create new contracts. If the run stops, run the same command again. Do not use `--reset`.

### 4. Verify (approval required)

```bash
pnpm --filter @stakeflow/contracts verify:sepolia
```

Etherscan only.

### 5. Fund (approval required)

Dry run, which prints the plan:

```bash
pnpm --filter @stakeflow/contracts fund:sepolia
```

Send:

```bash
CONFIRM_FUNDING=11155111 pnpm --filter @stakeflow/contracts fund:sepolia
```

The script checks the owner, reward token and rate on chain, then mints the missing amount, approves exactly the budget and calls `fundRewards`. It does the initial funding only: it stops if the pool already has a budget. If it stops before `fundRewards`, run it again.

## Environment variables

| Name                           | Needed for        | Secret |
| ------------------------------ | ----------------- | ------ |
| `SEPOLIA_RPC_URL`              | Sepolia commands  | Yes    |
| `SEPOLIA_DEPLOYER_PRIVATE_KEY` | Sepolia commands  | Yes    |
| `ETHERSCAN_API_KEY`            | Preflight, verify | Yes    |

Hardhat reads an environment variable first, then the keystore. It does not load `.env` files. Local commands need none of these.
