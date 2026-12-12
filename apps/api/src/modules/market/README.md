# Market module

Public, read-only prices for registered assets. Schemas and types: `@stakeflow/shared` (`market.ts`). Build it first with `pnpm build`.

## Provider

CoinGecko, `GET /simple/price` (official API). Chosen because it works without a key, gives many coins in one request, has stable coin IDs and returns the provider update time (`last_updated_at`). The free plan needs attribution, so every response carries `meta.attribution`. A key (`COINGECKO_API_KEY`) is optional and server only.

## Endpoint

`GET /api/v1/market/prices?quote=USD&chainId=11155111&assets=11155111:native,...`

- `quote`: `USD` only (default).
- `chainId`: optional. A chain with no supported asset is rejected (`UNSUPPORTED_ASSET`).
- `assets`: optional, comma separated registry asset IDs, at most 50. An ID that is not in the registry is rejected (`UNSUPPORTED_ASSET`). Provider IDs and arbitrary addresses are never accepted.
- Unknown or repeated parameters are rejected (`INVALID_REQUEST`).

One entry per asset, in display order. An asset with no price does not fail the request.

| `status`      | Meaning                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------- |
| `available`   | Price from the provider, updated within `MARKET_STALE_AFTER_SECONDS`                          |
| `stale`       | Last known price, older than that. `freshness` is `stale`                                     |
| `unavailable` | No verified market listing (`reason: no-market-listing`). Not a zero price                    |
| `error`       | Listed, but no usable price (`rate-limited`, `timeout`, `provider-error`, `invalid-response`) |

`price` is a decimal string. `updatedAt` is the provider time. `retrievedAt` is when StakeFlow read it. `reason` is also set when an older cached price is served because a refresh failed.

## Mapping

`market-mapping.ts` links a registry asset ID to a CoinGecko coin ID. Only native ETH (`ethereum`) is mapped. `sfSTK` and `sfRWD` are Sepolia test tokens with no listing, so they stay `unavailable`. So does Sepolia test `USDC`, which has no value. Add a mapping only after the listing is verified by coin ID and, for a token, by contract address. Sepolia ETH has no market value: its price is the ETH reference price.

## Cache and limits

- In-process (`price-cache.ts`, replaceable through the `PRICE_CACHE` token). Entries younger than `MARKET_CACHE_TTL_SECONDS` are served without a provider call. Expired entries are kept as the fallback.
- Missing or expired coin IDs are read in one batch. Requests that miss together share one provider call per coin ID.
- Provider failure: the cached price is served with `reason`, and marked `stale` once its update time is older than the threshold. With no cache the asset is `error`.
- A 429 answer pauses provider calls for `Retry-After` (default 60 s, at most 1 h).
- Timeout: `MARKET_REQUEST_TIMEOUT_MS`. Redirects are not followed. The response body is size limited and validated.
