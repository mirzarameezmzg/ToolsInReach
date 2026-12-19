'use strict';
const $=id=>document.getElementById(id), MB=1024*1024;
const files=[], input=$('files');let busy=false, result='';
const setStatus=(s='',err=false)=>{$('status').textContent=s;$('status').classList.toggle('error',err)};
function controls(txt,action,n,disabled){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=txt;b.dataset.action=action;b.dataset.row=String(n);b.disabled=disabled||busy;b.setAttribute('aria-label',txt+' '+files[n].name);return b}
function render(focusRow=-1,action=null){
 $('drop').hidden=files.length>0;$('queue').hidden=!files.length||Boolean(result);$('done').hidden=!result; $('merge').disabled=files.length<2||busy;$('add').disabled=busy;$('demo').disabled=busy;$('choose').disabled=busy;
 $('count').textContent=files.length<2?'Add at least two PDFs.':files.length+' files selected';
 $('file-list').replaceChildren(...files.map((f,i)=>{
  const li=document.createElement('li');li.className='file-row';
  const num=document.createElement('span');num.className='file-num';num.textContent=String(i+1);
  const n=document.createElement('span');n.className='file-name';n.textContent=f.name;
  const size=document.createElement('small');size.textContent=f.size>=MB?(f.size/MB).toFixed(1)+' MB':Math.max(1,Math.round(f.size/1024))+' KB';n.append(size);
  const actions=document.createElement('div');actions.className='file-controls';actions.append(controls('Up','up',i,i===0),controls('Down','down',i,i===files.length-1),controls('Remove','remove',i,false));li.append(num,n,actions);return li;
 }));
 if(focusRow!==-1){const b=$('file-list').querySelector('button[data-row="'+focusRow+'"][data-action="'+action+'"]:not(:disabled)')||$('file-list').querySelector('button[data-row="'+focusRow+'"]:not(:disabled)');(b||($('queue').hidden?$('choose'):$('add'))).focus()}
}
function add(list){if(busy||result)return;setStatus();let errors=[];
 for(const f of list){
  if(!/\.pdf$/i.test(f.name)||f.size===0){errors.push('Only non-empty PDF files can be added.');continue}
  if(f.size>25*MB){errors.push(f.name+' exceeds 25 MB.');continue}
  if(files.length>=12||files.reduce((n,x)=>n+x.size,0)+f.size>50*MB){errors.push('Limit: 12 files and 50 MB total.');continue}
  files.push(f);
 }
 render();if(errors.length)setStatus([...new Set(errors)].join(' '),true);else if(files.length)setStatus(files.length+' PDFs selected.');
}
$('choose').onclick=$('add').onclick=()=>{if(!busy)input.click()};
input.onchange=()=>{add([...input.files]);input.value='';if(files.length)$('add').focus()};
for(const type of ['dragover','dragenter']){$('drop').addEventListener(type,e=>{e.preventDefault();$('drop').classList.add('drag')})}
$('drop').addEventListener('dragleave',e=>{if(!$('drop').contains(e.relatedTarget))$('drop').classList.remove('drag')});
$('drop').addEventListener('drop',e=>{e.preventDefault();$('drop').classList.remove('drag');add([...e.dataTransfer.files]);if(files.length)$('add').focus()});
$('file-list').onclick=e=>{const b=e.target.closest('button[data-action]');if(!b||busy)return;const i=Number(b.dataset.row),a=b.dataset.action;if(a==='remove'){const [f]=files.splice(i,1);render(Math.max(0,Math.min(i,files.length-1)),'remove');setStatus(f.name+' removed.');return}
 const j=i+(a==='up'?-1:1);if(j>=0&&j<files.length){[files[i],files[j]]=[files[j],files[i]];render(j,a);setStatus(files[j].name+' moved to position '+(j+1)+'.')}
};
$('demo').onclick=async()=>{
 if(busy)return;busy=true;render();setStatus('Preparing two sample PDFs…');
 try{
  const sample=[];for(const n of [1,2]){const d=await PDFLib.PDFDocument.create();const p=d.addPage([400,500]);p.drawText('ToolsInReach sample page '+n,{x:35,y:420,size:20});sample.push(new File([await d.save()],'Sample-'+n+'.pdf',{type:'application/pdf'}))}
  busy=false;add(sample);$('add').focus();
 }catch{busy=false;render();setStatus('Samples could not be prepared. You can select your own PDFs.',true)}
};
$('merge').onclick=async()=>{
 if(busy||files.length<2)return;busy=true;render();setStatus('Merging PDFs on this device…');
 try{
  if(!window.PDFLib)throw Error('The PDF tools could not load. Refresh this page and try again.');
  const out=await PDFLib.PDFDocument.create();
  for(const f of files){
   let d;try{d=await PDFLib.PDFDocument.load(await f.arrayBuffer())}catch{throw Error('Could not open “'+f.name+'”. Check that it is a valid, unlocked PDF.')}
   if(out.getPageCount()+d.getPageCount()>200)throw Error('ToolsInReach can merge up to 200 pages at a time.');
   for(const p of await out.copyPages(d,d.getPageIndices()))out.addPage(p);
  }
  const bytes=await out.save();result=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));$('download').href=result;
  const n=out.getPageCount();$('summary').textContent=files.length+' files merged into '+n+(n===1?' page.':' pages.');setStatus();render();$('done-title').focus();
 }catch(e){setStatus(e.message||'Could not merge these files.',true)}
 finally{busy=false;render();if(!result)$('merge').focus()}
};
$('restart').onclick=()=>{if(result)URL.revokeObjectURL(result);result='';files.splice(0);$('download').removeAttribute('href');setStatus();render();$('choose').focus()};
window.addEventListener('pagehide',e=>{if(result&&!e.persisted)URL.revokeObjectURL(result)});
render();
