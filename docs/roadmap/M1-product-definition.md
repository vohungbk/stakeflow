# M1 — Product Definition

> Milestone 1 · StakeFlow

## Objective

Establish an agreed product baseline before UI design and implementation. Define the product opportunity, users, MVP scope, core workflows, business rules, success criteria, and unresolved decisions.

## Scope

### Included
- Project overview and vision.
- Business objectives and business requirements.
- Target users and personas.
- PRD and functional requirements.
- User stories.
- Product-level acceptance criteria.
- Product decisions and assumptions.
- MVP exclusions and risks.

### Excluded
- Figma screen design and final design tokens.
- Detailed smart contract implementation specification.
- Database schema and API endpoint specification.
- Source code implementation.
- Deployment.

## Deliverables

- `docs/00-project-overview.md`
- `docs/01-business-requirements.md`
- `docs/02-prd.md`
- `docs/03-user-stories.md`
- `docs/04-acceptance-criteria.md`
- `docs/05-product-decisions.md`

## Completion criteria

- [x] Product vision and target users documented.
- [x] Business objectives and value proposition documented.
- [x] MVP scope and non-goals documented.
- [x] Core user journeys documented.
- [x] Functional and non-functional requirements documented.
- [x] Business rules documented.
- [x] User stories and acceptance criteria documented.
- [x] Risks and assumptions documented.
- [x] Open decisions for M4 contract specification identified.

## Dependencies

None. This is the first project milestone.

## Handoff to M2

M2 should use the PRD and user stories as the source of truth for:
- Sitemap and navigation.
- Screen inventory.
- Design system.
- Dashboard, staking, transactions, admin, and settings screens.
- Responsive behavior.
- Wallet, network, and transaction states.

Do not add product features during design without recording the scope change in the PRD.

## Status (recorded in M3.1)

- Product scope: completed. All completion criteria above are checked.
- M1 is the baseline for implementation.
- Technical decisions that depend on M4 remain unresolved (PRD section 11).
- The document headers still read "Proposed baseline" and most entries in `05-product-decisions.md` read "Proposed". They were written in the first commit and not changed since. M3.1 does not change them or approve any business rule.
