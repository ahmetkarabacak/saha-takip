-- GUVENLIK: Kayit sirasinda kullanicinin kendi metadata'sina yazdigi organization_id ve
-- role dogrudan kabul ediliyordu. Herkese acik anon anahtarla kayit olan biri kendini
-- istedigi firmanin sahibi yapabiliyordu. Artik yalnizca gecerli bir DAVET KODU firma
-- baglantisi kurar.

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  code text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  email text,
  role public.user_role not null default 'technician',
  full_name text not null,
  phone text,
  technician_id uuid references public.technicians(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  expires_at timestamptz not null default (now() + interval '14 days'),
  used_at timestamptz,
  used_by uuid references public.profiles(id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index idx_invitations_org on public.invitations(organization_id);
create index idx_invitations_code on public.invitations(code);

alter table public.invitations enable row level security;

create policy invitations_read on public.invitations for select to authenticated
  using (organization_id = public.current_org_id() and public.is_manager());
create policy invitations_write on public.invitations for all to authenticated
  using (organization_id = public.current_org_id() and public.current_role() in ('owner','admin'))
  with check (organization_id = public.current_org_id() and public.current_role() in ('owner','admin'));

-- Yeni kullanici: firma baglantisi SADECE gecerli davet kodu ile kurulur
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_code text := new.raw_user_meta_data->>'invitation_code';
  v_inv public.invitations;
begin
  if v_code is not null then
    select * into v_inv from public.invitations
    where code = v_code
      and used_at is null
      and revoked_at is null
      and expires_at > now();
  end if;

  insert into public.profiles (id, email, full_name, phone, organization_id, role, is_active)
  values (
    new.id,
    new.email,
    coalesce(v_inv.full_name, new.raw_user_meta_data->>'full_name', ''),
    coalesce(v_inv.phone, new.raw_user_meta_data->>'phone'),
    v_inv.organization_id,               -- davet yoksa NULL: hicbir veri gorunmez
    coalesce(v_inv.role, 'technician'),
    true
  )
  on conflict (id) do nothing;

  if v_inv.id is not null then
    update public.invitations
    set used_at = now(), used_by = new.id
    where id = v_inv.id;

    if v_inv.technician_id is not null then
      update public.technicians
      set profile_id = new.id, is_active = true
      where id = v_inv.technician_id;
    end if;
  end if;

  return new;
end $$;

-- Davet ekraninin kodu dogrulamasi icin (giris yapmadan cagrilabilir, sadece ad/firma doner)
create or replace function public.invitation_info(p_code text)
returns table (full_name text, organization_name text, role public.user_role, valid boolean, reason text)
language plpgsql stable security definer set search_path = public as $$
declare v_inv public.invitations; v_org text;
begin
  select * into v_inv from public.invitations where code = p_code;
  if v_inv.id is null then
    return query select null::text, null::text, null::public.user_role, false, 'Davet bulunamadi';
    return;
  end if;
  select name into v_org from public.organizations where id = v_inv.organization_id;
  if v_inv.used_at is not null then
    return query select v_inv.full_name, v_org, v_inv.role, false, 'Bu davet daha once kullanilmis';
  elsif v_inv.revoked_at is not null then
    return query select v_inv.full_name, v_org, v_inv.role, false, 'Davet iptal edilmis';
  elsif v_inv.expires_at <= now() then
    return query select v_inv.full_name, v_org, v_inv.role, false, 'Davetin suresi dolmus';
  else
    return query select v_inv.full_name, v_org, v_inv.role, true, null::text;
  end if;
end $$;

grant execute on function public.invitation_info(text) to anon, authenticated;
