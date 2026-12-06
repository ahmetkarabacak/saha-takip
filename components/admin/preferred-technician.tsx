'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, UserCheck } from 'lucide-react';
import { setPreferredTechnician } from '@/app/admin/asansorler/actions';

export function PreferredTechnicianSelect({
  elevatorId,
  currentTechnicianId,
  technicians,
}: {
  elevatorId: string;
  currentTechnicianId: string | null;
  technicians: { id: string; full_name: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
        <UserCheck className="h-3 w-3" />
        Bakım İçin Tercih Edilen Teknisyen
      </span>
      <div className="flex items-center gap-2">
        <select
          defaultValue={currentTechnicianId ?? ''}
          disabled={pending}
          onChange={(e) =>
            startTransition(async () => {
              await setPreferredTechnician(elevatorId, e.target.value || null);
              router.refresh();
            })
          }
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200 disabled:opacity-60"
        >
          <option value="">Otomatik ata (en yakın uygun)</option>
          {technicians.map((t) => (
            <option key={t.id} value={t.id}>
              {t.full_name}
            </option>
          ))}
        </select>
        {pending && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-slate-500" />}
      </div>
      <p className="mt-1 text-[10px] text-slate-500">
        Periyodik bakım iş emirleri otomatik üretilirken bu kişiye atanır.
      </p>
    </label>
  );
}
