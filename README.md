# Fire Guard

Fire Guard is a Next.js App Router application with a public landing page, a configurable sign-in entry point, and a browser-based administrator console for fire monitoring and emergency dispatch simulations.

## Run locally

Install dependencies with `npm ci`, copy `.env.example` to `.env.local`, and set `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` for registration maps. Enable Maps JavaScript API, Places API (New), and Geocoding API for that key. Set `NEXT_PUBLIC_GEOAPIFY_API_KEY` to use the dark MapLibre basemap on the dashboard and Live Monitoring; those views can also use OpenStreetMap tiles. Run `npm run dev` and open `http://localhost:3000/administrator/dashboard` for the simulation.

## Routes

| Entry | URL |
| --- | --- |
| Public landing page | `/` |
| Sign-in | `/sign-in` |
| Administrator entry | `/administrator` redirects to `/administrator/dashboard` |
| Dashboard | `/administrator/dashboard` |
| Live Monitoring & Map | `/administrator/live-monitoring-map` |
| Dispatch Management | `/administrator/dispatch-management` |
| Establishment Owners | `/administrator/establishment-owners` |
| Registered Establishments | `/administrator/establishment-owners/[ownerId]` with optional `?establishment=<id>` |
| Control Panels | `/administrator/control-panels` |
| Fire Responders & Officers | `/administrator/fire-responders` |
| Incidents & Reports | `/administrator/incidents-reports` |
| Reports & Analytics | `/administrator/reports-analytics` |
| Audit Logs | `/administrator/audit-logs` |
| Notifications | `/administrator/notifications` |
| Settings | `/administrator/settings` |
| Profile | `/administrator/profile` |

The two legacy role-specific sign-in URLs still redirect to `/sign-in`. The configured legacy administrator provider can be opened from `/sign-in`; the working tree already had the `/administrator-access` page deleted before this refactor.

## Architecture

- **Routes and layout.** `src/app` defines URLs and metadata. The public and auth route groups organize files without changing their URLs. The nested administrator layout owns the persistent sidebar, header, overlays, and simulation controller. Module-local controls reset when switching routes, matching the previous console, while the shared simulation and reporting year remain available.
- **Features.** Each administrator module owns its view and the components, services, types, and fixtures specific to its domain. Dispatch, monitoring, and the dashboard reuse the incident queue. The dashboard and Live Monitoring reuse the same lazy MapLibre component. Chart modules load with the Dashboard and Reports routes that use them.
- **Simulation and UI.** `src/store` handles browser persistence and composes the incident and device reducers. `src/providers` exposes shared selectors and actions to route views. `src/components` contains shared layout, charts, forms, tables, dialogs, and UI primitives. The relocated stylesheets retain their original rules and responsive breakpoints.
- **Integrations.** Auth configuration stays in the server graph. Hosted sign-in and the optional form POST target are deployment settings. MapLibre displays the monitoring maps, and Google Maps provides the registration maps and location search. Geoapify can provide the MapLibre basemap and fallback address lookups. OSRM provides road routing and cancels requests when their inputs change or the map closes. Device telemetry, fire events, and dispatch records are local simulation data. This checkout has no authentication backend, database, MQTT connection, or physical device interface.

## Establishment registration

The **Establishment Owners** directory groups the current registry by owner and links to each owner's registered establishments. Owner details show only the selected site's floor plans, devices, and incident history, with a Philippine-time date filter. Registration and device management open in modals rather than a separate registration page. The add action on a registered owner's page opens a dedicated three-step modal with Establishment Information, Establishment Location, and Confirmation. Legacy owners are linked to the registry when an establishment is added from their page, so their existing sites remain grouped under the same owner. Adding a new owner from the directory uses a separate full registration modal. Legacy establishment links redirect through the owner directory to the corresponding record. The directory uses the earliest associated establishment registration for the date because the existing owner records have no separate creation timestamp.

In the administrator console, select **Add Establishment Owner** to open the registration modal for a new owner. Step 4 captures the account username, prefilled from the owner's last name, and requires matching password and re-entered password values. The local registry checks but does not save passwords or provision sign-in accounts. For an existing owner, open their page and use **Add New Establishment**. Configure floors, monitored rooms, and devices after saving through **Manage Devices**. The confirmation screen links to the saved establishment record. The location picker uses Google Places for search and Google Geocoding for address lookup, with Geoapify as an optional fallback. Local registry search and manual coordinates work independently of online address lookup.

Owner and establishment addresses use province, city or municipality, and barangay dropdowns from the [PSA Philippine Standard Geographic Code, third quarter of 2026](https://psa.gov.ph/classification/psgc/node/1684084314). The app bundles a compact adaptation of the [public October 2026 snapshot](https://github.com/bendlikeabamboo/barangay-data-repository/tree/main/2026-10-12). Metro Manila and independent cities are grouped under region-level options in the first dropdown. The dataset’s MIT notice is included next to the JSON.

Use **Manage Devices** on a registry record or **Manage assignments** in a device drawer to configure floors and device placements. These changes preserve the saved owner, address, and establishment details. The Control Panels inventory lists the registered simulation hardware available for assignment. New assignments are pending commissioning, and commissioning records do not change connectivity. Existing legacy assignments are preserved. A panel from another registered site can be moved through the explicit reassignment flow when the source has no active incident.

This checkout stores registration records, relationships, audit entries, and floor plans in browser simulation storage. Floor plans support JPG, JPEG, PNG, WEBP, and PDF up to 1 MB per file and 2 MB across the browser registry, subject to browser storage limits. Use demonstration information and files. Role checks in this checkout use the local console profile. Owner records are registry contacts, and protected accounts, invitations, private file storage, device event ingestion, and server-side authorization require backend integration.

## Project tree

The tree lists project files and the optional local settings file. Dependency, Git, and build internals are omitted. `next-env.d.ts`, TypeScript build info, and the MapLibre worker files in `public/` are generated.

```text
fire-guard/
├── public/
│   ├── images/
│   │   ├── establishment.webp
│   │   └── Fire-Guard-Logo.webp
│   ├── file.svg
│   ├── globe.svg
│   ├── next.svg
│   ├── vercel.svg
│   └── window.svg
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── sign-in/
│   │   │       └── page.tsx
│   │   ├── (public)/
│   │   │   └── page.tsx
│   │   ├── administrator/
│   │   │   ├── audit-logs/
│   │   │   │   └── page.tsx
│   │   │   ├── control-panels/
│   │   │   │   └── page.tsx
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx
│   │   │   ├── dispatch-management/
│   │   │   │   └── page.tsx
│   │   │   ├── establishment-owners/
│   │   │   │   ├── [ownerId]/
│   │   │   │   │   ├── loading.tsx
│   │   │   │   │   ├── not-found.tsx
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── loading.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── fire-responders/
│   │   │   │   └── page.tsx
│   │   │   ├── incidents-reports/
│   │   │   │   └── page.tsx
│   │   │   ├── live-monitoring-map/
│   │   │   │   └── page.tsx
│   │   │   ├── notifications/
│   │   │   │   └── page.tsx
│   │   │   ├── profile/
│   │   │   │   └── page.tsx
│   │   │   ├── reports-analytics/
│   │   │   │   └── page.tsx
│   │   │   ├── settings/
│   │   │   │   └── page.tsx
│   │   │   └── layout.tsx
│   │   ├── fonts/
│   │   │   └── geist-latin.woff2
│   │   ├── favicon.ico
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── opengraph-image.png
│   ├── components/
│   │   ├── charts/
│   │   │   ├── chart-shared.tsx
│   │   │   ├── charts.module.css
│   │   │   ├── device-health-chart.tsx
│   │   │   ├── monthly-incidents-chart.tsx
│   │   │   └── response-time-chart.tsx
│   │   ├── forms/
│   │   │   └── form-controls.tsx
│   │   ├── layout/
│   │   │   ├── admin-client.tsx
│   │   │   ├── admin-header.tsx
│   │   │   ├── admin-layout.tsx
│   │   │   ├── admin-sidebar.tsx
│   │   │   ├── notification-trigger.tsx
│   │   │   ├── sidebar-navigation.tsx
│   │   │   ├── use-sidebar-collapsed.ts
│   │   │   └── user-dropdown.tsx
│   │   ├── modals/
│   │   │   ├── confirm-dialog.tsx
│   │   │   ├── detail-modal.module.css
│   │   │   └── detail-modal.tsx
│   │   ├── shared/
│   │   │   ├── brand.tsx
│   │   │   └── toast-viewport.tsx
│   │   ├── tables/
│   │   │   └── pagination.tsx
│   │   └── ui/
│   │       ├── admin-ui.tsx
│   │       └── tone.ts
│   ├── config/
│   │   └── admin-navigation.ts
│   ├── features/
│   │   ├── audit-logs/
│   │   │   ├── components/
│   │   │   │   └── audit-log-table.tsx
│   │   │   ├── data/
│   │   │   │   └── mock-activities.ts
│   │   │   ├── services/
│   │   │   │   └── activity.ts
│   │   │   ├── utils/
│   │   │   │   └── activity-display.ts
│   │   │   ├── audit-logs-view.tsx
│   │   │   └── types.ts
│   │   ├── auth/
│   │   │   ├── components/
│   │   │   │   └── sign-in-form.tsx
│   │   │   ├── config/
│   │   │   │   └── sign-in.ts
│   │   │   ├── sign-in-view.tsx
│   │   │   └── sign-in.module.css
│   │   ├── control-panels/
│   │   │   ├── components/
│   │   │   │   └── device-detail-drawer.tsx
│   │   │   ├── data/
│   │   │   │   ├── demo-inventory.ts
│   │   │   │   ├── mock-devices.ts
│   │   │   │   └── mock-telemetry.ts
│   │   │   ├── services/
│   │   │   │   ├── device-simulation.ts
│   │   │   │   └── devices.ts
│   │   │   ├── utils/
│   │   │   │   └── device-display.ts
│   │   │   ├── control-panels-view.tsx
│   │   │   └── types.ts
│   │   ├── dashboard/
│   │   │   ├── components/
│   │   │   │   ├── activity-feed.tsx
│   │   │   │   ├── infrastructure-health.tsx
│   │   │   │   ├── responder-summary.tsx
│   │   │   │   └── summary-card-button.tsx
│   │   │   ├── services/
│   │   │   │   └── overview.ts
│   │   │   ├── overview-view.tsx
│   │   │   └── types.ts
│   │   ├── dispatch-management/
│   │   │   ├── components/
│   │   │   │   ├── dispatch-assignments.tsx
│   │   │   │   └── responder-assignment-dialog.tsx
│   │   │   ├── services/
│   │   │   │   └── dispatch.ts
│   │   │   ├── dispatch-view.tsx
│   │   │   └── types.ts
│   │   ├── establishment-owners/
│   │   │   ├── components/
│   │   │   │   ├── owners/
│   │   │   │   │   └── owners-table.tsx
│   │   │   │   ├── registered-establishments/
│   │   │   │   │   ├── establishment-equipment.tsx
│   │   │   │   │   ├── establishment-record.tsx
│   │   │   │   │   ├── establishment-tabs.tsx
│   │   │   │   │   ├── floor-inventory.tsx
│   │   │   │   │   ├── incident-history.tsx
│   │   │   │   │   └── location-map.tsx
│   │   │   │   └── owner-ui.tsx
│   │   │   ├── services/
│   │   │   │   ├── establishment-details.ts
│   │   │   │   └── owners.ts
│   │   │   ├── establishment-owners-view.tsx
│   │   │   ├── establishment-owners.module.css
│   │   │   ├── navigation.ts
│   │   │   └── registered-establishments-view.tsx
│   │   ├── establishments/
│   │   │   ├── components/
│   │   │   │   ├── add-establishment/
│   │   │   │   │   ├── steps/
│   │   │   │   │   │   ├── account-information.tsx
│   │   │   │   │   │   ├── building-device-configuration.tsx
│   │   │   │   │   │   ├── confirmation.tsx
│   │   │   │   │   │   ├── establishment-information.tsx
│   │   │   │   │   │   └── owner-information.tsx
│   │   │   │   │   ├── add-establishment-modal.tsx
│   │   │   │   │   ├── registration-fields.tsx
│   │   │   │   │   ├── registration-footer.tsx
│   │   │   │   │   ├── registration-header.tsx
│   │   │   │   │   ├── registration-stepper.tsx
│   │   │   │   │   ├── registration-success.tsx
│   │   │   │   │   └── registration.module.css
│   │   │   │   ├── building/
│   │   │   │   │   ├── floor-configuration.tsx
│   │   │   │   │   ├── floor-plan-preview.tsx
│   │   │   │   │   └── floor-plan-upload.tsx
│   │   │   │   ├── devices/
│   │   │   │   │   ├── configuration-summary.tsx
│   │   │   │   │   └── device-assignment.tsx
│   │   │   │   ├── location/
│   │   │   │   │   ├── location-picker.tsx
│   │   │   │   │   └── registration-map.tsx
│   │   │   │   └── registry-monitoring-controls.tsx
│   │   │   ├── data/
│   │   │   │   ├── mock-establishments.ts
│   │   │   │   ├── philippine-addresses.json
│   │   │   │   └── philippine-addresses.LICENSE
│   │   │   ├── hooks/
│   │   │   │   └── use-establishment-registration.ts
│   │   │   ├── schemas/
│   │   │   │   └── registration-schema.ts
│   │   │   ├── services/
│   │   │   │   ├── establishments.ts
│   │   │   │   ├── floor-plans.ts
│   │   │   │   ├── geocoding.ts
│   │   │   │   ├── monitoring-status.ts
│   │   │   │   ├── registration-inventory.ts
│   │   │   │   └── registration.ts
│   │   │   ├── utils/
│   │   │   │   ├── philippine-address.ts
│   │   │   │   └── registration-draft.ts
│   │   │   ├── registration-options.ts
│   │   │   ├── registration-types.ts
│   │   │   └── types.ts
│   │   ├── fire-responders/
│   │   │   ├── components/
│   │   │   │   └── responder-table.tsx
│   │   │   ├── data/
│   │   │   │   └── mock-responders.ts
│   │   │   ├── services/
│   │   │   │   ├── permissions.ts
│   │   │   │   └── responders.ts
│   │   │   ├── utils/
│   │   │   │   └── responder-display.ts
│   │   │   ├── responders-view.tsx
│   │   │   └── types.ts
│   │   ├── incidents-reports/
│   │   │   ├── components/
│   │   │   │   ├── incident-drawer.tsx
│   │   │   │   └── incident-queue.tsx
│   │   │   ├── data/
│   │   │   │   └── mock-incidents.ts
│   │   │   ├── services/
│   │   │   │   ├── incident-simulation.ts
│   │   │   │   ├── incidents.ts
│   │   │   │   └── registered-detection.ts
│   │   │   ├── utils/
│   │   │   │   └── incident-display.ts
│   │   │   ├── incidents-view.tsx
│   │   │   └── types.ts
│   │   ├── landing/
│   │   │   ├── components/
│   │   │   │   ├── explorers.tsx
│   │   │   │   ├── hero-model.tsx
│   │   │   │   ├── miniature.tsx
│   │   │   │   ├── navigation.tsx
│   │   │   │   └── workflow.tsx
│   │   │   ├── content.ts
│   │   │   └── landing-view.tsx
│   │   ├── live-monitoring-map/
│   │   │   ├── components/
│   │   │   │   ├── map-filters.tsx
│   │   │   │   ├── map-marker-details.tsx
│   │   │   │   ├── map-panel.tsx
│   │   │   │   ├── monitoring-map.module.css
│   │   │   │   ├── monitoring-map.tsx
│   │   │   │   └── route-recommendations.tsx
│   │   │   ├── hooks/
│   │   │   │   └── use-road-route.ts
│   │   │   ├── services/
│   │   │   │   ├── map-markers.ts
│   │   │   │   └── road-routing.ts
│   │   │   ├── utils/
│   │   │   │   └── map-utils.ts
│   │   │   ├── live-monitoring-view.tsx
│   │   │   └── types.ts
│   │   ├── notifications/
│   │   │   ├── components/
│   │   │   │   └── notifications-drawer.tsx
│   │   │   ├── data/
│   │   │   │   └── mock-notifications.ts
│   │   │   ├── services/
│   │   │   │   └── notifications.ts
│   │   │   ├── notifications-view.tsx
│   │   │   └── types.ts
│   │   ├── profile/
│   │   │   ├── components/
│   │   │   │   └── profile-form.tsx
│   │   │   ├── validation/
│   │   │   │   └── profile.ts
│   │   │   ├── profile-view.tsx
│   │   │   └── types.ts
│   │   ├── reports-analytics/
│   │   │   ├── components/
│   │   │   │   ├── device-connectivity-chart.tsx
│   │   │   │   ├── incident-comparison-chart.tsx
│   │   │   │   └── incident-status-chart.tsx
│   │   │   ├── hooks/
│   │   │   │   └── use-annual-analytics.ts
│   │   │   ├── services/
│   │   │   │   └── analytics.ts
│   │   │   ├── analytics-view.tsx
│   │   │   └── types.ts
│   │   └── settings/
│   │       ├── components/
│   │       │   └── notification-preferences.tsx
│   │       ├── settings-view.tsx
│   │       └── types.ts
│   ├── hooks/
│   │   ├── use-click-outside.ts
│   │   ├── use-fullscreen.ts
│   │   ├── use-now.ts
│   │   └── use-toast-queue.ts
│   ├── providers/
│   │   ├── admin-actions.ts
│   │   └── admin-context.ts
│   ├── services/
│   │   └── maps/
│   │       └── basemap.ts
│   ├── store/
│   │   ├── data/
│   │   │   ├── mock-admin.ts
│   │   │   └── mock-dashboard.ts
│   │   ├── simulation-action.ts
│   │   ├── simulation-reducer.ts
│   │   ├── simulation-storage.ts
│   │   ├── types.ts
│   │   └── use-simulation.ts
│   ├── styles/
│   │   └── admin.module.css
│   └── utils/
│       ├── admin-format.ts
│       ├── initials.ts
│       └── prepend.ts
├── .env.example
├── .env.local
├── .gitignore
├── AGENTS.md
├── eslint.config.mjs
├── next-env.d.ts
├── next.config.ts
├── package-lock.json
├── package.json
├── README.md
├── tsconfig.json
└── tsconfig.tsbuildinfo
```

## File changes

Paths in the destination column are relative to `src/` unless a repository-root file is named.

| Previous files | Current location or change |
| --- | --- |
| `app/layout.tsx`, `app/globals.css`, `app/fonts/geist-latin.woff2`, `app/favicon.ico`, `app/opengraph-image.png` | Same paths under `src/app/` |
| `app/page.tsx` | `features/landing/landing-view.tsx` and the route in `app/(public)/page.tsx` |
| `app/sign-in/page.tsx`, `sign-in-form.tsx`, `sign-in.module.css` | `app/(auth)/sign-in/page.tsx` and the view, form, and styles in `features/auth/` |
| `app/administrator/page.tsx` | Redirect in `next.config.ts` |
| `app/administrator/dashboard/page.tsx` | `app/administrator/dashboard/page.tsx` |
| `app/{establishment-owner,fire-responder}/.gitkeep` | Removed the empty placeholders. Their sign-in redirects are defined in `next.config.ts`. |
| `components/dashboard/{admin-dashboard,dashboard-client,dashboard-header,dashboard-sidebar}.tsx` | `components/layout/` contains the new shared admin client, layout, header, sidebar, grouped navigation, notification trigger, and profile dropdown. |
| `components/dashboard/{dashboard-ui.tsx,tone.ts,dashboard.module.css}` | `components/ui/{admin-ui.tsx,tone.ts}`, `components/forms/form-controls.tsx`, `components/tables/pagination.tsx`, and `styles/admin.module.css` |
| `components/dashboard/overview-view.tsx` | `features/dashboard/` with summary card, infrastructure health, responder summary, and activity feed components |
| `components/dashboard/{live-monitoring-view,map-panel}.tsx`, `components/maps/*` | `features/live-monitoring-map/` with map filters, marker details, route recommendations, and the road-routing hook |
| `components/dashboard/dispatch-view.tsx` | `features/dispatch-management/` with dispatch assignments and responder assignment dialog |
| `components/dashboard/establishments-view.tsx` | `features/establishments/` with the establishment drawer |
| `components/dashboard/control-panels-view.tsx` | `features/control-panels/` with the device detail drawer |
| `components/dashboard/responders-view.tsx` | `features/fire-responders/` with the responder table |
| `components/dashboard/{incident-view,incidents-view}.tsx` | `features/incidents-reports/` with the incident queue and drawer |
| `components/dashboard/analytics-view.tsx` | `features/reports-analytics/` with annual analytics hook |
| `components/dashboard/audit-logs-view.tsx` | `features/audit-logs/` with the audit log table |
| `components/dashboard/settings-view.tsx` | `features/settings/` with notification preferences |
| `components/dashboard/profile-view.tsx` | `features/profile/` with the profile form and existing validation |
| `components/dashboard/dialogs.tsx` | Assignment dialog in Dispatch, drawer and new route view in Notifications, shared confirmation dialog and toast viewport. Removed the unused signed-out notice. |
| `components/dashboard/actions.ts`, `hooks/use-dashboard.ts` | `providers/admin-actions.ts`, `providers/admin-context.ts`, `store/`, the incident and device simulation services, activity and notification services, and the toast hook |
| `components/charts/*` | Shared chart components and CSS in `components/charts/`; charts used only in Reports in `features/reports-analytics/components/` |
| `components/landing/*` | Brand in `components/shared/`, sign-in config in `features/auth/config/`, and landing components and content in `features/landing/` |
| `hooks/{use-click-outside,use-fullscreen,use-now}.ts`, `hooks/use-sidebar-collapsed.ts` | Shared hooks in `hooks/`; sidebar state in `components/layout/use-sidebar-collapsed.ts` |
| `lib/{dashboard-navigation,dashboard-utils,map-utils,permissions}.ts` | `config/admin-navigation.ts`, `utils/admin-format.ts`, Live Monitoring map utilities, and responder permissions |
| `services/dashboard.service.ts` | Overview, establishment runtime, incident, devices, responders, and dispatch selectors in their respective features |
| `services/{analytics,device,incident,map}.service.ts` | Analytics, Control Panels, Incidents, and Live Monitoring feature services. Live Monitoring separates marker generation from OSRM requests. |
| `data/mock-*.ts`, `types/*.ts` | Feature-specific fixtures and types. The composite state and simulation seeds are in `store/`. Profile, preferences, dispatch assignments, and summary cards have feature-owned types. |
| Repository configuration | `tsconfig.json` points `@/*` to `src/*`, `next.config.ts` handles the administrator redirect, and `.env.example` documents the sign-in and map provider settings. |

New App Router files include the shared administrator layout and 11 module pages alongside the relocated dashboard page. Supporting files added by the refactor are listed in the tree above.

## Verification

| Check | Result |
| --- | --- |
| `npm run lint -- --max-warnings 0` | Passed |
| `tsc --noEmit --incremental false` | Passed |
| `npm run build` | Passed with Next.js 16.5.0 |
| `npm test --if-present` | The repository has no test script |
| Production browser smoke checks | All 12 module pages loaded. Checks covered desktop and mobile navigation, charts, map filters and routing, dispatch, simulated telemetry, notifications, audit logs, record drawers, profile and settings, local persistence, and sign-in and sign-out UI. |
| Establishment registration and editing | Browser checks covered the registration steps, Geoapify search and pin dragging, owner reuse, image and PDF handling, device placement, duplicate channels, save failure and retry, record editing, permissions, and desktop, tablet, and mobile layouts. Data-level checks covered protected reassignment, audit records, and detector localization. |
| Refactor regression checks | Compared 11 existing views against the original browser layout and matched all five stylesheets. Compared 18 simulation reducer transitions and the derived selectors, checked existing stored data, and resolved all project imports without dependency cycles. |

The production browser received HTTP 200 responses from the observed map style and tile requests, and OSRM returned route options. A configured authentication backend is required to verify credential submission, session creation, and server-enforced access.
