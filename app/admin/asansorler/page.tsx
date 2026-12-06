import Link from 'next/link';
import { AlertTriangle, ArrowUpDown, CalendarClock } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Badge, PageHeader, StatCard } from '@/components/ui';
import { ELEVATOR_TYPE_LABEL, LABEL_COLORS } from '@/lib/constants';
import { formatDate, formatTL } from '@/lib/utils';
import { MaintenanceButton } from '@/components/admin/maintenance-button';

export const dynamic = 'force-dynamic';

export default async function ElevatorsPage() {
  const supabase = await createClient();

  const { data: health } = await supabase
    .from('v_elevator_health')
    .select('*')
    .order('breakdowns_12m', { ascending: false });

  const rows = health ?? [];
  const today = new Date().toISOString().slice(0, 10);
  const overdue = rows.filter((r) => r.next_maintenance_due && r.next_maintenance_due < today);
  const redLabel = rows.filter((r) => r.inspection_label === 'red');
  const modernization = rows.filter((r) => r.health_flag === 'modernization');

  return (
    <div>
      <PageHeader
        title="Asansör Envanteri"
        description="Bakım takvimi, muayene etiketleri ve arıza geçmişi"
        action={<MaintenanceButton />}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Toplam Asansör" value={rows.length} icon={<ArrowUpDown className="h-4 w-4" />} />
        <StatCard
          label="Bakımı Gecikmiş"
          value={overdue.length}
          tone={overdue.length ? 'danger' : 'success'}
          icon={<CalendarClock className="h-4 w-4" />}
        />
        <StatCard
          label="Kırmızı Etiket"
          value={redLabel.length}
          hint="Hizmet dışı bırakılmalı"
          tone={redLabel.length ? 'danger' : 'success'}
          icon={<AlertTriangle className="h-4 w-4" />}
        />
        <StatCard
          label="Modernizasyon Adayı"
          value={modernization.length}
          hint="4+ arıza / 12 ay"
          tone={modernization.length ? 'warning' : 'default'}
        />
      </div>

      <div className="surface overflow-x-auto p-0">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="border-b border-slate-800 text-left text-[11px] uppercase tracking-wide text-slate-500">
              <th className="px-3 py-2.5">Asansör</th>
              <th className="px-3 py-2.5">Bina / Müşteri</th>
              <th className="px-3 py-2.5">Tip</th>
              <th className="px-3 py-2.5">Etiket</th>
              <th className="px-3 py-2.5">Sonraki Bakım</th>
              <th className="px-3 py-2.5 text-center">12 Ay Arıza</th>
              <th className="px-3 py-2.5 text-right">Parça Maliyeti</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => {
              const isOverdue = e.next_maintenance_due && e.next_maintenance_due < today;
              return (
                <tr
                  key={e.elevator_id}
                  className="border-b border-slate-800/60 transition hover:bg-slate-800/40"
                >
                  <td className="px-3 py-2.5">
                    <Link
                      href={'/admin/asansorler/' + e.elevator_id}
                      className="text-xs font-semibold text-slate-100 hover:text-amber-300"
                    >
                      {e.code}
                    </Link>
                    <p className="text-[10px] text-slate-500">
                      {e.brand} {e.model}
                      {e.age_years ? ' · ' + e.age_years + ' yaş' : ''}
                    </p>
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="truncate text-xs text-slate-300">{e.site_name}</p>
                    <p className="truncate text-[10px] text-slate-500">{e.customer_name}</p>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-slate-400">
                    {ELEVATOR_TYPE_LABEL[e.elevator_type ?? ''] ?? '-'}
                  </td>
                  <td className="px-3 py-2.5">
                    {e.inspection_label && (
                      <Badge className={LABEL_COLORS[e.inspection_label]?.className}>
                        {LABEL_COLORS[e.inspection_label]?.label}
                      </Badge>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={'text-xs ' + (isOverdue ? 'font-semibold text-red-400' : 'text-slate-400')}
                    >
                      {formatDate(e.next_maintenance_due)}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <span
                      className={
                        'text-xs font-semibold ' +
                        (Number(e.breakdowns_12m) >= 4
                          ? 'text-red-400'
                          : Number(e.breakdowns_12m) >= 3
                            ? 'text-orange-400'
                            : 'text-slate-400')
                      }
                    >
                      {e.breakdowns_12m}
                    </span>
                    {Number(e.entrapments_12m) > 0 && (
                      <span className="ml-1 text-[10px] text-red-400">
                        ({e.entrapments_12m} mahsur)
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right text-xs text-slate-300">
                    {formatTL(Number(e.parts_cost_12m))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
