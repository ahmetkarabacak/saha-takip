'use client';

import localforage from 'localforage';

/**
 * Saha koşullarında (bodrum kat, asansör kuyusu, fabrika içi) internet yoktur.
 * Teknisyonun yaptığı her şey önce cihaza yazılır, bağlantı gelince sunucuya akar.
 */

export const outbox = localforage.createInstance({
  name: 'saha-takip',
  storeName: 'outbox',
  description: 'Sunucuya gönderilmeyi bekleyen işlemler',
});

export const cache = localforage.createInstance({
  name: 'saha-takip',
  storeName: 'cache',
  description: 'Çevrimdışı çalışmak için indirilen veriler',
});

export const blobs = localforage.createInstance({
  name: 'saha-takip',
  storeName: 'blobs',
  description: 'Yüklenmeyi bekleyen fotoğraf ve imzalar',
});

export type QueueItem =
  | {
      id: string;
      kind: 'action';
      createdAt: string;
      workOrderId: string;
      action: 'accept' | 'start_travel' | 'arrive' | 'start' | 'pause' | 'complete' | 'reject';
      lat: number | null;
      lng: number | null;
      payload: Record<string, unknown>;
      occurredAt: string;
      tries: number;
      error?: string;
    }
  | {
      id: string;
      kind: 'photo';
      createdAt: string;
      workOrderId: string;
      organizationId: string;
      blobKey: string;
      photoKind: 'before' | 'during' | 'after' | 'part' | 'fault' | 'document';
      caption: string | null;
      lat: number | null;
      lng: number | null;
      takenAt: string;
      tries: number;
      error?: string;
    }
  | {
      id: string;
      kind: 'signature';
      createdAt: string;
      workOrderId: string;
      organizationId: string;
      blobKey: string;
      signerName: string;
      signerTitle: string | null;
      tries: number;
      error?: string;
    }
  | {
      id: string;
      kind: 'material';
      createdAt: string;
      workOrderId: string;
      organizationId: string;
      materialId: string | null;
      name: string;
      barcode: string | null;
      quantity: number;
      unit: string;
      unitPrice: number;
      fromLocationId: string | null;
      serialNo: string | null;
      oldSerialNo: string | null;
      isWarranty: boolean;
      tries: number;
      error?: string;
    }
  | {
      id: string;
      kind: 'location';
      createdAt: string;
      technicianId: string;
      lat: number;
      lng: number;
      accuracy: number | null;
      speed: number | null;
      heading: number | null;
      battery: number | null;
      workOrderId: string | null;
      recordedAt: string;
      tries: number;
      error?: string;
    };

export async function enqueue(item: QueueItem) {
  await outbox.setItem(item.id, item);
  window.dispatchEvent(new CustomEvent('outbox:changed'));
  return item;
}

export async function listQueue(): Promise<QueueItem[]> {
  const items: QueueItem[] = [];
  await outbox.iterate<QueueItem, void>((value) => {
    items.push(value);
  });
  return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function dequeue(id: string) {
  await outbox.removeItem(id);
  window.dispatchEvent(new CustomEvent('outbox:changed'));
}

export async function queueCount() {
  return await outbox.length();
}

export async function saveBlob(key: string, blob: Blob) {
  await blobs.setItem(key, blob);
}

export async function readBlob(key: string) {
  return await blobs.getItem<Blob>(key);
}

export async function removeBlob(key: string) {
  await blobs.removeItem(key);
}
