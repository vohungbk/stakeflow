# Portfolio foundation (M5.1)

Wallet balances of the supported assets. Read-only.

## Decisions

- Balances are read in the browser with Wagmi and Viem, the same way as the staking reads. The
  backend has no wallet balance endpoint, so the RPC is not read twice.
- No backend change, no endpoint, no database table. The data is live on-chain state and needs no
  persistence. Add an API only when a use case needs data the chain cannot give (for example
  prices or history, M5.2 and later).
- The asset model moved to `@stakeflow/shared` (`src/portfolio/`) in M5.6, when the API started
  to take history snapshots.

## Model

- Raw amounts are decimal strings (`rawBalance`). They are never a JavaScript number.
- `formattedBalance` is exact (`formatUnits`). Cut it only for display, with `formatTokenAmount`.
- Decimals, name and symbol of a token are read from its contract. Nothing assumes 18 decimals.
- Wallet and token addresses are checksummed. `id` uses the lowercase address.
- `sfSTK` and `sfRWD` addresses come from the deployment record. Sepolia test `USDC` uses the
  address published by Circle.

## Reading

`usePortfolioAssets()` returns `state` (`disconnected`, `connecting`, `unsupported-network`,
`ready`) and one result per asset (`loading`, `error`, `ready`). A failed asset does not hide the
others. The account and chain are in the query keys, so a change cannot show old results.
Reads are cached for 30 seconds and refresh with `refetch()` or `useRefreshContractReads()`.

## Add a chain

Add it to the Wagmi config, then to `SUPPORTED_ASSETS` in `assets.ts`.

# Supported Assets Registry (M5.2)

- The registry is static and code-managed in `@stakeflow/shared` (`assets.ts`), so the web app and
  the API (M5.3) use the same one. `assets.ts` here builds it with the deployment record and
  validates it at load (zod). It rejects invalid entries, duplicate ids and duplicate token addresses per chain.
- Native metadata comes from the Viem chain definition. StakeFlow token addresses come from the
  deployment record, and third party addresses from their issuer. Token name, symbol and decimals are configured and compared with the contract.
- `metadata.ts` compares contract metadata with the registry: `verified`, `mismatch` or
  `unavailable`. The registry stays canonical. If the contract decimals are not confirmed, the
  balance is not shown (`error`, reason `decimals-unverified`), because it could be misformatted.
- Only registered assets are read. An address that is not in the registry is not supported.
- No logo is set (no verified source). Use `assetFallbackLabel` for a text icon.
- API: the registry moved to `@stakeflow/shared` in M5.3, when the Market module needed it. The
  entries and schema exist once.

# Portfolio valuation (M5.4)

`usePortfolioValuation()` returns the USD valuation of the connected wallet. Pure logic and types
are in `packages/shared/src/portfolio/`. M5.6 history snapshots use the same code in the API.

## Decision: aggregation in the web app, no new endpoint

Balances are read in the browser (M5.1) and the API has no wallet balance endpoint. A
`GET /api/v1/portfolio/:walletAddress` would force the API to read the RPC again, only to sum
numbers the browser already has. So the valuation combines the existing balance hook with the
existing `GET /api/v1/market/prices`. Nothing is duplicated, there is no new RPC load, and the API
stays read-only. Add an endpoint only when a consumer cannot run in the browser (for example
history or notifications), and move the model and `valuation.ts` to `@stakeflow/shared` then.

## Precision

- Raw balances stay `bigint` (strings in the model). Prices are decimal strings.
- `valuation.ts` multiplies `bigint x price coefficient` and tracks the scale (`decimal.ts`). Sums
  align scales exactly. Nothing is rounded and no JavaScript number is used.
- Output is a canonical decimal string. Cut it for display only, with `formatUsd`.

## Status of an asset

| `status`   | Meaning                                                        | In the total              |
| ---------- | -------------------------------------------------------------- | ------------------------- |
| `valued`   | Balance and a fresh price                                      | `totalValuedUsd`          |
| `stale`    | Price older than 15 min (or marked stale by the API)           | `staleValueUsd` only      |
| `unpriced` | Balance read, no reliable price (ETH reference only is priced) | No. Never counted as zero |
| `error`    | Balance could not be read                                      | No. Not a zero balance    |

- `totalValuedUsd` has fresh prices only. `provisionalTotalUsd` adds stale ones. Show it as stale
  when `freshness` is `stale` or `partially-stale`.
- `completeness`: `complete`, `partial` or `none`. A zero balance never makes it partial.
- sfSTK and sfRWD have no market listing, so they are `unpriced`. Their price is never inferred
  from ETH, a symbol or the staking token. A new mapping in the API makes them `valued` with no
  change here.
- Sepolia ETH has no market value. Its price is the ETH reference price (see the market README).
  Say so where the value is shown.
- Assets are keyed by registry ID (chain and address), so one asset counts once. `chains` keeps
  totals per chain.

## Caching

- Balances: React Query, 30 s, keyed by chain and account (M5.1). Prices: API memory cache 60 s
  and React Query 60 s, keyed by chain and asset list (M5.3). One request serves every consumer.
- The valuation is derived on render from those results. It is not stored, so it follows them: a
  refresh of either input updates it, and it cannot show another wallet or chain.
- A failed price refresh keeps the last prices. They turn stale after 15 min. A local timer
  re-checks age every 60 s. It makes no request.
- No new environment variable. The 15 min threshold equals the API default.
