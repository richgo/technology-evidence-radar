'use strict';
(function(global){
  const clean = s => typeof s==='string' ? s.trim() : '';
  const distinct = a => [...new Set(a)];
  const concrete = (s,n=1) => (clean(s).match(/[\p{L}\p{N}_-]+/gu)||[]).length>=n && !/\b(TODO|TBD|placeholder)\b|<[^<>]+>/i.test(s);
  const operators = [['>=','At least (≥)'],['<=','At most (≤)'],['>','Greater than (>)'],['<','Less than (<)'],['=','Exactly (=)']];
  const fields = [
    ['title','Title',2],['gap','Evidence gap',5],['capability','We believe that…',5],
    ['outcome','Will result in…',5],['baseline','Baseline or comparison',5],['metric','Metric',2],
    ['unit','Unit',1],['sample','Sample and minimum size',2],['window','Measurement window',2],
    ['guardrail','Guardrail',5],['disconfirm','Disconfirmation rule',5],['plan','Isolated test plan',5]
  ];
  const active = a => a && clean(a.id) && clean(a.statement) && clean(a.disconfirm) &&
    !/^(retired|archived|inactive|superseded|rejected|disconfirmed|refuted|contradicted|withdrawn|removed)$/.test(clean(a.status).toLowerCase());
  function buildDraft(values,{evidence=[],evidenceRefs=[],assumptions=[]}={}){
    const refs=distinct(evidenceRefs), ids=new Set(evidence.map(e=>e.id));
    if(!refs.length||refs.some(id=>!ids.has(id))) throw Error('Select at least one available source or claim.');
    if(!assumptions.length||assumptions.some(a=>!active(a))) throw Error('Link at least one active assumption.');
    for(const a of assumptions) if(a.origin==='manual'&&(!Array.isArray(a.evidence_refs)||!a.evidence_refs.length||
      a.evidence_refs.some(id=>!refs.includes(id)))) throw Error('Keep the evidence linked to your new assumptions selected, or unlink those assumptions.');
    for(const [key,label,min] of fields) if(!concrete(values[key],min)) throw Error(label+' needs a specific value, not a placeholder.');
    const t=clean(values.threshold);
    if(!operators.some(o=>o[0]===values.operator)||!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(t)||!Number.isFinite(Number(t)))
      throw Error('Enter a finite numeric threshold and choose a comparison.');
    return {type:'hypothesis-draft',status:'untested',title:clean(values.title),evidence_refs:refs,
      assumptions:assumptions.map(a=>{
        const row={id:a.id,statement:clean(a.statement),disconfirm:clean(a.disconfirm),status:clean(a.status)||'unvalidated'};
        for(const k of ['origin','title']) if(clean(a[k])) row[k]=clean(a[k]);
        for(const k of ['evidence_refs','basis']) if(Array.isArray(a[k])) row[k]=distinct(a[k]);
        return row;
      }),gap:clean(values.gap),plan:clean(values.plan),
      hdd:{version:'hdd/v1',capability:clean(values.capability),outcome:clean(values.outcome),baseline:clean(values.baseline),
        signal:{metric:clean(values.metric),unit:clean(values.unit),operator:values.operator,threshold:Number(t),
          sample:clean(values.sample),window:clean(values.window)},guardrail:clean(values.guardrail),disconfirm:clean(values.disconfirm)}};
  }
  function mount(host,{evidence=[],assumptions=[],preselectedIds=[],onSaved}={}){
    const byId=new Map(evidence.filter(e=>e&&clean(e.id)&&clean(e.title)).map(e=>[e.id,e]));
    const byAssumption=new Map(assumptions.filter(active).map(a=>[a.id,a]));
    const refs=new Set(preselectedIds.filter(id=>byId.has(id))), selected=new Set();
    let dead=false,saving=false,blobUrl=null;
    const add=(p,t,x={},v='')=>{
      const e=document.createElement(t);
      for(const [k,value] of Object.entries(x))e.setAttribute(k,value);
      e.textContent=v;if(p)p.append(e);return e;
    };
    const panel=add(null,'section',{class:'panel card aw-hdd manual-hdd','aria-label':'Manual hypothesis editor'});
    host.replaceChildren(panel);
    add(panel,'div',{class:'tag'},'HDD / v1 · Untested');
    add(panel,'h3',{},'Create a hypothesis from evidence');
    add(panel,'p',{class:'note'},'Link the data that prompted the question. A draft is not a finding, feed approval, or permission to run an experiment.');
    const evidenceSection=add(panel,'fieldset',{id:'manual-hdd-evidence'});
    add(evidenceSection,'legend',{},'1 · Select sources or claims');
    const search=add(add(evidenceSection,'label',{class:'field'},'Filter evidence'),'input',{type:'search',placeholder:'Search title, status or description'});
    const count=add(evidenceSection,'p',{class:'manual-hdd-count','aria-live':'polite'});
    const options=add(evidenceSection,'div',{class:'manual-hdd-list',role:'group','aria-label':'Available evidence'});
    function checkbox(list,id,title,detail,checked,name){
      const label=add(list,'label',{class:'hdd-check'});
      const input=add(label,'input',{type:'checkbox',value:id,...(name?{name}:{})}); input.checked=checked;
      const content=add(label,'span',{class:'manual-hdd-label'});
      add(content,'strong',{},title);if(detail)add(content,'small',{},detail);
      return input;
    }
    function evidenceRows(){
      const q=search.value.trim().toLowerCase();
      const rows=[...byId.values()].filter(e=>[e.title,e.description,e.status].some(s=>clean(s).toLowerCase().includes(q)));
      options.replaceChildren();
      if(!rows.length)add(options,'p',{},q?'No matching sources or claims.':'No sources or claims available.');
      for(const e of rows)checkbox(options,e.id,e.title,clean(e.status),refs.has(e.id));
      count.textContent=refs.size+' selected';
    }
    const assumptionsSection=add(panel,'fieldset',{id:'manual-hdd-assumptions'});
    add(assumptionsSection,'legend',{},'2 · Link assumptions');
    const assumptionList=add(assumptionsSection,'div',{class:'manual-hdd-list',role:'group','aria-label':'Available assumptions'});
    const expand=add(assumptionsSection,'button',{type:'button','aria-expanded':'false','aria-controls':'manual-hdd-add-assumption'},'New assumption');
    const extra=add(assumptionsSection,'form',{id:'manual-hdd-add-assumption',hidden:''});
    function field(p,name,label,multi=false,type='text'){
      return add(add(p,'label',{class:'field'},label),multi?'textarea':'input',
        {name,required:'',...(multi?{rows:'2',maxlength:'1500'}:{type,maxlength:'220'}),
        ...(type==='number'?{step:'any'}:{})});
    }
    const statement=field(extra,'statement','Assumption to test',true);
    const falsifier=field(extra,'disconfirm','What would disconfirm this assumption?',true);
    const linked=add(extra,'fieldset');add(linked,'legend',{},'Evidence linked to this assumption');
    const linkRows=add(linked,'div');add(extra,'button',{type:'submit',class:'primary'},'Add and link assumption');
    const assumptionError=add(extra,'p',{class:'manual-hdd-error',role:'alert'});
    function evidenceLinks(){
      const checked=new Set([...linkRows.querySelectorAll('input:checked')].map(el=>el.value));
      linkRows.replaceChildren();
      if(!refs.size)add(linkRows,'p',{},'Select evidence in step 1 first.');
      for(const id of refs)checkbox(linkRows,id,byId.get(id).title,'',checked.has(id)||refs.size===1,'reference');
    }
    function assumptionRows(){
      assumptionList.replaceChildren();
      if(!byAssumption.size)add(assumptionList,'p',{},'No active assumptions. Add one with a falsifier and link to evidence.');
      for(const a of byAssumption.values()){
        const details='Disconfirm if: '+a.disconfirm+(a.origin==='manual'?' · Evidence: '+a.evidence_refs.map(id=>byId.get(id)?.title||id).join(' / '):'');
        checkbox(assumptionList,a.id,a.title||a.statement,details,selected.has(a.id));
      }
    }
    const form=add(panel,'form',{id:'manual-hdd-plan'});
    const test=add(form,'fieldset');add(test,'legend',{},'3 · Draft your test');
    for(const [key,name] of fields.slice(0,5))field(test,key,name,key!=='title');
    const signal=add(test,'fieldset');add(signal,'legend',{},'We will know we have succeeded when…');
    field(signal,'metric','Metric');field(signal,'unit','Unit');
    const comparator=add(add(signal,'label',{class:'field'},'Comparison'),'select',{name:'operator',required:''});
    for(const [value,label] of operators)add(comparator,'option',{value},label);
    field(signal,'threshold','Numeric threshold',false,'number');
    field(signal,'sample','Sample and minimum size');field(signal,'window','Measurement window');
    for(const [key,name] of fields.slice(-3))field(test,key,name,true);
    const save=add(form,'button',{type:'submit',class:'primary'},'Save untested draft');
    const status=add(form,'p',{class:'manual-hdd-status',role:'status'});
    const error=add(form,'p',{class:'manual-hdd-error',role:'alert'});
    const output=add(form,'div',{class:'manual-hdd-output'});
    function clearOutput(){if(blobUrl)URL.revokeObjectURL(blobUrl);blobUrl=null;output.replaceChildren();}
    function invalidate(){if(saving)return;clearOutput();error.textContent=status.textContent='';save.disabled=false;}
    search.oninput=evidenceRows;
    options.onchange=e=>{
      if(!e.target.matches('input[type=checkbox]'))return;
      if(e.target.checked)refs.add(e.target.value);else refs.delete(e.target.value);
      count.textContent=refs.size+' selected';evidenceLinks();invalidate();
    };
    assumptionList.onchange=e=>{
      if(!e.target.matches('input[type=checkbox]'))return;
      if(e.target.checked)selected.add(e.target.value);else selected.delete(e.target.value);
      invalidate();
    };
    expand.onclick=()=>{
      extra.hidden=!extra.hidden;expand.setAttribute('aria-expanded',String(!extra.hidden));
      if(!extra.hidden){evidenceLinks();statement.focus();}
    };
    extra.onsubmit=e=>{
      e.preventDefault();if(saving)return;
      const chosen=[...linkRows.querySelectorAll('input:checked')].map(e=>e.value);
      if(!concrete(statement.value,5)||!concrete(falsifier.value,5)||
        clean(statement.value).toLowerCase()===clean(falsifier.value).toLowerCase()){
        assumptionError.textContent='Write a concrete assumption and a distinct disconfirmation rule.';return;
      }
      if(!chosen.length||chosen.some(id=>!refs.has(id))){
        assumptionError.textContent='Link at least one selected source or claim to this assumption.';return;
      }
      const id='manual-assumption-'+(global.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
      byAssumption.set(id,{id,statement:clean(statement.value),disconfirm:clean(falsifier.value),
        evidence_refs:chosen,origin:'manual',status:'unvalidated'});
      selected.add(id);extra.reset();assumptionError.textContent='';extra.hidden=true;
      expand.setAttribute('aria-expanded','false');assumptionRows();invalidate();
      assumptionList.lastElementChild?.querySelector('input')?.focus();
    };
    form.oninput=invalidate;
    form.onsubmit=async e=>{
      e.preventDefault();if(saving)return;
      invalidate();
      let draft;
      try{draft=buildDraft(Object.fromEntries(new FormData(form)),{evidence:[...byId.values()],
        evidenceRefs:[...refs],assumptions:[...selected].map(id=>byAssumption.get(id))});}
      catch(err){error.textContent=err.message;return;}
      saving=true;save.disabled=true;status.textContent='Saving draft…';
      try{
        if(typeof onSaved==='function')await onSaved(draft);
        if(dead)return;
        status.textContent=typeof onSaved==='function'?'Saved an untested draft. No experiment was run.':'Draft validated. Download a copy to keep it.';
        const json=JSON.stringify(draft,null,2);
        const inspect=add(output,'details');add(inspect,'summary',{},'Inspect draft fields');add(inspect,'pre',{},json);
        blobUrl=URL.createObjectURL(new Blob([json+'\n'],{type:'application/json'}));
        add(output,'a',{class:'btn',href:blobUrl,download:'hdd-draft.json'},'Download draft');
      }catch(err){
        if(!dead){status.textContent='';error.textContent=err?.message||'Could not save. Your inputs are still here.';save.disabled=false;}
      }finally{saving=false;}
    };
    evidenceRows();assumptionRows();evidenceLinks();
    return ()=>{dead=true;clearOutput();if(panel.parentElement===host)panel.remove();};
  }
  const api={mount,buildDraft};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else global.ATLAS_MANUAL_HDD=api;
})(globalThis);
