import Link from 'next/link';
import { Building2, Phone } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Badge, EmptyState, PageHeader } from '@/components/ui';
import { CustomerCreateButton } from '@/components/admin/customer-form';
import { formatTL } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function CustomersPage() {
  const supabase = await createClient();

  const [{ data: customers }, { data: health }, { data: contracts }] = await Promise.all([
    supabase
      .from('customers')
      .select('*, sites(id, name, elevators(id))')
      .eq('is_active', true)
      .order('name'),
    supabase.from('v_elevator_health').select('customer_id, breakdowns_12m, health_flag'),
    supabase.from('contracts').select('customer_id, monthly_fee, contract_type').eq('is_active', true),
  ]);

  const statsByCustomer = new Map<string, { breakdowns: number; risky: number }>();
  for (const h of health ?? []) {
    const cur = statsByCustomer.get(h.customer_id!) ?? { breakdowns: 0, risky: 0 };
    cur.breakdowns += Number(h.breakdowns_12m ?? 0);
    if (h.health_flag !== 'ok') cur.risky += 1;
    statsByCustomer.set(h.customer_id!, cur);
  }

  const feeByCustomer = new Map<string, number>();
  for (const c of contracts ?? []) {
    feeByCustomer.set(c.customer_id, (feeByCustomer.get(c.customer_id) ?? 0) + Number(c.monthly_fee));
  }

  return (
    <div>
      <PageHeader
        title="Müşteriler"
        description="Bina yönetimleri, sözleşmeler ve arıza geçmişi"
        action={<CustomerCreateButton />}
      />

      {(customers ?? []).length === 0 && (
        <EmptyState
          title="Henüz müşteri yok"
          description="İlk müşterinizi eklemek için 'Müşteri Ekle' butonunu kullanın."
          icon={<Building2 className="h-8 w-8" />}
        />
      )}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {(customers ?? []).map((c) => {
          const sites = (c.sites ?? []) as { id: string; name: string; elevators: unknown[] }[];
          const elevatorCount = sites.reduce((sum, s) => sum + (s.elevators?.length ?? 0), 0);
          const stats = statsByCustomer.get(c.id);

          return (
            <Link
              key={c.id}
              href={'/admin/musteriler/' + c.id}
              className="surface p-4 transition hover:border-amber-500/40"
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-100">{c.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {c.district ? c.district + ' · ' : ''}
                    {c.code}
                  </p>
                </div>
                {stats && stats.risky > 0 && (
                  <Badge className="border-orange-500/30 bg-orange-500/15 text-orange-300">
                    {stats.risky} riskli
                  </Badge>
                )}
              </div>

              <div className="mb-3 space-y-1 text-[11px] text-slate-400">
                <p className="flex items-center gap-1.5">
                  <Building2 className="h-3 w-3 text-slate-600" />
                  {sites.length} bina · {elevatorCount} asansör
                </p>
                {c.contact_phone && (
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3 w-3 text-slate-600" />
                    {c.contact_name} · {c.contact_phone}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-slate-800 pt-2.5">
                <span className="text-[11px] text-slate-500">
                  Son 12 ay: {stats?.breakdowns ?? 0} arıza
                </span>
                {feeByCustomer.get(c.id) ? (
                  <span className="text-xs font-semibold text-emerald-400">
                    {formatTL(feeByCustomer.get(c.id)!)}/ay
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-600">sözleşmesiz</span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
