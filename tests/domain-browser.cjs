const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(resolve(__dirname,'../web/index.html')).href;
async function run(){
 const browser=await chromium.launch(process.env.ATLAS_CHROMIUM
  ?{executablePath:process.env.ATLAS_CHROMIUM}:process.platform==='win32'?{channel:'msedge'}:{});
 try{
   for(const width of [1440,390]){
     const page=await browser.newPage({viewport:{width,height:930},offline:true,reducedMotion:'reduce'});
     page.setDefaultTimeout(6000);const errors=[];
     page.on('pageerror',e=>errors.push(e.message));
     await page.goto(url+'#process');
     await page.getByRole('button',{name:'+ New domain'}).click();
     const fill=async o=>{for(const [name,val] of Object.entries(o))await page.locator('#di-form [name="'+name+'"]').fill(val);};
     const next=()=>page.locator('#di-next').click();
     const title='Wallet authorisation for agent payments';
     await fill({name:title,purpose:'Decide whether to pilot delegated payment authorisation.'});await next();
     await fill({inScope:'Browser agent payment delegation, proof of intent and wallet authorisation',
       outOfScope:'Exclude crypto custody and overseas settlement',regionHorizon:'UK retail payments over the next year'});await next();
     const suggestions=page.locator('#di-suggestions [data-di-suggest]');
     await suggestions.first().waitFor();await suggestions.first().check();
     await fill({sourcePolicy:'Include original protocol specifications; exclude vendor sales material.',
       bulkSources:'https://www.w3.org/TR/payment-method-id/\nPayment capability vocabulary\thttps://www.w3.org/TR/payment-method-basic-card/\tWorld Wide Web Consortium\tStandard\tPublic working-group artifact nominated for review.'});await next();
     await fill({statement:'The standards cover the browser interactions in our pilot.',
       disconfirm:'A required payment authorisation interaction is outside the standards.'});await next();
     await fill({researchQuestion:'Does explicitly delegated approval reduce incorrect payment selection?',
       successSignal:'At least 10 percent fewer incorrect selections in paired trials.'});await next();
     await page.locator('#di-approve').waitFor();
     assert.equal(await page.evaluate(()=>ATLAS_SOURCE_MAP.domains.length),6,'No domain is created before approval');
     assert.equal(await page.evaluate(()=>ATLAS_SOURCE_MAP.records.length),81);
     await page.locator('#di-approve').click();
     await page.locator('#di-result').getByRole('heading',{name:title,exact:true}).waitFor();
     assert.equal(await page.evaluate(()=>ATLAS_SOURCE_MAP.domains.length),7);
     assert.equal(await page.evaluate(()=>ATLAS_SOURCE_MAP.records.length),83);
     const added=await page.evaluate(title=>ATLAS_SOURCE_MAP.records.filter(r=>r.domains.includes(title)).map(r=>[r.kind,r.status]),title);
     assert.equal(added.length,3);
     assert(added.some(r=>r[0]==='Unclassified')&&added.every(r=>r[1]==='pending'));
     await page.getByRole('button',{name:/Source registry/}).click();
     await page.getByRole('button',{name:'View brief',exact:true}).click();
     await page.getByText('Exclude crypto custody and overseas settlement',{exact:true}).waitFor();
     await page.reload();
     await page.getByRole('heading',{name:title,exact:true}).waitFor();
     assert.equal(await page.evaluate(()=>ATLAS_SOURCE_MAP.domains.length),7);
     assert.deepEqual(errors,[]);
     console.log('Domain interview, suggestions, bulk paste, explicit approval and persistence passed at',width,'px');
     await page.close();
   }
 }finally{await browser.close();}
}
run().catch(err=>{console.error(err);process.exitCode=1;});
