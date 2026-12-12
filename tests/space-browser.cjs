const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const url=pathToFileURL(resolve(__dirname,'../web/index.html')).href;

async function run(){
  const browser=await chromium.launch(process.env.ATLAS_CHROMIUM
    ? {executablePath:process.env.ATLAS_CHROMIUM}
    : process.platform==='win32'?{channel:'msedge'}:{});
  try {
    for (const width of [1400,390]){
      const context=await browser.newContext({offline:true,viewport:{width,height:950},reducedMotion:'reduce'});
      const page=await context.newPage();
      const pageErrors=[];
      page.on('pageerror',err=>pageErrors.push(err.message));
      page.setDefaultTimeout(8000);
      await page.goto(url);
      await page.locator('#as-dataset').selectOption('synthetic');
      await page.getByRole('heading',{name:'Knowledge graph',exact:true}).waitFor();
      const canvas=page.locator('#as-canvas');
      await canvas.waitFor();
      const stats=await page.evaluate(()=>{
        const g=ATLAS_SPACE_DATA.demo();
        const c=document.querySelector('#as-canvas');
        return {nodes:g.nodes.length,edges:g.edges.length,w:c.width,h:c.height,
          overflow:document.documentElement.scrollWidth>innerWidth};
      });
      assert.equal(stats.nodes,6152);assert.equal(stats.edges,10012);
      assert(stats.w>250&&stats.h>250);
      assert(!stats.overflow);
      if(process.env.ATLAS_SCREENSHOT) await page.screenshot({path:join(process.env.ATLAS_SCREENSHOT,'space-'+width+'.png')});
      if(width>900){
        const snapshot=()=>canvas.evaluate(el=>el.toDataURL('image/png'));
        const before=await snapshot(), box=await canvas.boundingBox();
        await page.mouse.move(box.x+box.width*.5,box.y+box.height*.48);
        await page.mouse.down();
        await page.mouse.move(box.x+box.width*.57,box.y+box.height*.55,{steps:6});
        await page.mouse.up();
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        assert.notEqual(await snapshot(),before,'Dragging moves the projected 3D scene');
      }
      const input=page.locator('#as-search');
      await input.fill('Streaming agent interfaces');
      await input.press('Enter');
      const inspector=page.locator('#as-inspector');
      await inspector.getByRole('heading',{name:'Streaming agent interfaces',exact:true}).waitFor();
      await inspector.getByRole('button',{name:/depends on.*Response streaming/i}).click();
      await inspector.getByRole('heading',{name:'Response streaming',exact:true}).waitFor();
      await inspector.getByRole('button',{name:'Back to previous node',exact:true}).click();
      await inspector.getByRole('heading',{name:'Streaming agent interfaces',exact:true}).waitFor();
      await page.getByRole('button',{name:'Isolate',exact:true}).click();
      assert(!((await page.locator('#as-count').textContent()).includes('6,152')),'Isolation reduces the rendered graph');
      await page.getByRole('button',{name:'Show all',exact:true}).click();
      assert((await page.locator('#as-count').textContent()).includes('6,152'));
      await page.getByRole('button',{name:'Zoom in',exact:true}).click();
      await page.getByRole('button',{name:'Reset view',exact:true}).click();
      if(width>900){
        await page.locator('#as-dataset').selectOption('curated');
        await page.locator('#as-search').fill('SQLite covering indexes');
        await page.locator('#as-search').press('Enter');
        await page.locator('#as-inspector').getByRole('heading',{name:'SQLite covering indexes',exact:true}).waitFor();
        await page.locator('#as-search').fill('SQLite: Query Planning');
        await page.locator('#as-search').press('Enter');
        const source=page.locator('#as-inspector').getByRole('link',{name:/Open source/});
        assert.match(await source.getAttribute('href'),/^https:\/\/sqlite\.org\/queryplanner/);
        await page.locator('[data-aw-nav="radar"]').click();
        await page.getByRole('heading',{name:'Technology radar',exact:true}).waitFor();
        await page.locator('.rad-list').getByRole('button',{name:/SQLite covering indexes/}).click();
      if(width<=800)await page.locator('[data-aw-nav=radar]').click();
      await page.getByRole('button',{name:'Explore in 3D',exact:true}).click();
        await page.locator('#as-inspector').getByRole('heading',{name:'SQLite covering indexes',exact:true}).waitFor();
      }
      assert.deepEqual(pageErrors,[]);
      await context.close();
      console.log('Offline interactive 3D browser flow passed at',width,'px');
    }
  }finally{await browser.close();}
}
run().catch(err=>{console.error(err);process.exitCode=1;});
