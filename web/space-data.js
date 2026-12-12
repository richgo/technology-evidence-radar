'use strict';
(() => {
  // Fictional, deterministic graph stress fixture; none of these records are evidence.
  const DOMAINS = [
    ['agent-interfaces','Agent interfaces','#7aeaf2',[
      'Streaming agent interfaces','Tool-call previews','Human handoff','Undoable actions','Structured interaction cards','Conversation state',
      'Agent action receipts','Progress indicators','Interruptible workflows','Multimodal controls','User intent confirmation','Session recovery',
      'Parallel output panes','Assistive navigation','Desktop agents','Agent protocol adapters']],
    ['model-serving','Model serving','#ad9aff',[
      'Prefix caching','Speculative decoding','KV cache paging','Prompt batching','Token stream multiplexing','Prefill scheduling',
      'Quantised inference','Inference routing','Admission control','Model warm pools','CPU inference','GPU inference',
      'Prompt templates','Response streaming','Adaptive context windows','Multi-model gateways']],
    ['engineering-systems','Engineering systems','#69dfad',[
      'Repository maps','Spec-first change plans','Build provenance','Test selection','Patch review','Reproducible builds',
      'Local coding agents','Documentation synthesis','Build caching','Branch previews','Typed workflow contracts','Architecture inventories',
      'Monorepo task graphs','Change impact analysis','Quality gates','Release notes']],
    ['evaluation','Evaluation','#f6a77f',[
      'Time-to-first-token measurement','Paired workload replay','Annotation disagreement','Calibration curves','Judge reliability','Golden fixtures',
      'Counterexample mining','Latency percentiles','Evidence extraction checks','Ablation studies','Adjudication queues','Snapshot comparisons',
      'Stratified sampling','Replay portability','Negative outcomes','Benchmark manifests']],
    ['data-systems','Data systems','#61b0ff',[
      'Embedding indexes','SQLite covering indexes','Graph snapshots','Hybrid retrieval','Structured metadata','Content-addressed stores',
      'Immutable evidence','Transactional ingestion','Graph traversals','Chunking strategies','Faceted indexing','Dataset versions',
      'Data lineage','Snapshot diffing','Incremental indexes','Portable knowledge bundles']],
    ['observability','Observability','#f0c56e',[
      'Trace-linked receipts','Structured traces','Sampling budgets','Clock synchronisation','Metrics cardinality','Span correlation',
      'Event logs','Stream performance dashboards','Trace aggregation','Client instrumentation','Telemetry replay','Service boundaries',
      'Dependency fingerprints','Error classification','Volume forecasts','Incident timelines']],
    ['privacy-engineering','Privacy engineering','#f29fd7',[
      'Minimal retention','Synthetic input generation','Purpose-limited logging','Scoped release views','Test dataset redaction','Policy provenance',
      'Tenant scoping','Ephemeral staging','Record expiry','Retention audits','Anonymised aggregates','Access reporting',
      'Data classification','Separated publishing','Consent receipts','Local-only queries']],
    ['runtime','Distributed runtime','#96dbea',[
      'Flow control','Queue admission','Backpressure','Circuit breakers','Request coalescing','Idempotent retries',
      'Connection pooling','Work stealing','Fault isolation','Deadline propagation','Scheduling priorities','Progressive rollout',
      'Resource quotas','Bounded buffers','Graceful degradation','Replayable commands']],
  ];
  const CENTRES=[
    [-480,-200,180],[-165,-310,-390],[455,-235,-190],[500,110,380],
    [145,290,-340],[-390,215,-280],[10,95,465],[-5,-35,-50],
  ];
  const OPERATING=['loaded parallel streams','warm starts','cold starts','mixed workloads','slow consumers','replay from a fixed seed','high-latency transport','constrained compute'];
  const MEASURES=['p95 latency','event completeness','memory peak','recovery time','reproducibility','operating cost','accessibility','capacity under load'];
  const RUNS=['Paired replay','Cold-start run','Warm-start run','Constrained-device run','Noisy-workload run','Reference comparison','Sensitivity run','Multi-client run','Regression run'];
  const ARTIFACTS=['Method note','Reference series','Measurement report','Dataset description','Instrumented trace','Design appendix','Earlier result','Conformance record'];
  const STAGES=['Assess','Trial','Assess','Discount','Trial','Adopt','Revisit'];
  const TWO_PI=2*Math.PI;
  function rand(seed){
    return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  }
  function layoutPocket(i,count,c){
    const y=(i+.5)/count*2-1, a=i*2.399963, r=Math.sqrt(1-y*y);
    return [c[0]+Math.cos(a)*138*r,c[1]+y*109,c[2]+Math.sin(a)*138*r];
  }
  let cachedDemo;
  function demo(){
    if(cachedDemo)return cachedDemo;
    const random=rand(164627),nodes=[],edges=[],clusters=[];
    const put=(id,label,type,cluster,p,description)=>{
      nodes.push({id,label,type,cluster,x:p[0],y:p[1],z:p[2],
        description:'Synthetic demonstration. '+description+' This record is not a research finding.',synthetic:true});
      return id;
    };
    const add=(source,target,label)=>edges.push({source,target,label});
    DOMAINS.forEach(([id,name,color,techs],i)=>{
      const centre=CENTRES[i];
      clusters.push({id,name,color});
      const hub=put(id+'-hub',name,'domain',id,centre,'Fictional navigation hub for this topic.');
      for(let j=0;j<techs.length;j++){
        const stem=id+'-t'+String(j).padStart(2,'0'), label=techs[j];
        const base=layoutPocket(j,techs.length,centre);
        const t=put(stem,label,'technology',id,base,
          'A fictional portfolio entry for '+label.toLowerCase()+'. Follow a claim to its sources or a decision to the run it cites.');
        add(hub,t,'includes technology');
        const local=(a,spread)=>{
          const z=random()*2-1, heading=random()*TWO_PI, s=Math.sqrt(1-z*z);
          const r=36+spread*Math.pow(random(),1/3);
          return [base[0]+a[0]+r*Math.cos(heading)*s,base[1]+a[1]+r*z,base[2]+a[2]+r*Math.sin(heading)*s];
        };
        const index=(j,k)=>((j+k)%8);
        const c=[],src=[],h=[],b=[],d=[];
        for(let k=0;k<8;k++)c.push(put(stem+'-c'+k,MEASURES[k]+' under '+OPERATING[index(j,k)],'claim',id,
          local([25,-20,14],42),'Illustrates a claim about '+label.toLowerCase()+' on '+OPERATING[index(j,k)]+'. Its scope does not extend beyond that setup.'));
        for(let k=0;k<16;k++)src.push(put(stem+'-s'+k,ARTIFACTS[k%8]+' · '+label+(k>=8?' (comparison)':''),'source',id,
          local([36,-38,6],57),'Fictional '+ARTIFACTS[k%8].toLowerCase()+' for '+label.toLowerCase()+'. No source URL or publication is implied.'));
        for(let k=0;k<7;k++)h.push(put(stem+'-h'+k,label+': '+MEASURES[index(j,k)]+' question','question',id,
          local([-26,24,9],52),'Compare a pinned baseline with the proposed change on '+OPERATING[index(j,k)]+'. Agree an acceptable change in '+MEASURES[index(j,k)]+' before running.'));
        for(let k=0;k<9;k++)b.push(put(stem+'-b'+k,RUNS[k]+' · '+label,'benchmark',id,
          local([-42,44,-27],60),'Fictional run design with held-out inputs and a pinned baseline. No measured outcome is recorded.'));
        for(let k=0;k<7;k++)d.push(put(stem+'-d'+k,STAGES[k]+' · '+label,'decision',id,
          local([0,-5,-31],49),'Illustrative radar history. This is not an adoption recommendation; inspect the benchmark that would inform the decision.'));
        for(let k=0;k<c.length;k++){ add(t,c[k],'has claim');add(src[k],c[k],'supports');add(src[k+8],c[k],k%3===0?'contradicts':'contextualises'); }
        for(let k=0;k<h.length;k++){add(t,h[k],'has open question');add(h[k],c[k],'motivated by');}
        for(let k=0;k<b.length;k++){add(b[k],h[k%h.length],'illustrates a test for');add(b[k],src[(k+3)%src.length],'uses fixture');}
        for(let k=0;k<d.length;k++){add(t,d[k],'has radar decision');add(d[k],b[k],'cites benchmark');if(k)add(d[k],d[k-1],'supersedes');}
        if(j>0)add(t,id+'-t'+String(j-1).padStart(2,'0'),'related technology');
      }
    });
    for(let i=0;i<DOMAINS.length;i++){
      const a=DOMAINS[i][0], b=DOMAINS[(i+1)%DOMAINS.length][0];
      add(a+'-hub',b+'-hub','adjacent domain');
      for(let j=4;j<16;j+=4){
        const index=String(j).padStart(2,'0');
        add(a+'-t'+index+'-h0',b+'-t'+index+'-b0','shares benchmark method');
      }
    }
    // A purposeful cross-domain route a reader can follow from the starting node.
    add('agent-interfaces-t00','model-serving-t13','depends on');
    add('agent-interfaces-t00-h0','evaluation-t00-b0','evaluated with');
    add('agent-interfaces-t00','observability-t00','is instrumented by');
    add('observability-t00','privacy-engineering-t00','constrains telemetry under');
    cachedDemo={nodes,edges,clusters};return cachedDemo;
  }

  function curated(db,asOf){
    const g=globalThis.atlasGraphModel(db,asOf);
    const nodes=[],clusters=[], clusterById=new Map(), counters=new Map();
    const domains=[...g.nodes.values()].filter(x=>x.kind==='domain');
    domains.forEach((x,i)=>{
      const ang=i*TWO_PI/Math.max(domains.length,1),id=x.title;
      const color=DOMAINS[i%DOMAINS.length][2];
      clusterById.set(id,[310*Math.cos(ang),225*Math.sin(ang),140*Math.sin(ang*2+.5)]);
      clusters.push({id,name:id,color});
    });
    clusters.push({id:'Overview',name:'Atlas',color:'#b7d7ec'});
    const random=rand(125237);
    const entryById=new Map(db.entries.map(e=>[e.id,e]));
    function clusterOf(n){
      if(n.kind==='domain')return n.title;
      if(n.kind==='technology')return n.data.domain;
      let t=entryById.get(n.data.entry);
      if(t)return t.domain;
      if(n.kind==='source')t=entryById.get(n.data.passages[0]?.entry);
      if(n.kind==='tag'){const near=g.adjacent(n.key)[0];t=entryById.get(g.nodes.get(near?.key)?.data?.entry);}
      if(n.kind==='run'){const near=g.adjacent(n.key)[0];t=entryById.get(g.nodes.get(near?.key)?.data?.entry);}
      return t?.domain||'Overview';
    }
    for(const n of g.nodes.values()){
      const cluster=clusterOf(n), centre=clusterById.get(cluster)||[0,0,0];
      const slot=counters.get(cluster)||0; counters.set(cluster,slot+1);
      const ang=slot*2.399963, r=slot?64+Math.sqrt(slot)*21:0;
      const summary=n.data.statement||n.data.summary||n.data.gap||n.data.reason||
        (n.data.passages?n.data.passages.map(p=>p.locator+' — '+p.excerpt).join(' • '):'');
      nodes.push({id:n.key,label:n.title,type:n.kind,cluster,x:centre[0]+Math.cos(ang)*r,
        y:centre[1]+Math.sin(ang)*r,z:centre[2]+(random()-.5)*r,
        description:summary||'Browse connected records in the curated Atlas.',url:n.data.url||null,
        // The existing curated radar includes clearly labelled *illustrative* decisions.
        synthetic:n.data.simulation===true});
    }
    return {nodes,clusters,edges:g.neighborhood(g.atlas,Math.max(g.nodes.size,1)).links
      .map(e=>({source:e.from,target:e.to,label:e.verb}))};
  }
  globalThis.ATLAS_SPACE_DATA={demo,curated};
})();
