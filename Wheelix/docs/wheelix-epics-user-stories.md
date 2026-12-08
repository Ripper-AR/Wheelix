# Wheelix Epics and User Stories

Product backlog draft | 3 December 2026

## How to read this backlog
Stories describe the intended product. The repository currently contains UI prototypes and local demo behavior; a story that depends on a server, real availability, identity, notification delivery, or payment processing is a production requirement unless explicitly labeled prototype. Priorities: P0 launch foundation, P1 core marketplace, P2 growth / operations. Acceptance criteria are observable outcomes, not implementation prescriptions.

## Epic 1 - Customer identity and onboarding (P0)
### US-1.1 Create a customer account
As a driver, I want to register with my name and contact details so I can manage bookings.
Acceptance criteria: required fields are validated; email/phone format is checked; duplicate identity is reported safely; successful registration persists a customer account and starts an authenticated session; errors preserve safe form input.
Status: signup form and local validation exist; account creation is not connected to identity service.

### US-1.2 Sign in and sign out
As a returning driver, I want to securely access my account and end my session.
Acceptance criteria: valid credentials create a session; invalid credentials show a non-sensitive message; protected screens require authentication; sign out clears local credentials and returns to the entry route.
Status: login form navigates locally after non-empty validation; authentication is not implemented.

### US-1.3 Recover account access
As a driver who cannot sign in, I want to recover access through a verified channel.
Acceptance criteria: the user can request a time-limited recovery link/code; responses do not reveal whether an account exists; expired or used codes are rejected; completion allows a secure credential reset.
Status: recovery screen is present, but no recovery service is connected.

## Epic 2 - Discover services and providers (P1)
### US-2.1 Browse service categories
As a driver, I want to browse vehicle-care categories so I can find a relevant service.
Acceptance criteria: categories have clear labels; selecting one shows matching active services; empty and loading states are understandable; category data is sourced from the catalogue.
Status: category and service screens exist with local examples.

### US-2.2 Search, sort, and filter providers
As a driver, I want to search and compare providers by location, rating, and service so I can choose a suitable shop.
Acceptance criteria: search terms filter results; available sort/filter options are visible; result cards show location and rating; no-match state offers a way to clear filters.
Status: UI controls and sample provider data exist; server-backed search is not present.

### US-2.3 View nearby providers on a map
As a driver, I want to see providers near a chosen location so I can judge travel distance.
Acceptance criteria: permission is requested when location is needed; denied permission still allows manual browsing; pins use provider coordinates; selecting a pin reveals provider details; map results match active catalogue entries.
Status: map screen uses generated demo pins; live provider data/geocoding is not connected.

### US-2.4 Save and revisit a favorite shop
As a driver, I want to save shops I like so I can find them again.
Acceptance criteria: favorite state is reflected consistently in discovery and favorites; adding the same shop twice has no duplicate; removing a favorite updates the list; signed-in favorites persist across sessions.
Status: FavoritesContext supports in-memory favorites only.

## Epic 3 - Shop service catalogue (P1)
### US-3.1 Register a shop and its branches
As a shop owner, I want to submit business details and branch locations so customers can discover my business.
Acceptance criteria: required business and contact fields validate; each branch has an address and map coordinate; incomplete submissions can be resumed; submission has a review status; only approved active branches are publicly listed.
Status: multi-step shop registration UI collects details and map picks locally; approval/persistence is absent.

### US-3.2 Publish services and prices
As a shop owner, I want to define services, durations, descriptions, and prices so customers know what they can book.
Acceptance criteria: services can be created, edited, deactivated; invalid price/duration is rejected; each service belongs to a branch/category; customers see only active approved services.
Status: registration flow can manage local service items; no persistent catalogue exists.

### US-3.3 Manage shop profile and photos
As a shop owner, I want to maintain accurate business information and photos so my listing is trustworthy.
Acceptance criteria: authorized owner can update profile and photos; uploads show progress and errors; changes are persisted; rejected/inactive shops are not presented as bookable.
Status: image selection and profile inputs are present in the prototype; upload and review are not implemented.

## Epic 4 - Appointment booking (P0)
### US-4.1 Choose a service and appointment slot
As a driver, I want to select a service, date, and available time so I can schedule vehicle care.
Acceptance criteria: past dates and elapsed times cannot be selected; availability is loaded for the selected branch/service; slot selection reflects duration and capacity; stale availability is revalidated on submission.
Status: date/time interface exists with locally generated booked slots; no shared availability source.

### US-4.2 Confirm a booking without race conditions
As a driver, I want a clear confirmation after reservation so I know the shop has my appointment.
Acceptance criteria: a successful reservation has a unique reference and confirmed time; simultaneous requests cannot overbook capacity; failure explains that the slot is unavailable and offers refresh; confirmation is available in order history.
Status: local multi-step flow reaches a confirmation view; no server booking is made.

### US-4.3 View and manage bookings
As a driver, I want to review upcoming and past appointments so I can plan and track service.
Acceptance criteria: order list shows date, provider, service, and status; details reflect the server's latest state; cancellation follows published policy; history remains available after app restart.
Status: cart/order UI exists with demo/local states; booking records are not persisted.

## Epic 5 - Payment and receipts (P0)
### US-5.1 Select an available payment method
As a driver, I want to choose a supported payment method so I can pay for a booking conveniently.
Acceptance criteria: only enabled market-specific methods are shown; price and fees are disclosed before confirmation; unavailable methods explain why; server confirms the selected method for the booking.
Status: card and cash choices are modeled in the UI only.

### US-5.2 Pay securely and receive a receipt
As a driver, I want payment status and a receipt so I can verify the transaction.
Acceptance criteria: payment is processed by an approved provider; raw card details/CVV are never stored by Wheelix; success, pending, and failure states are distinct; retries do not double charge; a receipt references booking and amount.
Status: card form is local UI state; no payment gateway is configured. Do not use prototype card input for real payments.

## Epic 6 - Shop booking operations (P1)
### US-6.1 See today's bookings and queue
As shop staff, I want a live branch queue so I can coordinate incoming vehicles.
Acceptance criteria: queue is filterable by branch and date; each entry displays customer, service, time, and status; updates reflect authorized changes; metrics derive from real booking data.
Status: dashboard presents sample queue and metrics.

### US-6.2 Update booking progress
As shop staff, I want to update check-in and service status so customers and colleagues know progress.
Acceptance criteria: allowed status transitions are enforced; change records actor and timestamp; customer receives configured notification; completed/cancelled bookings leave active queue.
Status: dashboard is present, but no booking workflow is connected.

### US-6.3 Configure hours, breaks, and capacity
As a shop manager, I want to set branch hours, breaks, and service capacity so customers see bookable slots accurately.
Acceptance criteria: invalid or overlapping schedules are rejected; changes affect future availability; existing confirmed bookings are preserved or explicitly reconciled; timezone is clear.
Status: registration UI collects breaks; schedule-backed capacity calculation is not implemented.

## Epic 7 - Account, preferences, and trust (P2)
### US-7.1 Manage profile and preferences
As a driver, I want to update my profile and preferences so Wheelix reflects my needs.
Acceptance criteria: profile changes persist; notification and appearance settings are saved; unavailable options are not presented as active; account data is protected.
Status: profile UI contains local appearance, notification, and navigation state.

### US-7.2 Rate a completed service
As a driver, I want to review a completed appointment so other drivers can make informed choices.
Acceptance criteria: only eligible completed bookings can be reviewed; rating range and text limits are enforced; user can edit/remove according to policy; aggregate ratings update after moderation rules.
Status: review navigation is visible, but review submission/storage is not implemented.

## Cross-cutting acceptance criteria (P0)
- All forms support validation, loading, success, empty, offline, and recoverable error states.
- Protected customer/shop data is accessible only to the correct identity and role.
- Booking and payment outcomes are auditable and resilient to retries.
- Customer-facing flows work with accessibility labels, readable contrast, and localization-ready strings; confirm Arabic RTL requirements for launch.
- Analytics events avoid sensitive personal/payment data and respect consent requirements.

## Suggested delivery order
1. Agree launch rules: markets, roles, shop approval, prices, cancellation/refund policy, and payment methods.
2. Build account and catalogue APIs; persist shop profiles, branches, services, and favorites.
3. Build availability and atomic reservations, customer booking views, and shop queue/status updates.
4. Integrate payment provider and receipts; then add notifications, reviews, metrics, and support operations.

## Source alignment
Customer routes reviewed: app/login.tsx, app/signup.tsx, app/home.tsx, app/services.tsx, app/services/*, app/map.tsx, app/favourite.tsx, app/cart.tsx, app/order.tsx, app/profile.tsx. Shop routes reviewed: app/ShopUI/signShop.tsx, app/ShopUI/homeShop.tsx, app/ShopUI/employees.tsx. Shared composition/state: app/_layout.tsx, components/PersistentBottomNav.tsx, context/FavoritesContext.tsx. These references describe this repository snapshot and may change as the product evolves.
