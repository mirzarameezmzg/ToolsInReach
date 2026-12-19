'use strict';
(() => {
  const nav = document.querySelector('.nav nav');
  if (!nav) return;
  let promptEvent = null, registration = null, reloading = false;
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
  const update = make('button','Update App',nav,{id:'pwa-update',type:'button',class:'ghost',hidden:''});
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
  let busy = false;
  function updateStatus(label, message = label) {
    update.textContent = label;
    update.title = message;
    status.textContent = message;
  }
  function freshReload() {
    if (reloading) return;
    reloading = true;
    const url = new URL(location.href);
    url.searchParams.set('app-update', Date.now().toString(36));
    location.replace(url.href);
  }
  function timeout(promise, ms) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Update timed out')), ms);
      Promise.resolve(promise).then(value => { clearTimeout(timer); resolve(value); },
        error => { clearTimeout(timer); reject(error); });
    });
  }
  function waitForInstall(worker) {
    return new Promise((resolve, reject) => {
      function check() {
        if (!['installed', 'activating', 'activated', 'redundant'].includes(worker.state)) return;
        worker.removeEventListener('statechange', check);
        if (worker.state === 'redundant') reject(new Error('Download failed'));
        else resolve();
      }
      worker.addEventListener('statechange', check);
      check();
    });
  }
  function register() {
    return navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg => {
      registration = reg;
      return reg;
    });
  }
  update.hidden = false;
  update.addEventListener('click', async () => {
    if (busy) return;
    if (!navigator.onLine) {
      updateStatus('Update App (offline)', 'Connect to the internet, then try Update App again.');
      return;
    }
    busy = true;
    update.disabled = true;
    updateStatus('Checking…','Checking for a ToolsInReach update.');
    const controller = new AbortController();
    try {
      const reg = registration || await timeout(register(), 15000);
      if (!reg.waiting) await timeout(reg.update(), 15000);
      if (reg.installing) await timeout(waitForInstall(reg.installing), 20000);
      const worker = reg.waiting;
      if (!worker) {
        updateStatus('Up to date', 'ToolsInReach is up to date. You can check again at any time.');
        return;
      }
      if (!window.confirm('Reload ToolsInReach to install the update? Unsaved inputs may be lost.')) {
        updateStatus('Update App', 'Update available. Your current work hasn’t changed.');
        return;
      }
      updateStatus('Updating…');
      const changed = new Promise(resolve => {
        function onChange() {
          if (navigator.serviceWorker.controller === worker) {
            navigator.serviceWorker.removeEventListener('controllerchange', onChange);
            resolve();
          }
        }
        navigator.serviceWorker.addEventListener('controllerchange', onChange, {signal: controller.signal});
        onChange();
      });
      worker.postMessage({type:'SKIP_WAITING'});
      await timeout(changed, 15000);
      freshReload();
    } catch {
      updateStatus('Retry Update', 'Couldn’t update ToolsInReach. Check your connection and try again.');
    } finally {
      controller.abort();
      if (!reloading) { busy = false; update.disabled = false; }
    }
  });
  register().catch(() => { status.textContent='Offline resources could not be installed. Try again when online.'; });
  window.addEventListener('online', () => {
    if (!busy) updateStatus('Update App');
    registration?.update().catch(()=>{});
  });
  document.addEventListener('visibilitychange', () => {
    if(document.visibilityState === 'visible' && navigator.onLine) registration?.update().catch(()=>{});
  });
})();
