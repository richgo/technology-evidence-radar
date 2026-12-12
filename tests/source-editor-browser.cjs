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
      const context=await browser.newContext({viewport:{width,height:940},offline:true,reducedMotion:'reduce',acceptDownloads:true});
      const p=await context.newPage(),errors=[];
      p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(6000);
      await p.goto(url+'#process');
      await p.locator('#se-add').click();
      const editor=p.locator('#se-form');
      const docs={title:'Payment Method Identifiers',url:'https://www.w3.org/TR/payment-method-id/',
        publisher:'World Wide Web Consortium',description:'Defines strings that identify payment methods for payment request integrations.'};
      for(const [key,value] of Object.entries(docs))await editor.locator('[name='+key+']').fill(value);
      await editor.locator('[name=kind]').selectOption('Standard');
      await editor.locator('[name=domains][value="AI payments"]').check();
      await editor.locator('#se-save').click();
      await p.getByText('Source added to the local index.',{exact:true}).waitFor();
      assert.equal(await p.evaluate(()=>ATLAS_SOURCE_MAP.records.length),82);
      await p.locator('#se-filter').fill(docs.title);
      await p.locator('[data-se-edit]').click();
      await editor.locator('[name=title]').fill('Payment Method Identifiers · amended');
      await editor.locator('#se-save').click();
      await p.getByText('Changes saved to the local index.',{exact:true}).waitFor();

      await p.reload();
      assert.equal(await p.evaluate(()=>ATLAS_SOURCE_MAP.records.length),82);
      await p.locator('[data-aw-nav=research]').click();
      await p.locator('#source-filter').fill('Payment Method Identifiers');
      await p.getByRole('button',{name:'Draft hypothesis',exact:true}).first().click();
      const evidence=p.locator('#manual-hdd-evidence');
      const draft=p.locator('#manual-hdd-plan');
      assert.equal(await evidence.locator('input[type=checkbox]:checked').count(),1);
      const fields={
        title:'Payment method discovery fixture',
        gap:'The existing artifact does not compare discovery behaviours.',
        capability:'Use identifiers from the published payment method specification.',
        outcome:'Increase accurate matching without worsening completion time.',
        baseline:'Use the same public fixtures with the current lookup.',
        metric:'Accurate method matching',unit:'percent',threshold:'95',
        sample:'Thirty paired verification cases',window:'During one isolated replay run',
        guardrail:'Do not regress completion time or rejected case handling.',
        disconfirm:'Accuracy misses the threshold or completion time regresses.',
        plan:'Compare both methods using matched public test fixtures.',
      };
      for(const [k,v] of Object.entries(fields))await draft.locator('[name='+k+']').fill(v);
      await draft.getByRole('button',{name:'Save untested draft'}).click();
      await draft.getByRole('alert').filter({hasText:/active assumption/i}).waitFor();
      await p.getByRole('button',{name:'New assumption',exact:true}).click();
      const a=p.locator('#manual-hdd-add-assumption');
      await a.locator('[name=statement]').fill('The selected source describes the identifier behaviours in scope.');
      await a.locator('[name=disconfirm]').fill('A required identifier falls outside the specification scope.');
      await a.getByRole('button',{name:'Add and link assumption'}).click();
      await draft.getByRole('button',{name:'Save untested draft'}).click();
      await draft.getByRole('status').filter({hasText:'Saved an untested draft'}).waitFor();
      await draft.getByRole('link',{name:'Download draft'}).waitFor();
      await p.locator('[data-aw-nav=process]').click();
      await p.locator('#se-filter').fill('Payment Method Identifiers');
      await p.locator('[data-se-remove]').click();
      await p.locator('#se-cancel-remove').click();
      assert.equal(await p.evaluate(()=>ATLAS_SOURCE_MAP.records.length),82);
      await p.locator('[data-se-remove]').click();
      await p.locator('#se-confirm-remove').click();
      await p.getByText('Source removed from the local index.',{exact:true}).waitFor();
      assert.equal(await p.evaluate(()=>ATLAS_SOURCE_MAP.records.length),81);
      const download=p.waitForEvent('download');
      await p.locator('#se-export').click();
      assert.equal((await download).suggestedFilename(),'source-candidates.json');
      await p.locator('[data-aw-nav=lab]').click();
      await p.getByText('Payment method discovery fixture',{exact:true}).waitFor();
      await p.getByText(/source link\(s\) since removed/).waitFor();
      assert.deepEqual(errors,[]);
      await context.close();
      console.log('Registry add/amend/remove, persistence, export, and manual evidence draft passed at',width,'px');
    }
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
