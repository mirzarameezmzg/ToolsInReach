from pathlib import Path
from playwright.sync_api import sync_playwright
import os,subprocess,time,json
root=Path(__file__).resolve().parents[1];port=8098;base=f'http://127.0.0.1:{port}/';p=subprocess.Popen(['php','-S',f'127.0.0.1:{port}','-t',str(root/'public')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.5)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--no-proxy-server']);context=browser.new_context();page=context.new_page();page.goto(base+'offline.html',timeout=12000);page.evaluate('navigator.serviceWorker.ready.then(()=>true)');page.wait_for_function('!!navigator.serviceWorker.controller',timeout=12000);assert page.locator('.tool-card').count()==216
  context.set_offline(True);page.goto(base+'offline.html?tool=word-counter',timeout=12000);page.fill('#f-text','hello offline world');page.click('button[type=submit]');page.wait_for_function('document.querySelector("#result").value === "3"');page.goto(base+'?tool=percentage',timeout=12000);page.fill('#f-a','200');page.fill('#f-b','10');page.click('button[type=submit]');page.wait_for_function('document.querySelector("#result").value === "20"');browser.close()
 (root/'tests/offline-report.json').write_text(json.dumps({'status':'pass','checks':['216 offline listings','service worker ready','disconnected word counter','disconnected percentage fallback']},indent=2));print('Offline PWA actual browser PASS')
finally:p.terminate();p.wait(timeout=5)
