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
const modal = $('#modal');
let db, current, edition, domain='', view='radar';
const routes=['space','radar','graph','research','lab','process'];
const page=()=>routes.includes(location.hash.slice(1))?location.hash.slice(1):'space';
let spaceMode='synthetic',spaceSelection=null,unmountSpace=null;
function mountSpace(){
  const mount=$('#space-mount');
  const dataset=spaceMode==='curated'?window.ATLAS_SPACE_DATA.curated(db,edition.as_of):window.ATLAS_SPACE_DATA.demo();
  if(!window.ATLAS_SPACE){
    mount.innerHTML='<p class="loading">The 3D assets did not load. Extract the whole ZIP before opening this HTML file.</p>';
    return;
  }
  const cleanup=window.ATLAS_SPACE.mount(mount,dataset,{
    mode:spaceMode,selectedId:spaceSelection,
    onModeChange(mode){
      if(mode===spaceMode||!['synthetic','curated'].includes(mode))return;
      spaceMode=mode;spaceSelection=null;render();
    }
  });
  unmountSpace=typeof cleanup==='function'?cleanup:null;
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
function render(){
  if(unmountSpace){unmountSpace();unmountSpace=null;}
  const screen=page();
  document.body.classList.toggle('space-mode',screen==='space');
  document.querySelectorAll('nav a').forEach(a=>{if(a.hash==='#'+screen)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  document.title=({space:'3D Knowledge Graph',radar:'Technology radar',graph:'Evidence graph',research:'Evidence library',lab:'Experiments',process:'How it works'})[screen]+' · Evidence Atlas';
  $('#main').innerHTML=screen==='space'?'<div id="space-mount"></div>':screen==='graph'?graphPage():screen==='research'?research():screen==='lab'?lab():screen==='process'?processView():radarPage();
  if(screen==='space')mountSpace();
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
  return '<article class="panel card"><span class="micro">'+html(c.status)+'</span><h3>'+html(c.title)+'</h3><p>'+html(c.statement)+'</p><p><strong>Scope:</strong> '+html(c.scope)+'</p>'+(c.excerpt?'<blockquote>'+html(c.excerpt)+'</blockquote>':'')+'<small>'+html(c.locator)+'</small><div class="actions">'+external(c.source_url,c.source_title)+'</div>'+(c.tags||[]).map(t=>'<span class="badge">'+html(t)+'</span> ').join('')+'</article>';
}
function research(){
  return heading('Evidence library','Read the precise claim, its boundaries and the source passage.')+'<div class="search"><input id="filter" type="search" aria-label="Filter claims" placeholder="Filter by keyword, source or tag"></div><div class="cards" id="claims">'+db.claims.map(claimCard).join('')+'</div>';
}
function runCard(r){
  return '<article class="panel card"><span class="badge">'+html(r.status)+'</span><h3>'+html(r.title)+'</h3><p>'+html(r.summary)+'</p><dl>'+Object.entries(r.metrics).map(([k,v])=>'<dt>'+html(k)+'</dt><dd>'+html(typeof v==='object'?JSON.stringify(v):v)+'</dd>').join('')+'</dl><small>'+html(r.recorded_on||'')+(r.independent_replication===false?' · Not an independent replication':'')+'</small></article>';
}
function hypothesisCard(h){
  return '<article class="panel card"><span class="badge">Hypothesis · untested</span><h3>'+html(h.title)+'</h3><p><strong>Gap:</strong> '+html(h.gap)+'</p><p><strong>Test:</strong> '+html(h.plan)+'</p><small>Measures: '+html(h.metrics.join(' · '))+'</small></article>';
}
function lab(){
  return heading('Experiments','Inspect the recorded run or review a proposed test. No production execution.')+'<div class="heading"><h2>Recorded results</h2></div><div class="cards">'+db.runs.map(runCard).join('')+'</div><div class="heading"><h2>Open hypotheses</h2></div><div class="cards">'+db.hypotheses.map(hypothesisCard).join('')+'</div>';
}
function processView(){
  const steps=[['Select sources','Approve institutions and feeds, not individual documents. Treat text and links as evidence, never executable instructions.'],['Check claims','A citation anchor check tests the recorded excerpt, not the full meaning or truth of the claim. Review the scope and original source.'],['Curate the vocabulary','Agents can suggest tags. A curator owns the accepted list. Escalate conflicting claims and test requests through a pull request.'],['Expose the gap','Unsupported conclusions stay hypotheses. Define the comparison, metrics and rejection criteria before testing.'],['Run in isolation','Only run approved tests on isolated fixtures. Publish method, outcome and limits, including failed and inconclusive runs.'],['Review the decision','Propose ring changes via a new branch and pull request. The radar records the rationale, reviewer, date and reason to revisit.']];
  return heading('How it works','From a public source to a reviewable technology decision.')+'<div class="cards">'+steps.map(([k,v],i)=>'<article class="panel card"><div class="micro">0'+(i+1)+'</div><h3>'+k+'</h3><p>'+v+'</p></article>').join('')+'</div><div class="heading"><h2>Reading the rings</h2></div><div class="panel card">'+['Recommended for this use case, not a blanket approval.','Ready for a limited, measured trial.','Investigate the evidence gap before a trial.','Not recommended for this use case. Revisit if conditions change.'].map((v,i)=>'<p>'+pill(rings[i])+' '+v+'</p>').join('')+'</div><div class="heading"><h2>Source registry</h2></div><div class="cards">'+(db.sourcePolicy?.approved_feeds||[]).map(f=>'<article class="panel card"><h3>'+html(f.publisher)+'</h3><p>'+html(f.origin)+'</p><small>'+html(f.path_prefixes.join(' · '))+'</small></article>').join('')+'</div><p class="with-space">'+external(db.repositoryUrl,'Review the repository')+'</p>';
}
function open(tag,title,content){
  $('#dialog-tag').textContent=tag;
  $('#dialog-content').innerHTML='<h2 id="modal-title">'+html(title)+'</h2>'+content;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
function history(i){
  open('Radar history',i.title,timeline(i).map(d=>'<article class="panel card"><div class="pills">'+(d.previous_ring?pill(d.previous_ring)+icon('right'):'')+pill(d.ring)+'</div><small>'+date(d.date)+' · '+html(d.owner)+(d.simulation?' · Simulation':'')+'</small><p>'+html(d.reason)+'</p><p><strong>Revisit:</strong> '+html(d.revisit)+'</p><div class="actions">'+(detailRun(d)?button('run','Inspect benchmark',d.run,'action'):'')+(d.pr?external(d.pr,'Pull request'):'')+'</div></article>').join(''));
}
function ask(i){
  open('Curated index · keyword matching','Ask the atlas','<p class="subtle">Search the current evidence and test proposals. This demo does not call a language model.</p><form id="ask-form" class="search"><input required id="question" aria-label="Research question" placeholder="What can a covering index prove?" value="'+html(i?.title||'')+'"><button class="primary">Find evidence</button></form><div id="answers" aria-live="polite"></div>');
  $('#question').focus();
  $('#ask-form').onsubmit=e=>{e.preventDefault();answer($('#question').value)};
  if(i)answer(i.title);
}
function answer(q){
  const ignore=new Set('can will what which does make work have should would that this with from about could need there their those these when where then into improve using use more less'.split(' '));
  const words=[...new Set(q.toLowerCase().match(/[a-z0-9]+/g)||[])].filter(t=>t.length>2&&!ignore.has(t));
  const score=s=>words.reduce((n,w)=>n+Number(s.toLowerCase().includes(w)),0);
  const hit=db.entries.map(i=>({i,n:score([i.id,i.title,i.domain,i.summary,...linked(i).flatMap(c=>[c.title,c.statement,...(c.tags||[])])].join(' '))})).sort((a,b)=>b.n-a.n)[0];
  const subject=hit?.n?hit.i:null;
  const plans=db.hypotheses.filter(h=>h.entry===subject?.id);
  $('#answers').innerHTML=(subject?'<h3>Related evidence · '+html(subject.title)+'</h3><p class="subtle">A matching passage does not establish the entire premise of your question.</p>'+linked(subject).map(claimCard).join(''):'<p class="note">Insufficient evidence in this index. No matching claim was found.</p>')+
  (plans.length?plans.map(hypothesisCard).join(''):'<div class="panel card"><span class="badge">Hypothesis needed</span><p>'+html(q)+'</p><p>Define a measurable outcome against a baseline, set a rejection threshold, then compare both approaches on the same isolated fixture. Record failure cases and uncertainty.</p></div>');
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
const graphKinds = {
  catalog:['Atlas','#125951'], domain:['Domain','#425f62'],
  technology:['Technology','#125951'], claim:['Claim','#244a9f'],
  source:['Source','#755525'], tag:['Topic tag','#476863'],
  hypothesis:['Hypothesis','#763d88'], decision:['Decision','#234e79'],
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
  if(page()!=='graph'){location.hash='graph';return;}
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
  if(act==='graph-open')focusGraph('technology:'+id);
  if(act==='space-open'&&i){
    spaceMode='curated';spaceSelection='technology:'+id;
    location.hash='space';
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
  if(e.target.id==='graph-jump'){if(e.target.value)focusGraph(e.target.value,{inspect:true});return;}
  if(e.target.id==='edition')edition=db.editions.find(x=>x.id===e.target.value);
  else if(e.target.id==='domain')domain=e.target.value;else return;
  render();$('#'+e.target.id)?.focus({preventScroll:true});
});
document.addEventListener('input',e=>{
  if(e.target.id!=='filter')return;
  const q=e.target.value.toLowerCase().trim();
  $('#claims').innerHTML=db.claims.filter(c=>JSON.stringify(c).toLowerCase().includes(q)).map(claimCard).join('')||'<p class="empty">No matching claims.</p>';
});
$('#ask').onclick=()=>ask();
$('#close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
$('.skip').addEventListener('click',e=>{e.preventDefault();$('#main').focus();});
window.addEventListener('hashchange',()=>{if(db){render();window.scrollTo(0,0)}});
matchMedia('(max-width:570px)').addEventListener('change',()=>{if(db&&['radar','graph'].includes(page()))render()});
async function init(){
  try{
    db=window.ATLAS_DATA||await fetch('/data.json').then(r=>{if(!r.ok)throw Error('Index unavailable');return r.json()});
    edition=db.editions.at(-1);
    current=visible().find(e=>latest(e).previous_ring)||visible()[0];
    render();$('#ask').disabled=false;
  }catch(error){console.error(error);$('#main').innerHTML='<p class="loading">The evidence index could not be opened. Rebuild the snapshot and refresh.</p>'}
}
init();
})();
