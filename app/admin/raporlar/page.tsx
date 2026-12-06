import { Calendar } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Badge, PageHeader, StatCard } from '@/components/ui';
import { TYPE_LABEL, type WorkOrderType } from '@/lib/constants';
import { formatDuration, formatTL } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function ReportsPage() {
  const supabase = await createClient();

  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const since7 = new Date(Date.now() - 7 * 864e5).toISOString();

  const [{ data: performance }, { data: orders }, { data: health }] = await Promise.all([
    supabase.from('v_technician_performance').select('*').order('jobs_30d', { ascending: false }),
    supabase
      .from('v_work_orders')
      .select('type, status, duration_minutes, travel_minutes, total_amount, customer_name, site_name, sla_breached, completed_at, created_at')
      .gte('created_at', since),
    supabase
      .from('v_elevator_health')
      .select('customer_name, breakdowns_12m, entrapments_12m, parts_cost_12m')
      .order('breakdowns_12m', { ascending: false })
      .limit(10),
  ]);

  // Haftalık özet: en çok iş biten teknisyen + en çok arızalanan bina (son 7 gün)
  const topTechWeek = [...(performance ?? [])]
    .filter((p) => Number(p.jobs_7d) > 0)
    .sort((a, b) => Number(b.jobs_7d) - Number(a.jobs_7d))[0];

  const weeklyBreakdownsBySite = new Map<string, number>();
  for (const r of orders ?? []) {
    if (new Date(r.created_at!) < new Date(since7)) continue;
    if (r.type !== 'breakdown' && r.type !== 'entrapment') continue;
    const key = r.site_name ?? '—';
    weeklyBreakdownsBySite.set(key, (weeklyBreakdownsBySite.get(key) ?? 0) + 1);
  }
  const topSiteWeek = Array.from(weeklyBreakdownsBySite.entries()).sort((a, b) => b[1] - a[1])[0];

  const rows = orders ?? [];
  const completed = rows.filter((r) => r.completed_at);
  const avgDuration = completed.length
    ? Math.round(completed.reduce((s, r) => s + (r.duration_minutes ?? 0), 0) / completed.length)
    : 0;
  const avgTravel = completed.length
    ? Math.round(completed.reduce((s, r) => s + (r.travel_minutes ?? 0), 0) / completed.length)
    : 0;
  const revenue = completed.reduce((s, r) => s + Number(r.total_amount ?? 0), 0);
  const slaBreaches = completed.filter((r) => r.sla_breached).length;
  const slaRate = completed.length
    ? Math.round(((completed.length - slaBreaches) / completed.length) * 100)
    : 100;

  // Tip dağılımı
  const byType = new Map<string, number>();
  for (const r of rows) byType.set(r.type!, (byType.get(r.type!) ?? 0) + 1);
  const typeRows = Array.from(byType.entries()).sort((a, b) => b[1] - a[1]);
  const maxType = Math.max(...typeRows.map(([, v]) => v), 1);

  // En çok arıza çıkaran müşteriler
  const byCustomer = new Map<string, { count: number; cost: number }>();
  for (const h of health ?? []) {
    const key = h.customer_name ?? '—';
    const cur = byCustomer.get(key) ?? { count: 0, cost: 0 };
    cur.count += Number(h.breakdowns_12m ?? 0);
    cur.cost += Number(h.parts_cost_12m ?? 0);
    byCustomer.set(key, cur);
  }
  const customerRows = Array.from(byCustomer.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 8);

  return (
    <div>
      <PageHeader title="Raporlar" description="Son 30 günün operasyon karnesi" />

      <div className="surface mb-4 flex flex-wrap items-center gap-x-8 gap-y-3 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <Calendar className="h-4 w-4 text-amber-400" />
          Bu Hafta
        </div>
        <div>
          <p className="text-[11px] text-slate-500">En çok iş biten</p>
          {topTechWeek ? (
            <p className="text-sm font-semibold text-slate-100">
              {topTechWeek.full_name}{' '}
              <span className="font-normal text-slate-400">— {topTechWeek.jobs_7d} iş</span>
            </p>
          ) : (
            <p className="text-sm text-slate-500">Bu hafta henüz iş tamamlanmadı</p>
          )}
        </div>
        <div>
          <p className="text-[11px] text-slate-500">En çok arızalanan bina</p>
          {topSiteWeek ? (
            <p className="text-sm font-semibold text-slate-100">
              {topSiteWeek[0]}{' '}
              <Badge className="ml-1 border-orange-500/30 bg-orange-500/15 text-orange-300">
                {topSiteWeek[1]} arıza
              </Badge>
            </p>
          ) : (
            <p className="text-sm text-slate-500">Bu hafta arıza kaydı yok</p>
          )}
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Tamamlanan İş" value={completed.length} hint={rows.length + ' toplam kayıt'} />
        <StatCard label="Ort. İş Süresi" value={formatDuration(avgDuration)} />
        <StatCard label="Ort. Yol Süresi" value={formatDuration(avgTravel)} />
        <StatCard
          label="SLA Uyumu"
          value={'%' + slaRate}
          hint={slaBreaches + ' gecikme'}
          tone={slaRate >= 90 ? 'success' : slaRate >= 75 ? 'warning' : 'danger'}
        />
        <StatCard label="Ciro" value={formatTL(revenue)} tone="success" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Teknisyen performansı */}
        <div className="surface p-4">
          <h3 className="mb-3 text-sm font-semibold text-slate-200">Teknisyen Performansı</h3>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-left text-[10px] uppercase text-slate-500">
                <th className="pb-2">Teknisyen</th>
                <th className="pb-2 text-center">Bugün</th>
                <th className="pb-2 text-center">30 Gün</th>
                <th className="pb-2 text-center">Ort. Süre</th>
                <th className="pb-2 text-center">SLA</th>
                <th className="pb-2 text-right">Ciro</th>
              </tr>
            </thead>
            <tbody>
              {(performance ?? []).map((p) => (
                <tr key={p.technician_id} className="border-b border-slate-800/50">
                  <td className="py-2 text-slate-200">{p.full_name}</td>
                  <td className="py-2 text-center text-slate-300">{p.jobs_today}</td>
                  <td className="py-2 text-center font-semibold text-slate-100">{p.jobs_30d}</td>
                  <td className="py-2 text-center text-slate-400">
                    {formatDuration(p.avg_duration_min)}
                  </td>
                  <td className="py-2 text-center">
                    <span
                      className={
                        Number(p.sla_breaches_30d) > 0 ? 'text-amber-400' : 'text-emerald-400'
                      }
                    >
                      {Number(p.sla_breaches_30d) > 0 ? p.sla_breaches_30d + ' gecikme' : 'temiz'}
                    </span>
                  </td>
                  <td className="py-2 text-right text-slate-200">
                    {formatTL(Number(p.revenue_30d))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* İş tipi dağılımı */}
        <div className="surface p-4">
          <h3 className="mb-3 text-sm font-semibold text-slate-200">İş Tipi Dağılımı</h3>
          <div className="space-y-2.5">
            {typeRows.map(([type, count]) => (
              <div key={type}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-slate-300">{TYPE_LABEL[type as WorkOrderType]}</span>
                  <span className="text-slate-400">{count}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-amber-500"
                    style={{ width: (count / maxType) * 100 + '%' }}
                  />
                </div>
              </div>
            ))}
            {typeRows.length === 0 && (
              <p className="py-4 text-center text-xs text-slate-500">Veri yok.</p>
            )}
          </div>
        </div>

        {/* En çok arıza çıkaran müşteriler */}
        <div className="surface p-4 lg:col-span-2">
          <h3 className="mb-3 text-sm font-semibold text-slate-200">
            En Çok Arıza Çıkaran Müşteriler (12 ay)
          </h3>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-left text-[10px] uppercase text-slate-500">
                <th className="pb-2">Müşteri</th>
                <th className="pb-2 text-center">Arıza Sayısı</th>
                <th className="pb-2 text-right">Parça Maliyeti</th>
                <th className="pb-2 text-right">Değerlendirme</th>
              </tr>
            </thead>
            <tbody>
              {customerRows.map(([name, v]) => (
                <tr key={name} className="border-b border-slate-800/50">
                  <td className="py-2 text-slate-200">{name}</td>
                  <td className="py-2 text-center font-semibold text-slate-100">{v.count}</td>
                  <td className="py-2 text-right text-slate-300">{formatTL(v.cost)}</td>
                  <td className="py-2 text-right">
                    <span
                      className={
                        v.count >= 4 ? 'text-orange-400' : v.count >= 3 ? 'text-amber-400' : 'text-slate-500'
                      }
                    >
                      {v.count >= 4
                        ? 'Modernizasyon teklifi'
                        : v.count >= 3
                          ? 'Yakın takip'
                          : 'Normal'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
