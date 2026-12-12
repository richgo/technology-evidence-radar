'use strict';
(() => {
  const text=(v,n=5)=>typeof v==='string'&&(v.trim().match(/[\p{L}\p{N}_-]+/gu)||[]).length>=n&&!/\b(?:TBD|TODO|placeholder)\b|<[^<>]+>/i.test(v);
  const key='evidence-atlas/hdd-drafts-v1';
  function validate(draft,evidence){
    if(draft?.status!=='untested'||draft.type!=='hypothesis-draft')throw new Error('Only untested HDD drafts can be saved.');
    if(!text(draft.title,2)||!text(draft.gap)||!text(draft.plan))throw new Error('A title, specific evidence gap and isolated plan are required.');
    if(!Array.isArray(draft.evidence_refs)||!draft.evidence_refs.length||new Set(draft.evidence_refs).size!==draft.evidence_refs.length)
      throw new Error('Link at least one distinct source or claim.');
    const byId=new Map(evidence.map(r=>[r.id,r]));
    const linked=draft.evidence_refs.map(id=>{
      const item=byId.get(id);if(!item)throw new Error('A linked source has been removed. Reopen the draft editor and select current evidence.');
      return item;
    });
    if(!Array.isArray(draft.assumptions)||!draft.assumptions.length||
      new Set(draft.assumptions.map(a=>a.id)).size!==draft.assumptions.length||
      !draft.assumptions.every(a=>typeof a.id==='string'&&a.id&&text(a.statement)&&text(a.disconfirm)&&
        !['retired','contradicted'].includes(a.status)))throw new Error('Link at least one valid assumption with a disconfirming condition.');
    const h=draft.hdd, signal=h?.signal;
    if(h?.version!=='hdd/v1'||!['capability','outcome','baseline','guardrail','disconfirm'].every(k=>text(h[k])))
      throw new Error('Use every field in the strict HDD template.');
    if(!signal||!['metric','sample','window'].every(k=>text(signal[k],2))||!text(signal.unit,1)||
      !['<','<=','>','>=','='].includes(signal.operator)||!Number.isFinite(signal.threshold))
      throw new Error('Provide a measurable signal with numeric threshold, comparison, sample and window.');
    return linked;
  }
  function create(storage,clock=()=>new Date().toISOString()){
    let drafts=[],persisted=false;
    if(storage){try{
      const prior=JSON.parse(storage.getItem(key)||'[]');
      if(Array.isArray(prior))drafts=prior.slice(0,100);
      persisted=true;
    }catch{persisted=false;}}
    return {
      all:()=>JSON.parse(JSON.stringify(drafts)),
      save(draft,evidence,sourceRevision){
        const linked=validate(draft,evidence);
        const saved={...JSON.parse(JSON.stringify(draft)),id:'hdd-'+(globalThis.crypto?.randomUUID?.()||Date.now()),
          savedAt:clock(),sourceRevision,evidence_snapshot:linked.map(r=>({id:r.id,title:r.title,url:r.url,status:r.status}))};
        drafts=[saved,...drafts].slice(0,100);
        if(storage){try{storage.setItem(key,JSON.stringify(drafts));persisted=true;}catch{persisted=false;}}
        return {draft:saved,persisted};
      },
    };
  }
  globalThis.ATLAS_HDD_DRAFTS={create,validate};
})();
