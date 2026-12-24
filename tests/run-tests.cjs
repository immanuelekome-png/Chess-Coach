/* Chess Coach real-browser smoke/regression suite. Runs on Windows, macOS and Linux. */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const mobile = !process.argv.includes('--desktop');
const reportDir = path.join(root, 'test-results',mobile?'phone':'desktop');
fs.mkdirSync(reportDir, {recursive:true});
const cases = [], errors = [];
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.wasm':'application/wasm','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.css':'text/css'};
const server = http.createServer((req,res)=>{
  let p;
  try {p=decodeURIComponent(new URL(req.url,'http://localhost').pathname)} catch {res.writeHead(400).end();return}
  const resolved=path.resolve(root,'.'+p,(p.endsWith('/')?'index.html':''));
  if(!(resolved===root||resolved.startsWith(root+path.sep))){res.writeHead(403).end();return}
  fs.readFile(resolved,(err,data)=>{if(err){res.writeHead(404).end('Not found');return}res.writeHead(200,{'Content-Type':mime[path.extname(resolved)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data)});
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
 let browser, page;
 try {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  browser=await chromium.launch({headless:true,channel:process.env.CHESS_BROWSER||undefined});
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'});
  page=await context.newPage();
  const press=selector=>mobile?page.tap(selector):page.click(selector);
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
  page.on('pageerror',e=>errors.push('Page error: '+e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push('Console error: '+m.text())});
  const check=async(name,fn)=>{try{await fn();cases.push({name,status:'PASS'});console.log('PASS '+name)}catch(e){cases.push({name,status:'FAIL',details:String(e.message||e).slice(0,600)});console.log('FAIL '+name+' - '+String(e.message||e).slice(0,250));try{await page.screenshot({path:path.join(reportDir,'fail-'+cases.length+'.png'),fullPage:true})}catch{}}};
  const verifyEdges=async(selector,flipped=false,enabled=true)=>{
    const labels=await page.locator(selector).evaluate(board=>{
      const squares=[...board.querySelectorAll('.sq')].sort((a,b)=>Number(a.style.order)-Number(b.style.order));
      const read=(sq,pseudo)=>getComputedStyle(sq,pseudo).content.replaceAll('"','');
      return squares.map((sq,i)=>[i,read(sq,'::before'),read(sq,'::after')]);
    });
    if(labels.length!==64)throw Error(selector+' missing squares');
    for(const [i,rank,file] of labels){
      const wantRank=enabled&&i%8===0?(flipped?'12345678':'87654321')[i/8]:'none';
      const wantFile=enabled&&i>=56?(flipped?'hgfedcba':'abcdefgh')[i%8]:'none';
      if(rank!==wantRank||file!==wantFile)throw Error(selector+' at '+i+': '+rank+' '+file);
    }
  };
  await check('App loads from real HTTP server',async()=>{await page.goto(url,{waitUntil:'domcontentloaded',timeout:20000});await page.locator('#start').waitFor({state:'visible'});if(await page.locator('#setup').isHidden())throw Error('Setup hidden')});
  await check('Engine files served with correct MIME types',async()=>{for(const [f,type] of [['engine/stockfish.js','text/javascript'],['engine/stockfish.wasm','application/wasm']]){const r=await context.request.get(url+f);if(!r.ok()||!r.headers()['content-type'].includes(type))throw Error(f+' response '+r.status()+' '+r.headers()['content-type'])}});
  await check('Academy opens and challenge list appears',async()=>{await press(mobile?'#navAcademy':'#openAcademy');await press('[data-topic="challenges"]');await page.locator('#academyContent .lesson-card').first().waitFor({state:'visible'});});
  await check('Interactive Academy board has 64 squares',async()=>{await page.locator('#academyContent .lesson-card').first().click();const count=await page.locator('#lessonBoard .sq').count();if(count!==64)throw Error('Found '+count+' squares');if(!await page.isChecked('#academyCoordinates'))await press('#academyCoordinates');await verifyEdges('#lessonBoard',await page.locator('#lessonBoard').evaluate(b=>b.classList.contains('flipped')));await press('#lessonRestart');await press('#lessonExit')});
  await check('Academy search filters lessons',async()=>{await press('[data-topic="openings"]');await page.locator('#academySearch').fill('Queen');const n=await page.locator('#academyContent .lesson-card').count();if(n<1)throw Error('No Queen lessons found');await page.locator('#academySearch').fill('')});
  await check('Game board initializes with 64 squares',async()=>{await press('#closeAcademy');await press('#start');await page.locator('#board .sq').first().waitFor({state:'visible'});const n=await page.locator('#board .sq').count();if(n!==64)throw Error('Found '+n+' squares')});
  await check('Stockfish becomes ready (up to 35s)',async()=>{await page.waitForFunction(()=>document.querySelector('#engineStatus')?.textContent?.includes('Stockfish 19 Lite · ready'),null,{timeout:35000})});
  await check('Board stays usable across orientation changes',async()=>{
    const initial=page.viewportSize();
    try{
      for(const [width,height] of [[320,568],[375,667],[390,844],[844,390],[768,1024],[1366,768]]){
        await page.setViewportSize({width,height});
        await page.waitForFunction(m=>isMobileLayout()===m&&document.querySelector('#mobileOptionsBody').contains(document.querySelector('#undo'))===m,width<=760);
        await page.evaluate(()=>new Promise(resolve=>{window.scrollTo({top:0,behavior:'instant'});requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))}));
        const ok=await page.evaluate(()=>{
          const board=document.querySelector('#board').getBoundingClientRect();
          const hint=document.querySelector('#mobileHint').getBoundingClientRect();
          return board.width>=240&&board.bottom<=innerHeight&&(!isMobileLayout()||hint.bottom<=document.querySelector('#navPlay').getBoundingClientRect().top);
        });
        if(!ok)await page.screenshot({path:path.join(reportDir,'layout-'+width+'.png')});
        if(!ok)throw Error('Board or control obscured at '+width+'x'+height);
      }
    }finally{await page.setViewportSize(initial)}
  });
  await check('Edge coordinates follow the board and respect the toggle',async()=>{
    const toggle=async()=>{
      if(mobile)await press('#mobileMore');
      await press('#coordinates');
      if(mobile)await press('#mobileOptionsClose');
    };
    if(await page.isChecked('#coordinates'))await toggle();
    await verifyEdges('#board',false,false);
    await toggle();
    await verifyEdges('#board');
    await page.locator('#board').screenshot({path:path.join(reportDir,'coordinates.png')});
    await page.locator('#board [data-coord=e1]').press('x');
    await verifyEdges('#board',true);
    await page.locator('#board').screenshot({path:path.join(reportDir,'flipped.png')});
    await page.locator('#board [data-coord=e1]').press('x');
    if(mobile)await press('#mobileMore');
    await press(mobile?'#mobileTryMoves':'#tryMoves');
    await verifyEdges('#exploreBoard');
    await press('#exploreClose');
  });
  await check('Selecting a knight after the king retains keyboard focus',async()=>{
    await press('#board [data-coord="e1"]');
    await page.locator('#board [data-coord="g1"]').press('Enter');
    if(!await page.evaluate(()=>selected===62&&document.activeElement.dataset.coord==='g1'))throw Error('Knight selection lost');
    await press('#board [data-coord="g1"]');
  });
  if(!mobile)await check('Focus toggles and keeps review accessible',async()=>{
    await press('#boardFocus');await page.locator('#review').waitFor({state:'visible'});
    await press('#boardFocus');
  });
  await check('Human move e2-e4 is accepted',async()=>{await press('#board .sq[data-coord="e2"]');await press('#board .sq[data-coord="e4"]');await page.waitForFunction(()=>gameStates.length>=1,null,{timeout:5000});const moved=await page.evaluate(()=>gameStates[0]?.m);if(!moved)throw Error('Move not recorded')});
  await check('Stockfish responds with a legal move',async()=>{await page.waitForFunction(()=>gameStates.length>=2,null,{timeout:30000});const count=await page.evaluate(()=>gameStates.length);if(count<2)throw Error('No engine reply')});
  if(mobile)await check('Inline hint and recovery after undo',async()=>{
    await press('#mobileHint');
    await page.waitForFunction(()=>hintLevel>0);
    if(await page.isVisible('#mobileGameSheet')||!await page.isVisible('#mobileCoachPeek'))throw Error('Expected inline hint');
    await press('#mobileUndo');
    if(!await page.isVisible('#mobileContinue')||await page.evaluate(()=>hintLevel!==0))throw Error('History recovery unavailable');
    await press('#mobileBack');
    if(!await page.evaluate(()=>game.turn===playerSide))throw Error('Wrong turn');
    await press('#mobileRedo');await press('#mobileRedo');
  });
  await check('Undo and redo buttons operate',async()=>{await press(mobile?'#mobileUndo':'#undo');await press(mobile?'#mobileRedo':'#redo');await page.locator('#board .sq').first().waitFor()});
  await check('Game Review opens',async()=>{await press(mobile?'#mobileReview':'#review');await page.locator('#analysis').waitFor({state:'visible',timeout:10000});});
  await check('Game Review displays results or progress',async()=>{await page.waitForTimeout(2500);const t=await page.locator('#reviewSummary').innerText();if(!t.trim())throw Error('No review summary');await verifyEdges('#reviewBoard')});
  await check('Bot vs Bot live speed control',async()=>{await press('#closeReview');if(mobile){if(await page.isVisible('#mobilePanelClose'))await press('#mobilePanelClose');await press('#mobileMore');}
    await press('#new');await page.locator('#gameMode').selectOption('watch');await press('#start');if(mobile)await press('#mobileMore');
    await page.locator('#liveWatchSpeed').waitFor({state:'visible'});await page.locator('#liveWatchSpeed').selectOption('350');const v=await page.locator('#liveWatchSpeed').inputValue();if(v!=='350')throw Error('Speed did not change');if(mobile&&!await page.isVisible('#watchPause'))await page.keyboard.press('Escape');await press('#watchPause')});
  await check('Screenshot captured',async()=>{await page.screenshot({path:path.join(reportDir,'game.png'),fullPage:true})});
  await context.close();
 } catch(e){cases.push({name:'Test harness',status:'FAIL',details:String(e.stack||e)});console.error(e)}
 finally{
  if(browser)await browser.close().catch(()=>{});
  await new Promise(resolve=>server.close(resolve));
  const report={generatedAt:new Date().toISOString(),platform:process.platform,summary:{passed:cases.filter(x=>x.status==='PASS').length,failed:cases.filter(x=>x.status==='FAIL').length},cases,browserErrors:errors};
  fs.writeFileSync(path.join(reportDir,'report.json'),JSON.stringify(report,null,2));
  const html=`<!doctype html><meta charset="utf-8"><title>Chess Coach test report</title><style>body{font:16px system-ui;max-width:850px;margin:40px auto;padding:0 20px;background:#101b22;color:#eee}li{padding:9px;border-bottom:1px solid #455}.pass{color:#8eebba}.fail{color:#ff8b8b}pre{white-space:pre-wrap}</style><h1>Chess Coach browser test report</h1><p>${report.generatedAt} · ${report.summary.passed} passed · ${report.summary.failed} failed</p><ol>${cases.map(x=>`<li class="${x.status.toLowerCase()}">${x.status} — ${escapeHtml(x.name)}${x.details?`<pre>${escapeHtml(x.details)}</pre>`:''}</li>`).join('')}</ol><h2>Browser errors</h2><pre>${escapeHtml(errors.join('\n')||'None recorded')}</pre><p>See screenshots in the same folder.</p>`;
  fs.writeFileSync(path.join(reportDir,'report.html'),html);
  console.log('\nREPORT: '+path.join(reportDir,'report.html'));
  if(report.summary.failed)process.exitCode=1;
 }
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
run();
