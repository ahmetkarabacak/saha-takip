'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export type ActionResult = { ok: boolean; message: string };

/** Teknisyenin yetkinlik, plaka, mesai saatleri ve ev/depo konumunu günceller */
export async function updateTechnicianProfile(
  technicianId: string,
  formData: FormData
): Promise<ActionResult> {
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

  const { error } = await supabase.rpc('update_technician_profile', {
    p_technician_id: technicianId,
    p_full_name: fullName,
    p_phone: String(formData.get('phone') ?? '') || undefined,
    p_employee_code: String(formData.get('employee_code') ?? '') || undefined,
    p_skills: skills,
    p_brands: brands,
    p_vehicle_plate: String(formData.get('vehicle_plate') ?? '') || undefined,
    p_work_start: String(formData.get('work_start') ?? '08:30'),
    p_work_end: String(formData.get('work_end') ?? '18:00'),
    p_home_lat: hasHome ? lat : undefined,
    p_home_lng: hasHome ? lng : undefined,
  });

  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/teknisyenler');
  return { ok: true, message: 'Personel bilgileri güncellendi.' };
}
