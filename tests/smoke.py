import json,os,sys,subprocess,time,tempfile,pathlib,concurrent.futures,urllib.request,shutil
ROOT=pathlib.Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'private'));from worker import process
T=json.loads((ROOT/'private/catalog.json').read_text());
# Known valid inputs, supplemented with field-specific defaults.
EX={
'find-replace':{'a':'hello','b':'hi'},'text-diff':{'b':'different'},'lorem':{'a':2},'meta-generator':{'a':'Page','b':'Description'},'og-generator':{'a':'Page','b':'Description','c':'https://example.com','d':'https://example.com/image.png'},'robots-generator':{'a':'/private','b':'https://example.com/sitemap.xml'},'sitemap-generator':{'text':'https://example.com/\nhttps://example.com/about'},'keyword-density':{'a':'hello'},'canonical-generator':{'a':'https://example.com'},'redirect-generator':{'a':'/old','b':'https://example.com/new'},'utm-builder':{'a':'https://example.com','b':'test','c':'email','d':'launch'},'keyword-combinations':{'b':'one\ntwo'},'json-to-csv':{'text':'[{"name":"Alice","id":1},{"name":"Bob","id":2}]'},'csv-to-json':{'text':'name,age\nAlice,25'},'csv-to-tsv':{'text':'a,b\nc,d'},'tsv-to-csv':{'text':'a\tb\nc\td'},'base64-decode':{'text':'aGVsbG8='},'base64url-decode':{'text':'aGVsbG8'},'hex-decode':{'text':'6869'},'binary-decode':{'text':'01101000 01101001'},'unicode-decode':{'text':'U+0041 U+0062'},'html-decode':{'text':'&amp; &lt;'},'xml-format':{'text':'<a><b>hello</b><c/></a>'},'xml-validate':{'text':'<a>hello</a>'},'jwt-decode':{'text':'eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.'},'url-parse':{'text':'https://example.com/path?a=1'},'query-parse':{'text':'a=1&b=2'},'css-minify':{'text':'body { color: red; }'},'json-unescape':{'text':'"hello"'},'sort-json-array':{'text':'["z","a"]'},'array-dedupe':{'text':'[1,1,2]'},'mime-lookup':{'text':'pdf'},'base32-decode':{'text':'NBSWY3DP'},'regex-test':{'a':'hello','b':'g'},'timestamp':{'a':'1700000000'},'number-base':{'a':'123','b':10,'c':16},'hmac':{'a':'test-key'},'break-even':{'a':100,'b':10,'c':5},'invoice':{'text':'Widget | 2 | 3'},'quotation':{'text':'Widget | 2 | 3'},'receipt':{'text':'Widget | 2 | 3'},'whatsapp':{'a':'+923001234567','b':'hello'},'tweet-link':{'a':'https://example.com'},'date-diff':{'a':'2025-01-01','b':'2025-01-04'},'date-add':{'a':'2025-01-01','b':7},'age':{'a':'2000-01-01','b':'2025-01-02'},'weekday':{'a':'2025-01-01'},'timezone':{'a':'2025-01-01T12:00:00Z','b':'Asia/Karachi'},'morse-decode':{'text':'.... ..'},'data-url-decode':{'text':'data:text/plain;base64,aGk='},'pdf-extract':{'a':'1,2'},'pdf-delete':{'a':'2'},'pdf-reorder':{'a':'2,1'},'pdf-duplicate':{'a':'1'},'pdf-protect':{'a':'test-password'},'pdf-unlock':{'a':'test-password'},'pdf-crop':{'a':10},'image-crop':{'a':0,'b':0,'c':100,'d':100},'video-crop':{'a':0,'b':0,'c':160,'d':120},'video-trim':{'a':0,'b':1},'video-thumbnail':{'a':0},'video-resize':{'a':160,'b':120}}
EX.update({'gpa':{'text':'3.5,3\n4,2'},'grade':{'text':'80,40\n95,60'},'flashcards':{'text':'Question | Answer'}})
for k in ['json-format','json-minify','json-validate','json-sort','json-keys']:EX[k]={'text':'{"z":1,"a":2}'}
for k in ['youtube-id','youtube-thumbnail','youtube-embed','youtube-short']:EX[k]={'a':'https://www.youtube.com/watch?v=dQw4w9WgXcQ'}
html='<html lang="en"><head><title>Example</title><meta name="description" content="Demo"><meta name="viewport" content="width=device-width"><meta property="og:title" content="Example"><meta name="twitter:title" content="Example"><meta name="robots" content="noindex"><link rel="canonical" href="https://example.com/"><link hreflang="en" href="https://example.com/"><script type="application/ld+json">{"@type":"Article"}</script></head><body><h1>Hi</h1><a href="/page">Internal</a><a href="https://other.example/" rel="nofollow">External</a><img alt="Example" src="data:image/png;base64,"></body></html>'
for t in T:
 if any(f['label']=='Paste HTML source' for f in t['fields']):EX.setdefault(t['id'],{})['text']=html

def values(t):
 v={}
 for f in t['fields']:
  if f['type']=='file':continue
  val=f['default'];v[f['name']]=str(val if val!='' else ('hello world\nhello world' if f['type']=='textarea' else 'https://example.com/' if f['type']=='url' else 'example'))
 v.update({k:str(z) for k,z in EX.get(t['id'],{}).items()});return v

def browser_tests():
 from playwright.sync_api import sync_playwright
 def render(id=''):
  return subprocess.check_output(['php','-r',f'$_GET["tool"]={json.dumps(id)};require "public/index.php";'],cwd=ROOT,text=True)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox']);page=browser.new_page(viewport={'width':1366,'height':900})
  def load(id=''):
   page.goto('about:blank');page.set_content(render(id));page.add_style_tag(content=(ROOT/'public/assets/style.css').read_text());page.add_script_tag(content=(ROOT/'public/assets/engine.js').read_text());page.add_script_tag(content=(ROOT/'public/assets/app.js').read_text())
  load();assert page.locator('.tool-card').count()==317
  page.fill('#search','word counter');assert page.locator('.tool-card:visible').count()==1
  load('word-counter');page.fill('#f-text','hello world');page.click('button[type=submit]');page.wait_for_function('document.getElementById("result").value === "2"');
  page.set_viewport_size({'width':390,'height':844})
  load()
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  load('percentage')
  page.fill('#f-a','200')
  page.fill('#f-b','10')
  page.click('button[type=submit]')
  page.wait_for_function('document.getElementById("result").value === "20"')
  browser.close()
 return offline_browser_tests()

def offline_browser_tests():
 from playwright.sync_api import sync_playwright
 from socket import socket
 with socket() as sock:
  sock.bind(('127.0.0.1', 0))
  port = sock.getsockname()[1]
 base = f'http://127.0.0.1:{port}/'
 server = subprocess.Popen(['php','-S',f'127.0.0.1:{port}','-t',str(ROOT/'public')],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
 rows = []
 try:
  for _ in range(50):
   try:
    with urllib.request.urlopen(base+'health.php', timeout=1):
     break
   except OSError:
    time.sleep(.1)
  with sync_playwright() as pw:
   browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--no-proxy-server'])
   context = browser.new_context(viewport={"width":390,"height":844}, screen={"width":430,"height":932}, device_scale_factor=2)
   page = context.new_page()
   page.goto(base+'offline.html')
   page.wait_for_function('!!navigator.serviceWorker.controller',timeout=12000)
   context.set_offline(True)
   page.reload()
   entries = page.evaluate('offlineCatalog.map(tool => tool.id)')
   assert sorted(entries) == sorted(t['id'] for t in T if t['engine']=='browser')
   for t in (t for t in T if t['engine']=='browser'):
    try:
     result = page.evaluate("""async ({t,v}) => {
       const input = new File(['hello'], 'sample.txt', {type:'text/plain'});
       function checkResult(result) {
         if (typeof result === 'string') return result;
         if (!(result?.blob instanceof Blob) || typeof result.name !== 'string' || !result.name) {
           throw Error('Missing downloadable output');
         }
         return {name:result.name, bytes:result.blob.size};
       }
       async function reject(values, files, expected) {
         let message;
         try { await runTool(t, values, files); }
         catch (error) { message = error.message; }
         if (message !== expected) throw Error('Expected '+expected+', got '+message);
       }
       const sample = checkResult(await runTool(t,v,[input]));
       const fields = t.fields.filter(f => f.type !== 'file');
       const edges = [];
       if (fields.length) {
         const key = fields[0].name;
         await reject({...v,[key]:'x'.repeat(200001)}, [input], 'Input too long');
         await reject({...v,[key]:[]}, [input], 'Invalid input');
         edges.push('oversized-input', 'malformed-input-type');
         const numeric = fields.find(f => f.type === 'number');
         if (numeric) {
           for (const value of ['', '1e999', 'x']) {
             await reject({...v,[numeric.name]:value}, [input], 'Enter a finite number');
           }
           edges.push('blank-and-nonfinite-number');
         }
       }
       if (t.fields.some(f => f.type === 'file')) {
         await reject(v, [], 'Select a file');
         await reject(v, [new File([], 'empty.txt')], 'Select a file');
         edges.push('missing-and-empty-file');
       }
       if (t.id === 'browser-info') {
         if (JSON.parse(sample).online !== false) throw Error('Expected disconnected browser');
         edges.push('offline-browser-info');
       }
       if (t.id === 'screen-info') {
         const screen = JSON.parse(sample);
         if (screen.width !== 430 || screen.height !== 932 || screen.pixelRatio !== 2) {
           throw Error('Incorrect scaled screen information');
         }
         edges.push('scaled-mobile-screen');
       }
       if (!edges.length) throw Error('Edge coverage missing');
       return {sample,edges};
     }""", {'t':t,'v':values(t)})
     rows.append({'id':t['id'],'status':'pass','sample':str(result['sample'])[:150],'edge_cases':result['edges']})
    except Exception as error:
     rows.append({'id':t['id'],'status':'fail','error':str(error)[:400]})
   browser.close()
 finally:
  server.terminate()
  server.wait(timeout=5)
 return rows

def server_tests():
 from PIL import Image,ImageDraw
 import pymupdf as fitz
 from docx import Document
 from openpyxl import Workbook
 from pptx import Presentation
 with tempfile.TemporaryDirectory() as td:
  base=pathlib.Path(td);img=base/'sample.png';im=Image.new('RGB',(320,240),'white');ImageDraw.Draw(im).text((15,20),'Hello world',fill='black');im.save(img)
  pdf=base/'sample.pdf';doc=fitz.open();pg=doc.new_page();pg.insert_text((50,50),'Hello world');pg.insert_image(fitz.Rect(50,70,210,190),filename=str(img));
  for x in [50,150,250]:pg.draw_line((x,250),(x,310));
  for y in [250,280,310]:pg.draw_line((50,y),(250,y));
  for x,y,z in [(60,270,'Name'),(160,270,'Value'),(60,300,'Alpha'),(160,300,'10')]:pg.insert_text((x,y),z)
  doc.new_page().insert_text((50,50),'Page two');doc.save(pdf);encrypted=base/'encrypted.pdf';doc.save(encrypted,encryption=fitz.PDF_ENCRYPT_AES_256,user_pw='test-password',owner_pw='test-password');doc.close()
  d=Document();d.add_paragraph('Hello');d.save(base/'sample.docx');w=Workbook();w.active.append(['Name','Value']);w.active.append(['Alpha',10]);w.save(base/'sample.xlsx');r=Presentation();sl=r.slides.add_slide(r.slide_layouts[0]);sl.shapes.title.text='Hello';r.save(base/'sample.pptx')
  vid=base/'sample.mp4';subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i','color=c=blue:s=320x240:r=12','-f','lavfi','-i','sine=frequency=440:sample_rate=44100','-t','2','-c:v','libx264','-c:a','aac',str(vid)],check=True)
  def one(t):
   with tempfile.TemporaryDirectory(dir=base) as dd:
    p=pathlib.Path(dd);op=t['id'];src=img if t['category']=='Image' or op=='images-pdf' else vid if t['category']=='Video' else encrypted if op=='pdf-unlock' else base/'sample.docx' if op=='word-pdf' else base/'sample.xlsx' if op=='excel-pdf' else base/'sample.pptx' if op=='ppt-pdf' else pdf
    fs=[]
    if any(f['type']=='file' for f in t['fields']):
     for i in range(2 if op in ['pdf-merge','images-pdf'] else 1):
      x=p/f'input-{i}{src.suffix}';shutil.copy(src,x);fs.append(x.name)
    job = {'id':op,'dir':str(p),'files':fs,'values':values(t)}
    edges = []
    try:
     def rejected(changes, expected):
      try:
       process({**job, **changes})
      except ValueError as error:
       assert str(error) == expected, (expected, str(error))
      else:
       raise AssertionError(f'Expected rejection: {expected}')
     field = next((f['name'] for f in t['fields'] if f['type'] != 'file'), None)
     if field:
      rejected({'values':{**job['values'], field: 'x'*200001}}, 'Invalid input')
      rejected({'values':{**job['values'], field: []}}, 'Invalid input')
      edges += ['oversized-input', 'malformed-input-type']
     if fs:
      rejected({'files':[]}, 'Invalid file count')
      rejected({'files':['invalid-upload']}, 'Invalid upload name')
      empty = p/'input-99.bin'
      empty.touch()
      rejected({'files':[empty.name]}, 'Invalid upload size')
      edges += ['missing-file','invalid-upload-name','empty-file']
     assert edges
     q=process(job);assert q.is_file();assert q.stat().st_size>0 or q.suffix=='.txt';
     if q.suffix=='.pdf':
      with fitz.open(q) as z:assert len(z)>0
     elif q.suffix in ['.png','.jpg','.webp','.gif','.ico','.avif','.bmp','.ppm','.tiff']:
      with Image.open(q) as i:i.verify()
     elif q.suffix in ['.zip','.docx','.xlsx']:
      import zipfile
      with zipfile.ZipFile(q) as z:assert z.testzip() is None
     return {'id':op,'status':'pass','sample':q.suffix+' '+str(q.stat().st_size)+' bytes','edge_cases':edges}
    except Exception as e:return {'id':op,'status':'blocked' if str(e).startswith('Missing engine: ') else 'fail','error':str(e)[:400],'edge_cases':edges}
  with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:return list(pool.map(one,[t for t in T if t['engine']=='server']))
if __name__=='__main__':
 import argparse
 parser = argparse.ArgumentParser()
 parser.add_argument('--output', type=pathlib.Path, default=ROOT/'TOOL_TEST_RESULTS.json')
 parser.add_argument('--engine', choices=['all','browser','server'], default='all')
 args = parser.parse_args()
 rows = []
 if args.engine != 'server':
  rows.extend(browser_tests())
 if args.engine != 'browser':
  rows.extend(server_tests())
 args.output.write_text(json.dumps(rows, indent=2, ensure_ascii=False)+'\n')
 print('PASS', sum(x['status']=='pass' for x in rows), 'TOTAL', len(rows))
 print(json.dumps([x for x in rows if x['status']!='pass'], indent=2))
 sys.exit(any(x['status']!='pass' for x in rows))
