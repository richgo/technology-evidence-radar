const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

async function run() {
  const browser = await chromium.launch(process.env.ATLAS_CHROMIUM
    ? { executablePath: process.env.ATLAS_CHROMIUM }
    : process.platform === 'win32' ? { channel: 'msedge' } : {});
  const index=pathToFileURL(resolve(__dirname, '../web/index.html')).href;
  try {
    for (const width of [390,1400]) {
      const context=await browser.newContext({offline:true,viewport:{width,height:940}});
      const p=await context.newPage(), errors=[];
      p.setDefaultTimeout(5000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(index+'#radar');
      await p.locator('#as-dataset').selectOption('curated');
      await p.getByRole('heading',{name:'Technology radar'}).waitFor();
      await p.locator('.rad-list').getByRole('button',{name:/SQLite covering indexes/}).click();
      if(width<=800)await p.locator('[data-aw-nav=radar]').click();
      await p.getByRole('button',{name:'Explore graph',exact:true}).click();
      await p.getByRole('heading',{name:'Evidence graph',exact:true}).waitFor();
      const panel=p.locator('#graph-inspector');
      const diagram=p.locator('.evidence-diagram');
      await panel.getByRole('heading',{name:'SQLite covering indexes',exact:true}).waitFor();
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal page overflow');
      if(process.env.ATLAS_SCREENSHOT) await p.screenshot({path:join(process.env.ATLAS_SCREENSHOT,'graph-'+width+'.png'),fullPage:true});
      await p.getByRole('button',{name:'2 steps',exact:true}).click();
      await diagram.getByRole('button',{name:/Benchmark: SQLite/}).waitFor();
      await p.getByLabel('Radar edition').selectOption('baseline');
      assert.equal(await diagram.getByRole('button',{name:/Benchmark: SQLite/}).count(),0);
      await p.getByLabel('Radar edition').selectOption('current');
      await diagram.getByRole('button',{name:/Claim: A covering index/}).press('Enter');
      await panel.getByRole('heading',{name:/A covering index/}).waitFor();
      await panel.getByRole('button',{name:/cites source/}).click();
      assert.match(await panel.getByRole('link',{name:/Open original source/}).getAttribute('href'),/^https:\/\/sqlite\.org\/queryplanner\.html/);
      await p.getByRole('button',{name:/Back/,exact:false}).click();
      await panel.getByRole('heading',{name:/A covering index/}).waitFor();
      await p.getByRole('button',{name:'All domains',exact:true}).click();
      await panel.getByRole('heading',{name:'Technology domains',exact:true}).waitFor();
      await panel.getByRole('button',{name:/Agent protocols/}).click();
      await panel.getByRole('heading',{name:'Agent protocols',exact:true}).waitFor();
      await p.getByLabel('Jump to technology').selectOption('technology:mcp-streamable');
      await panel.getByRole('heading',{name:'MCP Streamable HTTP',exact:true}).waitFor();
      assert.deepEqual(errors,[],'No runtime errors');
      await context.close();
      console.log('Graph interactions passed from extracted offline HTML at',width,'px');
    }
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
