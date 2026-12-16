# ToolsInReach v2 — release and activation guide

This is a self-hosted release candidate, not a claim of a fully deployed commercial service. It preserves the independent 317-tool catalog and adds account, CMS, notification, optional external services, and mobile/offline modules. No website builder is required. The reference inventory remains unverified; this is original source code, not the reference site's backend or exact clone.

## Start locally

```sh
cd ToolsInReach
php -S 127.0.0.1:8080 -t public
```

Open http://127.0.0.1:8080/ . PHP 8.2+ required. Follow the original README's private-directory and server-engine installation steps. File storage is the default; `private/data/` must be writable by the PHP process only, never publicly accessible. Back up the private configuration and data directory. Browser tools work without a database. Server tools remain disabled until you configure worker dependencies and safe isolation. Do not run the PHP development server on the public internet.

## Admin and account configuration

Set `TOOLSHUB_ADMIN_HASH` to a PHP password hash as described in README. No default production admin credentials exist. `/admin.php` handles brand, public base URL and enabled tools. `/manage.php` manages users (block/unblock), blog drafts/published posts, in-account announcements, payment records, and ad identifiers. `/account.php` supports registration, sign-in, sign-out, password change, account deletion and opt-in tool history. It intentionally stores no tool input/output files in account history. It does not verify email ownership or offer email reset, MFA, external sign-on, session revocation across devices, push or email notifications. Add these and privacy/retention policies before public account rollout where needed. In-account progress is recent activity, not a course tracking system.

## Optional MySQL storage

Import `private/schema.sql` into a dedicated MySQL/MariaDB database, enable PHP `pdo_mysql`, and configure the PHP-FPM environment:

```
TOOLSHUB_DSN=mysql:host=127.0.0.1;dbname=tools_hub;charset=utf8mb4
TOOLSHUB_DB_USER=YOUR_RUNTIME_USER
TOOLSHUB_DB_PASSWORD=YOUR_PRIVATE_PASSWORD
```

Never put secrets in the public directory. The adapter uses one transaction-locked JSON state row, not a normalized high-scale schema. It is suitable for low traffic only; migrate to indexed, normalized tables before large deployments. Do not switch from file to MySQL without migrating existing records. For an existing file-backed install, back up `private/data/state.json`, use a maintenance window, and import its validated contents as `app_state.payload` through a parameterized admin-only migration script or database client. The current environment has no MySQL PDO driver, so database integration is syntax-reviewed but not runtime-tested. Site settings remain private JSON.

## Optional integrations

All optional integrations are off by default; no paid subscriptions are required for the core 317 tools.

| Service | Configure | Notes |
|---|---|---|
| Ollama | Install on the same host, bind to loopback, pull a commercially suitable model; set `TOOLSHUB_OLLAMA_MODEL` | Local AI chat for text generation/summarization/rewriting. No model bundled. CPU/GPU and model license matter. |
| PageSpeed | Set `TOOLSHUB_PAGESPEED_KEY` | Live mobile performance score and selected Lighthouse metrics, subject to Google quota. Not a backlink or domain-authority service. |
| Stripe | Set `TOOLSHUB_STRIPE_KEY`, `TOOLSHUB_STRIPE_WEBHOOK`, `TOOLSHUB_SUPPORT_CENTS`, HTTPS public base URL | One-time optional support payment in USD. Configure the endpoint `/webhook.php` for `checkout.session.completed` and `checkout.session.async_payment_succeeded`. Use test credentials and verify real checkout before going live. Requires an eligible merchant account; processing fees apply. No recurring subscription or paid entitlement implemented. |
| Ads | Save approved publisher and slot in management | `ads.php` serves ads.txt; Apache rewrite provided. Add `/ads.txt` routing in Nginx. Live ad scripts intentionally absent pending approved account, consent/CMP and CSP configuration. |
| Location | `/location.php` | Local straight-line distance and opt-in device location; explicit OpenStreetMap link. No embedded map or live routing. |

Use environment variables, not pasted secrets, and restrict optional service access/rate limits. The AI and PageSpeed modules are extra features outside the original 317-count registry. No live API call was made in this development environment. Proprietary SEO metrics, full advanced AI suite and high-quality commercial document conversion require additional providers or implementation; do not present them as available.

## PWA and mobile

The new offline directory has all 216 browser tool definitions and a generic form UI. Service worker precaches static assets only; account/admin/payment pages and CSRF tokens are never cached. The offline catalog is a static snapshot and does not reflect disabled tools or branding changed later by the admin; regenerate it when editing the catalog or policy. Server operations require a connection. First visit online and allow cache installation. Actual service-worker navigation must be verified on HTTPS hosting (the development Chromium blocked localhost navigation). The offline DOM and two processing examples passed tests. Android/iOS source is in `mobile/`, with an Expo-compatible WebView scaffold script. It is not a native rewrite or signed binary; see `mobile/README.md`. Real-device uploads/downloads, platform policy and store approval remain pending.

## Production launch checklist

- Set owner contact details, brand, domain, terms, privacy, data retention and HTTPS; configure PHP error logging without public error details. Run `php deploy/preflight.php` from the project root.
- Protect all non-public paths; restrict admin at network/edge level, add strong authentication and rate limiting. Keep private storage readable/writable only by the correct service identity.
- Install patched processing dependencies; review all licenses including PyMuPDF AGPL/commercial, FFmpeg/codec obligations and optional model licenses. Set up a real restricted worker environment, resource limits, job cleanup and network isolation before enabling server tools. The two-job lock is a single-host concurrency guard only; not a sandbox.
- Configure backups, restore tests, logging/monitoring, abuse limits, queueing if high traffic, and independent application security review. Production load test on your actual infrastructure. Never expose the dev server or test fixtures.
- Verify real services using test accounts, then live accounts only after approval. Configure payment refunds/receipts/tax policies and comply with app-store/advertising rules.
- Submit sitemap and validate SEO indexing, canonical URLs, content, and performance. Blog management and metadata exist; original SEO content and organic ranking are not guaranteed.

## Test results

`tests/report.json`: 317/317 representative engine operations passed again after v2 integration. `tests/http_smoke.py`: original PHP integration smoke checks passed (admin settings, upload/output, sitemap, disabled server guard, 404, CSRF). `tests/v2-http-report.json`: 29 new integration checks passed (accounts, history, CMS, notifications, ads.txt, payment signature/amount/idempotency fixtures, disabled-service guards). `tests/offline-report.json`: 216-list directory and two offline UI sample operations pass; real service worker navigation blocked by local browser policy. No actual payment, external API, MySQL server, Android/iOS device, public deployment, penetration test or full load test was performed. Tests use synthetic passwords and data only. Run tests on a disposable copy, never production.

### V3.1 — Dark-mode logo fix

Transparent light and dark logo variants now switch with the website theme. The dark wordmark is lightened, the white logo panel has been removed, and the offline cache version includes both assets. Checked at 1366, 390 and 320 px in Chromium.
