'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/database.types';

type InvoiceStatus = Database['public']['Tables']['invoices']['Row']['status'];
type ActionResult = { ok: boolean; message: string };

const LABELS: Record<InvoiceStatus, string> = {
  draft: 'Taslak',
  sent: 'Gönderildi',
  paid: 'Tahsil edildi',
  cancelled: 'İptal edildi',
};

/** Fatura durumunu değiştirir (taslak → gönderildi → tahsil edildi) */
export async function setInvoiceStatus(invoiceId: string, status: InvoiceStatus): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from('invoices').update({ status }).eq('id', invoiceId);
  if (error) return { ok: false, message: error.message };

  revalidatePath('/admin/faturalar');
  return { ok: true, message: 'Fatura durumu "' + LABELS[status] + '" olarak güncellendi.' };
}
