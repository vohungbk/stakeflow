import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { UNAVAILABLE } from '@/lib/constants';
import { formatTokenAmount } from '@/lib/format';
import { formatUsd } from '../decimal';
import type { PortfolioValuation, PortfolioValuationAsset } from '../valuation-types';
import { AssetIcon } from './asset-icon';

/** The market API returns no 24h change, so it is never shown as a number. */
const CHANGE_UNAVAILABLE = UNAVAILABLE;

function balanceText(asset: PortfolioValuationAsset): string {
  if (asset.rawBalance === null) return UNAVAILABLE;
  return `${formatTokenAmount(BigInt(asset.rawBalance), asset.decimals)} ${asset.symbol}`;
}

function StatusNote({ asset }: { asset: PortfolioValuationAsset }) {
  if (asset.status === 'stale') return <Badge variant="warning">Stale</Badge>;
  if (asset.status === 'unpriced') {
    // A missing listing is permanent. A provider failure is temporary and says so.
    return asset.reason === 'no-market-listing' ? (
      <Badge variant="neutral">No market price</Badge>
    ) : (
      <Badge variant="warning">Price unavailable</Badge>
    );
  }
  if (asset.status === 'error') return <Badge variant="destructive">Balance unavailable</Badge>;
  return null;
}

function Price({ asset }: { asset: PortfolioValuationAsset }) {
  return asset.priceUsd ? <>{formatUsd(asset.priceUsd)}</> : <>{UNAVAILABLE}</>;
}

function Value({ asset }: { asset: PortfolioValuationAsset }) {
  return asset.valueUsd ? <>{formatUsd(asset.valueUsd)}</> : <>{UNAVAILABLE}</>;
}

function Identity({ asset }: { asset: PortfolioValuationAsset }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <AssetIcon symbol={asset.symbol} />
      <span className="font-semibold">{asset.symbol}</span>
      <span className="text-muted-foreground truncate">{asset.name}</span>
    </span>
  );
}

export function AssetsTable({ valuation }: { valuation: PortfolioValuation }) {
  const { assets } = valuation;

  return (
    <section aria-labelledby="assets-heading" className="bg-card rounded-xl border">
      <div className="flex items-center justify-between gap-2 px-6 py-4">
        <h2 id="assets-heading" className="text-lg font-semibold">
          Assets
        </h2>
        <p className="text-muted-foreground text-xs">
          {assets.length} {assets.length === 1 ? 'asset' : 'assets'}
        </p>
      </div>

      <div className="@container">
        <div className="hidden @3xl:block">
          <Table>
            <TableHeader className="bg-secondary">
              <TableRow>
                <TableHead className="px-6">Token</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">24h change</TableHead>
                <TableHead className="text-right">Wallet balance</TableHead>
                <TableHead className="px-6 text-right">USD value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {assets.map((asset) => (
                <TableRow key={asset.assetId} className="h-14">
                  <TableCell className="px-6">
                    <Identity asset={asset} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    <Price asset={asset} />
                  </TableCell>
                  <TableCell className="text-muted-foreground text-right text-sm">
                    {CHANGE_UNAVAILABLE}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{balanceText(asset)}</TableCell>
                  <TableCell className="px-6 text-right">
                    <span className="inline-flex items-center justify-end gap-2 tabular-nums">
                      <StatusNote asset={asset} />
                      <Value asset={asset} />
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <ul className="flex flex-col gap-3 px-4 pb-4 @3xl:hidden">
          {assets.map((asset) => (
            <li key={asset.assetId} className="flex flex-col gap-3 rounded-md border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Identity asset={asset} />
                <StatusNote asset={asset} />
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">Price</dt>
                <dd className="text-right tabular-nums">
                  <Price asset={asset} />
                </dd>
                <dt className="text-muted-foreground">24h change</dt>
                <dd className="text-muted-foreground text-right">{CHANGE_UNAVAILABLE}</dd>
                <dt className="text-muted-foreground">Wallet balance</dt>
                <dd className="text-right tabular-nums break-words">{balanceText(asset)}</dd>
                <dt className="text-muted-foreground">USD value</dt>
                <dd className="text-right font-semibold tabular-nums">
                  <Value asset={asset} />
                </dd>
              </dl>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
