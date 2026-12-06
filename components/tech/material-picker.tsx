'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Package, ScanLine, Search, TriangleAlert, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { enqueue, listQueue } from '@/lib/offline/db';
import { flushQueue } from '@/lib/offline/sync';
import { useMaterialCatalog } from '@/lib/hooks/use-technician';
import { formatTL, uuid } from '@/lib/utils';

type Line = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  pending: boolean;
  serialNo?: string | null;
};

export function MaterialPicker({
  workOrderId,
  organizationId,
  technicianId,
}: {
  workOrderId: string;
  organizationId: string;
  technicianId: string | null;
}) {
  const supabase = createClient();
  const { materials, stock, vehicleLocationId } = useMaterialCatalog(technicianId);
  const [lines, setLines] = useState<Line[]>([]);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [confirmShortage, setConfirmShortage] = useState<(typeof materials)[number] | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const load = async () => {
    const list: Line[] = [];

    const queue = await listQueue();
    for (const item of queue) {
      if (item.kind !== 'material' || item.workOrderId !== workOrderId) continue;
      list.push({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        unitPrice: item.unitPrice,
        pending: true,
        serialNo: item.serialNo,
      });
    }

    if (navigator.onLine) {
      try {
        const { data } = await supabase
          .from('work_order_materials')
          .select('id, name_snapshot, quantity, unit, unit_price, serial_no')
          .eq('work_order_id', workOrderId)
          .order('created_at');
        for (const m of data ?? []) {
          list.push({
            id: m.id,
            name: m.name_snapshot,
            quantity: Number(m.quantity),
            unit: m.unit,
            unitPrice: Number(m.unit_price),
            pending: false,
            serialNo: m.serial_no,
          });
        }
      } catch {
        /* çevrimdışı: yalnızca kuyruktaki kalemler gösterilir */
      }
    }

    setLines(list);
  };

  useEffect(() => {
    load();
    const onChange = () => load();
    window.addEventListener('outbox:changed', onChange);
    return () => window.removeEventListener('outbox:changed', onChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workOrderId]);

  async function addMaterial(material: (typeof materials)[number], quantity = 1) {
    await enqueue({
      id: uuid(),
      kind: 'material',
      createdAt: new Date().toISOString(),
      workOrderId,
      organizationId,
      materialId: material.id,
      name: material.name,
      barcode: material.barcode,
      quantity,
      unit: material.unit,
      unitPrice: Number(material.sale_price),
      fromLocationId: vehicleLocationId,
      serialNo: null,
      oldSerialNo: null,
      isWarranty: false,
      tries: 0,
    });
    setOpen(false);
    setQ('');
    setConfirmShortage(null);
    stopScan();
    flushQueue().catch(() => {});
    load();
  }

  /** Araçta stok yoksa/yetersizse kullanıcıyı bilgilendirip onay ister */
  function handleSelect(material: (typeof materials)[number]) {
    const inVehicle = Number(stock.find((s) => s.material_id === material.id)?.quantity ?? 0);
    if (inVehicle < 1) {
      setConfirmShortage(material);
      return;
    }
    addMaterial(material);
  }

  async function startScan() {
    setScanError(null);
    const Detector = (
      window as unknown as {
        BarcodeDetector?: new (opts?: { formats?: string[] }) => {
          detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]>;
        };
      }
    ).BarcodeDetector;

    if (!Detector) {
      setScanError('Bu cihazda kamera ile barkod okuma desteklenmiyor. Aramayı kullanın.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setScanning(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const detector = new Detector({
        formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'qr_code'],
      });

      const tick = async () => {
        if (!videoRef.current || !streamRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes.length) {
            const code = codes[0].rawValue;
            const found = materials.find((m) => m.barcode === code);
            if (found) {
              handleSelect(found);
              return;
            }
            setScanError('Barkod eşleşmedi: ' + code);
          }
        } catch {
          /* kare okunamadı, devam */
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } catch {
      setScanError('Kameraya erişilemedi.');
      setScanning(false);
    }
  }

  function stopScan() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  }

  useEffect(() => () => stopScan(), []);

  const filtered = q.trim()
    ? materials.filter((m) =>
        (m.name + ' ' + m.code + ' ' + (m.barcode ?? ''))
          .toLocaleLowerCase('tr')
          .includes(q.toLocaleLowerCase('tr'))
      )
    : materials.slice(0, 30);

  const total = lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);

  return (
    <div>
      {lines.length > 0 && (
        <div className="mb-2.5 space-y-1.5">
          {lines.map((l) => (
            <div
              key={l.id}
              className="flex items-center gap-2 rounded-lg bg-slate-800/60 px-2.5 py-2"
            >
              <Package className="h-3.5 w-3.5 shrink-0 text-violet-400" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs text-slate-200">{l.name}</p>
                <p className="text-[10px] text-slate-500">
                  {l.quantity} {l.unit} × {formatTL(l.unitPrice)}
                  {l.pending && <span className="ml-1 text-amber-400">· gönderilecek</span>}
                </p>
              </div>
              <span className="shrink-0 text-xs font-semibold text-slate-200">
                {formatTL(l.quantity * l.unitPrice)}
              </span>
            </div>
          ))}
          <div className="flex justify-between border-t border-slate-800 pt-1.5 text-xs">
            <span className="text-slate-400">Malzeme toplamı</span>
            <span className="font-bold text-amber-400">{formatTL(total)}</span>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <button
          onClick={() => setOpen(true)}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-dashed border-slate-600 py-2.5 text-sm text-slate-300 active:bg-slate-800"
        >
          <Search className="h-4 w-4" />
          Malzeme ekle
        </button>
        <button
          onClick={() => {
            setOpen(true);
            startScan();
          }}
          className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-600 px-4 py-2.5 text-sm text-slate-300 active:bg-slate-800"
        >
          <ScanLine className="h-4 w-4" />
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex flex-col bg-slate-950">
          <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
            <h3 className="text-sm font-semibold text-slate-100">Malzeme Seç</h3>
            <button
              onClick={() => {
                setOpen(false);
                stopScan();
              }}
              className="ml-auto text-slate-400"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {scanning && (
            <div className="relative border-b border-slate-800 bg-black">
              <video ref={videoRef} className="h-52 w-full object-cover" playsInline muted />
              <div className="pointer-events-none absolute inset-x-10 top-1/2 h-0.5 -translate-y-1/2 bg-red-500/70" />
              <button
                onClick={stopScan}
                className="absolute right-3 top-3 rounded-lg bg-black/60 px-2.5 py-1 text-xs text-white"
              >
                Kapat
              </button>
            </div>
          )}

          {scanError && (
            <p className="border-b border-slate-800 bg-amber-500/10 px-4 py-2 text-xs text-amber-300">
              {scanError}
            </p>
          )}

          <div className="border-b border-slate-800 p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                autoFocus={!scanning}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Malzeme adı, kodu veya barkod…"
                className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-9 pr-3 text-sm text-slate-100"
              />
            </div>
            {!scanning && (
              <button
                onClick={startScan}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 py-2 text-xs text-slate-300"
              >
                <ScanLine className="h-4 w-4" />
                Barkod okut
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto">
            {filtered.map((m) => {
              const inVehicle = stock.find((s) => s.material_id === m.id)?.quantity ?? 0;
              return (
                <button
                  key={m.id}
                  onClick={() => handleSelect(m)}
                  className="flex w-full items-center gap-3 border-b border-slate-800/60 px-4 py-3 text-left active:bg-slate-800"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-slate-100">{m.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {m.code}
                      {m.barcode ? ' · ' + m.barcode : ''}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-semibold text-slate-200">
                      {formatTL(Number(m.sale_price))}
                    </p>
                    <p
                      className={
                        'text-[10px] ' +
                        (Number(inVehicle) > 0 ? 'text-emerald-400' : 'text-slate-600')
                      }
                    >
                      {Number(inVehicle) > 0 ? 'araçta ' + Number(inVehicle) : 'araçta yok'}
                    </p>
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="py-10 text-center text-sm text-slate-500">Malzeme bulunamadı.</p>
            )}
          </div>
        </div>
      )}

      {confirmShortage && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
          <div className="surface w-full max-w-sm p-5">
            <div className="mb-3 flex items-center gap-2">
              <TriangleAlert className="h-5 w-5 shrink-0 text-amber-400" />
              <h3 className="text-sm font-bold text-slate-100">Araçta stok yok</h3>
            </div>
            <p className="mb-4 text-xs text-slate-400">
              <strong className="text-slate-200">{confirmShortage.name}</strong> araç
              stoğunuzda görünmüyor. Yine de eklerseniz stok eksiye düşer — depodan
              tamamlanması gerektiğini unutmayın.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmShortage(null)}
                className="flex-1 rounded-xl border border-slate-700 py-2.5 text-sm text-slate-300"
              >
                Vazgeç
              </button>
              <button
                onClick={() => addMaterial(confirmShortage)}
                className="flex-1 rounded-xl bg-amber-500 py-2.5 text-sm font-semibold text-slate-950"
              >
                Yine de ekle
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
