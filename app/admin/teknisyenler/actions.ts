'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/database.types';

type UserRole = Database['public']['Enums']['user_role'];

export type InviteResult =
  | { ok: true; code: string; expiresAt: string; fullName: string }
  | { ok: false; message: string };

/** Personel ekler: teknisyen kaydı + araç stoğu + davet bağlantısı */
export async function createTechnicianInvite(formData: FormData): Promise<InviteResult> {
  const supabase = await createClient();

  const fullName = String(formData.get('full_name') ?? '').trim();
  if (!fullName) return { ok: false, message: 'Ad soyad zorunludur.' };

  const skills = formData.getAll('skills').map(String);
  const brands = String(formData.get('brands') ?? '')
    .split(',')
    .map((b) => b.trim().toLowerCase())
    .filter(Boolean);

  const lat = Number(formData.get('home_lat'));
  const lng = Number(formData.get('home_lng'));
  const hasHome = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);

  const { data, error } = await supabase.rpc('create_technician_invite', {
    p_full_name: fullName,
    p_phone: String(formData.get('phone') ?? '') || undefined,
    p_email: String(formData.get('email') ?? '') || undefined,
    p_employee_code: String(formData.get('employee_code') ?? '') || undefined,
    p_skills: skills,
    p_brands: brands,
    p_vehicle_plate: String(formData.get('vehicle_plate') ?? '') || undefined,
    p_role: (String(formData.get('role') ?? 'technician') as UserRole) ?? 'technician',
    p_work_start: String(formData.get('work_start') ?? '08:30'),
    p_work_end: String(formData.get('work_end') ?? '18:00'),
    p_home_lat: hasHome ? lat : undefined,
    p_home_lng: hasHome ? lng : undefined,
  });

  if (error) return { ok: false, message: error.message };
  const row = data?.[0];
  if (!row) return { ok: false, message: 'Davet oluşturulamadı.' };

  revalidatePath('/admin/teknisyenler');
  return { ok: true, code: row.code, expiresAt: row.expires_at, fullName };
}

/** Personeli pasife alır; açık işlerini devreder veya havuza döndürür */
export async function deactivateTechnician(
  technicianId: string,
  reassignTo: string | null
): Promise<{ ok: boolean; message: string }> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('deactivate_technician', {
    p_technician_id: technicianId,
    p_reassign_to: reassignTo ?? undefined,
  });

  if (error) return { ok: false, message: error.message };

  const result = data as unknown as {
    devredilen: number;
    havuza_dusen: number;
    teknisyen: string;
  };

  revalidatePath('/admin/teknisyenler');
  revalidatePath('/admin/is-emirleri');

  const detay =
    result.devredilen > 0
      ? `${result.devredilen} açık iş devredildi`
      : result.havuza_dusen > 0
        ? `${result.havuza_dusen} açık iş havuza döndü`
        : 'açık işi yoktu';

  return { ok: true, message: `${result.teknisyen} pasife alındı · ${detay}` };
}

export async function reactivateTechnician(
  technicianId: string
): Promise<{ ok: boolean; message: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('reactivate_technician', {
    p_technician_id: technicianId,
  });
  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/teknisyenler');
  return { ok: true, message: 'Personel yeniden aktif edildi.' };
}

/** Kullanılmamış daveti iptal eder */
export async function revokeInvitation(
  invitationId: string
): Promise<{ ok: boolean; message: string }> {
  const supabase = await createClient();
  const { error } = await supabase
    .from('invitations')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', invitationId);

  if (error) return { ok: false, message: error.message };
  revalidatePath('/admin/teknisyenler');
  return { ok: true, message: 'Davet iptal edildi.' };
}
