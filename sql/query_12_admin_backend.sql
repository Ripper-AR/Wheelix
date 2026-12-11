-- Query 12: Admin Backend (idempotent for existing Supabase DB after Queries 01-11)
-- Functions:
--   is_admin()
--   admin_set_shop_status(p_shop_id, p_status)
--   admin_save_category(p_id, p_name, p_icon, p_is_active)
--   admin_set_category_order(p_category_ids)
--   admin_set_user_role(p_user_id, p_role)
--   admin_list_users()
--   admin_list_shops()
--   admin_dashboard_stats()
--   admin_list_audit_log()

begin;

create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  admin_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_log_created_idx
  on public.admin_audit_log (created_at desc);

alter table public.admin_audit_log enable row level security;
grant select on public.admin_audit_log to authenticated;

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

drop policy if exists admin_audit_log_read on public.admin_audit_log;
create policy admin_audit_log_read on public.admin_audit_log
  for select to authenticated
  using (public.is_admin());

create or replace function public.admin_set_shop_status(
  p_shop_id uuid,
  p_status public.shop_status
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop_name text;
  v_prev_status public.shop_status;
begin
  if not public.is_admin() then
    raise exception 'ADMIN_REQUIRED';
  end if;

  select name, status into v_shop_name, v_prev_status
  from public.shops
  where id = p_shop_id;

  if not found then
    raise exception 'SHOP_NOT_FOUND';
  end if;

  update public.shops
  set status = p_status,
      updated_at = now()
  where id = p_shop_id;

  insert into public.admin_audit_log (admin_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    'Shop ' || p_status::text,
    'shop',
    p_shop_id,
    jsonb_build_object(
      'target_name', v_shop_name,
      'before', v_prev_status::text,
      'after', p_status::text
    )
  );
end;
$$;

create or replace function public.admin_save_category(
  p_id uuid,
  p_name text,
  p_icon text,
  p_is_active boolean
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_clean_name text := trim(coalesce(p_name, ''));
  v_clean_icon text := coalesce(nullif(trim(p_icon), ''), '🔧');
  v_prev_active boolean;
  v_prev_name text;
  v_next_order integer;
  v_slug text;
  v_action text;
begin
  if not public.is_admin() then
    raise exception 'ADMIN_REQUIRED';
  end if;

  if v_clean_name = '' then
    raise exception 'CATEGORY_NAME_REQUIRED';
  end if;

  if p_id is null then
    select coalesce(max(sort_order), -1) + 1 into v_next_order from public.categories;
    v_slug := trim(both '-' from regexp_replace(lower(v_clean_name), '[^a-z0-9]+', '-', 'g'));
    if v_slug = '' then
      v_slug := 'cat';
    end if;
    if exists (select 1 from public.categories where slug = v_slug) then
      v_slug := v_slug || '-' || substr(gen_random_uuid()::text, 1, 6);
    end if;

    insert into public.categories (slug, name, icon, sort_order, is_active)
    values (v_slug, v_clean_name, v_clean_icon, v_next_order, coalesce(p_is_active, true))
    returning id into v_id;

    v_action := 'Service added';
  else
    select name, is_active into v_prev_name, v_prev_active
    from public.categories
    where id = p_id;

    if not found then
      raise exception 'CATEGORY_NOT_FOUND';
    end if;

    update public.categories
    set name = v_clean_name,
        icon = v_clean_icon,
        is_active = coalesce(p_is_active, v_prev_active),
        updated_at = now()
    where id = p_id
    returning id into v_id;

    if coalesce(p_is_active, v_prev_active) is distinct from v_prev_active then
      v_action := case when coalesce(p_is_active, v_prev_active) then 'Service shown' else 'Service hidden' end;
    else
      v_action := 'Service renamed';
    end if;
  end if;

  insert into public.admin_audit_log (admin_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    v_action,
    'category',
    v_id,
    jsonb_build_object(
      'target_name', v_clean_name,
      'before_name', v_prev_name,
      'is_active', coalesce(p_is_active, true)
    )
  );

  return v_id;
end;
$$;

create or replace function public.admin_set_category_order(
  p_category_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_idx integer;
  v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'ADMIN_REQUIRED';
  end if;

  if p_category_ids is null or array_length(p_category_ids, 1) is null then
    return;
  end if;

  for v_idx in 1 .. array_length(p_category_ids, 1) loop
    v_id := p_category_ids[v_idx];
    update public.categories
    set sort_order = v_idx - 1,
        updated_at = now()
    where id = v_id;
  end loop;

  insert into public.admin_audit_log (admin_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    'Services reordered',
    'category',
    null,
    jsonb_build_object('target_name', 'Category display order', 'order', p_category_ids)
  );
end;
$$;

create or replace function public.admin_set_user_role(
  p_user_id uuid,
  p_role public.user_role
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prev_role public.user_role;
  v_email text;
  v_admin_count integer;
begin
  if not public.is_admin() then
    raise exception 'ADMIN_REQUIRED';
  end if;

  select p.role, u.email into v_prev_role, v_email
  from public.profiles p
  left join auth.users u on u.id = p.id
  where p.id = p_user_id;

  if not found then
    raise exception 'PROFILE_NOT_FOUND';
  end if;

  if v_prev_role = 'admin'::public.user_role and p_role <> 'admin'::public.user_role then
    select count(*) into v_admin_count
    from public.profiles
    where role = 'admin'::public.user_role;
    if v_admin_count <= 1 then
      raise exception 'LAST_ADMIN_CANNOT_BE_DEMOTED';
    end if;
  end if;

  perform set_config('wheelix.allow_role_change', 'on', true);

  update public.profiles
  set role = p_role,
      updated_at = now()
  where id = p_user_id;

  insert into public.admin_audit_log (admin_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    'Role changed to ' || p_role::text,
    'profile',
    p_user_id,
    jsonb_build_object(
      'target_name', coalesce(v_email, p_user_id::text),
      'before', v_prev_role::text,
      'after', p_role::text
    )
  );
end;
$$;

create or replace function public.admin_list_users()
returns table (
  id uuid,
  name text,
  email text,
  role public.user_role,
  joined timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'ADMIN_REQUIRED';
  end if;

  return query
  select
    p.id,
    coalesce(
      nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''),
      u.email::text,
      'Wheelix User'
    ) as name,
    coalesce(u.email::text, '') as email,
    p.role,
    p.created_at as joined
  from public.profiles p
  left join auth.users u on u.id = p.id
  order by p.created_at desc;
end;
$$;

create or replace function public.admin_list_shops()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'ADMIN_REQUIRED';
  end if;

  select coalesce(jsonb_agg(shop_row order by shop_created_at desc), '[]'::jsonb)
  into v_result
  from (
    select
      s.created_at as shop_created_at,
      jsonb_build_object(
        'id', s.id,
        'name', s.name,
        'ownerName', coalesce(
          nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''),
          case when s.owner_id is null then 'Demo Shop' else 'Shop Owner' end
        ),
        'ownerEmail', coalesce(u.email::text, ''),
        'phone', coalesce(s.phone, p.phone, ''),
        'status', s.status::text,
        'createdAt', to_char(s.created_at at time zone 'UTC', 'YYYY-MM-DD'),
        'branches', coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'id', b.id,
              'name', b.name,
              'address', b.address,
              'latitude', b.latitude,
              'longitude', b.longitude
            )
            order by b.created_at asc
          )
          from public.branches b
          where b.shop_id = s.id
        ), '[]'::jsonb),
        'groups', coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'categoryId', grp.category_id,
              'items', grp.items
            )
          )
          from (
            select
              sv.category_id,
              jsonb_agg(
                jsonb_build_object(
                  'id', sv.id,
                  'title', sv.title,
                  'price', sv.price,
                  'minutes', sv.duration_minutes
                )
                order by sv.created_at asc
              ) as items
            from public.services sv
            where sv.shop_id = s.id
            group by sv.category_id
          ) grp
        ), '[]'::jsonb)
      ) as shop_row
    from public.shops s
    left join public.profiles p on p.id = s.owner_id
    left join auth.users u on u.id = s.owner_id
  ) sub;

  return v_result;
end;
$$;

create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'ADMIN_REQUIRED';
  end if;

  return jsonb_build_object(
    'totalUsers', (select count(*) from public.profiles),
    'drivers', (select count(*) from public.profiles where role = 'customer'::public.user_role),
    'shopOwners', (select count(*) from public.profiles where role = 'shop_owner'::public.user_role),
    'pendingShops', (select count(*) from public.shops where status = 'pending'::public.shop_status),
    'approvedShops', (select count(*) from public.shops where status = 'approved'::public.shop_status),
    'visibleServices', (select count(*) from public.categories where is_active)
  );
end;
$$;

create or replace function public.admin_list_audit_log()
returns table (
  id bigint,
  when_at timestamptz,
  admin text,
  action text,
  target text
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'ADMIN_REQUIRED';
  end if;

  return query
  select
    l.id,
    l.created_at as when_at,
    coalesce(u.email::text, 'admin@wheelix.com') as admin,
    l.action,
    coalesce(l.details ->> 'target_name', l.target_id::text, l.target_type) as target
  from public.admin_audit_log l
  left join auth.users u on u.id = l.admin_id
  order by l.created_at desc
  limit 200;
end;
$$;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_set_shop_status(uuid, public.shop_status) to authenticated;
grant execute on function public.admin_save_category(uuid, text, text, boolean) to authenticated;
grant execute on function public.admin_set_category_order(uuid[]) to authenticated;
grant execute on function public.admin_set_user_role(uuid, public.user_role) to authenticated;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_list_shops() to authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function public.admin_list_audit_log() to authenticated;

commit;
