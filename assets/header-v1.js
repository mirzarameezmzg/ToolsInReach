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
