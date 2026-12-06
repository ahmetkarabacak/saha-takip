import { redirect } from 'next/navigation';
import { getSessionProfile } from '@/lib/supabase/server';
import { AdminShell } from '@/components/admin/admin-shell';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionProfile();
  if (!session) redirect('/login');
  if (session.profile.role === 'technician') redirect('/t');

  const org = session.profile.organizations as { name?: string } | null;

  return (
    <AdminShell
      userName={session.profile.full_name || session.profile.email || 'Kullanıcı'}
      role={session.profile.role}
      orgName={org?.name ?? 'Firma'}
    >
      {children}
    </AdminShell>
  );
}
