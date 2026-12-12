import deployment from '@stakeflow/contracts/deployments/11155111.json' with { type: 'json' };
import {
  assetId,
  createSupportedAssetRegistry,
  SWAP_CHAIN_ID,
  SWAP_PROXY_ADDRESS,
  SWAP_ROUTER_ADDRESS,
  type SupportedAsset,
} from '@stakeflow/shared';
import { decodeFunctionData, parseAbi, parseEventLogs, toFunctionSelector, type Log } from 'viem';

/**
 * Recognizes swaps of the Phase 7 integration (Uniswap API, proxy approval flow) from the
 * transaction and its receipt. The proxy emits no event of its own, so a swap is a call to the
 * proxy, or to the router for a native input, plus the token movements it caused.
 */

const PROXY = SWAP_PROXY_ADDRESS.toLowerCase();
const ROUTER = SWAP_ROUTER_ADDRESS.toLowerCase();
export const SWAP_TARGETS = [ROUTER, PROXY] as `0x${string}`[];

/** Emitter of the ERC-20 style `Transfer` log of a native transfer (EIP-7708). */
export const NATIVE_LOG_ADDRESS = '0xfffffffffffffffffffffffffffffffffffffffe';
/** WETH9 on Sepolia. The router unwraps it for a native output. */
const WETH = '0xfff9976782d46cc05630d1f6ebab18b2324d6b14';

const proxyAbi = parseAbi([
  'function execute(address router, address token, uint256 amount, bytes commands, bytes[] inputs, uint256 deadline)',
]);
const PROXY_SELECTOR = toFunctionSelector(proxyAbi[0]);
const ROUTER_SELECTORS = [
  toFunctionSelector('function execute(bytes, bytes[], uint256)'),
  toFunctionSelector('function execute(bytes, bytes[])'),
];

const eventAbi = parseAbi([
  'event Transfer(address indexed from, address indexed to, uint256 value)',
  'event Withdrawal(address indexed src, uint256 wad)',
]);

export const NATIVE_ASSET_ID = assetId(SWAP_CHAIN_ID, null);

/** The same registry as the swap module and the web app. */
export const ASSETS: readonly SupportedAsset[] = createSupportedAssetRegistry({
  stakingToken: deployment.contracts.stakingToken.address,
  rewardToken: deployment.contracts.rewardToken.address,
});

export const TOKEN_ADDRESSES = ASSETS.flatMap((asset) =>
  asset.contractAddress ? [asset.contractAddress.toLowerCase() as `0x${string}`] : [],
);

function tokenId(address: string): string | undefined {
  const id = assetId(SWAP_CHAIN_ID, address);
  return ASSETS.some((asset) => asset.id === id) ? id : undefined;
}

export interface SwapTx {
  from: string;
  to: string | null;
  input: `0x${string}`;
  value: bigint;
}

export interface SwapCall {
  /** Sent straight to the proxy or router, not wrapped by a smart account. */
  direct: boolean;
  tokenIn: string;
  /** Null when the calldata does not tell. */
  amountIn: bigint | null;
}

/** The arguments of a proxy call that starts at `data`. Null when it is not one. */
function proxyArgs(data: `0x${string}`): { tokenIn: string; amountIn: bigint } | null {
  try {
    const { args } = decodeFunctionData({ abi: proxyAbi, data });
    const [router, token, amount] = args;
    const tokenIn = tokenId(token);
    return router.toLowerCase() === ROUTER && tokenIn ? { tokenIn, amountIn: amount } : null;
  } catch {
    return null;
  }
}

/**
 * Whether the transaction calls the swap integration for this wallet. A smart account (EIP-7702)
 * can wrap the call, so the target and selector are then searched in the calldata. An approval
 * names the proxy too, but has no `execute` call.
 */
export function identifySwap(tx: SwapTx, wallet: string): SwapCall | null {
  const to = tx.to?.toLowerCase() ?? null;
  const own = tx.from.toLowerCase() === wallet;
  const input = tx.input.toLowerCase() as `0x${string}`;
  const native = (amountIn: bigint | null) => ({ tokenIn: NATIVE_ASSET_ID, amountIn });

  if (to === PROXY) {
    const args = own && input.startsWith(PROXY_SELECTOR) ? proxyArgs(input) : null;
    return args && { direct: true, ...args };
  }
  if (to === ROUTER) {
    const execute = ROUTER_SELECTORS.some((selector) => input.startsWith(selector));
    return own && execute && tx.value > 0n ? { direct: true, ...native(tx.value) } : null;
  }

  if (!own && !input.includes(wallet.slice(2))) return null;
  if (input.includes(PROXY.slice(2))) {
    for (let at = input.indexOf(PROXY_SELECTOR.slice(2), 2); at > 0;) {
      const args = proxyArgs(`0x${input.slice(at)}`);
      if (args) return { direct: false, ...args };
      at = input.indexOf(PROXY_SELECTOR.slice(2), at + 1);
    }
  }
  const routerCall =
    input.includes(ROUTER.slice(2)) &&
    ROUTER_SELECTORS.some((selector) => input.includes(selector.slice(2)));
  return routerCall ? { direct: false, ...native(null) } : null;
}

export interface SwapAmounts {
  tokenIn: string;
  amountIn: bigint;
  /** Null when the logs do not tell. It is never estimated. */
  tokenOut: string | null;
  amountOut: bigint | null;
}

/** What moved in a successful swap. Null when the input of the wallet did not move. */
export function readSwapLogs(
  call: SwapCall,
  tx: SwapTx,
  logs: Log[],
  wallet: string,
): SwapAmounts | null {
  const events = parseEventLogs({ abi: eventAbi, logs });
  const transfers = events.flatMap((log) =>
    log.eventName === 'Transfer'
      ? [
          {
            token: log.address.toLowerCase(),
            from: log.args.from.toLowerCase(),
            to: log.args.to.toLowerCase(),
            value: log.args.value,
          },
        ]
      : [],
  );
  const sum = (items: { value: bigint }[]) => items.reduce((total, item) => total + item.value, 0n);
  const paid = transfers.filter(
    (item) => item.from === wallet && SWAP_TARGETS.includes(item.to as `0x${string}`),
  );
  const received = transfers.filter((item) => item.to === wallet && item.from !== wallet);

  let tokenIn: string;
  let amountIn: bigint;
  const erc20In = paid.find((item) => tokenId(item.token));
  if (erc20In) {
    tokenIn = tokenId(erc20In.token) as string;
    amountIn = sum(paid.filter((item) => item.token === erc20In.token));
  } else {
    tokenIn = NATIVE_ASSET_ID;
    amountIn =
      call.direct && tx.value > 0n
        ? tx.value
        : sum(paid.filter((item) => item.token === NATIVE_LOG_ADDRESS));
  }
  if (amountIn === 0n) return null;

  const erc20Out = received.find((item) => {
    const id = tokenId(item.token);
    return id !== undefined && id !== tokenIn;
  });
  if (erc20Out) {
    return {
      tokenIn,
      amountIn,
      tokenOut: tokenId(erc20Out.token) as string,
      amountOut: sum(received.filter((item) => item.token === erc20Out.token)),
    };
  }

  if (tokenIn !== NATIVE_ASSET_ID) {
    let amountOut = sum(received.filter((item) => item.token === NATIVE_LOG_ADDRESS));
    // Before EIP-7708 a native transfer has no log. The router unwraps WETH to pay it.
    if (amountOut === 0n) {
      amountOut = sum(
        events.flatMap((log) =>
          log.eventName === 'Withdrawal' &&
          log.address.toLowerCase() === WETH &&
          log.args.src.toLowerCase() === ROUTER
            ? [{ value: log.args.wad }]
            : [],
        ),
      );
    }
    if (amountOut > 0n) return { tokenIn, amountIn, tokenOut: NATIVE_ASSET_ID, amountOut };
  }

  return { tokenIn, amountIn, tokenOut: null, amountOut: null };
}
