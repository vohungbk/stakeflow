# ADR 0002 - Web3 wallet integration

- Status: Accepted (approved 2026-12-10)
- Date: 2026-12-10

## Context

M1 requires a supported injected wallet, Sepolia only, account and chain change handling, and no key handling.

## Decision

- Wagmi 3 with Viem 2 and TanStack Query 5.
- Injected connector only. Wallet discovery through EIP-6963, which Wagmi supports.
- Our own connect UI with shadcn/ui, following the M2 design.
- Wallet code runs in client components. Configure Wagmi for server rendering to avoid hydration mismatch.
- Reads of current state go from the browser to the chain, not through the API.
- Writes use simulate, send, then wait for receipt, including replacement handling.
- No Sign-In with Ethereum and no backend session.

## Alternatives

| Option | Why not |
|---|---|
| RainbowKit, ConnectKit, Reown AppKit | Extra dependency and styling work. M1 needs only an injected wallet |
| ethers.js | Viem is the Wagmi base and gives ABI type inference |
| WalletConnect now | Needs a third-party project ID. Can be added later as a connector |

## Consequences

- Mobile users need a wallet with an in-app browser.
- The app builds and maintains the connect, network and error states.
