'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, RotateCcw, UserMinus, X } from 'lucide-react';
import { deactivateTechnician, reactivateTechnician } from '@/app/admin/teknisyenler/actions';

export function TechnicianActions({
  technicianId,
  fullName,
  isActive,
  openJobs,
}: {
  technicianId: string;
  fullName: string;
  isActive: boolean;
  openJobs: number;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  if (!isActive) {
    return (
      <div className="mt-2.5 flex items-center gap-2">
        <span className="rounded-lg bg-slate-800 px-2 py-1 text-[10px] text-slate-400">
          Pasif — giriş yapamaz
        </span>
        <button
          onClick={() =>
            startTransition(async () => {
              await reactivateTechnician(technicianId);
              router.refresh();
            })
          }
          disabled={pending}
          className="ml-auto flex items-center gap-1 text-[11px] text-emerald-400 hover:underline disabled:opacity-60"
        >
          {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
          Yeniden aktif et
        </button>
      </div>
    );
  }

  return (
    <>
      {message && <p className="mt-2 text-[11px] text-emerald-400">{message}</p>}

      <button
        onClick={() => setConfirming(true)}
        className="mt-2.5 flex items-center gap-1 text-[11px] text-slate-500 transition hover:text-red-400"
      >
        <UserMinus className="h-3 w-3" />
        Pasife al
      </button>

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="surface w-full max-w-sm p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-100">Personeli pasife al</h3>
              <button onClick={() => setConfirming(false)} className="text-slate-500">
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mb-3 text-xs text-slate-400">
              <strong className="text-slate-200">{fullName}</strong> sisteme giremeyecek, konumu
              takip edilmeyecek ve sahadan çıkarılacak.
            </p>

            {openJobs > 0 ? (
              <p className="mb-3 rounded-lg bg-amber-500/10 px-2.5 py-2 text-xs text-amber-300">
                {openJobs} açık işi atama havuzuna dönecek — İş Emirleri ekranından
                dilediğiniz teknisyene yeniden atayabilirsiniz.
              </p>
            ) : (
              <p className="mb-3 text-[11px] text-slate-500">Açık işi yok.</p>
            )}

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
                    const res = await deactivateTechnician(technicianId, null);
                    setMessage(res.message);
                    setConfirming(false);
                    router.refresh();
                    setTimeout(() => setMessage(null), 6000);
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
