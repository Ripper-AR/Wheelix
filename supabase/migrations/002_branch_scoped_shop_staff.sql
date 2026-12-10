begin;

create or replace function private.is_shop_staff(p_shop_id uuid, p_branch_id uuid default null)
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
        and (e.branch_id is null or e.branch_id = p_branch_id)
    )
$$;

commit;
