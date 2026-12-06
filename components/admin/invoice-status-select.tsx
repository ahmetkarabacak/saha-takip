'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { setInvoiceStatus } from '@/app/admin/faturalar/actions';
import type { Database } from '@/lib/database.types';

type InvoiceStatus = Database['public']['Tables']['invoices']['Row']['status'];

const OPTIONS: { value: InvoiceStatus; label: string }[] = [
  { value: 'draft', label: 'Taslak' },
  { value: 'sent', label: 'Gönderildi' },
  { value: 'paid', label: 'Tahsil edildi' },
  { value: 'cancelled', label: 'İptal edildi' },
];

export function InvoiceStatusSelect({ invoiceId, status }: { invoiceId: string; status: InvoiceStatus }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-1.5">
      <select
        value={status}
        disabled={pending}
        onChange={(e) =>
          startTransition(async () => {
            await setInvoiceStatus(invoiceId, e.target.value as InvoiceStatus);
            router.refresh();
          })
        }
        onClick={(e) => e.stopPropagation()}
        className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 disabled:opacity-60"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {pending && <Loader2 className="h-3 w-3 animate-spin text-slate-500" />}
    </div>
  );
}
