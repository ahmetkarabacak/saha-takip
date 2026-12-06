import { Package, Truck, Warehouse } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Badge, PageHeader, StatCard } from '@/components/ui';
import { formatTL } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function MaterialsPage() {
  const supabase = await createClient();

  const [{ data: levels }, { data: materials }, { data: movements }] = await Promise.all([
    supabase.from('v_stock_levels').select('*').order('material_name'),
    supabase.from('materials').select('*').eq('is_active', true).order('name'),
    supabase
      .from('stock_movements')
      .select('*, materials(name), work_orders(wo_number)')
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  const rows = levels ?? [];
  const warehouses = rows.filter((r) => r.location_type === 'warehouse');
  const vehicles = rows.filter((r) => r.location_type === 'vehicle');
  const low = rows.filter((r) => r.is_low);

  const stockValue = rows.reduce(
    (s, r) => s + Number(r.quantity ?? 0) * Number(r.cost_price ?? 0),
    0
  );

  // Araç bazında grupla
  const byVehicle = new Map<string, typeof vehicles>();
  for (const v of vehicles) {
    const key = v.technician_name ?? v.location_name ?? '—';
    if (!byVehicle.has(key)) byVehicle.set(key, []);
    byVehicle.get(key)!.push(v);
  }

  return (
    <div>
      <PageHeader
        title="Malzeme & Stok"
        description="Depo ve araç stokları, kritik seviyeler, hareketler"
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Malzeme Çeşidi" value={(materials ?? []).length} icon={<Package className="h-4 w-4" />} />
        <StatCard label="Stok Değeri" value={formatTL(stockValue)} hint="maliyet üzerinden" />
        <StatCard
          label="Kritik Seviye"
          value={low.length}
          tone={low.length ? 'warning' : 'success'}
        />
        <StatCard label="Araç Sayısı" value={byVehicle.size} icon={<Truck className="h-4 w-4" />} />
      </div>

      {low.length > 0 && (
        <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
          <p className="mb-2 text-sm font-semibold text-amber-300">Tamamlanması gereken stoklar</p>
          <div className="flex flex-wrap gap-1.5">
            {low.map((l) => (
              <Badge key={l.id} className="border-amber-500/30 bg-amber-500/15 text-amber-200">
                {l.material_name} · {l.location_type === 'vehicle' ? l.technician_name : 'Depo'} (
                {Number(l.quantity)}/{Number(l.min_level)})
              </Badge>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Depo */}
        <div className="surface p-4">
          <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
            <Warehouse className="h-4 w-4 text-sky-400" />
            Merkez Depo
          </h3>
          <div className="max-h-[460px] space-y-1.5 overflow-y-auto">
            {warehouses.map((w) => (
              <div key={w.id} className="flex items-center gap-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs text-slate-200">{w.material_name}</p>
                  <p className="text-[10px] text-slate-500">
                    {w.code} · {formatTL(Number(w.sale_price))}
                  </p>
                </div>
                <span
                  className={
                    'shrink-0 text-xs font-semibold ' +
                    (w.is_low ? 'text-amber-400' : 'text-slate-300')
                  }
                >
                  {Number(w.quantity)} {w.unit}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Araçlar */}
        <div className="surface p-4">
          <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
            <Truck className="h-4 w-4 text-violet-400" />
            Araç Stokları
          </h3>
          <div className="max-h-[460px] space-y-4 overflow-y-auto">
            {Array.from(byVehicle.entries()).map(([name, items]) => (
              <div key={name}>
                <p className="mb-1.5 text-xs font-semibold text-slate-300">{name}</p>
                <div className="space-y-1">
                  {items.map((i) => (
                    <div key={i.id} className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-[11px] text-slate-400">
                        {i.material_name}
                      </span>
                      <span
                        className={
                          'shrink-0 text-[11px] font-semibold ' +
                          (Number(i.quantity) <= 0
                            ? 'text-red-400'
                            : i.is_low
                              ? 'text-amber-400'
                              : 'text-slate-300')
                        }
                      >
                        {Number(i.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Son hareketler */}
      <div className="surface mt-4 p-4">
        <h3 className="mb-3 text-sm font-semibold text-slate-200">Son Stok Hareketleri</h3>
        <div className="space-y-1.5">
          {(movements ?? []).map((m) => {
            const material = m.materials as { name?: string } | null;
            const wo = m.work_orders as { wo_number?: string } | null;
            return (
              <div key={m.id} className="flex items-center gap-2 text-xs">
                <Badge
                  className={
                    m.type === 'consume'
                      ? 'border-orange-500/30 bg-orange-500/15 text-orange-300'
                      : 'border-slate-600/40 bg-slate-600/15 text-slate-300'
                  }
                >
                  {m.type === 'consume' ? 'kullanım' : m.type}
                </Badge>
                <span className="min-w-0 flex-1 truncate text-slate-300">{material?.name}</span>
                <span className="shrink-0 text-slate-500">{Number(m.quantity)} adet</span>
                {wo?.wo_number && (
                  <span className="shrink-0 text-[10px] text-amber-400">{wo.wo_number}</span>
                )}
              </div>
            );
          })}
          {(movements ?? []).length === 0 && (
            <p className="py-4 text-center text-xs text-slate-500">Hareket yok.</p>
          )}
        </div>
      </div>
    </div>
  );
}
