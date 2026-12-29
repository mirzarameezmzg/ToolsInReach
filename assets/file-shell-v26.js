/* Generated from app.js, pwa.js, header-v1.js; edit source files and rebuild. */
'use strict';
let dark=false;try{dark=localStorage.getItem('theme')==='dark'}catch{}document.body.classList.toggle('dark',dark);document.getElementById('theme')?.addEventListener('click',()=>{dark=!dark;document.body.classList.toggle('dark',dark);try{localStorage.setItem('theme',dark?'dark':'light')}catch{}});
let search=document.getElementById('search');if(search){search.addEventListener('input',()=>{let q=search.value.trim().toLowerCase(),n=0;document.querySelectorAll('.tool-card').forEach(x=>{x.hidden=!x.dataset.search.includes(q);if(!x.hidden)n++});document.getElementById('count').textContent=n+' tools';document.getElementById('empty').hidden=n!==0})}
let enginePromise=null;function ensureToolsEngine(){if(typeof runTool==='function')return Promise.resolve();if(!enginePromise)enginePromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='assets/engine-v17.js';script.onload=()=>typeof runTool==='function'?resolve():reject(new Error('Tool processing could not load'));script.onerror=()=>{enginePromise=null;reject(new Error('Tool processing could not load; please try again online'))};document.head.append(script)});return enginePromise}
const form=document.getElementById('tool-form');if(form){ensureToolsEngine().catch(()=>{});let tool=JSON.parse(form.dataset.tool),result=document.getElementById('result'),status=document.getElementById('status'),copy=document.getElementById('copy'),download=document.getElementById('download'),preview=document.getElementById('preview'),submit=form.querySelector('[type=submit]'),blob=null,name='',objectURL=null,busy=false;
function reset(){if(objectURL)URL.revokeObjectURL(objectURL);objectURL=null;blob=null;name='';result.value='';preview.replaceChildren();copy.disabled=true;download.disabled=true;status.textContent='';const hint=document.querySelector('.tool-output-panel .tool-panel-hint');if(hint)hint.textContent='Your result will appear here.'}
function output(b,n){blob=b;name=n;download.disabled=false;if(b.type.startsWith('image/')&&!b.type.includes('svg')){objectURL=URL.createObjectURL(b);let i=document.createElement('img');i.src=objectURL;i.alt='Processed output';preview.append(i)}}
form.addEventListener('reset',e=>{if(busy)e.preventDefault();else reset()});form.addEventListener('submit',async ev=>{ev.preventDefault();if(busy)return;reset();busy=true;submit.disabled=true;status.textContent='Processing…';try{let fd=new FormData(form),v={},files=fd.getAll('files[]').filter(x=>x instanceof File&&x.name);for(let f of tool.fields){if(f.type!=='file')v[f.name]=fd.get(f.name)}if(tool.fields.some(x=>x.type==='file')&&!files.length)throw Error('Select a file');if(tool.op!=='file-size'&&(files.some(x=>x.size>25*1024*1024)||files.reduce((n,f)=>n+f.size,0)>50*1024*1024))throw Error('Local file size limit exceeded');if(tool.engine==='server'){let r=await fetch('process.php',{method:'POST',body:fd});if(!r.ok){let j=await r.json().catch(()=>({error:'Server rejected the job'}));throw Error(j.error)}let b=await r.blob(),n=r.headers.get('X-Result-Name')||'result.bin';output(b,n);if(n.endsWith('.txt')){result.value=await b.text();copy.disabled=false}else result.value='File ready: '+n}else{await ensureToolsEngine();let x=await runTool(tool,v,files);if(typeof x==='object'&&x.blob){output(x.blob,x.name);result.value='File ready: '+x.name}else{result.value=String(x);copy.disabled=false;output(new Blob([result.value],{type:'text/plain;charset=utf-8'}),tool.id+'.txt')}}status.textContent='Completed.';const resultHint=document.querySelector('.tool-output-panel .tool-panel-hint');if(resultHint)resultHint.textContent='Result ready. Copy or download below.';if(matchMedia('(max-width: 760px)').matches){document.querySelector('.tool-output-panel')?.scrollIntoView({block:'start',behavior:'auto'})}if(form.querySelector('[name=csrf]')?.value){let log=new FormData();log.set('csrf',form.querySelector('[name=csrf]').value);log.set('id',tool.id);fetch('activity.php',{method:'POST',body:log}).catch(()=>{})}}catch(e){status.textContent='Error: '+e.message}finally{busy=false;submit.disabled=tool.engine==='server'&&form.dataset.serverEnabled!=='1'}});
copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(result.value);status.textContent='Copied.'}catch{status.textContent='Clipboard unavailable. Select and copy the output manually.'}});download.addEventListener('click',()=>{if(!blob)return;let u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)});
}

;
'use strict';
(() => {
  const nav = document.querySelector('.nav nav');
  if (!nav) return;
  let promptEvent = null, registration = null;
  const standalone = window.matchMedia('(display-mode: standalone)');
  let installed = standalone.matches || navigator.standalone === true;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(navigator.userAgent);
  const mac = /Mac/i.test(navigator.platform || navigator.userAgent);
  const make = (tag, text, parent, attrs = {}) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    parent.append(el); return el;
  };
  const install = make('button', '↓ Install App', nav, {id:'pwa-install', type:'button', class:'pwa-install', 'aria-haspopup':'dialog'});
  const dialog = make('dialog', '', document.body, {id:'pwa-dialog', class:'pwa-dialog', 'aria-labelledby':'pwa-heading'});
  make('h2', 'Install ToolsInReach', dialog, {id:'pwa-heading'});
  make('p', 'Open your tools from your home screen or desktop, in a standalone app window.', dialog);
  const instructions = make('p', '', dialog, {id:'pwa-instructions', role:'status'});
  make('p', 'Browser tools are available offline after ToolsInReach has downloaded its offline files.', dialog);
  const close = make('button','Close',dialog,{type:'button',class:'secondary'});
  close.addEventListener('click', () => dialog.close());
  const status = make('span','',nav,{class:'sr-only',role:'status',id:'pwa-status'});
  const notice = make('div','Offline — local tools only.',document.body,{class:'pwa-offline-status',role:'status',hidden:''});
  function sync() { installed = installed || standalone.matches || navigator.standalone === true; install.hidden = installed; }
  function syncNetwork() { notice.hidden = navigator.onLine; }
  function help(message) {
    if (message) instructions.textContent = message;
    else if (!window.isSecureContext) instructions.textContent = 'Installation requires HTTPS. Open the secure website in your browser.';
    else if (ios) instructions.textContent = 'In Safari, tap Share, then Add to Home Screen, enable Open as Web App if shown, and tap Add.';
    else if (android) instructions.textContent = 'In Chrome, open the three-dot menu and choose Install app or Add to Home screen.';
    else if (mac) instructions.textContent = 'In Safari, choose File → Add to Dock. In Chrome or Edge, use the install icon in the address bar or the browser menu.';
    else instructions.textContent = 'In Chrome or Edge, use the install icon in the address bar or open the browser menu and choose Install this site as an app. If unavailable, try a supported browser.';
    if (!dialog.open) dialog.showModal();
  }
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); promptEvent = event; sync(); });
  window.addEventListener('appinstalled', () => { promptEvent = null; installed = true; sync(); if(dialog.open)dialog.close(); status.textContent = 'ToolsInReach installed.'; });
  standalone.addEventListener('change', sync);
  install.addEventListener('click', async () => {
    if (!promptEvent) { help(); return; }
    const event = promptEvent; promptEvent = null;
    install.disabled = true;
    try { await event.prompt(); const choice = await event.userChoice; if(choice.outcome === 'accepted') { status.textContent = 'Installation accepted.'; } else { status.textContent = 'Installation dismissed. You can install later.'; } }
    catch { help(); } finally { install.disabled = false; }
  });
  window.addEventListener('online',syncNetwork); window.addEventListener('offline',syncNetwork); sync(); syncNetwork();
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  // Public users never see a release/update control. Browser lifecycle refreshes
  // the offline app quietly; do not interrupt active tool jobs or reload tabs.
  let registrationPromise=null;
  const UPDATE_INTERVAL=15*60*1000;
  let lastCheck=0;try{lastCheck=Number(sessionStorage.getItem('tir-update-check')||0)}catch{}
  function markChecked(){lastCheck=Date.now();try{sessionStorage.setItem('tir-update-check',String(lastCheck))}catch{}}
  function activateWhenSafe(){
    if(!registration?.waiting || !document.getElementById('directory-search'))return;
    // Never force a reload. The worker itself checks that no other app tab is open.
    registration.waiting.postMessage({type:'ACTIVATE_WHEN_SAFE'});
  }
  function watch(reg){
    registration=reg;
    function watchWorker(worker){if(worker)worker.addEventListener('statechange',activateWhenSafe)}
    watchWorker(reg.installing);
    reg.addEventListener('updatefound',()=>watchWorker(reg.installing));
    activateWhenSafe();return reg;
  }
  function backgroundCheck(){
    if(!registration||!navigator.onLine)return;
    if(registration.waiting){activateWhenSafe();return;}
    if(Date.now()-lastCheck<UPDATE_INTERVAL)return;
    markChecked();registration.update().then(activateWhenSafe).catch(()=>{});
  }
  function register(){
    if(registrationPromise)return registrationPromise;
    registrationPromise=navigator.serviceWorker.getRegistration().then(reg=>{
      if(reg)return reg;markChecked();return navigator.serviceWorker.register('sw.js',{updateViaCache:'none'});
    }).then(watch).catch(e=>{registrationPromise=null;throw e});
    return registrationPromise;
  }
  function startRegistration(){
    const start=()=>register().then(backgroundCheck).catch(()=>{});
    if('requestIdleCallback' in window)requestIdleCallback(start,{timeout:1500});else setTimeout(start,0);
  }
  if(document.readyState==='complete')startRegistration();else window.addEventListener('load',startRegistration,{once:true});
  window.addEventListener('online',backgroundCheck);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')backgroundCheck()});
})();

;
'use strict';
(() => {
  const header=document.querySelector('.directory-header'), toggle=document.getElementById('header-menu-toggle'), links=document.getElementById('header-menu-links'), cats=document.getElementById('header-categories');
  if(!header||!toggle||!links||!cats)return;
  const mobile=window.matchMedia('(max-width: 960px)');
  const summary=cats.querySelector('summary');
  header.classList.add('header-enhanced');
  toggle.hidden=false;
  function setOpen(open,focus=false){
    header.classList.toggle('menu-open',open);
    toggle.setAttribute('aria-expanded',String(open));
    if(!open)cats.open=false;
    if(focus)toggle.focus();
  }
  toggle.addEventListener('click',()=>setOpen(!header.classList.contains('menu-open')));
  links.addEventListener('click',e=>{
    if(e.target.closest('a')){cats.open=false;setOpen(false);}
  });
  document.addEventListener('click',e=>{
    if(!cats.contains(e.target))cats.open=false;
    if(mobile.matches&&!header.contains(e.target))setOpen(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return;
    if(cats.open){cats.open=false;summary.focus();}
    else if(mobile.matches&&header.classList.contains('menu-open'))setOpen(false,true);
  });
  mobile.addEventListener('change',()=>setOpen(false));
})();

// Shared mobile app shell: available in the browser and installed standalone app.
(() => {
  const header = document.querySelector('.directory-header');
  const desktopNav = header?.querySelector('.nav nav');
  const theme = document.getElementById('theme');
  if (!desktopNav || !theme) return;
  const paths = {
    home:'M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
    search:'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
    categories:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    tools:'M4 6h16M4 12h16M4 18h16M3 6h.01M3 12h.01M3 18h.01',
    more:'M5 12h.01M12 12h.01M19 12h.01',
    moon:'M20.5 15.4A9 9 0 0 1 8.6 3.5 9 9 0 1 0 20.5 15.4z',
    sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z'
  };
  const icon = key => {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const path=document.createElementNS(svg.namespaceURI,'path');
    for (const [k,v] of Object.entries({viewBox:'0 0 24 24',width:'22',height:'22',fill:'none',stroke:'currentColor','stroke-width':key==='more'?'3':'1.9','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'})) svg.setAttribute(k,v);
    path.setAttribute('d',paths[key]);svg.append(path);return svg;
  };
  function syncTheme(){
    const dark=document.body.classList.contains('dark');
    const label=dark?'Switch to light theme':'Switch to dark theme';
    theme.replaceChildren(icon(dark?'sun':'moon'));theme.setAttribute('aria-label',label);theme.title=label;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',getComputedStyle(document.body).getPropertyValue('--bg').trim());
  }
  theme.addEventListener('click',syncTheme);syncTheme();
  const localFileTool=location.pathname.endsWith('/merge-pdf.html')?'pdf-merge':location.pathname.endsWith('/resize-image.html')?'image-resize':location.pathname.endsWith('/file-download.html')?'file-download':null;
  if(localFileTool){try{const history=JSON.parse(localStorage.getItem('tir-recent-v1')||'[]');localStorage.setItem('tir-recent-v1',JSON.stringify([localFileTool,...history.filter(id=>id!==localFileTool)].slice(0,6)))}catch{}}
  const media=matchMedia('(max-width: 760px)');
  const bar=document.createElement('nav');bar.className='mobile-app-bar';bar.setAttribute('aria-label','App navigation');
  const entries=[
    ['home','Home','./'],['search','Search','./#search-tools'],['categories','Categories','./#categories'],['tools','Tools','./#directory'],['more','More',null]
  ];
  const links={};let more;
  for(const [key,label,href] of entries){
    const el=document.createElement(href?'a':'button');el.className='app-tab';el.dataset.tab=key;
    if(href)el.href=href;else{el.type='button';el.setAttribute('aria-haspopup','dialog');more=el;}
    const text=document.createElement('span');text.textContent=label;el.append(icon(key),text);bar.append(el);links[key]=el;
  }
  const sheet=document.createElement('dialog');sheet.className='mobile-app-sheet';sheet.id='mobile-app-sheet';sheet.setAttribute('aria-labelledby','mobile-app-heading');
  more.setAttribute('aria-controls',sheet.id);
  const heading=document.createElement('h2');heading.id='mobile-app-heading';heading.textContent='ToolsInReach';
  const sub=document.createElement('p');sub.textContent='Your tools, ready whenever you need them.';
  const popular=document.createElement('a');popular.href='./#quick-access';popular.textContent='Popular tools';
  const recent=document.createElement('a');recent.href='./#recent-tools';recent.textContent='Recently opened';
  const controls=document.createElement('div');controls.className='mobile-app-controls';
  const close=document.createElement('button');close.type='button';close.className='ghost';close.textContent='Close';
  sheet.append(heading,sub,popular,recent,controls,close);
  document.body.append(bar,sheet);header.classList.add('app-nav-ready');document.body.classList.add('app-nav-ready');
  function responsive(){if(!media.matches&&sheet.open)sheet.close();}
  function activate(){
    const hash=location.hash;
    const onHome=!!document.getElementById('directory-search');
    const key=hash==='#search-tools'?'search':hash==='#categories'?'categories':hash==='#directory'?'tools':onHome?'home':'tools';
    for(const [id,el] of Object.entries(links)){if(id===key)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');}
  }
  more.addEventListener('click',()=>{try{recent.hidden=!(JSON.parse(localStorage.getItem('tir-recent-v1')||'[]').length)}catch{recent.hidden=true}if(!sheet.open)sheet.showModal()});
  close.addEventListener('click',()=>sheet.close());
  sheet.addEventListener('click',e=>{
    const link=e.target.closest('a');
    if(link){const input=document.getElementById('directory-search');if(input?.value){input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));}}
    if(e.target===sheet || link)sheet.close()
  });
  const searchClick=links.search;
  searchClick.addEventListener('click',e=>{
    const input=document.getElementById('directory-search');if(!input)return;
    e.preventDefault();history.replaceState(null,'','#search-tools');
    document.getElementById('search-tools')?.scrollIntoView({block:'start',behavior:'auto'});input.focus({preventScroll:true});activate();
  });
  for(const key of ['categories','tools'])links[key].addEventListener('click',e=>{
    const input=document.getElementById('directory-search');if(!input)return;
    if(input.value){input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));}
    if(key==='tools')document.querySelector('.directory-filter')?.click();
    e.preventDefault();history.replaceState(null,'',key==='tools'?'#directory':'#categories');
    document.getElementById(key==='tools'?'directory':'categories')?.scrollIntoView({block:'start',behavior:'auto'});activate();
  });
  links.home.addEventListener('click',e=>{
    if(!document.getElementById('directory-search'))return;
    e.preventDefault();location.href='./';
  });
  window.addEventListener('hashchange',activate);
  if(location.hash==='#search-tools')requestAnimationFrame(()=>document.getElementById('search-tools')?.scrollIntoView({block:'start',behavior:'auto'}));
  media.addEventListener('change',responsive);responsive();activate();
  if(window.visualViewport){
    const keyboard=()=>document.body.classList.toggle('app-keyboard-open',media.matches&&/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName||'')&&innerHeight-window.visualViewport.height>150);
    visualViewport.addEventListener('resize',keyboard);document.addEventListener('focusout',()=>document.body.classList.remove('app-keyboard-open'));
  }
})();
