const assert=require('node:assert/strict');
const {test}=require('node:test');
require('../web/domain-curation.js');require('../web/ingestion.js');require('../web/radar-projection.js');
const name='Wallet payment authorisation';
const source={id:'source:9a486486bc5fa100',title:'Payment Request API',url:'https://www.w3.org/TR/payment-request/',publisher:'World Wide Web Consortium',kind:'Standard',description:'A web standard covering payment requests and browser-side payment interactions.',domains:['AI payments'],status:'pending'};
const brief={name,purpose:'Decide whether to pilot wallet payment requests.',inScope:'Browser wallet payment method authorisation',outOfScope:'Exclude custody and cross border settlement',
 regionHorizon:'United Kingdom during the next year',sourcePolicy:'Include official protocol specs and exclude sales material.',
 publishers:[source.publisher],assumptions:[{statement:'The wallet fixture represents our target browsers.',disconfirm:'The target browsers cannot run an included fixture.'}],
 researchQuestion:'Does the request reduce incorrect payment selection?',successSignal:'At least 10 percent fewer incorrect selections.',
 bulkSources:'https://www.w3.org/TR/payment-request/\nhttps://www.w3.org/TR/payment-method-id/'};
function storage(){const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};}
test('guided domain commit ingests once, deduplicates, links and persists real source metadata',async()=>{
 const store=storage(),options={initial:[source],domains:['AI payments'],storage:store,identify:()=> 'source:decaf123456789ab'};
 const r=ATLAS_INGESTION.createRegistry(options);
 const proposals=ATLAS_DOMAIN_CURATOR.suggestions(brief,r.read().records);
 assert.equal(proposals[0].url,source.url);
 assert.equal(r.read().revision,0);
 const result=await r.curateDomain(brief);
 assert.equal(result.revision,1);assert.equal(result.linkedCount,2);assert.equal(result.runs.length,1);
 assert.equal(result.runs[0].operation,'curate-domain');
 assert(result.records[0].domains.includes(name));
 assert.equal(result.records[1].kind,'Unclassified');
 assert.equal(result.records[1].status,'pending');
 assert(!('bulkSources' in result.domainDefinitions[0].brief));
 assert.equal(ATLAS_INGESTION.createRegistry(options).read().domainDefinitions[0].name,name);
 assert.equal(r.manifest({status:'pending'}).domainDefinitions[0].brief.assumptions[0].status,'unvalidated');
 await assert.rejects(r.curateDomain(brief),/already exists/);
});
test('invalid URL or failed domain ingestion does not create a domain',async()=>{
 const r=ATLAS_INGESTION.createRegistry({initial:[source],domains:['AI payments'],identify:()=> 'source:decaf123456789ab',
   provider:{id:'fail',async review(){throw new Error('try again');}}});
 await assert.rejects(r.curateDomain({...brief,bulkSources:'http://localhost/internal'}),/HTTPS/);
 assert.equal(r.read().domainDefinitions.length,0);assert.equal(r.read().revision,0);
 await assert.rejects(r.curateDomain(brief),/try again/);
 assert.equal(r.read().domainDefinitions.length,0);assert.equal(r.read().records.length,1);
});
test('secondary domain can show the same source on the unassessed radar band',()=>{
 const d=[{id:'primary'},{id:'secondary'}],n={id:'source:1',type:'source',status:'pending',cluster:'primary',clusters:['primary','secondary']};
 assert.equal(ATLAS_RADAR.layout([n],d,{domain:'secondary'}).positions[0].stage,'Not assessed');
});
test('server catalog adapter is consent gated and filters origins and publisher shortlist',async()=>{
 const {createDomainCatalogProvider}=await import('../adapters/domain-catalog.mjs');
 const searchPrimary=async()=>[source,{...source,url:'https://unapproved.example/source'},{...source,publisher:'Other'}];
 assert.throws(()=>createDomainCatalogProvider({searchPrimary,allowedOrigins:['https://www.w3.org']}),/authorise/);
 const p=createDomainCatalogProvider({searchPrimary,allowedOrigins:['https://www.w3.org'],allowDiscovery:true});
 const result=await p.curate({brief,records:[],mode:'candidate-curation'});
 assert.equal(result.candidates.length,1);assert.equal(result.mode,'catalog');
});
