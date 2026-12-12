const assert=require('node:assert/strict');
const test=require('node:test');
require('../web/radar-projection.js');
const clusters=[{id:'data',name:'Data systems'},{id:'payments',name:'AI payments'}];
const nodes=[
 {id:'t1',type:'technology',cluster:'data'},
 {id:'t2',type:'technology',cluster:'data'},
 {id:'p1',type:'source',status:'pending',cluster:'payments'},
 {id:'p2',type:'technology',status:'pending',cluster:'payments'},
];
test('a pending document can never be promoted into a recommendation ring',()=>{
 const result=ATLAS_RADAR.layout(nodes,clusters,{placements:{t1:'Trial',t2:'Adopt',p1:'Adopt',p2:'Trial'}});
 const by=Object.fromEntries(result.positions.map(p=>[p.id,p]));
 assert.equal(by.p1.stage,'Not assessed');assert.equal(by.p2.stage,'Not assessed');
 assert(Math.hypot(by.p1.x,by.p1.y)>.76);
 assert(Math.hypot(by.t1.x,by.t1.y)>.20);
 assert(Math.hypot(by.t2.x,by.t2.y)<.20);
});
test('filters do not move the surviving nodes into a different ring or sector',()=>{
 const options={placements:{t1:'Assess',t2:'Adopt'}};
 const a=ATLAS_RADAR.layout(nodes,clusters,options);
 const b=ATLAS_RADAR.layout(nodes,clusters,{...options,domain:'data',ring:'Assess'});
 assert.deepEqual(b.positions,a.positions.filter(p=>p.id==='t1'));
 assert.deepEqual(a.sectors,b.sectors);
});
