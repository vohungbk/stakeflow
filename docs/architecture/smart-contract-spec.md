# StakeFlow - Smart Contract Specification

> M3.5 - Testnet only. Not audited. Not production-ready.

## 1. Decisions

### Settled before M3.5

| Topic | Source |
|---|---|
| Single pool, non-custodial, Sepolia only, mock test tokens | PD-01, PD-02, PD-03, PD-05 |
| No lock-up and no penalty | PD-06 |
| Admin permissions enforced on-chain | BR-09, PRD FR-10 |
| Hardhat 3, Ignition, OpenZeppelin 5.x, exact compiler version | ADR 0003 |

### Confirmed by the product owner on 2026-12-11

| Topic | Decision |
|---|---|
| Tokens | Separate staking and reward tokens |
| Reward model | Rate fixed at deployment, paid from a funded budget |
| Pause | Blocks new stakes only |
| Admin | `Ownable2Step`, renounce disabled |

### Still open

| Topic | Current state | Decide before |
|---|---|---|
| Reward rate value on Sepolia | 0.001 reward token per second for the whole pool on Sepolia. The local demo uses 0.01. It cannot change after deployment | Sepolia deployment |
| APR display (PD-12) | The contract exposes `rewardRate` and `totalStaked`. No APR is computed | Web integration |
| Confirmation depth and UI confirmation count | Not set | Indexer implementation |
| Contract tests | Excluded from M3.5. ADR 0003 expects unit, fuzz and invariant tests | M4 |
| Recovery of unused rewards or tokens sent by mistake | Not possible. No withdraw or rescue function exists | Only if the PRD asks for it |

## 2. Contracts

| Contract | Responsibility |
|---|---|
| `StakeFlowStaking` | Holds staked tokens and the reward budget, accounts rewards, enforces admin rights and pause |
| `MockERC20` | Test token, 18 decimals. Anyone can `mint` up to 1,000 per call (faucet) |

OpenZeppelin: `Ownable2Step`, `Pausable`, `ReentrancyGuard`, `SafeERC20`, `Math`, `ERC20`.

The staking contract supports plain ERC-20 tokens only. Fee-on-transfer and rebasing tokens are not supported.

## 3. Reward accounting

```text
released       = min((now - lastUpdate) * rewardRate, budget)     (0 if totalStaked = 0)
rewardPerToken = stored + released * 1e18 / totalStaked
pending(user)  = accrued(user) + stakedBalance(user) * (rewardPerToken - paid(user)) / 1e18
```

- The state is updated before every stake, unstake, claim and funding.
- Each staker receives a share of `rewardRate` in proportion to their stake. A single staker receives the whole rate, whatever the amount.
- When the budget is used up, accrual stops. New funding restarts it from the funding time, never backwards.
- While nobody stakes, nothing is released and the budget is kept.
- All divisions round down. The remainder (dust) stays in the contract, so claims never exceed the funded amount.
- Pending rewards are always claimable in full. There is no separate "claimable" value.
- Reward tokens sent with a plain `transfer` are not counted. Use `fundRewards`.

## 4. Access control and pause

| Function | Caller | While paused |
|---|---|---|
| `stake` | Anyone | Blocked |
| `unstake` | Staker, own balance only | Allowed |
| `claimRewards` | Staker, own rewards only | Allowed |
| `fundRewards` | Owner | Allowed |
| `pause`, `unpause` | Owner | - |
| `transferOwnership` | Owner. The new owner must call `acceptOwnership` | Allowed |
| `renounceOwnership` | Always reverts | - |

Rewards keep accruing while paused. The owner has no way to withdraw staked tokens or rewards.

## 5. Read and write functions

| Write | Needs before |
|---|---|
| `stake(uint256 amount)` | `stakingToken.approve(staking, amount)` |
| `unstake(uint256 amount)` | - |
| `claimRewards()` | - |
| `fundRewards(uint256 amount)` | `rewardToken.approve(staking, amount)` |
| `pause()`, `unpause()` | - |
| `transferOwnership(address)`, `acceptOwnership()` | - |

| Read | Returns |
|---|---|
| `stakingToken()`, `rewardToken()` | Token addresses |
| `rewardRate()` | Reward units per second for the pool |
| `totalStaked()` | Pool total |
| `availableRewards()` | Funded rewards not yet released |
| `paused()` | Pause state |
| `owner()`, `pendingOwner()` | Admin identity |
| `stakedBalance(address)` | Position of an account |
| `pendingRewards(address)` | Rewards the account can claim now |

Token name, symbol, decimals, balance and allowance are read from the token contracts.

## 6. Events

| Event | Fields (`*` indexed) | Meaning | History type |
|---|---|---|---|
| `Staked` | `account*`, `amount` | Tokens deposited | Stake |
| `Unstaked` | `account*`, `amount` | Tokens withdrawn | Unstake |
| `RewardsClaimed` | `account*`, `amount` | Rewards paid | Claim |
| `RewardsFunded` | `account*`, `amount` | Budget added | Admin |
| `Paused`, `Unpaused` | `account` | Pause state changed | Admin |
| `OwnershipTransferStarted` | `previousOwner*`, `newOwner*` | Transfer proposed | Admin |
| `OwnershipTransferred` | `previousOwner*`, `newOwner*` | Owner changed. Also emitted at deployment | Admin |

The indexer filters by the staking contract address. Token `Transfer` and `Approval` events come from the token contracts and are not indexed.

## 7. Errors

| Error | When |
|---|---|
| `ZeroAmount` | Stake, unstake or funding of 0 |
| `InsufficientStake(requested, available)` | Unstake above the position |
| `NoRewards` | Claim with nothing pending |
| `EnforcedPause`, `ExpectedPause` | Action does not match the pause state |
| `OwnableUnauthorizedAccount(account)`, `OwnableInvalidOwner(owner)` | Admin check, or zero owner |
| `OwnershipCannotBeRenounced` | `renounceOwnership` |
| `ZeroAddress`, `IdenticalTokens`, `InvalidRewardRate` | Invalid constructor input |
| `ReentrancyGuardReentrantCall` | Reentrant call |
| `ERC20InsufficientAllowance`, `ERC20InsufficientBalance` | Raised by the token |
| `MintAmountTooHigh(amount, maximum)` | `MockERC20.mint` above the cap |

## 8. Consumers

`@stakeflow/contracts` exports `stakeFlowStakingAbi` and `mockErc20Abi` as `const`. Addresses and deployment blocks are in `packages/contracts/deployments/<chainId>.json`. Sepolia is `11155111.json`. No app imports them yet.
