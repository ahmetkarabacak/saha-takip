'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/database.types';

type ActionResult = { ok: boolean; message: string };
type CustomerType = Database['public']['Tables']['customers']['Row']['customer_type'];

async function requireOrgId(supabase: Awaited<ReturnType<typeof createClient>>) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Oturum bulunamadı.');
  const { data: profile } = await supabase
    .from('profiles')
    .select('organization_id')
    .eq('id', user.id)
    .single();
  if (!profile?.organization_id) throw new Error('Firma bulunamadı.');
  return profile.organization_id;
}

function str(formData: FormData, key: string): string | null {
  const v = String(formData.get(key) ?? '').trim();
  return v || null;
}

/** Yeni müşteri ekler */
export async function createCustomer(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const name = str(formData, 'name');
  if (!name) return { ok: false, message: 'Müşteri adı zorunludur.' };

  let organizationId: string;
  try {
    organizationId = await requireOrgId(supabase);
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'Yetkisiz.' };
  }

  const { error } = await supabase.from('customers').insert({
    organization_id: organizationId,
    name,
    code: str(formData, 'code'),
    customer_type: (str(formData, 'customer_type') as CustomerType) ?? 'building_management',
    tax_office: str(formData, 'tax_office'),
    tax_number: str(formData, 'tax_number'),
    phone: str(formData, 'phone'),
    email: str(formData, 'email'),
    address: str(formData, 'address'),
    city: str(formData, 'city'),
    district: str(formData, 'district'),
    contact_name: str(formData, 'contact_name'),
    contact_phone: str(formData, 'contact_phone'),
    payment_term_days: Number(formData.get('payment_term_days')) || 30,
    notes: str(formData, 'notes'),
  });

  if (error) {
    return {
      ok: false,
      message: error.message.includes('duplicate') ? 'Bu müşteri kodu zaten kullanılıyor.' : error.message,
    };
  }

  revalidatePath('/admin/musteriler');
  return { ok: true, message: name + ' eklendi.' };
}

/** Müşteri bilgilerini günceller */
export async function updateCustomer(customerId: string, formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const name = str(formData, 'name');
  if (!name) return { ok: false, message: 'Müşteri adı zorunludur.' };

  const { error } = await supabase
    .from('customers')
    .update({
      name,
      code: str(formData, 'code'),
      customer_type: (str(formData, 'customer_type') as CustomerType) ?? 'building_management',
      tax_office: str(formData, 'tax_office'),
      tax_number: str(formData, 'tax_number'),
      phone: str(formData, 'phone'),
      email: str(formData, 'email'),
      address: str(formData, 'address'),
      city: str(formData, 'city'),
      district: str(formData, 'district'),
      contact_name: str(formData, 'contact_name'),
      contact_phone: str(formData, 'contact_phone'),
      payment_term_days: Number(formData.get('payment_term_days')) || 30,
      notes: str(formData, 'notes'),
    })
    .eq('id', customerId);

  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/musteriler');
  revalidatePath('/admin/musteriler/' + customerId);
  return { ok: true, message: 'Müşteri bilgileri güncellendi.' };
}

/** Müşteriyi pasife alır (silmez — geçmiş iş emirleri/faturalar referans veriyor) */
export async function deactivateCustomer(customerId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from('customers').update({ is_active: false }).eq('id', customerId);
  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/musteriler');
  return { ok: true, message: 'Müşteri pasife alındı.' };
}

export async function reactivateCustomer(customerId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from('customers').update({ is_active: true }).eq('id', customerId);
  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/musteriler');
  return { ok: true, message: 'Müşteri yeniden aktif edildi.' };
}

// ── BİNALAR ─────────────────────────────────────────────

/** Yeni bina ekler */
export async function createSite(customerId: string, formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const name = str(formData, 'name');
  const address = str(formData, 'address');
  if (!name) return { ok: false, message: 'Bina adı zorunludur.' };
  if (!address) return { ok: false, message: 'Adres zorunludur.' };

  const lat = Number(formData.get('lat'));
  const lng = Number(formData.get('lng'));
  const hasLocation = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);

  const { error } = await supabase.rpc('create_site', {
    p_customer_id: customerId,
    p_name: name,
    p_address: address,
    p_city: str(formData, 'city') ?? undefined,
    p_district: str(formData, 'district') ?? undefined,
    p_postal_code: str(formData, 'postal_code') ?? undefined,
    p_lat: hasLocation ? lat : undefined,
    p_lng: hasLocation ? lng : undefined,
    p_building_type: str(formData, 'building_type') ?? undefined,
    p_floor_count: formData.get('floor_count') ? Number(formData.get('floor_count')) : undefined,
    p_entrance_code: str(formData, 'entrance_code') ?? undefined,
    p_key_note: str(formData, 'key_note') ?? undefined,
    p_parking_note: str(formData, 'parking_note') ?? undefined,
    p_access_note: str(formData, 'access_note') ?? undefined,
    p_contact_name: str(formData, 'contact_name') ?? undefined,
    p_contact_phone: str(formData, 'contact_phone') ?? undefined,
  });

  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/musteriler/' + customerId);
  return { ok: true, message: name + ' eklendi.' };
}

/** Bina bilgilerini günceller */
export async function updateSite(siteId: string, customerId: string, formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const name = str(formData, 'name');
  const address = str(formData, 'address');
  if (!name) return { ok: false, message: 'Bina adı zorunludur.' };
  if (!address) return { ok: false, message: 'Adres zorunludur.' };

  const lat = Number(formData.get('lat'));
  const lng = Number(formData.get('lng'));
  const hasLocation = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);

  const { error } = await supabase.rpc('update_site', {
    p_site_id: siteId,
    p_name: name,
    p_address: address,
    p_city: str(formData, 'city') ?? undefined,
    p_district: str(formData, 'district') ?? undefined,
    p_postal_code: str(formData, 'postal_code') ?? undefined,
    p_lat: hasLocation ? lat : undefined,
    p_lng: hasLocation ? lng : undefined,
    p_building_type: str(formData, 'building_type') ?? undefined,
    p_floor_count: formData.get('floor_count') ? Number(formData.get('floor_count')) : undefined,
    p_entrance_code: str(formData, 'entrance_code') ?? undefined,
    p_key_note: str(formData, 'key_note') ?? undefined,
    p_parking_note: str(formData, 'parking_note') ?? undefined,
    p_access_note: str(formData, 'access_note') ?? undefined,
    p_contact_name: str(formData, 'contact_name') ?? undefined,
    p_contact_phone: str(formData, 'contact_phone') ?? undefined,
  });

  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/musteriler/' + customerId);
  return { ok: true, message: 'Bina bilgileri güncellendi.' };
}

export async function deactivateSite(siteId: string, customerId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from('sites').update({ is_active: false }).eq('id', siteId);
  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/musteriler/' + customerId);
  return { ok: true, message: 'Bina pasife alındı.' };
}
