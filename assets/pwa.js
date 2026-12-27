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
