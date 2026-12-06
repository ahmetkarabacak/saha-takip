-- GUVENLIK: Pasife alinan kullanici (isten cikan teknisyen) sisteme erisememeli.
-- RLS'in tamami bu yardimci fonksiyonlara dayandigi icin kontrolu buraya koyuyoruz:
-- profil pasifse current_org_id() null doner ve hicbir satir gorunmez.

create or replace function public.current_org_id()
returns uuid language sql stable security definer set search_path = public as $$
  select organization_id from public.profiles
  where id = auth.uid() and is_active;
$$;

create or replace function public.current_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles
  where id = auth.uid() and is_active;
$$;

create or replace function public.is_manager()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles
                   where id = auth.uid() and is_active)
    in ('owner','admin','dispatcher','accountant'), false);
$$;

create or replace function public.current_technician_id()
returns uuid language sql stable security definer set search_path = public as $$
  select t.id from public.technicians t
  join public.profiles p on p.id = t.profile_id
  where t.profile_id = auth.uid() and t.is_active and p.is_active;
$$;

-- Kullanici pasife alindiginda teknisyen kaydi da pasife dussun ve sahadan cikarilsin
create or replace function public.profile_deactivated()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.is_active and not new.is_active then
    update public.technicians
    set is_active = false, status = 'offline'
    where profile_id = new.id;
  end if;
  return new;
end $$;

create trigger trg_profile_deactivated
  after update of is_active on public.profiles
  for each row execute function public.profile_deactivated();
