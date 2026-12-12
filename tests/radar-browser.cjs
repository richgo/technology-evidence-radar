const assert=require('node:assert/strict');
const { chromium }=require('playwright');
const { resolve,join }=require('node:path');
const { pathToFileURL }=require('node:url');
const url=pathToFileURL(resolve(__dirname,'../web/index.html')).href;
async function run(){
 const browser=await chromium.launch(process.env.ATLAS_CHROMIUM
  ?{executablePath:process.env.ATLAS_CHROMIUM}:process.platform==='win32'?{channel:'msedge'}:{});
 try{
  for(const width of [1400,390]){
    const page=await browser.newPage({viewport:{width,height:930},offline:true,reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(6000);
    await page.goto(url);
    const c=await page.locator('#as-canvas').elementHandle();
    const state=() => c.evaluate(el=>({projection:el.dataset.projection,count:el.dataset.visibleNodes}));
    await page.locator('[data-aw-nav=radar]').click();
    assert.deepEqual(await state(),{projection:'radar',count:'81'});
    assert(await c.evaluate(el=>el.isConnected&&el===document.querySelector('#as-canvas')));
    await page.locator('#disk-domain').selectOption('ai-payments');
    assert.deepEqual(await state(),{projection:'radar',count:'14'});
    await page.locator('#disk-ring').selectOption('Adopt');
    assert.equal((await state()).count,'0');
    await page.getByRole('button',{name:'Clear filters'}).click();
    assert.equal((await state()).count,'81');
    if(process.env.ATLAS_SCREENSHOT)await page.screenshot({path:join(process.env.ATLAS_SCREENSHOT,'radar-disk-'+width+'.png')});
    if(width===1400){
      const diskPoint=await page.evaluate(()=>{
        const c=document.querySelector('#as-canvas'), box=c.getBoundingClientRect();
        const g=ATLAS_SOURCE_MAP.graph();
        const n=g.nodes.find(n=>n.type==='source'&&n.label.includes('Agent Payments Protocol'));
        const p=ATLAS_RADAR.layout(g.nodes.filter(n=>n.type==='source'),g.clusters).positions.find(p=>p.id===n.id);
        const top=Math.max(74,document.querySelector('.as-top').getBoundingClientRect().bottom-box.top+10);
        const bottom=box.height-72, r=Math.max(51,Math.min((box.width-30)/2,(bottom-top-18)/2));
        return{x:box.left+box.width/2+p.x*r,y:box.top+(top+Math.max(top+120,bottom))/2+p.y*r};
      });
      await page.mouse.click(diskPoint.x,diskPoint.y);
    }else await page.locator('.rad-list').getByRole('button',{name:/Agent Payments Protocol/}).first().click();
    await page.locator('#as-inspector h2').filter({hasText:'Agent Payments Protocol'}).waitFor();
    assert.equal((await state()).projection,'radar');
    if(width<=800)await page.locator('[data-aw-nav=radar]').click();
    await page.locator('#aw-close').click();
    assert.equal((await state()).projection,'spatial');
    await page.locator('#as-dataset').selectOption('curated');
    await page.locator('[data-aw-nav=radar]').click();
    const sqlite=page.locator('.rad-list').getByRole('button',{name:/SQLite covering indexes/});
    assert.match(await sqlite.textContent(),/Trial/);
    await page.locator('#edition').selectOption('baseline');
    assert.match(await sqlite.textContent(),/Assess/);
    if(process.env.ATLAS_SCREENSHOT && width===1400)await page.screenshot({path:join(process.env.ATLAS_SCREENSHOT,'radar-disk-curated.png')});
    assert.deepEqual(errors,[]);
    console.log('Radar projection, original canvas, pending ring and edition passed at',width,'px');
    await page.close();
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
