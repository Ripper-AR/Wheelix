-- Wheelix Row-Level Security and client grants. Apply after schema.sql.

begin;

grant usage on schema private to anon, authenticated;
grant execute on function private.current_role() to anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;
grant execute on function private.owns_shop(uuid) to anon, authenticated;
grant execute on function private.is_shop_staff(uuid, uuid) to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.shops enable row level security;
alter table public.shop_branches enable row level security;
alter table public.shop_employees enable row level security;
alter table public.service_categories enable row level security;
alter table public.services enable row level security;
alter table public.bookings enable row level security;
alter table public.favorites enable row level security;
alter table public.reviews enable row level security;
alter table public.admin_audit_logs enable row level security;

revoke all on table
  public.profiles,
  public.shops,
  public.shop_branches,
  public.shop_employees,
  public.service_categories,
  public.services,
  public.bookings,
  public.favorites,
  public.reviews,
  public.admin_audit_logs
from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (display_name, phone, avatar_url) on public.profiles to authenticated;

grant select on public.shops to anon, authenticated;
grant insert (owner_id, business_name, legal_name, description, email, phone, website, logo_url)
  on public.shops to authenticated;
grant update (status, business_name, legal_name, description, email, phone, website, logo_url)
  on public.shops to authenticated;

grant select on public.shop_branches to anon, authenticated;
grant insert (shop_id, name, address, latitude, longitude, timezone, operating_hours, is_active)
  on public.shop_branches to authenticated;
grant update (name, address, latitude, longitude, timezone, operating_hours, is_active)
  on public.shop_branches to authenticated;
grant delete on public.shop_branches to authenticated;

grant select on public.shop_employees to authenticated;
grant insert (shop_id, branch_id, user_id, position, is_active)
  on public.shop_employees to authenticated;
grant update (position, is_active) on public.shop_employees to authenticated;
grant delete on public.shop_employees to authenticated;

grant select on public.service_categories to anon, authenticated;
grant insert (name, slug, icon, description, sort_order, is_visible)
  on public.service_categories to authenticated;
grant update (name, slug, icon, description, sort_order, is_visible)
  on public.service_categories to authenticated;
grant delete on public.service_categories to authenticated;

grant select on public.services to anon, authenticated;
grant insert (
  shop_id, branch_id, category_id, name, description, price,
  currency, duration_minutes, capacity_per_slot, is_active, image_url
) on public.services to authenticated;
grant update (
  category_id, name, description, price, currency,
  duration_minutes, capacity_per_slot, is_active, image_url
) on public.services to authenticated;
grant delete on public.services to authenticated;

grant select on public.bookings to authenticated;
grant update (status) on public.bookings to authenticated;

grant select, insert, delete on public.favorites to authenticated;
grant select, insert on public.reviews to authenticated;
grant select on public.admin_audit_logs to authenticated;

create policy profiles_read_self_or_admin
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

create policy profiles_read_customer_to_shop_staff
  on public.profiles for select to authenticated
  using (
    exists (
      select 1
      from public.bookings as b
      where b.customer_id = profiles.id
        and private.is_shop_staff(b.shop_id, b.branch_id)
    )
  );

create policy profiles_update_self
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (
    id = (select auth.uid())
    and role = (select private.current_role())
  );

create policy shops_read_approved_or_related
  on public.shops for select to anon, authenticated
  using (
    status = 'approved'::public.shop_status
    or owner_id = (select auth.uid())
    or private.is_shop_staff(id)
    or (select private.is_admin())
  );

create policy shops_create_for_owner
  on public.shops for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and status = 'pending'::public.shop_status
  );

create policy shops_update_owner_or_admin
  on public.shops for update to authenticated
  using (private.owns_shop(id) or (select private.is_admin()))
  with check (private.owns_shop(id) or (select private.is_admin()));

create policy shop_branches_read_public_or_staff
  on public.shop_branches for select to anon, authenticated
  using (
    (
      is_active
      and exists (
        select 1
        from public.shops as s
        where s.id = shop_branches.shop_id
          and s.status = 'approved'::public.shop_status
      )
    )
    or private.is_shop_staff(shop_id, id)
    or (select private.is_admin())
  );

create policy shop_branches_create_by_staff
  on public.shop_branches for insert to authenticated
  with check (
    private.owns_shop(shop_id)
    or (select private.is_admin())
  );

create policy shop_branches_update_by_staff
  on public.shop_branches for update to authenticated
  using (private.is_shop_staff(shop_id, id) or (select private.is_admin()))
  with check (private.is_shop_staff(shop_id, id) or (select private.is_admin()));

create policy shop_branches_delete_by_owner_or_admin
  on public.shop_branches for delete to authenticated
  using (private.owns_shop(shop_id) or (select private.is_admin()));

create policy shop_employees_read_related
  on public.shop_employees for select to authenticated
  using (
    user_id = (select auth.uid())
    or private.is_shop_staff(shop_id, branch_id)
    or (select private.is_admin())
  );

create policy shop_employees_add_by_owner_or_admin
  on public.shop_employees for insert to authenticated
  with check (
    private.owns_shop(shop_id)
    or (select private.is_admin())
  );

create policy shop_employees_remove_by_owner_or_admin
  on public.shop_employees for delete to authenticated
  using (
    private.owns_shop(shop_id)
    or (select private.is_admin())
  );

create policy shop_employees_update_by_owner_or_admin
  on public.shop_employees for update to authenticated
  using (
    private.owns_shop(shop_id)
    or (select private.is_admin())
  )
  with check (
    private.owns_shop(shop_id)
    or (select private.is_admin())
  );

create policy categories_read_visible_or_admin
  on public.service_categories for select to anon, authenticated
  using (is_visible or (select private.is_admin()));

create policy categories_manage_admin
  on public.service_categories for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy services_read_public_or_staff
  on public.services for select to anon, authenticated
  using (
    (
      is_active
      and exists (
        select 1
        from public.shops as s
        where s.id = services.shop_id
          and s.status = 'approved'::public.shop_status
      )
      and exists (
        select 1
        from public.service_categories as c
        where c.id = services.category_id
          and c.is_visible
      )
      and (
        (
          branch_id is not null
          and exists (
            select 1
            from public.shop_branches as b
            where b.id = services.branch_id
              and b.shop_id = services.shop_id
              and b.is_active
          )
        )
        or (
          branch_id is null
          and exists (
            select 1
            from public.shop_branches as b
            where b.shop_id = services.shop_id
              and b.is_active
          )
        )
      )
    )
    or private.is_shop_staff(shop_id, branch_id)
    or (select private.is_admin())
  );

create policy services_create_by_staff
  on public.services for insert to authenticated
  with check (
    private.is_shop_staff(shop_id, branch_id)
    or (select private.is_admin())
  );

create policy services_update_by_staff
  on public.services for update to authenticated
  using (
    private.is_shop_staff(shop_id, branch_id)
    or (select private.is_admin())
  )
  with check (
    private.is_shop_staff(shop_id, branch_id)
    or (select private.is_admin())
  );

create policy services_delete_by_staff
  on public.services for delete to authenticated
  using (
    private.is_shop_staff(shop_id, branch_id)
    or (select private.is_admin())
  );

create policy bookings_read_customer_or_shop_staff
  on public.bookings for select to authenticated
  using (
    customer_id = (select auth.uid())
    or private.is_shop_staff(shop_id, branch_id)
    or (select private.is_admin())
  );

create policy bookings_status_update_shop_staff
  on public.bookings for update to authenticated
  using (
    private.is_shop_staff(shop_id, branch_id)
    or (select private.is_admin())
  )
  with check (
    private.is_shop_staff(shop_id, branch_id)
    or (select private.is_admin())
  );

create policy bookings_cancel_by_customer
  on public.bookings for update to authenticated
  using (
    customer_id = (select auth.uid())
    and status in (
      'pending'::public.booking_status,
      'confirmed'::public.booking_status
    )
    and start_time > now()
  )
  with check (
    customer_id = (select auth.uid())
    and status = 'cancelled'::public.booking_status
  );

create policy favorites_read_self
  on public.favorites for select to authenticated
  using (user_id = (select auth.uid()));

create policy favorites_add_self
  on public.favorites for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy favorites_remove_self
  on public.favorites for delete to authenticated
  using (user_id = (select auth.uid()));

create policy reviews_read_author_admin_or_shop
  on public.reviews for select to authenticated
  using (
    customer_id = (select auth.uid())
    or (select private.is_admin())
    or exists (
      select 1
      from public.bookings as b
      where b.id = reviews.booking_id
        and private.is_shop_staff(b.shop_id, b.branch_id)
    )
  );

create policy reviews_add_for_completed_booking
  on public.reviews for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and exists (
      select 1
      from public.bookings as b
      where b.id = booking_id
        and b.customer_id = (select auth.uid())
        and b.status = 'completed'::public.booking_status
    )
  );

create policy audit_read_admin
  on public.admin_audit_logs for select to authenticated
  using ((select private.is_admin()));

insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('shop-assets', 'shop-assets', true),
  ('service-images', 'service-images', true)
on conflict (id) do update set public = excluded.public;

create policy wheelix_public_assets_read
  on storage.objects for select to anon, authenticated
  using (bucket_id in ('avatars', 'shop-assets', 'service-images'));

create policy wheelix_avatar_upload_self
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy wheelix_avatar_update_self
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy wheelix_avatar_delete_self
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy wheelix_shop_assets_upload_staff
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('shop-assets', 'service-images')
    and private.is_shop_staff(
      ((storage.foldername(name))[1])::uuid
    )
  );

create policy wheelix_shop_assets_update_staff
  on storage.objects for update to authenticated
  using (
    bucket_id in ('shop-assets', 'service-images')
    and private.is_shop_staff(
      ((storage.foldername(name))[1])::uuid
    )
  )
  with check (
    bucket_id in ('shop-assets', 'service-images')
    and private.is_shop_staff(
      ((storage.foldername(name))[1])::uuid
    )
  );

create policy wheelix_shop_assets_delete_staff
  on storage.objects for delete to authenticated
  using (
    bucket_id in ('shop-assets', 'service-images')
    and private.is_shop_staff(
      ((storage.foldername(name))[1])::uuid
    )
  );

commit;
