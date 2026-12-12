# Portfolio history (M5.6)

Hourly valuation snapshots of tracked wallets, and the API behind the performance chart. History
starts when a wallet is tracked. There is no backfill, and no value is estimated or interpolated.

## Enable

Set `HISTORY_ENABLED=true` and `SEPOLIA_RPC_URL`, and apply the migrations. Run exactly one
instance with it enabled. `HISTORY_INTERVAL_SECONDS` defaults to 3600.

## Tracking

A wallet is tracked after `POST /api/v1/portfolio/wallets` (the "Start tracking" button of the
Portfolio page). No signature and no key: balances are public. So anyone can register any address.
Limits: 10 registrations a minute per client address, and `HISTORY_MAX_WALLETS` (100) in total.
There is no way to stop tracking through the API. Remove the row from `tracked_wallets`.

## Collection

- A loop checks every 30 s for due wallets. A registration wakes it, so the first snapshot is
  immediate.
- One snapshot per wallet, chain and interval (UTC). The unique key makes it idempotent.
- Balances are read at one block. Prices and the valuation are the same code as the dashboard.
- An unreadable balance stores nothing. A listed asset without a price is retried, and on the last
  try it is stored as unpriced. Three tries per interval (30 s and 60 s apart).
- `lastError` and `failedAttempts` of `tracked_wallets` show the last failure.
- A missed interval stays empty. Snapshots are never updated.
- Times are UTC instants. This module has its own database connection with a UTC session.

## Endpoints

`GET /api/v1/portfolio/history?wallet=0x...&chainId=11155111&range=1D|1W|1M|1Y|ALL`

| Range | Window           | At most one point per                                        |
| ----- | ---------------- | ------------------------------------------------------------ |
| `1D`  | 24 hours         | 1 hour                                                       |
| `1W`  | 7 days           | 1 hour                                                       |
| `1M`  | 30 days          | 6 hours                                                      |
| `1Y`  | 365 days         | 1 day                                                        |
| `ALL` | From first point | 1 hour, 6 hours, 1 day, 7 days or 30 days (up to 400 points) |

A point is the last stored snapshot of its bucket, never an average. A bucket is never finer than
the collection interval. `meta.resolutionSeconds` tells the client where a gap is.

`totalValueUsd` is a decimal string and includes stale prices (see `staleValueUsd`, `freshness`).
It is null when no asset with a balance had a price. `completeness` is `partial` when a balance has
no price, which is always so for a wallet that holds `sfSTK` or `sfRWD`.

`POST /api/v1/portfolio/wallets` with `{"wallet":"0x...","chainId":11155111}` returns
`{"data":{"wallet","chainId","trackedSince"}}`.

Errors: `INVALID_REQUEST`, `UNSUPPORTED_CHAIN` (400), `RATE_LIMITED` (429),
`TRACKING_UNAVAILABLE`, `TRACKING_LIMIT_REACHED` (503).
