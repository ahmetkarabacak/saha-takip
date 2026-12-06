'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export type ActionResult = { ok: boolean; message: string };
export type CreateOrgResult =
  | { ok: true; code: string; expiresAt: string; orgName: string }
  | { ok: false; message: string };

/** Yeni müşteri firma açar + ilk yönetici davetini oluşturur */
export async function createOrganization(formData: FormData): Promise<CreateOrgResult> {
  const supabase = await createClient();

  const name = String(formData.get('name') ?? '').trim();
  const ownerName = String(formData.get('owner_name') ?? '').trim();
  if (!name) return { ok: false, message: 'Firma adı zorunludur.' };
  if (!ownerName) return { ok: false, message: 'Yetkili adı zorunludur.' };

  const { data, error } = await supabase.rpc('platform_create_organization', {
    p_name: name,
    p_owner_name: ownerName,
    p_owner_email: String(formData.get('owner_email') ?? '') || undefined,
    p_owner_phone: String(formData.get('owner_phone') ?? '') || undefined,
    p_tax_number: String(formData.get('tax_number') ?? '') || undefined,
    p_phone: String(formData.get('phone') ?? '') || undefined,
    p_email: String(formData.get('email') ?? '') || undefined,
    p_address: String(formData.get('address') ?? '') || undefined,
  });

  if (error) return { ok: false, message: error.message };
  const row = data?.[0];
  if (!row) return { ok: false, message: 'Firma oluşturulamadı.' };

  revalidatePath('/platform');
  return { ok: true, code: row.invitation_code, expiresAt: row.expires_at, orgName: name };
}

/** Firmanın aboneliğini askıya alır / etkinleştirir / iptal eder */
export async function setSubscription(
  orgId: string,
  status: 'trial' | 'active' | 'suspended' | 'cancelled'
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('platform_set_subscription', {
    p_org_id: orgId,
    p_status: status,
  });
  if (error) return { ok: false, message: error.message };

  revalidatePath('/platform');
  const labels: Record<string, string> = {
    trial: 'Deneme moduna alındı.',
    active: 'Abonelik etkinleştirildi.',
    suspended: 'Firma askıya alındı — çalışanları giriş yapamaz.',
    cancelled: 'Abonelik iptal edildi.',
  };
  return { ok: true, message: labels[status] };
}

/** Deneme süresini uzatır (gün olarak) */
export async function extendTrial(orgId: string, days: number): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('platform_extend_trial', {
    p_org_id: orgId,
    p_days: days,
  });
  if (error) return { ok: false, message: error.message };

  revalidatePath('/platform');
  const date = data ? new Date(data as unknown as string).toLocaleDateString('tr-TR') : '';
  return { ok: true, message: `Deneme süresi ${date} tarihine uzatıldı.` };
}

/** Kurumsal özel fiyat planı tanımlar */
export async function updatePlan(
  orgId: string,
  basePriceMonthly: number,
  includedTechnicians: number,
  pricePerExtraTechnician: number
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('platform_update_plan', {
    p_org_id: orgId,
    p_base_price_monthly: basePriceMonthly,
    p_included_technicians: includedTechnicians,
    p_price_per_extra_technician: pricePerExtraTechnician,
  });
  if (error) return { ok: false, message: error.message };

  revalidatePath('/platform');
  return { ok: true, message: 'Fiyat planı güncellendi.' };
}

/** Firmayı kalıcı olarak siler — tüm iş emri, müşteri, teknisyen verisi cascade ile gider */
export async function deleteOrganization(orgId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from('organizations').delete().eq('id', orgId);
  if (error) return { ok: false, message: error.message };

  revalidatePath('/platform');
  return { ok: true, message: 'Firma kalıcı olarak silindi.' };
}

/** Sahip daveti hiç tamamlanmadıysa (bağlantı kaybolduysa) yenisini üretir */
export async function resendOwnerInvite(orgId: string): Promise<CreateOrgResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('platform_resend_owner_invite', {
    p_org_id: orgId,
  });
  if (error) return { ok: false, message: error.message };
  const row = data?.[0];
  if (!row) return { ok: false, message: 'Davet üretilemedi.' };

  revalidatePath('/platform');
  return { ok: true, code: row.invitation_code, expiresAt: row.expires_at, orgName: '' };
}
