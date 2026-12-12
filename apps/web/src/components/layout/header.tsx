import { WalletMenu } from '@/features/wallet/wallet-menu';
import { Breadcrumb } from './breadcrumb';
import { Logo } from './logo';
import { NetworkStatus } from './network-indicator';

export function Header() {
  return (
    <header className="bg-card sticky top-0 z-40 border-b">
      <div className="flex min-h-19 flex-wrap items-center justify-between gap-x-2 gap-y-1 px-4 py-2 lg:gap-3 lg:px-10 lg:py-3">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="hidden lg:mr-auto lg:block">
          <Breadcrumb />
        </div>
        <div className="lg:order-last">
          {/* The narrowest phones keep the wallet on the logo row with smaller text. */}
          <WalletMenu className="max-[359px]:gap-1 max-[359px]:px-1.5 max-[359px]:*:aria-hidden:size-4 max-[359px]:text-xs max-[359px]:has-[>svg]:px-2" />
        </div>
        <div className="flex w-full items-center justify-between gap-2 lg:w-auto">
          <NetworkStatus />
          <span className="text-muted-foreground text-xs font-medium tracking-wide whitespace-nowrap uppercase lg:hidden">
            Testnet only
          </span>
        </div>
      </div>
    </header>
  );
}
