# StakeFlow — Product Requirements Document (PRD)

> Product Definition · M1 · Version 1.0 · Status: Proposed baseline

## 1. Document information

| Field | Value |
|---|---|
| Product | StakeFlow |
| Version | 1.0 |
| Release | MVP / Portfolio Demo |
| Network | Ethereum Sepolia |
| Primary client | Web browser with supported wallet |
| Product type | Non-custodial ERC-20 staking dApp |

## 2. Problem statement

A user interacting with a staking contract needs a reliable way to connect a wallet, understand the pool, approve token spending, stake or withdraw tokens, monitor rewards, and verify transactions. Raw contract interactions are not accessible to many users, while a dashboard that relies only on backend data can obscure the on-chain source of truth.

StakeFlow provides a focused interface over a clearly documented staking contract.

## 3. Product goals

- Deliver a complete single-pool staking experience.
- Make all user transactions wallet-signed and on-chain.
- Display current position and reward information from the contract.
- Provide a transaction history backed by indexed contract events.
- Provide limited admin controls with contract-enforced permissions.
- Make the testnet/demo status unmistakable.

## 4. Personas and primary journeys

### Journey A — First-time user
1. Open StakeFlow.
2. See the Sepolia testnet notice.
3. Connect a supported wallet.
4. If necessary, switch to Sepolia.
5. Obtain test tokens using the documented faucet/demo process.
6. Open Staking and enter an amount.
7. Approve the staking contract if allowance is insufficient.
8. Confirm the stake transaction.
9. See the updated position after confirmation.

### Journey B — Returning staker
1. Connect the wallet.
2. View staked balance and pending rewards.
3. Claim rewards if available.
4. Unstake some or all of the position.
5. Verify transactions in history and on the explorer.

### Journey C — Pool administrator
1. Connect the authorized admin wallet.
2. Open Admin.
3. Review pool and reward-token balances.
4. Fund the reward pool.
5. Pause or resume the permitted operations.
6. Verify the admin transaction on the explorer.

## 5. Functional requirements

### FR-01 — Wallet connection
- The app must allow a user to connect a supported injected wallet.
- The app must display a shortened wallet address when connected.
- The app must provide a disconnect action where supported by the connector.
- The app must react to account changes and chain changes.
- The app must not request or store private keys or seed phrases.

### FR-02 — Network handling
- The app must identify Ethereum Sepolia as the supported network.
- If the connected wallet is on another chain, the app must show a clear wrong-network state.
- The app should offer a wallet network-switch request.
- Read-only public information may remain visible where possible, but write actions must be disabled on unsupported networks.

### FR-03 — Pool overview
- Display staking token name, symbol, and configured token address.
- Display pool total staked, reward-token funding/balance where available, and pool status.
- Display the configured reward rate and an estimated APR only when the required inputs are available.
- Label APR as an estimate, explain its basis, and never imply guaranteed returns.
- Distinguish unavailable data from a genuine zero value.

### FR-04 — User position
- Display the connected wallet's staked balance.
- Display pending/claimable rewards.
- Display wallet token balance.
- Read current position and rewards from the staking contract.
- Show loading, unavailable, and error states.

### FR-05 — Token approval
- Before staking, check the ERC-20 allowance.
- If allowance is insufficient, request approval for the required amount or a clearly disclosed allowance strategy.
- Show approval as its own transaction with pending, success, and failure states.
- After approval confirmation, refresh allowance before enabling the stake step.
- Do not assume that a wallet prompt means a transaction has succeeded.

### FR-06 — Stake
- Allow the user to enter a positive token amount.
- Provide a MAX action based on the available token balance.
- Validate amount against balance and token precision.
- Require explicit wallet confirmation.
- Wait for transaction receipt and handle reverted/failed transactions.
- Refresh position, token balance, allowance, and relevant pool data after confirmation.

### FR-07 — Unstake
- Allow the user to enter an amount up to their staked balance.
- Provide a MAX action based on the staked balance.
- Validate positive amount and token precision.
- Require wallet confirmation.
- Display pending, success, and failure states.
- Refresh position and balances after confirmation.

### FR-08 — Claim rewards
- Display pending rewards.
- Disable claim when claimable rewards are zero or unavailable.
- Require wallet confirmation.
- Handle pending, success, and failure states.
- Refresh reward and token balances after confirmation.

### FR-09 — Transaction history
- Display indexed Stake, Unstake, RewardsClaimed, and relevant admin events.
- Show event type, amount where applicable, transaction hash, block timestamp, and status/finality information.
- Provide a Sepolia Etherscan link.
- Support basic filtering by event type.
- Clearly indicate indexing delay or indexer unavailability.
- Do not fabricate a transaction record from an unconfirmed wallet submission.

### FR-10 — Admin operations
- Show admin controls only when the connected account is authorized, while the contract independently enforces authorization.
- Allow the authorized admin to fund the reward pool.
- Allow the authorized admin to pause and unpause the operations defined by the contract.
- Show clear confirmation copy before privileged actions.
- Display transaction lifecycle and explorer links.
- Show an access-denied state to non-admin users.

### FR-11 — System feedback
- Provide consistent loading, empty, success, warning, and error states.
- Explain common errors: user rejected request, insufficient balance, insufficient allowance, wrong network, RPC unavailable, transaction reverted, and indexer delayed.
- Never show a success state before the transaction is confirmed according to the chosen confirmation policy.

## 6. MVP screen requirements

| Screen | Main content |
|---|---|
| Dashboard | Pool metrics, user position, pending rewards, recent activity |
| Staking | Stake/unstake actions, balances, approval flow, reward estimate |
| Transactions | Event history, filters, transaction links |
| Admin | Reward funding, pause/unpause, pool information |
| Settings | Wallet/network information and app preferences |

## 7. Data and source-of-truth rules

| Data | Authoritative source |
|---|---|
| Wallet address / active chain | Connected wallet |
| Wallet token balance | ERC-20 contract |
| Allowance | ERC-20 contract |
| User staked balance | Staking contract |
| Pending rewards | Staking contract |
| Pool total staked | Staking contract |
| Admin permissions | Staking contract |
| Transaction history UI | Backend indexed events, verifiable on-chain |
| Display preferences | Browser/client state |

If backend and contract-derived values disagree, the UI must prefer contract-derived current state for positions and rewards, and expose the indexing delay for history.

## 8. Non-functional requirements

### Security
- No private keys or seed phrases handled by the application.
- No privileged authorization enforced only in the UI or API.
- Contract uses reviewed access-control and token-transfer patterns.
- Admin actions require wallet signatures and contract authorization.
- Sensitive configuration is stored outside source control.
- No claim of independent security audit.

### Reliability
- Handle RPC and API errors without silently showing stale values as current.
- Indexer processing must be idempotent and restartable.
- Store a block checkpoint and support historical backfill.
- Handle duplicate event delivery and chain reorganizations appropriately.

### Performance
- Avoid unnecessary repeated RPC calls.
- Cache read-only data with explicit refresh/invalidation after transactions.
- Paginate transaction history if needed.

### Usability and accessibility
- Responsive desktop and mobile layouts.
- Clear labels for token units and decimals.
- Keyboard-accessible controls and visible focus states.
- Confirmation before consequential wallet actions.

## 9. MVP acceptance criteria

The MVP is accepted when:
1. A supported wallet connects on Sepolia and the connected address is displayed.
2. Wrong-network state is correctly shown and write actions are blocked.
3. The user can approve the staking contract and stake a valid amount of test tokens.
4. Invalid amounts and insufficient balances are blocked before submission where determinable.
5. The confirmed stake updates the contract-derived user position.
6. The user can view pending rewards and claim funded rewards.
7. The user can unstake up to their recorded position.
8. Failed and user-rejected transactions are not presented as successful.
9. Relevant events appear in transaction history after indexing.
10. Explorer links open the correct Sepolia transaction.
11. Non-admin accounts cannot execute admin operations, even if they bypass the UI.
12. The authorized admin can fund rewards and perform the specified pause controls.
13. The README provides working setup and demo instructions.
14. All UI labels identify the network and test-token/demo context.

## 10. Out of scope

- Mainnet or real-asset deployment.
- Multiple chains or pools.
- User-created pools.
- An own DEX or AMM, lending, borrowing, leverage, NFT staking. Token swaps through the Uniswap API on Sepolia were added after the MVP.
- Fiat on/off ramps.
- Custodial wallets.
- Social login.
- Production audit certification.
- Commercial billing and SaaS tenant management.

## 11. Open product/technical decisions to resolve before implementation

These decisions must be finalized in M4 contract specification, before contract implementation:

> Update (M3.5, 2026-12-11): items 1 to 6 and 9 are decided. See `docs/architecture/smart-contract-spec.md`.

1. **Token arrangement:** separate staking and reward mock tokens, or one token for both. Recommended: separate mock tokens to make funding and accounting explicit.
2. **Reward model:** fixed reward rate with reward-per-token accounting; define precision scale, rate units, and update semantics.
3. **Pause behavior:** explicitly define whether pause blocks new stakes only, or also claims/withdrawals. Recommended user-protection posture: pause new stakes and admin-sensitive configuration while preserving user exits and claims where safe.
4. **Reward-rate changes:** define whether updates checkpoint accrued rewards before changing the rate.
5. **Admin model:** single owner for MVP, with explicit transfer/renounce policy. Avoid renouncing ownership in the demo.
6. **Unstake behavior:** immediate withdrawal, no lock period, no early-withdrawal penalty.
7. **APR display:** decide whether to show a calculated estimate or omit it until reliable pool/token assumptions are available. Do not invent token price or USD TVL.
8. **Indexer confirmation policy:** define how many confirmations are required before an event is treated as stable for history.
9. **Reward funding limits:** define how the contract prevents reward claims from exceeding available reward-token funds.
10. **Contract deployment configuration:** record chain ID, contract addresses, deployment block, and explorer URLs per environment.

## 12. Release definition

MVP release means a working Sepolia demonstration with test tokens and documented limitations. It does not mean the system is safe for mainnet or real user funds.
