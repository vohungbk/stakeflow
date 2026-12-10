# StakeFlow — MVP Acceptance Criteria

> Product Definition · M1 · Version 1.0

This document is the product-level release checklist. Detailed technical verification steps will be added in the relevant implementation milestones.

## 1. Wallet and network

- [ ] Supported wallet can connect.
- [ ] Connected address is displayed correctly.
- [ ] Account changes are reflected in the UI.
- [ ] Disconnect state is handled.
- [ ] Sepolia chain is recognized.
- [ ] Unsupported chain displays a clear warning.
- [ ] Write actions are blocked on unsupported chains.
- [ ] Wallet rejection does not create a false success state.

## 2. Pool and position

- [ ] Public pool information is visible without connecting a wallet where possible.
- [ ] Staking token name, symbol, and address are correct.
- [ ] User token balance is read from the ERC-20 contract.
- [ ] User staked balance is read from the staking contract.
- [ ] Pending rewards are read from the staking contract.
- [ ] Token decimals are handled correctly.
- [ ] Loading, error, unavailable, and zero states are distinguishable.

## 3. Stake flow

- [ ] Allowance is checked before staking.
- [ ] Approval is requested only when required.
- [ ] Approval transaction has independent lifecycle states.
- [ ] Stake amount must be positive.
- [ ] Stake amount cannot exceed available balance.
- [ ] MAX uses the correct available balance.
- [ ] User signs the transaction in their wallet.
- [ ] Pending transaction is displayed.
- [ ] Success appears only after a successful receipt.
- [ ] Reverted/rejected transactions are handled.
- [ ] Position and balances refresh after confirmation.

## 4. Unstake flow

- [ ] Amount must be positive.
- [ ] Amount cannot exceed staked balance.
- [ ] MAX uses the current staked balance.
- [ ] User signs the transaction.
- [ ] Pending/success/failure states are accurate.
- [ ] Position and balances refresh after confirmation.

## 5. Reward flow

- [ ] Pending rewards are displayed from contract data.
- [ ] Claim is disabled for zero/unavailable rewards.
- [ ] Claim requires wallet confirmation.
- [ ] Claim success appears only after confirmation.
- [ ] Claim failure is explained.
- [ ] Reward and wallet balances refresh after confirmation.
- [ ] Insufficient reward funding is handled clearly.

## 6. Transaction history

- [ ] Stake events are indexed.
- [ ] Unstake events are indexed.
- [ ] Reward claim events are indexed.
- [ ] Relevant admin events are indexed.
- [ ] Duplicate event processing does not create duplicate records.
- [ ] Indexer can resume from its checkpoint.
- [ ] Explorer links point to Sepolia.
- [ ] Indexing delay is communicated.

## 7. Admin

- [ ] Admin identity is read from the contract or validated against contract authority.
- [ ] Non-admin user sees an access-denied state.
- [ ] Non-admin cannot execute privileged operations even by bypassing the UI.
- [ ] Admin can fund rewards.
- [ ] Admin can pause and resume the specified operations.
- [ ] Admin actions require wallet signatures.
- [ ] Admin action status is accurate.

## 8. Security and transparency

- [ ] No private key or seed phrase is requested or stored.
- [ ] No secrets are committed to the repository.
- [ ] Contract permissions are enforced on-chain.
- [ ] Token transfer and reward accounting logic have been reviewed.
- [ ] Pause behavior is documented.
- [ ] Testnet and test-token status is visible.
- [ ] APR, if shown, is labeled as an estimate.
- [ ] No audit or mainnet-safety claim is made.

## 9. Deployment and portfolio

- [ ] Frontend is deployed.
- [ ] Backend is deployed or a documented local demo mode is provided.
- [ ] Contract addresses and chain ID are documented.
- [ ] README setup instructions are complete.
- [ ] Environment variables are documented in `.env.example`.
- [ ] Architecture diagram is included.
- [ ] Screenshots are included.
- [ ] Demo walkthrough is recorded.
- [ ] Known limitations are documented.

## Release decision

The MVP is ready for portfolio demonstration only when all applicable critical items above are complete. Any skipped item must be recorded as a known limitation. Passing this checklist does not constitute a security audit or approval for real funds.
