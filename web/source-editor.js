'use strict';
(() => {
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const kinds=['Research','Standard','Benchmark','Guidance','Project','Unclassified'];
  const verbs={add:'Added source',amend:'Edited source',remove:'Removed source',rebuild:'Rebuilt index'};
  const icons={
    add:'M12 5v14M5 12h14',export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    edit:'m4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20H4zM14 6l4 4',
    remove:'M4 6h16M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7',
    close:'M6 6l12 12M18 6 6 18',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6'
  };
  const icon=id=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[id]+'"/></svg>';
  const stamp=value=>{
    const date=new Date(value);
    return Number.isFinite(date.getTime())?date.toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}):'';
  };
  function mount(host,options){
    const {onSave,onRemove,onExport,onRetry}=options;
    const state={records:[],domains:[],revision:0,runs:[],persisted:false,...options};
    let edit=null,remove=null,query='',busy=false,live=true;
    const $=sel=>host.querySelector(sel);
    const byId=id=>state.records.find(r=>r.id===id);
    host.classList.add('se-root');
    host.innerHTML='<div id="se-notice" hidden><span role="status" aria-live="polite"></span><button type="button" aria-label="Dismiss notification">'+icon('close')+'</button></div>'+
      '<div id="se-summary"></div><div id="se-controls"><button type="button" class="primary" id="se-add">'+icon('add')+'Add source</button>'+
      '<button type="button" id="se-export">'+icon('export')+'Export JSON</button></div>'+
      '<div id="se-editor"></div><div id="se-listing"><label class="se-search">'+icon('search')+'<input type="search" id="se-filter" aria-label="Filter sources to edit" placeholder="Find a source or publisher…" autocomplete="off"></label>'+
      '<div id="se-count" aria-live="polite"></div><div id="se-rows"></div></div>';
    const notice=(text,error=false)=>{
      const n=$('#se-notice');
      n.hidden=!text;n.dataset.error=String(error);
      n.querySelector('span').textContent=text;
    };
    function summary(){
      const runs=[...(state.runs||[])].sort((a,b)=>Date.parse(b.finishedAt||b.startedAt)-Date.parse(a.finishedAt||a.startedAt));
      const last=runs[0];
      const history=runs.length?'<details class="se-history"><summary>Ingestion history · '+runs.length+'</summary><ol>'+runs.map(r=>
        '<li data-result="'+esc(r.status)+'"><strong>'+esc(r.status==='failed'?r.operation+' failed':verbs[r.operation]||r.operation)+'</strong>'+
        '<small>Revision '+esc(r.revision)+' · '+esc(r.recordCount)+' sources · '+esc(stamp(r.finishedAt||r.startedAt))+'</small>'+
        '<p>'+esc(r.message)+'</p></li>').join('')+'</ol></details>':'';
      $('#se-summary').innerHTML='<div class="se-metrics"><span><b>'+state.records.length+'</b> candidates</span><span>Revision '+esc(state.revision)+'</span></div>'+
        '<p>Changes update the local graph and search index. Nothing is fetched, approved or committed to Git.</p>'+
        '<div class="se-storage" data-persisted="'+!!state.persisted+'">'+(state.persisted?'Saved in this browser':'Session only · export to keep changes')+'</div>'+
        history+(last?.status==='failed'?'<div class="se-failed">'+esc(last.message||'Last ingestion failed.')+(onRetry?'<button type="button" id="se-retry">Retry ingestion</button>':'')+'</div>':'');
      $('#se-export').hidden=!onExport;
    }
    function rows(){
      const terms=query.trim().toLowerCase().split(/\s+/);
      const matching=state.records.filter(r=>{
        const corpus=[r.title,r.publisher,r.kind,r.url,r.description,...r.domains].join(' ').toLowerCase();
        return terms.every(t=>corpus.includes(t));
      });
      $('#se-count').textContent=matching.length+' of '+state.records.length+' candidates';
      $('#se-rows').innerHTML=matching.map(r=>{
        const key=esc(r.id),title=esc(r.title);
        return '<article class="se-row"><div class="se-meta"><span>'+esc(r.kind)+'</span> '+esc(r.publisher)+'</div><h3>'+title+'</h3>'+
          '<small>'+esc(r.domains.join(' · '))+'</small>'+
          (remove===r.id?'<div class="se-confirm" role="group" aria-label="Confirm removal"><strong>Remove this source?</strong>'+
            '<p>This will remove it and its links from the local graph and search index. Existing draft snapshots and the original publication are unchanged.</p>'+
            '<div><button type="button" id="se-cancel-remove">Cancel</button><button type="button" id="se-confirm-remove">Confirm removal</button></div></div>':
            '<div class="se-actions"><button type="button" data-se-edit="'+key+'" aria-label="Edit '+title+'">'+icon('edit')+'Edit</button>'+
            '<button type="button" data-se-remove="'+key+'" aria-label="Remove '+title+'">'+icon('remove')+'Remove</button></div>')+'</article>';
      }).join('')||'<p class="note">'+(state.records.length?'No matches. Try a shorter title or publisher.':'No candidates yet. Add a source to begin.')+'</p>';
    }
    function start(record){
      edit=record||{};remove=null;notice('');
      $('#se-listing').hidden=$('#se-controls').hidden=true;
      const field=(name,label,min,max,type='text')=>'<label class="field">'+label+'<input name="'+name+'" type="'+type+'" required minlength="'+min+'" '+(max?'maxlength="'+max+'" ':'')+'value="'+esc(edit[name])+'"></label>';
      const domains=state.domains.map(d=>typeof d==='string'?d:d.name);
      $('#se-editor').innerHTML='<form id="se-form"><h2>'+(record?'Edit source':'Add source')+'</h2><p>All fields are required. This record will remain a candidate.</p>'+
        field('title','Title',2,200)+field('url','Public HTTPS URL',1,2000,'url')+field('publisher','Publisher',2,200)+
        '<label class="field">Kind<select name="kind" required>'+kinds.map(k=>'<option'+(k===edit.kind?' selected':'')+'>'+k+'</option>').join('')+'</select></label>'+
        '<label class="field">Description<textarea name="description" rows="3" required minlength="8" maxlength="600">'+esc(edit.description)+'</textarea></label>'+
        '<fieldset><legend>Domains · choose at least one</legend>'+domains.map(d=>'<label><input type="checkbox" name="domains" value="'+esc(d)+'" '+(edit.domains?.includes(d)?'checked':'')+'>'+esc(d)+'</label>').join('')+'</fieldset>'+
        '<div class="se-submit"><button type="submit" class="primary" id="se-save">'+(record?'Save changes':'Save source')+'</button><button type="button" id="se-cancel">Cancel</button></div></form>';
      $('#se-form').scrollIntoView({block:'start'});
      $('#se-form input').focus({preventScroll:true});
    }
    function finish(){
      edit=remove=null;
      $('#se-editor').replaceChildren();
      $('#se-listing').hidden=$('#se-controls').hidden=false;
      rows();
    }
    function update(next={}){
      if(!live)return;
      if(next&&typeof next==='object')Object.assign(state,next);
      summary();
      if(!edit)rows();
    }
    async function change(callback,message,reset=false){
      if(!live||busy)return;
      busy=true;host.setAttribute('aria-busy','true');
      const controls=[...host.querySelectorAll('button,input,textarea,select')];
      controls.forEach(n=>n.disabled=true);
      notice('Working…');
      try{
        const latest=await callback();
        if(!live)return;
        if(reset){query='';$('#se-filter').value='';finish();}
        update(latest);
        notice(message+(reset&&!state.persisted?' Export to keep this change.':''));
        if(reset)$('#se-notice').scrollIntoView({block:'nearest'});
      }catch(error){
        if(live){
          if(options.getState)update(options.getState());
          notice(error?.message||'Could not complete this change. Please try again.',true);
        }
      }finally{
        busy=false;
        if(live){host.removeAttribute('aria-busy');controls.forEach(n=>n.disabled=false);}
      }
    }
    const click=e=>{
      const b=e.target.closest('button');
      if(!b||busy)return;
      const {seEdit,seRemove}=b.dataset;
      if(seEdit!==undefined){start(byId(seEdit));return;}
      if(seRemove!==undefined){
        notice('');remove=seRemove;rows();$('#se-cancel-remove').focus();return;
      }
      switch(b.id){
        case 'se-add':start();break;
        case 'se-cancel':finish();notice('');$('#se-add').focus();break;
        case 'se-cancel-remove':{
          const id=remove;remove=null;notice('');rows();
          [...host.querySelectorAll('[data-se-remove]')].find(node=>node.dataset.seRemove===id)?.focus();break;
        }
        case 'se-confirm-remove':if(remove)change(()=>onRemove(remove),'Source removed from the local index.',true);break;
        case 'se-export':change(()=>onExport(),'JSON export prepared.');break;
        case 'se-retry':change(()=>onRetry(),'Ingestion completed.',true);break;
        default:if(b.closest('#se-notice'))notice('');
      }
    };
    const submit=e=>{
      if(e.target.id!=='se-form')return;
      e.preventDefault();
      if(!edit||busy)return;
      const data=new FormData(e.target),record={};
      if(edit.id)record.id=edit.id;
      for(const name of ['title','url','publisher','kind','description']){
        const field=e.target.elements.namedItem(name);
        record[name]=data.get(name).trim();
        if(!record[name]||record[name].length<field.minLength){
          notice('Check the '+name+' field. Please enter at least '+field.minLength+' characters.',true);field.focus();return;
        }
      }
      let url;
      try{url=new URL(record.url);}catch{}
      if(!url||url.protocol!=='https:'||url.username||url.password){
        notice('Enter a public HTTPS URL without credentials.',true);e.target.elements.url.focus();return;
      }
      record.domains=data.getAll('domains');
      if(!record.domains.length){notice('Choose at least one domain.',true);$('#se-form input[name=domains]')?.focus();return;}
      change(()=>onSave(record),edit.id?'Changes saved to the local index.':'Source added to the local index.',true);
    };
    const filter=e=>{
      if(e.target.id==='se-filter'){query=e.target.value;remove=null;rows();}
      else if(edit&&$('#se-notice').dataset.error==='true')notice('');
    };
    host.addEventListener('click',click);host.addEventListener('submit',submit);host.addEventListener('input',filter);
    update();
    return {update,destroy(){
      if(!live)return;
      live=false;host.removeEventListener('input',filter);host.removeEventListener('click',click);host.removeEventListener('submit',submit);
      host.classList.remove('se-root');host.removeAttribute('aria-busy');host.replaceChildren();
    }};
  }
  window.ATLAS_SOURCE_EDITOR={mount};
})();
