# StakeFlow — User Stories

> Product Definition · M1 · Version 1.0

## Epic A — Wallet and network

### US-01 Connect wallet
As a wallet user, I want to connect my wallet so that I can view my position and perform staking actions.

**Acceptance criteria**
- Given no wallet is connected, when I select Connect Wallet, then supported wallet options are presented.
- When I connect successfully, then the app displays my shortened address.
- If I reject the request, then the app remains disconnected and shows a non-blocking message.
- The app never asks for my seed phrase or private key.

### US-02 Handle unsupported network
As a wallet user, I want to know when I am on the wrong network so that I do not submit a transaction to an unsupported chain.

**Acceptance criteria**
- The app identifies a chain other than Sepolia.
- Write actions are disabled while the wallet is on an unsupported chain.
- A switch-network action is offered when supported by the wallet.
- The app verifies the active chain again after the switch request.

## Epic B — Pool and position

### US-03 View pool information
As a visitor, I want to view public pool information so that I can understand the staking program before connecting a wallet.

**Acceptance criteria**
- Pool token, contract/network context, pool status, and available public metrics are shown.
- Unknown values are shown as unavailable, not as zero.
- Testnet/demo status is visible.

### US-04 View my position
As a connected user, I want to see my staked balance and pending rewards so that I can understand my current position.

**Acceptance criteria**
- Position and pending rewards are read from the staking contract.
- Loading, error, and zero states are distinguishable.
- Values use the token's correct decimals and symbol.

## Epic C — Stake and unstake

### US-05 Approve token spending
As a user, I want to approve the staking contract to spend my token so that I can stake it.

**Acceptance criteria**
- The app checks allowance before staking.
- If allowance is sufficient, an unnecessary approval is not requested.
- If allowance is insufficient, the app explains and requests approval.
- Approval has independent pending, success, and failure states.

### US-06 Stake tokens
As a user, I want to stake tokens so that my tokens are deposited into the staking contract and can accrue rewards.

**Acceptance criteria**
- Amount must be positive and no greater than available balance.
- Token precision is validated.
- The user signs the transaction in their wallet.
- The app waits for a successful receipt before showing success.
- Contract-derived position refreshes after confirmation.

### US-07 Unstake tokens
As a user, I want to withdraw tokens from my staking position so that I can recover my deposited tokens.

**Acceptance criteria**
- Amount must be positive and no greater than my staked balance.
- The user signs the transaction.
- The app shows pending, success, or failure accurately.
- Contract-derived position refreshes after confirmation.

## Epic D — Rewards

### US-08 View pending rewards
As a user, I want to see my pending rewards so that I know what is currently claimable.

**Acceptance criteria**
- Pending rewards are read from the contract.
- Zero rewards are clearly distinguished from unavailable data.
- The UI does not promise a guaranteed return.

### US-09 Claim rewards
As a user, I want to claim available rewards so that funded reward tokens are transferred to my wallet.

**Acceptance criteria**
- Claim is disabled when rewards are zero or unavailable.
- The user signs the transaction.
- Success is shown only after confirmation.
- Reward and wallet balances refresh after confirmation.

## Epic E — History

### US-10 View transaction history
As a user, I want to view staking activity so that I can review what happened to my position.

**Acceptance criteria**
- Supported staking events appear after indexing.
- Each record includes type, transaction hash, timestamp, and amount where applicable.
- Each transaction links to Sepolia Etherscan.
- Indexing delay or service outage is communicated.

### US-11 Filter transaction history
As a user, I want to filter activity by event type so that I can find relevant transactions.

**Acceptance criteria**
- All, Stake, Unstake, and Claim filters are available.
- Empty filter results show an appropriate empty state.
- Filtering does not alter on-chain state.

## Epic F — Administration

### US-12 Fund rewards
As an authorized admin, I want to fund the reward pool so that users can claim accrued rewards.

**Acceptance criteria**
- Only the authorized admin can execute the contract operation.
- The UI explains the token and amount.
- The admin signs the transaction.
- Funding status updates after confirmation.

### US-13 Pause and resume
As an authorized admin, I want to pause or resume the defined pool operations so that I can respond to operational issues.

**Acceptance criteria**
- Admin-only controls are shown only to the authorized account.
- Contract authorization is enforced independently.
- The confirmation dialog explains the effect of the action.
- Current pause status is read from the contract.
- User exits/claims behavior follows the explicitly documented contract policy.

## Epic G — Demo readiness

### US-14 Understand testnet limitations
As a demo user, I want the app to clearly identify testnet assets so that I do not mistake them for real funds.

**Acceptance criteria**
- Sepolia is visible in the application shell.
- Test tokens are labeled as having no intended real-world value.
- Demo instructions explain how to obtain test tokens.
- No real-money or guaranteed-yield claims appear.
