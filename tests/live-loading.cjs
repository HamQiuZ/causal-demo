// Unmodified HTTP requests: measures repeat visits, also accepts a deployed URL.
const {chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.TEST_BROWSER||undefined});
for(const width of [1440,390]){const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});const page=await context.newPage();for(const visit of ['cold','repeat']){
 await page.goto((process.argv[2]||'http://127.0.0.1:8808/')+'#preview',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>{const e=document.querySelector('.deck-card.is-current img');return e&&e.complete&&e.naturalWidth>0});
 const ready=await page.evaluate(()=>performance.now());await page.locator('.overview-thumbnail').scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('.overview-thumbnail img').naturalWidth>0);
 console.log(JSON.stringify({width,visit,coverMs:Math.round(ready),methodLoaded:true}));await page.goto('about:blank');}
 await context.close();}await browser.close();})().catch(e=>{console.error(e);process.exit(1)});
