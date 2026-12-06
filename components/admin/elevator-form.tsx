'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpDown, Loader2, Plus, X } from 'lucide-react';
import { createElevator, deactivateElevator, updateElevator } from '@/app/admin/asansorler/actions';
import { DRIVE_TYPE_LABEL, ELEVATOR_TYPE_LABEL } from '@/lib/constants';

type ElevatorData = {
  id: string;
  code: string;
  registration_no: string | null;
  serial_no: string | null;
  brand: string | null;
  model: string | null;
  elevator_type: string;
  drive_type: string;
  control_panel_brand: string | null;
  door_brand: string | null;
  capacity_kg: number | null;
  person_capacity: number | null;
  stops: number | null;
  floors: number | null;
  speed_mps: number | null;
  has_machine_room: boolean;
  installation_date: string | null;
  maintenance_interval_days: number;
  inspection_body: string | null;
  notes: string | null;
};

function Fields({ initial }: { initial?: ElevatorData }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">
            Bina içi tanım <span className="text-red-400">*</span>
          </span>
          <input
            name="code"
            required
            defaultValue={initial?.code}
            placeholder="Örn. A Blok 1 No"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Kayıt No</span>
          <input
            name="registration_no"
            defaultValue={initial?.registration_no ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Marka</span>
          <input
            name="brand"
            defaultValue={initial?.brand ?? ''}
            placeholder="Otis, Kone, Arkel..."
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Model</span>
          <input
            name="model"
            defaultValue={initial?.model ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Seri No</span>
          <input
            name="serial_no"
            defaultValue={initial?.serial_no ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Tip</span>
          <select
            name="elevator_type"
            defaultValue={initial?.elevator_type ?? 'passenger'}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          >
            {Object.entries(ELEVATOR_TYPE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Tahrik</span>
          <select
            name="drive_type"
            defaultValue={initial?.drive_type ?? 'traction_gearless'}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          >
            {Object.entries(DRIVE_TYPE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Kumanda Panosu Markası</span>
          <input
            name="control_panel_brand"
            defaultValue={initial?.control_panel_brand ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Kapı Markası</span>
          <input
            name="door_brand"
            defaultValue={initial?.door_brand ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
      </div>

      <div className="grid grid-cols-4 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Kapasite (kg)</span>
          <input
            name="capacity_kg"
            type="number"
            defaultValue={initial?.capacity_kg ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Kişi Sayısı</span>
          <input
            name="person_capacity"
            type="number"
            defaultValue={initial?.person_capacity ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Durak</span>
          <input
            name="stops"
            type="number"
            defaultValue={initial?.stops ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Hız (m/s)</span>
          <input
            name="speed_mps"
            type="number"
            step="0.1"
            defaultValue={initial?.speed_mps ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Montaj Tarihi</span>
          <input
            name="installation_date"
            type="date"
            defaultValue={initial?.installation_date ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Bakım Periyodu (gün)</span>
          <input
            name="maintenance_interval_days"
            type="number"
            defaultValue={initial?.maintenance_interval_days ?? 30}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-[11px] text-slate-400">Muayene Kuruluşu</span>
        <input
          name="inspection_body"
          defaultValue={initial?.inspection_body ?? ''}
          placeholder="TSE, TÜRKAK..."
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
        />
      </label>

      <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2.5">
        <input
          name="has_machine_room"
          type="checkbox"
          defaultChecked={initial?.has_machine_room ?? true}
          className="accent-amber-500"
        />
        <span className="text-xs text-slate-300">Makine dairesi var</span>
      </label>

      <label className="block">
        <span className="mb-1 block text-[11px] text-slate-400">Notlar</span>
        <textarea
          name="notes"
          rows={2}
          defaultValue={initial?.notes ?? ''}
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
        />
      </label>
    </>
  );
}

export function ElevatorCreateButton({ siteId }: { siteId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await createElevator(siteId, formData);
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
        className="flex items-center gap-1 text-[11px] text-amber-400 hover:underline"
      >
        <Plus className="h-3 w-3" />
        Asansör ekle
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-10">
          <form action={submit} className="surface w-full max-w-lg space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-100">
                <ArrowUpDown className="h-5 w-5 text-amber-400" />
                Yeni Asansör
              </h2>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-500">
                <X className="h-5 w-5" />
              </button>
            </div>

            <Fields />

            {error && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            )}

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
                Asansörü Ekle
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export function ElevatorEditButton({ elevator }: { elevator: ElevatorData }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false);

  function submit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await updateElevator(elevator.id, formData);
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
        className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 transition hover:border-amber-500/40 hover:text-amber-300"
      >
        Düzenle
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-10">
          <form action={submit} className="surface w-full max-w-lg space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-100">Asansörü Düzenle</h2>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-500">
                <X className="h-5 w-5" />
              </button>
            </div>

            <Fields initial={elevator} />

            {error && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            )}

            <div className="flex items-center justify-between border-t border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => setConfirmingDeactivate(true)}
                className="text-xs text-red-400 hover:underline"
              >
                Hizmet dışı bırak
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-300"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-60"
                >
                  {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Kaydet
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {confirmingDeactivate && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
          <div className="surface w-full max-w-sm p-5">
            <h3 className="mb-2 text-sm font-bold text-slate-100">Asansörü hizmet dışı bırak</h3>
            <p className="mb-4 text-xs text-slate-400">
              <strong className="text-slate-200">{elevator.code}</strong> için yeni iş
              emri oluşturulamayacak. Geçmiş kayıtlar korunur.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmingDeactivate(false)}
                className="flex-1 rounded-xl border border-slate-700 py-2.5 text-sm text-slate-300"
              >
                Vazgeç
              </button>
              <button
                onClick={() =>
                  startTransition(async () => {
                    await deactivateElevator(elevator.id);
                    setConfirmingDeactivate(false);
                    setOpen(false);
                    router.refresh();
                  })
                }
                disabled={pending}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                Hizmet dışı bırak
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
