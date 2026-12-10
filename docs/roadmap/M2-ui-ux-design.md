# M2 – UI/UX Design

## 1. Objective

Translate the approved M1 Product Definition into a complete, responsive, implementation-ready Figma design.

The output must define:
- Visual design system.
- Desktop application screens.
- Mobile application screens.
- Reusable UI components.
- Main user interaction flows.
- Developer handoff specifications.

## 2. Source of Truth

M2 must follow the approved M1 documentation:

- `docs/00-project-overview.md`
- `docs/01-business-requirements.md`
- `docs/02-prd.md`
- `docs/03-user-stories.md`
- `docs/04-acceptance-criteria.md`
- `docs/05-product-decisions.md`

If a design requirement conflicts with M1, M1 takes precedence.

Do not silently introduce new functionality.

## 3. Scope

### Included

- Design system.
- Desktop application shell.
- Five desktop screens.
- Five mobile screens.
- Reusable components.
- Wallet connection states.
- Network states.
- Transaction states.
- Admin authorization states.
- Responsive layouts.
- Prototype interactions.
- Developer handoff notes.

### Excluded

- Smart contract implementation.
- Backend implementation.
- Wallet integration.
- Actual blockchain transactions.
- Mainnet deployment.
- Real financial assets.
- Fiat payment functionality.
- New product features outside M1.

## 4. Figma Organization

The Figma file must contain exactly three pages.

| Page | Purpose |
|---|---|
| Foundation | Design tokens and reusable components |
| Product Screens | Five desktop application screens |
| Responsive & Prototype | Five mobile screens and prototype flows |

Do not create additional pages.

## 5. Execution Plan

### M2.1 – Design Foundation

Use Prompt 1.

Deliver:
- Color tokens.
- Typography.
- Spacing.
- Radius.
- Reusable components.
- Component variants.

### M2.2 – Desktop Screens

Use Prompt 2.

Deliver:
- Dashboard.
- Staking.
- Transactions.
- Admin.
- Settings.

### M2.3 – Mobile and Prototype

Use Prompt 3.

Deliver:
- Five mobile layouts.
- Connect wallet prototype.
- Stake prototype.
- Unstake prototype.
- Claim rewards prototype.
- Admin prototype.

### M2.4 – Review and Handoff

Use Prompt 4.

Deliver:
- Design consistency review.
- Responsive review.
- Product scope verification.
- Developer handoff notes.

## 6. Acceptance Criteria

M2 is complete when:

### Design Foundation

- [ ] Color system is defined.
- [ ] Typography system is defined.
- [ ] Spacing and radius tokens are defined.
- [ ] Reusable components are available.
- [ ] Component variants cover important UI states.

### Desktop

- [ ] Dashboard is complete.
- [ ] Staking is complete.
- [ ] Transactions is complete.
- [ ] Admin is complete.
- [ ] Settings is complete.

### Mobile

- [ ] Dashboard is responsive.
- [ ] Staking is responsive.
- [ ] Transactions is responsive.
- [ ] Admin is responsive.
- [ ] Settings is responsive.

### Interactions

- [ ] Wallet connection flow is represented.
- [ ] Approval and staking are separate steps.
- [ ] Unstaking flow is represented.
- [ ] Claim rewards flow is represented.
- [ ] Admin flow is represented.
- [ ] Pending, success, and failure states are represented.

### Product Accuracy

- [ ] Only Ethereum Sepolia is represented.
- [ ] No mainnet functionality is introduced.
- [ ] No fabricated USD valuations are displayed as real data.
- [ ] No guaranteed APR is displayed.
- [ ] Admin authorization is clearly represented.
- [ ] No feature outside M1 scope is introduced.

### Figma Organization

- [ ] Exactly three pages exist.
- [ ] Components are reusable.
- [ ] Desktop and mobile layouts are clearly organized.
- [ ] Prototype flows are connected.
- [ ] Developer handoff notes are included.

## 7. Handoff to M3

After M2 approval, proceed to M3 – Technical Architecture & Project Foundation.

M3 should define and initialize:
- Monorepo structure.
- Frontend application.
- Backend application.
- Smart contract workspace.
- Shared packages.
- Database foundation.
- Development environment.
- Code conventions.

M3 should establish the technical foundation only. Full feature implementation belongs to subsequent milestones.

## 8. Completion record (recorded in M3.1)

M2 is completed in Figma, as reported by the product owner. The Figma file was not inspected because no link or export is in the repository. The checklist in section 6 is left unchanged for the same reason.

**Figma URL:** _not provided - add the link here_

| Deliverable | Items (as specified for M2) |
|---|---|
| Desktop screens | Dashboard, Staking, Transactions, Admin, Settings |
| Mobile screens | Dashboard, Staking, Transactions, Admin, Settings |
| Prototype flows | Connect wallet, Stake (with approval), Unstake, Claim rewards, Admin (including unauthorized state) |

Where the design differs from M1, M1 takes precedence. See `M3-technical-foundation.md`, section "M3.1 final reconciliation".
