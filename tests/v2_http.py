import json,os,pathlib,re,shutil,subprocess,tempfile,time,requests,hashlib,hmac
ROOT=pathlib.Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as td:
 root=pathlib.Path(td)/'site';shutil.copytree(ROOT,root,ignore=shutil.ignore_patterns('data','settings.json','__pycache__'));(root/'private/data').mkdir()
 env={k:v for k,v in os.environ.items() if not k.startswith('TOOLSHUB_')};env['TOOLSHUB_ADMIN_HASH']=subprocess.check_output(['php','-r','echo password_hash("test-admin-password", PASSWORD_DEFAULT);'],text=True);env['TOOLSHUB_STRIPE_WEBHOOK']='whsec_fixture_only'
 base='http://127.0.0.1:8097/';server=subprocess.Popen(['php','-S','127.0.0.1:8097','-t',str(root/'public')],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);s,a,b=[requests.Session() for _ in range(3)]
 for c in [s,a,b]:c.trust_env=False
 passed=[]
 def ok(n,c):
  assert c,n;passed.append(n)
 def token(c,p):
  r=c.get(base+p,timeout=5);assert r.status_code==200,(p,r.status_code);return re.search(r'name="csrf" value="([a-f0-9]+)"',r.text)[1]
 def post(c,p,**d):return c.post(base+p,data={'csrf':token(c,p),**d},timeout=10)
 def state():return json.loads((root/'private/data/state.json').read_text())
 try:
  for i in range(40):
   try:s.get(base,timeout=1);break
   except requests.RequestException:time.sleep(.15)
  ok('registration','Your account' in post(s,'account.php',action='register',email='test@example.test',password='test-password-123').text)
  user=next(iter(state()['users'].values()));ok('password hashing',user['hash'].startswith('$'))
  ok('history opt-in','Preferences saved' in post(s,'account.php',action='history',save_history='on').text)
  ok('activity record',s.post(base+'activity.php',data={'id':'word-counter','csrf':token(s,'?tool=word-counter')}).status_code==204 and state()['history'][user['id']][0]['tool']=='word-counter')
  ok('CSRF rejection',s.post(base+'account.php',data={'action':'clear','csrf':'wrong'}).status_code==403)
  ok('history clear','History cleared' in post(s,'account.php',action='clear').text and not state()['history'])
  ok('admin gate',b.get(base+'manage.php').status_code==403)
  ok('admin sign-in','Site settings' in post(a,'admin.php',action='login',password='test-admin-password').text)
  ok('CMS save','Saved.' in post(a,'manage.php',action='post',slug='test-article',title='Test article',summary='Summary',body='<script>alert(1)</script>',published='on').text)
  ok('article escaped','&lt;script&gt;alert(1)&lt;/script&gt;' in b.get(base+'blog.php?post=test-article').text)
  ok('draft private','Saved.' in post(a,'manage.php',action='post',slug='draft',title='Draft',summary='',body='Private draft').text and b.get(base+'blog.php?post=draft').status_code==404)
  ok('notifications','Saved.' in post(a,'manage.php',action='notice',message='New tools available').text and 'New tools available' in s.get(base+'account.php').text)
  ok('ads.txt','Saved.' in post(a,'manage.php',action='ad',publisher='ca-pub-1234567890123456',slot='123456').text and 'pub-1234567890123456, DIRECT' in b.get(base+'ads.php').text)
  ok('disabled AI guard','Service not configured' in post(s,'labs.php',action='ai',prompt='Test').text)
  ok('disabled payment guard','Payments are not enabled' in s.get(base+'shop.php').text)
  ok('unsigned webhook rejected',b.post(base+'webhook.php',data='{}').status_code==400)
  p=state();order='fixture-order';p['orders']={};p['orders'][order]={'id':order,'user':user['id'],'currency':'usd','amount':100,'session':'cs_test_fixture','status':'pending'};(root/'private/data/state.json').write_text(json.dumps(p))
  event={'type':'checkout.session.completed','data':{'object':{'id':'cs_test_fixture','metadata':{'order_id':order},'payment_status':'paid','mode':'payment','amount_total':99,'currency':'usd'}}}
  def send(offset=0):
   raw=json.dumps(event,separators=(',',':'));t=int(time.time())+offset;sig=hmac.new(env['TOOLSHUB_STRIPE_WEBHOOK'].encode(),f'{t}.{raw}'.encode(),hashlib.sha256).hexdigest();return b.post(base+'webhook.php',data=raw,headers={'Stripe-Signature':f't={t},v1={sig}'})
  ok('wrong amount rejected',send().status_code==200 and state()['orders'][order]['status']=='pending');event['data']['object']['amount_total']=100
  ok('expired signature rejected',send(-600).status_code==400)
  ok('signed payment applied',send().status_code==200 and state()['orders'][order]['status']=='paid')
  paid_at=state()['orders'][order]['paid_at'];ok('idempotent webhook',send().status_code==200 and state()['orders'][order]['paid_at']==paid_at)
  ok('password change','Password changed.' in post(s,'account.php',action='password',old_password='test-password-123',password='new-password-123').text)
  ok('logout','Sign in or create an account' in post(s,'account.php',action='logout').text)
  ok('old password rejected','Unable to sign in' in post(s,'account.php',action='login',email='test@example.test',password='test-password-123').text)
  ok('new password login','Your account' in post(s,'account.php',action='login',email='test@example.test',password='new-password-123').text)
  ok('admin block','Saved.' in post(a,'manage.php',action='block',id=user['id']).text and 'Sign in or create an account' in s.get(base+'account.php').text)
  ok('admin unblock','Saved.' in post(a,'manage.php',action='block',id=user['id']).text)
  ok('login after unblock','Your account' in post(s,'account.php',action='login',email='test@example.test',password='new-password-123').text)
  ok('account deletion','Sign in or create an account' in post(s,'account.php',action='delete',password='new-password-123').text and not state()['users'] and state()['orders'][order]['user']=='deleted')
  ok('offline assets',all(b.get(base+p).status_code==200 for p in ['offline.html','assets/offline-catalog.js','assets/offline.js','sw.js','assets/icon-192.png']))
  print(json.dumps({'passed':len(passed),'tests':passed},indent=2));(ROOT/'tests/v2-http-report.json').write_text(json.dumps({'passed':len(passed),'tests':passed},indent=2))
 finally:server.terminate();server.wait(timeout=5)
