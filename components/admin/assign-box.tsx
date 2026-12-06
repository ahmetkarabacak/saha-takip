'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Award, Loader2, Navigation, Sparkles } from 'lucide-react';
import { assignTo, autoAssign } from '@/app/admin/actions';
import { Badge } from '@/components/ui';
import { TECH_STATUS_DOT, TECH_STATUS_LABEL, type TechnicianStatus } from '@/lib/constants';
import { cn } from '@/lib/utils';

type Candidate = {
  technician_id: string;
  full_name: string;
  status: TechnicianStatus;
  distance_km: number | null;
  eta_minutes: number | null;
  open_jobs: number;
  skill_match: boolean;
  brand_match: boolean;
  score: number;
  reason: string;
};

export function AssignBox({
  workOrderId,
  candidates,
}: {
  workOrderId: string;
  candidates: Candidate[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function run(fn: () => Promise<{ ok: boolean; message: string }>, key: string) {
    setBusy(key);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) setError(res.message);
      setBusy(null);
      router.refresh();
    });
  }

  return (
    <div className="surface border-amber-500/30 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-200">
          <Sparkles className="h-4 w-4 text-amber-400" />
          Atama Önerisi
        </h3>
        <button
          onClick={() => run(() => autoAssign(workOrderId), 'auto')}
          disabled={pending}
          className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
        >
          {busy === 'auto' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          En uygunu ata
        </button>
      </div>

      {error && (
        <p className="mb-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      )}

      <div className="space-y-2">
        {candidates.length === 0 && (
          <p className="py-3 text-center text-xs text-slate-500">
            Uygun teknisyen bulunamadı. Ekibin konum paylaşımı açık mı?
          </p>
        )}

        {candidates.map((c, i) => (
          <div
            key={c.technician_id}
            className={cn(
              'flex items-center gap-3 rounded-xl border p-2.5',
              i === 0 ? 'border-amber-500/40 bg-amber-500/5' : 'border-slate-700/60 bg-slate-900/40'
            )}
          >
            <span className={cn('h-2 w-2 shrink-0 rounded-full', TECH_STATUS_DOT[c.status])} />

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-semibold text-slate-100">{c.full_name}</span>
                {i === 0 && (
                  <Badge className="border-amber-500/30 bg-amber-500/15 text-amber-300">
                    en uygun
                  </Badge>
                )}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                <span className="flex items-center gap-1">
                  <Navigation className="h-3 w-3" />
                  {c.distance_km != null ? c.distance_km + ' km' : 'konum yok'}
                  {c.eta_minutes ? ' · ~' + c.eta_minutes + ' dk' : ''}
                </span>
                <span>{TECH_STATUS_LABEL[c.status]}</span>
                <span>{c.open_jobs} açık iş</span>
                {c.skill_match && (
                  <span className="flex items-center gap-0.5 text-emerald-400">
                    <Award className="h-3 w-3" /> yetkin
                  </span>
                )}
                {c.brand_match && <span className="text-sky-400">marka uyumlu</span>}
              </div>
            </div>

            <button
              onClick={() => run(() => assignTo(workOrderId, c.technician_id), c.technician_id)}
              disabled={pending}
              className="shrink-0 rounded-lg border border-slate-600 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-amber-500/50 hover:text-amber-300 disabled:opacity-60"
            >
              {busy === c.technician_id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                'Ata'
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
