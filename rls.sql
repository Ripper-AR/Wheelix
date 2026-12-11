-- Wheelix Row-Level Security & Table Grants (aligned with Project Documentation)
-- Apply after schema.sql.

begin;

-- Helper: check if caller is an admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'::public.user_role
  );
$$;

grant execute on function public.is_admin() to authenticated;

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.shops enable row level security;
alter table public.branches enable row level security;
alter table public.services enable row level security;
alter table public.shop_hours enable row level security;
alter table public.shop_breaks enable row level security;
alter table public.shop_photos enable row level security;
alter table public.shop_employees enable row level security;
alter table public.favorites enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_items enable row level security;
alter table public.admin_audit_log enable row level security;

-- Explicit table grants (PostgreSQL requires grants alongside RLS)
grant select, update (first_name, last_name, phone, avatar_url, onboarding_completed) on public.profiles to authenticated;
grant select on public.categories to anon, authenticated;
grant select on public.shops to anon, authenticated;
grant select on public.branches to anon, authenticated;
grant select on public.services to anon, authenticated;
grant select on public.shop_hours to anon, authenticated;
grant select on public.shop_breaks to anon, authenticated;
grant select on public.shop_photos to anon, authenticated;

grant insert, update, delete on public.shops to authenticated;
grant insert, update, delete on public.branches to authenticated;
grant insert, update, delete on public.services to authenticated;
grant insert, update, delete on public.shop_hours to authenticated;
grant insert, update, delete on public.shop_breaks to authenticated;
grant insert, update, delete on public.shop_photos to authenticated;
grant select, insert, update, delete on public.shop_employees to authenticated;

grant select, insert, delete on public.favorites to authenticated;
grant select, insert, update on public.bookings to authenticated;
grant select, insert on public.booking_items to authenticated;
grant select on public.admin_audit_log to authenticated;

-- Profiles policies
drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Categories policies
drop policy if exists categories_read_active_or_admin on public.categories;
create policy categories_read_active_or_admin on public.categories
  for select to anon, authenticated
  using (is_active or public.is_admin());

-- Shops policies
drop policy if exists shops_read_approved_or_owner_or_admin on public.shops;
create policy shops_read_approved_or_owner_or_admin on public.shops
  for select to anon, authenticated
  using (
    status = 'approved'::public.shop_status
    or owner_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists shops_owner_update on public.shops;
create policy shops_owner_update on public.shops
  for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- Branches policies
drop policy if exists branches_read_public_or_owner on public.branches;
create policy branches_read_public_or_owner on public.branches
  for select to anon, authenticated
  using (
    (
      is_active
      and exists (
        select 1 from public.shops s
        where s.id = branches.shop_id
          and s.status = 'approved'::public.shop_status
      )
    )
    or exists (
      select 1 from public.shops s
      where s.id = branches.shop_id
        and (s.owner_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists branches_owner_manage on public.branches;
create policy branches_owner_manage on public.branches
  for all to authenticated
  using (
    exists (select 1 from public.shops s where s.id = branches.shop_id and s.owner_id = auth.uid())
  )
  with check (
    exists (select 1 from public.shops s where s.id = branches.shop_id and s.owner_id = auth.uid())
  );

-- Services policies
drop policy if exists services_read_public_or_owner on public.services;
create policy services_read_public_or_owner on public.services
  for select to anon, authenticated
  using (
    (
      is_active
      and exists (
        select 1 from public.shops s
        where s.id = services.shop_id
          and s.status = 'approved'::public.shop_status
      )
      and exists (
        select 1 from public.categories c
        where c.id = services.category_id
          and c.is_active
      )
    )
    or exists (
      select 1 from public.shops s
      where s.id = services.shop_id
        and (s.owner_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists services_owner_manage on public.services;
create policy services_owner_manage on public.services
  for all to authenticated
  using (
    exists (select 1 from public.shops s where s.id = services.shop_id and s.owner_id = auth.uid())
  )
  with check (
    exists (select 1 from public.shops s where s.id = services.shop_id and s.owner_id = auth.uid())
  );

-- Shop hours, breaks, photos, employees
drop policy if exists shop_hours_read on public.shop_hours;
create policy shop_hours_read on public.shop_hours
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.shops s
      where s.id = shop_hours.shop_id
        and (s.status = 'approved'::public.shop_status or s.owner_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists shop_hours_owner_manage on public.shop_hours;
create policy shop_hours_owner_manage on public.shop_hours
  for all to authenticated
  using (exists (select 1 from public.shops s where s.id = shop_hours.shop_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.shops s where s.id = shop_hours.shop_id and s.owner_id = auth.uid()));

drop policy if exists shop_breaks_read on public.shop_breaks;
create policy shop_breaks_read on public.shop_breaks
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.shops s
      where s.id = shop_breaks.shop_id
        and (s.status = 'approved'::public.shop_status or s.owner_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists shop_breaks_owner_manage on public.shop_breaks;
create policy shop_breaks_owner_manage on public.shop_breaks
  for all to authenticated
  using (exists (select 1 from public.shops s where s.id = shop_breaks.shop_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.shops s where s.id = shop_breaks.shop_id and s.owner_id = auth.uid()));

drop policy if exists shop_photos_read on public.shop_photos;
create policy shop_photos_read on public.shop_photos
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.shops s
      where s.id = shop_photos.shop_id
        and (s.status = 'approved'::public.shop_status or s.owner_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists shop_photos_owner_manage on public.shop_photos;
create policy shop_photos_owner_manage on public.shop_photos
  for all to authenticated
  using (exists (select 1 from public.shops s where s.id = shop_photos.shop_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.shops s where s.id = shop_photos.shop_id and s.owner_id = auth.uid()));

drop policy if exists shop_employees_owner_manage on public.shop_employees;
create policy shop_employees_owner_manage on public.shop_employees
  for all to authenticated
  using (
    exists (select 1 from public.shops s where s.id = shop_employees.shop_id and (s.owner_id = auth.uid() or public.is_admin()))
  )
  with check (
    exists (select 1 from public.shops s where s.id = shop_employees.shop_id and (s.owner_id = auth.uid() or public.is_admin()))
  );

-- Favorites policies
drop policy if exists favorites_read_own on public.favorites;
create policy favorites_read_own on public.favorites
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists favorites_insert_own on public.favorites;
create policy favorites_insert_own on public.favorites
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists favorites_delete_own on public.favorites;
create policy favorites_delete_own on public.favorites
  for delete to authenticated
  using (user_id = auth.uid());

-- Bookings policies
drop policy if exists bookings_read_customer_or_owner on public.bookings;
create policy bookings_read_customer_or_owner on public.bookings
  for select to authenticated
  using (
    customer_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.shops s where s.id = bookings.shop_id and s.owner_id = auth.uid())
  );

drop policy if exists bookings_insert_customer on public.bookings;
create policy bookings_insert_customer on public.bookings
  for insert to authenticated
  with check (customer_id = auth.uid());

drop policy if exists bookings_update_owner_or_customer on public.bookings;
create policy bookings_update_owner_or_customer on public.bookings
  for update to authenticated
  using (
    customer_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.shops s where s.id = bookings.shop_id and s.owner_id = auth.uid())
  )
  with check (
    customer_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.shops s where s.id = bookings.shop_id and s.owner_id = auth.uid())
  );

drop policy if exists booking_items_read on public.booking_items;
create policy booking_items_read on public.booking_items
  for select to authenticated
  using (
    exists (
      select 1 from public.bookings b
      where b.id = booking_items.booking_id
        and (
          b.customer_id = auth.uid()
          or public.is_admin()
          or exists (select 1 from public.shops s where s.id = b.shop_id and s.owner_id = auth.uid())
        )
    )
  );

drop policy if exists booking_items_insert on public.booking_items;
create policy booking_items_insert on public.booking_items
  for insert to authenticated
  with check (
    exists (
      select 1 from public.bookings b
      where b.id = booking_items.booking_id
        and b.customer_id = auth.uid()
    )
  );

-- Audit log read policy (admins only; writes happen through SECURITY DEFINER admin functions)
drop policy if exists admin_audit_log_read on public.admin_audit_log;
create policy admin_audit_log_read on public.admin_audit_log
  for select to authenticated
  using (public.is_admin());

-- Storage policies for avatars & shop_photos
drop policy if exists avatars_public_read on storage.objects;
create policy avatars_public_read on storage.objects
  for select to public
  using (bucket_id = 'avatars');

drop policy if exists avatars_owner_write on storage.objects;
create policy avatars_owner_write on storage.objects
  for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists shop_photos_public_read on storage.objects;
create policy shop_photos_public_read on storage.objects
  for select to public
  using (bucket_id = 'shop_photos');

drop policy if exists shop_photos_owner_write on storage.objects;
create policy shop_photos_owner_write on storage.objects
  for all to authenticated
  using (bucket_id = 'shop_photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'shop_photos' and (storage.foldername(name))[1] = auth.uid()::text);

commit;
