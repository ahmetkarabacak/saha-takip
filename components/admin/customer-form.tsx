'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Loader2, Plus, X } from 'lucide-react';
import { createCustomer, updateCustomer } from '@/app/admin/musteriler/actions';

const CUSTOMER_TYPES = [
  { value: 'building_management', label: 'Bina/Site Yönetimi' },
  { value: 'company', label: 'Şirket' },
  { value: 'contractor', label: 'Müteahhit' },
  { value: 'individual', label: 'Bireysel' },
  { value: 'public', label: 'Kamu' },
];

type CustomerData = {
  id: string;
  name: string;
  code: string | null;
  customer_type: string;
  tax_office: string | null;
  tax_number: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  district: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  payment_term_days: number;
  notes: string | null;
};

function Fields({ initial }: { initial?: CustomerData }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">
            Müşteri adı <span className="text-red-400">*</span>
          </span>
          <input
            name="name"
            required
            defaultValue={initial?.name}
            placeholder="Örn. Nurol Plaza Site Yönetimi"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Müşteri Kodu</span>
          <input
            name="code"
            defaultValue={initial?.code ?? ''}
            placeholder="M-006"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-[11px] text-slate-400">Müşteri Tipi</span>
        <select
          name="customer_type"
          defaultValue={initial?.customer_type ?? 'building_management'}
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
        >
          {CUSTOMER_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Vergi Dairesi</span>
          <input
            name="tax_office"
            defaultValue={initial?.tax_office ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Vergi No</span>
          <input
            name="tax_number"
            defaultValue={initial?.tax_number ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Telefon</span>
          <input
            name="phone"
            defaultValue={initial?.phone ?? ''}
            placeholder="+90 212 000 00 00"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">E-posta</span>
          <input
            name="email"
            type="email"
            defaultValue={initial?.email ?? ''}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-[11px] text-slate-400">Fatura Adresi</span>
        <input
          name="address"
          defaultValue={initial?.address ?? ''}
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
          <span className="mb-1 block text-[11px] text-slate-400">Ödeme Vadesi (gün)</span>
          <input
            name="payment_term_days"
            type="number"
            defaultValue={initial?.payment_term_days ?? 30}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-slate-400">Yetkili Adı</span>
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

export function CustomerCreateButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await createCustomer(formData);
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
        className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
      >
        <Plus className="h-4 w-4" />
        Müşteri Ekle
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-10">
          <form action={submit} className="surface w-full max-w-lg space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-100">
                <Building2 className="h-5 w-5 text-amber-400" />
                Yeni Müşteri
              </h2>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-500 hover:text-slate-300">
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
                Müşteriyi Ekle
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export function CustomerEditButton({ customer }: { customer: CustomerData }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await updateCustomer(customer.id, formData);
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
              <h2 className="text-base font-bold text-slate-100">Müşteriyi Düzenle</h2>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-500 hover:text-slate-300">
                <X className="h-5 w-5" />
              </button>
            </div>

            <Fields initial={customer} />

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
