import webpush from 'web-push';
import { createClient } from '@/lib/supabase/server';

let configured = false;

function ensureConfigured() {
  if (configured) return true;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return false;

  webpush.setVapidDetails(subject, publicKey, privateKey);
  configured = true;
  return true;
}

/**
 * Bir iş emri teknisyene atandığında telefonuna push bildirimi gönderir.
 * VAPID anahtarları tanımlı değilse veya teknisyenin aboneliği yoksa sessizce
 * hiçbir şey yapmaz — bildirim olmadan da atama işlemi başarıyla tamamlanır.
 */
export async function notifyTechnicianAssigned(workOrderId: string) {
  if (!ensureConfigured()) return;

  const supabase = await createClient();
  const { data: targets, error } = await supabase.rpc('get_push_targets', {
    p_work_order_id: workOrderId,
  });
  if (error || !targets?.length) return;

  const origin = process.env.NEXT_PUBLIC_SITE_URL || '';

  await Promise.allSettled(
    targets.map(async (t) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: t.endpoint,
            keys: { p256dh: t.p256dh, auth: t.auth },
          },
          JSON.stringify({ title: t.title, body: t.body, url: origin + t.url })
        );
      } catch (err) {
        const statusCode = (err as { statusCode?: number }).statusCode;
        // Abonelik artık geçersizse (kullanıcı bildirimi kapattı/uygulamayı kaldırdı) temizle
        if (statusCode === 404 || statusCode === 410) {
          await supabase.rpc('cleanup_push_subscription', { p_endpoint: t.endpoint });
        }
      }
    })
  );
}
