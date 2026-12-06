'use client';

import { createClient } from '@/lib/supabase/client';
import { dequeue, listQueue, outbox, readBlob, removeBlob, type QueueItem } from './db';

const MAX_TRIES = 6;

/**
 * Bekleyen tüm işlemleri sırayla sunucuya gönderir.
 * Sıra korunur: "yola çıktım" kaydı, "işi bitirdim" kaydından önce gitmelidir.
 */
export async function flushQueue(): Promise<{ sent: number; failed: number; remaining: number }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { sent: 0, failed: 0, remaining: await outbox.length() };
  }

  const supabase = createClient();
  const items = await listQueue();
  let sent = 0;
  let failed = 0;

  for (const item of items) {
    try {
      await sendItem(item, supabase);
      await dequeue(item.id);
      sent++;
    } catch (err) {
      failed++;
      const message = err instanceof Error ? err.message : String(err);
      const tries = item.tries + 1;
      if (tries >= MAX_TRIES) {
        // Kalıcı hata: kuyruğu tıkamasın, hata kaydıyla dursun
        await outbox.setItem(item.id, { ...item, tries, error: message });
      } else {
        await outbox.setItem(item.id, { ...item, tries, error: message });
      }
      // Aynı iş emrine ait sonraki kayıtlar sırayı bozmasın diye devam etmiyoruz
      break;
    }
  }

  window.dispatchEvent(new CustomEvent('outbox:changed'));
  return { sent, failed, remaining: await outbox.length() };
}

type SupabaseClient = ReturnType<typeof createClient>;

async function sendItem(item: QueueItem, supabase: SupabaseClient) {
  switch (item.kind) {
    case 'action': {
      const { error } = await supabase.rpc('wo_action', {
        p_work_order_id: item.workOrderId,
        p_action: item.action,
        p_lat: item.lat ?? undefined,
        p_lng: item.lng ?? undefined,
        p_payload: item.payload as never,
        p_occurred_at: item.occurredAt,
      });
      if (error) throw new Error(error.message);
      return;
    }

    case 'location': {
      const { error } = await supabase.rpc('update_technician_location', {
        p_technician_id: item.technicianId,
        p_lat: item.lat,
        p_lng: item.lng,
        p_accuracy: item.accuracy ?? undefined,
        p_speed: item.speed ?? undefined,
        p_heading: item.heading ?? undefined,
        p_battery: item.battery ?? undefined,
        p_work_order_id: item.workOrderId ?? undefined,
        p_recorded_at: item.recordedAt,
      });
      if (error) throw new Error(error.message);
      return;
    }

    case 'photo': {
      const blob = await readBlob(item.blobKey);
      if (!blob) return; // blob kaybolduysa kaydı düşür
      const path = `${item.organizationId}/${item.workOrderId}/${item.id}.jpg`;
      const up = await supabase.storage.from('wo-photos').upload(path, blob, {
        contentType: blob.type || 'image/jpeg',
        upsert: true,
      });
      if (up.error) throw new Error(up.error.message);

      const { error } = await supabase.from('work_order_photos').insert({
        organization_id: item.organizationId,
        work_order_id: item.workOrderId,
        client_uuid: item.id,
        storage_path: path,
        kind: item.photoKind,
        caption: item.caption,
        taken_at: item.takenAt,
        file_size: blob.size,
      });
      // Aynı fotoğraf ikinci kez gönderildiyse (client_uuid tekil) hata yutulur
      if (error && !error.message.includes('duplicate')) throw new Error(error.message);
      await removeBlob(item.blobKey);
      return;
    }

    case 'signature': {
      const blob = await readBlob(item.blobKey);
      if (!blob) return;
      const path = `${item.organizationId}/${item.workOrderId}/imza.png`;
      const up = await supabase.storage.from('signatures').upload(path, blob, {
        contentType: 'image/png',
        upsert: true,
      });
      if (up.error) throw new Error(up.error.message);

      const { error } = await supabase
        .from('work_orders')
        .update({
          customer_signature_path: path,
          customer_signature_name: item.signerName,
          customer_signature_title: item.signerTitle,
          signed_at: new Date().toISOString(),
        })
        .eq('id', item.workOrderId);
      if (error) throw new Error(error.message);
      await removeBlob(item.blobKey);
      return;
    }

    case 'material': {
      const { error } = await supabase.from('work_order_materials').insert({
        organization_id: item.organizationId,
        work_order_id: item.workOrderId,
        material_id: item.materialId,
        client_uuid: item.id,
        name_snapshot: item.name,
        barcode: item.barcode,
        quantity: item.quantity,
        unit: item.unit,
        unit_price: item.unitPrice,
        from_location_id: item.fromLocationId,
        serial_no: item.serialNo,
        old_serial_no: item.oldSerialNo,
        is_warranty: item.isWarranty,
      });
      if (error && !error.message.includes('duplicate')) throw new Error(error.message);
      return;
    }
  }
}

/** Bağlantı geri geldiğinde ve düzenli aralıklarla kuyruğu boşaltır */
export function startAutoSync() {
  if (typeof window === 'undefined') return () => {};

  const run = () => {
    flushQueue().catch(() => {});
  };

  window.addEventListener('online', run);
  const interval = setInterval(run, 20_000);
  run();

  return () => {
    window.removeEventListener('online', run);
    clearInterval(interval);
  };
}
