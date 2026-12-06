-- Uzantilar
create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;

-- ENUM tipleri
create type public.user_role as enum ('owner','admin','dispatcher','technician','accountant');

create type public.work_order_status as enum (
  'draft',        -- taslak
  'pending',      -- atama bekliyor
  'assigned',     -- atandi
  'accepted',     -- teknisyen kabul etti
  'en_route',     -- yolda
  'on_site',      -- yerinde
  'in_progress',  -- islemde
  'awaiting_parts',-- parca bekliyor
  'awaiting_photo',-- fotograf/imza bekliyor
  'completed',    -- tamamlandi
  'invoiced',     -- faturalandi
  'cancelled'     -- iptal
);

create type public.work_order_type as enum (
  'breakdown',    -- ariza
  'entrapment',   -- mahsur kalma (kritik)
  'maintenance',  -- periyodik bakim
  'inspection',   -- muayene / kontrol
  'installation', -- montaj
  'modernization',-- modernizasyon
  'revision'      -- revizyon
);

create type public.work_order_priority as enum ('low','normal','high','critical');

create type public.technician_status as enum ('offline','available','en_route','on_site','busy','break');

-- Asansor mevzuati: A tipi muayene etiket renkleri
create type public.inspection_label as enum ('green','blue','yellow','red','none');

create type public.elevator_type as enum ('passenger','freight','service','escalator','moving_walk','home_lift','disabled_lift');

create type public.drive_type as enum ('traction_geared','traction_gearless','hydraulic','mrl','other');

create type public.stock_location_type as enum ('warehouse','vehicle');

create type public.stock_movement_type as enum ('purchase','issue','consume','return','transfer','adjustment');

create type public.invoice_status as enum ('draft','sent','paid','cancelled');

create type public.notification_channel as enum ('sms','whatsapp','email','push');

create type public.notification_status as enum ('queued','sent','failed','delivered');

create type public.contract_type as enum ('full_service','basic_maintenance','on_call','warranty');
