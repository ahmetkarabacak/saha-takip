'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Check, Copy, Loader2, Plus, X } from 'lucide-react';
import { createOrganization } from '@/app/platform/actions';
import { formatDate } from '@/lib/utils';

export function OrgCreateButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [invite, setInvite] = useState<{ code: string; expiresAt: string; orgName: string } | null>(
    null
  );
  const [copied, setCopied] = useState(false);

  const link = invite
    ? (typeof window !== 'undefined' ? window.location.origin : '') + '/davet/' + invite.code
    : '';

  function submit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await createOrganization(formData);
      if (res.ok) {
        setInvite({ code: res.code, expiresAt: res.expiresAt, orgName: res.orgName });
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
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
      >
        <Plus className="h-4 w-4" />
        Yeni Firma
      </button>

      {!open ? null : (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-10">
          {invite ? (
            <div className="surface w-full max-w-lg p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-100">Firma açıldı</h2>
                <button onClick={close} className="text-slate-500 hover:text-slate-300">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="mb-3 text-sm text-slate-300">
                <strong>{invite.orgName}</strong> sisteme eklendi. Bu bağlantıyı firma
                yetkilisine gönderin; kendi şifresini belirleyip firma sahibi olarak
                girecek.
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
                Bağlantı {formatDate(invite.expiresAt)} tarihine kadar geçerli, tek
                kullanımlıktır. Firma 14 gün deneme süresiyle başladı.
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setInvite(null);
                    setCopied(false);
                  }}
                  className="flex-1 rounded-xl border border-slate-700 py-2.5 text-sm text-slate-300"
                >
                  Bir firma daha ekle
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
            <form action={submit} className="surface w-full max-w-lg space-y-3 p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-100">
                  <Building2 className="h-5 w-5 text-amber-400" />
                  Yeni Firma
                </h2>
                <button type="button" onClick={close} className="text-slate-500 hover:text-slate-300">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-400">
                  Firma adı <span className="text-red-400">*</span>
                </span>
                <input
                  name="name"
                  required
                  placeholder="Örn. Güven Asansör Servis Ltd."
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-400">Vergi No</span>
                  <input
                    name="tax_number"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-400">Firma Telefonu</span>
                  <input
                    name="phone"
                    placeholder="+90 212 000 00 00"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-400">Firma Adresi</span>
                <input
                  name="address"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                />
              </label>

              <div className="border-t border-slate-800 pt-3">
                <p className="mb-2 text-xs font-semibold text-slate-300">İlk yönetici (firma sahibi)</p>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-[11px] text-slate-400">
                      Ad Soyad <span className="text-red-400">*</span>
                    </span>
                    <input
                      name="owner_name"
                      required
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] text-slate-400">Telefon</span>
                    <input
                      name="owner_phone"
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                    />
                  </label>
                </div>
                <label className="mt-3 block">
                  <span className="mb-1 block text-[11px] text-slate-400">
                    E-posta (bilgi amaçlı, kayıtta kendisi belirleyecek)
                  </span>
                  <input
                    name="owner_email"
                    type="email"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                  />
                </label>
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
                  Firmayı Oluştur
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </>
  );
}
