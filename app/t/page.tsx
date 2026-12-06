'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Navigation,
} from 'lucide-react';
import { useTech } from '@/components/tech/tech-context';
import { useGeoTracking, useTechnicianJobs, type TechJob } from '@/lib/hooks/use-technician';
import { Badge } from '@/components/ui';
import {
  PRIORITY_COLOR,
  PRIORITY_LABEL,
  STATUS_COLOR,
  STATUS_LABEL,
  TYPE_LABEL,
  type WorkOrderPriority,
  type WorkOrderType,
} from '@/lib/constants';
import { cn, formatDuration, slaText, timeAgo } from '@/lib/utils';

const OPEN_STATUSES = [
  'assigned',
  'accepted',
  'en_route',
  'on_site',
  'in_progress',
  'awaiting_parts',
  'awaiting_photo',
];

export default function TechHomePage() {
  const { technicianId } = useTech();
  const { jobs, loading, fromCache } = useTechnicianJobs(technicianId);

  const active = useMemo(
    () => jobs.find((j) => ['en_route', 'on_site', 'in_progress'].includes(j.status)),
    [jobs]
  );

  useGeoTracking(technicianId, active?.id ?? null);

  const open = useMemo(
    () => jobs.filter((j) => OPEN_STATUSES.includes(j.status) && j.id !== active?.id),
    [jobs, active]
  );

  // Planlı bakımlar gelecek bir tarihe atanmış olabilir — bugünküyle karışmasın
  const isFuture = (job: TechJob) => {
    if (!job.scheduled_start) return false;
    const d = new Date(job.scheduled_start);
    const today = new Date();
    return (
      d.getFullYear() > today.getFullYear() ||
      d.getMonth() > today.getMonth() ||
      (d.getMonth() === today.getMonth() && d.getDate() > today.getDate())
    );
  };
  const openToday = useMemo(() => open.filter((j) => !isFuture(j)), [open]);
  const openUpcoming = useMemo(
    () =>
      [...open.filter(isFuture)].sort(
        (a, b) => new Date(a.scheduled_start!).getTime() - new Date(b.scheduled_start!).getTime()
      ),
    [open]
  );

  const doneToday = useMemo(
    () =>
      jobs.filter(
        (j) =>
          j.completed_at && new Date(j.completed_at).toDateString() === new Date().toDateString()
      ),
    [jobs]
  );

  if (!technicianId) {
    return (
      <div className="p-6 text-center text-sm text-slate-400">
        Bu hesap bir teknisyen kaydına bağlı değil. Yöneticinizle görüşün.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-slate-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> İşler yükleniyor…
      </div>
    );
  }

  return (
    <div className="px-4 py-4">
      {fromCache && (
        <p className="mb-3 rounded-lg bg-slate-800/60 px-3 py-1.5 text-[11px] text-slate-400">
          Cihazdaki son veriler gösteriliyor.
        </p>
      )}

      {/* Günün özeti */}
      <div className="mb-4 grid grid-cols-3 gap-2">
        <div className="surface-flat px-3 py-2.5 text-center">
          <p className="text-lg font-bold text-slate-100">{open.length + (active ? 1 : 0)}</p>
          <p className="text-[10px] text-slate-500">Açık iş</p>
        </div>
        <div className="surface-flat px-3 py-2.5 text-center">
          <p className="text-lg font-bold text-emerald-400">{doneToday.length}</p>
          <p className="text-[10px] text-slate-500">Bugün biten</p>
        </div>
        <div className="surface-flat px-3 py-2.5 text-center">
          <p className="text-lg font-bold text-sky-400">
            {formatDuration(
              doneToday.length
                ? Math.round(
                    doneToday.reduce((sum, j) => {
                      if (!j.started_at || !j.completed_at) return sum;
                      return (
                        sum +
                        (new Date(j.completed_at).getTime() - new Date(j.started_at).getTime()) /
                          60000
                      );
                    }, 0) / doneToday.length
                  )
                : 0
            )}
          </p>
          <p className="text-[10px] text-slate-500">Ort. süre</p>
        </div>
      </div>

      {/* Devam eden iş */}
      {active && (
        <div className="mb-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-400">
            Devam eden iş
          </p>
          <JobCard job={active} highlight />
        </div>
      )}

      {/* Bekleyen işler */}
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
        Bugün ({openToday.length})
      </p>
      <div className="space-y-2.5">
        {openToday.map((job) => (
          <JobCard key={job.id} job={job} />
        ))}
        {openToday.length === 0 && !active && (
          <div className="rounded-xl border border-dashed border-slate-700 py-10 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-500/50" />
            <p className="text-sm text-slate-300">Bugün için açık işiniz yok</p>
            <p className="mt-1 text-xs text-slate-500">Yeni iş atandığında burada görünecek.</p>
          </div>
        )}
      </div>

      {/* Yaklaşan planlı işler (örn. gelecek tarihli bakım) */}
      {openUpcoming.length > 0 && (
        <>
          <p className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Yaklaşan ({openUpcoming.length})
          </p>
          <div className="space-y-2.5">
            {openUpcoming.map((job) => (
              <div key={job.id}>
                <p className="mb-1 text-[11px] text-slate-500">
                  {new Date(job.scheduled_start!).toLocaleDateString('tr-TR', {
                    day: '2-digit',
                    month: 'long',
                    weekday: 'long',
                  })}
                </p>
                <JobCard job={job} />
              </div>
            ))}
          </div>
        </>
      )}

      {/* Bugün tamamlananlar */}
      {doneToday.length > 0 && (
        <>
          <p className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Bugün tamamlanan
          </p>
          <div className="space-y-2">
            {doneToday.map((job) => (
              <Link
                key={job.id}
                href={'/t/is/' + job.id}
                className="surface-flat flex items-center gap-3 px-3 py-2.5"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs text-slate-300">{job.title}</p>
                  <p className="truncate text-[10px] text-slate-500">{job.site_name}</p>
                </div>
                <span className="shrink-0 text-[10px] text-slate-500">
                  {timeAgo(job.completed_at)}
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function JobCard({ job, highlight }: { job: TechJob; highlight?: boolean }) {
  const critical = job.priority === 'critical' || job.is_entrapment;

  return (
    <Link
      href={'/t/is/' + job.id}
      className={cn(
        'block rounded-2xl border p-3.5 transition active:scale-[0.99]',
        highlight
          ? 'border-amber-500/50 bg-amber-500/5'
          : critical
            ? 'border-red-500/50 bg-red-500/5'
            : 'border-slate-700/70 bg-slate-900/60'
      )}
    >
      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
        <Badge className={STATUS_COLOR[job.status]}>{STATUS_LABEL[job.status]}</Badge>
        {critical && (
          <Badge className={PRIORITY_COLOR[job.priority as WorkOrderPriority]}>
            <AlertTriangle className="h-3 w-3" />
            {job.is_entrapment ? 'MAHSUR KALMA' : PRIORITY_LABEL[job.priority as WorkOrderPriority]}
          </Badge>
        )}
        <span className="ml-auto text-[10px] text-slate-500">{job.wo_number}</span>
      </div>

      <h3 className="text-sm font-semibold leading-snug text-slate-100">{job.title}</h3>

      <div className="mt-2 space-y-1">
        <p className="flex items-center gap-1.5 text-xs text-slate-400">
          <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-600" />
          <span className="truncate">
            {job.site_name}
            {job.elevator_code ? ' · ' + job.elevator_code : ''}
          </span>
        </p>
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-600" />
          <span className="truncate">{job.site_address}</span>
        </p>
      </div>

      <div className="mt-2.5 flex items-center justify-between">
        <span className="text-[11px] text-slate-500">{TYPE_LABEL[job.type as WorkOrderType]}</span>
        <div className="flex items-center gap-2">
          {job.sla_minutes_left != null && job.status !== 'completed' && (
            <span
              className={cn(
                'flex items-center gap-1 text-[11px]',
                job.sla_minutes_left < 0
                  ? 'text-red-400'
                  : job.sla_minutes_left < 30
                    ? 'text-amber-400'
                    : 'text-slate-500'
              )}
            >
              <Clock className="h-3 w-3" />
              {slaText(job.sla_minutes_left)}
            </span>
          )}
          <ArrowRight className="h-4 w-4 text-slate-600" />
        </div>
      </div>

      {highlight && (
        <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-300">
          <Navigation className="h-3.5 w-3.5" />
          Devam etmek için dokunun
        </div>
      )}
    </Link>
  );
}
