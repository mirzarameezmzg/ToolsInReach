"""Exercise offline navigation on each installed Playwright browser engine."""
import json
from pathlib import Path
import subprocess
import tempfile
import time
import urllib.request

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'http://127.0.0.1:8093/'
server = subprocess.Popen(
    ['php', '-S', '127.0.0.1:8093', '-t', str(ROOT / 'public')],
    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
)
try:
    for _ in range(50):
        try:
            with urllib.request.urlopen(BASE + 'health.php', timeout=1):
                break
        except OSError:
            time.sleep(.1)
    results = []
    with sync_playwright() as pw:
        for name in ('firefox', 'webkit'):
            with tempfile.TemporaryDirectory() as profile:
                context = getattr(pw, name).launch_persistent_context(profile)
                page = context.pages[0]
                page.goto(BASE + 'offline.html')
                page.wait_for_function('!!navigator.serviceWorker.controller', timeout=15000)
                assert page.locator('.tool-card').count() == 216
                assert page.request.get(BASE+'manifest.webmanifest').json()['display'] == 'standalone'
                context.set_offline(True)
                page.goto(BASE+'?tool=word-counter')
                page.fill('#f-text', 'two words')
                page.click('button[type=submit]')
                page.wait_for_function('document.querySelector("#result").value === "2"')
                page.goto(BASE+'?tool=regex-test')
                page.fill('#f-text', 'a a')
                page.fill('#f-a', 'a')
                page.fill('#f-b', 'g')
                page.click('button[type=submit]')
                page.wait_for_function('document.querySelector("#result").value.includes("index")')
                results.append({'engine': name, 'offline_directory': 216, 'offline_tools': ['word-counter', 'regex-test']})
                context.close()
    print(json.dumps(results, indent=2))
finally:
    server.terminate()
    server.wait(timeout=5)
