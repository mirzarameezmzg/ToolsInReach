# Performance verification

Local Lighthouse 13.9.0 against the home page on the PHP development server. The runs use Chromium 156 and Lighthouse's simulated mobile and desktop presets. They are lab observations from a shared VM. No production traffic, field INP, CDN, database latency or concurrency was measured.

| Preset | Performance | Accessibility | Best practices | SEO | LCP | CLS | Total blocking |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 73 | 100 | 100 | 100 | 1.93 s | 0 | 1.35 s |
| Desktop | 97 | 100 | 100 | 100 | 0.39 s | 0.0057 | 0.15 s |

The accessibility score improved from 96 after the catalog tag contrast fix. Background test and build load affected timing during the measurement. Verify mobile performance on staging and collect field metrics before release.
