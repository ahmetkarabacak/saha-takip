import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpDown, Building2, FileText, Phone, TrendingUp } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Badge, Card, Field, PageHeader, StatCard } from '@/components/ui';
import { LABEL_COLORS, STATUS_COLOR, STATUS_LABEL, TYPE_LABEL } from '@/lib/constants';
import { formatDate, formatDuration, formatTL } from '@/lib/utils';
import { CustomerDeactivateButton } from '@/components/admin/customer-actions';
import { CustomerEditButton } from '@/components/admin/customer-form';
import { SiteCreateButton, SiteEditButton } from '@/components/admin/site-form';
import { ElevatorCreateButton } from '@/components/admin/elevator-form';

export const dynamic = 'force-dynamic';

export default async function CustomerDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: customer } = await supabase
    .from('customers')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (!customer) notFound();

  const [{ data: sites }, { data: health }, { data: orders }, { data: contracts }] =
    await Promise.all([
      supabase.from('v_sites').select('*').eq('customer_id', id).eq('is_active', true).order('name'),
      supabase.from('v_elevator_health').select('*').eq('customer_id', id),
      supabase
        .from('v_work_orders')
        .select('*')
        .eq('customer_id', id)
        .order('created_at', { ascending: false })
        .limit(30),
      supabase.from('contracts').select('*').eq('customer_id', id).eq('is_active', true),
    ]);

  const completed = (orders ?? []).filter((o) => o.completed_at);
  const avgDuration = completed.length
    ? Math.round(
        completed.reduce((s, o) => s + (o.duration_minutes ?? 0), 0) / completed.length
      )
    : 0;
  const totalRevenue = completed.reduce((s, o) => s + Number(o.total_amount ?? 0), 0);
  const breakdowns12m = (health ?? []).reduce((s, h) => s + Number(h.breakdowns_12m ?? 0), 0);
  const riskyElevators = (health ?? []).filter((h) => h.health_flag !== 'ok');

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        href="/admin/musteriler"
        className="mb-4 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Müşterilere dön
      </Link>

      <PageHeader
        title={customer.name}
        description={[customer.address, customer.district].filter(Boolean).join(' · ')}
        action={
          <div className="flex items-center gap-2">
            <CustomerEditButton customer={customer} />
            <CustomerDeactivateButton customerId={customer.id} customerName={customer.name} isActive={customer.is_active} />
          </div>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Bina" value={(sites ?? []).length} icon={<Building2 className="h-4 w-4" />} />
        <StatCard
          label="Asansör"
          value={(health ?? []).length}
          icon={<ArrowUpDown className="h-4 w-4" />}
        />
        <StatCard
          label="12 Aylık Arıza"
          value={breakdowns12m}
          hint={riskyElevators.length + ' riskli asansör'}
          tone={riskyElevators.length > 0 ? 'warning' : 'default'}
        />
        <StatCard
          label="Toplam Ciro"
          value={formatTL(totalRevenue)}
          hint={'Ort. iş süresi ' + formatDuration(avgDuration)}
          icon={<TrendingUp className="h-4 w-4" />}
        />
      </div>

      {/* Modernizasyon fırsatı */}
      {riskyElevators.some((r) => r.health_flag === 'modernization') && (
        <div className="mb-4 rounded-xl border border-orange-500/40 bg-orange-500/10 p-4">
          <p className="mb-1 text-sm font-semibold text-orange-300">Satış fırsatı</p>
          <p className="text-xs text-orange-200/80">
            {riskyElevators.filter((r) => r.health_flag === 'modernization').length} asansör son 12
            ayda 4+ kez arızalandı. Parça değişimi yerine komple modernizasyon teklifi hem müşteri
            memnuniyetini hem kârlılığı artırır.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {riskyElevators
              .filter((r) => r.health_flag === 'modernization')
              .map((r) => (
                <Badge key={r.elevator_id} className="border-orange-500/30 bg-orange-500/15 text-orange-200">
                  {r.site_name} · {r.code} ({r.breakdowns_12m} arıza · {formatTL(Number(r.parts_cost_12m))} parça)
                </Badge>
              ))}
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {/* Binalar ve asansörler */}
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-200">Binalar ve Asansörler</h3>
              <SiteCreateButton customerId={customer.id} />
            </div>
            <div className="space-y-3">
              {(sites ?? []).map((s) => {
                const siteElevators = (health ?? []).filter((h) => h.site_id === s.id);
                return (
                  <div key={s.id} className="rounded-xl border border-slate-700/60 p-3">
                    <div className="mb-1 flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-slate-100">{s.name}</p>
                        <p className="text-[11px] text-slate-500">{s.address}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <ElevatorCreateButton siteId={s.id!} />
                        <SiteEditButton
                          site={{
                            id: s.id!,
                            name: s.name ?? '',
                            address: s.address ?? '',
                            city: s.city,
                            district: s.district,
                            postal_code: s.postal_code,
                            building_type: s.building_type,
                            floor_count: s.floor_count,
                            entrance_code: s.entrance_code,
                            key_note: s.key_note,
                            parking_note: s.parking_note,
                            access_note: s.access_note,
                            contact_name: s.contact_name,
                            contact_phone: s.contact_phone,
                            lat: s.lat,
                            lng: s.lng,
                          }}
                          customerId={customer.id}
                        />
                      </div>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {siteElevators.length === 0 && (
                        <p className="text-[11px] text-slate-600">Henüz asansör eklenmedi.</p>
                      )}
                      {siteElevators.map((e) => (
                        <Link
                          key={e.elevator_id}
                          href={'/admin/asansorler/' + e.elevator_id}
                          className="flex items-center gap-2 rounded-lg px-1.5 py-1 transition hover:bg-slate-800/60"
                        >
                          <ArrowUpDown className="h-3 w-3 shrink-0 text-slate-600" />
                          <span className="min-w-0 flex-1 truncate text-[11px] text-slate-300">
                            {e.code} · {e.brand} {e.model}
                          </span>
                          {e.inspection_label && e.inspection_label !== 'none' && (
                            <Badge className={LABEL_COLORS[e.inspection_label]?.className}>
                              {LABEL_COLORS[e.inspection_label]?.label}
                            </Badge>
                          )}
                          <span
                            className={
                              'shrink-0 text-[10px] ' +
                              (Number(e.breakdowns_12m) >= 3 ? 'text-orange-400' : 'text-slate-500')
                            }
                          >
                            {e.breakdowns_12m} arıza
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
              {(sites ?? []).length === 0 && (
                <p className="py-4 text-center text-xs text-slate-500">
                  Henüz bina eklenmedi.
                </p>
              )}
            </div>
          </Card>

          {/* İş geçmişi */}
          <Card>
            <h3 className="mb-3 text-sm font-semibold text-slate-200">Servis Geçmişi</h3>
            <div className="space-y-1.5">
              {(orders ?? []).map((o) => (
                <Link
                  key={o.id}
                  href={'/admin/is-emirleri/' + o.id}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition hover:bg-slate-800/50"
                >
                  <span className="shrink-0 text-[10px] text-slate-600">
                    {formatDate(o.created_at)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs text-slate-300">{o.title}</span>
                  <span className="shrink-0 text-[10px] text-slate-500">
                    {TYPE_LABEL[o.type!]}
                  </span>
                  <Badge className={STATUS_COLOR[o.status!]}>{STATUS_LABEL[o.status!]}</Badge>
                </Link>
              ))}
              {(orders ?? []).length === 0 && (
                <p className="py-4 text-center text-xs text-slate-500">Kayıt yok.</p>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <h3 className="mb-3 text-sm font-semibold text-slate-200">İletişim</h3>
            <div className="space-y-2.5">
              <Field label="Yetkili" value={customer.contact_name} />
              <Field
                label="Telefon"
                value={
                  customer.contact_phone ? (
                    <a href={'tel:' + customer.contact_phone} className="flex items-center gap-1.5 text-sky-400">
                      <Phone className="h-3 w-3" />
                      {customer.contact_phone}
                    </a>
                  ) : (
                    '-'
                  )
                }
              />
              <Field label="E-posta" value={customer.email} />
              <Field label="Vergi No" value={customer.tax_number} />
              <Field label="Ödeme Vadesi" value={customer.payment_term_days + ' gün'} />
            </div>
          </Card>

          <Card>
            <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
              <FileText className="h-4 w-4" />
              Sözleşmeler
            </h3>
            {(contracts ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">Aktif sözleşme yok.</p>
            ) : (
              <div className="space-y-2.5">
                {(contracts ?? []).map((c) => (
                  <div key={c.id} className="rounded-lg bg-slate-800/50 p-2.5">
                    <p className="text-xs font-semibold text-slate-200">{c.contract_no}</p>
                    <p className="text-[11px] text-slate-500">
                      {c.contract_type === 'full_service' ? 'Tam kapsam' : 'Bakım'} ·{' '}
                      {c.visits_per_month} ziyaret/ay
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Müdahale: {c.response_time_minutes} dk · Mahsur kalma:{' '}
                      {c.entrapment_response_minutes} dk
                    </p>
                    <p className="mt-1 text-xs font-bold text-emerald-400">
                      {formatTL(Number(c.monthly_fee))}/ay
                    </p>
                    <p className="text-[10px] text-slate-600">
                      {formatDate(c.start_date)} – {c.end_date ? formatDate(c.end_date) : 'süresiz'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {customer.notes && (
            <Card>
              <h3 className="mb-2 text-sm font-semibold text-slate-200">Notlar</h3>
              <p className="text-xs text-slate-400">{customer.notes}</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
