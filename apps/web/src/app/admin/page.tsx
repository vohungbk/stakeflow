import type { Metadata } from 'next';
import { PageHeader } from '@/components/page-header';
import { AdminPoolOverview } from '@/features/admin/admin-pool-overview';
import { WalletAdminAccess } from '@/features/admin/wallet-admin-access';
import { NETWORK_NAME, POOL_NAME } from '@/lib/constants';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Admin',
  description: `Owner controls for the ${POOL_NAME} on ${NETWORK_NAME}.`,
  path: '/admin',
  index: false,
});

export default function AdminPage() {
  return (
    <>
      <PageHeader title="Admin" description={`Manage the ${POOL_NAME} on ${NETWORK_NAME}.`} />
      <div className="flex flex-col gap-4 lg:gap-6">
        <AdminPoolOverview />
        <WalletAdminAccess />
      </div>
    </>
  );
}
