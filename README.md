# Wheelix Project Overview

Wheelix is a car-service marketplace for drivers and service providers. The repository contains a Flutter customer app, the original Expo/React Native mobile client, a React/Vite web administration panel, Supabase database scripts, and product architecture and backlog documents.

The Flutter app provides cross-platform customer discovery, Supabase authentication, account-synced service favorites, catalogue browsing, and atomic booking requests. AdminWeb remains a separate Vite client. The Expo app is retained during the mobile migration and still contains the original customer and shop prototype flows. Payment processing, operating-hour enforcement, and live maps are not configured.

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

### Mobile application

The current cross-platform customer client is `WheelixFlutter/`. It uses Flutter and `supabase_flutter` for auth, service discovery, and the `create_atomic_booking` RPC. The original Expo app in `Wheelix/` is retained during the migration; its shop operations and older prototype flows have not been ported.

The Flutter client supports Android, iOS, and web. It also runs in a local preview mode without Supabase credentials; live auth and booking require the SQL scripts to be applied and the Supabase settings below.

### Legacy Expo mobile app

Location: `Wheelix/`

This app is retained during the migration. It still includes the original customer and shop prototype flows. The customer-facing app is built with:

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

The mobile app provides:

- Entry, onboarding, login, registration, password recovery, and shop registration flows
- A dark/light themed home screen
- Searchable and sortable service browsing
- Dedicated cleaning, tires, glass, painting, and electrical service screens
- A generated demo map view
- In-memory favorites
- Local cart/order and appointment selection flows
- Customer profile controls
- A persistent bottom navigation bar
- A shop dashboard with local queue, branch, revenue, and demand examples
- Shop employee and registration screens

Main mobile areas:

| Area | Routes |
| --- | --- |
| Customer entry | `/`, `/get-started`, `/login`, `/signup`, `/forgotpass` |
| Onboarding | `/onboarding` |
| Discovery | `/home`, `/services`, `/map`, `/view`, `/favourite` |
| Orders | `/cart`, `/order` |
| Account | `/profile` |
| Service details | `/services/cleaningservice`, `/services/tires`, `/services/glass`, `/services/painting`, `/services/2sh7nly`, `/services/ServiceDirectory` |
| Shop experience | `/ShopUI/loginShop`, `/ShopUI/signShop`, `/ShopUI/confirmShopSign`, `/ShopUI/homeShop`, `/ShopUI/employees` |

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

- Preview login for any email/password
- Platform dashboard metrics
- Pending, approved, rejected, and suspended shop states
- Shop branch and service review
- Service category add, rename, hide/show, and reorder operations
- Customer and staff role changes
- Admin audit log entries

The admin login is intentionally an in-browser preview: it accepts any valid email and password format and does not verify credentials. Its data lives in React state initialized from `src/mockData.ts`; refreshing or restarting clears changes.

## Data and integrations

Both applications contain Supabase client modules, but the prototype's core operations are not fully connected to Supabase or another backend.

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

The browser client is configured in `AdminWeb/src/supabase.ts`; it persists the session in browser storage and refreshes tokens automatically. The current login and page state do not yet call it.

Only use a Supabase publishable key in these client apps; never put a secret/service-role key in client code or any environment file that can be bundled. RLS and server-side policies are the authorization boundary. Restart Expo/Vite after changing environment variables. `@supabase/ssr` and Next.js middleware are not used because these clients are Expo and Vite applications, not a Next.js server-rendered app.

## Supabase database setup

The root-level SQL deliverables are:

- `schema.sql` - tables, constraints, indexes, auth/profile trigger, audit triggers, role-management RPC, and atomic booking RPC
- `rls.sql` - Row-Level Security, policies, and client table/function grants

Apply `schema.sql` first and `rls.sql` second to a new Supabase project using the SQL Editor or your reviewed migration workflow. These scripts assume Supabase's `auth` schema and `anon`/`authenticated` roles. They are initial-install scripts, not idempotent migrations; do not re-run them against an existing installation.

The auth trigger always creates a `customer` profile and ignores any role supplied in signup metadata. Provision the first administrator through a trusted operator-only SQL session after that person has signed up; never expose this bootstrap operation in a client app. Subsequent role changes must use `admin_set_profile_role` as an authenticated admin, which also writes an audit record. A shop owner or employee role must be assigned before creating the corresponding shop or employee membership.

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

AdminWeb currently has preview-only login. Replace it with Supabase Auth sign-in, perform the role check after sign-in and on session changes, and use RLS as the actual enforcement. Admin role updates should call:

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
| Favorites | In-memory React context only |
| Customer/login/signup UI | Implemented with local validation/navigation |
| Password recovery UI | Present; no recovery provider flow |
| Shop registration UI | Implemented; no server persistence |
| Service discovery/filtering | Implemented with local demo data |
| Map | Demo pins/location UI; no live provider catalogue |
| Booking flow | Local date/time/card/cash UI; no atomic reservation |
| Payment | Card/cash UI only; no processor integration |
| Shop dashboard | Local sample queue and metrics |
| Admin authentication | Preview mode; credentials are not verified |
| Admin operations | React state and local demo data |
| Supabase client setup | Present in both applications |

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

- `AdminWeb/src/App.tsx` - preview login/admin shell switch
- `AdminWeb/src/AdminSys.tsx` - navigation and admin state
- `AdminWeb/src/AdminSysLog.tsx` - preview authentication screen
- `AdminWeb/src/mockData.ts` - shops, users, categories, and audit examples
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
