'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, RotateCcw, UserMinus, X } from 'lucide-react';
import { deactivateCustomer, reactivateCustomer } from '@/app/admin/musteriler/actions';

export function CustomerDeactivateButton({
  customerId,
  customerName,
  isActive,
}: {
  customerId: string;
  customerName: string;
  isActive: boolean;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!isActive) {
    return (
      <button
        onClick={() =>
          startTransition(async () => {
            await reactivateCustomer(customerId);
            router.refresh();
          })
        }
        disabled={pending}
        className="flex items-center gap-1 rounded-lg border border-emerald-500/40 px-3 py-1.5 text-xs text-emerald-300 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
        Yeniden aktif et
      </button>
    );
  }

  return (
    <>
      <button
        onClick={() => setConfirming(true)}
        className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-400 transition hover:border-red-500/40 hover:text-red-400"
      >
        <UserMinus className="h-3.5 w-3.5" />
        Pasife al
      </button>

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="surface w-full max-w-sm p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-100">Müşteriyi pasife al</h3>
              <button onClick={() => setConfirming(false)} className="text-slate-500">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-4 text-xs text-slate-400">
              <strong className="text-slate-200">{customerName}</strong> listelerde
              görünmeyecek. Geçmiş iş emirleri ve faturaları korunur; dilediğiniz zaman
              yeniden aktif edebilirsiniz.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirming(false)}
                className="flex-1 rounded-xl border border-slate-700 py-2.5 text-sm text-slate-300"
              >
                Vazgeç
              </button>
              <button
                onClick={() =>
                  startTransition(async () => {
                    await deactivateCustomer(customerId);
                    setConfirming(false);
                    router.refresh();
                  })
                }
                disabled={pending}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                Pasife al
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
