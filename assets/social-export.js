'use strict';
(()=>{
const $=id=>document.getElementById(id),MAX_ZIP=200*1024*1024,MAX_ENTRY=64*1024*1024,MAX_CD=10*1024*1024;
const mediaExt=new Set('mp4 webm mov m4v avi mkv mpeg mpg mp3 m4a wav ogg flac aac jpg jpeg png webp gif heic avif'.split(' '));
let archive=null,entries=[],objectURL='',busy=false,revision=0;
const status=(s,error=false)=>{$('export-status').textContent=s;$('export-status').classList.toggle('error',error)};
const check=(v,s)=>{if(!v)throw Error(s)};
const size=n=>n<1024?n+' B':n<1024**2?(n/1024).toFixed(1)+' KiB':(n/1024**2).toFixed(2)+' MiB';
const safe=s=>String(s).split(/[\\/]/).pop().replace(/[\x00-\x1f\x7f<>:"/\\|?*]/g,'_').replace(/^\.+/,'').trim().slice(0,160)||'media.bin';
const extension=s=>s.split('.').pop().toLowerCase();
function clear(){if(objectURL)URL.revokeObjectURL(objectURL);objectURL='';$('export-ready').hidden=true;$('export-download').removeAttribute('href')}
async function readZip(file){
 check(file.size<=MAX_ZIP,'ZIP is larger than 200 MiB. Extract the archive locally first.');
 const start=Math.max(0,file.size-65557),tail=new DataView(await file.slice(start).arrayBuffer());
 let e=-1;for(let i=tail.byteLength-22;i>=0;i--){if(tail.getUint32(i,true)===0x06054b50&&i+22+tail.getUint16(i+20,true)===tail.byteLength){e=i;break}}
 check(e>=0,'Invalid or unsupported ZIP archive.');let total=tail.getUint16(e+10,true),cdSize=tail.getUint32(e+12,true),cdOffset=tail.getUint32(e+16,true);
 check(tail.getUint16(e+4,true)===0&&tail.getUint16(e+6,true)===0&&tail.getUint16(e+8,true)===total&&total!==65535,'Split or ZIP64 archives are not supported.');
 check(total<=10000&&cdSize<=MAX_CD&&cdOffset+cdSize<=start+e,'Archive directory is too large or invalid.');
 const raw=await file.slice(cdOffset,cdOffset+cdSize).arrayBuffer(),d=new DataView(raw);let off=0,found=[];
 for(let i=0;i<total;i++){
  check(off+46<=d.byteLength&&d.getUint32(off,true)===0x02014b50,'Invalid ZIP directory.');
  const flags=d.getUint16(off+8,true),method=d.getUint16(off+10,true),crc=d.getUint32(off+16,true),compressed=d.getUint32(off+20,true),uncompressed=d.getUint32(off+24,true),n=d.getUint16(off+28,true),extra=d.getUint16(off+30,true),comment=d.getUint16(off+32,true),local=d.getUint32(off+42,true);
  check(off+46+n+extra+comment<=d.byteLength,'Truncated ZIP directory.');
  const path=new TextDecoder('utf-8').decode(new Uint8Array(raw,off+46,n)),name=safe(path),ext=extension(name);
  if(!path.endsWith('/')&&mediaExt.has(ext)&&!(flags&1)&&[0,8].includes(method)&&compressed!==0xffffffff&&uncompressed<=MAX_ENTRY&&local+30<cdOffset)found.push({path,name,ext,crc,compressed,uncompressed,local,method,cdOffset});
  off+=46+n+extra+comment;
 }
 return found
}
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0});
async function extract(file,item){
 const header=new DataView(await file.slice(item.local,item.local+30).arrayBuffer());
 check(header.byteLength===30&&header.getUint32(0,true)===0x04034b50,'Invalid file header.');
 check(!(header.getUint16(6,true)&1)&&header.getUint16(8,true)===item.method,'ZIP header does not match archive.');
 const start=item.local+30+header.getUint16(26,true)+header.getUint16(28,true);
 check(start+item.compressed<=item.cdOffset,'Truncated archive member.');
 let stream=file.slice(start,start+item.compressed).stream();if(item.method===8){check(typeof DecompressionStream==='function','This browser does not support local ZIP decompression.');try{stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))}catch{throw Error('This browser does not support Deflate ZIP members.')}}
 const rdr=stream.getReader();let total=0,crc=0xffffffff,chunks=[];
 try{while(true){const {done,value}=await rdr.read();if(done)break;total+=value.byteLength;if(total>MAX_ENTRY||total>item.uncompressed){await rdr.cancel();throw Error('Extracted file exceeds its declared size.')}for(let i=0;i<value.length;i++)crc=crcTable[(crc^value[i])&255]^(crc>>>8);chunks.push(value)}}finally{rdr.releaseLock()}
 check(total===item.uncompressed&&((crc^0xffffffff)>>>0)===item.crc,'ZIP file checksum failed.');return new Blob(chunks,{type:'application/octet-stream'})
}
function render(){const list=$('export-list'),q=$('export-filter').value.trim().toLowerCase();list.replaceChildren();const rows=entries.filter(v=>(v.path+' '+v.ext).toLowerCase().includes(q));$('export-count').textContent=rows.length+' of '+entries.length+' supported media files';for(const item of rows.slice(0,300)){const li=document.createElement('li'),label=document.createElement('span'),name=document.createElement('strong'),meta=document.createElement('small'),btn=document.createElement('button');name.textContent=item.name;meta.textContent=item.ext.toUpperCase()+' • '+size(item.uncompressed)+' • '+item.path;label.append(name,meta);btn.type='button';btn.className='secondary';btn.textContent='Prepare file';btn.disabled=busy;btn.onclick=async()=>{if(busy||!archive)return;const r=revision,file=archive;busy=true;render();clear();status('Extracting selected file on your device…');try{const blob=await extract(file,item);if(revision!==r)return;objectURL=URL.createObjectURL(blob);$('export-name').textContent=item.name+' • '+size(blob.size);$('export-download').href=objectURL;$('export-download').download=item.name;$('export-ready').hidden=false;status('File verified and ready to download.')}catch(e){if(revision===r)status(e.message,true)}finally{busy=false;render()}};li.append(label,btn);list.append(li)}if(rows.length>300){const li=document.createElement('li');li.textContent='First 300 displayed. Search to narrow the list.';list.append(li)}$('export-results').hidden=!entries.length}
$('export-filter').oninput=render;
$('export-file').onchange=async()=>{const id=++revision,file=$('export-file').files[0];archive=null;entries=[];clear();render();if(!file)return status('Choose an export ZIP.');status('Reading local archive directory…');try{const found=await readZip(file);if(id!==revision)return;archive=file;entries=found;$('export-filter').value='';render();status(found.length?'Found '+found.length+' supported media files. Select Prepare file.':'No supported unencrypted media files within the size limit.')}catch(e){if(id===revision)status(e.message,true)}};
window.addEventListener('pagehide',clear);
})();
