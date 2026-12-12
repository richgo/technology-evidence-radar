const assert=require('node:assert/strict');
const test=require('node:test');
require('../web/space-data.js');
const db=require('../web/data.json');

test('the synthetic constellation is deterministic and fully connected',()=>{
  const g=ATLAS_SPACE_DATA.demo();
  assert.equal(g.nodes.length,6152);
  assert.equal(g.edges.length,10012);
  assert.equal(g.clusters.length,8);
  assert(g.nodes.every(n=>n.synthetic&&[n.x,n.y,n.z].every(Number.isFinite)));
  assert(g.nodes.every(n=>n.description.startsWith('Synthetic demonstration.')&&!n.url));
  const byId=new Map(g.nodes.map(x=>[x.id,[]]));
  assert.equal(byId.size,g.nodes.length);
  const unique=new Set(), cross=[];
  for(const {source,target,label} of g.edges){
    assert(source!==target&&byId.has(source)&&byId.has(target)&&label);
    const key=JSON.stringify([source,target,label]);assert(!unique.has(key));unique.add(key);
    byId.get(source).push(target);byId.get(target).push(source);
    if(label==='adjacent domain')cross.push(key);
  }
  assert.equal(cross.length,8);
  const queue=['agent-interfaces-t00'], seen=new Set(queue);
  for(let i=0;i<queue.length;i++)for(const x of byId.get(queue[i]))if(!seen.has(x)){seen.add(x);queue.push(x);}
  assert.equal(seen.size,g.nodes.length);
  assert.strictEqual(ATLAS_SPACE_DATA.demo(),g);
});
test('curated mode preserves citations and does not import fixture claims',()=>{
  global.window=global;
  // The browser supplies window for the pre-existing tree projection.
  delete require.cache[require.resolve('../web/graph.js')];
  require('../web/graph.js');
  const latest=ATLAS_SPACE_DATA.curated(db,'2026-12-12');
  const baseline=ATLAS_SPACE_DATA.curated(db,'2026-12-01');
  assert(latest.nodes.some(n=>n.url?.startsWith('https://sqlite.org/queryplanner')));
  assert(latest.nodes.some(n=>n.id==='run:sqlite-plan-reproduction'));
  assert(!baseline.nodes.some(n=>n.type==='run'));
  assert(!latest.nodes.some(n=>n.id==='agent-interfaces-t00'));
  assert(latest.nodes.filter(n=>n.type==='decision').every(n=>n.synthetic));
  const ids=new Set(latest.nodes.map(n=>n.id));
  assert(latest.edges.every(e=>ids.has(e.source)&&ids.has(e.target)));
});
