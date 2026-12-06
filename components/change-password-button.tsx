'use client';

import { useState } from 'react';
import { CheckCircle2, KeyRound, Loader2, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

/** Oturum açmış herhangi bir kullanıcının (yönetici/teknisyen/platform admini) şifresini değiştirmesi */
export function ChangePasswordButton({ variant = 'link' }: { variant?: 'link' | 'menu' }) {
  const supabase = createClient();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setOpen(false);
    setCurrent('');
    setPassword('');
    setPassword2('');
    setError(null);
    setDone(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('Yeni şifre en az 8 karakter olmalı.');
      return;
    }
    if (password !== password2) {
      setError('Yeni şifreler eşleşmiyor.');
      return;
    }

    setBusy(true);

    // Mevcut şifreyi doğrulamak için kullanıcının kendi e-postasıyla yeniden giriş dener
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user?.email) {
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: current,
      });
      if (verifyError) {
        setBusy(false);
        setError('Mevcut şifreniz yanlış.');
        return;
      }
    }

    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }
    setDone(true);
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={
          variant === 'menu'
            ? 'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 transition hover:bg-slate-800/60'
            : 'flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300'
        }
      >
        <KeyRound className="h-4 w-4" />
        Şifre Değiştir
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="surface w-full max-w-sm p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-100">Şifre Değiştir</h3>
              <button onClick={close} className="text-slate-500">
                <X className="h-4 w-4" />
              </button>
            </div>

            {done ? (
              <div className="py-2 text-center">
                <CheckCircle2 className="mx-auto mb-2 h-7 w-7 text-emerald-400" />
                <p className="text-sm text-slate-200">Şifreniz güncellendi.</p>
                <button
                  onClick={close}
                  className="mt-4 w-full rounded-xl bg-amber-500 py-2.5 text-sm font-semibold text-slate-950"
                >
                  Tamam
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-3">
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-400">Mevcut şifre</span>
                  <input
                    type="password"
                    required
                    value={current}
                    onChange={(e) => setCurrent(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-400">Yeni şifre</span>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="En az 8 karakter"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-400">Yeni şifre (tekrar)</span>
                  <input
                    type="password"
                    required
                    value={password2}
                    onChange={(e) => setPassword2(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-slate-200"
                  />
                </label>

                {error && <p className="text-xs text-red-400">{error}</p>}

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
                    disabled={busy}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-60"
                  >
                    {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                    Güncelle
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
