# V4.0 release candidate verification

Baseline commit `ffee6b7` on `main`. Tests used PHP 8.4.28, Python 3.12, Chromium 156 and temporary fixture data.

| Catalog engine | Attempted | Passed | Failed | Blocked | Skipped |
| --- | ---: | ---: | ---: | ---: | ---: |
| Browser, disconnected Chromium | 216 | 216 | 0 | 0 | 0 |
| Server, Python fixtures | 101 | 98 | 0 | 3 | 0 |
| Total | 317 | 314 | 0 | 3 | 0 |

In the local run, Office-to-PDF entries `word-pdf`, `excel-pdf`, and `ppt-pdf` require LibreOffice. The test runner exits nonzero while any tool is blocked or fails. The GitHub Actions run passed all 317 checks after installing LibreOffice. The per-entry record retains the local blocked outcomes alongside the hosted pass. [GitHub Actions run](https://github.com/mirzarameezmzg/ToolsInReach/actions/runs/50035298761) Browser fixtures exercise the offline operations directly and check that the service worker exposes the complete browser catalog. Server fixtures check output creation and parse PDF, Office ZIP, and image outputs where supported. Representative fixtures do not establish numerical accuracy, all UI actions, all malformed-input paths, or all advertised format variants for every entry.

HTTP coverage includes disabled server processing, authenticated admin settings, CSRF, upload dimensions, malformed uploads, health, sitemap, and missing tool handling. The admin and account integration suite exercises 29 checks, including registration, password change, account removal, moderation, CMS rendering, opt-in history, and signed payment fixtures. Live providers and MySQL were unavailable for verification.

Chromium reported zero installability errors with a persistent profile. Verified manifest and icons, offline navigation, synthetic install-prompt handling, confirmed update activation, old-cache cleanup, and 390px iPhone emulation and theme persistence. Native installation and mobile Safari remain unverified. Axe-core passed the directory, percentage calculator and offline shell at 390px and 1280px. This check covers automated WCAG 2.0 and 2.1 A/AA rules on those routes.

**Release verdict: candidate.** Complete the host and device checks in PRODUCTION_CHECKLIST.md before labeling the build production-ready.

Docker Compose configuration parsing passed. The managed VM ran out of disk space during both server-enabled and browser-only image builds. GitHub Actions built the browser-only image and verified health and private-path isolation. The optional full server image has its own verification job.
