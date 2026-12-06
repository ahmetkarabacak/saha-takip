'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Loader2, Plus, X } from 'lucide-react';
import { createSite, deactivateSite, updateSite } from '@/app/admin/musteriler/actions';

const LocationPicker = dynamic(
  () => import('@/components/map/location-picker').then((m) => m.LocationPicker),
  { ssr: false, loading: () => <div className="h-56 rounded-xl bg-slate-900" /> }
);

const BUILDING_TYPES = [
  { value: '', label: 'Belirtilmedi' },
  { value: 'residential', label: 'Konut / Site' },
  { value: 'office', label: 'Ofis' },
  { value: 'hospital', label: 'Hastane' },
  { value: 'hotel', label: 'Otel' },
  { value: 'factory', label: 'Fabrika' },
  { value: 'mall', label: 'AVM' },
  { value: 'public', label: 'Kamu' },
];

type SiteData = {
  id: string;
  name: string;
  address: string;
  city: string | null;
  district: string | null;
  postal_code: string | null;
  building_type: string | null;
  floor_count: number | null;
  entrance_code: string | null;
  key_note: string | null;
  parking_note: string | null;
  access_note: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  lat: number | null;
  lng: number | null;
};

function Fields({ initial, lat, lng, onLocation }: {
  initial?: SiteData;
  lat: number | null;
  lng: number | null;
  onLocation: (lat: number, lng: number) => void;
}) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">
            Bina adı <span className="text-red-400">*</span>
          </span>
          <input
            name="name"
            required
            defaultValue={initial?.name}
            placeholder="Örn. A Blok"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Bina Tipi</span>
          <select
            name="building_type"
            defaultValue={initial?.building_type ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          >
            {BUILDING_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-[11px] text-slate-400">
          Adres <span className="text-red-400">*</span>
        </span>
        <input
          name="address"
          required
          defaultValue={initial?.address}
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
        />
      </label>

      <div className="grid grid-cols-3 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">İl</span>
          <input
            name="city"
            defaultValue={initial?.city ?? 'İstanbul'}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">İlçe</span>
          <input
            name="district"
            defaultValue={initial?.district ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Kat Sayısı</span>
          <input
            name="floor_count"
            type="number"
            defaultValue={initial?.floor_count ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
      </div>

      <LocationPicker lat={lat} lng={lng} onChange={onLocation} />
      <input type="hidden" name="lat" value={lat ?? ''} readOnly />
      <input type="hidden" name="lng" value={lng ?? ''} readOnly />

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Kapı/Giriş Kodu</span>
          <input
            name="entrance_code"
            defaultValue={initial?.entrance_code ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Anahtar / Kapıcı Notu</span>
          <input
            name="key_note"
            defaultValue={initial?.key_note ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Otopark Notu</span>
          <input
            name="parking_note"
            defaultValue={initial?.parking_note ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Erişim Notu</span>
          <input
            name="access_note"
            defaultValue={initial?.access_note ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Bina Yetkilisi</span>
          <input
            name="contact_name"
            defaultValue={initial?.contact_name ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Yetkili Telefonu</span>
          <input
            name="contact_phone"
            defaultValue={initial?.contact_phone ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
      </div>
    </>
  );
}

export function SiteCreateButton({ customerId }: { customerId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);

  function submit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await createSite(customerId, formData);
      if (res.ok) {
        setOpen(false);
        setLat(null);
        setLng(null);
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
        className="flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/25"
      >
        <Plus className="h-3.5 w-3.5" />
        Bina Ekle
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-10">
          <form action={submit} className="surface w-full max-w-lg space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-100">Yeni Bina</h2>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-500">
                <X className="h-5 w-5" />
              </button>
            </div>

            <Fields lat={lat} lng={lng} onLocation={(la, ln) => { setLat(la); setLng(ln); }} />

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
                Binayı Ekle
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export function SiteEditButton({ site, customerId }: { site: SiteData; customerId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [lat, setLat] = useState<number | null>(site.lat);
  const [lng, setLng] = useState<number | null>(site.lng);
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false);

  function submit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await updateSite(site.id, customerId, formData);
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
        düzenle
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-10">
          <form action={submit} className="surface w-full max-w-lg space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-100">Binayı Düzenle</h2>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-500">
                <X className="h-5 w-5" />
              </button>
            </div>

            <Fields initial={site} lat={lat} lng={lng} onLocation={(la, ln) => { setLat(la); setLng(ln); }} />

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
                Bu binayı pasife al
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
            <h3 className="mb-2 text-sm font-bold text-slate-100">Binayı pasife al</h3>
            <p className="mb-4 text-xs text-slate-400">
              <strong className="text-slate-200">{site.name}</strong> ve içindeki asansörler
              listelerde görünmeyecek. Geçmiş kayıtlar korunur.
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
                    await deactivateSite(site.id, customerId);
                    setConfirmingDeactivate(false);
                    setOpen(false);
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
