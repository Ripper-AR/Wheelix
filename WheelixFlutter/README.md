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
secret/service-role key in the Flutter app. For a sample catalogue preview,
omit `--dart-define-from-file`; bookings in preview mode are kept in memory for
the current app session and are not sent to a shop.

## Backend

Apply the repository-root `schema.sql` and then `rls.sql` to the Supabase
project. The app reads active services and branches, syncs authenticated
service favorites, and calls `create_atomic_booking` for customer bookings.
Booking authorization and capacity checks are enforced by the database RPC and
RLS. Card selection is recorded as a payment preference only; no payment
processor is configured.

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

From the repository root, build and deploy the Flutter web preview:

```bash
flutter build web
firebase deploy --only hosting --project halty-d2708
```

The root `firebase.json` publishes `WheelixFlutter/build/web`. Deploying the
preview without Supabase values keeps sample bookings in-session only.
