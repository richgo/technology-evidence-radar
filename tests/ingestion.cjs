const assert=require('node:assert/strict');
const {test}=require('node:test');
require('../web/ingestion.js');
require('../web/draft-store.js');
const domains=['AI payments','AI SDLC'];
const initial=[{id:'source:7c780682e58d005a',title:'First primary specification',url:'https://www.w3.org/TR/payment-request/',publisher:'W3C',description:'Original working group specification for payment interfaces.',domains:['AI payments'],status:'pending',kind:'Standard'}];
const patch={title:'Second primary specification',url:'https://www.w3.org/TR/secure-payment-confirmation/',publisher:'W3C',description:'Primary specification for Secure Payment Confirmation.',domains:['AI payments'],kind:'Standard'};
function store(){const map=new Map();return {getItem:key=>map.get(key),setItem:(key,value)=>map.set(key,value)};}

test('adding, amending and removing each executes ingestion and persists canonical state',async()=>{
  const storage=store(),calls=[];
  const provider={id:'test-provider',async review({operation,records,revision}){calls.push([operation,records.length,revision]);return {annotations:[]};}};
  const options={initial,domains,storage,provider,identify:()=> 'source:abcde12345abcde1'};
  const r=ATLAS_INGESTION.createRegistry(options);
  const added=await r.save(patch);
  assert.equal(added.records.length,2);
  assert.equal(added.records[1].status,'pending');
  const addedId=added.records[1].id;
  const amended=await r.save({...patch,id:addedId,title:'Amended specification'});
  assert.equal(amended.records[1].id,addedId);
  const removed=await r.remove(addedId);
  assert.deepEqual(calls,[['add',2,1],['amend',2,2],['remove',1,3]]);
  assert.equal(removed.runs[0].status,'succeeded');
  assert.equal(ATLAS_INGESTION.createRegistry(options).read().revision,3);
  assert.deepEqual(r.manifest({status:'pending'}).records,removed.records);
});

test('validation and adapter failure leave the prior graph untouched',async()=>{
  let faulty=true;const provider={id:'test',async review(){if(faulty)throw new Error('Review unavailable');return {annotations:[]};}};
  const r=ATLAS_INGESTION.createRegistry({initial,domains,provider,identify:()=> 'source:abcde12345abcde1'});
  await assert.rejects(r.save({...patch,url:'https://www.w3.org/TR/payment-request#test'}),/already in/);
  await assert.rejects(r.save(patch),/Review unavailable/);
  assert.deepEqual(r.read().records.map(x=>x.id),[initial[0].id]);
  assert.equal(r.read().revision,0);
  assert.equal(r.read().runs[0].status,'failed');
  faulty=false;
  assert.equal((await r.retry()).records.length,2);
  await assert.rejects(r.save({...patch,id:initial[0].id,url:'http://localhost/wrong'}),/HTTPS/);
  assert.equal(r.read().revision,1);
});

test('optional Copilot SDK provider is explicit and denies tool execution',async()=>{
  const {createCopilotSdkProvider}=await import('../adapters/copilot-sdk.mjs');
  const calls=[];
  const client={createSession:async config=>{
    assert.deepEqual(config.tools.availableTools,[]);
    assert.deepEqual(await config.permissions.onRequest(),{kind:'denied-by-rules'});
    calls.push(config.model);
    return {sendAndWait:async({prompt})=>{
      const [doc]=JSON.parse(prompt);
      assert.equal(doc.title,initial[0].title);assert(!doc.url);
      return {data:{content:'{"annotations":[]}'}};
    },destroy:()=>calls.push('closed')};
  }};
  assert.throws(()=>createCopilotSdkProvider({client,model:'chosen'}),/authorised/);
  const p=createCopilotSdkProvider({client,model:'chosen',allowMetadataTransfer:true});
  assert.deepEqual(await p.review({records:initial,mode:'metadata-only',operation:'remove'}),{annotations:[]});
  assert.deepEqual(calls,[]);
  await p.review({records:initial,mode:'metadata-only',operation:'add'});
  assert.deepEqual(calls,['chosen','closed']);
});

test('HDD draft store requires current evidence and assumptions; preserves historical source snapshot',()=>{
 const id=initial[0].id;
 const options={type:'hypothesis-draft',status:'untested',title:'Evaluate payment request interaction',
   evidence_refs:[id],assumptions:[{id:'a1',status:'unvalidated',statement:'The fixture includes our intended browser interactions.',
     disconfirm:'The recorded replay omits expected browser prompt states.'}],
   gap:'No measured comparison covers the intended flow.',plan:'Replay both interfaces with the same public benchmark fixture.',
   hdd:{version:'hdd/v1',capability:'Use the same explicit payment request interaction.',outcome:'Reduce time to finish the intended flow.',
    baseline:'Use the pinned interface without the proposed interaction.',guardrail:'No reduction in intent confirmation correctness.',
    disconfirm:'Reject if the latency or correctness condition fails.',
    signal:{metric:'Reduction in completion time',unit:'percent',operator:'>=',threshold:10,sample:'Thirty paired runs',window:'One isolated benchmark'}}};
 const storage=store();const s=ATLAS_HDD_DRAFTS.create(storage);
 assert.throws(()=>s.save({...options,evidence_refs:[]},initial,0),/at least one/);
 assert.throws(()=>s.save(options,[],1),/removed/);
 assert.throws(()=>s.save({...options,assumptions:[]},initial,0),/assumption/);
 assert.equal(s.save(options,initial,3).draft.evidence_snapshot[0].url,initial[0].url);
 const restored=ATLAS_HDD_DRAFTS.create(storage).all()[0];
 assert.equal(restored.sourceRevision,3);assert.equal(restored.status,'untested');
});
