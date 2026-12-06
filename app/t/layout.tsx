import { redirect } from 'next/navigation';
import { getSessionProfile } from '@/lib/supabase/server';
import { TechShell } from '@/components/tech/tech-shell';

export const dynamic = 'force-dynamic';

export default async function TechLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionProfile();
  if (!session) redirect('/login');

  return (
    <TechShell
      technicianId={session.technician?.id ?? null}
      technicianName={session.technician?.full_name ?? session.profile.full_name ?? 'Teknisyen'}
      organizationId={session.profile.organization_id ?? ''}
    >
      {children}
    </TechShell>
  );
}
