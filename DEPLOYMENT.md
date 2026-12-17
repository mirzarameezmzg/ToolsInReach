# Deploy ToolsInReach

Use PHP 8.2 or later with sessions and ctype. Enable PDO MySQL when using a MySQL-compatible database. Set the document root to `public/` and keep `private/`, `deploy/`, `tests/`, Git files, and secrets outside it. Use a dedicated site user with read-only access to application code and write access to `private/data/`. If upgrading an installation with `private/settings.json`, stop writes, back up the file and move it to `private/data/settings.json` with mode 0600. The app can read the legacy location until you move it.

## VPS and cPanel

- For Nginx and PHP-FPM, adapt `deploy/nginx.conf.example` and `deploy/production.ini`. Check syntax with `nginx -t` before reloading. Confirm the HTTPS certificate and renewal method for the deployment domain.
- For Apache, use the document-root and override settings in `deploy/apache-container.conf`, plus an HTTPS vhost and a redirect from HTTP. On cPanel, use AutoSSL and configure the applicable PHP settings in MultiPHP INI Editor. Where the host requires `public_html`, place the contents of `public/` there and make `private/` its sibling.
- Configure `TOOLSHUB_ADMIN_HASH` and optional service variables in the site's PHP environment or secret manager. Generate the hash through a trusted local process and keep it outside the document root. Use `TOOLSHUB_SECURE_COOKIES=1` behind a TLS-terminating reverse proxy. Confirm HTTPS is enforced before enabling it.
- Sign in to `/admin.php`, set the public base URL to `https://toolsinreach.online`, and check the generated sitemap. Restrict admin access at the host or proxy when feasible. Trust forwarded client addresses only from configured proxies.
- Run `php deploy/preflight.php` and check `GET /health.php`. The health endpoint confirms the web/PHP path responds. Check storage and optional integrations separately.

## Containers

Run `docker compose config --quiet`, then `docker compose up -d --build`. The default image provides browser tools and the PHP application. Compose publishes the app on loopback port 8080 for a TLS reverse proxy. For loopback HTTP development, set `TOOLSHUB_SECURE_COOKIES=0`. Store the project environment file outside any document root and use mode 0600. The named volume contains writable application state. Preserve it through deployments and back it up before replacing the application image.

The optional `WITH_SERVER_TOOLS=1` build includes Python, FFmpeg, Tesseract and LibreOffice. Budget disk space for package downloads and image layers. Confirm the image rebuilds and test the server tool suite with the deployed engine versions. For native hosting, use Python 3.11 or newer, install the same packages and `requirements.txt` in a private virtual environment, then set `TOOLSHUB_PYTHON`.

## Public uploads

Keep the server-enabled setting off until the PHP worker can launch processing under a separate, restricted identity or sandbox. Restrict worker filesystem reads to libraries and the job directory, prevent outbound network access, and enforce aggregate CPU, process, memory, and temporary disk limits. The Compose limits apply to the application container as a whole. The worker subprocesses share its filesystem by default. Configure ingress throttling and exercise abuse and load tests on the actual hosting configuration before opening public uploads. cPanel hosts that cannot enforce these controls should serve browser tools.

The PHP endpoint limits uploads to 25 MiB per file, 50 MiB combined, and 20 files. Use a dedicated temporary filesystem and schedule age-based cleanup for app-owned `toolshub-*` job directories older than one day. Handle cleanup through the host's temporary-file manager and use an age above the maximum job duration.

## Database and recovery

The single-host file backend initializes on write. For MySQL, provision a dedicated schema, import `private/schema.sql` once using a migration identity, and grant the runtime user select and update access to `app_state`. Configure `TOOLSHUB_DSN`, `TOOLSHUB_DB_USER`, and `TOOLSHUB_DB_PASSWORD`. The app uses one JSON state row. Existing file data requires an explicit migration and verification before switching the backend.

Quiesce writes for a consistent backup. Save `private/data/` and any legacy settings file. For MySQL, include a transaction-consistent dump. Encrypt backups, restrict access, and record the source commit or image digest with each backup. Test restoration with isolated infrastructure before release. To roll back, restore the prior image or commit and a compatible state backup. Verify account, administration, health and sitemap behavior before reopening traffic.

Hosting, storage, backups and the domain can have recurring costs. No external API is required for the local catalog. Review dependency licensing before deploying the server images.

### Dependency licenses

| Component | License considerations |
| --- | --- |
| PHP | PHP License for the interpreter. Review distribution terms for packaged extensions and dependencies. |
| Python | Python Software Foundation License. Review redistribution terms for bundled dependencies. |
| Pillow and ReportLab | Permissive project licenses. Retain applicable package notices. |
| PyMuPDF | AGPL or commercial license. Review network-use and distribution obligations before enabling PDF processing. |
| python-docx and openpyxl | MIT. Retain notices when redistributing. |
| LibreOffice and Tesseract | LibreOffice has MPL/LGPL licensing components. Tesseract uses Apache 2.0. Preserve notices and check the installed packages. |
| FFmpeg | LGPL or GPL depending on build options. Review enabled codecs, corresponding-source duties, and local patent requirements. |
| Playwright, requests and python-pptx | Test dependencies. Playwright and requests use Apache 2.0, and python-pptx uses MIT. Chromium contains third-party components with their own notices. |

Confirm license terms against the exact packages in the release image. This repository has no top-level license file declaring distribution terms for its own source.

## Isolated worker profile

Run `docker compose -f compose.yaml -f compose.worker.yaml up -d --build` to provision a separate worker with networking disabled, a read-only root filesystem, all Linux capabilities dropped, and bounded CPU, processes, memory, and temporary storage. The web service shares only a read-only mount of the worker socket directory. Each job streams into a fresh temporary directory in the worker, and only its result is streamed back. The worker has no application state volume, database credentials or TLS keys. Keep a single worker per socket directory. Restart a failed worker before enabling new jobs.

The default web container refuses uploads when the worker socket is unconfigured. A native operator using an independently managed sandbox can explicitly set `TOOLSHUB_ALLOW_LOCAL_WORKER=1` after checking that all parser subprocesses run inside that sandbox. Set ingress limits and use a dedicated worker host for workloads that require isolation across mutually untrusted jobs.

The GitHub staging job uses a throwaway MySQL database and a locally trusted TLS certificate to test database setup, schema reapplication, backup restoration, rollback, secure cookies, quotas and HTTPS upload handling. It exercises test infrastructure only.

When running behind a reverse proxy, configure Apache `mod_remoteip` or the equivalent trusted proxy facility to resolve the client peer address. Have the proxy replace the forwarding header with its verified client address and trust only the proxy's controlled address or network. The app's quota uses PHP's `REMOTE_ADDR`. Before opening traffic, exercise quotas from distinct clients and check that a caller cannot supply its own forwarding address.
