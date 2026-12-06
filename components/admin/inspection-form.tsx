'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ClipboardCheck, Loader2, X } from 'lucide-react';
import { updateInspection } from '@/app/admin/asansorler/actions';
import { LABEL_COLORS } from '@/lib/constants';

export function InspectionUpdateButton({
  elevatorId,
  currentLabel,
  currentBody,
}: {
  elevatorId: string;
  currentLabel: string;
  currentBody: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submit(formData: FormData) {
    const label = String(formData.get('label'));
    const inspectionDate = String(formData.get('inspection_date'));
    const validMonths = Number(formData.get('valid_months')) || 12;
    const nextDue = new Date(inspectionDate);
    nextDue.setMonth(nextDue.getMonth() + validMonths);

    setError(null);
    startTransition(async () => {
      const res = await updateInspection(
        elevatorId,
        label,
        inspectionDate,
        nextDue.toISOString().slice(0, 10),
        String(formData.get('body')) || null
      );
      if (res.ok) {
        setOpen(false);
        router.refresh();
      } else {
        setError(res.message);
      }
    });
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 transition hover:border-amber-500/40 hover:text-amber-300"
      >
        <ClipboardCheck className="h-3.5 w-3.5" />
        Muayene Sonucu Gir
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form action={submit} className="surface w-full max-w-sm space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-100">Muayene Sonucu</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-500">
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-[11px] text-slate-400">Etiket</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['green', 'blue', 'yellow', 'red'] as const).map((l) => (
                  <label key={l} className="cursor-pointer">
                    <input
                      type="radio"
                      name="label"
                      value={l}
                      defaultChecked={currentLabel === l || (currentLabel === 'none' && l === 'green')}
                      className="peer sr-only"
                    />
                    <span
                      className={
                        'block rounded-lg border px-2 py-1.5 text-center text-[11px] transition peer-checked:ring-2 peer-checked:ring-amber-500 ' +
                        LABEL_COLORS[l].className
                      }
                    >
                      {LABEL_COLORS[l].label}
                    </span>
                  </label>
                ))}
              </div>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-400">Muayene Tarihi</span>
                <input
                  name="inspection_date"
                  type="date"
                  required
                  defaultValue={new Date().toISOString().slice(0, 10)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-400">Geçerlilik (ay)</span>
                <input
                  name="valid_months"
                  type="number"
                  defaultValue={12}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-[11px] text-slate-400">Muayene Kuruluşu</span>
              <input
                name="body"
                defaultValue={currentBody ?? ''}
                placeholder="TSE, TÜRKAK..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
              />
            </label>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-xl border border-slate-700 py-2.5 text-sm text-slate-300"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={pending}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-60"
              >
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                Kaydet
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
