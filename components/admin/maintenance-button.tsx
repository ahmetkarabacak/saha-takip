'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarPlus, Loader2 } from 'lucide-react';
import { generateMaintenanceOrders } from '@/app/admin/actions';

export function MaintenanceButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-2">
      {message && <span className="text-xs text-emerald-400">{message}</span>}
      <button
        onClick={() =>
          startTransition(async () => {
            const res = await generateMaintenanceOrders();
            setMessage(res.message);
            router.refresh();
            setTimeout(() => setMessage(null), 5000);
          })
        }
        disabled={pending}
        className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarPlus className="h-4 w-4" />}
        Bakım İş Emirlerini Üret
      </button>
    </div>
  );
}
