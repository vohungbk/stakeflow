# StakeFlow – Screen Specifications

## 1. Global Application Shell

### Desktop

- Left sidebar navigation.
- Top header with network and wallet information.
- Main content area.
- Consistent page title and supporting description.
- Responsive content grid.

### Mobile

- Compact header.
- Mobile navigation drawer or bottom navigation.
- Single-column content layout.
- Responsive cards and tables.

### Global Header

Must include:
- StakeFlow logo.
- Current network indicator: Ethereum Sepolia.
- Connect Wallet button when disconnected.
- Wallet address or shortened address when connected.
- Wallet menu with Settings access.

### Global Feedback

All blockchain operations must provide:
- Clear pending state.
- Success confirmation.
- Failure message.
- Transaction hash or explorer link when available.

Never show a transaction as successful before the required confirmation condition is met.

---

## 2. Dashboard

### Purpose

Give users a quick overview of the staking pool and their personal staking position.

### Main Sections

#### A. Pool Overview

Display:
- Pool name.
- Staking token.
- Reward token.
- Total staked amount.
- Available reward funding, if reliably available.
- Pool status.

Do not show unsupported financial metrics.

#### B. Personal Position

Display:
- Wallet staking balance.
- Available wallet token balance.
- Pending rewards.
- Claimable rewards.
- Staked amount.

When the wallet is disconnected, show a clear Connect Wallet prompt.

#### C. Quick Actions

- Stake.
- Unstake.
- Claim Rewards.

Actions must be disabled or unavailable when prerequisites are not met.

#### D. Recent Transactions

Display the latest indexed transactions:
- Transaction type.
- Amount.
- Status.
- Date.
- Transaction hash.

Provide a link to the full transaction history.

### States

- Wallet disconnected.
- Wallet connected with no staking position.
- Wallet connected with existing position.
- Loading.
- Data unavailable.
- Indexer delayed.

---

## 3. Staking

### Purpose

Allow users to stake and unstake ERC-20 tokens.

### Layout

Display:
- Staking token information.
- Wallet token balance.
- Current staked amount.
- Pending rewards.
- Stake form.
- Unstake form or tab.

### Stake Flow

1. User enters the amount.
2. UI validates the amount.
3. UI checks available wallet balance.
4. User clicks Stake.
5. If allowance is insufficient, request token approval.
6. Show approval transaction status.
7. After approval, allow the user to submit the staking transaction.
8. Show staking transaction status.
9. Refresh on-chain position after confirmation.

### Unstake Flow

1. User enters the amount.
2. UI validates the amount.
3. UI checks the user's staked balance.
4. User clicks Unstake.
5. Show transaction confirmation.
6. Show pending transaction status.
7. Refresh the position after confirmation.

### Validation

- Amount must be greater than zero.
- Amount must not exceed available wallet balance when staking.
- Amount must not exceed staked balance when unstaking.
- Invalid decimal precision must be rejected.
- Empty input must not enable the action.

### States

- Approval required.
- Approval pending.
- Approval successful.
- Stake pending.
- Stake successful.
- Unstake pending.
- Unstake successful.
- Insufficient balance.
- Transaction rejected.
- Transaction reverted.

---

## 4. Transactions

### Purpose

Allow users to inspect their staking activity.

### Transaction Types

- Approval
- Stake
- Unstake
- Claim Rewards
- Reward Funding
- Administrative actions, where applicable

### Table Columns

- Type
- Amount
- Transaction hash
- Status
- Timestamp

### Filters

- All transactions
- Stake
- Unstake
- Claim
- Approval

### Transaction Details

When a transaction is selected, show:
- Transaction type.
- Amount.
- Transaction hash.
- Block number, if available.
- Timestamp.
- Status.
- Explorer link.

### States

- Loading.
- Empty history.
- Filtered empty history.
- Data unavailable.
- Indexer delayed.

Clearly communicate that transaction history may take time to reflect newly confirmed on-chain events.

---

## 5. Admin

### Purpose

Provide authorized administrators with basic staking pool management.

### Access Control

Only the authorized contract administrator can execute administrative operations.

The UI must not treat a hidden button or frontend permission check as actual authorization.

The smart contract remains the final authority.

### Main Sections

#### A. Pool Status

Display:
- Current pool status.
- Staking token.
- Reward token.
- Total staked amount.

#### B. Reward Funding

Allow the administrator to:
- Enter a reward amount.
- Review the amount.
- Submit the funding transaction.
- View transaction status.

#### C. Pause Controls

Allow the administrator to:
- Pause supported operations.
- Unpause supported operations.

Clearly explain which operations are affected.

Do not imply that pause blocks unstaking or claiming if the contract specification allows those operations to continue.

### Unauthorized State

Show:
- Access denied message.
- Connected wallet address.
- Explanation that the wallet does not have admin permission.

Do not expose administrative actions to unauthorized users.

### Other States

- Loading.
- Operation pending.
- Operation successful.
- Operation failed.
- Invalid reward amount.
- Insufficient reward token balance.

---

## 6. Settings

### Purpose

Provide basic wallet and network information.

### Content

- Connected wallet address.
- Current network.
- Network status.
- Disconnect wallet action.

### Constraints

Do not introduce:
- User passwords.
- Email accounts.
- User profiles.
- Custodial wallet management.
- Unrelated application preferences.

---

## 7. Shared Modals and Feedback

### Transaction Confirmation

Display:
- Operation type.
- Amount.
- Token.
- Network.
- Confirmation action.

### Transaction Pending

Display:
- Pending status.
- Transaction hash when available.
- Explanation that the transaction is awaiting confirmation.

### Transaction Success

Display:
- Successful operation.
- Confirmed amount.
- Transaction hash.
- Explorer link.

### Transaction Failure

Display:
- Clear failure explanation.
- Retry action where appropriate.
- Transaction hash when available.

### Wallet Connection Error

Display:
- Wallet connection failure.
- Rejection or unavailable wallet explanation.
- Retry action.

---

## 8. Responsive Requirements

Desktop:
- Target width: 1440px.
- Sidebar navigation.
- Multi-column dashboard cards.
- Full transaction table.

Mobile:
- Target width: 390px.
- Single-column layout.
- Stacked cards.
- Mobile-friendly forms.
- Responsive transaction history.
- No horizontal page overflow.

---

## 9. Demo Data Rules

Figma may use fictional demo values to demonstrate layout.

However:
- Clearly treat them as illustrative.
- Do not imply they are live blockchain data.
- Do not use fabricated USD prices.
- Do not imply guaranteed rewards.
- Do not present a fabricated APR as an actual pool metric.

All demo data must be replaceable by real application data.