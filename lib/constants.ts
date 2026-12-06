import type { Database } from '@/lib/database.types';

export type WorkOrderStatus = Database['public']['Enums']['work_order_status'];
export type WorkOrderType = Database['public']['Enums']['work_order_type'];
export type WorkOrderPriority = Database['public']['Enums']['work_order_priority'];
export type TechnicianStatus = Database['public']['Enums']['technician_status'];
export type UserRole = Database['public']['Enums']['user_role'];

export const STATUS_LABEL: Record<WorkOrderStatus, string> = {
  draft: 'Taslak',
  pending: 'Atama Bekliyor',
  assigned: 'Atandı',
  accepted: 'Kabul Edildi',
  en_route: 'Yolda',
  on_site: 'Sahada',
  in_progress: 'İşlemde',
  awaiting_parts: 'Parça Bekliyor',
  awaiting_photo: 'Belge Bekliyor',
  completed: 'Tamamlandı',
  invoiced: 'Faturalandı',
  cancelled: 'İptal',
};

export const STATUS_COLOR: Record<WorkOrderStatus, string> = {
  draft: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  assigned: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  accepted: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  en_route: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  on_site: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  in_progress: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  awaiting_parts: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  awaiting_photo: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  completed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  invoiced: 'bg-emerald-600/15 text-emerald-400 border-emerald-600/30',
  cancelled: 'bg-slate-600/15 text-slate-400 border-slate-600/30',
};

/** Kanban sütun sırası */
export const BOARD_COLUMNS: WorkOrderStatus[] = [
  'pending',
  'assigned',
  'en_route',
  'on_site',
  'in_progress',
  'awaiting_parts',
  'completed',
];

export const TYPE_LABEL: Record<WorkOrderType, string> = {
  breakdown: 'Arıza',
  entrapment: 'Mahsur Kalma',
  maintenance: 'Periyodik Bakım',
  inspection: 'Muayene / Kontrol',
  installation: 'Montaj',
  modernization: 'Modernizasyon',
  revision: 'Revizyon',
};

export const PRIORITY_LABEL: Record<WorkOrderPriority, string> = {
  low: 'Düşük',
  normal: 'Normal',
  high: 'Yüksek',
  critical: 'Kritik',
};

export const PRIORITY_COLOR: Record<WorkOrderPriority, string> = {
  low: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  normal: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  high: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  critical: 'bg-red-500/20 text-red-300 border-red-500/40',
};

export const TECH_STATUS_LABEL: Record<TechnicianStatus, string> = {
  offline: 'Çevrimdışı',
  available: 'Boşta',
  en_route: 'Yolda',
  on_site: 'Sahada',
  busy: 'İşte',
  break: 'Molada',
};

export const TECH_STATUS_DOT: Record<TechnicianStatus, string> = {
  offline: 'bg-slate-500',
  available: 'bg-emerald-500',
  en_route: 'bg-indigo-500',
  on_site: 'bg-cyan-500',
  busy: 'bg-orange-500',
  break: 'bg-amber-500',
};

export const TECH_STATUS_HEX: Record<TechnicianStatus, string> = {
  offline: '#64748b',
  available: '#10b981',
  en_route: '#6366f1',
  on_site: '#06b6d4',
  busy: '#f97316',
  break: '#f59e0b',
};

export const ROLE_LABEL: Record<UserRole, string> = {
  owner: 'Firma Sahibi',
  admin: 'Yönetici',
  dispatcher: 'Planlamacı',
  technician: 'Teknisyen',
  accountant: 'Muhasebe',
};

export const SKILL_LABEL: Record<string, string> = {
  ariza: 'Arıza',
  bakim: 'Bakım',
  montaj: 'Montaj',
  revizyon: 'Revizyon',
  hidrolik: 'Hidrolik',
  yuruyen_merdiven: 'Yürüyen Merdiven',
  kart_elektronik: 'Kart / Elektronik',
  muayene_refakat: 'Muayene Refakati',
};

export const ALL_SKILLS = Object.keys(SKILL_LABEL);

export const LABEL_COLORS: Record<string, { label: string; className: string; hex: string }> = {
  green: {
    label: 'Yeşil Etiket',
    className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    hex: '#10b981',
  },
  blue: {
    label: 'Mavi Etiket',
    className: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    hex: '#3b82f6',
  },
  yellow: {
    label: 'Sarı Etiket',
    className: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    hex: '#f59e0b',
  },
  red: {
    label: 'Kırmızı Etiket',
    className: 'bg-red-500/20 text-red-300 border-red-500/40',
    hex: '#ef4444',
  },
  none: {
    label: 'Etiket Yok',
    className: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
    hex: '#64748b',
  },
};

export const ELEVATOR_TYPE_LABEL: Record<string, string> = {
  passenger: 'İnsan Asansörü',
  freight: 'Yük Asansörü',
  service: 'Servis Asansörü',
  escalator: 'Yürüyen Merdiven',
  moving_walk: 'Yürüyen Bant',
  home_lift: 'Ev Asansörü',
  disabled_lift: 'Engelli Platformu',
};

export const DRIVE_TYPE_LABEL: Record<string, string> = {
  traction_geared: 'Dişli Halatlı',
  traction_gearless: 'Dişlisiz Halatlı',
  hydraulic: 'Hidrolik',
  mrl: 'Makine Dairesiz (MRL)',
  other: 'Diğer',
};

export const SOURCE_LABEL: Record<string, string> = {
  panel: 'Panel',
  phone: 'Telefon',
  whatsapp: 'WhatsApp',
  qr: 'QR Kod',
  auto_maintenance: 'Otomatik Bakım',
  customer_portal: 'Müşteri Portalı',
};

export const ACTIVE_STATUSES: WorkOrderStatus[] = [
  'pending',
  'assigned',
  'accepted',
  'en_route',
  'on_site',
  'in_progress',
  'awaiting_parts',
  'awaiting_photo',
];

export type SubscriptionStatus = 'trial' | 'active' | 'suspended' | 'cancelled';

export const SUBSCRIPTION_LABEL: Record<SubscriptionStatus, string> = {
  trial: 'Deneme',
  active: 'Aktif',
  suspended: 'Askıda',
  cancelled: 'İptal',
};

export const SUBSCRIPTION_COLOR: Record<SubscriptionStatus, string> = {
  trial: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  active: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  suspended: 'bg-red-500/20 text-red-300 border-red-500/40',
  cancelled: 'bg-slate-600/15 text-slate-400 border-slate-600/30',
};

/** Standart asansör bakım kontrol listesi (mevzuata uygun 12 madde) */
export const MAINTENANCE_CHECKLIST = [
  'Makine dairesi temizlik ve genel kontrol',
  'Halat/zincir aşınma ve gerginlik kontrolü',
  'Fren sistemi ve balata kontrolü',
  'Hız regülatörü ve paraşüt testi',
  'Kat ve kabin kapı kilitleri kontrolü',
  'Fotosel / kapı emniyet tertibatı testi',
  'Kabin seviyeleme hassasiyeti',
  'Acil durum aydınlatma ve alarm butonu',
  'Kurtarma modülü (UPS) testi',
  'Kuyu dibi temizlik ve tampon kontrolü',
  'Topraklama ve elektrik panosu kontrolü',
  'Yağlama noktaları',
];
