# Portfolio foundation (M5.1)

Wallet balances of the supported assets. Read-only.

## Decisions

- Balances are read in the browser with Wagmi and Viem, the same way as the staking reads. The
  backend has no wallet balance endpoint, so the RPC is not read twice.
- No backend change, no endpoint, no database table. The data is live on-chain state and needs no
  persistence. Add an API only when a use case needs data the chain cannot give (for example
  prices or history, M5.2 and later).
- The asset model (`types.ts`) stays in the web app until an endpoint needs it. Then move it to
  `@stakeflow/shared` with a Zod schema.

## Model

- Raw amounts are decimal strings (`rawBalance`). They are never a JavaScript number.
- `formattedBalance` is exact (`formatUnits`). Cut it only for display, with `formatTokenAmount`.
- Decimals, name and symbol of a token are read from its contract. Nothing assumes 18 decimals.
- Wallet and token addresses are checksummed. `id` uses the lowercase address.
- Token addresses come from the deployment record only (`sfSTK`, `sfRWD`).

## Reading

`usePortfolioAssets()` returns `state` (`disconnected`, `connecting`, `unsupported-network`,
`ready`) and one result per asset (`loading`, `error`, `ready`). A failed asset does not hide the
others. The account and chain are in the query keys, so a change cannot show old results.
Reads are cached for 30 seconds and refresh with `refetch()` or `useRefreshContractReads()`.

## Add a chain

Add it to the Wagmi config, then to `SUPPORTED_ASSETS` in `assets.ts`.
