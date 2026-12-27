'use strict';
(()=>{
const $=id=>document.getElementById(id),MAX_FILE=25*1024*1024,MAX_PAGE=2*1024*1024;
let objectURL='',directController=null,pageController=null,links=[];
const extensions=new Set('pdf doc docx xls xlsx ppt pptx odt ods odp rtf txt csv tsv json xml yaml yml md epub zip rar 7z tar gz bz2 xz png jpg jpeg gif webp avif svg bmp ico tif tiff mp3 wav ogg flac aac m4a mp4 webm mov avi mkv mpeg woff woff2 ttf otf psd ai eps dwg dxf stl obj apk exe msi dmg iso bin dat html htm css js'.split(' '));
const status=(id,msg,error=false)=>{$(id).textContent=msg;$(id).classList.toggle('error',error)};
const publicURL=(value,base)=>{let u;try{u=new URL(value,base)}catch{throw Error('Enter a valid public HTTPS URL.')}
 if(u.protocol!=='https:'||u.username||u.password)throw Error('Use a public HTTPS link without username or password.');
 const h=u.hostname.toLowerCase().replace(/\.$/,'');if(!h.includes('.')||h==='localhost'||/\.(local|localhost|internal|lan|home|test|invalid)$/.test(h)||/^\d+(\.\d+){3}$/.test(h)||h.includes(':'))throw Error('Use a public website domain, not a local or private address.');
 u.hash='';return u};
const ext=u=>{const name=u.pathname.split('/').pop()||'';return name.includes('.')?name.split('.').pop().toLowerCase():''};
const safeName=s=>String(s||'').replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g,'_').replace(/^\.+/,'').trim().slice(0,160)||'download.bin';
const decode=s=>{try{return decodeURIComponent(s)}catch{return s}};
const mime=r=>(r.headers.get('content-type')||'application/octet-stream').split(';')[0].trim();
const filename=(r,u)=>{const cd=r.headers.get('content-disposition')||'',encoded=cd.match(/filename\*=UTF-8''([^;]+)/i),plain=cd.match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i);return safeName(encoded?decode(encoded[1]):plain?(plain[1]||plain[2]):decode(u.pathname.split('/').pop()||'download.bin'))};
const size=n=>n<1024?n+' B':n<1024**2?(n/1024).toFixed(1)+' KiB':(n/1024**2).toFixed(2)+' MiB';
const release=()=>{if(objectURL)URL.revokeObjectURL(objectURL);objectURL='';$('direct-details').hidden=true;$('save-file').removeAttribute('href')};
const resetDirect=()=>{release();$('open-source').hidden=true;$('direct-platform').hidden=true;status('direct-status','')};
const setMode=mode=>{mode=mode==='social'?'social':mode?'page':'direct';for(const k of ['direct','page','social']){$(k+'-form').hidden=k!==mode;$('choose-'+k).setAttribute('aria-pressed',String(k===mode));$('choose-'+k).classList.toggle('secondary',k!==mode)}};
$('choose-direct').onclick=()=>setMode(false);$('choose-page').onclick=()=>setMode(true);$('choose-social').onclick=()=>setMode('social');
const peerId=u=>{const m=u.pathname.match(/^\/(?:w|videos\/watch)\/([A-Za-z0-9-]{12,64})\/?$/);return m?.[1]||null};
let peerController=null;
async function checkPeerTube(u){
 const id=peerId(u);if(!id)return false;
 if(peerController)peerController.abort();const ctl=new AbortController();peerController=ctl;const timer=setTimeout(()=>ctl.abort(),12000);
 $('peer-result').hidden=true;$('peer-files').replaceChildren();$('social-platform').hidden=true;$('identify-social').disabled=true;status('social-status','Checking the public PeerTube API for creator permission…');
 try{
  const response=await fetch(new URL('/api/v1/videos/'+encodeURIComponent(id),u.origin).href,{mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:ctl.signal});
  if(!response.ok)throw Error('The public video API returned HTTP '+response.status+'.');if(!mime(response).includes('json'))throw Error('This is not a supported PeerTube video API.');
  const data=JSON.parse(await new Blob(await bounded(response,MAX_PAGE,null,ctl)).text());
  if(!(data.uuid===id||data.shortUUID===id))throw Error('This source did not verify the requested video.');
  if(data.privacy?.id!==1)throw Error('Only public videos are supported.');
  if(data.downloadEnabled!==true)throw Error('The creator has not enabled downloads for this video.');
  if(data.isLive===true)throw Error('Live streams cannot be downloaded here.');
  const files=[...(Array.isArray(data.files)?data.files:[]),...(Array.isArray(data.streamingPlaylists)?data.streamingPlaylists.flatMap(p=>Array.isArray(p.files)?p.files:[]):[])];
  const found=new Map();
  for(const file of files){if(!file?.fileDownloadUrl||file.hasVideo===false||!(file.resolution?.id>0))continue;let d;try{d=publicURL(file.fileDownloadUrl)}catch{continue}if(d.origin!==u.origin||!/^\/download\/(?:videos|streaming-playlists\/hls\/videos)\//.test(d.pathname))continue;if(found.has(d.href))continue;found.set(d.href,{url:d.href,resolution:file.resolution?.label||file.resolution?.id+'p',height:Number(file.resolution?.id)||0,format:ext(d).toUpperCase()||'VIDEO',size:typeof file.size==='number'?file.size:0})}
  if(!found.size)throw Error('Downloads are enabled, but this instance did not offer a supported direct video file.');
  if(peerController!==ctl)return true;
  $('peer-title').textContent=String(data.name||'Public video').slice(0,250);$('peer-license').textContent='Creator: '+String(data.account?.displayName||data.channel?.displayName||'Not specified').slice(0,160)+' · License: '+String(data.licence?.label||data.license?.label||'Not specified').slice(0,160);
  $('peer-info').textContent='Creator-enabled download verified. Choose a file below.';
  for(const f of [...found.values()].sort((a,b)=>b.height-a.height||b.size-a.size)){const li=document.createElement('li'),label=document.createElement('span'),q=document.createElement('strong'),meta=document.createElement('small'),a=document.createElement('a');q.textContent=f.resolution;meta.textContent=f.format+(f.size?' · '+size(f.size):' · Size not provided');label.append(q,meta);a.href=f.url;a.target='_blank';a.rel='noopener noreferrer';a.className='primary-link';a.textContent='↓ Download';a.setAttribute('aria-label','Download '+f.resolution+' '+f.format+' video');li.append(label,a);$('peer-files').append(li)}
  $('peer-result').hidden=false;status('social-status',found.size+' official downloadable video file(s) found.');if(innerWidth<561)$('peer-result').scrollIntoView({block:'start',behavior:'auto'});
 }catch(e){if(peerController===ctl)status('social-status',e.name==='AbortError'?'Permission check timed out.':e instanceof TypeError?'The site did not allow its public video API to be read. Use the original site.':e.message,true)}finally{clearTimeout(timer);if(peerController===ctl){peerController=null;$('identify-social').disabled=false}}return true
}
$('identify-social').onclick=async()=>{const raw=$('social-url').value.trim();$('peer-result').hidden=true;if(!raw)return status('social-status','Paste a social post URL.',true);try{const u=publicURL(raw);if(showPlatform('social-platform',u))status('social-status','Direct download unavailable here. Use the official option below.');else if(peerId(u))await checkPeerTube(u);else if(extensions.has(ext(u))){$('direct-url').value=u.href;setMode(false);$('direct-form').requestSubmit()}else status('social-status','This is not a recognized social media post or PeerTube video. Try Direct file URL for an authorized file.',true)}catch(e){status('social-status',e.message,true)}};
$('paste-social').onclick=async()=>{try{const value=await navigator.clipboard.readText();$('social-url').value=value.trim();$('social-url').dispatchEvent(new Event('input'));$('social-url').focus()}catch{status('social-status','Paste the link using your keyboard or long press the URL field.');$('social-url').focus()}};
const sampleVideo=()=>{$('social-url').value='https://blurt.media/videos/watch/2f19e7c1-263f-438f-8f26-e8967d2d293d';$('social-url').dispatchEvent(new Event('input'));$('social-url').focus()};
$('try-video').onclick=sampleVideo;$('peer-example').onclick=sampleVideo;
$('social-url').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(!$('identify-social').disabled)$('identify-social').click()}});
$('social-url').oninput=()=>{if(peerController)peerController.abort();$('peer-result').hidden=true;$('social-platform').hidden=true;status('social-status','')};
function routePeer(u){if(!peerId(u))return false;$('social-url').value=u.href;setMode('social');checkPeerTube(u);return true}


function busy(mode,on){$(mode==='direct'?'fetch-file':'scan-page').disabled=on;$(mode==='direct'?'cancel-file':'cancel-page').hidden=!on;$(mode==='direct'?'use-example':'scan-example').disabled=on}
async function bounded(response,limit,progress,controller){const length=Number(response.headers.get('content-length'));if(length>limit){controller.abort();throw Error('File exceeds the in-browser size limit. Use the original link.')}const reader=response.body?.getReader();if(!reader){const data=await response.arrayBuffer();if(data.byteLength>limit)throw Error('Size limit exceeded.');return [data]}
 const chunks=[];let count=0;try{while(true){const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>limit){await reader.cancel();throw Error('Size limit exceeded. Open the original link.')}chunks.push(value);if(progress)progress(count,length)}}catch(e){throw e}finally{reader.releaseLock()}return chunks}
function showPlatform(id,u){
 const h=u.hostname.toLowerCase(),host=d=>h===d||h.endsWith('.'+d),details=host('youtube.com')||host('youtu.be')?['YouTube','This is a YouTube page, not a direct MP4 file. Download your own uploads from YouTube Studio or use the official offline-viewing option where available.','https://support.google.com/youtube/answer/56100/','YouTube official download help']:host('instagram.com')?['Instagram','Use Instagram’s Download button for creator-enabled public reels, or export your own account media in Accounts Center.','https://srt.facebook.com/help/instagram/520831036611383','Instagram download settings']:host('facebook.com')||host('fb.watch')||host('fb.com')?['Facebook','Use Accounts Center to export your own videos. A Facebook post link itself does not provide an authorized direct file.','https://about.fb.com/news/2023/10/manage-your-information-across-apps/','Facebook export information']:host('tiktok.com')?['TikTok','Open the video in TikTok and choose Share → Save video when the creator enables downloads.','https://support.tiktok.com/en/using-tiktok/exploring-videos/video-downloads','TikTok official save instructions']:null;
 const box=$(id);box.replaceChildren();box.hidden=!details;if(!details)return false;
 const title=document.createElement('strong'),copy=document.createElement('p'),help=document.createElement('a'),open=document.createElement('a'),exports=document.createElement('button');title.textContent=details[0]+' · Official option only';copy.textContent=details[1];help.href=details[2];help.textContent=details[3]+' ↗';open.href=u.href;open.textContent='Open original post ↗';for(const a of [help,open]){a.target='_blank';a.rel='noopener noreferrer'}exports.type='button';exports.className='secondary';exports.textContent='Open video downloader';exports.onclick=()=>setMode('social');box.append(title,copy,help,open);if(id!=='social-platform')box.append(exports);return true
}
function prepare(chunks,type,name){release();const blob=new Blob(chunks,{type:'application/octet-stream'});objectURL=URL.createObjectURL(blob);$('file-name').textContent=name;$('file-meta').textContent=type+' • '+size(blob.size);$('save-file').href=objectURL;$('save-file').download=name;$('direct-details').hidden=false;status('direct-status','File ready. Select Download file to save it.')}
const sampleText='ToolsInReach sample file\nThis is a harmless test document.\n';
$('direct-form').onsubmit=async e=>{e.preventDefault();if(directController)return;resetDirect();let u;
 try{u=publicURL($('direct-url').value.trim())}catch(e){return status('direct-status',e.message,true)}
 if(showPlatform('direct-platform',u))return status('direct-status','Social post detected. Use the official option below; this is not a direct file URL.');if(routePeer(u))return;const original=$('open-source');original.href=u.href;original.hidden=false;const ctl=new AbortController();directController=ctl;busy('direct',true);const timeout=setTimeout(()=>ctl.abort(),45000);status('direct-status','Checking authorized public file…');
 try{const r=await fetch(u.href,{mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal:ctl.signal});if(!r.ok)throw Error('Source returned HTTP '+r.status+'.');const final=publicURL(r.url||u.href);let type=mime(r),name=safeName($('download-name').value.trim()||filename(r,final));const chunks=await bounded(r,MAX_FILE,(n,total)=>status('direct-status','Received '+size(n)+(total?' of '+size(total):'')+'…'),ctl);prepare(chunks,type,name)}catch(e){status('direct-status',e.name==='AbortError'?'Download cancelled or timed out.':e instanceof TypeError?'This website blocks browser access, or the network is unavailable. Open the original link if you are authorized.':e.message,true)}finally{clearTimeout(timeout);directController=null;busy('direct',false)}};
$('cancel-file').onclick=()=>directController?.abort();
$('use-example').onclick=()=>{resetDirect();prepare([sampleText],'text/plain','toolsinreach-sample.txt')};
$('direct-url').oninput=()=>{if(directController)directController.abort();resetDirect()};
function extract(html,base){
 const template=document.createElement('template');template.innerHTML=html;
 const found=new Map();
 for(const el of template.content.querySelectorAll('a[href],area[href],img[src],video[src],audio[src],source[src],object[data],embed[src]')){
  if(found.size>=200)break;const raw=el.getAttribute('href')||el.getAttribute('src')||el.getAttribute('data');if(!raw)continue;
  let u;try{u=publicURL(raw,base.href)}catch{continue}
  const suffix=ext(u),explicit=el.hasAttribute('download');if(!explicit&&!extensions.has(suffix))continue;
  if(['m3u8','mpd'].includes(suffix)||found.has(u.href))continue;
  const name=safeName(el.getAttribute('download')||decode(u.pathname.split('/').pop()||'download.bin'));
  found.set(u.href,{url:u.href,name,format:suffix?suffix.toUpperCase():'FILE'});
 }return [...found.values()]
}
function render(){const list=$('file-links');list.replaceChildren();const q=$('filter-links').value.trim().toLowerCase(),visible=links.filter(x=>(x.name+' '+x.format+' '+x.url).toLowerCase().includes(q));$('found-count').textContent=visible.length+' of '+links.length+' possible file links. Size and permissions are verified only when requested.';
 for(const f of visible){const li=document.createElement('li'),title=document.createElement('strong'),info=document.createElement('small'),actions=document.createElement('div'),button=document.createElement('button'),open=document.createElement('a');title.textContent=f.name;info.textContent=f.format+' • '+f.url;actions.className='row-actions';button.type='button';button.className='secondary';button.textContent='Check file';button.onclick=()=>{$('direct-url').value=f.url;$('download-name').value=f.name;$('download-name').closest('details').open=true;resetDirect();setMode(false);$('direct-url').focus()};open.href=f.url;open.textContent='Open source ↗';open.target='_blank';open.rel='noopener noreferrer';actions.append(button,open);li.append(title,info,actions);list.append(li)}$('found-list').hidden=!links.length;return visible
}
function displayLinks(html,base){links=extract(html,base);$('filter-links').value='';render();status('page-status',links.length?'Found '+links.length+' possible direct file links. Review them and check the file you have permission to download.':'No supported directly linked files found. Try a direct file URL.')}
$('page-form').onsubmit=async e=>{e.preventDefault();if(pageController)return;let u;try{u=publicURL($('page-url').value.trim())}catch(e){return status('page-status',e.message,true)}links=[];render();$('page-platform').hidden=true;$('open-page').hidden=true;if(showPlatform('page-platform',u))return status('page-status','Social post detected. Use its official download or export option below.');if(routePeer(u))return;$('open-page').href=u.href;$('open-page').hidden=false;const source=$('page-source').value;if(source.trim()){if(source.length>MAX_PAGE)return status('page-status','Page source exceeds 2 MiB.',true);return displayLinks(source,u)}
 const ctl=new AbortController();pageController=ctl;busy('page',true);const timer=setTimeout(()=>ctl.abort(),20000);status('page-status','Reading public page…');try{const r=await fetch(u.href,{mode:'cors',credentials:'omit',cache:'no-store',redirect:'follow',referrerPolicy:'no-referrer',signal:ctl.signal});if(!r.ok)throw Error('Source returned HTTP '+r.status+'.');if(!['text/html','application/xhtml+xml'].includes(mime(r)))throw Error('This is not an HTML page. Use direct file URL mode instead.');const chunks=await bounded(r,MAX_PAGE,null,ctl),html=await new Blob(chunks).text();displayLinks(html,publicURL(r.url||u.href))}catch(e){status('page-status',e.name==='AbortError'?'Page check cancelled or timed out.':e instanceof TypeError?'This website does not allow browser reading. Paste its authorized HTML source, or use a direct link.':e.message,true)}finally{clearTimeout(timer);pageController=null;busy('page',false)}};
$('cancel-page').onclick=()=>pageController?.abort();$('scan-example').onclick=()=>{$('page-source').closest('details').open=true;$('page-url').value='https://example.com/downloads.html';$('page-source').value='<a href="report.pdf">Report</a><a href="/files/sample.zip">Example ZIP</a><a href="https://example.com/images/sample.png">Image</a>';displayLinks($('page-source').value,new URL($('page-url').value))};
$('filter-links').oninput=render;$('copy-links').onclick=async()=>{try{await navigator.clipboard.writeText(render().map(x=>x.url).join('\n'));status('page-status','Listed links copied.')}catch{status('page-status','Clipboard unavailable. Copy links individually.',true)}};
window.addEventListener('pagehide',()=>{directController?.abort();pageController?.abort();release()});
})();
