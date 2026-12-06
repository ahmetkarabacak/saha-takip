'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import dynamicImport from 'next/dynamic';
import { Check, Copy, Loader2, UserPlus, X } from 'lucide-react';
import { createTechnicianInvite } from '@/app/admin/teknisyenler/actions';
import { ALL_SKILLS, ROLE_LABEL, SKILL_LABEL } from '@/lib/constants';
import { cn, formatDate } from '@/lib/utils';

const LocationPicker = dynamicImport(
  () => import('@/components/map/location-picker').then((m) => m.LocationPicker),
  { ssr: false, loading: () => <div className="h-56 rounded-xl bg-slate-900" /> }
);

export function TechnicianCreateButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [invite, setInvite] = useState<{ code: string; expiresAt: string; fullName: string } | null>(
    null
  );
  const [copied, setCopied] = useState(false);
  const [homeLat, setHomeLat] = useState<number | null>(null);
  const [homeLng, setHomeLng] = useState<number | null>(null);

  const link = invite
    ? (typeof window !== 'undefined' ? window.location.origin : '') + '/davet/' + invite.code
    : '';

  function submit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await createTechnicianInvite(formData);
      if (res.ok) {
        setInvite({ code: res.code, expiresAt: res.expiresAt, fullName: res.fullName });
        router.refresh();
      } else {
        setError(res.message);
      }
    });
  }

  function close() {
    setOpen(false);
    setInvite(null);
    setError(null);
    setCopied(false);
    setHomeLat(null);
    setHomeLng(null);
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
      >
        <UserPlus className="h-4 w-4" />
        Personel Ekle
      </button>

      {!open ? null : (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-10">
          {invite ? (
            /* Davet oluştu: bağlantıyı paylaş */
            <div className="surface w-full max-w-lg p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-100">Davet hazır</h2>
                <button onClick={close} className="text-slate-500 hover:text-slate-300">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="mb-3 text-sm text-slate-300">
                <strong>{invite.fullName}</strong> için kayıt bağlantısı oluşturuldu. Bu bağlantıyı
                WhatsApp veya SMS ile gönderin; kendi şifresini belirleyip sisteme girecek.
              </p>

              <div className="mb-3 flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 p-2.5">
                <code className="min-w-0 flex-1 truncate text-xs text-amber-300">{link}</code>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(link);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="flex shrink-0 items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-slate-700"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" /> Kopyalandı
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Kopyala
                    </>
                  )}
                </button>
              </div>

              <p className="mb-4 text-[11px] text-slate-500">
                Bağlantı {formatDate(invite.expiresAt)} tarihine kadar geçerli, tek kullanımlıktır.
                Araç stoğu otomatik oluşturuldu.
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setInvite(null);
                    setCopied(false);
                  }}
                  className="flex-1 rounded-xl border border-slate-700 py-2.5 text-sm text-slate-300"
                >
                  Bir kişi daha ekle
                </button>
                <button
                  onClick={close}
                  className="flex-1 rounded-xl bg-amber-500 py-2.5 text-sm font-semibold text-slate-950"
                >
                  Tamam
                </button>
              </div>
            </div>
          ) : (
            /* Personel bilgileri */
            <form action={submit} className="surface w-full max-w-lg space-y-3 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-100">Personel Ekle</h2>
                <button type="button" onClick={close} className="text-slate-500 hover:text-slate-300">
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
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-400">Görev</span>
                  <select
                    name="role"
                    defaultValue="technician"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                  >
                    {(['technician', 'dispatcher', 'accountant', 'admin'] as const).map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABEL[r]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-400">Telefon</span>
                  <input
                    name="phone"
                    placeholder="+90 532 111 22 33"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-400">Personel Kodu</span>
                  <input
                    name="employee_code"
                    placeholder="TK-05"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-400">
                  E-posta (bilgi amaçlı, kayıtta kendisi belirleyecek)
                </span>
                <input
                  name="email"
                  type="email"
                  placeholder="ahmet@firma.com"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                />
              </label>

              <div>
                <span className="mb-1.5 block text-[11px] text-slate-400">Yetkinlikler</span>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_SKILLS.map((s) => (
                    <label key={s} className="cursor-pointer">
                      <input type="checkbox" name="skills" value={s} className="peer sr-only" />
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
                <p className="mt-1 text-[10px] text-slate-500">
                  Otomatik atama bu yetkinliklere göre çalışır.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-400">
                    Marka yetkinliği (virgülle)
                  </span>
                  <input
                    name="brands"
                    placeholder="otis, kone, arkel"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-400">Araç Plakası</span>
                  <input
                    name="vehicle_plate"
                    placeholder="34 AK 1234"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-400">Mesai Başlangıç</span>
                  <input
                    name="work_start"
                    type="time"
                    defaultValue="08:30"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-400">Mesai Bitiş</span>
                  <input
                    name="work_end"
                    type="time"
                    defaultValue="18:00"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                  />
                </label>
              </div>

              <div>
                <span className="mb-1.5 block text-[11px] text-slate-400">
                  Ev / Depo Konumu (isteğe bağlı — mesai başlangıcında buradan en yakın işe atanır)
                </span>
                <LocationPicker lat={homeLat} lng={homeLng} onChange={(la, ln) => { setHomeLat(la); setHomeLng(ln); }} />
                <input type="hidden" name="home_lat" value={homeLat ?? ''} readOnly />
                <input type="hidden" name="home_lng" value={homeLng ?? ''} readOnly />
              </div>

              {error && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {error}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={close}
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
                  Kaydet ve Davet Oluştur
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </>
  );
}
