import { redirect } from 'next/navigation';
import { getPlatformAdmin, getSessionProfile } from '@/lib/supabase/server';
import { PlatformShell } from '@/components/platform/platform-shell';

export const dynamic = 'force-dynamic';

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const platformAdmin = await getPlatformAdmin();

  if (!platformAdmin) {
    // Oturum açmış ama platform admini değilse kendi paneline gönder,
    // hiç oturum yoksa girişe.
    const session = await getSessionProfile();
    if (session) redirect(session.profile.role === 'technician' ? '/t' : '/admin');
    redirect('/login');
  }

  return <PlatformShell fullName={platformAdmin.fullName}>{children}</PlatformShell>;
}
