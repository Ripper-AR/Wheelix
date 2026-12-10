-- Wheelix production schema, application and booking RPCs, RLS, and Storage policies.
begin;
-- Wheelix Supabase schema. Apply before rls.sql.
-- Assumes the Supabase auth schema and authenticated/anon roles exist.


create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create type public.profile_role as enum (
  'customer',
  'shop_owner',
  'shop_employee',
  'admin'
);

create type public.shop_status as enum (
  'pending',
  'approved',
  'rejected',
  'suspended'
);

create type public.booking_status as enum (
  'pending',
  'confirmed',
  'in_progress',
  'completed',
  'cancelled'
);

create type public.payment_method as enum ('cash', 'card');
create type public.payment_status as enum ('unpaid', 'authorized', 'paid', 'refunded');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.profile_role not null default 'customer',
  display_name text,
  full_name text generated always as (display_name) stored,
  phone text,
  avatar_url text,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length check (
    display_name is null or char_length(display_name) between 1 and 120
  ),
  constraint profiles_phone_length check (phone is null or char_length(phone) <= 32)
);

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete restrict,
  status public.shop_status not null default 'pending',
  business_name text not null,
  name text generated always as (business_name) stored,
  logo_url text,
  legal_name text,
  description text,
  email text,
  phone text,
  website text,
  application_key uuid unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shops_business_name_length check (char_length(business_name) between 1 and 160),
  constraint shops_email_length check (email is null or char_length(email) <= 320)
);

create index shops_owner_id_idx on public.shops (owner_id);
create index shops_status_idx on public.shops (status);

create table public.shop_branches (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  address text not null,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  timezone text not null default 'Africa/Cairo',
  operating_hours jsonb not null default '{}'::jsonb,
  opening_hours jsonb generated always as (operating_hours) stored,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shop_branches_id_shop_id_key unique (id, shop_id),
  constraint shop_branches_coordinates_pair check (
    (latitude is null and longitude is null)
    or (
      latitude is not null
      and longitude is not null
      and latitude between -90 and 90
      and longitude between -180 and 180
    )
  ),
  constraint shop_branches_hours_object check (jsonb_typeof(operating_hours) = 'object')
);

create index shop_branches_shop_active_idx
  on public.shop_branches (shop_id, is_active);

create table public.shop_employees (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  branch_id uuid,
  user_id uuid not null references public.profiles (id) on delete cascade,
  position text not null default 'staff',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint shop_employees_branch_shop_fk
    foreign key (branch_id, shop_id)
    references public.shop_branches (id, shop_id)
    on delete cascade,
  constraint shop_employees_position_length check (
    char_length(position) between 1 and 80
  )
);

create index shop_employees_user_shop_idx
  on public.shop_employees (user_id, shop_id);
create index shop_employees_shop_branch_idx
  on public.shop_employees (shop_id, branch_id);
create unique index shop_employees_shop_user_all_branches_key
  on public.shop_employees (shop_id, user_id)
  where branch_id is null;
create unique index shop_employees_shop_user_branch_key
  on public.shop_employees (shop_id, user_id, branch_id)
  where branch_id is not null;

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null default '',
  icon text,
  description text,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint service_categories_name_length check (char_length(name) between 1 and 100),
  constraint service_categories_slug_format check (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  )
);

create unique index service_categories_name_lower_key
  on public.service_categories (lower(name));
create unique index service_categories_slug_key
  on public.service_categories (slug);
create index service_categories_visible_sort_idx
  on public.service_categories (is_visible, sort_order);

create function private.set_category_slug()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.slug is null or new.slug = ''
    or (tg_op = 'UPDATE' and new.name is distinct from old.name)
  then
    new.slug := pg_catalog.btrim(
      pg_catalog.regexp_replace(pg_catalog.lower(new.name), '[^a-z0-9]+', '-', 'g'),
      '-'
    );
  end if;
  if new.slug = '' then
    raise exception using errcode = '22023', message = 'CATEGORY_SLUG_REQUIRED';
  end if;
  return new;
end;
$$;

create trigger service_categories_set_slug
  before insert or update of name, slug on public.service_categories
  for each row execute function private.set_category_slug();

create table public.services (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  branch_id uuid,
  category_id uuid not null references public.service_categories (id) on delete restrict,
  name text not null,
  title text generated always as (name) stored,
  description text,
  price numeric(12, 2) not null,
  image_url text,
  currency char(3) not null default 'EGP',
  duration_minutes integer not null,
  capacity_per_slot integer not null default 1,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint services_id_shop_id_key unique (id, shop_id),
  constraint services_branch_shop_fk
    foreign key (branch_id, shop_id)
    references public.shop_branches (id, shop_id)
    on delete cascade,
  constraint services_price_nonnegative check (price >= 0),
  constraint services_currency_format check (currency ~ '^[A-Z]{3}$'),
  constraint services_duration_positive check (duration_minutes between 1 and 1440),
  constraint services_capacity_positive check (capacity_per_slot between 1 and 1000),
  constraint services_name_length check (char_length(name) between 1 and 160)
);

create index services_shop_active_idx on public.services (shop_id, is_active);
create index services_branch_active_idx on public.services (branch_id, is_active);
create index services_category_active_idx on public.services (category_id, is_active);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete restrict,
  shop_id uuid not null references public.shops (id) on delete restrict,
  branch_id uuid not null,
  service_id uuid not null,
  start_time timestamptz not null,
  scheduled_start timestamptz generated always as (start_time) stored,
  end_time timestamptz not null,
  scheduled_end timestamptz generated always as (end_time) stored,
  status public.booking_status not null default 'pending',
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'unpaid',
  payment_provider_ref text,
  price_at_booking numeric(12, 2) not null,
  total_price numeric(12, 2) generated always as (price_at_booking) stored,
  notes text,
  currency char(3) not null,
  idempotency_key uuid not null,
  reservation_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_branch_shop_fk
    foreign key (branch_id, shop_id)
    references public.shop_branches (id, shop_id)
    on delete restrict,
  constraint bookings_service_shop_fk
    foreign key (service_id, shop_id)
    references public.services (id, shop_id)
    on delete restrict,
  constraint bookings_time_order check (end_time > start_time),
  constraint bookings_price_nonnegative check (price_at_booking >= 0),
  constraint bookings_currency_format check (currency ~ '^[A-Z]{3}$'),
  constraint bookings_provider_ref_length check (
    payment_provider_ref is null or char_length(payment_provider_ref) <= 255
  ),
  constraint bookings_pending_expiry check (
    status <> 'pending' or reservation_expires_at is not null
  ),
  constraint bookings_customer_idempotency_key unique (customer_id, idempotency_key)
);

create index bookings_customer_start_idx
  on public.bookings (customer_id, start_time desc);
create index bookings_shop_branch_start_idx
  on public.bookings (shop_id, branch_id, start_time);
create index bookings_service_slot_idx
  on public.bookings (branch_id, service_id, start_time, end_time)
  where status in ('pending', 'confirmed', 'in_progress');
create index bookings_pending_expiry_idx
  on public.bookings (reservation_expires_at)
  where status = 'pending';

create table public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  shop_id uuid references public.shops (id) on delete cascade,
  service_id uuid references public.services (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint favorites_exactly_one_target check (
    (shop_id is not null and service_id is null)
    or (shop_id is null and service_id is not null)
  )
);

create unique index favorites_user_shop_key
  on public.favorites (user_id, shop_id)
  where shop_id is not null;
create unique index favorites_user_service_key
  on public.favorites (user_id, service_id)
  where service_id is not null;

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete restrict,
  customer_id uuid not null references public.profiles (id) on delete restrict,
  shop_id uuid not null references public.shops (id) on delete restrict,
  rating smallint not null,
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_rating_range check (rating between 1 and 5),
  constraint reviews_comment_length check (comment is null or char_length(comment) <= 4000)
);

create index reviews_customer_created_idx
  on public.reviews (customer_id, created_at desc);

create table public.admin_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  target_type text not null,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  details jsonb generated always as (metadata) stored,
  created_at timestamptz not null default now(),
  constraint admin_audit_action_length check (char_length(action) between 1 and 100),
  constraint admin_audit_target_type_length check (char_length(target_type) between 1 and 100),
  constraint admin_audit_metadata_object check (jsonb_typeof(metadata) = 'object')
);

create index admin_audit_logs_created_idx
  on public.admin_audit_logs (created_at desc);
create index admin_audit_logs_target_idx
  on public.admin_audit_logs (target_type, target_id, created_at desc);

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

create function private.current_role()
returns public.profile_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles as p
  where p.id = (select auth.uid())
$$;

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_role() = 'admin'::public.profile_role, false)
$$;

create function private.owns_shop(p_shop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.shops as s
    where s.id = p_shop_id
      and s.owner_id = (select auth.uid())
  )
$$;

create function private.is_shop_staff(p_shop_id uuid, p_branch_id uuid default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    private.owns_shop(p_shop_id)
    or exists (
      select 1
      from public.shop_employees as e
      where e.shop_id = p_shop_id
        and e.user_id = (select auth.uid())
        and e.is_active
        and private.current_role() = 'shop_employee'::public.profile_role
        and (e.branch_id is null or p_branch_id is null or e.branch_id = p_branch_id)
    )
$$;

create function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, role, display_name, phone)
  values (
    new.id,
    'customer'::public.profile_role,
    nullif(
      pg_catalog.left(
        coalesce(
          new.raw_user_meta_data ->> 'full_name',
          new.raw_user_meta_data ->> 'display_name',
          pg_catalog.concat_ws(
            ' ',
            nullif(new.raw_user_meta_data ->> 'first_name', ''),
            nullif(new.raw_user_meta_data ->> 'last_name', '')
          )
        ),
        120
      ),
      ''
    ),
    nullif(pg_catalog.left(new.raw_user_meta_data ->> 'phone', 32), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

create function private.guard_shop_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_role public.profile_role;
begin
  if tg_op = 'INSERT' then
    if new.owner_id is distinct from (select auth.uid())
      and not private.is_admin()
    then
      raise exception using errcode = '42501', message = 'SHOP_OWNER_MISMATCH';
    end if;
    if new.status <> 'pending'::public.shop_status
      and not private.is_admin()
    then
      raise exception using errcode = '42501', message = 'ADMIN_ONLY_SHOP_STATUS';
    end if;
  end if;

  if tg_op = 'UPDATE' and new.owner_id is distinct from old.owner_id then
    raise exception using errcode = '42501', message = 'SHOP_OWNER_IMMUTABLE';
  end if;

  if tg_op = 'UPDATE'
    and new.status is distinct from old.status
    and not private.is_admin()
  then
    raise exception using errcode = '42501', message = 'ADMIN_ONLY_SHOP_STATUS';
  end if;

  return new;
end;
$$;

create trigger shops_guard_owner_and_status
  before insert or update on public.shops
  for each row execute function private.guard_shop_owner();

create function private.guard_shop_employee()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  employee_role public.profile_role;
begin
  select p.role into employee_role
  from public.profiles as p
  where p.id = new.user_id;

  if employee_role is distinct from 'shop_employee'::public.profile_role then
    raise exception using errcode = '23514', message = 'SHOP_EMPLOYEE_ROLE_REQUIRED';
  end if;

  return new;
end;
$$;

create trigger shop_employees_guard_role
  before insert or update on public.shop_employees
  for each row execute function private.guard_shop_employee();

create function private.guard_booking_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if auth.role() is distinct from 'service_role'
    and not private.is_admin()
    and not private.is_shop_staff(old.shop_id, old.branch_id)
    and not (
      old.customer_id = (select auth.uid())
      and new.status = 'cancelled'::public.booking_status
      and old.status in (
        'pending'::public.booking_status,
        'confirmed'::public.booking_status
      )
      and old.start_time > pg_catalog.now()
    )
  then
    raise exception using errcode = '42501', message = 'SHOP_STAFF_REQUIRED';
  end if;

  if old.status = 'pending'::public.booking_status then
    if new.status not in (
      'confirmed'::public.booking_status,
      'cancelled'::public.booking_status
    ) then
      raise exception using errcode = '23514', message = 'INVALID_BOOKING_STATUS_TRANSITION';
    end if;
    if new.status = 'confirmed'::public.booking_status
      and old.reservation_expires_at <= pg_catalog.now()
    then
      raise exception using errcode = '23514', message = 'BOOKING_HOLD_EXPIRED';
    end if;
  elsif old.status = 'confirmed'::public.booking_status then
    if new.status not in (
      'in_progress'::public.booking_status,
      'cancelled'::public.booking_status
    ) then
      raise exception using errcode = '23514', message = 'INVALID_BOOKING_STATUS_TRANSITION';
    end if;
  elsif old.status = 'in_progress'::public.booking_status then
    if new.status <> 'completed'::public.booking_status then
      raise exception using errcode = '23514', message = 'INVALID_BOOKING_STATUS_TRANSITION';
    end if;
  else
    raise exception using errcode = '23514', message = 'BOOKING_STATUS_FINAL';
  end if;

  return new;
end;
$$;

create trigger bookings_guard_status
  before update of status on public.bookings
  for each row execute function private.guard_booking_status();

create function private.guard_review_booking()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  booking_customer_id uuid;
  booking_shop_id uuid;
  v_booking_completed boolean;
begin
  if tg_op = 'UPDATE' and (
    new.booking_id is distinct from old.booking_id
    or new.customer_id is distinct from old.customer_id
  ) then
    raise exception using errcode = '42501', message = 'REVIEW_BOOKING_IMMUTABLE';
  end if;

  select b.customer_id, b.shop_id, b.status = 'completed'::public.booking_status
  into booking_customer_id, booking_shop_id, v_booking_completed
  from public.bookings as b
  where b.id = new.booking_id;

  if new.shop_id is null then
    new.shop_id := booking_shop_id;
  end if;

  if booking_customer_id is distinct from new.customer_id
    or booking_shop_id is distinct from new.shop_id
    or v_booking_completed is distinct from true
  then
    raise exception using errcode = '23514', message = 'REVIEW_REQUIRES_COMPLETED_BOOKING';
  end if;

  return new;
end;
$$;

create trigger reviews_require_completed_booking
  before insert or update on public.reviews
  for each row execute function private.guard_review_booking();

create function private.audit_admin_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_data jsonb;
  new_data jsonb;
  action_name text;
  target_uuid uuid;
  audit_metadata jsonb;
begin
  if tg_op <> 'INSERT' then
    old_data := pg_catalog.to_jsonb(old);
  end if;
  if tg_op <> 'DELETE' then
    new_data := pg_catalog.to_jsonb(new);
  end if;

  if tg_table_name = 'shops' then
    if tg_op <> 'UPDATE' or old_data ->> 'status' is not distinct from new_data ->> 'status' then
      if tg_op = 'UPDATE' then
        return new;
      end if;
    end if;
    action_name := 'shop_status_changed';
    audit_metadata := pg_catalog.jsonb_build_object(
      'before', pg_catalog.jsonb_build_object('status', old_data -> 'status'),
      'after', pg_catalog.jsonb_build_object('status', new_data -> 'status')
    );
  elsif tg_table_name = 'service_categories' then
    action_name := 'service_category_' || pg_catalog.lower(tg_op);
    audit_metadata := pg_catalog.jsonb_build_object('before', old_data, 'after', new_data);
  elsif tg_table_name = 'profiles' then
    if tg_op <> 'UPDATE' or old_data ->> 'role' is not distinct from new_data ->> 'role' then
      if tg_op = 'DELETE' then
        return old;
      end if;
      return new;
    end if;
    action_name := 'profile_role_changed';
    audit_metadata := pg_catalog.jsonb_build_object(
      'before', pg_catalog.jsonb_build_object('role', old_data -> 'role'),
      'after', pg_catalog.jsonb_build_object('role', new_data -> 'role')
    );
  else
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  target_uuid := coalesce(
    (new_data ->> 'id')::uuid,
    (old_data ->> 'id')::uuid
  );

  insert into public.admin_audit_logs (
    actor_id,
    action,
    target_type,
    target_id,
    metadata
  )
  values (
    (select auth.uid()),
    action_name,
    case when tg_table_name = 'service_categories' then 'service_category'
      when tg_table_name = 'profiles' then 'profile'
      else 'shop'
    end,
    target_uuid,
    audit_metadata
  );

  if tg_table_name = 'shops'
    and action_name = 'shop_status_changed'
    and new_data ->> 'status' = 'approved'
    and old_data ->> 'status' is distinct from 'approved'
  then
    update public.profiles
    set role = 'shop_owner'::public.profile_role
    where id = (new_data ->> 'owner_id')::uuid
      and role = 'customer'::public.profile_role;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger shops_audit_status
  after update of status on public.shops
  for each row execute function private.audit_admin_changes();
create trigger categories_audit_changes
  after insert or update or delete on public.service_categories
  for each row execute function private.audit_admin_changes();
create trigger profiles_audit_role
  after update of role on public.profiles
  for each row execute function private.audit_admin_changes();

create function private.reject_audit_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception using errcode = '42501', message = 'AUDIT_LOG_IMMUTABLE';
end;
$$;

create trigger admin_audit_logs_immutable
  before update or delete on public.admin_audit_logs
  for each row execute function private.reject_audit_mutation();

create function public.admin_list_users()
returns table (
  id uuid,
  email text,
  display_name text,
  phone text,
  role public.profile_role,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, u.email::text, p.display_name, p.phone, p.role, p.created_at
  from public.profiles as p
  join auth.users as u on u.id = p.id
  where (select private.is_admin())
  order by p.created_at desc
$$;

create function public.admin_reorder_service_categories(p_category_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  category_count bigint;
  provided_count integer;
  distinct_count bigint;
  matched_count bigint;
begin
  if not private.is_admin() then
    raise exception using errcode = '42501', message = 'ADMIN_REQUIRED';
  end if;
  if p_category_ids is null then
    raise exception using errcode = '22023', message = 'INVALID_CATEGORY_ORDER';
  end if;

  select pg_catalog.count(*) into category_count
  from public.service_categories;
  provided_count := pg_catalog.cardinality(p_category_ids);
  select pg_catalog.count(distinct supplied.id) into distinct_count
  from pg_catalog.unnest(p_category_ids) as supplied(id);
  select pg_catalog.count(*) into matched_count
  from public.service_categories as c
  where c.id = any(p_category_ids);

  if provided_count <> category_count
    or distinct_count <> provided_count
    or matched_count <> category_count
  then
    raise exception using errcode = '22023', message = 'INVALID_CATEGORY_ORDER';
  end if;

  update public.service_categories as c
  set sort_order = (ordered.ordinality * 10)::integer
  from pg_catalog.unnest(p_category_ids) with ordinality as ordered(id, ordinality)
  where c.id = ordered.id
    and c.sort_order is distinct from (ordered.ordinality * 10)::integer;
end;
$$;

create function public.admin_set_profile_role(
  p_user_id uuid,
  p_role public.profile_role
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception using errcode = '42501', message = 'ADMIN_REQUIRED';
  end if;
  if p_user_id is null or p_role is null then
    raise exception using errcode = '22023', message = 'INVALID_ROLE_CHANGE';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext('wheelix-admin-role-changes'),
    0
  );

  if p_role <> 'admin'::public.profile_role
    and (select role from public.profiles where id = p_user_id)
      = 'admin'::public.profile_role
    and (select pg_catalog.count(*) from public.profiles
      where role = 'admin'::public.profile_role) <= 1
  then
    raise exception using errcode = '23514', message = 'LAST_ADMIN_CANNOT_BE_DEMOTED';
  end if;

  if p_role <> 'shop_owner'::public.profile_role
    and exists (
      select 1 from public.shops as s where s.owner_id = p_user_id
    )
  then
    raise exception using errcode = '23514', message = 'OWNED_SHOP_ROLE_REQUIRED';
  end if;

  if p_role <> 'shop_employee'::public.profile_role
    and exists (
      select 1 from public.shop_employees as e where e.user_id = p_user_id
    )
  then
    raise exception using errcode = '23514', message = 'EMPLOYEE_MEMBERSHIP_MUST_BE_REMOVED';
  end if;

  update public.profiles
  set role = p_role
  where id = p_user_id;

  if not found then
    raise exception using errcode = 'P0002', message = 'PROFILE_NOT_FOUND';
  end if;
end;
$$;

create function public.create_shop_application(
  p_application_key uuid,
  p_business_name text,
  p_phone text,
  p_branches jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid := (select auth.uid());
  v_shop_id uuid;
  v_branch jsonb;
  v_address text;
  v_branch_name text;
  v_index integer := 0;
  v_latitude numeric;
  v_longitude numeric;
begin
  if v_owner_id is null then
    raise exception using errcode = '28000', message = 'AUTHENTICATION_REQUIRED';
  end if;
  if private.current_role() not in (
    'customer'::public.profile_role,
    'shop_owner'::public.profile_role
  ) then
    raise exception using errcode = '42501', message = 'SHOP_OWNER_ROLE_REQUIRED';
  end if;
  if p_application_key is null then
    raise exception using errcode = '22023', message = 'APPLICATION_KEY_REQUIRED';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext(p_application_key::text)
  );
  select id into v_shop_id
  from public.shops
  where owner_id = v_owner_id
    and application_key = p_application_key;
  if found then
    return v_shop_id;
  end if;
  if p_business_name is null or char_length(pg_catalog.btrim(p_business_name)) not between 1 and 160 then
    raise exception using errcode = '22023', message = 'INVALID_BUSINESS_NAME';
  end if;
  if p_branches is null or pg_catalog.jsonb_typeof(p_branches) is distinct from 'array' then
    raise exception using errcode = '22023', message = 'INVALID_BRANCHES';
  end if;
  if pg_catalog.jsonb_array_length(p_branches) not between 1 and 10 then
    raise exception using errcode = '22023', message = 'BRANCH_COUNT_OUT_OF_RANGE';
  end if;

  insert into public.shops (owner_id, business_name, phone, status, application_key)
  values (
    v_owner_id,
    pg_catalog.btrim(p_business_name),
    nullif(pg_catalog.btrim(p_phone), ''),
    'pending',
    p_application_key
  )
  returning id into v_shop_id;

  for v_branch in select value from pg_catalog.jsonb_array_elements(p_branches)
  loop
    v_index := v_index + 1;
    if pg_catalog.jsonb_typeof(v_branch) is distinct from 'object' then
      raise exception using errcode = '22023', message = 'INVALID_BRANCH';
    end if;

    v_address := nullif(pg_catalog.btrim(v_branch ->> 'address'), '');
    if v_address is null then
      raise exception using errcode = '22023', message = 'BRANCH_ADDRESS_REQUIRED';
    end if;
    v_branch_name := coalesce(
      nullif(pg_catalog.btrim(v_branch ->> 'name'), ''),
      'Branch ' || v_index::text
    );
    v_latitude := nullif(v_branch ->> 'latitude', '')::numeric;
    v_longitude := nullif(v_branch ->> 'longitude', '')::numeric;
    if (v_latitude is null) <> (v_longitude is null) then
      raise exception using errcode = '22023', message = 'BRANCH_COORDINATES_INCOMPLETE';
    end if;

    insert into public.shop_branches (
      shop_id, name, address, latitude, longitude
    )
    values (
      v_shop_id, v_branch_name, v_address, v_latitude, v_longitude
    );
  end loop;

  return v_shop_id;
end;
$$;

create function public.create_atomic_booking(
  p_branch_id uuid,
  p_service_id uuid,
  p_start_time timestamptz,
  p_payment_method public.payment_method,
  p_idempotency_key uuid,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer_id uuid := (select auth.uid());
  v_existing public.bookings%rowtype;
  v_shop_id uuid;
  v_branch_shop_id uuid;
  v_price numeric(12, 2);
  v_currency char(3);
  v_duration integer;
  v_capacity integer;
  v_end_time timestamptz;
  v_active_count bigint;
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_booking_id uuid;
begin
  if v_customer_id is null then
    raise exception using errcode = '28000', message = 'AUTHENTICATION_REQUIRED';
  end if;
  if private.current_role() is distinct from 'customer'::public.profile_role then
    raise exception using errcode = '42501', message = 'CUSTOMER_ROLE_REQUIRED';
  end if;
  if p_idempotency_key is null then
    raise exception using errcode = '22023', message = 'IDEMPOTENCY_KEY_REQUIRED';
  end if;
  if p_branch_id is null or p_service_id is null or p_payment_method is null then
    raise exception using errcode = '22023', message = 'INVALID_BOOKING_REQUEST';
  end if;
  if p_start_time is null or p_start_time <= v_now then
    raise exception using errcode = '22023', message = 'INVALID_START_TIME';
  end if;
  if p_notes is not null and char_length(p_notes) > 2000 then
    raise exception using errcode = '22023', message = 'NOTES_TOO_LONG';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext(v_customer_id::text),
    pg_catalog.hashtext(p_idempotency_key::text)
  );

  select b.* into v_existing
  from public.bookings as b
  where b.customer_id = v_customer_id
    and b.idempotency_key = p_idempotency_key;

  if found then
    if v_existing.branch_id <> p_branch_id
      or v_existing.service_id <> p_service_id
      or v_existing.start_time <> p_start_time
      or v_existing.payment_method <> p_payment_method
      or v_existing.notes is distinct from p_notes
    then
      raise exception using errcode = 'P0001', message = 'IDEMPOTENCY_KEY_REUSED';
    end if;
    return v_existing.id;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext(p_branch_id::text),
    pg_catalog.hashtext(p_service_id::text)
  );

  select b.shop_id into v_branch_shop_id
  from public.shop_branches as b
  where b.id = p_branch_id
    and b.is_active
  for share;

  if not found then
    raise exception using errcode = 'P0001', message = 'BRANCH_UNAVAILABLE';
  end if;

  v_now := pg_catalog.clock_timestamp();
  if p_start_time <= v_now then
    raise exception using errcode = '22023', message = 'INVALID_START_TIME';
  end if;

  select s.shop_id, s.price, s.currency, s.duration_minutes, s.capacity_per_slot
  into v_shop_id, v_price, v_currency, v_duration, v_capacity
  from public.services as s
  join public.shops as sh on sh.id = s.shop_id
  join public.service_categories as c on c.id = s.category_id and c.is_visible
  where s.id = p_service_id
    and s.shop_id = v_branch_shop_id
    and s.is_active
    and sh.status = 'approved'::public.shop_status
    and (s.branch_id is null or s.branch_id = p_branch_id)
  for share of s, sh, c;

  if not found then
    raise exception using errcode = 'P0001', message = 'SERVICE_UNAVAILABLE';
  end if;

  v_now := pg_catalog.clock_timestamp();
  if p_start_time <= v_now then
    raise exception using errcode = '22023', message = 'INVALID_START_TIME';
  end if;

  v_end_time := p_start_time + pg_catalog.make_interval(mins => v_duration);

  select pg_catalog.count(*) into v_active_count
  from public.bookings as b
  where b.branch_id = p_branch_id
    and b.service_id = p_service_id
    and pg_catalog.tstzrange(b.start_time, b.end_time, '[)')
      && pg_catalog.tstzrange(p_start_time, v_end_time, '[)')
    and (
      b.status in (
        'confirmed'::public.booking_status,
        'in_progress'::public.booking_status
      )
      or (
        b.status = 'pending'::public.booking_status
        and b.reservation_expires_at > v_now
      )
    );

  if v_active_count >= v_capacity then
    raise exception using errcode = 'P0001', message = 'SLOT_UNAVAILABLE',
      detail = 'The selected time overlaps the maximum number of active reservations.';
  end if;

  insert into public.bookings (
    customer_id,
    shop_id,
    branch_id,
    service_id,
    start_time,
    end_time,
    status,
    payment_method,
    payment_status,
    price_at_booking,
    currency,
    idempotency_key,
    reservation_expires_at,
    notes
  )
  values (
    v_customer_id,
    v_shop_id,
    p_branch_id,
    p_service_id,
    p_start_time,
    v_end_time,
    'pending'::public.booking_status,
    p_payment_method,
    'unpaid'::public.payment_status,
    v_price,
    v_currency,
    p_idempotency_key,
    v_now + interval '10 minutes',
    p_notes
  )
  returning id into v_booking_id;

  return v_booking_id;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger shops_set_updated_at
  before update on public.shops
  for each row execute function private.set_updated_at();
create trigger shop_branches_set_updated_at
  before update on public.shop_branches
  for each row execute function private.set_updated_at();
create trigger categories_set_updated_at
  before update on public.service_categories
  for each row execute function private.set_updated_at();
create trigger services_set_updated_at
  before update on public.services
  for each row execute function private.set_updated_at();
create trigger bookings_set_updated_at
  before update on public.bookings
  for each row execute function private.set_updated_at();
create trigger reviews_set_updated_at
  before update on public.reviews
  for each row execute function private.set_updated_at();

revoke all on function private.current_role() from public;
revoke all on function private.is_admin() from public;
revoke all on function private.owns_shop(uuid) from public;
revoke all on function private.is_shop_staff(uuid, uuid) from public;
revoke all on function public.admin_list_users() from public;
revoke all on function public.admin_reorder_service_categories(uuid[]) from public;
revoke all on function public.admin_set_profile_role(uuid, public.profile_role) from public;
revoke all on function public.create_shop_application(uuid, text, text, jsonb) from public;
revoke all on function public.create_atomic_booking(
  uuid, uuid, timestamptz, public.payment_method, uuid, text
) from public;
grant execute on function private.current_role() to authenticated;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.owns_shop(uuid) to authenticated;
grant execute on function private.is_shop_staff(uuid, uuid) to authenticated;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_reorder_service_categories(uuid[]) to authenticated;
grant execute on function public.admin_set_profile_role(uuid, public.profile_role) to authenticated;
grant execute on function public.create_shop_application(uuid, text, text, jsonb) to authenticated;
grant execute on function public.create_atomic_booking(
  uuid, uuid, timestamptz, public.payment_method, uuid, text
) to authenticated;


-- Wheelix Row-Level Security and client grants. Apply after schema.sql.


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
