// Run: NODE_PATH=/path/to/node_modules node tests/loading.cjs ROOT OUTPUT.json
const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),zlib=require('zlib');
const root=path.resolve(process.argv[2]||'.'),out=process.argv[3]||'loading-results.json';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.TEST_BROWSER||undefined});const results=[];
 async function run(width,scenario,repeat){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  const page=await context.newPage();let errors=[],count=0;
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.hostname!=='127.0.0.1')return route.abort();
   const name=decodeURIComponent(u.pathname).replace(/^\//,'')||'index.html';const p=path.join(root,name);
   if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return route.fulfill({status:404,body:''});
   if(name==='data/task-audio.json'){
    if(scenario==='delay')await sleep(10000);
    if(scenario==='failure'&&count++===0)return route.fulfill({status:503,body:'test failure'});
   }
   if(scenario==='core-failure'&&/data\/(showcase|items)\.json/.test(name))return route.fulfill({status:503,body:'test failure'});
   const body=fs.readFileSync(p),ext=path.extname(name);
   // Controlled per-response latency; not an emulation of shared network bandwidth.
   await sleep(150+zlib.gzipSync(body).length/125);
   try{await route.fulfill({status:200,body,contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'})[ext]||'application/octet-stream'});}catch{}
  });
  await page.addInitScript(()=>{window.shifts=0;new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)window.shifts+=e.value})).observe({type:'layout-shift',buffered:true});});
  const start=Date.now();await page.goto('http://127.0.0.1:8808/#preview',{waitUntil:'domcontentloaded'});
  let ready=null;
  try{await page.waitForFunction(()=>{const e=document.querySelector('.deck-card.is-current .orbit-front img');return e&&e.complete&&e.naturalWidth>0},{},{timeout:scenario==='delay'?4500:7000});ready=Date.now()-start;}catch{}
  if(ready){await page.locator('.task-deck').scrollIntoViewIfNeeded();await page.getByRole('button',{name:'Next example',exact:true}).click();}
  await page.locator('.overview-thumbnail').scrollIntoViewIfNeeded();const methodStart=Date.now();let method=false;
  try{await page.waitForFunction(()=>{const e=document.querySelector('.overview-thumbnail img');return e&&e.complete&&e.naturalWidth>0},{},{timeout:1800});method=true;}catch{}
  const methodWait=Date.now()-methodStart;
  const geometry=await page.locator('.overview-thumbnail img').evaluate(e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,naturalWidth:e.naturalWidth}));
  let retried=null;
  if(scenario==='failure'&&ready){const b=page.getByRole('button',{name:'Retry audio',exact:true});if(await b.count()){await b.first().click();await page.waitForSelector('.input-audio-compare[data-audio-src]');retried=true;}}
  results.push({width,scenario,repeat,coverMs:ready,method,methodWaitMs:methodWait,geometry,retried,cls:await page.evaluate(()=>window.shifts),errors});
  console.log(JSON.stringify(results.at(-1)));await context.close();
 }
 for(const width of [1440,390])for(let n=0;n<5;n++)await run(width,'normal',n);
 for(const scenario of ['delay','failure','core-failure'])await run(1440,scenario,0);
 fs.writeFileSync(out,JSON.stringify({conditions:'Chromium headless; 150ms + gzip bytes/125 per local response; external video blocked; cold independent contexts; no shared bandwidth simulation',results},null,2));await browser.close();
 if(fs.readFileSync(path.join(root,"layout.js"),"utf8").includes("async function startShowcase")){for(const r of results){if(r.errors.length||!r.method||r.geometry.width>r.width||Math.abs(r.geometry.height/r.geometry.width-724/1440)>.01|| (r.scenario!=="core-failure"&&!r.coverMs)|| (r.scenario==="failure"&&!r.retried))throw Error("Loading regression: "+JSON.stringify(r));}}
})().catch(e=>{console.error(e);process.exit(1)});
