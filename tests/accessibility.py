"""Run axe-core on the directory, a representative tool, and the offline shell."""
import os
from pathlib import Path
import subprocess
import time
import urllib.request

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'http://127.0.0.1:8094/'
server = subprocess.Popen(
    ['php', '-S', '127.0.0.1:8094', '-t', str(ROOT / 'public')],
    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
)
try:
    for _ in range(50):
        try:
            with urllib.request.urlopen(BASE + 'health.php', timeout=1):
                break
        except OSError:
            time.sleep(.1)
    violations = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv('CHROMIUM', '/usr/bin/chromium'),
            args=['--no-sandbox', '--no-proxy-server'],
        )
        for width in (390, 1280):
            page = browser.new_page(viewport={'width': width, 'height': 844})
            for route in ('', '?tool=percentage', 'offline.html'):
                page.goto(BASE + route)
                page.evaluate(Path(os.environ['AXE_SCRIPT']).read_text())
                result = page.evaluate("""async () => (await axe.run({
                    runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']}
                })).violations.map(v => ({id: v.id, nodes: v.nodes.map(n => n.target)}))""")
                violations.extend((width, route, item) for item in result)
            page.close()
        browser.close()
    for violation in violations:
        print(violation)
    assert not violations, f'{len(violations)} accessibility rule violations'
    print('axe-core passed on three routes at desktop and mobile widths')
finally:
    server.terminate()
    server.wait(timeout=5)
