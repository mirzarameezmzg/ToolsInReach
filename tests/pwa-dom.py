from pathlib import Path
import subprocess, json, re, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]; pub=root/'public'; checks=[]
html=subprocess.check_output(['php',str(pub/'index.php')],text=True); html=re.sub(r'<script\b[^>]*>.*?</script>','',html,flags=re.S|re.I); html=re.sub(r'<link\b[^>]*>','',html,flags=re.I)
js=(pub/'assets/pwa.js').read_text(); css=(pub/'assets/style.css').read_text(); app=(pub/'assets/app.js').read_text()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox']);
 for mobile in (False,True):
  ctx=browser.new_context(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 800},user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1' if mobile else 'Mozilla/5.0 (Windows NT 10.0) Chrome/130.0.0.0');page=ctx.new_page();page.set_content(html);page.add_style_tag(content=css);page.add_script_tag(content=app);page.evaluate("Object.defineProperty(window,'isSecureContext',{value:true}); ");# serviceWorker undefined is still in navigator; use simple stub for registration
  page.evaluate("Object.defineProperty(navigator,'serviceWorker',{value:{addEventListener(){},register(){return Promise.resolve({waiting:null,addEventListener(){},update(){return Promise.resolve()}})}}})")
  page.add_script_tag(content=js);assert page.locator('.tool-card').count()==317;page.click('#pwa-install');assert ('Add to Home Screen' if mobile else 'Chrome or Edge') in page.locator('#pwa-instructions').inner_text();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');page.click('#pwa-dialog button');page.click('#theme');assert page.locator('body').evaluate("e=>e.classList.contains('dark')");assert page.locator('#pwa-install').is_visible();page.evaluate("""()=>{let e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=async()=>{window.promptCalled=true};e.userChoice=Promise.resolve({outcome:'accepted'});window.dispatchEvent(e)}""");page.click('#pwa-install');page.wait_for_function('window.promptCalled===true');page.evaluate("window.dispatchEvent(new Event('appinstalled'))");assert page.locator('#pwa-install').is_hidden();checks.append(('Mobile 390px' if mobile else 'Desktop 1280px')+': 317 cards, install instructions, theme, simulated prompt and installed-state hiding');ctx.close()
 browser.close()
print('\n'.join(checks))
