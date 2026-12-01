# AKWANTU customer prototype

Built from the Accra Travel & Booking Platform developer handoff, version 1.0, 2 November 2026.

Open `dist/index.html` directly in a modern browser, or serve `dist` with any static server. The app is dependency-free. Internet access improves typography and loads illustrative Unsplash photos; interactions work without a backend.

## Included journeys

- Event discovery and event-to-stay/transport flows with independently chosen dates.
- Manual location search, accommodation filters and distance/price sorting.
- Independent transport booking with passenger-capacity matching and multi-day dates.
- Listing details, demo traveller sign-in, policy review, MoMo/card simulation.
- Final availability failure, payment failure, connection interruption, provider pending/rejection and success scenarios.
- Booking confirmation, in-app receipts, My Trip totals, upcoming/past bookings, cancellation requests, refund transitions and modification requests.
- Saved items, personal itinerary entries, sample driver assignment, trip details for manual sharing, tracking-unavailable state, notifications and demo support cases.
- Browser-local persistence and responsive phone/desktop layouts.

## Prototype boundaries

No real reservations, payments, provider approvals, authentication, OTP, emails, SMS, maps, geocoding, live driver tracking or staffed support. No personal or payment information is needed. All inventory, event dates, provider names, policies, vehicle capacities, rates and distances are fictional sample data. Photos are illustrative and not verified listing photos. Manual destinations are accepted, but matching and distances use the same sample catalogue.

Payment initiation never alone confirms a booking. Pending provider confirmation, refund pending and refunded states remain explicit. Repeat clicks are guarded in the demo. Production webhook idempotency and transactional inventory controls require a server implementation.

## Launch decisions still open

Exact cancellation cutoff; actual provider policies and approval/availability protocol; pricing, taxes and fees; processor and MoMo/card rails; secure email/phone/Google authentication and OTP; map/geocoding/tracking integration; driver contact data; email/SMS delivery; support hours and urgent contact; return-journey packaging; operational provider and backup-partner agreements.

## Suggested production architecture

Responsive React/Next.js frontend; server-side booking APIs; PostgreSQL with transactional inventory holds; managed authentication; hosted processor checkout and signed, idempotent webhooks; provider adapters or an approved operations workflow; background reconciliation and notifications; audited support actions; map/tracking adapters when provider capability is verified.

Core entities: customer, event, favourite, listing/provider, rate/availability, vehicle, driver assignment, service, booking, immutable quote/policy snapshot, payment attempt, refund, change/cancellation request, itinerary entry, notification and support case. Accommodation and transport remain separate bookings and payments under one traveller account.

Suggested milestones: (1) signed-off provider/payment/policy decisions, (2) search and secure identity, (3) inventory holds and provider confirmations, (4) payments and reconciliation, (5) trip management and support, (6) accessibility/security/resilience validation and launch acceptance.
