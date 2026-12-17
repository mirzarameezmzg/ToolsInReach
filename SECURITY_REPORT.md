# Security verification

| Finding | Change |
| --- | --- |
| Upload subprocesses inherited PHP runtime variables, including integration credentials when configured | Pass an allowlisted environment to Python and its child engines |
| Worker jobs and rendered pages could exceed practical resource limits | Constrain worker address space, per-file output, job duration, child process lifetime and PDF raster dimensions |
| Office upload selection relied on filename suffixes | Check legacy container signatures and constrain Office ZIP structure and declared expanded size |
| Admin login throttling could reset with a new session | Throttle using the shared application store and observed peer address |
| Password rotation left signed-in admin sessions accepted | Bind authorization to the current password hash and rotate the CSRF token at successful sign-in |
| State writes could replace valid JSON after an encoding or write failure | Encode first and replace the existing file only after a complete temporary write |
| Static PWA preloads sent ambient credentials | Omit credentials and reject redirects during precaching |
| Dependency scan flagged Pillow 12.3.0 and the test environment's pip 25.0.1 | Updated Pillow to 13.0.0 and pip to 26.3.1. The local post-update Python audit reported no known vulnerabilities |

Verified CSRF rejection, admin access checks, the default disabled-server guard, invalid upload handling, signed webhook fixtures, no-store for health and processing responses, and the HTTP document-root configuration. Python disclosure results depend on the advisory service, installed versions and scan date. PHP, native engine and operating-system package audits must run against the deployment image.

Residual risks include native parser failures, resource exhaustion across requests, and environment-dependent proxy, MySQL and webhook behavior. Worker process limits and FFmpeg protocol restrictions are defense in depth. The deployment still needs isolation that restricts filesystem reads and network egress independently of application code. Public server tools should stay disabled until the host controls are verified.
