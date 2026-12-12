'use strict';
(() => {
  const baseDomains=[
    {id:'ai-sdlc',name:'AI SDLC',color:'#70e5f1'},
    {id:'ai-experiences',name:'AI experiences',color:'#ae9bff'},
    {id:'ai-payments',name:'AI payments',color:'#f6ac89'},
    {id:'tokenised-assets',name:'Tokenised assets',color:'#efcb76'},
    {id:'digital-wallets',name:'Digital wallets',color:'#7ce2b0'},
    {id:'quantum-finance',name:'Quantum for financial services',color:'#7fb5ff'},
  ];
  const centers=[[-340,-150,70],[0,-240,-160],[320,-130,105],[330,155,-95],[0,230,145],[-350,140,-95]];
  const metadata=globalThis.ATLAS_SOURCE_CANDIDATES;
  let definitions=metadata?.domainDefinitions||[], domains=[...baseDomains,...definitions];
  let records=metadata?.records||[];
  const centerFor=i=>centers[i]||[530*Math.cos(i*2.399963),390*Math.sin(i*2.399963),130*Math.cos(i*1.61)];
  function pos(center,j,count,r){
    const angle=(j+1)*2.3999632297,y=1-2*(j+.5)/Math.max(1,count),k=Math.sqrt(Math.max(0,1-y*y));
    return {x:center[0]+r*Math.cos(angle)*k,y:center[1]+r*y,z:center[2]+r*Math.sin(angle)*k};
  }
  let cache;
  function graph(){
    if(cache)return cache;
    const nodes=[],edges=[],publisherIndex=new Map();
    const domainByName=new Map(domains.map((d,i)=>[d.name,{...d,i}]));
    const clusters=domains.map(({id,name,color})=>({id,name,color}));
    const countByDomain=new Map(domains.map(d=>[d.name,0]));
    for(const d of domains) nodes.push({
      id:'domain:'+d.id, label:d.name, type:'domain',cluster:d.id,...pos(centerFor(domainByName.get(d.name).i),0,1,0),
      description:'Navigation group for real source candidates in '+d.name+'. It is not an evidence claim or recommendation.', status:'pending',
    });
    const totals=new Map(domains.map(d=>[d.name,records.filter(r=>r.domains[0]===d.name).length]));
    for(const record of records){
      const d=domainByName.get(record.domains[0]),i=countByDomain.get(d.name);
      countByDomain.set(d.name,i+1);
      const id=record.id;
      nodes.push({id,label:record.title,type:'source',cluster:d.id,...pos(centerFor(d.i),i,totals.get(d.name),90+(i%3)*19),
        status:'pending', clusters:record.domains.map(name=>domainByName.get(name).id), description:record.description, url:record.url, publisher:record.publisher, kind:record.kind});
      for(const name of record.domains){
        const group=domainByName.get(name);
        edges.push({source:'domain:'+group.id,target:id,label:'has source candidate'});
      }
      if(!publisherIndex.has(record.publisher))publisherIndex.set(record.publisher,[]);
      publisherIndex.get(record.publisher).push(record);
    }
    let p=0;
    for(const [publisher,entries] of publisherIndex){
      if(entries.length<2)continue; // Keep single-artifact publishers on the source card, not as leaf clutter.
      const d=domainByName.get(entries[0].domains[0]),i=p++;
      const id='publisher:'+i;
      nodes.push({id,label:publisher,type:'publisher',cluster:d.id,
        ...pos(centerFor(d.i),i%11,11,152),status:'pending',
        description:'Publisher named by '+entries.length+' linked primary artifacts. Its candidacy is not an approval.'});
      for(const r of entries)edges.push({source:id,target:r.id,label:'published source'});
    }
    cache={nodes,edges,clusters};return cache;
  }
  globalThis.ATLAS_SOURCE_MAP={baseDomains,get domains(){return domains;},get records(){return records;},graph,
    setRecords(next){records=next;cache=undefined;},
    setRegistry(state){records=state.records;definitions=state.domainDefinitions||[];domains=[...baseDomains,...definitions];cache=undefined;},
    registry:metadata};
})();
