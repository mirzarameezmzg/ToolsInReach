'use strict';
/* Only the public project URL and publishable key are shipped. RLS authorizes database access. */
(()=>{
 const URL='https://qdvahkadlbiqqpobfhzw.supabase.co', KEY='sb_publishable_q0SLsAlU1tgumkNtx1hOMw_DYZ7Ik8j';
 const cacheKey='tir-public-config-v1',ttl=60000;
 const defaults={id:1,headline:'What do you need to do?',description:'218 free browser tools. Find the right tool in seconds.',announcement:'',hidden_tools:[],revision:1,updated_at:null};
 const validate=v=>{
   if(!v||v.id!==1||typeof v.headline!=='string'||!v.headline.trim()||v.headline.length>100||typeof v.description!=='string'||!v.description.trim()||v.description.length>180||typeof v.announcement!=='string'||v.announcement.length>240||!Array.isArray(v.hidden_tools)||v.hidden_tools.length>218||!Number.isInteger(v.revision)||v.revision<1)return null;
   return {...defaults,headline:v.headline,description:v.description,announcement:v.announcement,hidden_tools:[...new Set(v.hidden_tools.filter(x=>typeof x==='string'&&/^[a-z0-9-]{1,100}$/.test(x)))],revision:v.revision,updated_at:typeof v.updated_at==='string'?v.updated_at:null};
 };
 let config=defaults,lastFetched=0,loading=null;
 try{const cached=JSON.parse(localStorage.getItem(cacheKey)||'null');const data=validate(cached?.data);if(data){config=data;lastFetched=Number(cached?.time)||0}}catch{}
 function refresh({force=false}={}){
   if(loading)return loading;if(!navigator.onLine||(!force&&Date.now()-lastFetched<ttl))return Promise.resolve(config);
   const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),3000);
   loading=fetch(URL+'/rest/v1/tir_site_config?id=eq.1&select=id,headline,description,announcement,hidden_tools,revision,updated_at',{headers:{apikey:KEY},signal:ctl.signal,cache:'no-store',credentials:'omit'})
     .then(r=>{if(!r.ok)throw Error('unavailable');return r.json()}).then(rows=>{
       const data=validate(Array.isArray(rows)?rows[0]:null);if(!data||data.revision<config.revision)return config;
       const changed=JSON.stringify(config)!==JSON.stringify(data);config=data;lastFetched=Date.now();
       try{localStorage.setItem(cacheKey,JSON.stringify({data,time:lastFetched}))}catch{}
       if(changed)window.dispatchEvent(new CustomEvent('tir-config-change'));return config;
     }).catch(()=>{lastFetched=Date.now()-ttl+15000;return config}).finally(()=>{clearTimeout(timer);loading=null});
   return loading;
 }
 window.TIRConfig=Object.freeze({get:()=>config,enabled:id=>!config.hidden_tools.includes(id),refresh});
 // Never block page paint, and never send user searches or tool data.
 const idle=()=>{if('requestIdleCallback' in window)requestIdleCallback(()=>refresh(),{timeout:1800});else setTimeout(()=>refresh(),100)};
 if(document.readyState==='complete')idle();else window.addEventListener('load',idle,{once:true});
 window.addEventListener('online',idle);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')idle()});
})();
