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
  const localFileTool=location.pathname.endsWith('/merge-pdf.html')?'pdf-merge':location.pathname.endsWith('/resize-image.html')?'image-resize':null;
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
  const update=document.getElementById('pwa-update');
  function responsive(){
    if(media.matches){if(update)controls.append(update);}
    else {if(update)desktopNav.append(update);if(sheet.open)sheet.close();}
  }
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
