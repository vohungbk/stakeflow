# Swap module

Read-only proxy of the [Uniswap API](https://developers.uniswap.org/docs/trading/swapping-api/faqs) for Ethereum Sepolia. It never signs or sends a transaction.

| Endpoint                        | Result                                        |
| ------------------------------- | --------------------------------------------- |
| `POST /api/v1/swap/quote`       | Exact-input quote for two registry assets     |
| `POST /api/v1/swap/approval`    | Spender to approve, checked against the proxy |
| `POST /api/v1/swap/transaction` | Unsigned swap transaction for a stored quote  |

- `UNISWAP_API_KEY` is required. Without it every endpoint answers `SWAP_UNAVAILABLE`.
- Proxy approval flow (`x-permit2-disabled`): a plain ERC-20 approval, no Permit2 signature.
- Quotes are kept in memory for the transaction step. Run one instance.
- Rate limit: 60 requests per minute and client. The provider limit is 6 per second and key.
