import { Suspense } from 'react';
import { createClient } from '@/lib/supabase/server';
import { PageHeader } from '@/components/ui';
import { WorkOrderBoard } from '@/components/admin/work-order-board';

export const dynamic = 'force-dynamic';

export default async function WorkOrdersPage() {
  const supabase = await createClient();

  const [{ data: technicians }, { data: sites }, { data: elevators }] = await Promise.all([
    supabase.from('technicians').select('id, full_name').eq('is_active', true).order('full_name'),
    supabase.from('sites').select('id, name, customers(name)').eq('is_active', true).order('name'),
    supabase.from('elevators').select('id, code, site_id, brand').eq('is_active', true).order('code'),
  ]);

  return (
    <div>
      <PageHeader
        title="İş Emirleri"
        description="Tüm arıza, bakım ve montaj işleri tek akışta"
      />
      <Suspense fallback={<p className="text-sm text-slate-500">Yükleniyor…</p>}>
        <WorkOrderBoard
          technicians={(technicians ?? []).map((t) => ({ id: t.id, label: t.full_name }))}
          sites={(sites ?? []).map((s) => ({
            id: s.id,
            label:
              ((s.customers as { name?: string } | null)?.name ?? '') + ' · ' + s.name,
          }))}
          elevators={(elevators ?? []).map((e) => ({
            id: e.id,
            site_id: e.site_id,
            label: e.code + (e.brand ? ' (' + e.brand + ')' : ''),
          }))}
        />
      </Suspense>
    </div>
  );
}
