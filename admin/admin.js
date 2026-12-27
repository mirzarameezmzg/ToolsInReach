'use strict';
(()=>{
 const PROJECT='https://qdvahkadlbiqqpobfhzw.supabase.co',KEY='sb_publishable_q0SLsAlU1tgumkNtx1hOMw_DYZ7Ik8j',REDIRECT='https://toolsinreach.online/admin/';
 const catalog=[{id:'pdf-merge',name:'Merge PDFs',category:'PDF'},{id:'image-resize',name:'Resize Image',category:'Image'},{id:'file-download',name:'Universal File Downloader',category:'Utility'},...offlineCatalog].map(({id,name,category})=>({id,name,category}));
 const ids=new Set(catalog.map(t=>t.id)),$=id=>document.getElementById(id),client=window.supabase.createClient(PROJECT,KEY,{auth:{storage:window.sessionStorage,persistSession:true,detectSessionInUrl:true,autoRefreshToken:true,flowType:'implicit',storageKey:'tir-admin-auth-v1'}});
 let session=null,baseline=null,selected=new Set(),busy=false,authorized=false,sequence=0,signOutMessage='';
 function text(id,value){$(id).textContent=value??''}
 function msg(id,value,error=false){text(id,value);$(id).classList.toggle('error',error)}
 function signedOut(message=''){session=null;authorized=false;baseline=null;$('dashboard').hidden=true;$('loading').hidden=true;$('login').hidden=false;$('logout').hidden=true;msg('login-status',message,!!message);}
 function setTheme(dark){document.documentElement.classList.toggle('dark',dark);$('theme').textContent=dark?'☀':'☾';$('theme').setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');try{localStorage.setItem('tir-admin-theme',dark?'dark':'light')}catch{}}
 let dark=false;try{dark=localStorage.getItem('tir-admin-theme')==='dark'}catch{}setTheme(dark);$('theme').addEventListener('click',()=>setTheme(!document.documentElement.classList.contains('dark')));
 for(const cat of [...new Set(catalog.map(t=>t.category))].sort()){const opt=document.createElement('option');opt.value=cat;opt.textContent=cat;$('category-filter').append(opt)}
 function draft(){return {headline:$('headline').value.trim(),description:$('description').value.trim(),announcement:$('announcement').value.trim(),hidden_tools:[...selected].sort()}}
 function initial(row){return {headline:row.headline,description:row.description,announcement:row.announcement||'',hidden_tools:[...(row.hidden_tools||[])].filter(x=>ids.has(x)).sort()}}
 function dirty(){return baseline&&JSON.stringify(draft())!==JSON.stringify(initial(baseline))}
 function update(){
   const d=draft();text('preview-headline',d.headline);text('preview-description',d.description);text('preview-announcement',d.announcement);$('preview-announcement').hidden=!d.announcement;
   text('public-count',catalog.length-selected.size);text('hidden-count',selected.size);text('revision',baseline?.revision??'—');
   const changed=!!dirty(),valid=!!d.headline&&d.headline.length<=100&&!!d.description&&d.description.length<=180&&d.announcement.length<=240&&selected.size<=218;
   text('draft-status',selected.size>218?'Keep at least one tool publicly listed':changed?'Unpublished changes':'No unpublished changes');$('publish').disabled=!authorized||busy||!changed||!valid;$('discard').disabled=busy||!changed;$('reload-settings').disabled=busy||!authorized;
 }
 function filtered(){let q=$('tool-search').value.trim().toLowerCase(),c=$('category-filter').value;return catalog.filter(t=>(!c||t.category===c)&&(!q||[t.name,t.category,t.id].join(' ').toLowerCase().includes(q)))}
 function renderTools(){
   const rows=filtered();const fragment=document.createDocumentFragment();
   for(const t of rows){const label=document.createElement('label');label.className='tool-row';const info=document.createElement('div');const name=document.createElement('strong');name.textContent=t.name;const cat=document.createElement('span');cat.textContent=t.category;info.append(name,cat);const box=document.createElement('input');box.type='checkbox';box.checked=!selected.has(t.id);box.setAttribute('aria-label','Show '+t.name+' in the public directory');box.addEventListener('change',()=>{if(box.checked)selected.delete(t.id);else selected.add(t.id);update()});label.append(info,box);fragment.append(label)}
   $('tool-list').replaceChildren(fragment);text('matches-count',rows.length+' matching');
 }
 function loadDraft(row){baseline=row;const d=initial(row);$('headline').value=d.headline;$('description').value=d.description;$('announcement').value=d.announcement;selected=new Set(d.hidden_tools);renderTools();update()}
 async function history(){const {data,error}=await client.from('tir_admin_audit').select('revision,changed_at').order('revision',{ascending:false}).limit(15);if(!authorized)return;const list=$('history-list');list.replaceChildren();if(error){const li=document.createElement('li');li.textContent='History unavailable.';list.append(li);return}if(!data?.length){const li=document.createElement('li');li.textContent='No configuration changes published yet.';list.append(li);return}for(const row of data){const li=document.createElement('li'),a=document.createElement('strong'),b=document.createElement('span');a.textContent='Revision '+row.revision;b.textContent=new Date(row.changed_at).toLocaleString();li.append(a,b);list.append(li)}}
 async function loadSettings(){const {data,error}=await client.from('tir_site_config').select('id,headline,description,announcement,hidden_tools,revision,updated_at').eq('id',1).single();if(error)throw error;loadDraft(data);await history()}
 async function check(s){
   if(s&&authorized&&s.user?.id===session?.user?.id){session=s;return}
   const checkId=++sequence;if(!s){signedOut();return}session=s;
   $('loading').hidden=false;$('login').hidden=true;$('dashboard').hidden=true;
   const {data:identity,error:identityError}=await client.auth.getUser();if(checkId!==sequence)return;
   if(identityError||!identity?.user){signedOut('Your session has expired. Request a new sign-in link.');return}
   const {data:member,error:memberError}=await client.from('tir_admins').select('user_id').eq('user_id',identity.user.id).maybeSingle();if(checkId!==sequence)return;
   if(memberError||!member){signOutMessage='This account is not authorized to manage ToolsInReach.';signedOut(signOutMessage);await client.auth.signOut({scope:'local'});return}
   authorized=true;
   try{await loadSettings();if(checkId!==sequence)return;$('loading').hidden=true;$('login').hidden=true;$('dashboard').hidden=false;$('logout').hidden=false;text('connection','Connected');update()}
   catch{signedOut('Could not load the administrator configuration. Try again.')}
 }
 $('login-form').addEventListener('submit',async e=>{
   e.preventDefault();$('send-link').disabled=true;msg('login-status','Requesting secure link…');
   try{const {error}=await client.auth.signInWithOtp({email:$('admin-email').value.trim(),options:{shouldCreateUser:false,emailRedirectTo:REDIRECT}});if(error)msg('login-status','Could not send the link. Check the authorized email and try again later.',true);else msg('login-status','Check your inbox for the secure sign-in link. Open it in this browser.')}
   catch{msg('login-status','Could not connect. Try again later.',true)}finally{$('send-link').disabled=false}
 });
 $('logout').addEventListener('click',async()=>{if(dirty()&&!confirm('Discard unpublished changes and sign out?'))return;await client.auth.signOut({scope:'local'});signedOut()});
 for(const id of ['headline','description','announcement'])$(id).addEventListener('input',update);
 $('tool-search').addEventListener('input',renderTools);$('category-filter').addEventListener('change',renderTools);
 $('show-all').addEventListener('click',()=>{for(const t of filtered())selected.delete(t.id);renderTools();update()});
 $('hide-all').addEventListener('click',()=>{for(const t of filtered())selected.add(t.id);renderTools();update()});
 $('discard').addEventListener('click',()=>{if(baseline){loadDraft(baseline);msg('publish-status','Draft discarded.')}});
 $('reload-settings').addEventListener('click',async()=>{if(dirty()&&!confirm('Discard unpublished changes and reload published settings?'))return;busy=true;update();try{await loadSettings();msg('publish-status','Published settings reloaded.')}catch{msg('publish-status','Unable to reload settings.',true)}finally{busy=false;update()}});
 $('publish').addEventListener('click',async()=>{
   if(!authorized||!baseline||busy||!dirty())return;const d=draft();if(!d.headline||!d.description||d.headline.length>100||d.description.length>180||d.announcement.length>240||selected.size>218)return;
   if(!confirm('Publish these changes to the live ToolsInReach directory?'))return;busy=true;update();msg('publish-status','Publishing…');
   try{
    const {data,error}=await client.from('tir_site_config').update(d).eq('id',1).eq('revision',baseline.revision).select('id,headline,description,announcement,hidden_tools,revision,updated_at').maybeSingle();
    if(error)throw error;if(!data){msg('publish-status','Another revision was published first. Reload published settings before trying again.',true);return}
    loadDraft(data);try{localStorage.setItem('tir-public-config-v1',JSON.stringify({data,time:Date.now()}))}catch{}
    msg('publish-status','Published revision '+data.revision+'. Visitors receive it on the next settings refresh.');await history();
   }catch{msg('publish-status','Publish failed. Your draft has been retained.',true)}finally{busy=false;update()}
 });
 window.addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue=''}});
 client.auth.onAuthStateChange((event,s)=>{if(event==='SIGNED_OUT'){++sequence;signedOut(signOutMessage);signOutMessage=''}else if(event==='SIGNED_IN'||event==='INITIAL_SESSION'){setTimeout(()=>check(s),0)}else if(event==='TOKEN_REFRESHED')session=s});
})();
