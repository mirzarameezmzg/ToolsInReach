# ToolsInReach V3.2 — installable web app

One responsive website, no separate APK, app-store account, paid API or external builder required. The PWA uses the existing PHP/JS/Python application.

- Android Chrome: click **Install App**, or use the browser menu → Install app / Add to Home screen.
- Windows/Linux Chrome or Edge: click **Install App** or use the browser install control.
- macOS: Chrome/Edge installation or Safari (macOS Sonoma or newer) → File → Add to Dock.
- iPhone/iPad: Safari → Share → Add to Home Screen → Open as Web App (if shown) → Add. Safari does not expose the Chromium install prompt; the site's button opens instructions instead.
- The install button is hidden in standalone mode. The browser controls whether a native prompt is available.
- A successful first online visit caches the offline directory and its 216 browser tool definitions. Server processing (101 entries), authentication and live services require connectivity and configured hosting. Private pages, uploads and results are not stored in the service worker cache.
- Updates download in the background when the browser checks the service worker. They activate after old app windows close, or the user can select **Update App** and confirm a reload. Bump the cache version in `public/sw.js` whenever changing precached assets.

## Deployment

Serve `public/` using PHP 8.2+ on HTTPS; keep `private/` outside the document root. Do not deploy PHP to GitHub Pages as a static site. Serve `manifest.webmanifest` as `application/manifest+json` and `sw.js` as JavaScript, without long-lived caching. Local test: `php -S 127.0.0.1:8080 -t public`. See README.md for backend setup.

## Verification

Run `python tests/pwa.py` with Playwright and Chromium installed. This checks the manifest, service worker, install UI, offline navigation, mobile layout, and update flow on localhost. Real OS installation and production HTTPS require physical-device and hosted verification; a simulated install event is not proof of OS installation.

The V3.2 local run passed DOM and mocked worker tests (`python tests/pwa-dom.py`, `node tests/pwa-worker.js`); localhost browser navigation was blocked by the development environment. See `tests/pwa-report.json` for exact status. Run the full browser integration test on your development machine or host before declaring production verification complete.

## Release candidate verification

The service worker preloads versioned public assets with credentials omitted. PHP pages, requests with uploads, and tool responses stay outside its cache. The offline tool inventory is generated from the browser catalog. CI exercises representative operations for all 216 browser tools with Playwright offline mode enabled and tests worker updates in a persistent Chromium profile. Physical-device installation, Safari behavior, and public HTTPS remain separate checks.

For physical installations, record platform and device results using [DEVICE_VERIFICATION.md](DEVICE_VERIFICATION.md).

The pre-production Linux run verified the disconnected catalog, word counter and Regex Tester in Firefox and WebKit. The dedicated Chromium check additionally covers install eligibility and cache update activation. [Cross-engine verification](https://github.com/mirzarameezmzg/ToolsInReach/actions/runs/50040365516)
