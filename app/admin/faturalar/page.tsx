import Link from 'next/link';
import { FileText } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { EmptyState, PageHeader, StatCard } from '@/components/ui';
import { InvoiceStatusSelect } from '@/components/admin/invoice-status-select';
import { formatDate, formatTL } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function InvoicesPage() {
  const supabase = await createClient();

  const [{ data: invoices }, { data: billable }] = await Promise.all([
    supabase
      .from('invoices')
      .select('*, customers(name), work_orders(wo_number, title)')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('v_work_orders')
      .select('id, wo_number, title, customer_name, completed_at, total_amount')
      .eq('status', 'completed')
      .is('invoice_id', null)
      .order('completed_at', { ascending: false })
      .limit(50),
  ]);

  const rows = invoices ?? [];
  const draftTotal = rows.filter((i) => i.status === 'draft').reduce((s, i) => s + Number(i.total), 0);
  const paidTotal = rows.filter((i) => i.status === 'paid').reduce((s, i) => s + Number(i.total), 0);
  const pendingTotal = (billable ?? []).reduce((s, w) => s + Number(w.total_amount ?? 0), 0);

  return (
    <div>
      <PageHeader
        title="Faturalar"
        description="Tamamlanan işlerden otomatik üretilen fatura taslakları"
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Toplam Fatura" value={rows.length} icon={<FileText className="h-4 w-4" />} />
        <StatCard label="Taslak Tutarı" value={formatTL(draftTotal)} tone="warning" />
        <StatCard label="Tahsil Edilen" value={formatTL(paidTotal)} tone="success" />
        <StatCard
          label="Faturalanmamış İş"
          value={(billable ?? []).length}
          hint={formatTL(pendingTotal)}
          tone={(billable ?? []).length ? 'warning' : 'default'}
        />
      </div>

      {(billable ?? []).length > 0 && (
        <div className="surface mb-4 p-4">
          <h3 className="mb-3 text-sm font-semibold text-slate-200">
            Faturası Kesilmemiş Tamamlanan İşler
          </h3>
          <div className="space-y-1.5">
            {(billable ?? []).map((w) => (
              <Link
                key={w.id}
                href={'/admin/is-emirleri/' + w.id}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition hover:bg-slate-800/50"
              >
                <span className="shrink-0 text-[10px] font-semibold text-amber-400">
                  {w.wo_number}
                </span>
                <span className="min-w-0 flex-1 truncate text-xs text-slate-300">{w.title}</span>
                <span className="shrink-0 text-[11px] text-slate-500">{w.customer_name}</span>
                <span className="shrink-0 text-xs font-semibold text-slate-200">
                  {formatTL(Number(w.total_amount))}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState
          title="Henüz fatura yok"
          description="Tamamlanan bir iş emrinin detay sayfasından fatura taslağı oluşturabilirsiniz."
          icon={<FileText className="h-8 w-8" />}
        />
      ) : (
        <div className="surface overflow-x-auto p-0">
          <table className="w-full min-w-[800px] text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-left text-[11px] uppercase tracking-wide text-slate-500">
                <th className="px-3 py-2.5">Fatura No</th>
                <th className="px-3 py-2.5">Müşteri</th>
                <th className="px-3 py-2.5">İş Emri</th>
                <th className="px-3 py-2.5">Tarih</th>
                <th className="px-3 py-2.5">Vade</th>
                <th className="px-3 py-2.5">Durum</th>
                <th className="px-3 py-2.5 text-right">Tutar</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((i) => {
                const customer = i.customers as { name?: string } | null;
                const wo = i.work_orders as { wo_number?: string; title?: string } | null;
                return (
                  <tr key={i.id} className="border-b border-slate-800/60 hover:bg-slate-800/40">
                    <td className="px-3 py-2.5 text-xs font-semibold text-slate-200">
                      {i.invoice_no}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-300">{customer?.name}</td>
                    <td className="px-3 py-2.5">
                      {i.work_order_id ? (
                        <Link
                          href={'/admin/is-emirleri/' + i.work_order_id}
                          className="text-xs text-amber-400 hover:underline"
                        >
                          {wo?.wo_number}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-400">{formatDate(i.issue_date)}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-400">{formatDate(i.due_date)}</td>
                    <td className="px-3 py-2.5">
                      <InvoiceStatusSelect invoiceId={i.id} status={i.status} />
                    </td>
                    <td className="px-3 py-2.5 text-right text-xs font-semibold text-slate-100">
                      {formatTL(Number(i.total))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
