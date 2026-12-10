import type { ReactNode } from 'react';
import { Header } from './header';
import { MobileNav, SidebarNav } from './navigation';
import { Logo } from './logo';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[14.5rem_minmax(0,1fr)]">
      <a
        href="#main"
        className="bg-action text-action-foreground sr-only z-50 rounded-md px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <aside className="bg-card sticky top-0 hidden h-dvh flex-col gap-8 overflow-y-auto border-r px-4 py-6 lg:flex">
        <div className="px-2">
          <Logo />
        </div>
        <SidebarNav />
        <div className="mt-auto flex flex-col gap-2 border-t px-2 pt-4">
          <p className="text-selected-foreground text-xs font-medium tracking-wide uppercase">
            Testnet environment
          </p>
          <p className="text-muted-foreground text-xs">Sepolia assets are for testing.</p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col">
        <Header />
        <main id="main" className="mx-auto w-full max-w-[75.5rem] p-4 pb-28 lg:p-10">
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
