# Wheelix Expo App

The Expo Router customer and shop app uses Supabase for authentication, the
marketplace database, Row-Level Security, Storage, and booking RPCs. Firebase
Hosting serves the web export only; Firebase Auth and Firestore are not used.

## Local setup

Use Node.js 22.13 or newer with npm, then install dependencies and configure
the public Supabase client settings:

```powershell
npm ci
Copy-Item .env.example .env.local
```

Set these values in `.env.local`:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Never put a Supabase secret/service-role key in the Expo app. The client
persists sessions with AsyncStorage on native and browser storage on web.

Start the app:

```powershell
npm run web
```

## Supabase setup

From the repository root, apply the database migrations to the linked project:

```powershell
supabase login
supabase link --project-ref jzdlyqffpavlownfxkmx
supabase db push
```

Review the migration plan before confirming. Seed the initial service
categories using `supabase/seed.sql`. Create the first admin through Supabase
Auth, then promote that profile in a trusted SQL Editor session as described
in the root `README.md`. Do not promote roles from this client.

In Supabase Authentication → URL Configuration, allow:

- `https://wheelix-expo.web.app/**`
- `http://localhost:8081/**`
- `wheelix://**`

These are required for email confirmation and password recovery redirects.
Customers can browse and book only after approved shops, active branches, and
active services have been provisioned; do not seed fabricated production
providers.

## Firebase Hosting

Firebase Hosting is configured as a separate site and target so publishing the
Expo app does not replace the Flutter customer site or AdminWeb:

```powershell
npm run export:web
firebase deploy --only hosting:wheelix-expo --project halty-d2708
```

The exported site is `https://wheelix-expo.web.app`. AdminWeb remains at
`https://wheelix.web.app`, and the existing Flutter app remains at
`https://halty-d2708.web.app`.

For EAS native builds, configure `EXPO_PUBLIC_SUPABASE_URL` and
`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the EAS environment used by each
build profile. Keep all secret/service-role keys in trusted server environments
only.
