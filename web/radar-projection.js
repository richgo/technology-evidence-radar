'use strict';
(() => {
  const rings=[
    {id:'Adopt',end:.20,color:'#7cf5c9'},
    {id:'Trial',end:.40,color:'#69baff'},
    {id:'Assess',end:.59,color:'#ffd98a'},
    {id:'Discount',end:.76,color:'#ec9eaf'},
    {id:'Not assessed',end:1,color:'#9aacc7'},
  ];
  const TAU=2*Math.PI;
  function layout(nodes,clusters,{domain='',ring='',placements={}}={}){
    const sectors=clusters.filter(c=>nodes.some(n=>n.cluster===c.id||n.clusters?.includes(c.id)));
    const map=new Map(sectors.map((c,i)=>[c.id,{...c,i,angle:-Math.PI/2+i*TAU/sectors.length}]));
    const bins=new Map(),positions=[];
    for(const n of nodes){
      const cluster=domain&&n.clusters?.includes(domain)?domain:n.cluster;
      if(!map.has(cluster)||domain&&cluster!==domain)continue;
      // Pending sources always sit outside all assessed rings, even if bad input
      // incorrectly proposes a recommendation for their identifier.
      const stage=n.type==='technology'&&n.status!=='pending'&&rings.slice(0,4).some(r=>r.id===placements[n.id])
        ?placements[n.id]:'Not assessed';
      if(ring&&stage!==ring)continue;
      const k=cluster+'|'+stage;
      if(!bins.has(k))bins.set(k,{stage,sector:map.get(cluster),items:[]});
      bins.get(k).items.push(n);
    }
    for(const {stage,sector,items} of bins.values()){
      items.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
      const index=rings.findIndex(r=>r.id===stage), low=index?rings[index-1].end:0;
      const high=rings[index].end, span=(TAU/sectors.length)*.71;
      const cols=Math.min(items.length,Math.max(2,Math.ceil(Math.sqrt(items.length)*1.8)));
      const rows=Math.ceil(items.length/cols);
      items.forEach((n,i)=>{
        const row=Math.floor(i/cols), j=i%cols, colsHere=Math.min(cols,items.length-row*cols);
        const a=sector.angle+(colsHere>1?((j+.5)/colsHere-.5)*span:0);
        const f=rows===1?.52:.23+(row/(rows-1))*.54;
        const r=low+(high-low)*f;
        positions.push({id:n.id,stage,x:r*Math.cos(a),y:r*Math.sin(a)});
      });
    }
    return {positions,sectors:[...map.values()],rings};
  }
  globalThis.ATLAS_RADAR={layout,rings};
})();
