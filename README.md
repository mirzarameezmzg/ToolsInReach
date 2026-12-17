# ToolsInReach — independent multi-tool website (v2)

**Start with [RELEASE.md](RELEASE.md)** for the v2 account/CMS, database, integrations, mobile and offline guide. The remaining sections preserve v1 engine setup and license requirements.

A PHP/JavaScript website with 317 independently implemented tool entries in 11 categories: 216 browser operations and 101 self-hosted processing operations. It is inspired by the concept of ToolMintHub, not a copy of its source code, brand, full inventory or private backend. The indexed reference showed 232 tools; the 317 target is the expanded custom catalog. No mandatory API keys, subscriptions or website-builder services are used.

## Quick start (browser tools)

Requirements: PHP 8.2+; modern browser. Extract the archive, open its root (`ToolsInReach`) in a terminal, and run:

```sh
php -S 127.0.0.1:8080 -t public
```

Visit `http://127.0.0.1:8080/`. The PHP development server is for local testing only. For public deployment use a properly configured Apache/Nginx + PHP-FPM installation, HTTPS and normal production security controls. Secure-context Web Crypto and clipboard APIs require HTTPS (localhost is permitted by browsers). All 216 browser tools are available immediately. The 101 server tools are deliberately disabled by default until the owner installs dependencies, reviews their licenses and configures safe isolation.

## Hosting on cPanel or a VPS

1. Extract the ZIP on the server. Set the website document root to `ToolsInReach/public`. Do not expose `private/`, `tests/` or the root of the distribution. If using a fixed `public_html` directory, copy **only the contents of `public/`** there and put `private/` in its sibling directory, e.g. `/home/account/private/`; the PHP include paths assume that arrangement. Keep this private directory separate from any other site's private files.
2. Set PHP 8.2+, enable sessions, and configure HTTPS. The PHP user must read `private/catalog.json` and `private/worker.py`. To save settings via the admin, make `private/` writable by the PHP user only (never world-writable). Lock down catalog and worker files against writes from untrusted users. PHP upload config: `upload_max_filesize=25M`, `post_max_size=55M`, `max_file_uploads=20`, appropriate execution timeout and memory limits. The application enforces 25 MB/file, 50 MB total and 20 files/job. Web server limits must agree.
3. Set an admin password hash, not a plaintext password, in the host environment as `TOOLSHUB_ADMIN_HASH`. On a Unix shell:

```sh
read -s -p 'Admin password: ' ADMIN_PASSWORD; echo
export TOOLSHUB_ADMIN_HASH="$(printf '%s' "$ADMIN_PASSWORD" | php -r 'echo password_hash(stream_get_contents(STDIN), PASSWORD_DEFAULT);')"
unset ADMIN_PASSWORD
php -S 127.0.0.1:8080 -t public
```

The export works for the local process only; on a hosted site configure the variable in your server/PHP-FPM hosting configuration. Keep the hash out of web-accessible files. Go to `/admin.php` and sign in. Change site name, description, public base URL, and choose enabled tools. No default password is bundled. Restrict admin access by IP or a private network and add server-level rate limits. The included per-session login rate limit is not a substitute for edge protections. Admin sessions and files are not intended to be shared across multiple nodes without additional configuration.
4. Set your public URL in admin. Submit `/sitemap.php` to search engines and adapt `robots.txt` if installed in a subdirectory. Review the about/privacy/terms copy and add your own operator/contact information before launch. Brand defaults to ToolsInReach. Update `public/manifest.webmanifest` and icon if you rename the brand. No ad/tracking code is bundled.

## Enable server-based tools (VPS recommended)

The worker uses Python 3.10+, Pillow, PyMuPDF, python-docx, openpyxl and ReportLab. FFmpeg/FFprobe, Tesseract (English) and LibreOffice are external executables. Debian/Ubuntu example (adjust for your host):

```sh
sudo apt update
sudo apt install python3 python3-venv ffmpeg tesseract-ocr tesseract-ocr-eng libreoffice fonts-dejavu-core
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
export TOOLSHUB_PYTHON="$PWD/.venv/bin/python"
```

Set `TOOLSHUB_PYTHON` in the actual PHP-FPM environment. On shared hosting, process execution, these packages or long-running jobs may be unavailable. In that case retain browser-only mode or move file-processing jobs to an isolated VPS. FFmpeg builds need libx264, libvpx-vp9, libopus, libmp3lame and relevant decoders. Pillow must support requested formats including AVIF. Some engine capabilities vary by package build.

**Before enabling public uploads:** isolate the worker in a restricted non-root execution environment, deny outbound network access and restrict its filesystem to job directories and read-only dependencies, set CPU/RAM/disk/process/concurrency limits, apply per-IP/edge rate limits, keep parsers patched, and perform a security audit. The included subprocess and time/size limits are not a complete sandbox. Do not use the PHP development server on the public internet. Add scheduled cleanup for abandoned `toolshub-*` directories in the configured system temporary directory; avoid deleting active jobs. Processing is synchronous; heavy traffic requires a real job queue and concurrency controls. Disable server tools until these deployment controls are in place.

After configuring and reviewing these prerequisites, sign in to admin and enable server tools. No paid API credentials are required. Files are processed in a randomly named temporary directory and deleted on normal shutdown. An interruption or host failure can leave files behind. The app does not persist users' inputs by design. HTTPS is essential for confidentiality in transit.

## Licensing and operating costs

This project has no mandatory per-use paid API charges. You still pay for hosting, CPU, memory, storage, bandwidth and domain registration. Dependencies are not bundled; install them separately and observe their actual licenses. **PyMuPDF is AGPL/commercial dual-licensed**: for public/network deployment, satisfy AGPL obligations (including corresponding-source obligations where applicable) or obtain the appropriate commercial license. FFmpeg licensing depends on build configuration, and libx264 may introduce GPL obligations. Codec/patent rules can vary by jurisdiction. LibreOffice, Pillow, Tesseract and other libraries have their own terms. Audit dependency licensing and commercial-use obligations before monetization. No warranty of legal compliance is implied. You can leave the server engines off until your licensing review is finished.

## Inventory and tests

- `private/catalog.json` — all 317 tool definitions, input fields, engine and dependencies.
- `private/build_catalog.py` — regenerates that inventory.
- `private/tool-registry.csv` — readable inventory and cost/engine classification.
- `public/assets/engine.js` — browser tool processing.
- `private/worker.py` — file processing backend.
- `tests/report.json` — sample-input result for every tool; 317 passed in the development environment.
- `tests/smoke.py` — reproducible browser engine and server fixture tests. Uses Chromium, Node.js for secure-context cryptographic functions, PHP CLI rendering, and sample PDF/image/video/Office inputs. Browser navigation was restricted in the development environment; DOM tests load PHP-rendered content rather than making browser HTTP requests.
- `tests/http_smoke.py` — actual local PHP HTTP integration test, including admin login/settings, default disabled-server guard, upload/output, sitemap, unknown tool and CSRF validation. Run on a clean copy only.

Run tests from the project root after installing dependencies:

```sh
.venv/bin/pip install -r requirements-dev.txt
# Chromium and Node.js must also be installed.
.venv/bin/python tests/smoke.py
.venv/bin/python tests/http_smoke.py
```

Set `CHROMIUM` to the Chromium executable if not `/usr/bin/chromium`. Test scripts require available local ports. The smoke tests exercise all registered operations on representative sample inputs and verify certain expected results/output formats. They do not exhaustively validate all edge cases, file formats, languages, device/browser versions, security or performance. No actual public hosting deployment was performed. PDF-to-DOCX extracts selectable text (not layout-preserving); PDF-to-XLSX requires detectable tables; OCR quality depends on input; image operations may use the first frame; conversions can lose metadata or special formatting. Text line difference compares unique lines, not a full sequence diff. CSS compaction intentionally rejects quoted strings/URLs. Financial and health calculators are educational estimates. SEO inspectors analyze pasted source, not live sites or proprietary rankings.

## Current scope

See RELEASE.md for the updated v2 feature status, activation requirements and unverified production items.

## ToolsInReach branding
Selected logo is integrated in the common navigation, homepage, offline directory, favicon and installable app icons. Intended domain: `toolsinreach.online`; configure the actual HTTPS base URL after ownership and hosting are confirmed. Existing runtime integration requirements and release limitations remain unchanged.

## Installable web app (V3.2)

See [PWA.md](PWA.md) for Android, iOS, desktop installation and update behavior. No separate app store distribution is necessary. Serve the website over HTTPS for production installation.

## V4.0 release candidate

See [DEPLOYMENT.md](DEPLOYMENT.md) for VPS, cPanel, and container setup and [TEST_REPORT.md](TEST_REPORT.md) for the release verification status. Run `python tests/smoke.py` with the documented dependencies to produce `TOOL_TEST_RESULTS.json`. The command exits unsuccessfully if any operation fails or is blocked. The GitHub verification workflow runs the tool, PWA, HTTP, accessibility and container checks.
