'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { notifyTechnicianAssigned } from '@/lib/push-server';

export type ActionResult = { ok: boolean; message: string };

/** En uygun teknisyeni bulup iş emrini otomatik atar */
export async function autoAssign(workOrderId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: candidates, error: findError } = await supabase.rpc('find_best_technicians', {
    p_work_order_id: workOrderId,
    p_limit: 1,
  });

  if (findError) return { ok: false, message: findError.message };
  const best = candidates?.[0];
  if (!best) return { ok: false, message: 'Uygun teknisyen bulunamadı.' };

  const { error } = await supabase.rpc('assign_work_order', {
    p_work_order_id: workOrderId,
    p_technician_id: best.technician_id,
    p_method: 'auto',
    p_reason: 'Otomatik atama: ' + best.reason,
  });

  if (error) return { ok: false, message: error.message };

  notifyTechnicianAssigned(workOrderId).catch(() => {});

  revalidatePath('/admin');
  revalidatePath('/admin/is-emirleri');
  return { ok: true, message: best.full_name + ' atandı (' + best.reason + ')' };
}

/** Belirli bir teknisyene manuel atama */
export async function assignTo(workOrderId: string, technicianId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('assign_work_order', {
    p_work_order_id: workOrderId,
    p_technician_id: technicianId,
    p_method: 'manual',
    p_reason: 'Panelden manuel atama',
  });
  if (error) return { ok: false, message: error.message };

  notifyTechnicianAssigned(workOrderId).catch(() => {});

  revalidatePath('/admin');
  revalidatePath('/admin/is-emirleri');
  revalidatePath('/admin/is-emirleri/' + workOrderId);
  return { ok: true, message: 'Teknisyen atandı.' };
}

/** İş emrini iptal eder (yanlış açılan / gereksiz kalan kayıtlar için) */
export async function cancelWorkOrder(workOrderId: string, reason: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from('work_orders')
    .update({
      status: 'cancelled',
      cancelled_at: new Date().toISOString(),
      cancel_reason: reason || null,
    })
    .eq('id', workOrderId);

  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/is-emirleri');
  revalidatePath('/admin/is-emirleri/' + workOrderId);
  return { ok: true, message: 'İş emri iptal edildi.' };
}

/** İş emri durumunu panelden değiştirir */
export async function setStatus(workOrderId: string, status: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from('work_orders')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .update({ status: status as any })
    .eq('id', workOrderId);
  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/is-emirleri');
  revalidatePath('/admin/is-emirleri/' + workOrderId);
  return { ok: true, message: 'Durum güncellendi.' };
}

/** Yeni iş emri oluşturur; istenirse hemen otomatik atar */
export async function createWorkOrder(formData: FormData): Promise<ActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'Oturum bulunamadı.' };

  const { data: profile } = await supabase
    .from('profiles')
    .select('organization_id')
    .eq('id', user.id)
    .single();
  if (!profile?.organization_id) return { ok: false, message: 'Firma bulunamadı.' };

  const siteId = String(formData.get('site_id') ?? '') || null;
  let customerId = String(formData.get('customer_id') ?? '') || null;

  if (siteId && !customerId) {
    const { data: site } = await supabase
      .from('sites')
      .select('customer_id')
      .eq('id', siteId)
      .single();
    customerId = site?.customer_id ?? null;
  }

  const payload = {
    organization_id: profile.organization_id,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    type: (formData.get('type') as any) || 'breakdown',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    priority: (formData.get('priority') as any) || 'normal',
    title: String(formData.get('title') ?? '').trim(),
    description: String(formData.get('description') ?? '') || null,
    customer_id: customerId,
    site_id: siteId,
    elevator_id: String(formData.get('elevator_id') ?? '') || null,
    source: String(formData.get('source') ?? 'panel'),
    reported_by_name: String(formData.get('reported_by_name') ?? '') || null,
    reported_by_phone: String(formData.get('reported_by_phone') ?? '') || null,
    entrapment_person_count: formData.get('entrapment_person_count')
      ? Number(formData.get('entrapment_person_count'))
      : null,
    created_by: user.id,
    status: 'pending' as const,
  };

  if (!payload.title) return { ok: false, message: 'Başlık zorunludur.' };

  const { data: wo, error } = await supabase
    .from('work_orders')
    .insert(payload)
    .select('id, wo_number')
    .single();

  if (error) return { ok: false, message: error.message };

  let extra = '';
  if (formData.get('auto_assign') === 'on') {
    const res = await autoAssign(wo.id);
    extra = res.ok ? ' · ' + res.message : ' · otomatik atama yapılamadı';
  }

  revalidatePath('/admin');
  revalidatePath('/admin/is-emirleri');
  return { ok: true, message: wo.wo_number + ' oluşturuldu' + extra };
}

/** Tamamlanan iş için fatura taslağı üretir */
export async function createInvoiceDraft(workOrderId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_invoice_draft', {
    p_work_order_id: workOrderId,
  });
  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/faturalar');
  revalidatePath('/admin/is-emirleri/' + workOrderId);
  const invoice = data as unknown as { invoice_no?: string } | null;
  return { ok: true, message: (invoice?.invoice_no ?? 'Fatura') + ' taslağı oluşturuldu.' };
}

/** Vadesi gelen periyodik bakımlar için iş emirlerini üretir */
export async function generateMaintenanceOrders(): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('generate_due_maintenance_orders', {
    p_days_ahead: 7,
  });
  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/is-emirleri');
  revalidatePath('/admin/asansorler');
  return { ok: true, message: (data ?? 0) + ' bakım iş emri oluşturuldu.' };
}
