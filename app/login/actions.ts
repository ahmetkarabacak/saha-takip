'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!email || !password) {
    return { error: 'E-posta ve şifre zorunludur.' };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: 'Giriş başarısız: e-posta veya şifre hatalı.' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let target = '/admin';
  if (user) {
    // Platform yöneticisi hiçbir firmaya ait değildir, doğrudan kendi paneline gider
    const { data: platformAdmin } = await supabase
      .from('platform_admins')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    if (platformAdmin) {
      revalidatePath('/', 'layout');
      redirect('/platform');
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, is_active, organizations(subscription_status, trial_ends_at)')
      .eq('id', user.id)
      .single();

    // Hesabı kapatılmış personelin oturumunu hemen sonlandır
    if (!profile || !profile.is_active) {
      await supabase.auth.signOut();
      return { error: 'Hesabınız kapatılmış. Firma yöneticinizle görüşün.' };
    }

    const org = profile.organizations as { subscription_status?: string; trial_ends_at?: string } | null;
    const trialExpired =
      org?.subscription_status === 'trial' && org.trial_ends_at && new Date(org.trial_ends_at) < new Date();

    if (org?.subscription_status === 'suspended' || org?.subscription_status === 'cancelled' || trialExpired) {
      await supabase.auth.signOut();
      return {
        error:
          org.subscription_status === 'suspended' || org.subscription_status === 'cancelled'
            ? 'Firmanızın aboneliği askıya alınmış. Yöneticinizle görüşün.'
            : 'Deneme süreniz sona erdi. Aboneliğinizi etkinleştirmek için bizimle iletişime geçin.',
      };
    }

    if (profile.role === 'technician') target = '/t';
  }

  revalidatePath('/', 'layout');
  redirect(target);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/login');
}
