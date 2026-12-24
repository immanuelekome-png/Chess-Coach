const {chromium}=require('playwright'),server=require('./test-server.cjs')();
const assert=require('node:assert/strict');
async function run(){
 let browser;const errors=[];
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  browser=await chromium.launch({headless:true,channel:process.env.CHESS_BROWSER||undefined});
  const desk=await browser.newPage({viewport:{width:1440,height:900}});
  const phone=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  for(const p of [desk,phone]){
   p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);await p.goto(url);
  }
  await desk.click('#start');
  await desk.evaluate(()=>{
   const s=savedGameBody();s.timeline=['f2f3','e7e5','g2g4','d8h4'];s.cursor=4;s.support=[null,null,null,null];s.playerSide='w';s.revision=newGameId();s.savedAt=new Date().toISOString();
   localStorage.setItem('cc-game:'+s.id,JSON.stringify(s));restoreSavedGame(s.id);
   saveAcademyProgress([...curriculumTitles()].find(t=>!trackedConcept(t)));
  });
  await desk.click('#movesTab');await desk.click('#liveMoves button');
  assert.equal(await desk.evaluate(()=>exploration.cursor),1);
  await desk.click('#analysisLinesSummary');await desk.fill('#analysisLineName','Test line');await desk.click('#saveAnalysisLine');await desk.click('#exploreClose');
  assert.equal(await desk.evaluate(()=>gameStates.length),4);
  console.log('PASS inspecting a ply and saving a line preserve game history');
  await desk.click('#review');
  await desk.waitForFunction(()=>reviewReady,null,{timeout:45000});
  await desk.waitForSelector('#takeaway button');
  await desk.locator('details:has(#compareLines) summary').click();
  await desk.locator('#compareLines button').first().click();
  await desk.locator('#takeaway button').first().click();
  await desk.waitForSelector('#lessonBoard .sq');
  await desk.locator('#lessonExplanation button').first().click();assert.equal(await desk.locator('#lessonExplanation button[aria-pressed=true]').count(),1);
  const best=await desk.evaluate(()=>uciMove(academyPracticeSource.best));
  for(const c of [best.slice(0,2),best.slice(2,4)])await desk.click('#lessonBoard [data-coord="'+c+'"]');
  await desk.waitForFunction(()=>studyCards()[0]?.tries===1,null,{timeout:30000});
  console.log('PASS real engine review, comparison, retry and scoring');
  await desk.click('#lessonExit');await desk.waitForSelector('#studyQueue strong');
  await desk.click('#navSaved');await desk.locator('details:has(#packExport) summary').click();
  const downloading=desk.waitForEvent('download');await desk.click('#packExport');
  const file=await (await downloading).path();
  await phone.tap('#navSaved');await phone.locator('details:has(#packExport) summary').tap();
  await phone.setInputFiles('#packFile',file);
  await phone.waitForSelector('#packApply:enabled');
  console.log(await phone.innerText('#packStatus'));
  await phone.tap('#packApply');
  assert.deepEqual(await phone.evaluate(()=>[listSavedGames().records.length,listAnalysisLines().length,academyCompleted.size,studyCards().length,localStorage.getItem('cc-stats')]),[1,1,1,1,null]);
  await phone.setInputFiles('#packFile',file);
  await phone.waitForFunction(()=>document.querySelector('#packStatus').textContent.includes('0 games'));
  assert.ok(await phone.isDisabled('#packApply'));
  console.log('PASS download, phone file selection, preview, merge and duplicate detection');
  await phone.locator('details:has(#savedAnalysisList) summary').first().tap();
  await phone.locator('#savedAnalysisList').getByText('Practice line').tap();
  for(const c of ['e2','e4'])await phone.tap('#exploreBoard [data-coord="'+c+'"]');
  assert.equal(await phone.evaluate(()=>exploration.cursor),0);
  for(const c of ['f2','f3','g2','g4'])await phone.tap('#exploreBoard [data-coord="'+c+'"]');
  assert.equal(await phone.evaluate(()=>exploration.cursor),4);
  console.log('PASS line recall, retry and automatic replies');
  await phone.tap('#exploreBack');assert.ok(!await phone.evaluate(()=>exploration.prompt));await phone.tap('#exploreClose');await phone.tap('#navAcademy');
  await phone.locator('#studyQueue > button').tap();
  await phone.waitForSelector('#lessonBoard .sq');
  assert.equal(await phone.evaluate(()=>academyState.practiceData.studyId),await desk.evaluate(()=>studyKey(studyCards()[0])));
  assert.deepEqual(errors,[]);console.log('PASS transferred practice reopens on touch with no page errors');
 }finally{await browser?.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
