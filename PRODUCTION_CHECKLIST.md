# Production checklist

- [ ] Required GitHub verification jobs are green on the release commit.
- [ ] Remaining Office and edge-case tool fixtures pass using production engine versions.
- [ ] Real-device PWA installation, offline access and upgrades are verified on supported platforms.
- [ ] TLS, certificate renewal, public document root, secure cookies and ingress rate limits are checked on staging.
- [ ] Production PHP version, data storage mode and optional integrations are verified.
- [ ] Worker isolation, network restrictions, cleanup and concurrent processing limits are validated before enabling uploads.
- [ ] Dependency and system package scans, licensing review, accessibility review and traffic/load tests are complete.
- [ ] Backup restoration and rollback have been rehearsed with anonymized data.
