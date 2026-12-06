'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff, CloudOff, LogOut, MapPin, RefreshCw, Loader2, Trash2 } from 'lucide-react';
import { useTech } from '@/components/tech/tech-context';
import { useConnection, useGeoTracking } from '@/lib/hooks/use-technician';
import { usePushSubscription } from '@/lib/hooks/use-push';
import { listQueue, outbox, type QueueItem } from '@/lib/offline/db';
import { createClient } from '@/lib/supabase/client';
import { logout } from '@/app/login/actions';
import { ChangePasswordButton } from '@/components/change-password-button';
import { initials, timeAgo } from '@/lib/utils';
import { TECH_STATUS_LABEL, type TechnicianStatus } from '@/lib/constants';

const KIND_LABEL: Record<QueueItem['kind'], string> = {
  action: 'İş hareketi',
  photo: 'Fotoğraf',
  signature: 'İmza',
  material: 'Malzeme',
  location: 'Konum',
};

export default function TechProfilePage() {
  const supabase = createClient();
  const { technicianId, technicianName, organizationId } = useTech();
  const { online, pendingCount, syncing, sync } = useConnection();
  const { position, tracking, error: geoError } = useGeoTracking(technicianId, null);
  const push = usePushSubscription(organizationId);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [status, setStatus] = useState<TechnicianStatus>('available');

  useEffect(() => {
    const load = async () => setQueue(await listQueue());
    load();
    window.addEventListener('outbox:changed', load);
    return () => window.removeEventListener('outbox:changed', load);
  }, []);

  useEffect(() => {
    if (!technicianId) return;
    supabase
      .from('technicians')
      .select('status')
      .eq('id', technicianId)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.status) setStatus(data.status);
      });
  }, [supabase, technicianId]);

  async function changeStatus(next: TechnicianStatus) {
    setStatus(next);
    if (!technicianId) return;
    await supabase.from('technicians').update({ status: next }).eq('id', technicianId);
  }

  const STATUSES: TechnicianStatus[] = ['available', 'break', 'offline'];

  return (
    <div className="px-4 py-4">
      <div className="surface-flat mb-4 flex items-center gap-3 p-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500 text-base font-bold text-slate-950">
          {initials(technicianName)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-slate-100">{technicianName}</p>
          <p className="text-[11px] text-slate-500">Saha Teknisyeni</p>
        </div>
      </div>

      {/* Müsaitlik */}
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
        Müsaitlik durumu
      </p>
      <div className="mb-4 flex gap-2">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => changeStatus(s)}
            className={
              'flex-1 rounded-xl py-2.5 text-xs font-semibold transition ' +
              (status === s ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-400')
            }
          >
            {TECH_STATUS_LABEL[s]}
          </button>
        ))}
      </div>

      {/* Konum */}
      <div className="surface-flat mb-4 p-3.5">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
          <MapPin className="h-4 w-4 text-sky-400" />
          Konum takibi
        </p>
        {geoError ? (
          <p className="text-[11px] text-amber-300">{geoError}</p>
        ) : tracking && position ? (
          <p className="text-[11px] text-slate-400">
            Aktif · doğruluk ±{Math.round(position.accuracy)} m
            <br />
            {position.lat.toFixed(5)}, {position.lng.toFixed(5)}
          </p>
        ) : (
          <p className="text-[11px] text-slate-500">Konum alınıyor…</p>
        )}
      </div>

      {/* Bildirimler */}
      {push.supported && (
        <div className="surface-flat mb-4 p-3.5">
          <div className="mb-1 flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              {push.subscribed ? (
                <Bell className="h-4 w-4 text-emerald-400" />
              ) : (
                <BellOff className="h-4 w-4 text-slate-500" />
              )}
              Bildirimler
            </p>
            {push.permission === 'denied' ? (
              <span className="text-[11px] text-red-400">Engellendi</span>
            ) : push.subscribed ? (
              <button
                onClick={push.unsubscribe}
                disabled={push.busy}
                className="text-[11px] text-slate-500 hover:text-slate-300 disabled:opacity-60"
              >
                {push.busy ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Kapat'}
              </button>
            ) : (
              <button
                onClick={push.subscribe}
                disabled={push.busy}
                className="rounded-full bg-sky-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 disabled:opacity-60"
              >
                {push.busy ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Aç'}
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            {push.permission === 'denied'
              ? 'Tarayıcı ayarlarından bildirim izni vermeniz gerekiyor.'
              : push.subscribed
                ? 'Yeni iş atandığında telefonunuz bildirim alacak.'
                : 'Kapalı — yeni iş atandığında bildirim almazsınız.'}
          </p>
        </div>
      )}

      {/* Senkron kuyruğu */}
      <div className="surface-flat mb-4 p-3.5">
        <div className="mb-2 flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <CloudOff className="h-4 w-4 text-slate-500" />
            Bekleyen kayıtlar
          </p>
          <button
            onClick={sync}
            disabled={!online || syncing}
            className="flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 disabled:opacity-50"
          >
            {syncing ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <RefreshCw className="h-3 w-3" />
            )}
            Şimdi gönder
          </button>
        </div>

        {pendingCount === 0 ? (
          <p className="text-[11px] text-emerald-400">Her şey gönderildi.</p>
        ) : (
          <div className="space-y-1.5">
            {queue.slice(0, 8).map((item) => (
              <div key={item.id} className="flex items-center gap-2 text-[11px]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                <span className="text-slate-300">{KIND_LABEL[item.kind]}</span>
                <span className="ml-auto text-slate-500">{timeAgo(item.createdAt)}</span>
              </div>
            ))}
            {queue.some((q) => q.error) && (
              <p className="mt-2 text-[10px] text-red-400">
                Bazı kayıtlar gönderilemedi: {queue.find((q) => q.error)?.error}
              </p>
            )}
          </div>
        )}
      </div>

      <button
        onClick={async () => {
          await outbox.clear();
          setQueue([]);
        }}
        className="mb-2 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 py-2.5 text-xs text-slate-400"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Bekleyen kuyruğu temizle
      </button>

      <div className="mb-2 flex justify-center">
        <ChangePasswordButton />
      </div>

      <form action={logout}>
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 py-3 text-sm font-semibold text-red-300"
        >
          <LogOut className="h-4 w-4" />
          Çıkış Yap
        </button>
      </form>
    </div>
  );
}
