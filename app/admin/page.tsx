import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpDown,
  CalendarClock,
  CheckCircle2,
  Clock,
  Package,
  TrendingUp,
  Users,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Badge, PageHeader, StatCard } from '@/components/ui';
import { DispatchPanel } from '@/components/admin/dispatch-panel';
import { LABEL_COLORS } from '@/lib/constants';
import { formatDate, formatDuration, formatTL } from '@/lib/utils';

export const dynamic = 'force-dynamic';

type Stats = {
  open_orders: number;
  unassigned: number;
  entrapments_open: number;
  sla_risk: number;
  completed_today: number;
  avg_duration_today: number;
  technicians_online: number;
  technicians_available: number;
  technicians_total: number;
  maintenance_due_7d: number;
  maintenance_overdue: number;
  revenue_month: number;
  low_stock_count: number;
  critical_elevators: number;
};

export default async function DashboardPage() {
  const supabase = await createClient();

  const [{ data: statsData }, { data: dueElevators }, { data: lowStock }, { data: risky }] =
    await Promise.all([
      supabase.rpc('dashboard_stats'),
      supabase
        .from('elevators')
        .select('id, code, next_maintenance_due, inspection_label, sites(name)')
        .lte('next_maintenance_due', new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10))
        .eq('is_active', true)
        .order('next_maintenance_due')
        .limit(6),
      supabase
        .from('v_stock_levels')
        .select('material_name, quantity, min_level, location_name, location_type')
        .eq('is_low', true)
        .order('quantity')
        .limit(6),
      supabase
        .from('v_elevator_health')
        .select('elevator_id, code, site_name, customer_name, breakdowns_12m, health_flag, age_years')
        .neq('health_flag', 'ok')
        .order('breakdowns_12m', { ascending: false })
        .limit(5),
    ]);

  const stats = (statsData ?? {}) as unknown as Stats;

  return (
    <div>
      <PageHeader
        title="Operasyon Paneli"
        description="Sahadaki ekip, açık işler ve günün özeti"
        action={
          <Link
            href="/admin/is-emirleri?yeni=1"
            className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
          >
            + Yeni İş Emri
          </Link>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-6">
        <StatCard
          label="Açık İş"
          value={stats.open_orders ?? 0}
          hint={(stats.unassigned ?? 0) + ' atama bekliyor'}
          icon={<Clock className="h-4 w-4" />}
          tone={stats.unassigned > 0 ? 'warning' : 'default'}
        />
        <StatCard
          label="Mahsur Kalma"
          value={stats.entrapments_open ?? 0}
          hint="Kritik müdahale"
          icon={<AlertTriangle className="h-4 w-4" />}
          tone={stats.entrapments_open > 0 ? 'danger' : 'default'}
        />
        <StatCard
          label="SLA Riski"
          value={stats.sla_risk ?? 0}
          hint="30 dk içinde dolacak"
          icon={<Clock className="h-4 w-4" />}
          tone={stats.sla_risk > 0 ? 'danger' : 'success'}
        />
        <StatCard
          label="Bugün Biten"
          value={stats.completed_today ?? 0}
          hint={'Ort. ' + formatDuration(stats.avg_duration_today)}
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="success"
        />
        <StatCard
          label="Sahadaki Ekip"
          value={(stats.technicians_online ?? 0) + ' / ' + (stats.technicians_total ?? 0)}
          hint={(stats.technicians_available ?? 0) + ' boşta'}
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Aylık Ciro"
          value={formatTL(stats.revenue_month)}
          hint="Tamamlanan işler"
          icon={<TrendingUp className="h-4 w-4" />}
        />
      </div>

      <DispatchPanel />

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {/* Bakım gündemi */}
        <div className="surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-200">
              <CalendarClock className="h-4 w-4 text-sky-400" />
              Bakım Gündemi
            </h3>
            <Badge
              className={
                stats.maintenance_overdue > 0
                  ? 'border-red-500/30 bg-red-500/15 text-red-300'
                  : 'border-slate-600/40 bg-slate-600/15 text-slate-300'
              }
            >
              {stats.maintenance_overdue ?? 0} gecikmiş
            </Badge>
          </div>
          <div className="space-y-2">
            {(dueElevators ?? []).map((e) => {
              const overdue = e.next_maintenance_due
                ? new Date(e.next_maintenance_due) < new Date()
                : false;
              const site = e.sites as { name?: string } | null;
              return (
                <div key={e.id} className="flex items-center gap-2">
                  <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-slate-600" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs text-slate-200">
                      {site?.name} · {e.code}
                    </p>
                  </div>
                  <span
                    className={
                      'shrink-0 text-[11px] ' + (overdue ? 'text-red-400' : 'text-slate-500')
                    }
                  >
                    {formatDate(e.next_maintenance_due)}
                  </span>
                </div>
              );
            })}
            {(dueElevators ?? []).length === 0 && (
              <p className="py-3 text-center text-xs text-slate-500">
                Önümüzdeki 7 günde bakım yok.
              </p>
            )}
          </div>
        </div>

        {/* Riskli asansörler */}
        <div className="surface p-4">
          <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
            <AlertTriangle className="h-4 w-4 text-orange-400" />
            Tekrarlayan Arıza
          </h3>
          <div className="space-y-2.5">
            {(risky ?? []).map((r) => (
              <Link
                key={r.elevator_id}
                href={'/admin/asansorler/' + r.elevator_id}
                className="block rounded-lg px-1 py-0.5 transition hover:bg-slate-800/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 truncate text-xs font-medium text-slate-200">
                    {r.site_name} · {r.code}
                  </p>
                  <Badge
                    className={
                      r.health_flag === 'modernization'
                        ? LABEL_COLORS.red.className
                        : LABEL_COLORS.yellow.className
                    }
                  >
                    {r.breakdowns_12m} arıza
                  </Badge>
                </div>
                <p className="truncate text-[11px] text-slate-500">
                  {r.customer_name}
                  {r.age_years ? ' · ' + r.age_years + ' yaşında' : ''}
                  {r.health_flag === 'modernization' ? ' · modernizasyon önerilir' : ''}
                </p>
              </Link>
            ))}
            {(risky ?? []).length === 0 && (
              <p className="py-3 text-center text-xs text-slate-500">Riskli asansör yok.</p>
            )}
          </div>
        </div>

        {/* Kritik stok */}
        <div className="surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-200">
              <Package className="h-4 w-4 text-violet-400" />
              Kritik Stok
            </h3>
            <Badge className="border-slate-600/40 bg-slate-600/15 text-slate-300">
              {stats.low_stock_count ?? 0}
            </Badge>
          </div>
          <div className="space-y-2">
            {(lowStock ?? []).map((s, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs text-slate-200">{s.material_name}</p>
                  <p className="truncate text-[10px] text-slate-500">
                    {s.location_type === 'vehicle' ? '🚐 ' : '🏭 '}
                    {s.location_name}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] font-semibold text-orange-400">
                  {Number(s.quantity)} / {Number(s.min_level)}
                </span>
              </div>
            ))}
            {(lowStock ?? []).length === 0 && (
              <p className="py-3 text-center text-xs text-slate-500">Stok seviyeleri normal.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
