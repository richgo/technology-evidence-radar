'use strict';
(() => {
const $ = s => document.querySelector(s);
const html = s => String(s ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const textURL = url => /^https:\/\//i.test(url) ? html(url) : '#';
const icon = id => '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none">' + ({
search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
close:'<path d="m5 5 14 14M19 5 5 19"/>',right:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>',
radar:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 8-8"/>',
branch:'<circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M6 8v8m0-3h7q5 0 5-5"/>',
trace:'<path d="m3 17 6-6 4 4 8-10M14 5h7v7"/>',
book:'<path d="M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5q-4-2-10 1v14"/>',
lab:'<path d="M9 3h6M10 3v7L4 20q0 1 2 1h12q2 0 2-1l-6-10V3M8 14h8"/>',
history:'<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l4 2"/>',
outside:'<path d="M14 4h6v6m0-6-9 9M9 5H4v15h15v-5"/>'
})[id]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const rings = ['Adopt','Trial','Assess','Discount'];
const tones = ['#147357','#204cc5','#8b5c0c','#8d405e'];
const fills = ['#d4eee2','#e0eaff','#faf0d9','#f6e6eb'];
const colour = ring => tones[rings.indexOf(ring)] || '#42605c';
const pill = ring => '<span class="badge" style="--tone:'+colour(ring)+';--bg:'+(fills[rings.indexOf(ring)] || '#eef4f1')+'"><i class="key"></i>'+html(ring)+'</span>';
const date = s => new Date(s+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
let db, current, edition, domain='', view='radar';
const routes=['radar','graph','research','lab','process','ask'];
let activePanel=null,panelOverride=null,workspace=null,graphInstance=null,spaceMode='sources';
const page=()=>activePanel||'space';
function readRoute(){
  const id=location.hash.slice(1);return routes.includes(id)?id:null;
}
function navigate(id,{record=true}={}){
  activePanel=routes.includes(id)?id:null;panelOverride=null;diskPanelHidden=false;manualIds=null;domainIntake=false;
  if(record&&location.hash!==(activePanel?'#'+activePanel:'')){
    const here=new URL(location.href);here.hash=activePanel||'';
    window.history.pushState(null,'',here);
  }
  render();
}
function mountSpace(selectedId=null){
  if(graphInstance) {
    if(typeof graphInstance==='function')graphInstance();else graphInstance.destroy?.();
    graphInstance=null;
  }
  const mount=workspace.graphHost;
  if(!window.ATLAS_SPACE||!window.ATLAS_SOURCE_MAP){
    mount.innerHTML='<p class="loading">The 3D assets did not load. Extract the whole ZIP, then open the HTML file.</p>';
    return;
  }
  const dataset=spaceMode==='sources'?window.ATLAS_SOURCE_MAP.graph():
    spaceMode==='curated'?window.ATLAS_SPACE_DATA.curated(db,edition.as_of):window.ATLAS_SPACE_DATA.demo();
  spaceDataset=dataset;
  graphInstance=window.ATLAS_SPACE.mount(mount,dataset,{
    mode:spaceMode,selectedId,onRequestHypothesis:id=>startManual([id]),
    onNodeSelect(id){
      if(activePanel!=='radar')return;
      diskSelected=id;
      if(matchMedia('(max-width:800px)').matches)diskPanelHidden=true;
      render();
    },
    onModeChange(mode){if(mode===spaceMode||!['sources','synthetic','curated'].includes(mode))return;spaceMode=mode;panelOverride=null;diskDomain='';diskRing='';diskSelected=null;mountSpace();render();}
  });
}
function locateNode(id){
  if(typeof graphInstance?.focus==='function')graphInstance.focus(id);
  else mountSpace(id);
}
let diskDomain='',diskRing='',diskSelected=null,diskPanelHidden=false,spaceDataset=null;
function diskConfig(){
  const placements=Object.create(null);
  if(spaceMode==='curated'){
    const applicable=db.decisions.filter(d=>d.date<=edition.as_of).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
    for(const d of applicable)placements['technology:'+d.entry]=d.ring;
  }
  return {domain:diskDomain,ring:diskRing,placements};
}
function diskPanel(){
  const config=diskConfig(),data=spaceDataset;
  const list=data.nodes.filter(n=>spaceMode==='sources'?n.type==='source':n.type==='technology');
  const visible=window.ATLAS_RADAR.layout(list,data.clusters,config);
  const byId=new Map(list.map(n=>[n.id,n]));
  const stages=window.ATLAS_RADAR.rings;
  const lookup=new Map(stages.map(x=>[x.id,x]));
  const item=byId.get(diskSelected);
  const original=spaceMode==='curated'&&item?entry(item.id.slice('technology:'.length)):null;
  const introduction=spaceMode==='sources'
    ?'These source nodes have not been assessed. They sit on a separate outer track, not on a recommendation ring.'
    :spaceMode==='curated'?'Illustrative placements only. Change the edition to see how the same technology moved.'
    :'Synthetic technologies remain on the unassessed track. This mode does not issue recommendations.';
  const select=(id,aria,prompt,options,value)=>'<label class="field">'+html(aria)+'<select id="'+id+'"><option value="">'+prompt+'</option>'+
    options.map(x=>'<option value="'+html(x[0])+'" '+(x[0]===value?'selected':'')+'>'+html(x[1])+'</option>').join('')+'</select></label>';
  return '<div class="hero"><div><div class="tag">Graph projection · top-down</div><h1>On the radar</h1><p>'+html(introduction)+'</p></div></div>'+
    '<div class="rad-filters">'+select('disk-domain','Domain sector','All domains',visible.sectors.map(x=>[x.id,x.name]),diskDomain)+
    select('disk-ring','Recommendation ring','All rings',stages.map(r=>[r.id,r.id]),diskRing)+
    (spaceMode==='curated'?'<label class="field">Radar edition<select id="edition">'+editions()+'</select></label>':'')+'</div>'+
    '<div class="rad-key" aria-label="Radar rings">'+stages.map(r=>'<span><i style="--ring:'+r.color+'"></i>'+html(r.id)+'</span>').join('')+'</div>'+
    '<div class="actions">'+button('disk-clear','Clear filters')+button('disk-full','Expand disk')+'</div>'+
    (original?'<section class="panel detail">'+detail(original)+'</section>':'')+
    '<div class="heading"><h2>On disk <small>'+visible.positions.length+'</small></h2></div>'+
    (visible.positions.length?'<div class="rad-list">'+visible.positions.map(p=>{
      const n=byId.get(p.id);
      return '<button class="rad-item" data-act="disk-node" data-id="'+html(n.id)+'" aria-pressed="'+(diskSelected===n.id)+'"><span><small style="--ring:'+lookup.get(p.stage).color+'">'+html(p.stage)+'</small><strong>'+html(n.label)+'</strong></span>'+icon('right')+'</button>';
    }).join('')+'</div>':'<p class="note">Nothing is plotted under these filters.</p>');
}

const editions = () => db.editions.map(e=>'<option value="'+html(e.id)+'" '+(e.id===edition.id?'selected':'')+'>'+html(e.label)+' · '+date(e.as_of)+'</option>').join('');
const timeline = item => db.decisions.filter(d=>d.entry===item.id && d.date<=edition.as_of).sort((a,b)=>b.date.localeCompare(a.date));
const latest = item => timeline(item)[0];
const visible = () => db.entries.filter(e=>(!domain||e.domain===domain)&&latest(e));
const linked = item => db.claims.filter(c=>item.claims.includes(c.id));
const detailRun = d => d && db.runs.find(r=>r.id===d.run && (!r.recorded_on||r.recorded_on<=edition.as_of));
const entry = id => db.entries.find(e=>e.id===id);
const external = (url,label) => '<a href="'+textURL(url)+'" rel="noopener noreferrer" target="_blank">'+html(label)+' ↗</a>';
const button = (act,label,id='',cl='') => '<button class="'+cl+'" data-act="'+act+'" data-id="'+html(id)+'">'+label+'</button>';
function heading(title, text, other=''){
  return '<div class="hero"><div><div class="tag">Open technology &nbsp;/&nbsp; Demo edition</div><h1>'+title+'</h1><p>'+text+'</p></div>'+other+'</div>';
}
let sourceRegistry=null,hddDrafts=null,sourceEditor=null,manualView=null,manualIds=null,savedDraftNotice='';
let domainIntake=false,intakeView=null;
function localStore(){
  try{return window.localStorage;}catch{return null;}
}
function saveFile(filename,payload){
  const href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)+'\n'],{type:'application/json'}));
  const a=document.createElement('a');a.href=href;a.download=filename;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(href),1000);
}
function applyRegistry(state){
  window.ATLAS_SOURCE_MAP.setRegistry(state);
  if(spaceMode==='sources'){mountSpace();graphInstance?.setRadar?.(activePanel==='radar'?diskConfig():null);}
  if(activePanel!=='process')render();
  return state;
}
function sourceManager(){
  const defs=sourceRegistry.read().domainDefinitions||[];
  return '<div class="hero"><div><div class="tag">Ingestion · source candidates</div><h1>Source registry</h1><p>Amend this local registry to re-run metadata ingestion. Edits never approve a source or alter the curated edition.</p></div></div>'+
    '<div class="actions">'+button('domain-new','+ New domain')+'</div>'+
    (defs.length?'<div class="cards">'+defs.map(d=>'<article class="panel card"><h3>'+html(d.name)+'</h3><p>Domain brief · candidate sources</p>'+button('domain-brief','View brief',d.id)+'</article>').join('')+'</div>':'')+
    '<section id="source-editor"></section><div class="aw-detail"><p class="note">Export the registry to propose a Git review. The offline workspace does not crawl these URLs. Approved-feed citation checks remain a separate pipeline.</p></div>';
}
function mountDomainInterview(){
  const host=$('#domain-interview');
  if(!host||!window.ATLAS_DOMAIN_INTERVIEW)return;
  intakeView=window.ATLAS_DOMAIN_INTERVIEW.mount(host,{
    existingDomains:sourceRegistry.read().domains,
    suggestSources:brief=>window.ATLAS_DOMAIN_CURATOR.suggestions(brief,sourceRegistry.read().records),
    onApprove:async brief=>applyRegistry(await sourceRegistry.curateDomain(brief)),
  });
}
function mountSourceManager(){
  const host=$('#source-editor');
  if(!host||!window.ATLAS_SOURCE_EDITOR)return;
  sourceEditor=window.ATLAS_SOURCE_EDITOR.mount(host,{
    ...sourceRegistry.read(),getState:()=>sourceRegistry.read(),
    onSave:async r=>applyRegistry(await sourceRegistry.save(r)),
    onRemove:async id=>applyRegistry(await sourceRegistry.remove(id)),
    onRetry:async()=>applyRegistry(await sourceRegistry.retry()),
    onExport:()=>saveFile('source-candidates.json',sourceRegistry.manifest(window.ATLAS_SOURCE_MAP.registry)),
  });
}
function linkedEvidence(){
  const docs=sourceRecords().map(r=>({id:r.id,title:r.title,url:r.url,
    description:r.description,status:'Approval pending'}));
  const claims=db.claims.map(c=>({id:'claim:'+c.id,title:c.title,url:c.source_url,
    description:c.statement,status:c.status||'Curated'}));
  return [...docs,...claims];
}
function savedHddList(){
  const evidence=new Set(linkedEvidence().map(e=>e.id));
  const rows=hddDrafts?.all()||[];
  return '<div class="heading"><h2>Saved local drafts</h2></div>'+
   (rows.length?'<div class="cards">'+rows.map(d=>{
      const missing=d.evidence_refs.filter(id=>!evidence.has(id)).length;
      return '<article class="panel card"><span class="badge">Untested HDD draft</span><h3>'+html(d.title)+'</h3><p>'+
        html(d.evidence_refs.length+' evidence links · '+d.assumptions.length+' assumptions')+'</p>'+
        (missing?'<p class="note">'+missing+' source link(s) since removed; original metadata snapshot retained.</p>':'')+
        '<div class="actions">'+button('draft-export','Download draft',d.id)+'</div></article>';
    }).join('')+'</div>':'<p class="note">No manual drafts saved yet.</p>');
}
function startManual(ids=[]){
  manualIds=ids;activePanel='lab';panelOverride=null;diskPanelHidden=false;
  if(location.hash!=='#lab'){const here=new URL(location.href);here.hash='lab';window.history.pushState(null,'',here);}
  render();
}
function mountManual(){
  const host=$('#manual-hdd-host');
  if(!host||!window.ATLAS_MANUAL_HDD)return;
  manualView=window.ATLAS_MANUAL_HDD.mount(host,{
    evidence:linkedEvidence(),assumptions:[...(db.assumptions||[]),...(sourceRegistry.read().domainDefinitions||[]).flatMap(d=>
      (d.brief?.assumptions||[]).map((a,i)=>({...a,id:d.id+'-assumption-'+(i+1),title:d.name+' · '+a.statement})))],preselectedIds:manualIds||[],
    onSaved(d){
      const result=hddDrafts.save(d,linkedEvidence(),sourceRegistry.read().revision);
      savedDraftNotice=result.persisted?'Saved as an untested local draft.':'Saved for this session; download to keep it.';
      const list=$('#manual-saved-list');if(list)list.innerHTML='<p class="note" role="status">'+html(savedDraftNotice)+'</p>'+savedHddList();
      return result;
    },
  });
}

function render(){
  if(!workspace)return;
  const screen=page();
  if(sourceEditor){sourceEditor.destroy?.();sourceEditor=null;}
  if(intakeView){if(typeof intakeView==='function')intakeView();else intakeView.destroy?.();intakeView=null;}
  if(manualView){if(typeof manualView==='function')manualView();else manualView.destroy?.();manualView=null;}
  let content='';
  if(screen==='process'&&panelOverride)content=panelOverride;
  else if(screen==='process')content=domainIntake
    ?'<div class="aw-detail">'+button('domain-back','← Source registry')+'<section id="domain-interview"></section></div>'
    :sourceManager();
  else if(screen==='lab'&&manualIds)content='<div class="aw-detail">'+button('draft-back','← Experiment register')+'<section id="manual-hdd-host"></section><div id="manual-saved-list"></div></div>';
  else if(panelOverride)content=panelOverride;
  else if(screen==='radar')content=diskPanel();
  else if(screen==='ask')content=inSourceMode()?sourceAsk():askContent();
  else if(screen!=='space' && inSourceMode())content=sourcePanel(screen);
  else if(screen==='graph')content=graphPage();
  else if(screen==='research')content=research();
  else if(screen==='lab')content=lab();
  else if(screen==='process')content=processView();
  workspace.setPanel(activePanel==='radar'&&diskPanelHidden?null:activePanel,content);
  graphInstance?.setRadar?.(activePanel==='radar'?diskConfig():null);
  if(screen==='process'){if(domainIntake)mountDomainInterview();else mountSourceManager();}
  if(screen==='lab'&&manualIds)mountManual();
}
function radarPage(){
  const items=visible();
  if(!items.includes(current)) current=items[0];
  const domains=[...new Set(db.entries.map(i=>i.domain))].sort();
  const options=domains.map(x=>'<option '+(domain===x?'selected':'')+'>'+html(x)+'</option>').join('');
  const controls='<div class="toolbar"><div class="controls"><select aria-label="Filter by domain" id="domain"><option value="">All domains</option>'+options+'</select></div><div class="segmented">'+['radar','list'].map(k=>'<button data-act="view" data-id="'+k+'" aria-pressed="'+(view===k)+'">'+icon(k)+(k==='radar'?'Radar':'List')+'</button>').join('')+'</div></div>';
  const legend='<div class="legend">'+rings.map(r=>'<span><i class="key" style="--tone:'+colour(r)+'"></i>'+r+'</span>').join('')+'<em>'+items.length+' '+(items.length===1?'entry':'entries')+'</em></div>';
  const chart=!items.length?'<p class="note">No published decisions match this edition and domain.</p>':view==='list'?'<div class="hover-list">'+items.map(i=>button('select','<span><strong>'+html(i.title)+'</strong><small>'+html(i.use_case)+'</small></span>'+pill(latest(i).ring),i.id,'list-row '+(current===i?'active':''))).join('')+'</div>':plot(items);
  const moves=items.flatMap(i=>timeline(i)).filter(d=>d.previous_ring).sort((a,b)=>b.date.localeCompare(a.date));
  return heading('Technology radar','Explore the evidence behind each recommendation.','<label class="edition"><span class="micro">Radar edition</span><select id="edition">'+editions()+'</select></label>')+
  '<div class="workspace"><section class="panel" aria-label="Technology map">'+controls+chart+legend+'</section><aside id="detail" class="panel detail" tabindex="-1" aria-label="Selected technology">'+(current?detail(current):'Select another edition or domain.')+'</aside></div>'+
  '<section><div class="heading"><h2>What changed?</h2><span class="micro">As of '+date(edition.as_of)+'</span></div>'+
  (moves.length?moves.map(m=>'<div class="panel movement"><strong>'+html(entry(m.entry).title)+'</strong>'+pill(m.previous_ring)+icon('right')+pill(m.ring)+'<span>'+date(m.date)+'</span>'+button('history','See why '+icon('right'),m.entry,'action')+'</div>').join(''):'<p class="panel movement">No ring changes in this selection.</p>')+'</section>';
}
function plot(items){
  const mobile=matchMedia('(max-width:570px)').matches;
  const w=mobile?400:700,h=mobile?420:508,cx=w/2,cy=h/2;
  const radius=mobile?179:224;
  let s='<div class="plot"><span class="chart-label">RADIAL VIEW / '+String(db.editions.indexOf(edition)+1).padStart(2,'0')+'</span><div class="north" aria-hidden="true">N<br>↑</div><svg class="radar" viewBox="0 0 '+w+' '+h+'" role="group" aria-label="Select a technology to inspect its recommendation. Rings run from Adopt at the centre to Discount at the edge.">';
  const circle=(r,attrs)=>'<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" '+attrs+'/>';
  const point=(a,r)=>[cx+Math.cos(a)*r,cy+Math.sin(a)*r];
  const line=(a,b,attrs)=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" '+attrs+'/>';
  for(let i=3;i>=0;i--) s+=circle(radius*(i+1)/4,'fill="'+['#d7ede2','#e4ecfe','#fbf1dc','#f6e9ed'][i]+'" fill-opacity=".76" stroke="'+tones[i]+'" stroke-opacity=".4"');
  for(let j=0;j<120;j++){
    const a=j*Math.PI/60;
    s+=line(point(a,radius+3),point(a,radius+(j%5?6:11)),'stroke="#799089" stroke-opacity=".65"');
    if(j%15===0)s+=line(point(a,0),point(a,radius),'class="geoline"');
  }
  s+=circle(3,'fill="#32574f"');
  rings.forEach((r,i)=>{s+='<text text-anchor="middle" x="'+cx+'" y="'+(cy-(i+.5)*radius/4+4)+'" class="zone" style="fill:'+colour(r)+'">'+r+'</text>'});
  const labels=[];
  items.forEach((item,i)=>{
    const d=latest(item),ring=rings.indexOf(d.ring);
    const offset=[-.32,-2.75,1.00,2.45,.6,-.95,1.9,-1.85][i%8];
    const angle=items.length<=8?offset:Math.PI*2*i/items.length-.22;
    const [x,y]=point(angle,(ring+.55)*radius/4);
    const side=x>=cx?1:-1;
    const size=mobile?12:13, name=item.title;
    const length=Math.min(w-20,Math.max(104,name.length*size*.55+24));
    const lx=side>0?Math.min(w-length-9,x+24):Math.max(9,x-24-length);
    let ly=Math.min(h-42,Math.max(8,y+(y>cy?30:-58)));
    for(let t=0;t<12 && labels.some(b=>b.x<lx+length+3 && b.x+b.w+3>lx && Math.abs(b.y-ly)<35);t++)ly=(ly+40)%(h-44)+3;
    labels.push({x:lx,y:ly,w:length});
    const start=Math.max(lx+12,Math.min(lx+length-12,x));
    const focus=item===current, c=tones[ring];
    s+='<g role="button" tabindex="0" class="blip '+(focus?'selected':'')+'" aria-label="'+html(name)+', '+d.ring+'" aria-pressed="'+focus+'" data-act="select" data-id="'+html(item.id)+'"><title>'+html(item.use_case)+'</title>'+
      line([x,y],[start,ly+15],'stroke="'+c+'" stroke-opacity=".7" stroke-width="1.3"')+
      '<circle cx="'+x+'" cy="'+y+'" r="19" fill="'+c+'" fill-opacity="'+(focus?.16:.05)+'"/>'+
      (focus?'<circle cx="'+x+'" cy="'+y+'" r="14" stroke="'+c+'" stroke-width="1.3" fill="none"/>':'')+
      '<circle class="dot" cx="'+x+'" cy="'+y+'" r="'+(focus?9:7)+'" fill="'+c+'"/>'+
      '<rect class="label-box" x="'+lx+'" y="'+ly+'" width="'+length+'" height="30" rx="7"/><text style="font-size:'+size+'px" x="'+(lx+length/2)+'" y="'+(ly+19)+'" text-anchor="middle">'+html(name)+'</text></g>';
  });
  return s+'</svg></div>';
}
const linkRow=(action,symbol,label,id)=>button(action,'<span>'+icon(symbol)+html(label)+'</span>'+icon('right'),id);
function detail(i){
  const d=latest(i),run=detailRun(d);
  const strength=!run && /reproduced/i.test(i.strength)?'Primary documentation':i.strength;
  return '<div class="between"><div class="micro">'+html(i.domain)+'</div>'+pill(d.ring)+'</div><h2>'+html(i.title)+'</h2><p class="intro">'+html(i.use_case)+'</p><div class="facts"><div><small>Market maturity</small><strong>'+html(i.maturity)+'</strong></div><div><small>Evidence strength</small><strong>'+html(strength)+'</strong></div></div>'+
    '<div class="story"><h3>'+icon('trace')+(d.previous_ring?'Why it moved':'Why '+html(d.ring.toLowerCase())+'?')+'</h3><p>'+html(d.reason)+'</p></div>'+
    '<div class="drawer-links">'+linkRow('evidence','book','Inspect evidence ('+linked(i).length+')',i.id)+(run?linkRow('run','lab','Benchmark · '+run.status,run.id):'')+linkRow('history','history','Decision history',i.id)+'</div>'+
    '<div class="version"><span>'+date(d.date)+'</span><span>'+(d.simulation?'Illustrative decision':html(d.owner))+'</span></div><div class="actions">'+button('propose',icon('branch')+'Propose a change',i.id,'primary')+button('ask','Ask about this',i.id)+button('graph-open','Explore graph',i.id)+button('space-open','Explore in 3D',i.id)+'</div>';
}
function claimCard(c){
  return '<article class="panel card"><span class="micro">'+html(c.status)+'</span><h3>'+html(c.title)+'</h3><p>'+html(c.statement)+'</p><p><strong>Scope:</strong> '+html(c.scope)+'</p>'+(c.excerpt?'<blockquote>'+html(c.excerpt)+'</blockquote>':'')+'<small>'+html(c.locator)+'</small><div class="actions">'+external(c.source_url,c.source_title)+button('hdd-from','Draft hypothesis','claim:'+c.id)+'</div>'+(c.tags||[]).map(t=>'<span class="badge">'+html(t)+'</span> ').join('')+'</article>';
}
function research(){
  return heading('Evidence library','Read the precise claim, its boundaries and the source passage.')+'<div class="search"><input id="filter" type="search" aria-label="Filter claims" placeholder="Filter by keyword, source or tag"></div><div class="cards" id="claims">'+db.claims.map(claimCard).join('')+'</div>';
}
function runCard(r){
  return '<article class="panel card"><span class="badge">'+html(r.status)+'</span><h3>'+html(r.title)+'</h3><p>'+html(r.summary)+'</p><dl>'+Object.entries(r.metrics).map(([k,v])=>'<dt>'+html(k)+'</dt><dd>'+html(typeof v==='object'?JSON.stringify(v):v)+'</dd>').join('')+'</dl><small>'+html(r.recorded_on||'')+(r.independent_replication===false?' · Not an independent replication':'')+'</small></article>';
}
function assumptionCard(a){
  return '<article class="panel card"><span class="badge">Assumption · '+html(a.status)+'</span><h3>'+html(a.title)+'</h3><p>'+html(a.statement)+'</p><p><strong>Disconfirm if:</strong> '+html(a.disconfirm)+'</p></article>';
}
function hypothesisCard(h){
  const v=h.hdd, m=v.signal;
  const assumptions=h.assumptions.map(id=>db.assumptions.find(a=>a.id===id)).filter(Boolean);
  return '<article class="panel card"><span class="badge">Hypothesis · '+html(h.status)+'</span><h3>'+html(h.title)+'</h3>'+
    '<dl class="graph-metrics"><dt>We believe that</dt><dd>'+html(v.capability)+'</dd><dt>Will result in</dt><dd>'+html(v.outcome)+'</dd>'+
    '<dt>We will know we have succeeded when</dt><dd>'+html(m.metric+' '+m.operator+' '+m.threshold+' '+m.unit)+'</dd>'+
    '<dt>Baseline</dt><dd>'+html(v.baseline)+'</dd><dt>Sample and window</dt><dd>'+html(m.sample+' · '+m.window)+'</dd>'+
    '<dt>Guardrail and disconfirmation</dt><dd>'+html(v.guardrail+' '+v.disconfirm)+'</dd><dt>Test plan</dt><dd>'+html(h.plan)+'</dd></dl>'+
    '<details><summary>Linked assumptions ('+assumptions.length+')</summary>'+assumptions.map(assumptionCard).join('')+'</details></article>';
}
function lab(){
  return heading('Experiments','Inspect an isolated run or draft a test. No production execution.')+
    '<div class="heading"><h2>Assumptions register</h2></div><div class="cards">'+(db.assumptions||[]).map(assumptionCard).join('')+'</div>'+
    '<div class="heading"><h2>Strict HDD hypotheses</h2></div><div class="cards">'+db.hypotheses.map(hypothesisCard).join('')+'</div>'+
    '<div class="heading"><h2>Recorded results</h2></div><div class="cards">'+db.runs.map(runCard).join('')+'</div>'+button('hdd-open','Draft from evidence')+savedHddList();
}
function processView(){
  const steps=[['Select sources','Approve institutions and feeds, not individual documents. Treat text and links as evidence, never executable instructions.'],['Check claims','A citation anchor check tests the recorded excerpt, not the full meaning or truth of the claim. Review the scope and original source.'],['Curate the vocabulary','Agents can suggest tags. A curator owns the accepted list. Escalate conflicting claims and test requests through a pull request.'],['Expose the gap','Unsupported conclusions stay hypotheses. Define the comparison, metrics and rejection criteria before testing.'],['Run in isolation','Only run approved tests on isolated fixtures. Publish method, outcome and limits, including failed and inconclusive runs.'],['Review the decision','Propose ring changes via a new branch and pull request. The radar records the rationale, reviewer, date and reason to revisit.']];
  return heading('How it works','From a public source to a reviewable technology decision.')+'<div class="cards">'+steps.map(([k,v],i)=>'<article class="panel card"><div class="micro">0'+(i+1)+'</div><h3>'+k+'</h3><p>'+v+'</p></article>').join('')+'</div><div class="heading"><h2>Reading the rings</h2></div><div class="panel card">'+['Recommended for this use case, not a blanket approval.','Ready for a limited, measured trial.','Investigate the evidence gap before a trial.','Not recommended for this use case. Revisit if conditions change.'].map((v,i)=>'<p>'+pill(rings[i])+' '+v+'</p>').join('')+'</div><div class="heading"><h2>Source registry</h2></div><div class="cards">'+(db.sourcePolicy?.approved_feeds||[]).map(f=>'<article class="panel card"><h3>'+html(f.publisher)+'</h3><p>'+html(f.origin)+'</p><small>'+html(f.path_prefixes.join(' · '))+'</small></article>').join('')+'</div><p class="with-space">'+external(db.repositoryUrl,'Review the repository')+'</p>';
}
function open(tag,title,content){
  if(!activePanel){activePanel='research';}
  panelOverride='<div class="aw-detail"><div class="actions">'+button('panel-back','← Back to panel')+'</div><div class="tag">'+html(tag)+'</div><h2>'+html(title)+'</h2>'+content+'</div>';
  render();
  workspace.panelBody.scrollTop=0;
  workspace.panelBody.focus({preventScroll:true});
}
function history(i){
  open('Radar history',i.title,timeline(i).map(d=>'<article class="panel card"><div class="pills">'+(d.previous_ring?pill(d.previous_ring)+icon('right'):'')+pill(d.ring)+'</div><small>'+date(d.date)+' · '+html(d.owner)+(d.simulation?' · Simulation':'')+'</small><p>'+html(d.reason)+'</p><p><strong>Revisit:</strong> '+html(d.revisit)+'</p><div class="actions">'+(detailRun(d)?button('run','Inspect benchmark',d.run,'action'):'')+(d.pr?external(d.pr,'Pull request'):'')+'</div></article>').join(''));
}
function askContent(i){
  return '<div class="hero"><div><h1>Ask the atlas</h1><p>This demo searches the curated index locally; it does not generate findings.</p></div></div>'+
  '<form id="ask-form" class="search"><label class="field">Research question<input required id="question" placeholder="What can a covering index prove?" value="'+html(i?.title||'')+'"></label><button class="primary">Find evidence</button></form><div id="answers" aria-live="polite"></div>';
}
function ask(i){
  navigate('ask');
  if(i&&!inSourceMode()){panelOverride=askContent(i);render();answer(i.title);}
  $('#question')?.focus();
}
function answer(q){
  const ignore=new Set('can will what which does make work have should would that this with from about could need there their those these when where then into improve using use more less'.split(' '));
  const words=[...new Set(q.toLowerCase().match(/[a-z0-9]+/g)||[])].filter(t=>t.length>2&&!ignore.has(t));
  const score=s=>words.reduce((n,w)=>n+Number(s.toLowerCase().includes(w)),0);
  const hit=db.entries.map(i=>({i,n:score([i.id,i.title,i.domain,i.summary,...linked(i).flatMap(c=>[c.title,c.statement,...(c.tags||[])])].join(' '))})).sort((a,b)=>b.n-a.n)[0];
  const subject=hit?.n?hit.i:null;
  const plans=db.hypotheses.filter(h=>h.entry===subject?.id);
  $('#answers').innerHTML=(subject?'<h3>Related evidence · '+html(subject.title)+'</h3><p class="subtle">A matching passage does not establish the entire premise of your question.</p>'+linked(subject).map(claimCard).join(''):'<p class="note">Insufficient evidence in this index. No matching claim was found.</p>')+
  (plans.length?plans.map(hypothesisCard).join(''):'<div class="panel card"><span class="badge">Hypothesis needed</span><p>'+html(q)+'</p><p>Not a hypothesis yet. Draft one with a linked assumption and measurable success and rejection criteria.</p>'+button('hdd-open','Draft with HDD')+'</div>');
}
function propose(i){
  const d=latest(i);
  if(edition!==db.editions.at(-1)){open('Historical view','Select the latest edition','<p>Review the current recommendation before proposing a change.</p>');return}
  open('Editorial workflow','Propose a change','<p>'+html(i.title)+' · '+pill(d.ring)+'</p><p class="subtle with-space">Prepare a Markdown decision record. Use a new branch and open a pull request, never commit directly to main.</p><form id="proposal">'+
    '<label class="field">Proposed ring<select name="ring">'+rings.filter(r=>r!==d.ring).map(r=>'<option>'+r+'</option>').join('')+'</select></label>'+
    '<label class="field">Reviewer or owner<input required name="owner" maxlength="100"></label><label class="field">Reason and supporting evidence<textarea required name="reason" rows="3" maxlength="800"></textarea></label><label class="field">Revisit when<input required name="revisit" maxlength="300"></label>'+
    '<label class="field">Supporting run<select name="run"><option value="">No run attached</option>'+db.runs.map(r=>'<option value="'+html(r.id)+'">'+html(r.title)+'</option>').join('')+'</select></label><button class="primary">Prepare PR record</button></form><div id="draft" aria-live="polite"></div>');
  $('#proposal').onsubmit=e=>{
    e.preventDefault();
    const v=Object.fromEntries(new FormData(e.target)),today=new Date().toISOString().slice(0,10);
    const id=i.id+'-z-'+today+'-'+v.ring.toLowerCase();
    const fields={type:'decision',id,entry:i.id,ring:v.ring,previous_ring:d.ring,date:today,owner:v.owner.trim(),reason:v.reason.trim(),revisit:v.revisit.trim(),run:v.run||null,simulation:!!d.simulation};
    const body='---\n'+Object.entries(fields).map(([k,x])=>k+': '+JSON.stringify(x)).join('\n')+'\n---\n\n# Radar change proposal\n\nReview the evidence and scope before merging.\n';
    const path='evidence/decisions/'+id+'.md';
    const editor=db.repositoryUrl+'/new/main?filename='+encodeURIComponent(path);
    $('#draft').innerHTML='<p class="note with-space">'+(d.simulation?'This is a demo decision and stays a simulation. ':'')+'No changes sent. Paste the record in GitHub, choose a new branch and submit a PR. For live Adopt records, add the PR URL as the pr field before merging.</p><pre>'+html(body)+'</pre><div class="actions"><a id="save-draft" class="btn" download="'+html(id)+'.md" href="data:text/markdown;charset=utf-8,'+html(encodeURIComponent(body))+'">Download record</a>'+external(editor,'Open GitHub editor')+'</div>';
    $('#draft').scrollIntoView({block:'nearest'});
    e.target.oninput=()=>{$('#draft').innerHTML=''};
  };
}
const sourceDomains=()=>window.ATLAS_SOURCE_MAP.domains;
const sourceRecords=()=>window.ATLAS_SOURCE_MAP.records;
const inSourceMode=()=>spaceMode==='sources';
let sourceDomain='',sourceQuery='';
const sourceTag=label=>'<span class="badge pending-badge">'+html(label)+'</span>';
function panelHeading(title,copy){
  return '<div class="hero"><div><div class="tag">Source review · pending approval</div><h1>'+html(title)+'</h1><p>'+html(copy)+'</p></div></div>';
}
function sourceCard(r){
  return '<article class="panel card"><div class="pills">'+sourceTag(r.kind)+sourceTag('Approval pending')+'</div><h3>'+html(r.title)+'</h3><small>'+html(r.publisher+' · '+r.domains.join(' / '))+'</small><p>'+html(r.description)+'</p><div class="actions">'+external(r.url,'Open primary source')+button('source-focus','Locate on graph',r.id)+button('hdd-from','Draft hypothesis',r.id)+'</div></article>';
}
function sourceMatches(q,scoped=true){
  const words=q.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
  if(!words.length)return sourceRecords().filter(r=>!scoped||!sourceDomain||r.domains.includes(sourceDomain));
  const stop=new Set(['an','the','what','for','do','does','it','a','i','should','we','in','how','and','is','can','our']);
  const terms=words.filter(x=>!stop.has(x));
  if(!terms.length)return [];
  return sourceRecords().filter(r=>!scoped||!sourceDomain||r.domains.includes(sourceDomain)).map(r=>{
    const corpus=[r.title,r.publisher,r.description,...r.domains].join(' ').toLowerCase();
    return {r,score:terms.filter(w=>corpus.includes(w)).length};
  }).filter(x=>x.score).sort((a,b)=>b.score-a.score||a.r.title.localeCompare(b.r.title)).map(x=>x.r);
}
function sourceGrid(q){
  const hits=sourceMatches(q);
  return '<p class="subtle">'+hits.length+' source candidates · none approved</p><div class="cards">'+hits.map(sourceCard).join('')+'</div>';
}
function domainList(){
  return '<div class="cards">'+sourceDomains().map(d=>{
    const total=sourceRecords().filter(r=>r.domains.includes(d.name)).length;
    return '<article class="panel card"><h3>'+html(d.name)+'</h3><p>'+total+' candidate sources</p><div class="actions">'+button('source-domain','Browse sources',d.name)+button('source-focus','Locate domain','domain:'+d.id)+'</div></article>';
  }).join('')+'</div>';
}
function sourcePanel(section){
  if(section==='research')return panelHeading('Evidence library','Browse primary-source records shortlisted for review. These descriptions are not approved findings.')+
    '<div class="search"><label class="field">Domain<select id="source-domain"><option value="">All six domains</option>'+
    sourceDomains().map(d=>'<option '+(sourceDomain===d.name?'selected':'')+'>'+html(d.name)+'</option>').join('')+
    '</select></label><label class="field">Filter sources<input type="search" id="source-filter" value="'+html(sourceQuery)+'" placeholder="Title, publisher or topic"></label></div><div id="source-results" aria-live="polite">'+sourceGrid(sourceQuery)+'</div>';
  if(section==='graph')return panelHeading('Evidence lineage','The source graph links real artifacts to the domains and publishing organisations shown here. No inferred claims are drawn.')+domainList();
  if(section==='radar')return panelHeading('Technology radar','No adoption decisions yet for these six domains. Source discovery does not move a radar ring.')+domainList()+
    '<p class="note">The previous sample radar remains available in the Curated demo dataset.</p>';
  if(section==='lab')return panelHeading('Experiments','No benchmark results yet for these candidate sources. Select actual source records, then link an assumption and define the test.')+button('hdd-open','Draft from evidence')+savedHddList()+
    '<p class="note">Drafts are local and untested. Only reviewed, isolated benchmark plans may be run.</p>';
  return panelHeading('Source workflow','These candidates are separate from the approved feed registry. Nothing here triggers ingestion, a verdict or a recommendation.')+
    '<div class="cards"><article class="panel card"><h3>1 · Discover</h3><p>GPT-5.6 Luna located public artifacts and checked their identities and scope.</p></article>'+
    '<article class="panel card"><h3>2 · Review publishers and feeds</h3><p>'+sourceRecords().length+
    ' unique documents are pending. Review the site, scope and any redistribution restrictions before admitting a feed.</p>'+external(db.repositoryUrl+'/blob/main/evidence/source-candidates.json','Review candidate manifest')+'</article>'+
    '<article class="panel card"><h3>3 · Curate, then test</h3><p>Check claim citations separately, record assumptions, pre-register a strict HDD hypothesis, and review any radar changes by pull request.</p></article></div>';
}
function sourceAsk(){
  return '<div class="hero"><div><h1>Ask the atlas</h1><p>Search source metadata. Pending material can suggest what to investigate, not what to conclude.</p></div></div>'+
    '<form id="ask-sources" class="search"><label class="field">Research question<input required id="question" placeholder="What is AP2?" maxlength="500"></label><button class="primary">Find sources</button></form><div id="answers" aria-live="polite"></div>';
}

const graphKinds = {
  catalog:['Atlas','#125951'], domain:['Domain','#425f62'],
  technology:['Technology','#125951'], claim:['Claim','#244a9f'],
  source:['Source','#755525'], tag:['Topic tag','#476863'],
  assumption:['Assumption','#897242'], hypothesis:['Hypothesis','#763d88'], decision:['Decision','#234e79'],
  run:['Benchmark','#28684b'],
};
let graphKey,graphDepth=1,graphTrail=[];
function graphModel(){return window.atlasGraphModel(db,edition.as_of)}
function nodeTitle(s,limit){
  const out=[];
  for(const word of s.split(/\s+/)) {
    const last=out.length-1;
    if(last>=0 && out[last].length+word.length+1<=limit)out[last]+=' '+word;
    else out.push(word);
  }
  return out.length<=2?out.map(x=>x.length>limit?x.slice(0,limit-1)+'…':x)
    :[out[0].slice(0,limit),out[1].slice(0,limit-1)+'…'];
}
function graphDiagram(g,key) {
  const {distance,links}=g.neighborhood(key,graphDepth);
  const deepest=Math.max(...distance.values());
  const cols=Array.from({length:deepest+1},(_,j)=>[...distance.keys()].filter(x=>distance.get(x)===j));
  const compact=matchMedia('(max-width:570px)').matches;
  const width=compact?360:deepest===2?920:700, card=compact?156:deepest===2?235:255;
  let height=Math.max(360,cols.reduce((n,c)=>Math.max(n,c.length),0)*84+72);
  const pos=new Map(), headings=[];
  if(compact){
    let y=22;
    cols.forEach((ids,j)=>{
      headings[j]={x:18,y};
      const columns=ids.length===1?1:2;
      ids.forEach((id,k)=>pos.set(id,{
        x:columns===1?(width-card)/2:18+(k%columns)*168,
        y:y+14+Math.floor(k/columns)*69,
      }));
      y+=Math.ceil(ids.length/columns)*69+33;
    });
    height=y-12;
  }else{
    cols.forEach((ids,j)=>{
      headings[j]={x:deepest?26+j*(width-card-52)/deepest:(width-card)/2,y:29};
      ids.forEach((id,k)=>pos.set(id,{x:headings[j].x,y:48+((height-66)*(k+.5))/ids.length-29}));
    });
  }
  const connectors=links.map(l=>{
    const p=pos.get(l.from), q=pos.get(l.to), left=p.x<=q.x?p:q,right=left===p?q:p;
    const a=left.x+card,b=left.y+29,d=right.y+29;
    let c=right.x, path;
    if(compact&&p.y!==q.y){
      const top=p.y<q.y?p:q,bottom=top===p?q:p;
      const x1=top.x+card/2,x2=bottom.x+card/2, y1=top.y+58,y2=bottom.y,m=(y1+y2)/2;
      path='M '+x1+' '+y1+' C '+x1+' '+m+' '+x2+' '+m+' '+x2+' '+y2;
    } else if(right.x===left.x){
      c=right.x+card;
      path='M '+a+' '+b+' C '+(a+19)+' '+b+' '+(c+19)+' '+d+' '+c+' '+d;
    } else {
      const m=(a+c)/2;
      path='M '+a+' '+b+' C '+m+' '+b+' '+m+' '+d+' '+c+' '+d;
    }
    return '<path class="graph-edge'+(l.from===key||l.to===key?' primary-edge':'')+'" d="'+path+'"><title>'+html(g.nodes.get(l.from).title+' '+l.verb+' '+g.nodes.get(l.to).title)+'</title></path>';
  }).join('');
  const cards=[...distance.keys()].map(id=>{
    const n=g.nodes.get(id),{x,y}=pos.get(id),[label,color]=graphKinds[n.kind],focus=id===key;
    const lines=nodeTitle(n.title,compact?21:deepest===2?25:29);
    return '<g class="graph-node'+(focus?' graph-focus':'')+'" tabindex="0" role="button" aria-label="'+html(label+': '+n.title)+'" aria-pressed="'+focus+'" data-act="graph-node" data-id="'+html(id)+'" transform="translate('+x+' '+y+')" style="--node:'+color+'"><title>'+html(n.title)+'</title><rect width="'+card+'" height="58" rx="10"/><circle cx="15" cy="15" r="4"/><text class="graph-node-kind" x="25" y="19">'+label+'</text><text class="graph-node-title" x="13" y="'+(lines.length===1?42:35)+'">'+lines.map((line,i)=>'<tspan x="13" dy="'+(i?16:0)+'">'+html(line)+'</tspan>').join('')+'</text></g>';
  }).join('');
  return '<div class="graph-scroll" role="region" aria-label="Scrollable evidence diagram" tabindex="0"><svg class="evidence-diagram" viewBox="0 0 '+width+' '+height+'" role="group" aria-label="Interactive graph. Select a node to follow its connections.">'+
    headings.map(({x,y},j)=>'<text class="graph-col" x="'+x+'" y="'+y+'">'+['FOCUS','DIRECT CONNECTIONS','TWO STEPS AWAY'][j]+'</text>').join('')+
    connectors+cards+'</svg></div><div class="graph-caption"><span>'+distance.size+' nodes · '+links.length+' '+(links.length===1?'link':'links')+'</span><span>Click a node to follow its links</span></div>';
}
function graphDetail(g,key){
  const n=g.nodes.get(key),d=n.data;
  const sections={
    catalog:()=>'<p>Choose a domain to see the technologies it contains, then follow their published evidence.</p>',
    domain:()=>'<p>A domain groups technologies with related use cases. Follow any technology to its published evidence.</p>',
    technology:()=>'<p>'+html(d.summary)+'</p><p class="graph-note">'+html(d.use_case)+'</p>',
    claim:()=>'<p>'+html(d.statement)+'</p><p class="graph-note"><strong>Scope:</strong> '+html(d.scope)+'</p>',
    source:()=>d.passages.map(p=>'<p class="graph-note">'+html(p.locator)+'</p><blockquote>'+html(p.excerpt)+'</blockquote>').join('')+'<p>'+external(d.url,'Open original source')+'</p>',
    tag:()=>'<p>Canonical topic tag. Related claims appear here because a curator accepted this tag, not because a model guessed a connection.</p>',
    assumption:()=>'<p>'+html(d.statement)+'</p><p class="graph-note"><strong>Disconfirm:</strong> '+html(d.disconfirm)+'</p>',
    hypothesis:()=>'<p>'+html(d.gap)+'</p><p class="graph-note"><strong>Test plan:</strong> '+html(d.plan)+'</p>',
    decision:()=>'<p>'+html(d.reason)+'</p><p class="graph-note"><strong>Revisit if:</strong> '+html(d.revisit)+'</p><small>'+date(d.date)+(d.simulation?' · Illustrative decision':'')+'</small>',
    run:()=>'<p>'+html(d.summary)+'</p><dl class="graph-metrics">'+Object.entries(d.metrics).map(([k,v])=>'<dt>'+html(k)+'</dt><dd>'+html(v)+'</dd>').join('')+'</dl>',
  };
  return '<aside class="panel graph-detail detail" id="graph-inspector" tabindex="-1"><div class="tag">'+graphKinds[n.kind][0]+'</div><h2>'+html(n.title)+'</h2>'+sections[n.kind]()+ 
    '<div class="graph-neighbors"><div class="micro">Direct connections</div>'+g.adjacent(key).map(e=>{
      const target=g.nodes.get(e.key), [label,color]=graphKinds[target.kind];
      return '<button data-act="graph-node" data-id="'+html(e.key)+'" style="--node:'+color+'"><span><small>'+html(e.verb)+' · '+label+'</small><strong>'+html(target.title)+'</strong></span>'+icon('right')+'</button>';
    }).join('')+'</div></aside>';
}
function graphPage(){
  const g=graphModel();
  if(!g.nodes.has(graphKey))graphKey=g.nodes.has('technology:'+current?.id)?'technology:'+current.id:g.atlas;
  const targets=[...g.nodes.values()].filter(x=>x.kind==='technology');
  return heading('Evidence graph','Follow the links from a recommendation to what supports it.',
    '<label class="edition"><span class="micro">Radar edition</span><select id="edition">'+editions()+'</select></label>')+
    '<div class="workspace graph-workspace"><section class="panel graph-board" aria-label="Evidence graph canvas"><div class="graph-toolbar">'+
    '<div class="graph-tools"><button data-act="graph-home">All domains</button><label class="graph-select"><span class="micro">Jump to</span><select id="graph-jump" aria-label="Jump to technology"><option value="">Select a technology</option>'+targets.map(n=>'<option value="'+html(n.key)+'" '+(n.key===graphKey?'selected':'')+'>'+html(n.title)+'</option>').join('')+'</select></label>'+
    (graphTrail.some(x=>g.nodes.has(x))?'<button data-act="graph-back">← Back</button>':'')+
    '</div><div class="segmented" aria-label="Graph depth">'+[1,2].map(n=>'<button data-act="graph-depth" data-id="'+n+'" aria-pressed="'+(graphDepth===n)+'">'+(n===1?'1 step':'2 steps')+'</button>').join('')+'</div></div>'+
    graphDiagram(g,graphKey)+'</section>'+graphDetail(g,graphKey)+'</div>';
}
function focusGraph(key, options={}){
  const g=graphModel();
  if(!g.nodes.has(key))return;
  if(graphKey!==key && options.record!==false && g.nodes.has(graphKey))graphTrail.push(graphKey);
  graphKey=key;
  if(page()!=='graph'){navigate('graph');return;}
  render();
  if(options.inspect) {
    $('#graph-inspector').focus({preventScroll:true});
    if(matchMedia('(max-width:850px)').matches)$('#graph-inspector').scrollIntoView({block:'start'});
  }
}

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  const {act,id}=b.dataset,i=entry(id);
  if(act==='select'||act==='view'){
    if(act==='select')current=i;else view=id;
    render();
    if(act==='select'&&matchMedia('(max-width:850px)').matches)$('#detail').scrollIntoView({block:'start'});
    if(!e.detail) [...document.querySelectorAll('[data-act]')].find(x=>x.dataset.act===act&&x.dataset.id===id)?.focus({preventScroll:true});
  }
  if(act==='disk-node'){diskSelected=id;locateNode(id);return;}
  if(act==='disk-clear'){diskDomain='';diskRing='';render();return;}
  if(act==='disk-full'){diskPanelHidden=true;render();return;}
  if(act==='panel-back'){panelOverride=null;render();workspace.panelBody.focus();return;}
  if(act==='source-focus'){locateNode(id);if(matchMedia('(max-width:800px)').matches)navigate(null);return;}
  if(act==='source-domain'){sourceDomain=id;sourceQuery='';navigate('research');return;}
  if(act==='hdd-open'){startManual();return;}
  if(act==='hdd-from'){startManual([id]);return;}
  if(act==='draft-back'){navigate('lab');return;}
  if(act==='domain-new'){domainIntake=true;panelOverride=null;render();return;}
  if(act==='domain-brief'){
    const d=sourceRegistry.read().domainDefinitions.find(x=>x.id===id);if(!d)return;
    const b=d.brief;
    open('Candidate domain brief',d.name,'<dl class="graph-metrics">'+[
      ['Decision',b.purpose],['In scope',b.inScope],['Out of scope',b.outOfScope],
      ['Region and horizon',b.regionHorizon],['Source policy',b.sourcePolicy],['Candidate publishers',b.publishers.join(', ')||'None specified'],
      ['Research question',b.researchQuestion],['Measurable signal (not a hypothesis result)',b.successSignal],
      ...b.assumptions.map((a,i)=>['Unvalidated assumption '+(i+1),a.statement+' Disconfirm if: '+a.disconfirm]),
    ].map(([k,v])=>'<dt>'+html(k)+'</dt><dd>'+html(v)+'</dd>').join('')+'</dl>'+button('source-domain','Browse linked sources',d.name));return;
  }
  if(act==='domain-back'){domainIntake=false;render();return;}
  if(act==='draft-export'){const d=hddDrafts.all().find(x=>x.id===id);if(d)saveFile(d.id+'.json',d);return;}
  if(act==='graph-open')focusGraph('technology:'+id);
  if(act==='space-open'&&i){
    spaceMode='curated';mountSpace('technology:'+id);navigate(null);
  }
  if(act==='graph-node')focusGraph(id,{inspect:true});
  if(act==='graph-home')focusGraph('catalog:atlas',{inspect:true});
  if(act==='graph-back'){
    while(graphTrail.length){
      const previous=graphTrail.pop();
      if(graphModel().nodes.has(previous)){focusGraph(previous,{record:false,inspect:true});break;}
    }
  }
  if(act==='graph-depth'){
    graphDepth=Number(id);render();
    document.querySelector('[data-act="graph-depth"][data-id="'+id+'"]').focus({preventScroll:true});
  }
  if(act==='history')history(i);
  if(act==='evidence')open('Evidence trail',i.title,'<p>'+html(i.summary)+'</p>'+linked(i).map(claimCard).join(''));
  if(act==='run')open('Isolated benchmark','Recorded result',runCard(db.runs.find(r=>r.id===id)));
  if(act==='propose')propose(i);
  if(act==='ask')ask(i);
});
document.addEventListener('keydown',e=>{if(e.target.matches('g.blip, g.graph-node')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
document.addEventListener('change',e=>{
  const id=e.target.id;
  if(id==='disk-domain'||id==='disk-ring'){
    if(id==='disk-domain')diskDomain=e.target.value;else diskRing=e.target.value;
    render();$('#'+id)?.focus({preventScroll:true});return;
  }
  if(id==='source-domain'){sourceDomain=e.target.value;$('#source-results').innerHTML=sourceGrid(sourceQuery);return;}
  if(id==='graph-jump'){if(e.target.value)focusGraph(e.target.value,{inspect:true});return;}
  if(id==='edition'){
    edition=db.editions.find(x=>x.id===e.target.value);
    if(spaceMode==='curated')mountSpace();
  }else if(id==='domain')domain=e.target.value;else return;
  render();$('#'+id)?.focus({preventScroll:true});
});
document.addEventListener('input',e=>{
  if(e.target.id==='source-filter'){
    sourceQuery=e.target.value;$('#source-results').innerHTML=sourceGrid(sourceQuery);return;
  }
  if(e.target.id!=='filter')return;
  const q=e.target.value.toLowerCase().trim();
  $('#claims').innerHTML=db.claims.filter(c=>JSON.stringify(c).toLowerCase().includes(q)).map(claimCard).join('')||'<p class="empty">No matching claims.</p>';
});
document.addEventListener('submit',e=>{
  if(e.target.id==='ask-form'){
    e.preventDefault();answer($('#question').value);
  }else if(e.target.id==='ask-sources'){
    e.preventDefault();
    const hits=sourceMatches($('#question').value,false).slice(0,8);
    $('#answers').innerHTML='<p class="note">No approved evidence yet. '+(hits.length?'Related primary-source candidates:':'No matching source candidates.')+'</p>'+
      hits.map(sourceCard).join('')+button('hdd-open','Draft an HDD hypothesis');
  }
});
$('.skip').addEventListener('click',e=>{e.preventDefault();$('#main').focus();});
window.addEventListener('popstate',()=>{if(db)navigate(readRoute(),{record:false});});
window.addEventListener('hashchange',()=>{if(db&&activePanel!==readRoute())navigate(readRoute(),{record:false});});
matchMedia('(max-width:570px)').addEventListener('change',()=>{if(db&&['radar','graph'].includes(page())&&!panelOverride)render()});
async function init(){
  try{
    db=window.ATLAS_DATA||await fetch('/data.json').then(r=>{if(!r.ok)throw Error('Index unavailable');return r.json()});
    edition=db.editions.at(-1);
    current=visible().find(e=>latest(e).previous_ring)||visible()[0];
    document.body.classList.add('space-mode');
    workspace=window.ATLAS_WORKSPACE.mount($('#main'),{onNavigate:navigate,onClose:()=>navigate(null),onAsk:()=>ask()});
    sourceRegistry=window.ATLAS_INGESTION.createRegistry({
      initial:window.ATLAS_SOURCE_MAP.registry.records,
      domains:window.ATLAS_SOURCE_MAP.baseDomains.map(d=>d.name),
      domainDefinitions:window.ATLAS_SOURCE_MAP.registry.domainDefinitions||[],storage:localStore(),
    });
    window.ATLAS_SOURCE_MAP.setRegistry(sourceRegistry.read());
    hddDrafts=window.ATLAS_HDD_DRAFTS.create(localStore());
    activePanel=readRoute();mountSpace();render();
  }catch(error){console.error(error);$('#main').innerHTML='<p class="loading">The evidence index could not be opened. Rebuild the snapshot and refresh.</p>'}
}
init();
})();
