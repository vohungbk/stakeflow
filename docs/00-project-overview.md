# StakeFlow — Project Overview

> Product Definition · M1 · Version 1.0 · Status: Proposed baseline

## 1. Product summary

**StakeFlow** is a non-custodial ERC-20 staking dApp that lets users connect an Ethereum wallet, stake a supported token, monitor rewards, claim available rewards, unstake tokens, and verify activity on-chain.

The first release is a portfolio-grade MVP deployed to **Ethereum Sepolia** using test tokens only. It is intended to demonstrate practical Web3 full-stack engineering: wallet integration, Solidity contract interaction, transaction lifecycle handling, event indexing, and a usable DeFi interface.

## 2. Product vision

Make token staking understandable and transparent by giving users a clear interface while keeping custody and transaction execution in their own wallet and the staking contract.

## 3. Product goals

1. Deliver a complete, demonstrable ERC-20 staking workflow on Sepolia.
2. Make the source of truth for balances, staking positions, and rewards the deployed smart contract.
3. Provide clear transaction states and links to a blockchain explorer.
4. Demonstrate an end-to-end architecture across Next.js, Solidity, Wagmi/Viem, NestJS, and PostgreSQL.
5. Produce credible portfolio evidence: live demo, source code, technical documentation, and a short walkthrough.

## 4. Non-goals

The MVP is not intended to:
- Accept real funds or operate on Ethereum mainnet.
- Provide investment advice or guarantee returns.
- Support arbitrary user-created pools or multiple chains.
- Provide its own DEX or AMM, lending, borrowing, leverage, NFT staking, or governance. Token swaps use the Uniswap API on Sepolia.
- Claim to be audited or production-ready for real assets.
- Custody user private keys or execute transactions on behalf of users.

## 5. Target users

### Primary — DeFi learner / token holder
A wallet user who wants to try a straightforward staking flow and understand their position and rewards.

### Secondary — Protocol operator
A designated contract administrator who funds rewards and manages limited pool controls.

## 6. MVP product principles

- **Non-custodial:** users approve and sign transactions from their own wallet.
- **On-chain authority:** the contract is authoritative for token balances, stake positions, reward calculations, and administrative permissions.
- **Transparent:** show network, contract addresses, transaction hashes, and explorer links.
- **Explicit consent:** explain approval and staking as separate wallet transactions.
- **Safe defaults:** testnet only, no real-value assets, conservative contract controls.
- **Honest presentation:** clearly label demo/testnet data and avoid implying guaranteed APR or profit.

## 7. Success criteria

The MVP is successful when:
- A user can connect a supported wallet on Sepolia.
- A user can obtain test tokens through the documented demo flow.
- A user can approve and stake tokens.
- A user can view their on-chain position and pending rewards.
- A user can claim rewards when funded rewards are available.
- A user can unstake tokens.
- A user can verify relevant transactions on Sepolia Etherscan.
- The transaction history page can display indexed staking events after the indexer has processed them.
- An authorized admin can fund rewards and pause/unpause the pool.
- The project can be deployed and demonstrated using the documented setup.

## 8. Product constraints and assumptions

- The first release uses one ERC-20 staking token and one reward token. The initial implementation may use the same mock ERC-20 token for both roles only if this is explicitly documented; otherwise deploy separate mock tokens.
- Ethereum Sepolia is the sole target network for the MVP.
- Wallet connection is required for user-specific actions. Public pool information may be readable without a wallet.
- The backend is an indexing and read-API layer, not a custody service and not the authority for on-chain state.
- The product will use free-tier services where practical, but free-tier availability and limits can change.
- No production security audit is included in this portfolio MVP.

## 9. Terminology

| Term | Meaning |
|---|---|
| dApp | Decentralized application |
| ERC-20 | Ethereum fungible token interface |
| Staking position | Tokens deposited by a user into the staking contract |
| Reward | Tokens accrued to a user according to the configured reward mechanism |
| APR | Annualized simple rate estimate based on the current configured reward rate; not a guaranteed return |
| Allowance | Amount of an ERC-20 token a spender is permitted to transfer |
| Indexer | Service that reads blockchain events and stores queryable records |
| Testnet | Blockchain network used for development and testing, not intended for real-value transactions |

## 10. Release strategy

**MVP:** one pool, one network, test tokens, user staking flows, basic admin controls, transaction indexing, and portfolio deployment.

**Potential later releases:** multiple pools, configurable pool creation, richer analytics, additional EVM networks, notification preferences, and white-label capabilities. These are not committed MVP scope.
