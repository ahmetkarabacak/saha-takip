import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AlertTriangle, ArrowLeft, QrCode } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Badge, Card, Field, PageHeader, StatCard } from '@/components/ui';
import {
  DRIVE_TYPE_LABEL,
  ELEVATOR_TYPE_LABEL,
  LABEL_COLORS,
  STATUS_COLOR,
  STATUS_LABEL,
  TYPE_LABEL,
} from '@/lib/constants';
import { formatDate, formatDuration, formatTL } from '@/lib/utils';
import { ElevatorEditButton } from '@/components/admin/elevator-form';
import { InspectionUpdateButton } from '@/components/admin/inspection-form';
import { PreferredTechnicianSelect } from '@/components/admin/preferred-technician';

export const dynamic = 'force-dynamic';

export default async function ElevatorDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: elevator } = await supabase
    .from('elevators')
    .select('*, sites(id, name, address, customers(id, name))')
    .eq('id', id)
    .maybeSingle();
  if (!elevator) notFound();

  const [{ data: health }, { data: orders }, { data: plan }, { data: technicians }] = await Promise.all([
    supabase.from('v_elevator_health').select('*').eq('elevator_id', id).maybeSingle(),
    supabase
      .from('v_work_orders')
      .select('*')
      .eq('elevator_id', id)
      .order('created_at', { ascending: false })
      .limit(40),
    supabase.from('maintenance_plans').select('*').eq('elevator_id', id).maybeSingle(),
    supabase.from('technicians').select('id, full_name').eq('is_active', true).order('full_name'),
  ]);

  const site = elevator.sites as {
    id: string;
    name: string;
    address: string;
    customers: { id: string; name: string } | null;
  } | null;

  const completed = (orders ?? []).filter((o) => o.completed_at);
  const avgDuration = completed.length
    ? Math.round(completed.reduce((s, o) => s + (o.duration_minutes ?? 0), 0) / completed.length)
    : 0;

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        href="/admin/asansorler"
        className="mb-4 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Envantere dön
      </Link>

      <PageHeader
        title={site?.name + ' · ' + elevator.code}
        description={[elevator.brand, elevator.model, site?.address].filter(Boolean).join(' · ')}
        action={
          <div className="flex items-center gap-2">
            {elevator.inspection_label && elevator.inspection_label !== 'none' && (
              <Badge className={LABEL_COLORS[elevator.inspection_label]?.className}>
                {LABEL_COLORS[elevator.inspection_label]?.label}
              </Badge>
            )}
            <InspectionUpdateButton
              elevatorId={elevator.id}
              currentLabel={elevator.inspection_label}
              currentBody={elevator.inspection_body}
            />
            <ElevatorEditButton elevator={elevator} />
          </div>
        }
      />

      {health?.health_flag === 'modernization' && (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-orange-500/40 bg-orange-500/10 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-orange-400" />
          <div>
            <p className="text-sm font-semibold text-orange-300">Modernizasyon önerisi</p>
            <p className="mt-0.5 text-xs text-orange-200/80">
              Bu asansör son 12 ayda {health.breakdowns_12m} kez arızalandı ve{' '}
              {formatTL(Number(health.parts_cost_12m))} parça maliyeti çıkardı. Tek tek parça
              değiştirmek yerine komple yenileme teklifi hazırlamak daha kârlı olabilir.
            </p>
          </div>
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="12 Aylık Arıza" value={health?.breakdowns_12m ?? 0} tone={Number(health?.breakdowns_12m) >= 3 ? 'warning' : 'default'} />
        <StatCard label="Mahsur Kalma" value={health?.entrapments_12m ?? 0} tone={Number(health?.entrapments_12m) > 0 ? 'danger' : 'default'} />
        <StatCard label="Parça Maliyeti" value={formatTL(Number(health?.parts_cost_12m ?? 0))} hint="son 12 ay" />
        <StatCard label="Ort. Müdahale" value={formatDuration(avgDuration)} hint={completed.length + ' iş'} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h3 className="mb-3 text-sm font-semibold text-slate-200">Servis Geçmişi</h3>
          <div className="space-y-1.5">
            {(orders ?? []).map((o) => (
              <Link
                key={o.id}
                href={'/admin/is-emirleri/' + o.id}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition hover:bg-slate-800/50"
              >
                <span className="w-16 shrink-0 text-[10px] text-slate-600">
                  {formatDate(o.created_at)}
                </span>
                <span className="min-w-0 flex-1 truncate text-xs text-slate-300">{o.title}</span>
                <span className="shrink-0 text-[10px] text-slate-500">{TYPE_LABEL[o.type!]}</span>
                <span className="w-14 shrink-0 text-right text-[10px] text-slate-500">
                  {o.technician_name?.split(' ')[0] ?? '—'}
                </span>
                <Badge className={STATUS_COLOR[o.status!]}>{STATUS_LABEL[o.status!]}</Badge>
              </Link>
            ))}
            {(orders ?? []).length === 0 && (
              <p className="py-4 text-center text-xs text-slate-500">Kayıt yok.</p>
            )}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <h3 className="mb-3 text-sm font-semibold text-slate-200">Teknik Bilgiler</h3>
            <div className="space-y-2.5">
              <Field label="Müşteri" value={
                site?.customers ? (
                  <Link href={'/admin/musteriler/' + site.customers.id} className="text-amber-400 hover:underline">
                    {site.customers.name}
                  </Link>
                ) : '-'
              } />
              <Field label="Kayıt No" value={elevator.registration_no} />
              <Field label="Seri No" value={elevator.serial_no} />
              <Field label="Tip" value={ELEVATOR_TYPE_LABEL[elevator.elevator_type] ?? elevator.elevator_type} />
              <Field label="Tahrik" value={DRIVE_TYPE_LABEL[elevator.drive_type] ?? elevator.drive_type} />
              <Field label="Kumanda" value={elevator.control_panel_brand} />
              <Field label="Kapasite" value={(elevator.capacity_kg ?? '-') + ' kg / ' + (elevator.person_capacity ?? '-') + ' kişi'} />
              <Field label="Durak" value={elevator.stops} />
              <Field label="Hız" value={elevator.speed_mps ? elevator.speed_mps + ' m/s' : '-'} />
              <Field label="Makine Dairesi" value={elevator.has_machine_room ? 'Var' : 'Yok (MRL)'} />
              <Field label="Montaj" value={formatDate(elevator.installation_date)} />
            </div>
          </Card>

          <Card>
            <h3 className="mb-3 text-sm font-semibold text-slate-200">Bakım & Muayene</h3>
            <div className="space-y-2.5">
              <Field label="Son Bakım" value={formatDate(elevator.last_maintenance_at)} />
              <Field
                label="Sonraki Bakım"
                value={
                  <span
                    className={
                      elevator.next_maintenance_due &&
                      new Date(elevator.next_maintenance_due) < new Date()
                        ? 'font-semibold text-red-400'
                        : ''
                    }
                  >
                    {formatDate(elevator.next_maintenance_due)}
                  </span>
                }
              />
              <Field label="Periyot" value={(plan?.interval_days ?? elevator.maintenance_interval_days) + ' gün'} />
              <Field label="Son Muayene" value={formatDate(elevator.last_inspection_at)} />
              <Field label="Sonraki Muayene" value={formatDate(elevator.next_inspection_due)} />
              <Field label="Muayene Kuruluşu" value={elevator.inspection_body} />
            </div>
          </Card>

          <Card>
            <PreferredTechnicianSelect
              elevatorId={elevator.id}
              currentTechnicianId={plan?.preferred_technician_id ?? null}
              technicians={technicians ?? []}
            />
          </Card>

          {elevator.qr_token && (
            <Card>
              <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
                <QrCode className="h-4 w-4" />
                QR Kod
              </h3>
              <p className="text-[11px] text-slate-500">
                Kabin içine yapıştırılan QR ile bina sakinleri doğrudan arıza bildirebilir.
              </p>
              <code className="mt-2 block rounded-lg bg-slate-800/60 px-2.5 py-1.5 text-[10px] text-slate-400">
                /qr/{elevator.qr_token}
              </code>
            </Card>
          )}

          {elevator.notes && (
            <Card>
              <h3 className="mb-2 text-sm font-semibold text-slate-200">Notlar</h3>
              <p className="text-xs text-slate-400">{elevator.notes}</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
