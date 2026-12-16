from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
root=Path(__file__).resolve().parents[1];assets=root/'public/assets';html=(root/'public/offline.html').read_text()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox']);p=b.new_page()
 for tool,fields,expected in [(None,{},None),('word-counter',{'text':'hello offline world'},'3'),('percentage',{'a':'200','b':'10'},'20')]:
  p.goto('about:blank');p.set_content(html);p.add_script_tag(content=(assets/'offline-catalog.js').read_text());code=(assets/'offline.js').read_text().replace("new URLSearchParams(location.search).get('tool')",json.dumps(tool));p.add_script_tag(content=code);p.add_script_tag(content=(assets/'engine.js').read_text());p.add_script_tag(content=(assets/'app.js').read_text())
  if tool:
   for k,v in fields.items():p.fill('#f-'+k,v)
   p.click('button[type=submit]');p.wait_for_function('(expected)=>document.querySelector("#result").value===expected',arg=expected)
  else:assert p.locator('.tool-card').count()==216
 b.close()
(root/'tests/offline-report.json').write_text(json.dumps({'dom':'pass','checks':['216 listings','word counter','percentage'],'service_worker_navigation':'blocked: Chromium ERR_BLOCKED_BY_ADMINISTRATOR on localhost; rerun offline.py on host'},indent=2));print('Offline directory and two DOM tool tests PASS; actual service worker navigation unverified')
