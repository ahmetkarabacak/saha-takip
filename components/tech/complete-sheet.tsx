'use client';

import { useState } from 'react';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import { SignaturePad } from './signature-pad';
import { enqueue, saveBlob } from '@/lib/offline/db';
import { flushQueue } from '@/lib/offline/sync';
import { uuid } from '@/lib/utils';
import type { TechJob } from '@/lib/hooks/use-technician';

/**
 * İşi kapatma akışı: ne yapıldığı + müşteri imzası.
 * İmza da dahil her şey önce cihaza yazılır; internet yokken de iş kapanır.
 */
export function CompleteSheet({
  job,
  checklist,
  position,
  organizationId,
  onClose,
  onComplete,
}: {
  job: TechJob;
  checklist: { k: string; d: boolean }[];
  position: { lat: number; lng: number } | null;
  organizationId: string;
  onClose: () => void;
  onComplete: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [diagnosis, setDiagnosis] = useState('');
  const [workDone, setWorkDone] = useState('');
  const [recommendation, setRecommendation] = useState('');
  const [needsFollowup, setNeedsFollowup] = useState(false);
  const [signerName, setSignerName] = useState(job.site_contact_name ?? '');
  const [signerTitle, setSignerTitle] = useState('Bina Yetkilisi');
  const [signature, setSignature] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMaintenance = job.type === 'maintenance';
  const missing = checklist.filter((c) => !c.d).length;

  async function submit() {
    if (!workDone.trim()) {
      setError('Yapılan işlemi yazın.');
      return;
    }
    if (!signerName.trim()) {
      setError('İmzalayan kişinin adını yazın.');
      return;
    }

    setBusy(true);
    setError(null);

    let signaturePath: string | null = null;

    if (signature) {
      const id = uuid();
      const blobKey = 'sig:' + id;
      await saveBlob(blobKey, signature);
      signaturePath = organizationId + '/' + job.id + '/imza.png';
      await enqueue({
        id,
        kind: 'signature',
        createdAt: new Date().toISOString(),
        workOrderId: job.id,
        organizationId,
        blobKey,
        signerName,
        signerTitle,
        tries: 0,
      });
    }

    try {
      await onComplete({
        diagnosis: diagnosis || null,
        work_done: workDone,
        recommendation: recommendation || null,
        needs_followup: needsFollowup,
        checklist,
        signature_name: signerName,
        signature_title: signerTitle,
        signature_path: signaturePath,
        lat: position?.lat ?? null,
        lng: position?.lng ?? null,
      });
    } finally {
      // Ağ hatası olsa bile ekran kilitlenmemeli; kayıt zaten cihazda
      flushQueue().catch(() => {});
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <h2 className="text-sm font-bold text-slate-100">İşi Tamamla</h2>
        <button onClick={onClose} className="text-slate-400">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {isMaintenance && missing > 0 && (
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
            Kontrol listesinde {missing} madde işaretlenmedi. Yine de kapatabilirsiniz, rapora
            böyle geçer.
          </p>
        )}

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-400">Tespit / Arıza nedeni</span>
          <textarea
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
            rows={2}
            placeholder="Örn. Kapı fotoseli arızalı, sinyal kesik geliyor"
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-400">
            Yapılan işlem <span className="text-red-400">*</span>
          </span>
          <textarea
            value={workDone}
            onChange={(e) => setWorkDone(e.target.value)}
            rows={3}
            placeholder="Örn. Fotosel takımı değiştirildi, kapı ayarı yapıldı, 10 tur test edildi"
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-400">Müşteriye öneri</span>
          <textarea
            value={recommendation}
            onChange={(e) => setRecommendation(e.target.value)}
            rows={2}
            placeholder="Örn. Kabin butonları eskimiş, önümüzdeki bakımda değişmeli"
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100"
          />
        </label>

        <label className="flex items-center gap-2.5 rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3">
          <input
            type="checkbox"
            checked={needsFollowup}
            onChange={(e) => setNeedsFollowup(e.target.checked)}
            className="h-4 w-4 accent-amber-500"
          />
          <span className="text-xs text-slate-300">Takip işi gerekiyor (parça / ikinci ziyaret)</span>
        </label>

        <div className="border-t border-slate-800 pt-4">
          <p className="mb-2 text-xs font-medium text-slate-400">Müşteri onayı</p>

          <div className="mb-3 grid grid-cols-2 gap-2">
            <input
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              placeholder="Ad Soyad"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100"
            />
            <input
              value={signerTitle}
              onChange={(e) => setSignerTitle(e.target.value)}
              placeholder="Görevi"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-slate-100"
            />
          </div>

          <SignaturePad onChange={setSignature} />
        </div>

        {error && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}
      </div>

      <div className="safe-bottom border-t border-slate-800 p-4">
        <button
          onClick={submit}
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-4 text-base font-bold text-slate-950 disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />}
          İşi Kapat ve Gönder
        </button>
        <p className="mt-2 text-center text-[11px] text-slate-500">
          İnternet yoksa kayıt cihazda tutulur, bağlantı gelince otomatik gönderilir.
        </p>
      </div>
    </div>
  );
}
