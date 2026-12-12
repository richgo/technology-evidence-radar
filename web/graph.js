'use strict';
// This is a projection of typed links in the published snapshot, not similarity.
window.atlasGraphModel = (db, asOf) => {
  const nodes = new Map(); const edges = [];
  const atlas = 'catalog:atlas';
  const add = (kind, id, title, data={}) => {
    const key = kind+':'+id;
    nodes.set(key,{key,kind,title,data});
    return key;
  };
  const link = (from,to,verb,reverse) => edges.push({from,to,verb,reverse});
  add('catalog','atlas','Technology domains');
  const decisions = db.decisions.filter(d=>d.date<=asOf);
  for (const t of db.entries) {
    const published = decisions.filter(d=>d.entry===t.id).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
    if (!published.length) continue;
    const domain = 'domain:'+t.domain;
    if (!nodes.has(domain)) {
      add('domain',t.domain,t.domain);
      link(atlas,domain,'includes domain','belongs to the atlas');
    }
    const technology = add('technology',t.id,t.title,t);
    link(domain,technology,'includes technology','belongs to domain');
    for (const c of db.claims.filter(c=>t.claims.includes(c.id))) {
      const claim = add('claim',c.id,c.title,c);
      link(technology,claim,'has evidence claim','is evidence about');
      const source='source:'+c.source_url;
      if (!nodes.has(source)) add('source',c.source_url,c.source_title,{url:c.source_url,passages:[]});
      const passages=nodes.get(source).data.passages;
      if (!passages.some(p=>p.locator===c.locator&&p.excerpt===c.excerpt)) passages.push(c);
      link(claim,source,'cites source','is cited by');
      for (const tag of c.tags || []) {
        if (!nodes.has('tag:'+tag)) add('tag',tag,tag);
        link(claim,'tag:'+tag,'is tagged','groups claim');
      }
    }
    for (const a of (db.assumptions||[]).filter(a=>a.entry===t.id)) {
      const key=add('assumption',a.id,a.title,a);
      link(technology,key,'has assumption','is an assumption about');
      for(const c of a.basis)link(key,'claim:'+c,'has evidential basis','informs assumption');
    }
    for (const h of db.hypotheses.filter(h=>h.entry===t.id)) {
      const hypothesis = add('hypothesis',h.id,h.title,h);
      link(technology,hypothesis,'has open hypothesis','tests an open question about');
      for(const id of h.assumptions)link('assumption:'+id,hypothesis,'feeds hypothesis','depends on assumption');
    }
    let previous;
    for (const d of published) {
      const decision = add('decision',d.id,
        d.previous_ring?d.previous_ring+' → '+d.ring:d.ring+' · initial placement',d);
      link(technology,decision,'has radar decision','sets a recommendation for');
      if (previous && d.previous_ring) link(decision,previous,'supersedes decision','is superseded by');
      previous = decision;
      const r=db.runs.find(r=>r.id===d.run&&(!r.recorded_on||r.recorded_on<=asOf));
      if (r) {
        const run = 'run:'+r.id;
        if (!nodes.has(run)) add('run',r.id,r.title,r);
        link(decision,run,'cites benchmark','informs decision');
      }
    }
  }
  const adjacent = key => edges.flatMap(e=>e.from===key?[{key:e.to,verb:e.verb}]
    :e.to===key?[{key:e.from,verb:e.reverse}]:[]);
  const neighborhood = (start,depth) => {
    const distance = new Map([[start,0]]);
    let layer=[start];
    for (let d=1;d<=depth;d++) {
      const next=[];
      for(const key of layer) for(const near of adjacent(key)) {
        if(distance.has(near.key))continue;
        distance.set(near.key,d); next.push(near.key);
      }
      layer=next;
    }
    return {distance, links: edges.filter(e=>distance.has(e.from)&&distance.has(e.to))};
  };
  return {atlas,nodes,adjacent,neighborhood};
};
