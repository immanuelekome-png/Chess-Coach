const {chromium,webkit}=require('playwright'),server=require('./test-server.cjs')();
const assert=require('node:assert/strict'),path=require('node:path');
async function run(){
 const wk=process.argv.includes('--webkit'),failures=[];
 let browser;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=wk?await webkit.launch():await chromium.launch({channel:process.env.CHESS_BROWSER||undefined});
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  page.setDefaultTimeout(8000);
  const shot=name=>page.screenshot({path:path.join(__dirname,'../test-results',process.env.LAYOUT_RUN||'after',wk?'webkit':'chromium',name+'.png')});
  const check=(name,ok)=>{console.log(ok?'PASS':'FAIL',name);if(!ok)failures.push(name)};
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.tap('#navAcademy');
  await page.tap('[data-topic=openings]');
  await shot('catalogue');
  check('six visible topics and four lessons above navigation',await page.evaluate(()=>{
   const tabs=[...document.querySelectorAll('#academyTabs button')],cards=document.querySelectorAll('#academyContent button');
   return tabs.length===6&&tabs.every(t=>t.getBoundingClientRect().right<=390&&t.getBoundingClientRect().left>=0)&&cards[3].getBoundingClientRect().bottom<=document.querySelector('#navAcademy').getBoundingClientRect().top;
  }));
  await page.tap('#academyContent button');
  await shot('lesson');
  check('lesson toolbar shares one row and actions clear navigation',await page.evaluate(()=>{
   const rect=id=>document.getElementById(id).getBoundingClientRect();
   return rect('closeAcademy').top>=0 && rect('academyCoordinates').top<rect('lessonReplay').bottom && rect('lessonExit').bottom<=rect('navAcademy').top;
  }));
  await page.tap('#lessonExit');
  await page.evaluate(()=>{academyCompleted.add(lessons.openings[0][0]);showAcademy('openings')});
  const recommended=page.locator('#academyContent button:has(.lesson-recommendation)');
  assert.equal(await recommended.locator('h3').innerText(),'London System');
  assert.ok((await recommended.boundingBox()).y<(await page.locator('#academyContent button').first().boundingBox()).y);
  await page.fill('#academySearch','repeatedly without a reason');
  assert.equal(await recommended.count(),0);
  assert.equal(await page.locator('#academyContent h3').innerText(),'\u2713 Opening principles');
  await page.fill('#academySearch','');
  await page.tap('#closeAcademy');await page.tap('#start');
  await page.evaluate(()=>{
   const s=savedGameBody();s.timeline=['f2f3','e7e5','g2g4','d8h4'];s.cursor=4;s.support=[null,null,null,null];s.playerSide='w';s.revision=newGameId();s.savedAt=new Date().toISOString();
   localStorage.setItem('cc-game:'+s.id,JSON.stringify(s));restoreSavedGame(s.id);
  });
  await page.tap('#mobileReview');await page.waitForSelector('#analysis');
  await shot('review');
  check('one review heading with close action',await page.locator('#mobilePanelTitle:visible,#analysis>div:first-child>strong:visible').allInnerTexts().then(t=>t.join()==='Game review')&&await page.isVisible('#closeReview'));
  assert.deepEqual(failures,[]);
 }finally{await browser?.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
