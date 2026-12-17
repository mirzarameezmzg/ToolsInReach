"""Local HTTP integration test; uses temporary settings and restores existing settings."""
import pathlib,os,subprocess,time,requests,re,json,io
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parents[1];p=ROOT/'private/data/settings.json';old=p.read_bytes() if p.exists() else None
assert not old, 'Run on clean development copy, never a live site'
hash_=subprocess.check_output(['php','-r','echo password_hash("test-only-password", PASSWORD_DEFAULT);'],text=True)
server=subprocess.Popen(['php','-d','upload_max_filesize=25M','-d','post_max_size=55M','-S','127.0.0.1:8096','-t',str(ROOT/'public')],env={**os.environ,'TOOLSHUB_ADMIN_HASH':hash_,'TOOLSHUB_ALLOW_LOCAL_WORKER':'1'},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
base='http://127.0.0.1:8096/';s=requests.Session();s.trust_env=False
try:
 for i in range(40):
  try:r=s.get(base,timeout=2);break
  except requests.RequestException:time.sleep(.1)
 assert r.status_code==200 and '317 tools' in r.text
 r=s.get(base+'?tool=image-resize');token=re.search(r'name="csrf" value="([a-f0-9]+)"',r.text)[1];assert 'Server tools are disabled' in r.text
 assert s.post(base+'process.php',data={'id':'image-resize','csrf':token}).status_code==503
 r=s.get(base+'admin.php');token=re.search(r'name="csrf" value="([a-f0-9]+)"',r.text)[1]
 r=s.post(base+'admin.php',data={'csrf':token,'action':'login','password':'test-only-password'});assert 'Site settings' in r.text
 token=re.search(r'name="csrf" value="([a-f0-9]+)"',r.text)[1];ids=[x['id'] for x in json.loads((ROOT/'private/catalog.json').read_text())]; data=[('csrf',token),('action','save'),('brand','ToolsInReach'),('description','Test'),('base_url','https://example.com'),('server_enabled','on')]+[('enabled[]',x) for x in ids];r=s.post(base+'admin.php',data=data);assert 'Settings saved.' in r.text
 f=io.BytesIO();Image.new('RGB',(50,50),'red').save(f,'PNG');r=s.post(base+'process.php',data={'csrf':token,'id':'image-resize','a':20,'b':30},files={'files[]':('sample.png',f.getvalue(),'image/png')});assert r.status_code==200,r.text[:300];assert Image.open(io.BytesIO(r.content)).size==(20,30)
 r=s.get(base+'sitemap.php');assert r.status_code==200 and 'https://example.com/?tool=word-counter' in r.text
 assert s.get(base+'?tool=does-not-exist').status_code==404
 assert s.post(base+'process.php',data={'id':'image-resize','csrf':'bad'}).status_code==403
 health=s.get(base+'health.php');assert health.json()=={'status':'ok'} and health.headers['Cache-Control']=='no-store'
 assert s.head(base+'health.php').content==b''
 assert s.post(base+'health.php').status_code==405
 assert s.get(base+'private/catalog.json').status_code==404
 text_data={'csrf':token,'id':'image-resize','a':20,'b':30}
 assert s.post(base+'process.php',data=text_data,files={'files[]':('empty.png',b'','image/png')}).status_code==400
 invalid=s.post(base+'process.php',data=text_data,files={'files[]':('wrong.png',b'plain text','image/png')})
 assert invalid.status_code==422 and invalid.headers['Cache-Control']=='no-store'
 print('HTTP integration PASS: directory, admin login/save, server disabled guard, image upload/output, sitemap, 404 and CSRF')
finally:
 server.terminate();server.wait(timeout=5)
 if old is None:p.unlink(missing_ok=True)
 else:p.write_bytes(old)
