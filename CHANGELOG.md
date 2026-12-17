# Changelog

## V4.0 release candidate

- Ran each browser tool's representative fixture in disconnected Chromium and made the 317-tool verification command fail on failed or blocked operations.
- Bound admin login limits to the source address, tied admin sessions to the active credential, and preserved application state when JSON encoding or writes fail.
- Reduced the upload subprocess environment, bounded worker runtime and output files, validated Office containers, capped PDF raster sizes, and limited FFmpeg protocols.
- Updated service-worker cache handling, Chromium installation checks, mobile grid sizing, and keyboard navigation.
- Added GitHub verification, a health endpoint, and VPS, cPanel and container deployment instructions.

### Pre-production follow-up

- Added per-tool boundary coverage, isolated socket-based processing, native dependency scans and an HTTPS/MySQL recovery fixture.
- Added Firefox and WebKit offline compatibility checks and a physical-device verification checklist.
- Reduced read-path lock contention and exercised a bounded parallel workload through the TLS fixture.
