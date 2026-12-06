'use client';

import { Package, TriangleAlert } from 'lucide-react';
import { useTech } from '@/components/tech/tech-context';
import { useMaterialCatalog } from '@/lib/hooks/use-technician';
import { formatTL } from '@/lib/utils';

export default function VehicleStockPage() {
  const { technicianId } = useTech();
  const { materials, stock } = useMaterialCatalog(technicianId);

  const rows = stock
    .map((s) => {
      const material = materials.find((m) => m.id === s.material_id);
      return { ...s, material };
    })
    .filter((r) => r.material)
    .sort((a, b) => Number(a.quantity) - Number(b.quantity));

  const empty = rows.filter((r) => Number(r.quantity) <= 0);

  return (
    <div className="px-4 py-4">
      <h1 className="mb-1 text-lg font-bold text-slate-100">Aracımdaki Malzeme</h1>
      <p className="mb-4 text-xs text-slate-500">
        İş sırasında kullandığınız parçalar buradan otomatik düşer.
      </p>

      {empty.length > 0 && (
        <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <TriangleAlert className="h-4 w-4" />
            {empty.length} kalem tükendi — depodan tamamlayın
          </p>
          <p className="mt-1 text-[11px] text-amber-200/70">
            {empty
              .slice(0, 4)
              .map((r) => r.material!.name)
              .join(', ')}
          </p>
        </div>
      )}

      <div className="space-y-2">
        {rows.map((r) => {
          const qty = Number(r.quantity);
          return (
            <div
              key={r.material_id}
              className="surface-flat flex items-center gap-3 px-3 py-2.5"
            >
              <Package
                className={
                  'h-4 w-4 shrink-0 ' + (qty <= 0 ? 'text-red-400' : 'text-violet-400')
                }
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs text-slate-200">{r.material!.name}</p>
                <p className="text-[10px] text-slate-500">
                  {r.material!.code} · {formatTL(Number(r.material!.sale_price))}
                </p>
              </div>
              <span
                className={
                  'shrink-0 text-sm font-bold ' +
                  (qty <= 0 ? 'text-red-400' : qty <= 1 ? 'text-amber-400' : 'text-slate-200')
                }
              >
                {qty} {r.material!.unit}
              </span>
            </div>
          );
        })}

        {rows.length === 0 && (
          <p className="py-10 text-center text-sm text-slate-500">
            Aracınıza tanımlı malzeme yok.
          </p>
        )}
      </div>
    </div>
  );
}
