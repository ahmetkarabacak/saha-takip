'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, Loader2, X } from 'lucide-react';
import { dequeue, enqueue, listQueue, readBlob, removeBlob, saveBlob } from '@/lib/offline/db';
import { flushQueue } from '@/lib/offline/sync';
import { createClient } from '@/lib/supabase/client';
import { uuid } from '@/lib/utils';
import { cn } from '@/lib/utils';

type LocalPhoto = {
  id: string;
  url: string;
  kind: string;
  pending: boolean;
  blobKey?: string;
  storagePath?: string;
};

/** Fotoğrafı küçültür: 4 MB'lık kareyi sahada yüklemek yerine ~200 KB gönderir */
async function compress(file: File, maxSize = 1600, quality = 0.72): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b ?? file), 'image/jpeg', quality)
  );
}

export function PhotoCapture({
  workOrderId,
  organizationId,
  position,
}: {
  workOrderId: string;
  organizationId: string;
  position: { lat: number; lng: number } | null;
}) {
  const supabase = createClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<'before' | 'during' | 'after' | 'part'>('before');
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = async () => {
    const list: LocalPhoto[] = [];

    // Kuyrukta bekleyenler
    const queue = await listQueue();
    for (const item of queue) {
      if (item.kind !== 'photo' || item.workOrderId !== workOrderId) continue;
      const blob = await readBlob(item.blobKey);
      if (blob) {
        list.push({
          id: item.id,
          url: URL.createObjectURL(blob),
          kind: item.photoKind,
          pending: true,
          blobKey: item.blobKey,
        });
      }
    }

    // Sunucuya yüklenmiş olanlar (bağlantı yoksa sessizce atlanır)
    if (navigator.onLine) {
      try {
        const { data } = await supabase
          .from('work_order_photos')
          .select('id, storage_path, kind')
          .eq('work_order_id', workOrderId)
          .order('created_at');
        for (const p of data ?? []) {
          const { data: signed } = await supabase.storage
            .from('wo-photos')
            .createSignedUrl(p.storage_path, 3600);
          if (signed?.signedUrl) {
            list.push({
              id: p.id,
              url: signed.signedUrl,
              kind: p.kind,
              pending: false,
              storagePath: p.storage_path,
            });
          }
        }
      } catch {
        /* çevrimdışı: yalnızca cihazdaki fotoğraflar gösterilir */
      }
    }

    setPhotos(list);
  };

  useEffect(() => {
    load();
    const onChange = () => load();
    window.addEventListener('outbox:changed', onChange);
    return () => window.removeEventListener('outbox:changed', onChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workOrderId]);

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    for (const file of Array.from(files)) {
      const blob = await compress(file);
      const id = uuid();
      const blobKey = 'photo:' + id;
      await saveBlob(blobKey, blob);
      await enqueue({
        id,
        kind: 'photo',
        createdAt: new Date().toISOString(),
        workOrderId,
        organizationId,
        blobKey,
        photoKind: kind,
        caption: null,
        lat: position?.lat ?? null,
        lng: position?.lng ?? null,
        takenAt: new Date().toISOString(),
        tries: 0,
      });
    }
    setBusy(false);
    flushQueue().catch(() => {});
    load();
  }

  /** Yanlış çekilen fotoğrafı kaldırır — bekleyen ise cihazdan, yüklenmişse sunucudan */
  async function deletePhoto(photo: LocalPhoto) {
    setDeletingId(photo.id);
    try {
      if (photo.pending && photo.blobKey) {
        await dequeue(photo.id);
        await removeBlob(photo.blobKey);
      } else if (photo.storagePath) {
        await supabase.storage.from('wo-photos').remove([photo.storagePath]);
        await supabase.from('work_order_photos').delete().eq('id', photo.id);
      }
      load();
    } finally {
      setDeletingId(null);
    }
  }

  const KINDS = [
    { key: 'before', label: 'Öncesi' },
    { key: 'after', label: 'Sonrası' },
    { key: 'part', label: 'Parça' },
    { key: 'during', label: 'Detay' },
  ] as const;

  return (
    <div>
      <div className="mb-2 flex gap-1.5">
        {KINDS.map((k) => (
          <button
            key={k.key}
            onClick={() => setKind(k.key)}
            className={cn(
              'rounded-lg px-2.5 py-1 text-[11px] font-medium transition',
              kind === k.key
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-400'
            )}
          >
            {k.label}
          </button>
        ))}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      <button
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-600 py-3 text-sm font-medium text-slate-300 active:bg-slate-800 disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
        Fotoğraf çek ({KINDS.find((k) => k.key === kind)?.label})
      </button>

      {photos.length > 0 && (
        <div className="mt-3 grid grid-cols-4 gap-2">
          {photos.map((p) => (
            <div key={p.id} className="relative overflow-hidden rounded-lg border border-slate-700">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" className="aspect-square w-full object-cover" />
              {p.pending && (
                <span className="absolute left-1 top-1 rounded bg-amber-500 px-1 text-[9px] font-bold text-slate-950">
                  ↑
                </span>
              )}
              <button
                onClick={() => deletePhoto(p)}
                disabled={deletingId === p.id}
                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white disabled:opacity-60"
              >
                {deletingId === p.id ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <X className="h-3 w-3" />
                )}
              </button>
              <span className="absolute bottom-0 left-0 right-0 bg-black/70 px-1 py-0.5 text-center text-[9px] text-slate-300">
                {KINDS.find((k) => k.key === p.kind)?.label ?? p.kind}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
