import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTL(value: number | null | undefined) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}

export function formatTime(value: string | Date | null | undefined) {
  if (!value) return '-';
  return new Date(value).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return '-';
  return new Date(value).toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** "3 dk önce", "2 sa önce" */
export function timeAgo(value: string | Date | null | undefined) {
  if (!value) return '-';
  const diff = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (diff < 60) return 'az önce';
  if (diff < 3600) return Math.floor(diff / 60) + ' dk önce';
  if (diff < 86400) return Math.floor(diff / 3600) + ' sa önce';
  return Math.floor(diff / 86400) + ' gün önce';
}

export function formatDuration(minutes: number | null | undefined) {
  if (minutes === null || minutes === undefined) return '-';
  if (minutes < 60) return minutes + ' dk';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? h + ' sa ' + m + ' dk' : h + ' sa';
}

/** Kalan süreyi "45 dk" / "-12 dk (gecikti)" biçiminde verir */
export function slaText(minutesLeft: number | null | undefined) {
  if (minutesLeft === null || minutesLeft === undefined) return null;
  if (minutesLeft < 0) return Math.abs(minutesLeft) + ' dk gecikti';
  if (minutesLeft < 60) return minutesLeft + ' dk kaldı';
  return Math.floor(minutesLeft / 60) + ' sa kaldı';
}

/** İki koordinat arası kuş uçuşu km */
export function haversineKm(a: [number, number], b: [number, number]) {
  const R = 6371;
  const dLat = ((b[1] - a[1]) * Math.PI) / 180;
  const dLng = ((b[0] - a[0]) * Math.PI) / 180;
  const lat1 = (a[1] * Math.PI) / 180;
  const lat2 = (b[1] * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function uuid() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  let out = '';
  const tpl = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';
  for (const c of tpl) {
    if (c === 'x' || c === 'y') {
      const r = (Math.random() * 16) | 0;
      out += (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    } else {
      out += c;
    }
  }
  return out;
}

/** wa.me bağlantısı üretir — otomatik gönderim yapmaz, yalnızca sohbeti hazır metinle açar */
export function whatsappLink(phone: string | null | undefined, message?: string) {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, '');
  if (!digits) return null;
  const withCountry = digits.startsWith('90') ? digits : digits.startsWith('0') ? '90' + digits.slice(1) : '90' + digits;
  const text = message ? '?text=' + encodeURIComponent(message) : '';
  return 'https://wa.me/' + withCountry + text;
}

export function initials(name: string | null | undefined) {
  if (!name) return '?';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('');
}
