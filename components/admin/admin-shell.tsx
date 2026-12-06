'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  ArrowUpDown,
  Building2,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Package,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { cn, initials } from '@/lib/utils';
import { ROLE_LABEL, type UserRole } from '@/lib/constants';
import { logout } from '@/app/login/actions';
import { SlaWatcher } from '@/components/admin/sla-watcher';
import { ChangePasswordButton } from '@/components/change-password-button';

const NAV = [
  { href: '/admin', label: 'Panel', icon: LayoutDashboard, exact: true },
  { href: '/admin/is-emirleri', label: 'İş Emirleri', icon: ClipboardList },
  { href: '/admin/harita', label: 'Canlı Harita', icon: Map },
  { href: '/admin/teknisyenler', label: 'Teknisyenler', icon: Users },
  { href: '/admin/musteriler', label: 'Müşteriler', icon: Building2 },
  { href: '/admin/asansorler', label: 'Asansörler', icon: ArrowUpDown },
  { href: '/admin/malzeme', label: 'Malzeme & Stok', icon: Package },
  { href: '/admin/faturalar', label: 'Faturalar', icon: FileText },
  { href: '/admin/raporlar', label: 'Raporlar', icon: TrendingUp },
];

export function AdminShell({
  children,
  userName,
  role,
  orgName,
}: {
  children: React.ReactNode;
  userName: string;
  role: UserRole;
  orgName: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav className="flex flex-col gap-0.5">
      {NAV.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
              active
                ? 'bg-amber-500/10 text-amber-300'
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
            )}
          >
            <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      {/* Masaüstü kenar çubuğu */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-800/80 bg-slate-950/60 p-4 lg:flex">
        <Link href="/admin" className="mb-6 flex items-center gap-2.5 px-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
            <ArrowUpDown className="h-5 w-5" strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-100">Saha Takip</p>
            <p className="truncate text-[11px] text-slate-500">{orgName}</p>
          </div>
        </Link>
        {nav}
        <div className="mt-auto pt-4">
          <div className="surface-flat flex items-center gap-2.5 p-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-700 text-xs font-bold text-slate-200">
              {initials(userName)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-200">{userName}</p>
              <p className="truncate text-[11px] text-slate-500">{ROLE_LABEL[role]}</p>
            </div>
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
          <div className="mt-1.5 px-1">
            <ChangePasswordButton />
          </div>
        </div>
      </aside>

      {/* Mobil çekmece */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 flex h-full w-64 flex-col border-r border-slate-800 bg-slate-950 p-4">
            <div className="mb-6 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-100">Saha Takip</span>
              <button onClick={() => setOpen(false)} className="text-slate-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav}
            <div className="mt-auto">
              <ChangePasswordButton variant="menu" />
              <form action={logout}>
                <button
                  type="submit"
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 hover:bg-slate-800/60"
                >
                  <LogOut className="h-[18px] w-[18px]" />
                  Çıkış Yap
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-slate-800/80 px-4 py-3 lg:hidden">
          <button onClick={() => setOpen(true)} className="text-slate-400">
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-slate-100">Saha Takip</span>
        </header>
        <main className="min-w-0 flex-1 p-4 lg:p-6">
          <SlaWatcher />
          {children}
        </main>
      </div>
    </div>
  );
}
