import Link from 'next/link';
import { Award, Battery, MapPin, Phone, Truck } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Badge, PageHeader } from '@/components/ui';
import {
  SKILL_LABEL,
  TECH_STATUS_DOT,
  TECH_STATUS_LABEL,
  type TechnicianStatus,
  type UserRole,
} from '@/lib/constants';
import { cn, formatDuration, formatTL, initials, timeAgo, whatsappLink } from '@/lib/utils';
import { TechnicianCreateButton } from '@/components/admin/technician-create';
import { TechnicianActions } from '@/components/admin/technician-actions';
import { TechnicianEditButton } from '@/components/admin/technician-edit';
import { PendingInvites, type Invite } from '@/components/admin/pending-invites';

export const dynamic = 'force-dynamic';

export default async function TechniciansPage() {
  const supabase = await createClient();

  const [{ data: technicians }, { data: performance }, { data: live }, { data: invites }] =
    await Promise.all([
      supabase.from('v_technicians').select('*').order('is_active', { ascending: false }).order('full_name'),
      supabase.from('v_technician_performance').select('*'),
      supabase.from('v_technicians_live').select('*'),
      supabase
        .from('invitations')
        .select('id, code, full_name, role, expires_at')
        .is('used_at', null)
        .is('revoked_at', null)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false }),
    ]);

  const perfById = new Map((performance ?? []).map((p) => [p.technician_id, p]));
  const liveById = new Map((live ?? []).map((l) => [l.id, l]));

  const rows = technicians ?? [];
  const active = rows.filter((t) => t.is_active);
  const passive = rows.filter((t) => !t.is_active);

  return (
    <div>
      <PageHeader
        title="Personel"
        description="Ekip yetkinlikleri, anlık durum ve performans"
        action={<TechnicianCreateButton />}
      />

      <PendingInvites invites={(invites ?? []) as Invite[]} />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {active.map((t) => {
          const perf = perfById.get(t.id);
          const status = liveById.get(t.id);
          const certs = (t.certifications ?? []) as { name: string; valid_until?: string }[];

          return (
            <div key={t.id} className="surface p-4">
              <div className="mb-3 flex items-start gap-3">
                <div className="relative">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-700 text-sm font-bold text-slate-200">
                    {initials(t.full_name)}
                  </div>
                  <span
                    className={cn(
                      'absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-slate-900',
                      TECH_STATUS_DOT[t.status as TechnicianStatus]
                    )}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-100">{t.full_name}</p>
                  <p className="text-[11px] text-slate-500">
                    {t.employee_code ? t.employee_code + ' · ' : ''}
                    {TECH_STATUS_LABEL[t.status as TechnicianStatus]}
                  </p>
                </div>
                {!t.profile_id && (
                  <Badge className="border-amber-500/30 bg-amber-500/15 text-amber-300">
                    kayıt bekliyor
                  </Badge>
                )}
                {status?.open_jobs ? (
                  <Badge className="border-sky-500/30 bg-sky-500/15 text-sky-300">
                    {status.open_jobs} açık iş
                  </Badge>
                ) : null}
              </div>

              <div className="mb-3 space-y-1.5 text-[11px] text-slate-400">
                {t.phone && (
                  <div className="flex items-center gap-3">
                    <a href={'tel:' + t.phone} className="flex items-center gap-1.5 text-sky-400">
                      <Phone className="h-3 w-3" />
                      {t.phone}
                    </a>
                    <a
                      href={whatsappLink(t.phone) ?? '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-400 hover:underline"
                    >
                      WhatsApp
                    </a>
                  </div>
                )}
                {t.vehicle_plate && (
                  <p className="flex items-center gap-1.5">
                    <Truck className="h-3 w-3 text-slate-600" />
                    {t.vehicle_plate}
                  </p>
                )}
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3 w-3 text-slate-600" />
                  {t.last_location_at ? 'Konum ' + timeAgo(t.last_location_at) : 'Konum yok'}
                </p>
                {t.battery_level != null && (
                  <p className="flex items-center gap-1.5">
                    <Battery
                      className={cn(
                        'h-3 w-3',
                        t.battery_level < 20 ? 'text-red-400' : 'text-slate-600'
                      )}
                    />
                    %{t.battery_level} pil
                  </p>
                )}
              </div>

              <div className="mb-3 flex flex-wrap gap-1">
                {(t.skills ?? []).map((s) => (
                  <Badge key={s} className="border-sky-500/30 bg-sky-500/10 text-sky-300">
                    {SKILL_LABEL[s] ?? s}
                  </Badge>
                ))}
                {(t.skills ?? []).length === 0 && (
                  <span className="text-[10px] text-amber-400">
                    Yetkinlik girilmemiş — otomatik atamada geri sıraya düşer
                  </span>
                )}
              </div>

              {(t.brands ?? []).length > 0 && (
                <p className="mb-3 text-[11px] text-slate-500">
                  Marka: {(t.brands ?? []).map((b) => b.toUpperCase()).join(', ')}
                </p>
              )}

              {certs.length > 0 && (
                <div className="mb-3 space-y-1">
                  {certs.map((c, i) => (
                    <p key={i} className="flex items-start gap-1.5 text-[10px] text-slate-500">
                      <Award className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500/70" />
                      <span>
                        {c.name}
                        {c.valid_until && (
                          <span className="text-slate-600">
                            {' '}
                            · {new Date(c.valid_until).getFullYear()} sonuna kadar
                          </span>
                        )}
                      </span>
                    </p>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-4 gap-1 border-t border-slate-800 pt-2.5 text-center">
                <div>
                  <p className="text-sm font-bold text-slate-200">{perf?.jobs_today ?? 0}</p>
                  <p className="text-[9px] text-slate-500">bugün</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-200">{perf?.jobs_30d ?? 0}</p>
                  <p className="text-[9px] text-slate-500">30 gün</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-200">
                    {formatDuration(perf?.avg_duration_min)}
                  </p>
                  <p className="text-[9px] text-slate-500">ort. süre</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-emerald-400">
                    {formatTL(perf?.revenue_30d ?? 0)}
                  </p>
                  <p className="text-[9px] text-slate-500">30 gün ciro</p>
                </div>
              </div>

              {status?.active_wo_number && (
                <Link
                  href={'/admin/is-emirleri/' + status.active_work_order_id}
                  className="mt-2.5 block rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-300"
                >
                  Şu an: {status.active_wo_number}
                </Link>
              )}

              <div className="mt-2.5 flex items-center justify-between">
                <TechnicianEditButton technician={{ ...t, id: t.id!, full_name: t.full_name ?? '' }} />
                <TechnicianActions
                  technicianId={t.id!}
                  fullName={t.full_name ?? ''}
                  isActive={true}
                  openJobs={Number(status?.open_jobs ?? 0)}
                />
              </div>
            </div>
          );
        })}
      </div>

      {passive.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 text-sm font-semibold text-slate-400">
            İşten ayrılanlar ({passive.length})
          </h2>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {passive.map((t) => (
              <div key={t.id} className="surface p-4 opacity-60">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-slate-400">
                    {initials(t.full_name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-300">{t.full_name}</p>
                    <p className="text-[11px] text-slate-600">
                      {t.employee_code ?? ''} {t.phone ?? ''}
                    </p>
                  </div>
                </div>
                <TechnicianActions
                  technicianId={t.id!}
                  fullName={t.full_name ?? ''}
                  isActive={false}
                  openJobs={0}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
