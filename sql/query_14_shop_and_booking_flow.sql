-- Query 14: Shop Registration Flow, Shop Operations & Driver Bookings
-- Run after Queries 01-12 in Supabase SQL Editor.

begin;

-- 1. Storage bucket for shop photos
insert into storage.buckets (id, name, public)
values ('shop_photos', 'shop_photos', true)
on conflict (id) do nothing;

drop policy if exists shop_photos_public_read on storage.objects;
create policy shop_photos_public_read on storage.objects
  for select to public
  using (bucket_id = 'shop_photos');

drop policy if exists shop_photos_owner_write on storage.objects;
create policy shop_photos_owner_write on storage.objects
  for all to authenticated
  using (bucket_id = 'shop_photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'shop_photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- 2. Shop employees & bookings tables (if not already created)
create table if not exists public.shop_employees (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  branch_id uuid references public.branches (id) on delete set null,
  name text not null,
  phone text,
  role_title text not null default 'Technician',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

do $$
begin
  if not exists (select 1 from pg_type where typname = 'booking_status') then
    create type public.booking_status as enum (
      'pending', 'confirmed', 'in_progress', 'completed', 'cancelled'
    );
  end if;
end $$;

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  customer_id uuid not null references public.profiles (id) on delete restrict,
  shop_id uuid not null references public.shops (id) on delete restrict,
  branch_id uuid not null references public.branches (id) on delete restrict,
  scheduled_date date not null,
  scheduled_time text not null,
  status public.booking_status not null default 'pending',
  payment_method text not null default 'cash' check (payment_method = 'cash'),
  total_price numeric(12, 2) not null default 0 check (total_price >= 0),
  vehicle_model text,
  vehicle_color text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  service_id uuid references public.services (id) on delete set null,
  service_title text not null,
  duration_minutes integer not null default 30,
  price numeric(12, 2) not null default 0
);

alter table public.shop_employees enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_items enable row level security;

grant select, insert, update, delete on public.shop_employees to authenticated;
grant select, insert, update on public.bookings to authenticated;
grant select, insert on public.booking_items to authenticated;

drop policy if exists shop_employees_owner_manage on public.shop_employees;
create policy shop_employees_owner_manage on public.shop_employees
  for all to authenticated
  using (
    exists (select 1 from public.shops s where s.id = shop_employees.shop_id and (s.owner_id = auth.uid() or public.is_admin()))
  )
  with check (
    exists (select 1 from public.shops s where s.id = shop_employees.shop_id and (s.owner_id = auth.uid() or public.is_admin()))
  );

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

-- 3. Shop application RPC: creates a pending shop + branches + services + hours + breaks + photos
-- and sets the caller's role to shop_owner without allowing arbitrary self-promotion to admin.
create or replace function public.register_shop_application(
  p_shop_name text,
  p_description text,
  p_phone text,
  p_branches jsonb,
  p_services jsonb,
  p_hours jsonb,
  p_breaks jsonb,
  p_photo_urls text[] default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_current_role public.user_role;
  v_shop_id uuid;
  v_branch jsonb;
  v_svc jsonb;
  v_hr jsonb;
  v_brk jsonb;
  v_url text;
  v_idx integer := 0;
begin
  if v_user_id is null then
    raise exception 'AUTHENTICATION_REQUIRED';
  end if;

  if trim(coalesce(p_shop_name, '')) = '' then
    raise exception 'SHOP_NAME_REQUIRED';
  end if;

  select role into v_current_role from public.profiles where id = v_user_id;
  if v_current_role = 'admin'::public.user_role then
    raise exception 'ADMIN_CANNOT_REGISTER_SHOP_HERE';
  end if;

  if v_current_role = 'customer'::public.user_role then
    perform set_config('wheelix.allow_role_change', 'on', true);
    update public.profiles
    set role = 'shop_owner'::public.user_role,
        phone = coalesce(nullif(trim(p_phone), ''), phone),
        updated_at = now()
    where id = v_user_id;
  end if;

  insert into public.shops (owner_id, name, description, phone, status)
  values (
    v_user_id,
    trim(p_shop_name),
    nullif(trim(coalesce(p_description, '')), ''),
    nullif(trim(coalesce(p_phone, '')), ''),
    'pending'::public.shop_status
  )
  returning id into v_shop_id;

  -- Branches
  if p_branches is not null and jsonb_typeof(p_branches) = 'array' then
    for v_branch in select * from jsonb_array_elements(p_branches) loop
      insert into public.branches (shop_id, name, address, latitude, longitude, capacity, is_active)
      values (
        v_shop_id,
        coalesce(nullif(trim(v_branch ->> 'name'), ''), 'Main Branch'),
        coalesce(nullif(trim(v_branch ->> 'address'), ''), 'Cairo, Egypt'),
        nullif(v_branch ->> 'latitude', '')::numeric,
        nullif(v_branch ->> 'longitude', '')::numeric,
        greatest(1, coalesce((v_branch ->> 'capacity')::integer, 2)),
        true
      );
    end loop;
  end if;

  -- Services (items inside admin categories)
  if p_services is not null and jsonb_typeof(p_services) = 'array' then
    for v_svc in select * from jsonb_array_elements(p_services) loop
      insert into public.services (
        shop_id, category_id, group_name, title, description, photo_url, duration_minutes, price, is_active
      )
      values (
        v_shop_id,
        (v_svc ->> 'category_id')::uuid,
        nullif(trim(coalesce(v_svc ->> 'group_name', '')), ''),
        trim(v_svc ->> 'title'),
        nullif(trim(coalesce(v_svc ->> 'description', '')), ''),
        nullif(trim(coalesce(v_svc ->> 'photo_url', '')), ''),
        greatest(5, coalesce((v_svc ->> 'duration_minutes')::integer, 30)),
        greatest(0, coalesce((v_svc ->> 'price')::numeric, 0)),
        true
      );
    end loop;
  end if;

  -- Weekday hours
  if p_hours is not null and jsonb_typeof(p_hours) = 'array' then
    for v_hr in select * from jsonb_array_elements(p_hours) loop
      insert into public.shop_hours (shop_id, day_of_week, open_time, close_time, is_closed)
      values (
        v_shop_id,
        (v_hr ->> 'day_of_week')::integer,
        case when coalesce((v_hr ->> 'is_closed')::boolean, false) then null else (v_hr ->> 'open_time')::time end,
        case when coalesce((v_hr ->> 'is_closed')::boolean, false) then null else (v_hr ->> 'close_time')::time end,
        coalesce((v_hr ->> 'is_closed')::boolean, false)
      )
      on conflict (shop_id, day_of_week) do update
      set open_time = excluded.open_time,
          close_time = excluded.close_time,
          is_closed = excluded.is_closed;
    end loop;
  end if;

  -- Breaks
  if p_breaks is not null and jsonb_typeof(p_breaks) = 'array' then
    for v_brk in select * from jsonb_array_elements(p_breaks) loop
      insert into public.shop_breaks (shop_id, title, description, start_time, end_time)
      values (
        v_shop_id,
        coalesce(nullif(trim(v_brk ->> 'title'), ''), 'Break'),
        nullif(trim(coalesce(v_brk ->> 'description', '')), ''),
        (v_brk ->> 'start_time')::time,
        (v_brk ->> 'end_time')::time
      );
    end loop;
  end if;

  -- Photos
  if p_photo_urls is not null then
    foreach v_url in array p_photo_urls loop
      if trim(coalesce(v_url, '')) <> '' then
        insert into public.shop_photos (shop_id, url, sort_order)
        values (v_shop_id, v_url, v_idx);
        v_idx := v_idx + 1;
      end if;
    end loop;
  end if;

  return v_shop_id;
end;
$$;

-- 4. Driver booking RPC (cash at launch, multiple items allowed, derives prices from DB)
create or replace function public.create_driver_booking(
  p_branch_id uuid,
  p_scheduled_date date,
  p_scheduled_time text,
  p_service_ids uuid[],
  p_vehicle_model text default null,
  p_vehicle_color text default null,
  p_notes text default null
)
returns table (
  booking_id uuid,
  reference_code text,
  total_price numeric
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid := auth.uid();
  v_shop_id uuid;
  v_total numeric(12, 2);
  v_booking_id uuid;
  v_ref text;
begin
  if v_customer_id is null then
    raise exception 'AUTHENTICATION_REQUIRED';
  end if;

  if p_service_ids is null or array_length(p_service_ids, 1) is null then
    raise exception 'SERVICES_REQUIRED';
  end if;

  select b.shop_id into v_shop_id
  from public.branches b
  join public.shops s on s.id = b.shop_id
  where b.id = p_branch_id
    and b.is_active
    and s.status = 'approved'::public.shop_status;

  if not found then
    raise exception 'BRANCH_UNAVAILABLE';
  end if;

  select coalesce(sum(sv.price), 0) into v_total
  from public.services sv
  join public.categories c on c.id = sv.category_id and c.is_active
  where sv.id = any(p_service_ids)
    and sv.shop_id = v_shop_id
    and sv.is_active;

  if not found or v_total <= 0 then
    raise exception 'SERVICES_UNAVAILABLE';
  end if;

  v_ref := 'WLX-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  insert into public.bookings (
    reference_code, customer_id, shop_id, branch_id,
    scheduled_date, scheduled_time, status, payment_method,
    total_price, vehicle_model, vehicle_color, notes
  )
  values (
    v_ref, v_customer_id, v_shop_id, p_branch_id,
    p_scheduled_date, p_scheduled_time, 'pending'::public.booking_status, 'cash',
    v_total, nullif(trim(coalesce(p_vehicle_model, '')), ''),
    nullif(trim(coalesce(p_vehicle_color, '')), ''),
    nullif(trim(coalesce(p_notes, '')), '')
  )
  returning id into v_booking_id;

  insert into public.booking_items (booking_id, service_id, service_title, duration_minutes, price)
  select v_booking_id, sv.id, sv.title, sv.duration_minutes, sv.price
  from public.services sv
  where sv.id = any(p_service_ids)
    and sv.shop_id = v_shop_id
    and sv.is_active;

  return query select v_booking_id, v_ref, v_total;
end;
$$;

grant execute on function public.register_shop_application(text, text, text, jsonb, jsonb, jsonb, jsonb, text[]) to authenticated;
grant execute on function public.create_driver_booking(uuid, date, text, uuid[], text, text, text) to authenticated;

commit;
