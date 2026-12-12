const assert=require('node:assert/strict');
const test=require('node:test');
global.window=global;
require('../web/source-candidates.js');
require('../web/source-map.js');

test('real source graph only contains candidate artifacts and explicit groups',()=>{
  const {records,domains,graph}=ATLAS_SOURCE_MAP;
  assert.equal(domains.length,6);
  assert(records.length>=75,'Starter map contains verified primary research across all six domains');
  assert.equal(new Set(records.map(x=>x.url)).size,records.length);
  const {nodes,clusters,edges}=graph();
  const byId=new Map(nodes.map(n=>[n.id,n]));
  assert.equal(byId.size,nodes.length);
  assert.equal(clusters.length,6);
  assert.equal(nodes.filter(n=>n.type==='source').length,records.length);
  assert(nodes.every(n=>n.status==='pending'&&!n.synthetic));
  assert(nodes.some(n=>n.label.includes('AP2')||n.label.toLowerCase().includes('agent payments protocol')));
  assert(nodes.every(n=>[n.x,n.y,n.z].every(Number.isFinite)));
  assert(edges.every(e=>byId.has(e.source)&&byId.has(e.target)));
  for(const r of records){
    const n=byId.get(r.id);
    assert(n.url.startsWith('https://')&&r.status==='pending');
    assert.equal(edges.filter(e=>byId.get(e.source).type==='domain'&&e.target===r.id).length,r.domains.length);
  }
});
