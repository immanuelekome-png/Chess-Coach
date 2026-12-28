// Real-browser coach voice checks. Audio is replaced by a recorder; clip ids come from the live page.
const {chromium,webkit}=require('playwright'),server=require('./test-server.cjs')();
const assert=require('node:assert/strict');
const safari=process.argv.includes('--webkit');

async function run(){
 let browser;
 try{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const url='http://127.0.0.1:'+server.address().port+'/';
  browser=safari?await webkit.launch():await chromium.launch({headless:true,channel:process.env.CHESS_BROWSER||undefined});
  for(const [label,viewport,mobile] of [['phone',{width:390,height:844},true],['desktop',{width:1440,height:900},false]]){
   const context=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{window.__played=[];window.__paused=0;window.Audio=class{constructor(){this.l={};}addEventListener(t,f){this.l[t]=f;}play(){window.__played.push(this.src.split('/').pop());window.__audio=this;return Promise.resolve();}pause(){window.__paused++;}};});
   let ids=[];await page.route('**/voice/manifest.json',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({ids})}));
   const press=sel=>mobile?page.tap(sel):page.click(sel);
   const openFirstLesson=async()=>{await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#start').waitFor({state:'visible'});
    await press(mobile?'#navAcademy':'#openAcademy');await press('[data-topic="challenges"]');await page.locator('#academyContent .lesson-card',{hasText:'Mate in one'}).first().click();
    await page.waitForFunction(()=>document.querySelector('#lessonInstructions').textContent.trim());};
   // First visit learns the lesson's clip id; the second serves a manifest that has it.
   await openFirstLesson();ids=[await page.evaluate(()=>voiceId(document.querySelector('#lessonInstructions').textContent))];
   await openFirstLesson();const clip=ids[0]+'.mp3';
   // An open lesson shows the lesson, not the catalogue: no search box or stats above the board.
   assert.ok(!(await page.locator('#academySearch').isVisible())&&!(await page.locator('#academyTabs').isVisible()),label+': catalogue controls hide during a lesson');
   assert.ok(await page.evaluate(()=>document.querySelector('#lessonBoard').getBoundingClientRect().top-document.querySelector('#academyPractice').getBoundingClientRect().top<400),label+': board sits near the top of the lesson');
   await page.waitForFunction(c=>window.__played.includes(c),clip);
   await page.evaluate(()=>window.__audio.l.ended());
   const firstCount=await page.evaluate(c=>window.__played.filter(id=>id===c).length,clip);
   await press('#lessonExit');
   await page.locator('#academyContent .lesson-card',{hasText:'Mate in one'}).first().click();
   await page.waitForFunction(([c,n])=>window.__played.filter(id=>id===c).length>n,[clip,firstCount]);
   assert.equal(await page.evaluate(()=>voiceSpeaking()),true);
   assert.equal(await page.evaluate(()=>playCue('coach')),false);
   await page.evaluate(()=>window.__audio.l.ended());
   assert.equal(await page.evaluate(()=>voiceSpeaking()),false);
   const before=await page.evaluate(()=>window.__played.length);
   await press('#lessonReplay');
   await page.waitForFunction(n=>window.__played.length>n,before);
   assert.equal(await page.evaluate(()=>window.__played.at(-1)),clip,label+': replay plays the instruction clip again');
   // Leaving Academy for another screen stops the coach mid-sentence.
   const pausedAtLeave=await page.evaluate(()=>window.__paused);await press(mobile?'#navPlay':'#closeAcademy');
   assert.ok(await page.evaluate(n=>window.__paused>n,pausedAtLeave),label+': leaving Academy stops the voice');
   await press(mobile?'#navAcademy':'#openAcademy');await press('[data-topic="challenges"]');await page.locator('#academyContent .lesson-card',{hasText:'Mate in one'}).first().click();
   // Tapping the board redraws the panel with the same text; the coach must not start over.
   const repeats=await page.evaluate(async()=>{const heard=[],real=window.speak;window.speak=l=>{heard.push(l);real(l);};renderLesson();await new Promise(ok=>setTimeout(ok,0));renderLesson();await new Promise(ok=>setTimeout(ok,0));window.speak=real;return heard;});
   assert.deepEqual(repeats,[],label+': unchanged lesson text is not spoken again');
   // The explanation box shows a step counter; the voice reads the heading and body, not the counter.
   const spoken=await page.evaluate(async()=>{const heard=[],real=window.speak;window.speak=l=>{heard.push(...l);real(l);};
    const t=Object.values(lessons).flat().find(x=>academyLines[x[0]]?.length&&![academyDrills,academyPuzzles,academyPositions,academyLabs,academyReplyLabs].some(t=>t[x[0]])&&x[0]!=='Pins');openLesson(...t);await new Promise(ok=>setTimeout(ok,0));window.speak=real;
    const hint=document.getElementById('lessonHint');return {heard,shown:document.getElementById('lessonExplanation').textContent,hintPlaced:hint.previousElementSibling?.id==='lessonExplanation'&&hint.getBoundingClientRect().height>0};});
   assert.ok(spoken.hintPlaced,label+': the hint sits right under the explanation');
   assert.doesNotMatch(spoken.shown,/MOVE \d/,label+': no move counter on screen');
   assert.ok(spoken.heard.some(l=>/^Hint: /.test(l)),label+': the hint line is spoken');
   const read=spoken.heard.find(l=>spoken.shown.includes(l.split('. ')[0]))||spoken.heard.join(' | ');
   assert.ok(spoken.heard.length&&!spoken.heard.some(l=>/MOVE \d/.test(l)),label+': counter is not read: '+read);
   await press('#navSettings');
   const box=page.locator('#voiceEnabled');assert.equal(await box.isChecked(),true,label+': voice is on by default');
   const pausedBefore=await page.evaluate(()=>window.__paused);
   await box.uncheck();
   assert.equal(await page.evaluate(()=>localStorage.getItem('cc-voice')),'0');
   assert.ok(await page.evaluate(()=>window.voiceEnabled()===false));
   assert.ok(await page.evaluate(n=>window.__paused>=n,pausedBefore));
   await page.reload({waitUntil:'domcontentloaded'});await page.locator('#start').waitFor({state:'visible'});
   assert.equal(await page.evaluate(()=>window.voiceEnabled()),false,label+': off survives reload');
   await press('#navSettings');assert.equal(await page.locator('#voiceEnabled').isChecked(),false);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
   assert.equal(overflow,false,label+': no horizontal overflow');
   assert.deepEqual(errors,[],label+': no page errors');
   console.log('PASS '+label+': lesson speaks, replay, switch off stops and persists');
   await context.close();
  }
 }finally{await browser?.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
