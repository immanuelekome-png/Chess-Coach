const {chromium,webkit,devices}=require('playwright'),server=require('./test-server.cjs')();
const assert=require('node:assert/strict'),fs=require('node:fs');
const safari=process.argv.includes('--webkit');
const USER='pc-synthetic',API='/pub/player/'+USER+'/games/';

// Every player, game and rating below is invented.
function game(id,o){
 const white=o.side==='w'?'PC-Synthetic':o.opponent,black=o.side==='w'?o.opponent:'PC-Synthetic';
 const date=new Date(o.end*1000).toISOString().slice(0,10).replaceAll('-','.'),url='https://www.chess.com/game/live/'+id;
 const headers={Event:'Live Chess',Site:'Chess.com',Date:date,Round:'-',White:white,Black:black,Result:o.result,ECO:o.eco,ECOUrl:'https://www.chess.com/openings/'+o.opening,WhiteElo:'1200',BlackElo:'1200',TimeControl:'600',Link:url};
 const moves=o.moves.map((m,i)=>(i>>1)+1+(i%2?'... ':'. ')+m+' {[%clk 0:09:'+(59-i)+']}');
 return {url,pgn:Object.entries(headers).map(([k,v])=>'['+k+' "'+v+'"]').join('\n')+'\n\n'+[...moves,o.result].join(' ')+'\n',
  time_control:'600',end_time:o.end,rated:true,time_class:o.mode||'rapid',rules:o.rules||'chess',
  white:{username:white,rating:1200,result:o.codes[0]},black:{username:black,rating:1200,result:o.codes[1]}};
}
const FEB=1706788800,JAN=1704110400;
// Black misses 2...Qh4#, so the engine's turning point is unambiguous.
const drill=game(900000001,{side:'b',opponent:'Synthetic-Alpha',moves:['f3','e5','g4','Nc6'],result:'1-0',codes:['win','resigned'],eco:'A00',opening:'Barnes-Opening-1...e5-2.g4',end:FEB+3600});
const beta=game(900000002,{side:'w',opponent:'Synthetic-Beta',moves:['e4','e5'],result:'1-0',codes:['win','resigned'],eco:'C20',opening:'Kings-Pawn-Opening-1...e5',end:FEB});
const months={
 '2024/02':[beta,drill],
 '2024/01':[
  beta, // repeated across months: must stay one row
  game(900000003,{side:'w',opponent:'Synthetic-Gamma',moves:['d4','d5'],result:'0-1',codes:['timeout','win'],eco:'D00',opening:'Queens-Pawn-Opening-1...d5',end:JAN+7200}),
  game(900000004,{side:'b',opponent:'Synthetic-Beta',moves:[],result:'1/2-1/2',codes:['agreed','agreed'],eco:'A00',opening:'Undefined',end:JAN+3600}),
  game(900000005,{side:'w',opponent:'Synthetic-Delta',moves:['c4','e5'],result:'1-0',codes:['win','resigned'],eco:'A20',opening:'English-Opening-1...e5',end:JAN,mode:'blitz'}),
  game(900000006,{side:'w',opponent:'Synthetic-Variant',moves:['e4','e5'],result:'1-0',codes:['win','resigned'],eco:'A00',opening:'Undefined',end:JAN-3600,rules:'chess960'})
 ]
};

async function run(){
 let browser;const errors=[],calls=[];let drop=true;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  browser=safari?await webkit.launch():await chromium.launch({headless:true,channel:process.env.CHESS_BROWSER||undefined});
  // A service worker could bypass the stubs, so it is blocked.
  const context=await browser.newContext({...(safari?devices['iPhone 14']:{viewport:{width:1440,height:900}}),serviceWorkers:'block'});
  await context.route(u=>u.protocol.startsWith('http')&&u.hostname!=='127.0.0.1',route=>route.abort());
  await context.route('https://api.chess.com/**',route=>{
   const part=new URL(route.request().url()).pathname.replace(API,'');calls.push(part);
   if(part==='2024/01'&&drop){drop=false;return route.abort('connectionfailed')}
   const body=part==='archives'?{archives:Object.keys(months).sort().map(m=>'https://api.chess.com'+API+m)}:months[part]&&{games:months[part]};
   return route.fulfill({status:body?200:404,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(body||{})});
  });
  const page=await context.newPage();page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));

  const press=target=>{const l=typeof target==='string'?page.locator(target):target;return safari?l.tap():l.click()};
  const content=selector=>page.locator(selector).textContent();
  const status=(pattern,timeout=10000)=>page.waitForFunction(p=>new RegExp(p).test(document.querySelector('#pcStatus').textContent),pattern.source,{timeout});
  const matching=async n=>assert.equal(await content('#pcGames > small'),n+' matching games');
  const tab=name=>page.locator('#pcTabs button',{hasText:name});
  const rows=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
   const r=indexedDB.open('chess-coach-public-games');r.onerror=()=>reject(r.error);
   r.onsuccess=()=>{const q=r.result.transaction('games').objectStore('games').getAll();q.onerror=()=>reject(q.error);q.onsuccess=()=>{r.result.close();resolve(q.result)}};
  }));
  const reopen=async()=>{await page.evaluate(()=>{location.hash='coach'});await page.reload();await page.waitForSelector('#pcContent')};
  const panel=async()=>{if(!await page.evaluate(()=>document.querySelector('#pcConnect').open))await press('#pcConnect summary')};
  const importFile=data=>page.setInputFiles('#pcFile',{name:'personal-coach.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  const disconnect=async()=>{await panel();page.once('dialog',d=>d.accept());await press('#pcClear');await status(/^Disconnected\.$/)};
  const kept=()=>page.evaluate(()=>({cards:studyCards().length,copies:Object.keys(localStorage).filter(k=>k.startsWith('cc-game:')).length}));
  const statsUntouched=async()=>assert.deepEqual(await page.evaluate(()=>[loadStats(),Object.keys(localStorage).filter(k=>k.startsWith('cc-result:')).length]),[{wins:2,losses:1,draws:0},0]);

  // This walk-through drives analysis by hand; automatic analysis is checked at the end.
  await page.addInitScript(()=>localStorage.setItem('cc-coach-auto','0'));
  await page.goto(url);
  await page.evaluate(()=>localStorage.setItem('cc-stats','{"wins":2,"losses":1,"draws":0}'));
  // Connect is ignored until the archive opens; its first refresh hides Export.
  await page.waitForFunction(()=>document.querySelector('#pcExport').hidden);
  await press('#pcOpen');await page.fill('#pcUser','PC-Synthetic');await press('#pcSync');
  await status(/^Refresh failed\..*saved games are safe\. Retry/);
  assert.deepEqual(calls,['archives','2024/02','2024/01']);
  assert.deepEqual((await rows()).map(g=>g.url).sort(),[drill.url,beta.url].sort());
  assert.equal(await content('#pcName'),USER+' · 2 games');
  await press('#pcSync');
  await status(/^3 new games · 5 total · 1 unsupported or incomplete skipped$/);
  const synced=await rows();
  assert.equal(synced.length,5);assert.equal(new Set(synced.map(g=>g.url)).size,5);
  console.log('PASS interrupted first sync keeps finished months and retry adds no duplicates');

  await panel();await press('#pcDiagnostic');
  await page.waitForFunction(()=>document.querySelector('#pcCheck').textContent.startsWith('Passed'));
  console.log('PASS device diagnostic with storage and engine');
  const before=calls.length;await reopen();
  assert.equal(await content('#pcName'),USER+' · 5 games');
  assert.equal(await content('#pcStatus'),'');assert.equal(calls.length,before);
  assert.deepEqual(await rows(),synced);
  console.log('PASS reload restores the archive without another download');

  const score=await content('#pcScore');
  for(const part of ['4 GAMES','1W · 1D · 2L','1 of 2 losses on time'])assert.ok(score.includes(part),score);
  await matching(4);
  await page.fill('#pcQuery','BETA');await matching(2);
  await page.fill('#pcQuery','barnes');await matching(1);
  await page.fill('#pcQuery','no such opening');await matching(0);
  assert.ok(await tab('Bullet').isDisabled());
  await press(tab('Blitz'));await matching(1);
  assert.equal(await tab('Blitz').getAttribute('aria-pressed'),'true');
  assert.ok((await content('#pcScore')).includes('1W · 0D · 0L'));
  await press(tab('Rapid'));await matching(4);
  console.log('PASS record, time-loss, mode, opponent and opening counts');

  assert.match(await content('#pcProgress'),/^0 \/ 4 games with moves/);
  await press('#pcAnalyze');await status(/^Analysis complete\./,120000);
  assert.match(await content('#pcProgress'),/^4 \/ 4 games with moves/);
  assert.ok(await page.isDisabled('#pcAnalyze'));
  for(const q of await page.locator('#pcPrompts button').all()){
   await press(q);await page.waitForFunction(()=>document.querySelector('#pcAnswer h4')?.textContent===document.querySelector('#pcQuestion').value);
   assert.ok((await content('#pcAnswer p:first-of-type')).length>5);
  }
  await page.fill('#pcQuestion','How often do I lose on time?');await press('#pcAskSend');
  assert.match(await content('#pcAnswer'),/on time|clock/i);
  assert.ok(await page.isHidden('#pcLocalAsk'));
  console.log('PASS local archive questions and suggested prompts');
  const worst=(await rows()).find(g=>g.url===drill.url).scan.worst;
  assert.deepEqual([worst.category,worst.move,worst.best,worst.number],['mateMissed','b8c6','d8h4',2]);
  await page.selectOption('#pcTopic','mateMissed');await matching(1);
  await page.selectOption('#pcTopic','captures');await matching(0);
  await press(page.locator('#pcPatterns button',{hasText:'Missed mate · 1'}));await matching(1);
  await reopen();assert.match(await content('#pcProgress'),/^4 \/ 4 games with moves/);
  console.log('PASS real engine scan, turning-point filter and saved scans');

  await press(page.locator('#pcPlan button',{hasText:'Practice · Synthetic-Alpha · move 2'}));
  await page.waitForSelector('#lessonBoard .sq');
  assert.ok(!await page.evaluate(()=>document.querySelector('#personalCoach').open));
  const why=page.locator('#lessonExplanation button');if(await why.count())await press(why.first());
  for(const c of ['d8','h4'])await press('#lessonBoard [data-coord="'+c+'"]');
  await page.waitForFunction(()=>studyCards()[0]?.tries===1,null,{timeout:45000});
  assert.deepEqual(await page.evaluate(()=>studyCards().map(c=>[c.category,c.move,c.tries,c.hits])),[['mateMissed','b8c6',1,1]]);
  await statsUntouched();
  await reopen();assert.equal(await page.locator('#pcPlan button').count(),0);
  // The rapid list includes a game with no moves, which can never be scanned.
  assert.match(await content('#pcPlan'),/No new drills due/);
  console.log('PASS drill scored by the real engine and scheduled for later');

  for(let i=0;i<2;i++){
   if(i)await reopen();
   await press(page.locator('#pcGames article',{hasText:'Synthetic-Alpha'}).getByRole('button',{name:'Review',exact:true}));
   await page.waitForFunction(()=>reviewReady,null,{timeout:90000});
   assert.deepEqual(await page.evaluate(()=>[gameStates.length,playerSide,importedSource?.white]),[4,'b','Synthetic-Alpha']);
   assert.deepEqual(await kept(),{cards:1,copies:1});
  }
  await statsUntouched();
  console.log('PASS game review reuses one copy and leaves the bot record alone');

  await reopen();await panel();
  const downloading=page.waitForEvent('download');await press('#pcExport');
  const download=await downloading;assert.equal(download.suggestedFilename(),'personal-coach.json');
  const file=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
  assert.deepEqual([file.format,file.user,file.games.length],['cc-public-v1',USER,5]);
  const archived=await rows(),network=calls.length;
  await importFile(file);await status(/^0 new games · 5 total$/);
  assert.deepEqual(await rows(),archived);
  await importFile({...file,user:'other-synthetic'});await status(/^Import failed\. This file is for another player\. Disconnect first\./);
  assert.deepEqual(await rows(),archived);assert.equal(await content('#pcName'),USER+' · 5 games');
  console.log('PASS export, duplicate-free reimport and account mismatch');

  await disconnect();
  assert.deepEqual(await rows(),[]);assert.ok(await page.isHidden('#pcContent'));
  assert.deepEqual(await kept(),{cards:1,copies:1});await statsUntouched();
  await importFile(file);await status(/^5 new games · 5 total$/);
  // Scan totals (misses, decisions) are not part of the file format; turning points are.
  const portable=list=>list.map(g=>({...g,scan:g.scan&&{worst:g.scan.worst}}));
  assert.deepEqual(portable(await rows()),portable(archived));
  assert.match(await content('#pcProgress'),/^4 \/ 4 games with moves/);
  await disconnect();await page.reload();
  await page.waitForFunction(()=>document.querySelector('#personalCoach').open&&document.querySelector('#pcExport').hidden);
  assert.deepEqual(await rows(),[]);assert.equal(await content('#pcName'),'Your Chess.com games');
  assert.equal(await page.inputValue('#pcUser'),'');assert.equal(calls.length,network);
  assert.deepEqual(await kept(),{cards:1,copies:1});await statsUntouched();
  assert.deepEqual(errors,[]);
  console.log('PASS disconnect, restore from file and final disconnect with no page errors');

  // A first-time player: connecting starts analysis by itself and Academy gets the turning point.
  const fresh=await (await browser.newContext({...(safari?devices['iPhone 14']:{viewport:{width:1440,height:900}}),serviceWorkers:'block'}));
  await fresh.route(u=>u.protocol.startsWith('http')&&u.hostname!=='127.0.0.1',route=>route.abort());
  await fresh.route('https://api.chess.com/**',route=>{const part=new URL(route.request().url()).pathname.replace(API,'');
   const body=part==='archives'?{archives:Object.keys(months).sort().map(m=>'https://api.chess.com'+API+m)}:months[part]&&{games:months[part]};
   return route.fulfill({status:body?200:404,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(body||{})});});
  const p2=await fresh.newPage();p2.setDefaultTimeout(10000);p2.on('pageerror',e=>errors.push(e.message));
  await p2.goto(url);await p2.waitForFunction(()=>document.querySelector('#pcExport').hidden);
  await (safari?p2.locator('#pcOpen').tap():p2.locator('#pcOpen').click());await p2.fill('#pcUser',USER);
  await (safari?p2.locator('#pcSync').tap():p2.locator('#pcSync').click());
  await p2.waitForFunction(()=>/^Analysis complete\./.test(document.querySelector('#pcStatus').textContent),null,{timeout:120000});
  assert.deepEqual(await p2.evaluate(()=>studyCards().map(c=>c.move)),['b8c6']);
  const all=p2.locator('#pcPlan button',{hasText:'Practice all in Academy · 1 due'});
  await (safari?all.tap():all.click());
  await p2.waitForFunction(()=>!document.querySelector('#personalCoach').open&&!document.querySelector('#academy').classList.contains('hidden'));
  assert.match(await p2.locator('#studyQueue').textContent(),/Your positions · 1 due/);
  // Home's Today card offers the due position and Start practice opens it in Academy.
  await p2.evaluate(()=>{document.querySelector('#navPlay').click();});
  const today=p2.locator('#todayPlan');await today.waitFor({state:'visible'});
  assert.match(await today.textContent(),/Retry 1 position from your games/);
  const start=today.locator('button',{hasText:'Start practice'});await (safari?start.tap():start.click());
  await p2.waitForFunction(()=>!document.querySelector('#academyPractice').classList.contains('hidden')&&academyState?.reviewPractice);
  console.log('PASS Today card starts practice on the due position');
  assert.deepEqual(errors,[]);
  console.log('PASS connecting analyzes by itself and sends turning points to Academy');
 }finally{await browser?.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
