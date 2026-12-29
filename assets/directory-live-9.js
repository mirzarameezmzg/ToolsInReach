'use strict';
const tirSeoRoutes=Object.freeze({"word-counter":"word-counter.html","character-counter":"character-counter.html","slug":"slug.html","json-format":"json-format.html","json-validate":"json-validate.html","percentage":"percentage.html","random-password":"random-password.html","base64-encode":"base64-encode.html","base64-decode":"base64-decode.html","utm-builder":"utm-builder.html","date-diff":"date-diff.html"});
(function directoryApp(doc,loc,catalog,store){
  const root=doc.getElementById("offline-root");
  const enabled=id=>window.TIRConfig?.enabled(id)!==false;
  const id=root.dataset.toolId||new URLSearchParams(loc.search).get("tool");
  const tool=catalog.find(t=>t.id===id);
  catalog=[{id:"pdf-merge",name:"Merge PDFs",category:"PDF",description:"Combine PDF files in the order you choose.",page:"merge-pdf.html",aliases:"join merge combine pdf jorna jor jorain milana ek file"},{id:"image-resize",name:"Resize Image",category:"Image",description:"Change the width and height of a JPG, PNG or WebP image.",page:"resize-image.html",aliases:"resize photo picture jpg jpeg png webp dimensions size width height tasveer image" },{id:"file-download",name:"Universal File Downloader",category:"Utility",description:"Download authorized public file links or find file links on a webpage.",page:"file-download.html",aliases:"direct url download file website page links pdf word excel zip image video audio documents save link"},...catalog];
  const categories=[...new Set(catalog.map(t=>t.category))];
  const icons={"PDF":"pdf","Image":"image","Text":"type","SEO":"search","Developer":"code","Calculators":"calc","Student":"book","Business":"chart","Social Media":"share","Utility":"grid"};
  const shapes={pdf:"M6 3h8l4 4v14H6zM14 3v5h4M9 13h6m-6 4h5",image:"M3 5h18v14H3zM5 16l5-5 3 3 3-4 3 4M8 8h.01",type:"M4 6h16M12 6v14M8 20h8M4 6v3M20 6v3",search:"M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",code:"M8 6l-6 6 6 6m8-12 6 6-6 6m-3-16-2 20",calc:"M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm1 4h10M8 12h2m4 0h2M8 16h2m4 0h2",book:"M3 5c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2zM12 7v14",chart:"M4 20h16M6 16v-5m6 5V5m6 11V8",share:"M8 12l8-5m-8 5 8 5M8 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0m14-5a3 3 0 1 1-6 0 3 3 0 0 1 6 0m0 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",grid:"M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"};
  shapes.lock="M6 11h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zm2 0V7a4 4 0 0 1 8 0v4m-4 4v2";
  const categoryDescriptions={"PDF":"Combine PDF documents.","Image":"Resize photos and graphics.","Text":"Write, count and clean up text.","SEO":"Inspect and generate search metadata.","Developer":"Format, encode and validate data.","Calculators":"Work out everyday calculations.","Student":"Study, cite and solve problems.","Business":"Estimate costs and create documents.","Social Media":"Build links and prepare social content.","Utility":"Convert units, dates and everyday values."};
  function el(tag,txt,parent,attrs={}){const x=doc.createElement(tag);if(txt!=null)x.textContent=txt;for(const [k,v]of Object.entries(attrs))x.setAttribute(k,String(v));parent.append(x);return x}
  function icon(parent,category,specific){const ns="http://www.w3.org/2000/svg",svg=doc.createElementNS(ns,"svg"),path=doc.createElementNS(ns,"path");for(const [k,v]of Object.entries({viewBox:"0 0 24 24",width:"22",height:"22",fill:"none",stroke:"currentColor","stroke-width":"1.7","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}))svg.setAttribute(k,v);path.setAttribute("d",shapes[specific]||shapes[icons[category]]||shapes.grid);svg.append(path);parent.append(svg)}
  function href(t){return t.page || tirSeoRoutes[t.id] || "offline.html?tool="+encodeURIComponent(t.id)}
  const descriptions={"word-counter":"Count words in any text.","character-counter":"Count characters in your text.","line-counter":"Count lines in a block of text.","sentence-counter":"Count sentences in your text.","json-format":"Format JSON for easier reading.","json-validate":"Check whether JSON is valid.","percentage":"Calculate a percentage of a number.","random-password":"Generate a random password on your device.","base64-encode":"Encode text as Base64.","base64-decode":"Decode Base64 into text.","regex-test":"Test a regular expression against text.","file-hash":"Calculate a file hash locally.","date-diff":"Find the difference between two dates.","age":"Calculate age from a date of birth.","bmi":"Estimate body mass index from height and weight.","meta-analyzer":"Inspect metadata in pasted HTML.","utm-builder":"Build a URL with campaign parameters.","uuid":"Generate a unique identifier.","celsius":"Convert Celsius to Fahrenheit.","fahrenheit":"Convert Fahrenheit to Celsius.","loan":"Estimate loan payments from your inputs."};
  function description(t){if(descriptions[t.id])return descriptions[t.id];const d=t.description||"";if(d&&!/^Use .+ with the inputs below\.$/i.test(d))return d;const label=t.name;return /converter|convert/i.test(label)?"Convert values with "+label.replace(/ converter$/i,"")+".":/generator|generate/i.test(label)?"Generate a result using your settings.":/calculator|calculate/i.test(label)?"Enter values to calculate your result.":/checker|check|validator|validate/i.test(label)?"Check your input and review the result.":`Use ${label.toLowerCase()} directly in your browser.`}
  function recent(){try{const a=JSON.parse(store.getItem("tir-recent-v1")||"[]");return Array.isArray(a)?a.filter(x=>typeof x==="string"&&catalog.some(t=>t.id===x)).slice(0,6):[]}catch{return []}}
  function remember(t){try{store.setItem("tir-recent-v1",JSON.stringify([t.id,...recent().filter(x=>x!==t.id)].slice(0,6)))}catch{}}
  if(tool){remember(tool);if(!root.dataset.toolDescription)root.dataset.toolDescription=description(tool);root.replaceChildren();return false;}
  root.replaceChildren();
  const hero=el("section",null,root,{class:"directory-hero",id:"search-tools","aria-labelledby":"home-title"});
  const lead=el("div",null,hero,{class:"workbench-lead"});
  el("span","YOUR EVERYDAY DIGITAL TOOLKIT",lead,{class:"home-kicker"});
  const homeTitle=el("h1","Find the tool. Get it done.",lead,{id:"home-title"});
  const homeDescription=el("p",`${catalog.length} free browser tools for PDFs, images, text and everyday tasks.`,lead,{id:"home-description"});
  const announcement=el("p","",lead,{id:"site-announcement",class:"home-announcement",hidden:"",role:"status"});
  const searchWrap=el("form",null,lead,{class:"directory-search",role:"search"});
  const searchIcon=el("span",null,searchWrap,{class:"search-icon"});icon(searchIcon,"SEO");
  el("label","Search tools",searchWrap,{for:"directory-search",class:"sr-only"});
  const search=el("input",null,searchWrap,{id:"directory-search",type:"search",placeholder:`Search ${catalog.length} tools…`,autocomplete:"off"});
  const clear=el("button","Clear",searchWrap,{type:"button",class:"ghost",hidden:"","aria-label":"Clear search"});
  el("button","Find tools",searchWrap,{type:"submit",class:"directory-find"});
  const suggestions=el("div",null,lead,{class:"home-task-chips","aria-label":"Suggested searches"});
  el("span","Try:",suggestions);
  for(const [label,q] of [["Merge PDF","merge PDF"],["Resize image","resize photo"],["Word count","word counter"],["Percent","percentage"],["Download file","file downloader"]]){
    const b=el("button",label,suggestions,{type:"button"});b.addEventListener("click",()=>{search.value=q;active="All";render();search.focus({preventScroll:true})});
  }
  const trust=el("div",null,lead,{class:"home-trust"});el("span","Private • On-device processing",trust);el("span","Offline-ready after setup",trust);
  const matchesPreview=el("div",null,lead,{class:"home-search-results",hidden:"","aria-live":"polite"});
  const art=el("div",null,hero,{class:"workbench-art","aria-hidden":"true"});el("img",null,art,{src:"assets/workbench-hero.webp",alt:"",width:"900",height:"600",decoding:"async"});
  const featured=el("section",null,root,{class:"directory-section","aria-labelledby":"featured-heading",id:"quick-access"});
  const popularTitle=el("div",null,featured,{class:"popular-title"});const popularCopy=el("div",null,popularTitle);el("h2","Popular tools",popularCopy,{id:"featured-heading"});el("p","Start with a common task.",popularCopy);el("a","Browse all tools",popularTitle,{href:"#directory"});
  const shortcuts=el("div",null,featured,{class:"directory-shortcuts"});
  const quickDescriptions={"pdf-merge":"Combine files into one PDF.","image-resize":"Change image dimensions.","word-counter":"Count words in any text.","percentage":"Find a percentage.","json-format":"Make JSON easier to read.","random-password":"Create strong passwords."};
  for(const key of ["pdf-merge","image-resize","word-counter","percentage","json-format","random-password"]){const t=catalog.find(x=>x.id===key);if(!t)continue;const a=el("a",null,shortcuts,{href:href(t),"data-tir-tool-id":t.id});const i=el("span",null,a,{class:"directory-icon","data-category":t.category});icon(i,t.category,key==="random-password"?"lock":null);const copy=el("div",null,a);el("strong",t.name,copy);el("small",quickDescriptions[key]||description(t),copy);el("span","",a,{class:"workbench-arrow","aria-hidden":"true"});}
  const recentSection=el("section",null,root,{class:"directory-section","aria-labelledby":"recent-heading",id:"recent-tools"});
  const recentHeader=el("div",null,recentSection,{class:"directory-title"});el("h2","Recently opened",recentHeader,{id:"recent-heading"});
  const clearRecent=el("button","Clear history",recentHeader,{class:"ghost",type:"button"});
  const recentList=el("div",null,recentSection,{class:"directory-shortcuts"});
  for(const key of recent()){const t=catalog.find(x=>x.id===key);if(t){const a=el("a",null,recentList,{href:href(t),"data-tir-tool-id":t.id});icon(a,t.category);el("span",t.name,a)}}
  recentSection.hidden=!recentList.children.length;
  clearRecent.addEventListener("click",()=>{try{store.removeItem("tir-recent-v1")}catch{}recentList.replaceChildren();recentSection.hidden=true});
  const cats=el("section",null,root,{class:"directory-section","aria-labelledby":"category-heading",id:"categories"});
  const categoryHead=el("div",null,cats,{class:"category-section-heading"});el("h2","Explore by category",categoryHead,{id:"category-heading"});el("p","10 collections for work, study and everyday tasks.",categoryHead);
  const categoryList=el("div",null,cats,{class:"directory-categories"});
  root.append(recentSection);
  const results=el("section",null,root,{class:"directory-section",id:"directory","aria-labelledby":"directory-title"});
  const titleRow=el("div",null,results,{class:"directory-title"});const title=el("h2","All tools",titleRow,{id:"directory-title"});const count=el("span",`${catalog.length} tools`,titleRow,{id:"count",role:"status"});
  const filters=el("div",null,results,{class:"directory-filters","aria-label":"Filter tools"});
  const list=el("div",null,results,{class:"directory-cards",id:"cards"});
  const empty=el("div",null,results,{class:"directory-empty",hidden:""});el("h3","No matching tools",empty);el("p","Try another search or choose a different category.",empty);
  const reset=el("button","Show all tools",empty,{type:"button"});
  const requestedCategory=new URLSearchParams(loc.search).get("category");
  let active=categories.includes(requestedCategory)?requestedCategory:"All";
  const buttons=[];
  function choose(category,scroll){active=category;render();if(scroll)results.scrollIntoView({block:"start",behavior:"auto"})}
  for(const category of categories){const b=el("button",null,categoryList,{type:"button",class:"directory-category","aria-pressed":"false","data-tir-category":category});const i=el("span",null,b,{class:"directory-icon","data-category":category});icon(i,category);const content=el("span",null,b,{class:"category-content"});el("strong",category,content);el("small",`${catalog.filter(t=>t.category===category).length} ${["PDF","Image"].includes(category)?"tool":"tools"}`,content);el("small",categoryDescriptions[category]||"",content,{class:"category-description"});buttons.push([b,category]);b.addEventListener("click",()=>choose(category,true))}
  for(const category of ["All",...categories]){const b=el("button",category,filters,{class:"directory-filter",type:"button","aria-pressed":String(category===active)});buttons.push([b,category]);b.addEventListener("click",()=>choose(category,false))}
  const cards=catalog.map(t=>{const a=el("a",null,list,{class:"directory-card tool-card",href:href(t),"data-search":`${t.name} ${t.category} ${t.id} ${t.aliases||""} ${description(t)}`.toLowerCase()});const top=el("div",null,a,{class:"directory-card-top"});const i=el("span",null,top,{class:"directory-icon","data-category":t.category});icon(i,t.category);el("span",t.category,top,{class:"directory-tag"});el("h3",t.name,a);el("p",description(t),a);el("span","Open tool →",a,{class:"open"});return [t,a]});
  function near(a,b){
    if(a.length<4||b.length<3||Math.abs(a.length-b.length)>1)return false;
    if(a===b)return true;
    if(a.length===b.length){const diff=[...a].map((c,i)=>c!==b[i]?i:-1).filter(i=>i>=0);return diff.length===1||(diff.length===2&&diff[1]===diff[0]+1&&a[diff[0]]===b[diff[1]]&&a[diff[1]]===b[diff[0]]);}
    if(a.length<b.length)[a,b]=[b,a];
    for(let i=0;i<a.length;i++)if(a.slice(0,i)+a.slice(i+1)===b)return true;
    return false;
  }
  function render(){const q=search.value.trim().toLowerCase(),words=q.split(/\s+/).filter(Boolean);
    const eligible=cards.filter(([t,a])=>enabled(t.id)&&(active==="All"||active===t.category));
    const exact=eligible.filter(([t,a])=>words.every(word=>a.dataset.search.includes(word)));
    const matches=new Set((exact.length||!words.length?exact:eligible.filter(([t,a])=>words.every(word=>a.dataset.search.includes(word)||a.dataset.search.split(/[^a-z0-9]+/).some(token=>near(word,token))))).map(([t,a])=>a));
    let n=0;for(const [t,a] of cards){a.hidden=!matches.has(a);if(!a.hidden)n++}for(const [b,c]of buttons)b.setAttribute("aria-pressed",String(c===active));title.textContent=active==="All"?"All tools":active+" tools";count.textContent=`${n} ${n===1?"tool":"tools"}`;empty.hidden=n!==0;clear.hidden=!search.value;featured.hidden=!!q||!Array.from(shortcuts.children).some(a=>!a.hidden);cats.hidden=!!q;recentSection.hidden=!!q||!Array.from(recentList.children).some(a=>!a.hidden)
    matchesPreview.replaceChildren();matchesPreview.hidden=!q;
    if(q){
      const previewHead=el("div",null,matchesPreview,{class:"home-results-heading"});
      el("strong",n?`${n} matching ${n===1?"tool":"tools"}`:"No matching tools",previewHead);
      if(n){const all=el("button","See all results",previewHead,{type:"button"});all.addEventListener("click",()=>{results.scrollIntoView({block:"start",behavior:"auto"});title.focus({preventScroll:true})});}
      else el("p","Try a different search, or browse the categories below.",matchesPreview);
      for(const [t,a] of cards.filter(([t,a])=>matches.has(a)).slice(0,5)){
        const row=el("a",null,matchesPreview,{href:href(t)});icon(row,t.category);const text=el("span",null,row);el("strong",t.name,text);el("small",description(t),text);el("span","→",row,{"aria-hidden":"true",class:"home-result-arrow"});
      }
    }
  }
  title.tabIndex=-1;searchWrap.addEventListener("submit",e=>{e.preventDefault();render();title.focus()});
  search.addEventListener("input",()=>{if(search.value.trim())active="All";render()});clear.addEventListener("click",()=>{search.value="";render();search.focus()});reset.addEventListener("click",()=>{search.value="";choose("All",false);search.focus()});
  const more=el("aside",null,root,{class:"directory-more"});el("strong","More tools, coming with full hosting",more);el("p","This edition includes the browser tools. Other document and media tools and accounts are not included in this edition.",more);
  function refreshPublicConfig(){
    const config=window.TIRConfig?.get();if(!config){render();return;}
    homeTitle.textContent=config.headline==="What do you need to do?"?"Find the tool. Get it done.":config.headline;
    const visibleCount=catalog.filter(t=>enabled(t.id)).length;
    homeDescription.textContent=/^21[89] free browser tools\. Find the right tool in seconds\.$/.test(config.description)||/^21[89] free browser tools for PDFs, images, text and everyday tasks\.$/.test(config.description)?`${visibleCount} free browser tools for PDFs, images, text and everyday tasks.`:config.description;
    announcement.textContent=config.announcement;announcement.hidden=!config.announcement.trim();
    search.placeholder=`Search ${visibleCount} tools…`;
    for(const a of root.querySelectorAll("[data-tir-tool-id]"))a.hidden=!enabled(a.dataset.tirToolId);
    for(const b of categoryList.querySelectorAll("[data-tir-category]")){
      const n=catalog.filter(t=>t.category===b.dataset.tirCategory&&enabled(t.id)).length;
      const label=b.querySelector(".category-content small");if(label)label.textContent=`${n} ${n===1?"tool":"tools"}`;
    }
    for(const a of doc.querySelectorAll(".header-category-grid a")){
      try{const cat=new URL(a.href).searchParams.get("category"),n=catalog.filter(t=>t.category===cat&&enabled(t.id)).length;const label=a.querySelector("small");if(label&&cat)label.textContent=`${n} ${n===1?"tool":"tools"}`}catch{}
    }
    render();
  }
  window.addEventListener("tir-config-change",refreshPublicConfig);
  refreshPublicConfig();
  if(["#directory","#categories","#quick-access"].includes(loc.hash))requestAnimationFrame(()=>doc.getElementById(loc.hash.slice(1))?.scrollIntoView({block:"start",behavior:"auto"}));
  return true;
})(document,location,offlineCatalog,(()=>{try{return localStorage}catch{return null}})());
'use strict';
(()=>{const root=document.getElementById('offline-root');const id=root.dataset.toolId||new URLSearchParams(location.search).get('tool');const tool=offlineCatalog.find(t=>t.id===id);function el(tag,text,parent,attrs={}){const x=document.createElement(tag);if(text!=null)x.textContent=text;for(const[k,v]of Object.entries(attrs))x.setAttribute(k,String(v));parent.append(x);return x}if(!tool)return;root.classList.add('tool-workspace-root');const crumbs=el('nav',null,root,{class:'tool-breadcrumb','aria-label':'Breadcrumb'});el('a','All tools',crumbs,{href:'./#directory'});el('span','/',crumbs,{'aria-hidden':'true'});el('a',tool.category+' tools',crumbs,{href:'./?category='+encodeURIComponent(tool.category)+'#directory'});const intro=el('div',null,root,{class:'tool-intro'});el('p','BROWSER TOOL',intro,{class:'tool-eyebrow'});el('h1',tool.name,intro);el('p',root.dataset.toolDescription||tool.description,intro);el('span','On-device processing • no upload',intro,{class:'tool-local-badge'});const w=el('div',null,root,{class:'workspace'});const a=el('section',null,w,{class:'panel tool-input-panel','aria-label':'Input'});el('span','01',a,{class:'tool-step','aria-hidden':'true'});el('h2','Input',a);el('p','Enter your details to get started.',a,{class:'tool-panel-hint'});const form=el('form',null,a,{id:'tool-form','data-tool':JSON.stringify(tool),'data-server-enabled':'0'});for(const f of tool.fields){el('label',f.label,form,{for:'f-'+f.name});let x=el(f.type==='textarea'?'textarea':'input',null,form,{id:'f-'+f.name,name:f.name+(f.type==='file'?'[]':''),...(f.type==='textarea'?{rows:7}:{type:f.type})});if(f.type==='file'){x.accept=f.accept||'';x.multiple=!!f.multiple;x.required=true}else{x.value=f.default??'';if(f.type==='number'){x.step='any';x.required=true}}}const actions=el('div',null,form,{class:'actions'});el('button','Run tool',actions,{type:'submit'});const examples={'word-counter':{text:'ToolsInReach makes everyday tasks easier.'},'character-counter':{text:'Hello, world!'},'json-format':{text:'{"name":"ToolsInReach","tools":218}'},'json-validate':{text:'{"valid":true}'},'percentage':{a:150,b:20},'random-password':{a:16,b:3},'base64-encode':{text:'Hello ToolsInReach'},'base64-decode':{text:'SGVsbG8='},'bmi':{a:70,b:175},'date-diff':{a:'2026-01-01',b:'2026-01-31'}};if(examples[tool.id]){const demo=el('button','Try example',actions,{type:'button',class:'ghost'});demo.addEventListener('click',()=>{form.reset();for(const [key,val] of Object.entries(examples[tool.id])){const field=document.getElementById('f-'+key);if(field)field.value=val}})}el('button','Reset',actions,{type:'reset',class:'secondary'});el('p',null,a,{id:'status',role:'status'});const b=el('section',null,w,{class:'panel tool-output-panel','aria-label':'Results'});el('span','02',b,{class:'tool-step','aria-hidden':'true'});el('h2','Results',b);el('p','Your result will appear here.',b,{class:'tool-panel-hint'});el('label','Output',b,{for:'result',class:'sr-only'});el('textarea',null,b,{id:'result',rows:12,readonly:''});const ac=el('div',null,b,{class:'actions'});el('button','Copy',ac,{id:'copy',disabled:'',class:'secondary'});el('button','Download',ac,{id:'download',disabled:'',class:'secondary'});el('div',null,b,{id:'preview'});const related=el('section',null,root,{class:'directory-section tool-related','aria-labelledby':'related-heading'});el('h2','More '+tool.category+' tools',related,{id:'related-heading'});const relatedList=el('div',null,related,{class:'directory-shortcuts'});for(const t of offlineCatalog.filter(t=>t.category===tool.category&&t.id!==tool.id).slice(0,3)){el('a',t.name,relatedList,{href:tirSeoRoutes[t.id]||'offline.html?tool='+encodeURIComponent(t.id)})}el('a','See all '+tool.category+' tools →',related,{href:'./?category='+encodeURIComponent(tool.category)+'#directory',class:'tool-related-all'});})();
