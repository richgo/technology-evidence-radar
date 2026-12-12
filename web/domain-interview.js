'use strict';
(() => {
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const titles=['Decision','Boundaries','Sources','Assumptions','Research question','Review'];
  const labels={name:'Domain name',purpose:'Decision to inform',inScope:'Include',outOfScope:'Exclude',regionHorizon:'Geography and time horizon',sourcePolicy:'Eligible source types and exclusions',publishers:'Candidate publishers',statement:'Assumption',disconfirm:'What would disconfirm it?',researchQuestion:'Testable question',successSignal:'Measurable success signal',title:'Document title',url:'Public HTTPS URL',publisher:'Publisher',kind:'Source type',description:'What does this document cover?'};
  const keys=[['name','purpose'],['inScope','outOfScope','regionHorizon'],['sourcePolicy','publishers'],['statement','disconfirm'],['researchQuestion','successSignal']];
  const hints={name:'e.g. Wallet interoperability',purpose:'Should we pilot cross-wallet payments for UK retail customers?',inScope:'e.g. Account-to-account payments between UK consumer wallets',outOfScope:'e.g. Crypto custody and cross-border settlement',regionHorizon:'e.g. UK and EU, next 18 months',sourcePolicy:'e.g. Include standards and peer-reviewed trials. Exclude marketing copy.',publishers:'One per line, or leave blank if none',statement:'e.g. A shared payment request reduces manual entry.',disconfirm:'e.g. Users still retype the recipient in most journeys.',researchQuestion:'Compared with the current journey, does a payment request reduce errors?',successSignal:'e.g. At least 20% fewer errors over 1,000 transfers'};
  const kinds=['Research','Standard','Benchmark','Guidance','Project'];
  const norm=s=>String(s??'').trim().toLowerCase().replace(/\s+/g,' ');
  function mount(host,{existingDomains=[],onApprove,suggestSources}){
    let step=0,editing=false,busy=false,live=true;
    const data={},seeds=[],extra=[],chosen=new Map();
    let pasted='';
    async function showSuggestions(){
      const node=$('#di-suggestions');
      if(!node||!suggestSources)return;
      node.textContent='Checking the local catalogue…';
      try{
        const {name,purpose,inScope}=data;
        const results=await suggestSources({name,purpose,inScope});
        if(!live||node!==$('#di-suggestions'))return;
        const valid=Array.isArray(results)?results.filter(r=>r&&/^https:\/\//i.test(r.url)&&!/[\r\n\t]/.test(r.url)):[];
        const choices=new Map([...chosen,...valid.map(r=>[r.url,r])]);
        if(!choices.size){node.textContent='No local suggestions for this brief. You can paste sources below.';return;}
        node.innerHTML='<div class="di-label">Suggested for this brief</div><p>Choose any to include as pending candidates.</p>'+
          [...choices.values()].map((r,i)=>'<label class="di-pick"><input type="checkbox" data-di-suggest="'+i+'" value="'+esc(r.url)+'" '+(chosen.has(r.url)?'checked':'')+'><span><small>'+esc(r.publisher)+'</small><b>'+esc(r.title)+'</b><span>'+esc(r.reason)+'</span><small>'+esc(r.url)+'</small></span></label>').join('');
        node.onchange=e=>{
          if(!e.target.matches('[data-di-suggest]'))return;
          const url=e.target.value;
          if(e.target.checked)chosen.set(url,choices.get(url));else chosen.delete(url);
        };
      }catch{if(live&&node===$('#di-suggestions'))node.textContent='Suggestions unavailable. You can still paste sources.';}
    }
    const $=s=>host.querySelector(s);
    host.classList.add('di');
    const field=(key,prefix='',values=data)=>{
      const name=prefix+key,value=esc(values[key]);
      const attrs=' name="'+name+'" maxlength="'+({name:70,title:200,url:2000,publisher:200,description:600}[key]||800)+'" placeholder="'+esc(hints[key])+'"'+(key==='publishers'?'':' required');
      const control=key==='kind'?'<select name="'+name+'">'+kinds.map(k=>'<option'+(values[key]===k?' selected':'')+'>'+k+'</option>').join('')+'</select>':
        ['name','title','url','publisher'].includes(key)?'<input type="'+(key==='url'?'url':'text')+'"'+attrs+' value="'+value+'">':'<textarea rows="'+(key==='sourcePolicy'?3:2)+'"'+attrs+'>'+value+'</textarea>';
      return '<label class="di-field">'+labels[key]+(key==='publishers'?' · optional':'')+control+'</label>';
    };
    function brief(){
      const publishers=[...new Set((data.publishers||'').split(/[,;\n]/).map(s=>s.trim()).filter(s=>s&&!/^(none|n\/a|no preference)$/i.test(s)))];
      const {name,purpose,inScope,outOfScope,regionHorizon,sourcePolicy,statement,disconfirm,researchQuestion,successSignal}=data;
      return {name,purpose,inScope,outOfScope,regionHorizon,sourcePolicy,publishers,assumptions:[{statement,disconfirm},...extra.map(a=>({...a}))],researchQuestion,successSignal,seedSources:seeds.map(s=>({...s})),bulkSources:[pasted,...chosen.keys()].filter(Boolean).join('\n')};
    }
    const aux=(list,names,prefix,title)=>list.map((obj,i)=>'<fieldset><legend>'+title+' '+(i+(prefix==='seed'?1:2))+'</legend>'+names.map(k=>field(k,prefix+i+'-',obj)).join('')+'<button type="button" data-di-drop="'+i+'">Remove '+title.toLowerCase()+'</button></fieldset>').join('');
    const seedKeys=['title','url','publisher','kind','description'];
    function read(){
      const values=new FormData($('#di-form'));
      const fill=(obj,names,prefix='')=>names.forEach(k=>obj[k]=String(values.get(prefix+k)??'').trim());
      fill(data,keys[step]);
      if(step===2)pasted=values.get('bulkSources')||'';
      if(step===2)seeds.forEach((s,i)=>fill(s,seedKeys,'seed'+i+'-'));
      if(step===3)extra.forEach((a,i)=>fill(a,keys[3],'extra'+i+'-'));
    }
    function error(message,name){
      const el=$('#di-error');el.hidden=false;el.textContent=message;
      const control=name&&$('#di-form')?.elements.namedItem(name);
      if(control){control.setAttribute('aria-invalid','true');control.focus();}
      else el.focus();
      el.scrollIntoView({block:'nearest'});
    }
    function validate(){
      const fail=(message,key)=>{error(message,key);return false;};
      for(const key of keys[step])if(key!=='publishers'&&!data[key])return fail('Please complete this answer.',key);
      if(step===0){
        if(data.name.length<3||existingDomains.some(d=>norm(d.name??d)===norm(data.name)))return fail('Choose a distinct domain name not already in the atlas.','name');
        if(data.purpose.length<10)return fail('What specific decision should this evidence change?','purpose');
      }
      if(step===1){
        for(const k of ['inScope','outOfScope']){
          if(data[k].length<6||/^(all|any|everything|nothing|none|anything|all of it|not sure|other|n\/a|tbd|general|all topics)[.!]?$/i.test(data[k]))
            return fail((k==='inScope'?'Which specific use case belongs in ':'What is one related use case to leave out of ')+data.name+'? Name a technology, audience or workflow.',k);
        }
        if(norm(data.inScope)===norm(data.outOfScope))return fail('The same topic is both included and excluded. Where should the boundary fall?','outOfScope');
      }
      if(step===2)for(let i=0;i<seeds.length;i++){
        let url;try{url=new URL(seeds[i].url);}catch{}
        if(!url||url.protocol!=='https:'||url.username||url.password)return fail('Use a public HTTPS URL without credentials.','seed'+i+'-url');
        for(const k of ['title','publisher','description'])if(seeds[i][k].length<(k==='description'?8:2))return fail('Give this document a more specific '+k+'.','seed'+i+'-'+k);
      }
      if(step===2){
        const b=brief();
        if(b.publishers.length>30||b.publishers.some(s=>s.length>180))return fail('Use up to 30 publishers, each with a name of at most 180 characters.','publishers');
        if(b.bulkSources.length>50000||b.bulkSources.split(/\r?\n/).filter(s=>s.trim()).length+seeds.length>100)return fail('Use at most 100 sources and 50,000 pasted characters.','bulkSources');
        try{window.ATLAS_DOMAIN_CURATOR?.normalizeBulk?.(b);}catch(err){return fail(err.message,'bulkSources');}
      }
      if(step===3)for(const [i,a] of brief().assumptions.entries()){
        for(const k of keys[3])if(a[k].split(/\s+/).length<5)return fail('Use at least five words to describe '+(k==='statement'?'the assumption.':'what would disconfirm it.'),(i?'extra'+(i-1)+'-':'')+k);
        if(!a.statement||!a.disconfirm||norm(a.statement)===norm(a.disconfirm))return fail('What observable result would show this assumption is wrong?',(i?'extra'+(i-1)+'-':'')+'disconfirm');
      }
      for(const k of keys[step]){
        if(['name','publishers'].includes(k))continue;
        if(data[k].split(/\s+/).length<(k==='regionHorizon'?2:3))return fail('Add a little more detail for “'+labels[k]+'”. Use at least three words.',k);
      }
      if(step===4&&!/\d/.test(data.successSignal))return fail('Which metric and numeric threshold would count as success?','successSignal');
      return true;
    }
    function review(){
      const b=brief();
      const pair=(label,value)=>'<dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd>';
      return '<h2>Review your brief</h2>'+keys.map((names,i)=>{
        let body=i===3?b.assumptions.map((a,j)=>pair('Assumption '+(j+1),a.statement)+pair(labels.disconfirm,a.disconfirm)).join(''):
          names.map(k=>pair(labels[k],k==='publishers'?b.publishers.join(' · ')||'None specified':b[k])).join('');
        if(i===2){
          for(const r of chosen.values())body+=pair(r.title,r.publisher+' · '+r.url);
          if(pasted.trim())body+=pair('Pasted sources',pasted);
        }
        if(i===2)body+=seeds.map(s=>pair(s.title,s.publisher+' · '+s.kind+'\n'+s.url+'\n'+s.description)).join('');
        return '<section class="di-review"><div><strong>'+titles[i]+'</strong><button type="button" data-di-edit="'+i+'" aria-label="Edit '+titles[i]+'">Edit</button></div><dl>'+body+'</dl></section>';
      }).join('')+'<p class="di-impact">Approval creates this domain and curates local candidates against the brief. No web search, source approval or hypothesis registration.</p>';
    }
    function render(focus=true){
      const questions=['What decision do you need to make?','Where does '+data.name+' begin and end?','Which sources should count?','What needs to be true?','What could we measure?'];
      const prompts=['Name the domain, then describe the choice the evidence should help you make.','Draw a clear boundary. Name one use case on each side, then specify where and when the findings should apply.','Describe eligible material and what to reject. Naming a publisher does not approve it.','Identify a premise behind your decision and an observation that would overturn it.','Frame a comparison and give it a threshold. This is a research question, not a registered hypothesis.'];
      let content;
      if(step===5)content=review();
      else{
        content='<h2>'+esc(questions[step])+'</h2><p>'+prompts[step]+'</p>'+
          (step?'<details class="di-context"><summary>Your decision · '+esc(data.name)+'</summary><p>'+esc(data.purpose)+'</p></details>':'')+
          keys[step].map(k=>field(k)).join('');
        if(step===2)content+='<div id="di-suggestions" aria-live="polite"></div><label class="di-field">Paste sources · optional<textarea rows="4" name="bulkSources" placeholder="https://…">'+esc(pasted)+'</textarea></label><p class="di-guide">One HTTPS URL per line, or paste five tab-separated columns: title, URL, publisher, kind, description. URL-only entries stay unclassified.</p>'+aux(seeds,seedKeys,'seed','Document')+'<button type="button" id="di-more">+ Add seed document</button>';
        if(step===3)content+=aux(extra,keys[3],'extra','Assumption')+'<button type="button" id="di-more">+ Add assumption</button>';
      }
      host.innerHTML='<div class="di-top"><span>Guided brief · Offline</span><span>'+String(step+1).padStart(2,'0')+' / 06</span></div><div class="di-track" aria-hidden="true">'+titles.map((_,i)=>'<i class="'+(i<=step?'lit':'')+'"></i>').join('')+'</div>'+
        '<form id="di-form">'+content+'<div id="di-error" role="alert" tabindex="-1" hidden></div><div class="di-actions">'+
        (step?'<button type="button" id="di-back">Back</button>':'')+
        (step===5?'<button type="button" class="primary" id="di-approve">Approve brief &amp; curate</button>':'<button class="primary" type="submit" id="di-next">'+(editing||step===4?'Review brief':'Continue')+'</button>')+'</div></form>';
      if(step===2)showSuggestions();
      const heading=$('h2');heading.tabIndex=-1;
      if(focus){heading.focus({preventScroll:true});host.scrollIntoView({block:'start'});}
    }
    function submit(e){
      if(e.target.id!=='di-form')return;
      e.preventDefault();
      if(busy||step===5)return;
      read();if(!validate())return;
      step=editing?5:step+1;editing=false;render();
    }
    async function approve(){
      if(busy||step!==5)return;
      busy=true;$('#di-error').hidden=true;
      host.querySelectorAll('button').forEach(b=>b.disabled=true);
      $('#di-approve').textContent='Curating…';
      try{
        const result=await onApprove(brief());
        if(!live)return;
        const count=Number(result.linkedCount);
        host.innerHTML='<div id="di-result" role="status" tabindex="-1"><div class="di-top">Brief approved · '+esc(result.mode)+'</div><h2>'+esc(result.domainName||data.name)+'</h2>'+
          '<strong>'+count+' candidate'+(count===1?'':'s')+' linked</strong><p>'+esc(result.message)+'</p></div>';
        $('#di-result').focus();
      }catch(err){
        if(live){busy=false;host.querySelectorAll('button').forEach(b=>b.disabled=false);$('#di-approve').textContent='Approve brief & curate';error(err?.message||'Could not curate this brief. Review the details and try again.');}
      }
    }
    function click(e){
      const b=e.target.closest('button');if(!b||busy)return;
      if(b.id==='di-approve'){approve();return;}
      if(b.dataset.diEdit!==undefined){step=Number(b.dataset.diEdit);editing=true;render();return;}
      if(b.id==='di-back'){
        if(step<5)read();
        editing=false;step=Math.max(0,step-1);render();return;
      }
      if(b.id==='di-more'||b.dataset.diDrop!==undefined){
        read();
        const list=step===2?seeds:extra;
        if(b.id==='di-more'&&step===3&&extra.length>=11){error('A brief can contain up to 12 assumptions.');return;}
        if(b.id==='di-more')list.push({});else list.splice(Number(b.dataset.diDrop),1);
        render(false);
        if(b.id==='di-more')$('fieldset:last-of-type input,fieldset:last-of-type textarea')?.focus();
        else $('#di-more').focus();
      }
    }
    host.addEventListener('submit',submit);host.addEventListener('click',click);render(false);
    return ()=>{live=false;host.removeEventListener('submit',submit);host.removeEventListener('click',click);host.classList.remove('di');host.replaceChildren();};
  }
  window.ATLAS_DOMAIN_INTERVIEW={mount};
})();

