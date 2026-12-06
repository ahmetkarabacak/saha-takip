import { ArrowUpDown, ShieldAlert } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { InviteForm } from './invite-form';
import { ROLE_LABEL, type UserRole } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export default async function InvitePage({ params }: { params: Promise<{ kod: string }> }) {
  const { kod } = await params;
  const supabase = await createClient();

  const { data } = await supabase.rpc('invitation_info', { p_code: kod });
  const info = data?.[0];

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.10),transparent_55%)] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-slate-950">
            <ArrowUpDown className="h-7 w-7" strokeWidth={2.5} />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-100">Saha Takip Sistemi</h1>
        </div>

        {!info || !info.valid ? (
          <div className="surface p-6 text-center">
            <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-amber-400" />
            <p className="text-sm font-semibold text-slate-200">Bağlantı geçersiz</p>
            <p className="mt-1 text-xs text-slate-400">
              {info?.reason ?? 'Davet bulunamadı.'} Firma yöneticinizden yeni bağlantı isteyin.
            </p>
          </div>
        ) : (
          <div className="surface p-6">
            <p className="mb-1 text-sm text-slate-300">
              Merhaba <strong className="text-slate-100">{info.full_name}</strong>,
            </p>
            <p className="mb-5 text-xs text-slate-400">
              <strong className="text-amber-300">{info.organization_name}</strong> sizi{' '}
              {ROLE_LABEL[(info.role ?? 'technician') as UserRole].toLocaleLowerCase('tr')} olarak
              ekledi. Hesabınızı oluşturmak için e-posta ve şifrenizi belirleyin.
            </p>

            <InviteForm code={kod} isTechnician={info.role === 'technician'} />
          </div>
        )}
      </div>
    </main>
  );
}
