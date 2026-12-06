import { redirect } from 'next/navigation';
import { getPlatformAdmin, getSessionProfile } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const platformAdmin = await getPlatformAdmin();
  if (platformAdmin) redirect('/platform');

  const session = await getSessionProfile();
  if (!session) redirect('/login');
  if (session.profile.role === 'technician') redirect('/t');
  redirect('/admin');
}
