# Wheelix Flutter App

Cross-platform customer app for discovering car services, saving favorites, and
requesting bookings from Wheelix shops. The existing React/Vite admin panel
remains separate; the original Expo client is retained during migration.

## Run

Install Flutter 3.44 or later and run:

```bash
flutter pub get
flutter run -d edge --dart-define-from-file=config/supabase.local.json
```

Copy `config/supabase.example.json` to `config/supabase.local.json` and fill in
the Supabase URL and publishable key. The local file is git-ignored. Never use a
secret/service-role key in the Flutter app. Debug builds without Supabase
configuration use sample data; preview bookings are kept in memory for the
current app session and are not sent to a shop. Release builds fail closed and
show a launch-unavailable screen unless Supabase is configured. To explicitly
enable sample mode in a release build, use `--dart-define=ALLOW_DEMO_MODE=true`;
do not use that option for a public release.

## Backend

Apply the consolidated migration under `supabase/migrations/` to the Supabase
project. The app reads active services and branches, syncs authenticated
service favorites, and calls `create_atomic_booking` for customer bookings.
Booking authorization and capacity checks are enforced by the database RPC and
RLS. Checkout currently offers cash on arrival only; card processing is not
configured and the app never collects card details.

The Codemagic workflow expects a variable group named `wheelix_supabase` with
`SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. These are client-side values;
never add a Supabase secret/service-role key to this group or to a Flutter
build. Before public launch, apply and verify the SQL scripts, provision
approved shops/services and an administrator, and complete signing, payment,
operating-hours, and shop operations setup.

## Supported targets

- Android (requires the Android SDK)
- iOS (requires macOS and Xcode)
- Web (for example, `flutter run -d edge`)

## Verify

```bash
flutter analyze
flutter test
flutter build web
```

## Firebase Hosting

The Firebase project has separate Hosting sites for the customer and admin
applications. From the repository root, build the Flutter web app with the
ignored local config (URL and publishable key only), then deploy only the
customer Hosting target:

```bash
cd WheelixFlutter
flutter build web --release --dart-define-from-file=config/supabase.local.json
cd ..
firebase deploy --only hosting:wheelix-customer --project halty-d2708
```

`firebase.json` keeps the admin site at `wheelix.web.app` and publishes
`WheelixFlutter/build/web` only to `halty-d2708.web.app`. The ignored local
config is not uploaded; Flutter embeds only the public publishable key in the
client bundle. A release built without Supabase values displays the
launch-unavailable screen rather than sample services or bookings.
