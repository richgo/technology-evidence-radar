'use strict';
(() => {
  const allowedKinds=new Set(['Research','Standard','Benchmark','Guidance','Project']);
  const ID=/^source:[a-f0-9]{16,32}$/;
  const MAX_RECORDS=20000,LOG_LIMIT=40;
  const copy=o=>JSON.parse(JSON.stringify(o));
  const localProvider=Object.freeze({id:'local-metadata',async review(){return {annotations:[]};}});

  function publicUrl(value){
    if(typeof value!=='string'||value.length>2000)throw new Error('Enter a public HTTPS source URL.');
    let u;
    try{u=new URL(value.trim());}catch{throw new Error('Enter a public HTTPS source URL.');}
    if(u.protocol!=='https:'||u.username||u.password||u.port||!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)
      ||/\.(?:localhost|local|internal|invalid|test|example)$/i.test(u.hostname)){
      throw new Error('Use a public HTTPS hostname, with no credentials or custom port.');
    }
    return u;
  }
  function keyFor(url){
    const u=publicUrl(url);
    u.hash='';u.searchParams.sort();
    u.pathname=u.pathname.replace(/\/+$/,'')||'/';
    return u.href;
  }
  function field(r,key,min,max){
    const value=typeof r[key]==='string'?r[key].trim():'';
    if(value.length<min||value.length>max)throw new Error(key[0].toUpperCase()+key.slice(1)+' must be '+min+'–'+max+' characters.');
    return value;
  }
  function normalize(r,domains){
    if(!r||typeof r!=='object'||!ID.test(r.id||''))throw new Error('Invalid source identity.');
    const title=field(r,'title',2,200),publisher=field(r,'publisher',2,200),description=field(r,'description',8,600);
    const url=publicUrl(r.url).href;
    if(!allowedKinds.has(r.kind))throw new Error('Select a supported source type.');
    const selected=new Set(Array.isArray(r.domains)?r.domains:[]);
    if(!selected.size||[...selected].some(x=>!domains.includes(x)))throw new Error('Select at least one supported domain.');
    return {id:r.id,title,url,publisher,kind:r.kind,description,status:'pending',domains:domains.filter(x=>selected.has(x))};
  }
  function normalizeRegistry(records,domains){
    if(!Array.isArray(records)||records.length>MAX_RECORDS)throw new Error('Invalid source registry size.');
    const urls=new Set(),ids=new Set();
    return records.map(r=>{
      const item=normalize(r,domains),key=keyFor(item.url);
      if(urls.has(key))throw new Error('This source URL is already in the registry.');
      if(ids.has(item.id))throw new Error('This source identity is already in the registry.');
      urls.add(key);ids.add(item.id);return item;
    });
  }
  function defaultIdentity(){
    if(!globalThis.crypto?.getRandomValues)throw new Error('This browser cannot assign a secure source identity.');
    return 'source:'+Array.from(globalThis.crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
  }
  function boundedAnnotations(value,ids){
    if(!value||!Array.isArray(value.annotations)||value.annotations.length>ids.size)throw new Error('The ingestion adapter returned invalid metadata.');
    const used=new Set();
    return value.annotations.map(a=>{
      if(!a||!ids.has(a.id)||used.has(a.id)||typeof a.note!=='string'||a.note.trim().length>300||
         !Array.isArray(a.tags)||a.tags.length>8||a.tags.some(t=>typeof t!=='string'||!/^[a-z0-9-]{1,40}$/.test(t))){
        throw new Error('The ingestion adapter returned invalid metadata.');
      }
      used.add(a.id);return {id:a.id,note:a.note.trim(),tags:[...new Set(a.tags)]};
    });
  }

  function createRegistry({initial,domains,storage=null,key='evidence-atlas/source-registry-v1',provider=localProvider,
    clock=()=>new Date().toISOString(),identify=defaultIdentity}){
    if(!provider||typeof provider.id!=='string'||typeof provider.review!=='function')throw new Error('Invalid ingestion adapter.');
    const seed=normalizeRegistry(initial,domains);
    let records=seed,revision=0,runs=[],annotations=[],persisted=false,busy=Promise.resolve(),lastFailure=null;
    if(storage){
      try{
        const saved=JSON.parse(storage.getItem(key)||'null');
        if(saved?.schema===1&&Number.isSafeInteger(saved.revision)&&saved.revision>=0&&Array.isArray(saved.runs)){
          records=normalizeRegistry(saved.records,domains);
          revision=saved.revision;runs=saved.runs.slice(0,LOG_LIMIT);
        }
        persisted=true;
      }catch{persisted=false;}
    }
    function read(){return copy({records,domains,revision,runs,persisted,annotations});}
    function persist(){
      if(!storage){persisted=false;return;}
      try{storage.setItem(key,JSON.stringify({schema:1,revision,records,runs}));persisted=true;}
      catch{persisted=false;}
    }
    function enqueue(fn){
      const next=busy.then(fn,fn);
      busy=next.catch(()=>{});
      return next;
    }
    async function ingest(operation,proposed){
      const startedAt=clock(),id='ingest-'+(revision+1)+'-'+Date.now()+'-'+(runs.length+1);
      try{
        const candidates=normalizeRegistry(proposed,domains);
        const reviewed=await provider.review({records:copy(candidates),operation,revision:revision+1,mode:'metadata-only'});
        const nextAnnotations=boundedAnnotations(reviewed,new Set(candidates.map(r=>r.id)));
        records=candidates;annotations=nextAnnotations;revision++;
        lastFailure=null;
        runs=[{id,operation,status:'succeeded',revision,startedAt,finishedAt:clock(),recordCount:records.length,
          message:'Validated metadata and rebuilt the source projection. Approval status is unchanged.',provider:provider.id},...runs].slice(0,LOG_LIMIT);
        persist();return read();
      }catch(err){
        lastFailure={operation,proposed:copy(proposed)};
        runs=[{id,operation,status:'failed',revision,startedAt,finishedAt:clock(),recordCount:records.length,
          message:err?.message||'Ingestion failed; the previous graph is unchanged.'},...runs].slice(0,LOG_LIMIT);
        persist();throw new Error(runs[0].message);
      }
    }
    return {
      read,
      save(r){const input=copy(r);return enqueue(()=>{
        const index=input.id?records.findIndex(s=>s.id===input.id):-1;
        if(input.id&&index<0)throw new Error('That source no longer exists.');
        const item={...input,id:input.id||identify()};
        const next=records.slice();
        if(index<0)next.push(item);else next[index]=item;
        return ingest(index<0?'add':'amend',next);
      });},
      remove(id){return enqueue(()=>{
        if(!records.some(r=>r.id===id))throw new Error('That source no longer exists.');
        return ingest('remove',records.filter(r=>r.id!==id));
      });},
      retry(){return enqueue(()=>lastFailure?ingest(lastFailure.operation,lastFailure.proposed):ingest('rebuild',records));},
      manifest(metadata){return copy({...metadata,status:'pending',records});},
    };
  }
  globalThis.ATLAS_INGESTION={createRegistry,localProvider,normalizeRegistry,keyFor,publicUrl};
})();
