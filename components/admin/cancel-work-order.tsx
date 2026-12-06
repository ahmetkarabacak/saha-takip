'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Ban, Loader2, X } from 'lucide-react';
import { cancelWorkOrder } from '@/app/admin/actions';

export function CancelWorkOrderButton({ workOrderId }: { workOrderId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-400 transition hover:border-red-500/40 hover:text-red-400"
      >
        <Ban className="h-3.5 w-3.5" />
        İş Emrini İptal Et
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="surface w-full max-w-sm p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-100">İş Emrini İptal Et</h3>
              <button onClick={() => setOpen(false)} className="text-slate-500">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-xs text-slate-400">
              Bu iş emri kapanacak ve listelerde &quot;İptal&quot; olarak görünecek.
              Atanmış bir teknisyen varsa sahadaki görevi düşer.
            </p>
            <label className="block">
              <span className="mb-1 block text-[11px] text-slate-400">İptal sebebi</span>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                placeholder="Örn. Mükerrer kayıt açılmış"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
              />
            </label>

            {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setOpen(false)}
                className="flex-1 rounded-xl border border-slate-700 py-2.5 text-sm text-slate-300"
              >
                Vazgeç
              </button>
              <button
                onClick={() =>
                  startTransition(async () => {
                    const res = await cancelWorkOrder(workOrderId, reason);
                    if (res.ok) {
                      setOpen(false);
                      router.refresh();
                    } else {
                      setError(res.message);
                    }
                  })
                }
                disabled={pending}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                İptal Et
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
