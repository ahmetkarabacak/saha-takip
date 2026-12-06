import { LogOut, ShieldCheck } from 'lucide-react';
import { logout } from '@/app/login/actions';
import { ChangePasswordButton } from '@/components/change-password-button';
import { initials } from '@/lib/utils';

export function PlatformShell({
  children,
  fullName,
}: {
  children: React.ReactNode;
  fullName: string;
}) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 lg:px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500 text-slate-950">
            <ShieldCheck className="h-5 w-5" strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-100">Platform Yönetimi</p>
            <p className="text-[11px] text-slate-500">Saha Takip Sistemi · sağlayıcı paneli</p>
          </div>

          <div className="ml-auto flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-500/20 text-xs font-bold text-violet-300">
              {initials(fullName)}
            </div>
            <span className="hidden text-sm text-slate-300 sm:inline">{fullName}</span>
            <ChangePasswordButton />
            <form action={logout}>
              <button
                type="submit"
                title="Çıkış yap"
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 lg:p-6">{children}</main>
    </div>
  );
}
