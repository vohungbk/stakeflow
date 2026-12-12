import type { ReactNode } from 'react';

/** The content column. It fills the workspace next to the sidebar on every page. */
export function MainContent({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="w-full min-w-0 px-4 pt-6 pb-28 lg:p-10">
      {children}
    </main>
  );
}
