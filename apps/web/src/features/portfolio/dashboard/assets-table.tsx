import { Badge } from '@/components/ui/badge';
import {
  formatUsd,
  type PortfolioValuation,
  type PortfolioValuationAsset,
} from '@stakeflow/shared';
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
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2 lg:px-6 lg:py-4">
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

        {/* The rows of the mobile design. The price sits under the value. */}
        <ul className="flex flex-col divide-y px-4 pb-2 @3xl:hidden">
          {assets.map((asset) => (
            <li key={asset.assetId} className="flex items-center gap-3 py-3">
              <AssetIcon symbol={asset.symbol} />
              <div className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                <p className="flex flex-wrap gap-x-2 text-sm font-semibold wrap-break-word">
                  <span>{asset.symbol}</span>
                  <span>{asset.name}</span>
                </p>
                <p className="text-muted-foreground text-xs tabular-nums wrap-anywhere">
                  {balanceText(asset)}
                </p>
                <StatusNote asset={asset} />
              </div>
              <div className="flex max-w-[40%] flex-col items-end text-right">
                <p className="font-semibold tabular-nums wrap-anywhere">
                  <Value asset={asset} />
                </p>
                {asset.priceUsd ? (
                  <p className="text-muted-foreground text-xs tabular-nums">
                    at <Price asset={asset} />
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
