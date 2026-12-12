# Transactions module

Public history over the staking events and swaps the indexer stored. Sepolia only. Schemas and types: `@stakeflow/shared` (`packages/shared`). Build it first with `pnpm build`.

## Endpoints

| Method and path                   | Result                                    |
| --------------------------------- | ----------------------------------------- |
| `GET /api/v1/transactions`        | Transactions of one wallet, newest first  |
| `GET /api/v1/transactions/:hash`  | One transaction with all supported events |
| `POST /api/v1/transactions/swaps` | Register a submitted swap                 |

The `POST` body is `{ chainId, hash, wallet, tokenOut }`. It is idempotent. Errors: 404 `TRANSACTION_NOT_FOUND` (retry), 422 `NOT_A_SWAP`, 503 `CHAIN_UNAVAILABLE`.

Indexer progress and delay: `GET /health/indexer`.

## List parameters

| Name        | Required | Rule                                                                              |
| ----------- | -------- | --------------------------------------------------------------------------------- |
| `wallet`    | Yes      | Address. Lower case, or mixed case with a valid checksum                          |
| `page`      | No       | Whole number, 1 to 10000. Default 1                                               |
| `limit`     | No       | Whole number, 1 to 100. Default 20                                                |
| `category`  | No       | `staking` (default), `trading` or `all`                                           |
| `type`      | No       | `stake`, `unstake`, `claim_rewards`, `fund_rewards`, `pause`, `unpause` or `swap` |
| `status`    | No       | `pending`, `confirmed`, `finalized`, `failed` or `success`                        |
| `token`     | No       | Registry asset ID                                                                 |
| `search`    | No       | Token symbol, or a hash from its start                                            |
| `since`     | No       | ISO 8601 time, inclusive                                                          |
| `chainId`   | No       | `11155111` only                                                                   |
| `fromBlock` | No       | Whole number, inclusive                                                           |
| `toBlock`   | No       | Whole number, inclusive. Not lower than `fromBlock`                               |

Unknown or repeated parameters are rejected. A client cannot choose a contract or chain.

The list also returns `summary`: `total`, `successful` and `pending` of all activity of the wallet.

A swap has `type: "swap"`, empty `events` and a `swap` object with the assets, amounts in base units, fee in wei, `from` and `to`. While pending, `blockNumber` is `null` and `blockTimestamp` is the submission time.

## Transaction types

| Type            | Contract event   | `token`   | `walletAddress`    |
| --------------- | ---------------- | --------- | ------------------ |
| `stake`         | `Staked`         | `staking` | Staker             |
| `unstake`       | `Unstaked`       | `staking` | Staker             |
| `claim_rewards` | `RewardsClaimed` | `reward`  | Staker             |
| `fund_rewards`  | `RewardsFunded`  | `reward`  | Owner who funded   |
| `pause`         | `Paused`         | `null`    | Owner who paused   |
| `unpause`       | `Unpaused`       | `null`    | Owner who unpaused |

- The list returns only events whose actor is the requested wallet (decision D10, option a). Admin events appear for the owner only.
- The mapping is in `transaction-classifier.ts`. A new indexed event does not compile without an entry.

## Fields

- `amount` is raw token units as a decimal string, or `null`. The API holds no decimals or symbol. Read them from the token contract.
- `blockNumber` is a decimal string. `blockTimestamp` is ISO 8601 UTC.
- `status`: `confirmed` is at least `INDEXER_CONFIRMATIONS` blocks deep. `finalized` is at or below the finalized block. `pending` and `failed` exist for swaps only.
- `type` and `walletAddress` of a transaction come from its first event, or from its first event of the requested `type`.
- `events` holds, in log order, the events of the requested wallet (list) or of every wallet (detail).
- Addresses and hashes are lower case.

## Pagination

Page based. A transaction counts once, however many events it has. Order: block number, then transaction index, newest first. A page after the last one returns an empty `data`. New transactions shift the offsets, so a row can repeat on the next page. Remove repeats by `hash`.

## Reorganizations

The indexer deletes the rows of replaced blocks, so the API returns only stored rows. A `confirmed` row can still disappear until the indexer detects a reorganization. With the indexer disabled or halted, nothing is detected.

## Errors

| Status | `code`                  | When                                              |
| ------ | ----------------------- | ------------------------------------------------- |
| 400    | `INVALID_REQUEST`       | Invalid parameter or hash. Has `details`          |
| 404    | `TRANSACTION_NOT_FOUND` | No supported event of the contract has it         |
| 500    | `INTERNAL_ERROR`        | Unexpected error, such as an unreachable database |

## Examples (sample data, not real transactions)

```bash
curl "http://localhost:3001/api/v1/transactions?wallet=0x1111111111111111111111111111111111111111&type=stake&limit=1"
```

```json
{
  "data": [
    {
      "hash": "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "type": "stake",
      "walletAddress": "0x1111111111111111111111111111111111111111",
      "blockNumber": "12320000",
      "blockTimestamp": "2026-12-01T10:00:00.000Z",
      "transactionIndex": 4,
      "status": "finalized",
      "contractAddress": "0xc6174b93e97819333ec37d71cb767aeb0fa21489",
      "events": [
        {
          "type": "stake",
          "eventName": "Staked",
          "logIndex": 9,
          "walletAddress": "0x1111111111111111111111111111111111111111",
          "amount": "1000000000000000000",
          "token": "staking"
        }
      ]
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 1,
    "total": 2,
    "totalPages": 2,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

`GET /api/v1/transactions/:hash` returns `{ "data": <transaction> }` with the same fields.

```json
{
  "code": "INVALID_REQUEST",
  "message": "The request is not valid.",
  "details": [{ "field": "wallet", "message": "Invalid address or checksum" }]
}
```
