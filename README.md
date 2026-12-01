# AKWANTU editable source handoff

Prepared November 19, 2026 (America/New_York). Prototype version 1.
Original source revision: `6c854d93b63789a0390daf4835ea679cdeb3de57`.

## Run and edit

1. Extract this ZIP and open a terminal in `source/`.
2. With Python 3 installed, run `python -m http.server 8000 --bind 127.0.0.1 --directory dist`.
3. Open http://127.0.0.1:8000 in a modern browser. Stop the server with Ctrl+C.

Alternatively open `source/dist/index.html` directly; a local HTTP server gives more predictable browser storage behavior.
Edit `source/dist/index.html`: it contains the original readable HTML, CSS, JavaScript, sample data, inline icons and vehicle illustrations.
Despite its directory name, `dist/index.html` is the editable authoring file for this buildless project, not a compiled bundle or scrape.

## Setup, build and tests

No npm install, package manifest, lockfile, build tool, environment variables or API keys are required. None exist in the original tracked source.
The static application is ready to serve; there is no compilation/build command.
For the existing functional tests, install Node.js (verified with v22.17.0), enter `source/`, and run `node verify.cjs`.
`node --check check-script.cjs` checks the retained JavaScript syntax snapshot. The executable application remains `dist/index.html`.
Do not edit the snapshot as a substitute for editing the application.

## Included functionality

Event browsing and search; accommodation filters and sorting; independent transport searches and bookings;
listing details; saved items; simulated traveller accounts, MoMo/card payments, provider confirmation and refunds;
booking management; personal itinerary add/edit/delete; receipts, notifications, simulated support and browser-local persistence.
Inventory contains 3 illustrative events, 4 stays and 3 vehicles. See the original `source/README.md` for full boundaries and launch decisions.

## Prototype limitations

This is a review prototype, not a production booking service. Listings, providers, prices, policies, distances and availability are fictional.
Authentication, payments, reservations, provider approvals, driver assignment, support and notifications are simulations.
No production backend/API, secure identity, payment integration, maps, geocoding, tracking, email/SMS delivery or operational support is connected.
Browser-local profiles are not authentication or access control; use fictional details only.

Google Fonts and Unsplash photos are external URL dependencies, not bundled binary assets; internet access is needed for their original appearance.
All original local application assets are included as inline SVG/data URLs and source markup. No local public/assets directory is missing.
External image availability and content rights have not been revalidated for production.

## November 11 feedback

No requested enhancements were implemented in preparing this archive. `IMPLEMENTATION_STATUS.md` maps each requirement to evidence.
The requested card removal, catalogue expansion, itinerary redesign, navigation changes, backend authentication and welcome-pin removal remain outstanding.
Existing outline icons, demo labelling, itinerary controls and the simulated frontend sign-in/resume flow predate that feedback.
The banner instruction is to remove ONLY its location-pin icon and retain the text, image and layout; the contradictory final image caption is flagged in the status table.

## Contents and provenance

- `source/`: all six original tracked files, byte-for-byte at the published source commit, including original README and hosting manifest.
- `reference/Akwantu_Developer_Handoff.docx`: Serwaa's November 11 comparison brief, not website source.
- `SOURCE_REVISION.json`: Sites identity, saved version and source hashes.
- `IMPLEMENTATION_STATUS.md`: feedback status and source evidence.
- `VERIFICATION.txt`: exact checks and limitations.
- `MANIFEST.sha256`: checksums for every other packaged file.

The checkout belongs to the Sites source project, not the surrounding agent-lab repository. Its commit exactly matches the Sites version 1 record.
The original local deployment archive also contains byte-identical application HTML. No page scrape or recreated implementation was used.
Git metadata, credentials, runtime/browser data, node_modules and caches are excluded. The original nonsecret hosting manifest is retained for provenance;
running locally does not require Sites access. Deployment requires separate authorization from the site owner.
