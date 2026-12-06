'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/database.types';

type ActionResult = { ok: boolean; message: string };
type ElevatorType = Database['public']['Tables']['elevators']['Row']['elevator_type'];
type DriveType = Database['public']['Tables']['elevators']['Row']['drive_type'];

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
function num(formData: FormData, key: string): number | null {
  const v = formData.get(key);
  if (v === null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Yeni asansör ekler */
export async function createElevator(siteId: string, formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const code = str(formData, 'code');
  if (!code) return { ok: false, message: 'Asansör tanımı (örn. A Blok 1 No) zorunludur.' };

  let organizationId: string;
  try {
    organizationId = await requireOrgId(supabase);
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'Yetkisiz.' };
  }

  const intervalDays = num(formData, 'maintenance_interval_days') ?? 30;
  const installDate = str(formData, 'installation_date');

  const { error } = await supabase.from('elevators').insert({
    organization_id: organizationId,
    site_id: siteId,
    code,
    registration_no: str(formData, 'registration_no'),
    serial_no: str(formData, 'serial_no'),
    brand: str(formData, 'brand'),
    model: str(formData, 'model'),
    elevator_type: (str(formData, 'elevator_type') as ElevatorType) ?? 'passenger',
    drive_type: (str(formData, 'drive_type') as DriveType) ?? 'traction_gearless',
    control_panel_brand: str(formData, 'control_panel_brand'),
    door_brand: str(formData, 'door_brand'),
    capacity_kg: num(formData, 'capacity_kg'),
    person_capacity: num(formData, 'person_capacity'),
    stops: num(formData, 'stops'),
    floors: num(formData, 'floors'),
    speed_mps: num(formData, 'speed_mps'),
    has_machine_room: formData.get('has_machine_room') === 'on',
    installation_date: installDate,
    maintenance_interval_days: intervalDays,
    next_maintenance_due: installDate
      ? new Date(new Date(installDate).getTime() + intervalDays * 864e5).toISOString().slice(0, 10)
      : null,
    inspection_body: str(formData, 'inspection_body'),
    notes: str(formData, 'notes'),
  });

  if (error) {
    return {
      ok: false,
      message: error.message.includes('duplicate')
        ? 'Bu binada aynı tanımla bir asansör zaten var.'
        : error.message,
    };
  }

  // Bakim plani otomatik olusur ki periyodik bakim takibi hemen baslasin
  const { data: created } = await supabase
    .from('elevators')
    .select('id')
    .eq('site_id', siteId)
    .eq('code', code)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (created) {
    await supabase.from('maintenance_plans').insert({
      organization_id: organizationId,
      elevator_id: created.id,
      interval_days: intervalDays,
      next_due_date: installDate
        ? new Date(new Date(installDate).getTime() + intervalDays * 864e5).toISOString().slice(0, 10)
        : new Date(Date.now() + intervalDays * 864e5).toISOString().slice(0, 10),
    });
  }

  revalidatePath('/admin/musteriler');
  revalidatePath('/admin/asansorler');
  return { ok: true, message: code + ' eklendi.' };
}

/** Asansör bilgilerini günceller */
export async function updateElevator(elevatorId: string, formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const code = str(formData, 'code');
  if (!code) return { ok: false, message: 'Asansör tanımı zorunludur.' };

  const { error } = await supabase
    .from('elevators')
    .update({
      code,
      registration_no: str(formData, 'registration_no'),
      serial_no: str(formData, 'serial_no'),
      brand: str(formData, 'brand'),
      model: str(formData, 'model'),
      elevator_type: (str(formData, 'elevator_type') as ElevatorType) ?? 'passenger',
      drive_type: (str(formData, 'drive_type') as DriveType) ?? 'traction_gearless',
      control_panel_brand: str(formData, 'control_panel_brand'),
      door_brand: str(formData, 'door_brand'),
      capacity_kg: num(formData, 'capacity_kg'),
      person_capacity: num(formData, 'person_capacity'),
      stops: num(formData, 'stops'),
      floors: num(formData, 'floors'),
      speed_mps: num(formData, 'speed_mps'),
      has_machine_room: formData.get('has_machine_room') === 'on',
      installation_date: str(formData, 'installation_date'),
      maintenance_interval_days: num(formData, 'maintenance_interval_days') ?? 30,
      inspection_body: str(formData, 'inspection_body'),
      notes: str(formData, 'notes'),
    })
    .eq('id', elevatorId);

  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/asansorler');
  revalidatePath('/admin/asansorler/' + elevatorId);
  return { ok: true, message: 'Asansör bilgileri güncellendi.' };
}

/** Muayene etiketi ve tarihini günceller (A tipi muayene sonucu) */
export async function updateInspection(
  elevatorId: string,
  label: string,
  inspectionDate: string,
  nextDueDate: string,
  body: string | null
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from('elevators')
    .update({
      inspection_label: label as Database['public']['Tables']['elevators']['Row']['inspection_label'],
      last_inspection_at: inspectionDate,
      next_inspection_due: nextDueDate,
      inspection_body: body,
    })
    .eq('id', elevatorId);

  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/asansorler');
  revalidatePath('/admin/asansorler/' + elevatorId);
  return { ok: true, message: 'Muayene bilgisi güncellendi.' };
}

export async function deactivateElevator(elevatorId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from('elevators').update({ is_active: false }).eq('id', elevatorId);
  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/asansorler');
  return { ok: true, message: 'Asansör hizmet dışı bırakıldı.' };
}

export async function reactivateElevator(elevatorId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from('elevators').update({ is_active: true }).eq('id', elevatorId);
  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/asansorler');
  return { ok: true, message: 'Asansör yeniden hizmete alındı.' };
}

/** Bakım planında tercih edilen teknisyeni ayarlar */
export async function setPreferredTechnician(
  elevatorId: string,
  technicianId: string | null
): Promise<ActionResult> {
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from('maintenance_plans')
    .select('id')
    .eq('elevator_id', elevatorId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from('maintenance_plans')
      .update({ preferred_technician_id: technicianId })
      .eq('id', existing.id);
    if (error) return { ok: false, message: error.message };
  } else {
    let organizationId: string;
    try {
      organizationId = await requireOrgId(supabase);
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : 'Yetkisiz.' };
    }
    const { error } = await supabase.from('maintenance_plans').insert({
      organization_id: organizationId,
      elevator_id: elevatorId,
      preferred_technician_id: technicianId,
      next_due_date: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10),
    });
    if (error) return { ok: false, message: error.message };
  }

  revalidatePath('/admin/asansorler/' + elevatorId);
  return {
    ok: true,
    message: technicianId ? 'Tercih edilen teknisyen ayarlandı.' : 'Tercih kaldırıldı, sistem otomatik atayacak.',
  };
}
