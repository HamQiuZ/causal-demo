const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.resolve(process.argv[2]||'.');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.TEST_BROWSER||undefined});
for(const fault of ['audio','chapters','core']){
 const page=await browser.newPage({reducedMotion:'reduce'});let first=true,errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname!=='127.0.0.1')return route.abort();const name=u.pathname.slice(1)||'index.html';const p=path.resolve(root,name);if(!p.startsWith(root+path.sep)||!fs.existsSync(p))return route.fulfill({status:404,body:''});
 const target={audio:'data/task-audio.json',chapters:'data/longform-chapters.json',core:'data/showcase.json'}[fault];
 if(first&&name===target){first=false;if(fault==='audio')await new Promise(r=>setTimeout(r,10000));else return route.fulfill({status:503,body:''});}
 try{await route.fulfill({path:p});}catch{}
 });
 await page.goto('http://127.0.0.1:8808/',{waitUntil:'domcontentloaded'});
 if(fault==='core'){await page.getByRole('button',{name:'Retry examples',exact:true}).click();}
 await page.waitForSelector('.deck-card.is-current');
 const before=await page.locator('.deck-card.is-current').getAttribute('data-deck-index');await page.getByRole('button',{name:'Next example',exact:true}).click();
 const selected=await page.locator('.deck-card.is-current').getAttribute('data-deck-index');assert.notEqual(selected,before);
 if(fault!=='core')await page.getByRole('button',{name:fault==='audio'?'Retry audio':'Retry chapters',exact:true}).first().click({timeout:12000});
 await page.waitForSelector('#longform [data-long-video]',{state:'attached'});await page.waitForSelector('.input-audio-compare[data-audio-src]',{state:'attached'});
 assert.equal(await page.locator('.deck-card.is-current').getAttribute('data-deck-index'),selected);
 const detailResponse=page.waitForResponse(r=>r.url().includes('item-details.json'));
 await page.locator('[data-action="compare-open"]').first().click();const response=await detailResponse;assert.equal(response.status(),200);await page.waitForSelector('dialog[open] .pt-panel');
 assert.deepEqual(errors,[]);console.log(JSON.stringify({fault,recovered:true,selectionPreserved:true,promptDetailsLoaded:true}));await page.close();
}await browser.close();})().catch(e=>{console.error(e);process.exit(1)});
