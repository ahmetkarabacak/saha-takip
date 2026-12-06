'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Loader2, X } from 'lucide-react';
import { updateTechnicianProfile } from '@/app/admin/teknisyenler/edit-action';
import { ALL_SKILLS, SKILL_LABEL } from '@/lib/constants';
import { cn } from '@/lib/utils';

const LocationPicker = dynamic(
  () => import('@/components/map/location-picker').then((m) => m.LocationPicker),
  { ssr: false, loading: () => <div className="h-56 rounded-xl bg-slate-900" /> }
);

type TechnicianData = {
  id: string;
  full_name: string;
  phone: string | null;
  employee_code: string | null;
  skills: string[] | null;
  brands: string[] | null;
  vehicle_plate: string | null;
  work_start: string | null;
  work_end: string | null;
  home_lat: number | null;
  home_lng: number | null;
};

export function TechnicianEditButton({ technician }: { technician: TechnicianData }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [lat, setLat] = useState<number | null>(technician.home_lat);
  const [lng, setLng] = useState<number | null>(technician.home_lng);

  function submit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await updateTechnicianProfile(technician.id, formData);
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
        className="text-[11px] text-slate-500 transition hover:text-amber-300"
      >
        Düzenle
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-10">
          <form action={submit} className="surface w-full max-w-lg space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-100">Personeli Düzenle</h2>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-500">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-400">
                  Ad Soyad <span className="text-red-400">*</span>
                </span>
                <input
                  name="full_name"
                  required
                  defaultValue={technician.full_name}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-400">Personel Kodu</span>
                <input
                  name="employee_code"
                  defaultValue={technician.employee_code ?? ''}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-400">Telefon</span>
                <input
                  name="phone"
                  defaultValue={technician.phone ?? ''}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-400">Araç Plakası</span>
                <input
                  name="vehicle_plate"
                  defaultValue={technician.vehicle_plate ?? ''}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                />
              </label>
            </div>

            <div>
              <span className="mb-1.5 block text-[11px] text-slate-400">Yetkinlikler</span>
              <div className="flex flex-wrap gap-1.5">
                {ALL_SKILLS.map((s) => (
                  <label key={s} className="cursor-pointer">
                    <input
                      type="checkbox"
                      name="skills"
                      value={s}
                      defaultChecked={(technician.skills ?? []).includes(s)}
                      className="peer sr-only"
                    />
                    <span
                      className={cn(
                        'block rounded-lg border border-slate-700 px-2.5 py-1.5 text-[11px] text-slate-400 transition',
                        'peer-checked:border-sky-500/50 peer-checked:bg-sky-500/15 peer-checked:text-sky-300'
                      )}
                    >
                      {SKILL_LABEL[s]}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="mb-1 block text-[11px] text-slate-400">Marka yetkinliği (virgülle)</span>
              <input
                name="brands"
                defaultValue={(technician.brands ?? []).join(', ')}
                placeholder="otis, kone, arkel"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-400">Mesai Başlangıç</span>
                <input
                  name="work_start"
                  type="time"
                  defaultValue={(technician.work_start ?? '08:30').slice(0, 5)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-400">Mesai Bitiş</span>
                <input
                  name="work_end"
                  type="time"
                  defaultValue={(technician.work_end ?? '18:00').slice(0, 5)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                />
              </label>
            </div>

            <div>
              <span className="mb-1.5 block text-[11px] text-slate-400">
                Ev / Depo Konumu (mesai başlangıcında buradan yakın işe atanır)
              </span>
              <LocationPicker lat={lat} lng={lng} onChange={(la, ln) => { setLat(la); setLng(ln); }} />
              <input type="hidden" name="home_lat" value={lat ?? ''} readOnly />
              <input type="hidden" name="home_lng" value={lng ?? ''} readOnly />
            </div>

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
                Kaydet
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
