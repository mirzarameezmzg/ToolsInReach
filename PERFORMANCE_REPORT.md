# Performance verification

Local Lighthouse 13.9.0 against the home page on the PHP development server. The runs use Chromium 156 and Lighthouse's simulated mobile and desktop presets. They are lab observations from a shared VM. No production traffic, field INP, CDN, database latency or concurrency was measured.

| Preset | Performance | Accessibility | Best practices | SEO | LCP | CLS | Total blocking |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 73 | 100 | 100 | 100 | 1.93 s | 0 | 1.35 s |
| Desktop | 97 | 100 | 100 | 100 | 0.39 s | 0.0057 | 0.15 s |

The accessibility score improved from 96 after the catalog tag contrast fix. These runs overlapped test and build activity. After deferring the browser engine on the directory route and rerunning without a concurrent test or image build, Lighthouse measured the following.

| Preset | Performance | Accessibility | Best practices | SEO | LCP | CLS | Total blocking |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 100 | 100 | 100 | 100 | 1.50 s | 0 | 0.05 s |
| Desktop | 100 | 100 | 100 | 100 | 0.39 s | 0.0057 | 0 s |

Verify mobile performance on staging and collect field metrics before release.
