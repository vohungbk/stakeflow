import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { AdminAccessView } from '@/features/admin/admin-access';
import { AdminPoolOverview } from '@/features/admin/admin-pool-overview';
import { NETWORK_NAME, POOL_NAME } from '@/lib/constants';

export const metadata: Metadata = { title: 'Admin' };

export default function AdminPage() {
  return (
    <>
      <PageHeader title="Admin" description={`Manage the ${POOL_NAME} on ${NETWORK_NAME}.`} />
      <div className="flex flex-col gap-6">
        <AdminPoolOverview />
        {/* No wallet integration exists yet, so the wallet is always disconnected. */}
        <AdminAccessView access={{ status: 'disconnected' }} />
      </div>
    </>
  );
}
