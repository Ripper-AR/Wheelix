# Wheelix Project Overview

Wheelix is a car-service marketplace for drivers and service providers. The repository contains the selected Expo/React Native customer app, a Flutter customer app that remains on its existing Firebase site, a React/Vite web administration panel, and the Supabase database scripts.

The selected customer app is `Wheelix/` (Expo), with Supabase as its auth and marketplace backend. Firebase Hosting serves this app on a separate site from the existing Flutter customer site and the admin panel. Firebase Auth and Firestore are intentionally not duplicated; Supabase remains the single source of truth for marketplace identity and data.

## Repository structure

```text
Wheelix-main/
  Wheelix/       Expo Router mobile application
  WheelixFlutter/ Flutter customer application (Android, iOS, web)
  AdminWeb/      Vite React/TypeScript administration panel
  codemagic.yaml Codemagic Flutter CI workflow
  schema.sql     Supabase PostgreSQL schema and booking RPC
  rls.sql        Supabase Row-Level Security policies
  .gitignore     Repository-level ignore rules
```

## Applications

### Flutter customer app (existing site)

`WheelixFlutter/` remains deployed independently at `https://halty-d2708.web.app`. It uses Flutter and `supabase_flutter`; its hosting target is preserved and is not changed by the Expo deployment.

### Selected customer app (Expo)

Location: `Wheelix/`

This is the app selected for current development and the new Firebase Hosting site. It connects authentication, discovery, favorites, bookings, and shop operations to Supabase. It is built with:

- Expo SDK 58
- React 19
- React Native 0.88
- TypeScript
- Expo Router for file-based navigation
- NativeWind and Tailwind CSS
- Supabase JavaScript client
- React Native Maps
- Expo Location
- Expo Image Picker
- date/time picker libraries
- AsyncStorage

The Expo app provides:

- Entry, onboarding, login, registration, password recovery, and shop registration flows
- A dark/light themed home screen
- Searchable and sortable service browsing
- Dedicated cleaning, tires, glass, painting, and electrical service screens
- Supabase-backed approved-shop and service discovery
- Real branch coordinates on native maps and a map-linked web fallback
- Favorites synced to the signed-in Supabase account
- Atomic appointment requests and a live booking history
- Customer profile controls
- A persistent bottom navigation bar
- A shop dashboard with live bookings and status updates
- Shop employee and registration screens

Main mobile areas:

| Area | Routes |
| --- | --- |
| Customer entry | `/`, `/get-started`, `/login`, `/signup`, `/forgotpass` |
| Onboarding | `/onboarding` |
| Discovery | `/home`, `/services`, `/map`, `/view`, `/favourite` |
| Orders | `/cart`, `/order`, `/orders` |
| Account | `/profile` |
| Service details | `/services/cleaningservice`, `/services/tires`, `/services/glass`, `/services/painting`, `/services/2sh7nly`, `/services/ServiceDirectory` |
| Shop experience | `/ShopUI/loginShop`, `/ShopUI/signShop`, `/ShopUI/confirmShopSign`, `/ShopUI/homeShop`, `/ShopUI/services`, `/ShopUI/employees` |

Shared mobile logic includes `app/_layout.tsx`, `components/PersistentBottomNav.tsx`, `components/RefreshableScrollView.tsx`, and `context/FavoritesContext.tsx`.

### Administration panel

Location: `AdminWeb/`

The web admin app is built with:

- React 19
- TypeScript
- Vite
- Supabase JavaScript client
- Lucide icons

The panel provides:

- Supabase email/password sign-in with a verified `profiles.role = 'admin'` check
- Platform dashboard metrics
- Pending, approved, rejected, and suspended shop states
- Shop branch and service review
- Service category add, rename, hide/show, and reorder operations
- Customer and shop-staff role changes through the database admin RPC
- Database-backed immutable admin audit log

Admin data and actions are served by Supabase. The client verifies the signed-in profile role for presentation, while PostgreSQL RLS and admin-only RPC functions enforce authorization. No service-role key is used in the browser. The SQL schema must be installed before the panel can operate.

## Data and integrations

The Expo customer app, Flutter customer app, and AdminWeb use Supabase with publishable client keys. The selected Expo app uses Supabase Auth, PostgreSQL/RLS, Storage, and RPCs. Firebase is used for static Hosting only; no Firebase client SDK or Firestore is needed. Card payment processing is intentionally not exposed in the mobile client; the booking flow currently supports cash on arrival.

Expected environment variables:

### Mobile app

Copy `Wheelix/.env.example` to the ignored `Wheelix/.env.local`:

```env
EXPO_PUBLIC_SUPABASE_URL=your-supabase-url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

The client is configured in `Wheelix/lib/supabase.ts` and uses AsyncStorage for session persistence and automatic token refresh.

### Admin app

Copy `AdminWeb/.env.example` to the ignored `AdminWeb/.env.local`:

```env
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

The browser client is configured in `AdminWeb/src/supabase.ts`; it persists the session in browser storage and refreshes tokens automatically. Admin sign-in checks `profiles.role`, and admin queries/actions use RLS-protected tables and RPCs.

Only use a Supabase publishable key in these client apps; never put a secret/service-role key in client code or any environment file that can be bundled. RLS and server-side policies are the authorization boundary. Restart Expo/Vite after changing environment variables. `@supabase/ssr` and Next.js middleware are not used because these clients are Expo and Vite applications, not a Next.js server-rendered app.

## Supabase database setup

The SQL deliverables are:

- `supabase/migrations/001_wheelix_production.sql` - consolidated first-install migration for schema, constraints, indexes, triggers, RPCs, RLS, and Storage
- `supabase/migrations/002_branch_scoped_shop_staff.sql` - ensures branch-assigned employees cannot act as shop-wide staff
- `supabase/seed.sql` - idempotent initial service categories
- `schema.sql` - tables, constraints, indexes, auth/profile trigger, audit triggers, role-management RPC, and atomic booking RPC
- `rls.sql` - Row-Level Security, policies, and client table/function grants

Use the migrations for a new Supabase project. From the project root, authenticate the Supabase CLI and link the existing project:

```powershell
supabase login
supabase link --project-ref jzdlyqffpavlownfxkmx
supabase db push
```

`supabase db push` applies pending migrations; review the migration plan before confirming. The `schema.sql` and `rls.sql` files remain readable source references, but are not separate migrations to apply after migration `001`. Seed categories from the Supabase SQL Editor with `supabase/seed.sql` after the migrations.

The auth trigger always creates a `customer` profile and ignores any role supplied in signup metadata. Provision the first administrator through a trusted operator-only SQL session after that person has signed up; never expose this bootstrap operation in a client app. Subsequent role changes must use `admin_set_profile_role` as an authenticated admin, which also writes an audit record. A shop owner or employee role must be assigned before creating the corresponding shop or employee membership.

To bootstrap the first admin, create that user through Supabase Auth, then run this in the SQL Editor after replacing the email:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users where email = 'admin@example.com'
);
```

Run this only in a trusted operator session. Never use a client app, publishable key, or seeded password for role promotion.

The admin panel additionally calls `admin_list_users` (which exposes Auth email addresses only to admins) and `admin_reorder_service_categories`. Both functions are included in `schema.sql`; apply the schema and RLS scripts before enabling the console.

### Firebase Hosting

The selected Expo app, existing Flutter app, and admin console use separate
Firebase Hosting sites so one deployment cannot overwrite another:

- Expo customer site: `https://wheelix-expo.web.app`
- Existing Flutter customer site: `https://halty-d2708.web.app`
- Admin site: `https://wheelix.web.app`

The `wheelix-expo` Hosting target maps to the new `wheelix-expo` site; the
existing `wheelix-customer` and `wheelix-admin` targets remain unchanged.
Export and deploy the Expo web app:

```powershell
Set-Location Wheelix
npm run export:web
Set-Location ..
firebase deploy --only hosting:wheelix-expo --project halty-d2708
```

The Expo export reads `EXPO_PUBLIC_SUPABASE_URL` and
`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from `Wheelix/.env.local` or the build
environment. Only the publishable key belongs in a client build.

In Supabase Authentication → URL Configuration, allow these redirect URLs for
email confirmation and password recovery:

- `https://wheelix-expo.web.app/**`
- `http://localhost:8081/**`
- `wheelix://**`

Set the new Firebase site as the Expo app’s redirect destination through the
app's `emailRedirectTo` URLs. The Supabase project URL allowlist must include
the domains above before email confirmation and password recovery work there.

Build AdminWeb with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`,
then deploy only the admin target:

```powershell
Set-Location AdminWeb
$env:VITE_SUPABASE_URL = "https://your-project.supabase.co"
$env:VITE_SUPABASE_PUBLISHABLE_KEY = "your-publishable-key"
npm run build
Set-Location ..
firebase deploy --only hosting:wheelix-admin --project halty-d2708
```

Firebase Hosting serves static builds only. Supabase Auth, PostgreSQL RLS,
and admin-only RPCs secure the apps. Do not add Firebase Auth/Firestore as a
second source of marketplace identity or data. Never put a Firebase
service-account key or Supabase secret key in client code.

`shop_branches.operating_hours` is stored as JSONB for flexible scheduling. Define and validate a shared format in the application/backend before using it to calculate bookable hours; the booking RPC currently enforces shop/service/branch availability and overlapping capacity, not the contents of operating-hour schedules.

### Mobile booking RPC

After authenticating with Supabase Auth, call the RPC with a fresh UUID idempotency key and keep that key if retrying the same request:

```ts
import { supabase } from "../lib/supabase";

const { data: bookingId, error } = await supabase.rpc("create_atomic_booking", {
  p_branch_id: branchId,
  p_service_id: serviceId,
  p_start_time: startTime.toISOString(),
  p_payment_method: "cash",
  p_idempotency_key: idempotencyKey,
});

if (error) {
  // Handle stable error messages such as SLOT_UNAVAILABLE or SERVICE_UNAVAILABLE.
  throw error;
}
```

`create_atomic_booking` derives duration and price from the database, creates a `pending` booking, and holds capacity for 10 minutes. A scheduled trusted backend task should expire/cancel stale holds. It serializes requests per branch/service, counts overlapping active reservations, and returns the same booking ID for a matching retry. Reusing an idempotency key for different booking parameters returns `IDEMPOTENCY_KEY_REUSED`. Capacity is defined over overlapping service intervals; choose slot granularity and any additional scheduling rules explicitly for the product.

### Client role checks

The mobile app and AdminWeb use the same public Supabase URL and publishable key in their respective environment files. The user session/JWT plus RLS is the security boundary; a client-side role check only controls presentation and is not authorization. Fetch `profiles.role` for the signed-in user and show shop/admin routes only when the expected role is present, while relying on RLS/RPC checks to reject unauthorized requests. Do not put a service-role key in either client.

The mobile client is exported by `Wheelix/lib/supabase.ts` and the admin client by `AdminWeb/src/supabase.ts`. For example, an admin route can verify its current user and load the database role before rendering protected UI:

```ts
import { supabase } from "./supabase";

const { data: { user }, error: authError } = await supabase.auth.getUser();
if (authError) throw authError;
if (!user) throw new Error("Authentication required");

const { data: profile, error: profileError } = await supabase
  .from("profiles")
  .select("role")
  .eq("id", user.id)
  .single();
if (profileError) throw profileError;
if (profile.role !== "admin") throw new Error("Admin role required");
```

AdminWeb uses Supabase Auth sign-in, verifies the profile role after sign-in and on session changes, and relies on RLS for enforcement. Admin role updates call:

```ts
import { supabase } from "./supabase";

const { error } = await supabase.rpc("admin_set_profile_role", {
  p_user_id: userId,
  p_role: "shop_employee",
});
if (error) throw error;
```

The database blocks direct client role updates and records shop-status, category, and profile-role changes in immutable `admin_audit_logs`. Client apps can read the audit log only when the caller's profile role is admin.

## Current implementation status

| Capability | Prototype status |
| --- | --- |
| Mobile screens and navigation | Implemented |
| Persistent bottom navigation | Implemented |
| Expo customer authentication | Supabase email/password, persistent sessions, role-aware routing |
| Favorites | Supabase-persisted shop favorites |
| Customer discovery and map | Active services, approved shops, and branch data from Supabase |
| Customer booking | Atomic booking RPC, cash-on-arrival method, and server-side capacity errors |
| Customer booking history | Live status, payment state, and cancellation for eligible bookings |
| Shop application | Pending application and branch records stored through an authenticated RPC |
| Shop dashboard | Live bookings, branch metrics, and booking status transitions |
| Shop service catalogue | Shop staff can create, list, activate, and hide branch services |
| Card payments | Not enabled; integrate a payment provider before offering card checkout |
| Admin authentication and operations | Supabase session, admin role guard, live data, and database audit logging |
| Live production catalogue | Supabase is reachable, but currently has no approved shops, active branches, or active services; onboard providers before customers can book |

## Setup

### Codemagic CI

The root `codemagic.yaml` runs Flutter analysis and tests, then builds an
Android debug APK, an unsigned iOS app, and a web preview on pushes to `main`.
Connect the repository in Codemagic and use **Check for configuration file** to
load the workflow. Store signing credentials in Codemagic if you later add
release or store-publishing workflows; none are required for these CI builds.

### Flutter mobile app

```bash
cd WheelixFlutter
flutter pub get
```

Copy `config/supabase.example.json` to `config/supabase.local.json` and set the project URL and publishable key. The local file is ignored by Git. Never use a Supabase secret/service-role key in the Flutter app.

```bash
flutter run -d edge --dart-define-from-file=config/supabase.local.json
flutter run -d <device-id> --dart-define-from-file=config/supabase.local.json
```

For Flutter web, Edge is a convenient local target. Android builds need the Android SDK command-line tools; iOS builds require macOS and Xcode. Without the `--dart-define-from-file` option, the app opens in preview mode with bundled sample services.

The live booking flow creates `pending` bookings through `create_atomic_booking`. The selected card method is recorded as a preference only; no payment processor is integrated. Shop map pins and location-based distance are also not connected yet.

### Mobile app

```bash
cd Wheelix
npm install
npm start
```

Additional useful scripts:

```bash
npm run android
npm run ios
npm run web
npm run lint
```

An emulator, physical device, or Expo web environment can be used for development.

### Expo EAS builds and hosting

Configure `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the EAS dashboard for the `preview` and `production` environments. These are public client values; do not configure a Supabase secret key in EAS client builds.

```powershell
Set-Location Wheelix
eas login
eas build --platform android --profile preview
eas build --platform all --profile production --auto-submit
npx expo export --platform web
eas deploy --prod
```

The preview profile produces an installable Android APK for internal testing. Store submission requires valid EAS credentials and signing configuration. Apply the Supabase migration and seed before asking real users to create bookings.

### Admin app

```bash
cd AdminWeb
npm install
npm run dev
```

Build and lint commands:

```bash
npm run build
npm run lint
npm run preview
```

AdminWeb can also be deployed as a Vercel SPA. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the Vercel project's Production and Preview environments, link the project, then run:

```powershell
Set-Location AdminWeb
npm run build
vercel --prod
```

## Important source files

### Mobile

- `WheelixFlutter/lib/main.dart` - Flutter initialization, theme, and app entry point
- `WheelixFlutter/lib/data/wheelix_repository.dart` - Supabase catalogue, auth role, and booking RPC calls
- `WheelixFlutter/lib/screens/wheelix_shell.dart` - discovery, nearby, booking, profile, and account tabs
- `WheelixFlutter/lib/screens/auth_screen.dart` - Supabase email sign-in, sign-up, and password reset
- `WheelixFlutter/config/supabase.example.json` - Flutter public-client configuration template

- `Wheelix/app/_layout.tsx` - root providers, route stack, loading skeleton, and persistent navigation
- `Wheelix/app/home.tsx` - customer home and discovery
- `Wheelix/app/services.tsx` - service search, sorting, and grid/list UI
- `Wheelix/app/map.tsx` - map and nearby-provider prototype
- `Wheelix/app/cart.tsx` - cart/order experience
- `Wheelix/app/order.tsx` - appointment and payment-selection prototype
- `Wheelix/app/profile.tsx` - customer preferences and account UI
- `Wheelix/app/ShopUI/homeShop.tsx` - shop operations dashboard
- `Wheelix/context/FavoritesContext.tsx` - in-memory favorites state
- `Wheelix/lib/supabase.ts` - mobile Supabase configuration

### Admin

- `AdminWeb/src/App.tsx` - Supabase session restore and admin-role guard
- `AdminWeb/src/AdminSys.tsx` - admin navigation and live-data actions
- `AdminWeb/src/AdminSysLog.tsx` - Supabase sign-in screen
- `AdminWeb/src/adminData.ts` - admin queries and RPC calls
- `AdminWeb/src/models.ts` - admin data types
- `AdminWeb/src/pages/` - dashboard, shop, service, user, and audit views
- `AdminWeb/src/supabase.ts` - admin Supabase configuration

## Product documentation

- `Wheelix/docs/wheelix-architecture.md` - current-state architecture, target architecture, security requirements, delivery phases, and open decisions
- `Wheelix/docs/wheelix-epics-user-stories.md` - product backlog with acceptance criteria and prototype status

The PDF versions of both documents are stored alongside them.

## Recommended production architecture

A practical first production version is a modular monolith or Supabase-backed backend exposing the following domain areas:

- User identity and role-based authorization
- Customer profiles
- Shop profiles and branch locations
- Service catalogues
- Search, ratings, reviews, and favorites
- Branch schedules and availability
- Atomic booking reservations
- Cancellation and booking status workflows
- Payment-provider references and receipts
- Shop queue and employee operations
- Notifications
- Audit records and moderation
- Object storage for shop and profile images

Before launch, product owners should confirm:

- Launch geography and supported language/RTL requirements
- Customer and provider roles
- Shop verification and approval policy
- Available payment methods
- Service duration and capacity rules
- Cancellation and refund policies
- Data retention and privacy rules
- Notification channels
- Supported operating systems and app-store requirements

## Security and quality notes

- Do not use the prototype card input for real payment details.
- Move identity, shop approval, booking, and role checks to an authorized server or database policies.
- Prevent double-booking with atomic database transactions or reservations.
- Never store raw card numbers or CVV values.
- Protect Supabase keys and use environment-specific configuration.
- Add loading, empty, offline, validation, and recoverable error states for all data-backed flows.
- Include accessibility labels, readable contrast, and localized/RTL-ready presentation.

## Development conventions

- Mobile routes use Expo Router file-based routing; add new screens under `Wheelix/app/`.
- Shared mobile UI belongs in `Wheelix/components/`.
- Shared mobile state can use `Wheelix/context/`.
- Admin pages belong under `AdminWeb/src/pages/`.
- Demo data belongs in `mockData.ts` or equivalent until replaced by an API/data layer.
