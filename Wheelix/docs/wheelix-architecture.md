# Wheelix Application Architecture

Architecture overview and target design | 3 December 2026

## 1. Purpose and scope
This document describes the current Wheelix mobile application in the repository and a practical target architecture for turning its prototype into a production car-service marketplace. Current-state statements are based on source files and dependencies. Proposed components are recommendations, not existing integrations.

## 2. Product at a glance
Wheelix is an Expo / React Native app with two intended audiences: drivers looking for vehicle services and service providers managing their business. The customer experience includes onboarding, a home discovery screen, service categories, provider browsing, map pins, favorites, a cart / order area, a multi-step appointment flow, and a profile. The shop experience includes provider registration with business locations, service catalogue items, photos, operating breaks, a confirmation screen, and a dashboard with sample queue and business metrics.

## 3. Current implementation
- Client: React Native 0.88, React 19, Expo SDK 58, TypeScript, Expo Router file-based navigation, NativeWind / Tailwind CSS.
- Navigation and composition: app/_layout.tsx wraps the route stack in FavoritesProvider and mounts PersistentBottomNav. Screens live under app/; service detail routes are under app/services/ and shop routes under app/ShopUI/.
- UI and device features: Expo Image Picker, Expo Location, React Native Maps, date/time pickers, SVG, gradients, icons, and animation APIs.
- State: React component state for most screens; FavoritesContext provides in-memory favorites. No API client, server, database, auth SDK, or payment SDK is present in the dependency manifest.
- Data: service listings, provider examples, map markers, appointment availability, saved cards, and shop dashboard metrics are local/demo state or hard-coded examples. Refresh can regenerate demo availability or map data.
- Identity: customer and shop signup/login screens perform client-side validation and navigate locally; they do not authenticate against a server.
- Booking and payment: order screen models date/time selection and card/cash choices locally. It does not create a server booking or charge a payment method.

## 4. Current architecture diagram
Mobile app (Expo Router screens)
  -> shared UI components (bottom navigation, refreshable views)
  -> screen-local React state + FavoritesContext (volatile, in memory)
  -> bundled assets and hard-coded sample data
  -> device APIs where used (location, maps, image picker)

There is currently no remote service boundary. Restarting the app can discard transient state. Displayed metrics and availability should not be treated as live business data.

## 5. Recommended production architecture
1. Mobile client: retain Expo / React Native and file-based routes. Organize features into auth, discovery, providers, booking, account, and shop modules. Add a typed API layer, request/error handling, environment configuration, and secure token storage.
2. Backend API: expose versioned HTTPS endpoints for identity, customer profile, providers, service catalogue, search, availability, bookings, payments, reviews, notifications, and shop operations. Enforce authorization and business rules on the server.
3. Persistent data: relational database for users, shops, branches, services, availability, bookings, and payment references; object storage for profile and shop images. Store card tokens with a payment provider; never store CVV or raw card data.
4. Integrations: map/geocoding provider; payment processor supporting locally available methods; push notification service; email/SMS provider. Keep provider keys on the server where possible.
5. Operations: structured logs, crash reporting, analytics with consent, backups, health checks, and CI/CD for development, staging, and production.

Suggested request path:
Customer or Shop app -> HTTPS API -> identity / booking / shop services -> database and object storage
                                               -> payment, maps, push, email providers

A modular monolith is a reasonable first backend deployment. Split services only when scale or team ownership justifies it.

## 6. Main domain records (proposed)
- User: id, role, name, email, phone, status, createdAt.
- Shop: id, ownerUserId, displayName, verificationStatus.
- Branch: id, shopId, address, coordinates, hours, service area.
- Service: id, branchId, category, name, description, duration, price, active.
- Availability: branchId, serviceId, startAt, endAt, capacity / remaining slots.
- Booking: id, customerId, branchId, serviceId, startAt, status, quotedPrice, paymentStatus.
- PaymentReference: bookingId, provider, token/reference, status; no raw card number or CVV.
- Favorite: customerId, branchId; Review: customerId, bookingId, rating, text.

## 7. Security and quality requirements
- Require server-side authentication and role checks for every protected operation; apply shop ownership checks to branch, service, and booking changes.
- Validate input on client and server. Prevent double booking with a transaction or atomic slot reservation.
- Use TLS, least-privilege secrets, secure credential storage, rate limits, audit events for sensitive actions, and redacted logs.
- Obtain location and photo permissions only when needed; provide a usable path when permission is denied. Minimize retention of personal data.
- Treat payment processing as a payment-provider integration. The client should receive only safe tokens / references and clear success or failure status.
- Define accessibility, supported OS versions, localization (including Arabic / RTL readiness), performance, backup, and recovery targets before launch.

## 8. Environments and delivery
Use local development, shared staging, and production environments with separate credentials and data. Configure API base URLs outside source code. CI should install from the lockfile, run type/lint checks, build platform artifacts, and publish only after review. Use staged rollout and monitor crashes, booking conversion, failed reservations, and payment outcomes.

## 9. Implementation roadmap
Phase 1: confirm product rules, roles, service pricing, cancellation policy, markets, and payment options.
Phase 2: implement identity, provider catalogue, branch/location search, and persistence behind API contracts.
Phase 3: implement atomic availability and booking lifecycle, then connect a payment provider and receipts.
Phase 4: implement shop operations, notifications, reviews, moderation, analytics, and operational tooling.
Phase 5: security review, accessibility, localization, load / recovery checks, app-store readiness, and production rollout.

## 10. Assumptions and open decisions
This is a mobile-first marketplace concept; no web backend source was found in this repository. Egypt is suggested by Cairo/Giza/Alexandria examples, but launch geography is not confirmed. Payment processor, supported payment methods, identity verification, shop approval, booking cancellation rules, and data retention require product decisions. This document does not claim those integrations exist.
