# ToolsInReach.online

Every Tool Within Reach.

Independent PHP/JavaScript/Python multi-tool website. The V3.1 release package contains 317 tool entries, the selected brand logo, light/dark theme assets, admin and account features, test reports and installation documentation.

**Repository status:** initialized; the complete V3.1 source tree has not yet been transferred. This repository cannot run the website until the source package is extracted and uploaded.

## Import V3.1

Clone this repository, copy the contents of the extracted `ToolsInReach` directory into the clone, review the changes, and commit and push them to `main`. Keep credentials and runtime data out of Git. The archive's README and RELEASE.md contain the full setup instructions.

## After the full import

Use PHP 8.2+ and run `php -S 127.0.0.1:8080 -t public` for local development. Production hosting requires a PHP-capable server and a document root of `public/`; GitHub Pages cannot execute PHP or Python. Server processing and optional external services require separate configuration.
