# StakeFlow – Figma AI Prompts

## Important Constraints

The StakeFlow Figma file must contain exactly THREE pages:

1. Foundation
2. Product Screens
3. Responsive & Prototype

Do not create additional pages.

Do not duplicate pages.

Do not introduce features outside the M1 product definition.

Reuse existing components and styles wherever possible.

---

## Prompt 1 – Create Design Foundation

Work exclusively inside the existing Figma page named "Foundation".

Do not create, rename, delete, or duplicate any page.

### Objective

Create a professional dark-first design system for StakeFlow, a non-custodial ERC-20 staking dApp for Ethereum Sepolia.

### Visual Direction

Create a premium, calm, modern fintech interface.

The interface should feel trustworthy, minimal, professional, and data-focused.

Avoid excessive gradients, neon effects, decorative crypto illustrations, and unnecessary visual complexity.

### Design Tokens

Create reusable color styles or variables using:

- Background: #101827
- Surface: #18263A
- Elevated Surface: #202F45
- Primary: #7658F5
- Success: #18B88A
- Warning: #F5A623
- Danger: #EF6262
- Text Primary: #F4F6FB
- Text Secondary: #AAB5C8
- Border: #2B3A50

Typography:
- Inter
- Clear heading hierarchy
- Readable body text
- Tabular numbers for financial values

Spacing:
- Use an 8px spacing system.

Border radius:
- Inputs and buttons: 10px
- Cards: 16px
- Modals: 20px

### Components

Create reusable components with variants where appropriate:

1. Primary Button
2. Secondary Button
3. Icon Button
4. Text Input
5. Amount Input
6. Select
7. Tabs
8. Card
9. Stat Card
10. Badge
11. Transaction Status Badge
12. Wallet Button
13. Network Indicator
14. Table
15. Empty State
16. Loading Skeleton
17. Error Message
18. Modal
19. Toast Notification
20. Navigation Item

### Component States

Buttons:
- Default
- Hover
- Pressed
- Disabled
- Loading

Inputs:
- Default
- Focus
- Filled
- Error
- Disabled

Badges:
- Success
- Pending
- Warning
- Failed
- Neutral

### Output

The Foundation page should contain:
- Color tokens.
- Typography system.
- Spacing and radius references.
- Component library.
- Component variants.

Keep the layout organized and clearly labeled.

Do not create product screens in this step.

---

## Prompt 2 – Create Desktop Product Screens

Work exclusively inside the existing Figma page named "Product Screens".

Do not create, rename, delete, or duplicate any page.

Use the components, styles, and variables from the existing "Foundation" page.

### Objective

Design five complete desktop screens for StakeFlow.

Target viewport: 1440px.

### Application Shell

Create:
- Left sidebar navigation.
- Top header.
- StakeFlow logo.
- Ethereum Sepolia network indicator.
- Wallet connection button.
- Main content area.

Navigation:
- Dashboard
- Staking
- Transactions
- Admin

Settings should be accessible from the wallet menu.

### Screen 1 – Dashboard

Include:
- Page heading.
- Pool overview.
- Total staked amount.
- Pool status.
- Personal staking position.
- Wallet token balance.
- Pending rewards.
- Claimable rewards.
- Quick actions: Stake, Unstake, Claim.
- Recent transactions.

Create disconnected and connected wallet states.

Do not display unsupported APR or fabricated USD valuation.

### Screen 2 – Staking

Include:
- Staking token information.
- Wallet token balance.
- Staked amount.
- Pending rewards.
- Stake and Unstake tabs.
- Amount input.
- Max action.
- Primary transaction button.

Show approval-required and transaction-pending states.

Keep approval and staking as separate transaction steps.

### Screen 3 – Transactions

Include:
- Transaction history table.
- Type filter.
- Amount.
- Transaction hash.
- Status.
- Timestamp.
- Explorer link.

Include loading and empty states.

### Screen 4 – Admin

Include:
- Pool status.
- Reward token information.
- Reward funding form.
- Pause/unpause controls.
- Transaction feedback.

Also create an unauthorized state that clearly explains the connected wallet does not have admin permission.

### Screen 5 – Settings

Include:
- Connected wallet address.
- Network information.
- Disconnect wallet action.

Do not introduce account passwords, email profiles, or unrelated settings.

### Design Requirements

- Use consistent spacing and alignment.
- Reuse Foundation components.
- Keep financial information visually clear.
- Use realistic but explicitly illustrative demo values.
- Do not invent financial performance metrics.
- Maintain a clean professional fintech appearance.

### Output

All five screens must be organized on the existing Product Screens page.

Do not create additional pages.

---

## Prompt 3 – Responsive Layouts and Prototype

Work exclusively inside the existing Figma page named "Responsive & Prototype".

Do not create, rename, delete, or duplicate any page.

Use existing components and desktop layouts from the previous pages.

### Objective

Create responsive mobile layouts and interactive prototypes for the main StakeFlow user flows.

Target mobile viewport: 390px.

### Mobile Screens

Create mobile versions of:

1. Dashboard
2. Staking
3. Transactions
4. Admin
5. Settings

### Responsive Requirements

- Use a compact header.
- Convert sidebar navigation into a mobile navigation drawer or bottom navigation.
- Stack cards vertically.
- Ensure forms are usable on small screens.
- Convert tables into responsive lists or horizontally scrollable containers.
- Prevent horizontal page overflow.
- Keep important wallet and network information visible.

### Prototype Flow 1 – Connect Wallet

1. Open Dashboard in disconnected state.
2. Click Connect Wallet.
3. Show wallet selection or connection interaction.
4. Navigate to connected Dashboard state.

### Prototype Flow 2 – Stake Tokens

1. Open Staking.
2. Enter an amount.
3. Click Stake.
4. Show approval-required state.
5. Simulate approval confirmation.
6. Show staking transaction confirmation.
7. Show successful staking state.

Clearly represent approval and staking as separate transactions.

### Prototype Flow 3 – Unstake Tokens

1. Open Staking.
2. Switch to Unstake.
3. Enter an amount.
4. Show validation.
5. Simulate pending transaction.
6. Show successful unstaking state.

### Prototype Flow 4 – Claim Rewards

1. Open Dashboard.
2. Click Claim.
3. Show transaction confirmation.
4. Simulate pending state.
5. Show successful claim state.

### Prototype Flow 5 – Admin

1. Open Admin.
2. Show authorized state.
3. Open reward funding form.
4. Show confirmation and pending states.
5. Show successful state.

Also demonstrate unauthorized state.

### Important

Prototype interactions are visual simulations only.

Do not imply that Figma executes real blockchain transactions.

Do not add features outside the M1 scope.

---

## Prompt 4 – Design Review and Developer Handoff

Review the existing three pages:

1. Foundation
2. Product Screens
3. Responsive & Prototype

Do not create additional pages.

Do not redesign everything from scratch.

### Review Checklist

#### Design System

- Consistent colors.
- Consistent typography.
- Consistent spacing.
- Consistent border radius.
- Reusable components and variants.

#### Product Screens

- All five required screens exist.
- Desktop layouts are complete.
- All major UI states are represented.
- Wallet and network status are clear.
- Transaction feedback is consistent.

#### Responsive

- All five mobile screens exist.
- Mobile navigation is usable.
- Forms are responsive.
- Tables are readable.
- No horizontal overflow.

#### Product Accuracy

- Ethereum Sepolia only.
- No mainnet functionality.
- No custodial wallet functionality.
- No fabricated USD valuation.
- No guaranteed APR.
- Approval and staking are separate