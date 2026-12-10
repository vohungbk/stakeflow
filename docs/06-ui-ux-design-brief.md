# StakeFlow – UI/UX Design Brief

## 1. Project Overview

StakeFlow is a non-custodial ERC-20 staking dApp built for the Ethereum Sepolia testnet.

The application allows users to:
- Connect an Ethereum wallet.
- View staking pool information and personal positions.
- Approve ERC-20 tokens.
- Stake and unstake tokens.
- Claim funded staking rewards.
- View transaction history.
- Access administrative operations when authorized.

The smart contract is the source of truth for staking balances, reward accounting, and administrative permissions.

This is a portfolio-grade MVP. It is not intended for real funds or mainnet deployment.

## 2. Design Goals

1. Make DeFi staking understandable to users with limited Web3 experience.
2. Present financial information clearly without misleading users.
3. Make wallet interactions and transaction states transparent.
4. Provide a consistent experience across desktop and mobile.
5. Create reusable components that can be implemented efficiently.

## 3. Visual Direction

### Design Concept

Premium, calm, modern fintech interface with a dark-first visual theme.

The design should feel:
- Trustworthy
- Minimal
- Professional
- Data-focused
- Accessible
- Modern without excessive Web3 visual clichés

Avoid:
- Excessive gradients and glowing effects.
- Overloaded dashboards.
- Unnecessary animations.
- Fake financial performance indicators.
- Decorative charts without meaningful data.

### Color Palette

| Token | Color | Usage |
|---|---|---|
| Background | #101827 | Main application background |
| Surface | #18263A | Cards and panels |
| Elevated Surface | #202F45 | Modals and dropdowns |
| Primary | #7658F5 | Primary actions |
| Success | #18B88A | Successful transactions |
| Warning | #F5A623 | Pending and warning states |
| Danger | #EF6262 | Errors and destructive actions |
| Text Primary | #F4F6FB | Main text |
| Text Secondary | #AAB5C8 | Supporting text |
| Border | #2B3A50 | Dividers and card borders |

Colors should be implemented as reusable design tokens.

### Typography

- Primary font: Inter
- Headings: Semibold or Bold
- Body: Regular
- Supporting text: Regular or Medium
- Numeric financial values: use tabular numbers where possible.

### Spacing

Use an 8px spacing system.

Recommended spacing:
- 4px: Compact internal spacing
- 8px: Small spacing
- 16px: Standard spacing
- 24px: Section spacing
- 32px: Large section spacing
- 48px: Page-level spacing

### Border Radius

- Small controls: 8px
- Inputs and buttons: 10px
- Cards: 16px
- Modals: 20px

## 4. Application Layout

### Desktop

Target viewport: 1440px.

Layout:
- Left sidebar navigation.
- Top header containing network status and wallet connection.
- Main content area.
- Consistent page container and spacing.
- Cards and data tables aligned to a shared grid.

Navigation:
1. Dashboard
2. Staking
3. Transactions
4. Admin

Settings can be accessed from the user or wallet menu.

### Mobile

Target viewport: 390px.

Requirements:
- Responsive layout.
- Sidebar becomes a mobile navigation drawer or compact bottom navigation.
- Cards stack vertically.
- Tables become responsive lists or horizontally scrollable tables where appropriate.
- Primary actions remain easy to reach.
- Wallet and network information remain visible.

## 5. Required Screens

Design desktop and mobile layouts for:

1. Dashboard
2. Staking
3. Transactions
4. Admin
5. Settings

Each screen must include relevant loading, empty, error, and success states.

## 6. Required UI States

### Wallet

- Disconnected
- Connected
- Wrong network
- Wallet connection rejected
- Wallet unavailable

### Transactions

- Idle
- Approval required
- Approval pending
- Approval confirmed
- Stake pending
- Stake confirmed
- Unstake pending
- Unstake confirmed
- Claim pending
- Claim confirmed
- Transaction rejected
- Transaction reverted

### Data

- Loading
- Empty
- Error
- Indexer delayed
- Insufficient balance
- Zero rewards
- No transaction history

### Admin

- Authorized
- Unauthorized
- Loading
- Operation pending
- Operation successful
- Operation failed

## 7. Financial Data Rules

The UI must never invent financial values.

- Do not display fabricated USD valuations.
- Do not promise or imply guaranteed returns.
- Do not display a guaranteed APR.
- Show token amounts with appropriate precision.
- Clearly distinguish estimated values from confirmed on-chain values.
- Display the active network as Ethereum Sepolia.
- Clearly identify mock tokens as testnet assets.

If APR cannot be calculated reliably from available contract parameters, omit it.

## 8. Component Requirements

Create reusable components for:

- Application sidebar
- Header
- Wallet connection button
- Network status indicator
- Stat card
- Token amount display
- Balance display
- Primary and secondary buttons
- Input fields
- Tabs
- Data table
- Transaction status badge
- Empty state
- Loading skeleton
- Error message
- Confirmation modal
- Transaction feedback modal
- Toast notification

## 9. Accessibility

- Maintain readable text contrast.
- Use clear labels for inputs.
- Provide visible focus states.
- Do not communicate status using color alone.
- Support keyboard navigation.
- Use appropriate touch target sizes on mobile.

## 10. Developer Handoff

The Figma deliverable must include:

- Color and typography tokens.
- Spacing and radius tokens.
- Reusable components.
- Desktop and mobile layouts.
- Interaction states.
- Prototype flows.
- Component naming conventions.
- Notes for wallet and transaction interactions.

## 11. Design Constraints

- Only implement functionality defined in M1.
- Do not introduce additional product features.
- Do not add mainnet support.
- Do not introduce real-money payment or fiat on-ramp flows.
- Do not design features requiring a custodial wallet.
- Do not invent financial metrics or token prices.

The final design must be implementation-ready for the next development milestone.