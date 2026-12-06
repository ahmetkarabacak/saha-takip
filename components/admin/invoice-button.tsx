'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, Loader2 } from 'lucide-react';
import { createInvoiceDraft } from '@/app/admin/actions';

export function InvoiceButton({ workOrderId }: { workOrderId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-2">
      {message && <span className="text-xs text-emerald-400">{message}</span>}
      <button
        onClick={() =>
          startTransition(async () => {
            const res = await createInvoiceDraft(workOrderId);
            setMessage(res.message);
            router.refresh();
          })
        }
        disabled={pending}
        className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
        Fatura Taslağı Oluştur
      </button>
    </div>
  );
}
