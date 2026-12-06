import { CloudOff } from 'lucide-react';

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <CloudOff className="mb-4 h-12 w-12 text-slate-600" />
      <h1 className="text-lg font-bold text-slate-100">İnternet bağlantısı yok</h1>
      <p className="mt-2 max-w-xs text-sm text-slate-400">
        Bu sayfa henüz cihazınıza indirilmemiş. Bağlantı gelince tekrar deneyin — kaydettiğiniz
        işler cihazda güvende.
      </p>
    </main>
  );
}
