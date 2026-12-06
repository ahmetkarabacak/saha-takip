'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  Clock,
  Loader2,
  MapPin,
  Radio,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui';
import {
  PRIORITY_COLOR,
  PRIORITY_LABEL,
  STATUS_COLOR,
  STATUS_LABEL,
  TECH_STATUS_DOT,
  TECH_STATUS_LABEL,
  TYPE_LABEL,
  type WorkOrderPriority,
  type WorkOrderStatus,
  type WorkOrderType,
} from '@/lib/constants';
import { cn, slaText, timeAgo } from '@/lib/utils';
import { useLiveBoard } from '@/lib/hooks/use-live';
import { autoAssign, assignTo } from '@/app/admin/actions';

const LiveMap = dynamic(() => import('@/components/map/live-map').then((m) => m.LiveMap), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-slate-900/60 text-sm text-slate-500">
      Harita yükleniyor…
    </div>
  ),
});

type Job = {
  id: string;
  wo_number: string | null;
  title: string;
  site_name: string | null;
  site_address?: string | null;
  customer_name?: string | null;
  site_lat: number | null;
  site_lng: number | null;
  priority: WorkOrderPriority;
  status: WorkOrderStatus;
  type: WorkOrderType;
  technician_name?: string | null;
  sla_minutes_left?: number | null;
  created_at?: string;
};

export function DispatchPanel({ mapHeight = 'h-[560px]' }: { mapHeight?: string }) {
  const { technicians, jobs, loading, lastSync } = useLiveBoard();
  const [focus, setFocus] = useState<[number, number] | null>(null);
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const typedJobs = jobs as unknown as Job[];

  const queue = useMemo(
    () =>
      typedJobs
        .filter((j) => j.status === 'pending')
        .sort((a, b) => {
          const w = { critical: 0, high: 1, normal: 2, low: 3 } as const;
          return w[a.priority] - w[b.priority];
        }),
    [typedJobs]
  );

  const activeJobs = useMemo(
    () => typedJobs.filter((j) => j.status !== 'pending'),
    [typedJobs]
  );

  function handleAutoAssign(jobId: string) {
    setBusyId(jobId);
    startTransition(async () => {
      const res = await autoAssign(jobId);
      setToast(res.message);
      setBusyId(null);
      setTimeout(() => setToast(null), 4000);
    });
  }

  function handleAssign(jobId: string, techId: string) {
    setBusyId(jobId);
    startTransition(async () => {
      const res = await assignTo(jobId, techId);
      setToast(res.message);
      setBusyId(null);
      setTimeout(() => setToast(null), 4000);
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      {/* Harita */}
      <div className={cn('surface relative overflow-hidden p-0', mapHeight)}>
        <LiveMap
          className="h-full w-full"
          technicians={technicians}
          jobs={typedJobs}
          focus={focus}
        />
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
          <span className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-slate-700/70 bg-slate-950/85 px-2.5 py-1 text-[11px] font-medium text-slate-300 backdrop-blur">
            <Radio className={cn('h-3 w-3', loading ? 'text-slate-500' : 'text-emerald-400')} />
            Canlı · {technicians.filter((t) => t.status !== 'offline').length} teknisyen sahada
          </span>
          {lastSync && (
            <span className="pointer-events-auto rounded-full border border-slate-700/70 bg-slate-950/85 px-2.5 py-1 text-[11px] text-slate-500 backdrop-blur">
              {lastSync.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          )}
        </div>
      </div>

      {/* Yan panel */}
      <div className="flex flex-col gap-3">
        {toast && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            {toast}
          </div>
        )}

        {/* Atama bekleyen kuyruk */}
        <div className="surface p-3">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-200">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              Atama Bekleyen
            </h3>
            <Badge className="border-amber-500/30 bg-amber-500/15 text-amber-300">
              {queue.length}
            </Badge>
          </div>

          {queue.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">
              Bekleyen iş yok. Kuyruk temiz.
            </p>
          ) : (
            <div className="space-y-2">
              {queue.map((job) => (
                <div
                  key={job.id}
                  className={cn(
                    'rounded-xl border border-slate-700/60 bg-slate-900/60 p-2.5',
                    job.priority === 'critical' && 'border-red-500/40 bg-red-500/5'
                  )}
                >
                  <div className="mb-1 flex items-center gap-1.5">
                    <Badge className={PRIORITY_COLOR[job.priority]}>
                      {PRIORITY_LABEL[job.priority]}
                    </Badge>
                    <span className="text-[10px] text-slate-500">{TYPE_LABEL[job.type]}</span>
                    <span className="ml-auto text-[10px] text-slate-500">
                      {timeAgo(job.created_at)}
                    </span>
                  </div>

                  <Link
                    href={'/admin/is-emirleri/' + job.id}
                    className="block text-xs font-semibold leading-snug text-slate-100 hover:text-amber-300"
                  >
                    {job.title}
                  </Link>

                  <button
                    onClick={() =>
                      job.site_lat && job.site_lng && setFocus([job.site_lng, job.site_lat])
                    }
                    className="mt-1 flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200"
                  >
                    <MapPin className="h-3 w-3" />
                    {job.site_name ?? 'Konum yok'}
                  </button>

                  {job.sla_minutes_left != null && (
                    <p
                      className={cn(
                        'mt-1 flex items-center gap-1 text-[11px]',
                        job.sla_minutes_left < 0
                          ? 'text-red-400'
                          : job.sla_minutes_left < 30
                            ? 'text-amber-400'
                            : 'text-slate-500'
                      )}
                    >
                      <Clock className="h-3 w-3" />
                      SLA: {slaText(job.sla_minutes_left)}
                    </p>
                  )}

                  <div className="mt-2 flex gap-1.5">
                    <button
                      onClick={() => handleAutoAssign(job.id)}
                      disabled={pending && busyId === job.id}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-2 py-1.5 text-[11px] font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
                    >
                      {pending && busyId === job.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Sparkles className="h-3 w-3" />
                      )}
                      Otomatik Ata
                    </button>
                    <select
                      defaultValue=""
                      onChange={(e) => e.target.value && handleAssign(job.id, e.target.value)}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] text-slate-300"
                    >
                      <option value="">Kişi seç…</option>
                      {technicians.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.full_name} · {TECH_STATUS_LABEL[t.status]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sahadaki ekip */}
        <div className="surface p-3">
          <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
            <UserCheck className="h-4 w-4 text-emerald-400" />
            Ekip Durumu
          </h3>
          <div className="space-y-1.5">
            {technicians.map((t) => (
              <button
                key={t.id}
                onClick={() => t.lat && t.lng && setFocus([t.lng, t.lat])}
                className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-800/60"
              >
                <span
                  className={cn('h-2 w-2 shrink-0 rounded-full', TECH_STATUS_DOT[t.status])}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium text-slate-200">
                    {t.full_name}
                  </span>
                  <span className="block truncate text-[10px] text-slate-500">
                    {TECH_STATUS_LABEL[t.status]}
                    {t.active_wo_number ? ' · ' + t.active_wo_number : ''}
                    {t.last_location_at ? ' · ' + timeAgo(t.last_location_at) : ' · konum yok'}
                  </span>
                </span>
                <span className="shrink-0 text-[10px] text-slate-500">{t.open_jobs ?? 0} iş</span>
              </button>
            ))}
          </div>
        </div>

        {/* Devam eden işler */}
        <div className="surface p-3">
          <h3 className="mb-2.5 text-sm font-semibold text-slate-200">Devam Eden İşler</h3>
          {activeJobs.length === 0 ? (
            <p className="py-3 text-center text-xs text-slate-500">Aktif iş yok.</p>
          ) : (
            <div className="space-y-1.5">
              {activeJobs.slice(0, 8).map((job) => (
                <Link
                  key={job.id}
                  href={'/admin/is-emirleri/' + job.id}
                  className="block rounded-lg px-2 py-1.5 transition hover:bg-slate-800/60"
                >
                  <div className="flex items-center gap-1.5">
                    <Badge className={STATUS_COLOR[job.status]}>{STATUS_LABEL[job.status]}</Badge>
                    <span className="truncate text-[11px] text-slate-400">
                      {job.technician_name ?? '—'}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-300">{job.title}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
