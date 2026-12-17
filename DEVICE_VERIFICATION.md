# Physical-device PWA installation checklist

Status is pending for each device. Use the intended HTTPS staging origin, a clean browser profile, and ordinary user permissions. For every result, record device model, OS and browser version, release commit, time, and a screenshot or screen recording where useful.

| Platform | Native installation path to verify |
| --- | --- |
| Android | On a physical phone, use Chrome's **Install app** prompt or browser menu and launch from the home screen |
| iOS | On a physical iPhone or iPad, use Safari's **Share → Add to Home Screen**, select **Open as Web App** if offered, and launch from the home screen |
| Windows | Use Edge or Chrome's **Install this site as an app** option and launch from Start |
| macOS | Use Safari's **File → Add to Dock** and launch from Dock. Check Chrome's installation path separately if offered |

For each native install:

- [ ] Visit the HTTPS site and verify branding, theme, icon and installation guidance. Cancel and retry the installation.
- [ ] Launch from the OS entry point and confirm standalone display, navigation and correct scope.
- [ ] Open the offline catalog while connected. Enable airplane mode or disconnect all interfaces, then relaunch and use word count, Regex Tester, and a local file utility with fixture data.
- [ ] Confirm offline server tools and account pages explain their availability. Exercise copy, download, accessibility focus and keyboard behavior where supported.
- [ ] Reconnect, publish a test cache revision to staging, accept the update, and confirm the prior cache is retired. Verify the theme survives a restart.
- [ ] Uninstall, reinstall and verify no uploads, authenticated pages or test credentials are visible in Cache Storage.
- [ ] Log the outcome and attach the evidence to the release PR. Record browser or OS limitations and any deviations from the expected flow.

The automated Playwright tests check browser behavior on Linux, including offline operation where supported. OS installation, Safari on Apple hardware, and physical-device behavior require this separate verification.
