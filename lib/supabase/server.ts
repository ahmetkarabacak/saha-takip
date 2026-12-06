import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from '@/lib/database.types';

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component icinden cagrildiginda cookie yazilamaz; middleware tazeliyor.
          }
        },
      },
    }
  );
}

/** Oturum acmis kullanicinin profili (rol + firma) */
export async function getSessionProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*, organizations(*)')
    .eq('id', user.id)
    .single();

  // Pasife alınmış kullanıcı (işten çıkan personel) sisteme giremez
  if (!profile || !profile.is_active) return null;

  // Askıya alınmış veya deneme süresi biten firmanın çalışanı içeri giremez
  const org = profile.organizations as { subscription_status?: string; trial_ends_at?: string } | null;
  const trialExpired =
    org?.subscription_status === 'trial' && org.trial_ends_at && new Date(org.trial_ends_at) < new Date();
  if (org?.subscription_status === 'suspended' || org?.subscription_status === 'cancelled' || trialExpired) {
    return null;
  }

  const { data: technician } = await supabase
    .from('technicians')
    .select('id, full_name, status, skills, brands, vehicle_plate')
    .eq('profile_id', user.id)
    .maybeSingle();

  return { user, profile, technician };
}

/** Platform yöneticisi (yazılımı satan taraf) — hiçbir firmaya ait değildir */
export async function getPlatformAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from('platform_admins')
    .select('full_name')
    .eq('id', user.id)
    .maybeSingle();

  if (!data) return null;
  return { user, fullName: data.full_name };
}
