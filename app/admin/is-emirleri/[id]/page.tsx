import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  Camera,
  ClipboardCheck,
  MapPin,
  Package,
  PenLine,
  Phone,
  User,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Badge, Card, Field } from '@/components/ui';
import {
  ELEVATOR_TYPE_LABEL,
  LABEL_COLORS,
  PRIORITY_COLOR,
  PRIORITY_LABEL,
  SOURCE_LABEL,
  STATUS_COLOR,
  STATUS_LABEL,
  TYPE_LABEL,
} from '@/lib/constants';
import { formatDateTime, formatDuration, formatTL, formatTime, whatsappLink } from '@/lib/utils';
import { AssignBox } from '@/components/admin/assign-box';
import { InvoiceButton } from '@/components/admin/invoice-button';
import { CancelWorkOrderButton } from '@/components/admin/cancel-work-order';

export const dynamic = 'force-dynamic';

const EVENT_LABEL: Record<string, string> = {
  created: 'Oluşturuldu',
  assigned: 'Teknisyen atandı',
  status_change: 'Durum değişti',
  accept: 'İş kabul edildi',
  start_travel: 'Yola çıkıldı',
  arrive: 'Adrese varıldı',
  start: 'İşe başlandı',
  pause: 'İş duraklatıldı',
  complete: 'İş tamamlandı',
  reject: 'İş reddedildi',
  note: 'Not eklendi',
  photo: 'Fotoğraf eklendi',
  material: 'Malzeme eklendi',
  signature: 'İmza alındı',
};

export default async function WorkOrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: wo } = await supabase.from('v_work_orders').select('*').eq('id', id).maybeSingle();
  if (!wo) notFound();

  const [{ data: events }, { data: photos }, { data: materials }, { data: candidates }] =
    await Promise.all([
      supabase
        .from('work_order_events')
        .select('*')
        .eq('work_order_id', id)
        .order('occurred_at', { ascending: false })
        .limit(50),
      supabase.from('work_order_photos').select('*').eq('work_order_id', id).order('created_at'),
      supabase.from('work_order_materials').select('*').eq('work_order_id', id).order('created_at'),
      wo.status === 'pending'
        ? supabase.rpc('find_best_technicians', { p_work_order_id: id, p_limit: 4 })
        : Promise.resolve({ data: null }),
    ]);

  // Fotoğraf ve imza için geçici erişim adresi
  const photoUrls = await Promise.all(
    (photos ?? []).map(async (p) => {
      const { data } = await supabase.storage.from('wo-photos').createSignedUrl(p.storage_path, 3600);
      return { ...p, url: data?.signedUrl ?? null };
    })
  );

  let signatureUrl: string | null = null;
  if (wo.customer_signature_path) {
    const { data } = await supabase.storage
      .from('signatures')
      .createSignedUrl(wo.customer_signature_path, 3600);
    signatureUrl = data?.signedUrl ?? null;
  }

  const checklist = (wo.checklist ?? []) as { k: string; d: boolean; note?: string }[];

  const timeline = [
    { at: wo.created_at, label: 'Kayıt açıldı' },
    { at: wo.assigned_at, label: 'Teknisyen atandı' },
    { at: wo.accepted_at, label: 'Kabul edildi' },
    { at: wo.en_route_at, label: 'Yola çıktı' },
    { at: wo.arrived_at, label: 'Adrese vardı' },
    { at: wo.started_at, label: 'İşe başladı' },
    { at: wo.completed_at, label: 'Tamamlandı' },
  ].filter((t) => t.at);

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        href="/admin/is-emirleri"
        className="mb-4 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        İş emirlerine dön
      </Link>

      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-amber-400">{wo.wo_number}</span>
            <Badge className={STATUS_COLOR[wo.status!]}>{STATUS_LABEL[wo.status!]}</Badge>
            <Badge className={PRIORITY_COLOR[wo.priority!]}>{PRIORITY_LABEL[wo.priority!]}</Badge>
            <Badge>{TYPE_LABEL[wo.type!]}</Badge>
            {wo.sla_breached && (
              <Badge className="border-red-500/40 bg-red-500/20 text-red-300">SLA aşıldı</Badge>
            )}
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">{wo.title}</h1>
          {wo.description && <p className="mt-1 max-w-2xl text-sm text-slate-400">{wo.description}</p>}
        </div>

        <div className="flex gap-2">
          {wo.status === 'completed' && !wo.invoice_id && <InvoiceButton workOrderId={id} />}
          {wo.invoice_id && (
            <Link
              href="/admin/faturalar"
              className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300"
            >
              Faturası oluşturuldu
            </Link>
          )}
          {wo.status && !['completed', 'invoiced', 'cancelled'].includes(wo.status) && (
            <CancelWorkOrderButton workOrderId={id} />
          )}
        </div>
      </div>

      {wo.status === 'cancelled' && (
        <div className="mb-4 rounded-xl border border-slate-700 bg-slate-800/40 p-4">
          <p className="text-sm font-semibold text-slate-300">Bu iş emri iptal edildi</p>
          {wo.cancel_reason && <p className="mt-1 text-xs text-slate-500">{wo.cancel_reason}</p>}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {/* Atama önerisi */}
          {wo.status === 'pending' && (
            <AssignBox
              workOrderId={id}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              candidates={(candidates ?? []) as any}
            />
          )}

          {/* Yerinde yapılan iş */}
          {(wo.diagnosis || wo.work_done || wo.recommendation) && (
            <Card>
              <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
                <ClipboardCheck className="h-4 w-4 text-emerald-400" />
                Servis Raporu
              </h3>
              <div className="space-y-3">
                {wo.diagnosis && <Field label="Tespit" value={wo.diagnosis} />}
                {wo.work_done && <Field label="Yapılan İşlem" value={wo.work_done} />}
                {wo.root_cause && <Field label="Kök Neden" value={wo.root_cause} />}
                {wo.recommendation && <Field label="Öneri" value={wo.recommendation} />}
                {wo.needs_followup && (
                  <Badge className="border-amber-500/30 bg-amber-500/15 text-amber-300">
                    Takip işi gerekiyor
                  </Badge>
                )}
              </div>
            </Card>
          )}

          {/* Bakım kontrol listesi */}
          {checklist.length > 0 && (
            <Card>
              <h3 className="mb-3 text-sm font-semibold text-slate-200">
                Bakım Kontrol Listesi
                <span className="ml-2 text-xs font-normal text-slate-500">
                  {checklist.filter((c) => c.d).length}/{checklist.length} tamamlandı
                </span>
              </h3>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {checklist.map((c, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    <span
                      className={
                        'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[9px] ' +
                        (c.d
                          ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-400'
                          : 'border-slate-700 text-transparent')
                      }
                    >
                      ✓
                    </span>
                    <span className={c.d ? 'text-slate-300' : 'text-slate-500'}>{c.k}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Fotoğraflar */}
          <Card>
            <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
              <Camera className="h-4 w-4 text-sky-400" />
              Fotoğraflar
              <span className="text-xs font-normal text-slate-500">({photoUrls.length})</span>
            </h3>
            {photoUrls.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">Henüz fotoğraf yüklenmedi.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {photoUrls.map((p) => (
                  <a
                    key={p.id}
                    href={p.url ?? '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="group relative overflow-hidden rounded-lg border border-slate-700"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.url ?? ''}
                      alt={p.caption ?? 'İş fotoğrafı'}
                      className="aspect-square w-full object-cover transition group-hover:scale-105"
                    />
                    <span className="absolute bottom-0 left-0 right-0 bg-black/70 px-1.5 py-1 text-[10px] text-slate-300">
                      {p.kind === 'before' ? 'Öncesi' : p.kind === 'after' ? 'Sonrası' : 'Detay'}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </Card>

          {/* Malzemeler */}
          <Card>
            <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
              <Package className="h-4 w-4 text-violet-400" />
              Kullanılan Malzemeler
            </h3>
            {(materials ?? []).length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">Malzeme kullanılmadı.</p>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-left text-[10px] uppercase text-slate-500">
                    <th className="pb-1.5">Malzeme</th>
                    <th className="pb-1.5 text-center">Adet</th>
                    <th className="pb-1.5 text-right">Birim</th>
                    <th className="pb-1.5 text-right">Tutar</th>
                  </tr>
                </thead>
                <tbody>
                  {(materials ?? []).map((m) => (
                    <tr key={m.id} className="border-b border-slate-800/50">
                      <td className="py-1.5 text-slate-200">
                        {m.name_snapshot}
                        {m.serial_no && (
                          <span className="ml-1 text-[10px] text-slate-500">SN: {m.serial_no}</span>
                        )}
                        {m.is_warranty && (
                          <span className="ml-1 text-[10px] text-emerald-400">garanti</span>
                        )}
                      </td>
                      <td className="py-1.5 text-center text-slate-300">
                        {Number(m.quantity)} {m.unit}
                      </td>
                      <td className="py-1.5 text-right text-slate-400">{formatTL(m.unit_price)}</td>
                      <td className="py-1.5 text-right font-medium text-slate-200">
                        {formatTL(m.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>

          {/* Zaman çizelgesi */}
          <Card>
            <h3 className="mb-3 text-sm font-semibold text-slate-200">Hareket Geçmişi</h3>
            <div className="space-y-2.5">
              {(events ?? []).map((e) => (
                <div key={e.id} className="flex gap-2.5">
                  <div className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-600" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-300">
                      {EVENT_LABEL[e.event_type] ?? e.event_type}
                      {e.to_status && (
                        <span className="ml-1 text-slate-500">
                          → {STATUS_LABEL[e.to_status]}
                        </span>
                      )}
                    </p>
                    {e.note && <p className="text-[11px] text-slate-500">{e.note}</p>}
                  </div>
                  <span className="shrink-0 text-[10px] text-slate-600">
                    {formatDateTime(e.occurred_at)}
                  </span>
                </div>
              ))}
              {(events ?? []).length === 0 && (
                <p className="text-center text-xs text-slate-500">Kayıt yok.</p>
              )}
            </div>
          </Card>
        </div>

        {/* Sağ sütun */}
        <div className="space-y-4">
          <Card>
            <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
              <User className="h-4 w-4" />
              Teknisyen
            </h3>
            {wo.technician_name ? (
              <div className="space-y-2">
                <Field label="Atanan" value={wo.technician_name} />
                {wo.technician_phone && (
                  <div className="flex items-center gap-3">
                    <a
                      href={'tel:' + wo.technician_phone}
                      className="flex items-center gap-1.5 text-xs text-sky-400"
                    >
                      <Phone className="h-3 w-3" />
                      {wo.technician_phone}
                    </a>
                    <a
                      href={
                        whatsappLink(
                          wo.technician_phone,
                          wo.wo_number + ' — ' + wo.title
                        ) ?? '#'
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-xs text-emerald-400 hover:underline"
                    >
                      WhatsApp
                    </a>
                  </div>
                )}
                {wo.assignment_reason && (
                  <p className="rounded-lg bg-slate-800/60 px-2.5 py-1.5 text-[11px] text-slate-400">
                    {wo.assignment_reason}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Henüz atama yapılmadı.</p>
            )}
          </Card>

          <Card>
            <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
              <Building2 className="h-4 w-4" />
              Müşteri & Bina
            </h3>
            <div className="space-y-2.5">
              <Field label="Müşteri" value={wo.customer_name} />
              <Field label="Bina" value={wo.site_name} />
              <Field
                label="Adres"
                value={
                  <span className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-slate-500" />
                    {wo.site_address}
                  </span>
                }
              />
              {wo.entrance_code && <Field label="Kapı Kodu" value={wo.entrance_code} />}
              {wo.key_note && <Field label="Anahtar / Erişim" value={wo.key_note} />}
              {wo.site_contact_phone && (
                <Field
                  label="Yetkili"
                  value={
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <a href={'tel:' + wo.site_contact_phone} className="text-sky-400">
                        {wo.site_contact_name} · {wo.site_contact_phone}
                      </a>
                      <a
                        href={
                          whatsappLink(
                            wo.site_contact_phone,
                            'Merhaba, ' + wo.wo_number + ' numaralı servis talebiniz hakkında.'
                          ) ?? '#'
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-emerald-400 hover:underline"
                      >
                        WhatsApp
                      </a>
                    </span>
                  }
                />
              )}
            </div>
          </Card>

          {wo.elevator_code && (
            <Card>
              <h3 className="mb-3 text-sm font-semibold text-slate-200">Asansör</h3>
              <div className="space-y-2.5">
                <Field
                  label="Tanım"
                  value={
                    <Link
                      href={'/admin/asansorler/' + wo.elevator_id}
                      className="text-amber-400 hover:underline"
                    >
                      {wo.elevator_code}
                    </Link>
                  }
                />
                <Field label="Marka / Model" value={(wo.elevator_brand ?? '') + ' ' + (wo.elevator_model ?? '')} />
                <Field
                  label="Tip"
                  value={ELEVATOR_TYPE_LABEL[wo.elevator_type ?? ''] ?? wo.elevator_type}
                />
                <Field label="Durak / Kapasite" value={(wo.stops ?? '-') + ' durak · ' + (wo.capacity_kg ?? '-') + ' kg'} />
                {wo.control_panel_brand && <Field label="Kumanda" value={wo.control_panel_brand} />}
                {wo.inspection_label && (
                  <Badge className={LABEL_COLORS[wo.inspection_label]?.className}>
                    {LABEL_COLORS[wo.inspection_label]?.label}
                  </Badge>
                )}
              </div>
            </Card>
          )}

          <Card>
            <h3 className="mb-3 text-sm font-semibold text-slate-200">Süreç</h3>
            <div className="space-y-2">
              {timeline.map((t, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">{t.label}</span>
                  <span className="text-slate-300">{formatTime(t.at)}</span>
                </div>
              ))}
              <div className="mt-2 space-y-1 border-t border-slate-800 pt-2">
                {wo.travel_minutes != null && (
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Yol süresi</span>
                    <span className="text-slate-200">{formatDuration(wo.travel_minutes)}</span>
                  </div>
                )}
                {wo.duration_minutes != null && (
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">İş süresi</span>
                    <span className="font-semibold text-emerald-400">
                      {formatDuration(wo.duration_minutes)}
                    </span>
                  </div>
                )}
                {wo.arrival_distance_m != null && (
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Konum doğrulama</span>
                    <span
                      className={
                        Number(wo.arrival_distance_m) < 200 ? 'text-emerald-400' : 'text-amber-400'
                      }
                    >
                      {Math.round(Number(wo.arrival_distance_m))} m
                    </span>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {(wo.labor_total || wo.materials_total || wo.total_amount) && (
            <Card>
              <h3 className="mb-3 text-sm font-semibold text-slate-200">Tutar</h3>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">İşçilik</span>
                  <span className="text-slate-200">{formatTL(wo.labor_total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Malzeme</span>
                  <span className="text-slate-200">{formatTL(wo.materials_total)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-800 pt-1.5 text-sm font-bold">
                  <span className="text-slate-300">Toplam (KDV dahil)</span>
                  <span className="text-amber-400">{formatTL(wo.total_amount)}</span>
                </div>
              </div>
            </Card>
          )}

          {(signatureUrl || wo.customer_signature_name) && (
            <Card>
              <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
                <PenLine className="h-4 w-4 text-emerald-400" />
                Müşteri Onayı
              </h3>
              {signatureUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={signatureUrl}
                  alt="Müşteri imzası"
                  className="mb-2 w-full rounded-lg bg-white p-2"
                />
              )}
              <Field label="İmzalayan" value={wo.customer_signature_name} />
              {wo.signed_at && <Field label="Tarih" value={formatDateTime(wo.signed_at)} />}
            </Card>
          )}

          <Card>
            <h3 className="mb-3 text-sm font-semibold text-slate-200">Kayıt Bilgileri</h3>
            <div className="space-y-2">
              <Field label="Kaynak" value={SOURCE_LABEL[wo.source ?? ''] ?? wo.source} />
              <Field label="Bildiren" value={wo.customer_phone ?? '-'} />
              <Field label="Oluşturulma" value={formatDateTime(wo.created_at)} />
              {wo.sla_due_at && <Field label="SLA Bitiş" value={formatDateTime(wo.sla_due_at)} />}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
