-- Apply in Supabase SQL Editor (or with `supabase db push`) before using shop operations.
create extension if not exists pgcrypto;

create table if not exists public.booking_qr_tokens (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  scanned_at timestamptz,
  scanned_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.booking_qr_tokens enable row level security;

create or replace function public.is_shop_staff(p_shop_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from shops s where s.id = p_shop_id and s.owner_id = auth.uid())
      or exists (select 1 from shop_employees e where e.shop_id = p_shop_id and e.user_id = auth.uid() and e.is_active = true);
$$;

create policy "customers create their booking QR" on public.booking_qr_tokens
  for insert to authenticated with check (exists (select 1 from bookings b where b.id = booking_id and b.customer_id = auth.uid()));
create policy "customers view their booking QR" on public.booking_qr_tokens
  for select to authenticated using (exists (select 1 from bookings b where b.id = booking_id and b.customer_id = auth.uid()));

create or replace function public.issue_booking_qr(p_booking_id uuid)
returns table(token text, expires_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare v_token text := encode(gen_random_bytes(24), 'hex'); v_expiry timestamptz := now() + interval '30 minutes';
begin
  if not exists (select 1 from bookings where id = p_booking_id and customer_id = auth.uid()) then raise exception 'BOOKING_NOT_OWNED'; end if;
  delete from booking_qr_tokens where booking_id = p_booking_id and scanned_at is null;
  insert into booking_qr_tokens (booking_id, token_hash, expires_at) values (p_booking_id, encode(digest(v_token, 'sha256'), 'hex'), v_expiry);
  return query select v_token, v_expiry;
end; $$;

create or replace function public.verify_customer_checkin(p_token text)
returns table(booking_id uuid, customer_name text, customer_phone text, shop_id uuid, branch_id uuid, services jsonb, total_price numeric, scheduled_start timestamptz, status text)
language plpgsql security definer set search_path = public as $$
declare v_booking bookings%rowtype;
begin
  select b.* into v_booking from booking_qr_tokens q join bookings b on b.id = q.booking_id
   where q.token_hash = encode(digest(p_token, 'sha256'), 'hex') and q.expires_at > now() and q.scanned_at is null for update of q;
  if not found then raise exception 'INVALID_OR_EXPIRED_QR'; end if;
  if not is_shop_staff(v_booking.shop_id) then raise exception 'SHOP_ACCESS_DENIED'; end if;
  update booking_qr_tokens set scanned_at = now(), scanned_by = auth.uid() where booking_id = v_booking.id and scanned_at is null;
  update bookings set status = 'checked_in' where id = v_booking.id and status in ('pending', 'confirmed');
  return query select v_booking.id, coalesce(p.display_name, p.full_name, 'Customer'), p.phone, v_booking.shop_id, v_booking.branch_id,
    coalesce((select jsonb_agg(jsonb_build_object('title', i.service_title, 'price', i.price, 'duration_minutes', i.duration_minutes)) from booking_items i where i.booking_id = v_booking.id), '[]'::jsonb),
    v_booking.total_price, v_booking.scheduled_start, 'checked_in'::text from profiles p where p.id = v_booking.customer_id;
end; $$;

-- Owners and active employees can view their operational records.
create policy "staff read own shop bookings" on public.bookings for select to authenticated using (is_shop_staff(shop_id));
create policy "staff update own shop bookings" on public.bookings for update to authenticated using (is_shop_staff(shop_id));
create policy "staff manage own shop services" on public.services for all to authenticated using (is_shop_staff(shop_id)) with check (is_shop_staff(shop_id));
