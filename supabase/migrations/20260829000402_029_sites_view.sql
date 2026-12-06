create or replace view public.v_sites with (security_invoker = on) as
select
  s.*,
  extensions.st_y(s.location::extensions.geometry) as lat,
  extensions.st_x(s.location::extensions.geometry) as lng
from public.sites s;
