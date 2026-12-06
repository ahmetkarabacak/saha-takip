-- Musteriye SMS/WhatsApp bilgilendirmesi kapsam disi birakildi.
-- Akis: admin isi girer -> sistem atar -> teknisyen bitirir -> admin panelden gorur.
drop trigger if exists trg_wo_notify on public.work_orders;
drop function if exists public.wo_notify();
drop function if exists public.queue_notification(uuid, public.notification_channel, text, text, uuid, uuid, text, text);
drop table if exists public.notifications;
drop type if exists public.notification_channel;
drop type if exists public.notification_status;
