# Production checklist

## Code and disposable staging

- [x] Verify representative fixtures and add a shared input-boundary case for every catalog entry. The hosted suite includes LibreOffice.
- [x] Verify bounded worker admission, independent session quotas, malformed and empty uploads, and Office container classification.
- [x] Exercise worker separation using Docker with networking disabled, a read-only root, resource limits and no application state volume.
- [x] Verify disposable MySQL initialization, schema reapplication, transaction rollback, least-privilege access, and backup restoration.
- [x] Exercise trusted local HTTPS, cookie flags, private path handling, and concurrent read traffic through the staging fixture.
- [x] Verify Chromium, Firefox and WebKit offline checks and run native package advisory gates for both Docker variants. See the PR for checks on the final review revision.
- [ ] Review the published native advisory reports and applicable package licensing against the exact production image.

## Intended host and physical devices

- [ ] Verify production DNS, TLS renewal, proxy routing, application cookie behavior, ingress quotas and the document root on authorized infrastructure.
- [ ] Measure sustained multi-user traffic and processing capacity on the intended host. Check monitoring, worker cleanup and disk headroom.
- [ ] Rehearse backup, restore, and rollback using the selected production storage and backup infrastructure.
- [ ] Test configured external integrations with approved sandbox accounts or credentials.
- [ ] Complete the [physical-device checklist](DEVICE_VERIFICATION.md) for Android, iOS, Windows and macOS.
