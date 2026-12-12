const assert=require('node:assert/strict');
const { chromium }=require('playwright');
const { resolve }=require('node:path');
const { pathToFileURL }=require('node:url');
const url=pathToFileURL(resolve(__dirname,'../web/index.html')).href;
async function run(){
  const browser=await chromium.launch(process.env.ATLAS_CHROMIUM
    ?{executablePath:process.env.ATLAS_CHROMIUM}:process.platform==='win32'?{channel:'msedge'}:{});
  try{
    for(const width of [1400,390]){
      const page=await browser.newPage({viewport:{width,height:940},offline:true,reducedMotion:'reduce'});
      const failures=[];
      page.on('pageerror',e=>failures.push(e.message));
      page.setDefaultTimeout(6000);
      await page.goto(url);
      const canvas=page.locator('#as-canvas');
      await canvas.waitFor();
      const saved=await canvas.elementHandle();
      assert.equal(await page.locator('#as-dataset').inputValue(),'sources');
      for(const id of ['radar','graph','research','lab','process','ask']){
        await page.locator('[data-aw-nav="'+id+'"]').click();
        assert(await page.locator('#aw-panel').isVisible());
        assert(await saved.evaluate((el)=>el.isConnected&&el===document.querySelector('#as-canvas')));
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        await page.locator('#aw-close').click();
      }
      await page.locator('[data-aw-nav="research"]').click();
      await page.locator('#source-domain').selectOption('AI payments');
      await page.locator('#source-filter').fill('AP2');
      await page.getByRole('heading',{name:/Agent Payments Protocol/}).first().waitFor();
      await page.getByRole('button',{name:'Locate on graph'}).first().click();
      assert.match(await page.locator('#as-inspector h2').textContent(),/Agent Payments Protocol/);
      if(width>800)await page.locator('#aw-close').click();
      await page.locator('[data-aw-nav="lab"]').click();
      const af=page.locator('#assumption-form');
      await af.locator('[name=statement]').fill('The benchmark fixture reflects the intended workload mix.');
      await af.locator('[name=disconfirm]').fill('The observed workload is materially different from the benchmark replay.');
      await af.getByRole('button',{name:'Add assumption'}).click();
      const h=page.locator('#hdd-form');
      const text={gap:'No controlled comparison isolates the proposed change today.',
        capability:'Use a reproducible locally pinned workload replay.',
        outcome:'Reduce the time to reach a correct result.',
        baseline:'Use the same fixtures with the current reference worker.',
        metric:'Reduction in p95 duration',unit:'percent',threshold:'10',
        sample:'Thirty paired replay cases',window:'During one pinned benchmark run',
        guardrail:'No loss of correctness on the reference cases.',
        disconfirm:'The result fails the threshold or loses correctness.',
        plan:'Run both configurations against the same isolated dataset.'};
      for(const [k,v] of Object.entries(text))await h.locator('[name='+k+']').fill(v);
      await h.getByRole('button',{name:'Validate draft'}).click();
      await page.getByText('Link at least one named assumption first.',{exact:true}).waitFor();
      await h.locator('[name=assumption]').check();
      await h.getByRole('button',{name:'Validate draft'}).click();
      await page.getByText(/Valid HDD draft · 1 linked assumption/).waitFor();
      await h.getByRole('link',{name:'Download draft'}).waitFor();
      await page.locator('#aw-close').click();
      await page.locator('#as-dataset').selectOption('curated');
      await page.locator('#as-search').fill('Synthetic replay represents the target query mix');
      await page.locator('#as-search').press('Enter');
      await page.getByRole('heading',{name:'Synthetic replay represents the target query mix'}).waitFor();
      await page.getByRole('button',{name:/feeds hypothesis.*Covering indexes/}).waitFor();
      await page.locator('#as-dataset').selectOption('synthetic');
      await page.getByText('6,152',{exact:true}).waitFor();
      assert.deepEqual(failures,[]);
      console.log('Unified graph, panels, sources, HDD and dataset switching passed at',width,'px');
      await page.close();
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
