insert into public.service_categories (name, slug, icon, description, sort_order, is_visible)
values
  ('Cleaning', 'cleaning', 'sparkles', 'Cleaning, washing, and vehicle detailing.', 10, true),
  ('Tires', 'tires', 'disc', 'Tire repair, replacement, and balancing.', 20, true),
  ('Glass', 'glass', 'car', 'Automotive glass repair and replacement.', 30, true),
  ('Painting', 'painting', 'color-palette', 'Paint repair, refinishing, and protection.', 40, true),
  ('Electrical', 'electrical', 'flash', 'Electrical, battery, and charging services.', 50, true)
on conflict (slug) do update
set
  name = excluded.name,
  icon = excluded.icon,
  description = excluded.description,
  sort_order = excluded.sort_order,
  is_visible = excluded.is_visible;

-- Create the first admin through Supabase Auth, then promote that profile in
-- the SQL editor using the trusted bootstrap instructions in README.md.
-- Never seed passwords, service-role keys, or admin accounts from client SQL.
