'use client';

import { use, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  KeyRound,
  Loader2,
  MapPin,
  Navigation,
  Package,
  PenLine,
  Phone,
  Play,
  Truck,
} from 'lucide-react';
import { useTech } from '@/components/tech/tech-context';
import { useGeoTracking, useTechnicianJobs } from '@/lib/hooks/use-technician';
import { PhotoCapture } from '@/components/tech/photo-capture';
import { MaterialPicker } from '@/components/tech/material-picker';
import { CompleteSheet } from '@/components/tech/complete-sheet';
import { Badge } from '@/components/ui';
import {
  DRIVE_TYPE_LABEL,
  ELEVATOR_TYPE_LABEL,
  LABEL_COLORS,
  STATUS_COLOR,
  STATUS_LABEL,
  TYPE_LABEL,
  type WorkOrderType,
} from '@/lib/constants';
import { cn, formatDuration, formatTime, slaText } from '@/lib/utils';

export default function TechJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { technicianId, organizationId } = useTech();
  const { jobs, loading, act } = useTechnicianJobs(technicianId);
  const job = jobs.find((j) => j.id === id);
  const { position } = useGeoTracking(technicianId, job ? id : null);

  const [tab, setTab] = useState<'bilgi' | 'foto' | 'malzeme' | 'kontrol'>('bilgi');
  const [busy, setBusy] = useState(false);
  const [showComplete, setShowComplete] = useState(false);
  const [checklist, setChecklist] = useState<{ k: string; d: boolean }[]>([]);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (job?.checklist && Array.isArray(job.checklist)) {
      setChecklist(job.checklist as { k: string; d: boolean }[]);
    }
  }, [job?.checklist]);

  // Çalışma süresi sayacı
  useEffect(() => {
    if (!job?.started_at || job.completed_at) return;
    const startedAt = new Date(job.started_at).getTime();
    const tick = () => setElapsed(Math.floor((Date.now() - startedAt) / 60000));
    tick();
    const interval = setInterval(tick, 15_000);
    return () => clearInterval(interval);
  }, [job?.started_at, job?.completed_at]);

  const nextAction = useMemo(() => {
    if (!job) return null;
    switch (job.status) {
      case 'assigned':
        return { key: 'accept' as const, label: 'İşi Kabul Et', icon: CheckCircle2 };
      case 'accepted':
        return { key: 'start_travel' as const, label: 'Yola Çıktım', icon: Truck };
      case 'en_route':
        return { key: 'arrive' as const, label: 'Adrese Vardım', icon: MapPin };
      case 'on_site':
        return { key: 'start' as const, label: 'İşe Başla', icon: Play };
      case 'in_progress':
      case 'awaiting_parts':
        return { key: 'complete' as const, label: 'İşi Tamamla', icon: ClipboardCheck };
      default:
        return null;
    }
  }, [job]);

  if (loading && !job) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-slate-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Yükleniyor…
      </div>
    );
  }

  if (!job) {
    return (
      <div className="p-6 text-center">
        <p className="text-sm text-slate-400">İş bulunamadı.</p>
        <Link href="/t" className="mt-2 inline-block text-xs text-amber-400">
          İşlerime dön
        </Link>
      </div>
    );
  }

  async function handleAction() {
    if (!nextAction || !job) return;
    if (nextAction.key === 'complete') {
      setShowComplete(true);
      return;
    }
    setBusy(true);
    try {
      await act(job.id, nextAction.key, {}, position);
    } finally {
      // Ağ hatası olsa bile buton kilitli kalmamalı
      setBusy(false);
    }
  }

  const critical = job.priority === 'critical' || job.is_entrapment;
  const mapsUrl = job.site_lat
    ? 'https://www.google.com/maps/dir/?api=1&destination=' + job.site_lat + ',' + job.site_lng
    : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(job.site_address ?? '');

  const TABS = [
    { key: 'bilgi', label: 'Bilgi', icon: MapPin },
    { key: 'foto', label: 'Fotoğraf', icon: Camera },
    { key: 'malzeme', label: 'Malzeme', icon: Package },
    ...(job.type === 'maintenance' && checklist.length
      ? [{ key: 'kontrol', label: 'Kontrol', icon: ClipboardCheck }]
      : []),
  ] as const;

  return (
    <div className="pb-32">
      {/* Başlık */}
      <div
        className={cn(
          'border-b px-4 py-3',
          critical ? 'border-red-500/40 bg-red-500/10' : 'border-slate-800 bg-slate-900/50'
        )}
      >
        <Link href="/t" className="mb-2 inline-flex items-center gap-1 text-xs text-slate-400">
          <ArrowLeft className="h-3.5 w-3.5" />
          İşlerim
        </Link>

        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <Badge className={STATUS_COLOR[job.status]}>{STATUS_LABEL[job.status]}</Badge>
          <Badge>{TYPE_LABEL[job.type as WorkOrderType]}</Badge>
          {job.is_entrapment && (
            <Badge className="border-red-500/40 bg-red-500/20 text-red-300">
              <AlertTriangle className="h-3 w-3" />
              {job.entrapment_person_count ?? '?'} kişi mahsur
            </Badge>
          )}
          <span className="ml-auto text-[10px] text-slate-500">{job.wo_number}</span>
        </div>

        <h1 className="text-base font-bold leading-snug text-slate-100">{job.title}</h1>
        {job.description && <p className="mt-1 text-xs text-slate-400">{job.description}</p>}

        <div className="mt-2 flex items-center gap-3 text-[11px]">
          {job.sla_minutes_left != null && !job.completed_at && (
            <span
              className={cn(
                'flex items-center gap-1',
                job.sla_minutes_left < 0
                  ? 'text-red-400'
                  : job.sla_minutes_left < 30
                    ? 'text-amber-400'
                    : 'text-slate-500'
              )}
            >
              <Clock className="h-3 w-3" />
              SLA: {slaText(job.sla_minutes_left)}
            </span>
          )}
          {job.started_at && !job.completed_at && (
            <span className="flex items-center gap-1 font-semibold text-emerald-400">
              <Play className="h-3 w-3" />
              {formatDuration(elapsed)} çalışıldı
            </span>
          )}
        </div>
      </div>

      {/* Sekmeler */}
      <div className="flex border-b border-slate-800">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key as typeof tab)}
              className={cn(
                'flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition',
                tab === t.key
                  ? 'border-b-2 border-amber-500 text-amber-400'
                  : 'text-slate-500'
              )}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="px-4 py-4">
        {tab === 'bilgi' && (
          <div className="space-y-3">
            {/* Adres kartı */}
            <div className="surface-flat p-3.5">
              <p className="text-sm font-semibold text-slate-100">{job.site_name}</p>
              <p className="mt-0.5 text-xs text-slate-400">{job.customer_name}</p>
              <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-300">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                {job.site_address}
              </p>

              {job.entrance_code && (
                <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-300">
                  <KeyRound className="h-3.5 w-3.5" />
                  Kapı kodu: <strong>{job.entrance_code}</strong>
                </p>
              )}
              {job.key_note && (
                <p className="mt-1.5 rounded-lg bg-slate-800/60 px-2.5 py-1.5 text-[11px] text-slate-300">
                  {job.key_note}
                </p>
              )}

              <div className="mt-3 flex gap-2">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-500/15 py-2.5 text-xs font-semibold text-sky-300"
                >
                  <Navigation className="h-4 w-4" />
                  Yol tarifi
                </a>
                {job.site_contact_phone && (
                  <a
                    href={'tel:' + job.site_contact_phone}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 py-2.5 text-xs font-semibold text-emerald-300"
                  >
                    <Phone className="h-4 w-4" />
                    {job.site_contact_name ?? 'Yetkiliyi ara'}
                  </a>
                )}
              </div>
            </div>

            {/* Asansör kartı */}
            {job.elevator_code && (
              <div className="surface-flat p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-100">{job.elevator_code}</p>
                  {job.inspection_label && job.inspection_label !== 'none' && (
                    <Badge className={LABEL_COLORS[job.inspection_label]?.className}>
                      {LABEL_COLORS[job.inspection_label]?.label}
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-y-1.5 text-[11px]">
                  <span className="text-slate-500">Marka / Model</span>
                  <span className="text-slate-300">
                    {job.elevator_brand} {job.elevator_model}
                  </span>
                  <span className="text-slate-500">Tip</span>
                  <span className="text-slate-300">
                    {ELEVATOR_TYPE_LABEL[job.elevator_type ?? ''] ?? '-'}
                  </span>
                  <span className="text-slate-500">Tahrik</span>
                  <span className="text-slate-300">
                    {DRIVE_TYPE_LABEL[job.drive_type ?? ''] ?? '-'}
                  </span>
                  <span className="text-slate-500">Durak / Kapasite</span>
                  <span className="text-slate-300">
                    {job.stops ?? '-'} durak · {job.capacity_kg ?? '-'} kg
                  </span>
                  {job.control_panel_brand && (
                    <>
                      <span className="text-slate-500">Kumanda</span>
                      <span className="text-slate-300">{job.control_panel_brand}</span>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Zaman çizgisi */}
            <div className="surface-flat p-3.5">
              <p className="mb-2 text-xs font-semibold text-slate-300">İş akışı</p>
              <div className="space-y-1.5 text-[11px]">
                {[
                  ['Atandı', job.created_at],
                  ['Kabul', job.accepted_at],
                  ['Yola çıkış', job.en_route_at],
                  ['Varış', job.arrived_at],
                  ['Başlangıç', job.started_at],
                  ['Bitiş', job.completed_at],
                ].map(([label, at]) => (
                  <div key={label as string} className="flex items-center justify-between">
                    <span className={at ? 'text-slate-300' : 'text-slate-600'}>{label}</span>
                    <span className={at ? 'text-slate-400' : 'text-slate-700'}>
                      {at ? formatTime(at as string) : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {job.completed_at && job.work_done && (
              <div className="surface-flat p-3.5">
                <p className="mb-1 text-xs font-semibold text-slate-300">Servis raporu</p>
                {job.diagnosis && (
                  <p className="text-[11px] text-slate-400">
                    <span className="text-slate-500">Tespit: </span>
                    {job.diagnosis}
                  </p>
                )}
                <p className="mt-1 text-[11px] text-slate-400">
                  <span className="text-slate-500">Yapılan: </span>
                  {job.work_done}
                </p>
              </div>
            )}
          </div>
        )}

        {tab === 'foto' && (
          <PhotoCapture
            workOrderId={job.id}
            organizationId={organizationId}
            position={position}
          />
        )}

        {tab === 'malzeme' && (
          <MaterialPicker
            workOrderId={job.id}
            organizationId={organizationId}
            technicianId={technicianId}
          />
        )}

        {tab === 'kontrol' && (
          <div className="space-y-1.5">
            <p className="mb-2 text-xs text-slate-400">
              {checklist.filter((c) => c.d).length}/{checklist.length} madde tamamlandı
            </p>
            {checklist.map((c, i) => (
              <button
                key={i}
                onClick={() =>
                  setChecklist((prev) =>
                    prev.map((item, idx) => (idx === i ? { ...item, d: !item.d } : item))
                  )
                }
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition',
                  c.d
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-slate-700 bg-slate-900/60'
                )}
              >
                <span
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs',
                    c.d
                      ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                      : 'border-slate-600 text-transparent'
                  )}
                >
                  ✓
                </span>
                <span className={cn('text-xs', c.d ? 'text-slate-200' : 'text-slate-400')}>
                  {c.k}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Ana aksiyon butonu */}
      {nextAction && (
        <div className="safe-bottom fixed bottom-[57px] left-0 right-0 z-30 border-t border-slate-800 bg-slate-950/95 px-4 py-3 backdrop-blur">
          <button
            onClick={handleAction}
            disabled={busy}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-bold transition active:scale-[0.98] disabled:opacity-60',
              nextAction.key === 'complete'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-amber-500 text-slate-950'
            )}
          >
            {busy ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <nextAction.icon className="h-5 w-5" />
            )}
            {nextAction.label}
          </button>
        </div>
      )}

      {showComplete && (
        <CompleteSheet
          job={job}
          checklist={checklist}
          position={position}
          organizationId={organizationId}
          onClose={() => setShowComplete(false)}
          onComplete={async (payload) => {
            await act(job.id, 'complete', payload, position);
            setShowComplete(false);
          }}
        />
      )}
    </div>
  );
}
