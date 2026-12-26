
(()=>{
'use strict';
const el=id=>document.getElementById(id),delay=()=>new Promise(ok=>setTimeout(ok,0));
const dialog=document.createElement('dialog');
dialog.id='personalCoach';
dialog.innerHTML='<header><div><small>PERSONAL COACH</small><h2 id="pcName">Your Chess.com games</h2></div><button id="pcClose">Close</button></header>'+
'<div id="pcBody"><details id="pcConnect" open><summary>Connect or update</summary><p>Read completed public games by username. This browser checks for new games while open, up to twice daily. No password needed.</p><form id="pcForm"><input id="pcUser" aria-label="Chess.com username" placeholder="Chess.com username" maxlength="50" autocomplete="off" autocapitalize="none" required><button id="pcSync">Connect</button></form>'+
'<p>Have a coach file? Choose it below to load your completed scans, including when the browser blocks direct updates. This adds games for the same username and keeps completed scans.</p><input type="file" id="pcFile" aria-label="Coach file" accept=".json,application/json"><div class="pcRow"><button id="pcDiagnostic">Check this device</button><button id="pcExport">Export coach file</button><button id="pcClear">Disconnect</button></div><p id="pcCheck" role="status"></p><small>Files are unencrypted. Your archive and analysis stay in this browser until you export them. Disconnect removes this archive, keeping drills and saved copies.</small></details>'+
'<p id="pcStatus" role="status"></p><div id="pcContent" hidden><div id="pcTabs" class="pcRow"></div><section id="pcScore"></section><section id="pcPlan"></section>'+
'<section id="pcAsk" aria-labelledby="pcAskTitle"><h3 id="pcAskTitle">Ask my coach</h3><div id="pcPrompts" role="group" aria-label="Suggested questions"></div><form id="pcAskForm"><input id="pcQuestion" aria-label="Ask about your games" placeholder="Ask about your games" maxlength="300" autocomplete="off" enterkeyhint="send" required><button id="pcAskSend">Ask</button></form><div id="pcAnswer" aria-live="polite"></div></section>'+
'<div class="pcRow"><button id="pcAnalyze">Analyze games</button><span id="pcProgress"></span></div><label id="pcAutoLabel"><input type="checkbox" id="pcAuto"> Analyze new games automatically while this screen is open</label><section id="pcPatterns"></section><details><summary>Opening results</summary><div id="pcOpenings"></div></details>'+
'<h3>Game library</h3><input id="pcQuery" aria-label="Find opponent or opening" placeholder="Opponent or opening"><select id="pcTopic" aria-label="Turning point"><option value="">All games</option></select><div id="pcGames"></div><button id="pcMore">More games</button></div></div>';
document.body.append(dialog);
const entry=studyNode('button','♞  Personal coach · Connect Chess.com',open);
entry.id='pcOpen';el('setup').prepend(entry);
const saved=studyNode('button','Personal coach · Chess.com',open);el('savedPanel').prepend(saved);
const connector=location.origin==='http://127.0.0.1:17893'&&location.pathname==='/coach';
const categories={mateMissed:'Missed mate',mateAllowed:'Mate allowed',captures:'Capturing reply',checks:'Checking reply',pawns:'Pawn move',other:'Other'};
for(const [k,v] of Object.entries(categories))el('pcTopic').add(new Option(v,k));
const modes=['rapid','blitz','bullet','daily'];
let user='',games=[],checked=0,mode='rapid',limit=12,db,busy=false,worker=null,running=false,stopScan=null,serial=0;
const say=s=>{el('pcStatus').textContent=s;if(dialog.open&&/failed|first|storage|unavailable/i.test(s))dialog.scrollTop=0;};
const fail=e=>say('Could not finish. '+e.message);
const text=(tag,str)=>studyNode(tag,str);
const button=(str,action)=>studyNode('button',str,()=>Promise.resolve().then(action).catch(fail));
const nameOK=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,50}$/.test(s);
const linkOK=s=>typeof s==='string'&&/^https:\/\/www\.chess\.com\/game\/(daily|live)\/[a-zA-Z0-9-]{1,80}$/.test(s);
const clean=s=>String(s||'').slice(0,120);
function storeRows(rows,meta,clear=false){
 return new Promise((resolve,reject)=>{
  const t=db.transaction(['games','meta'],'readwrite'),g=t.objectStore('games'),m=t.objectStore('meta');
  t.onabort=()=>reject(t.error||Error('Archive changed in another tab. Reload and retry.'));
  const req=m.get('owner');
  req.onsuccess=()=>{
   const old=req.result;
   if((old?.user||'')!==user||old?.revision!==revision){t.abort();return;}
   if(clear){g.clear();m.clear();return;}
   for(const row of rows)g.put(row);
   m.put({...meta,revision:next},'owner');
  };
  const next=newGameId();t.oncomplete=()=>{revision=clear?undefined:next;resolve();};
 });
}
let revision,direct=false;
async function init(){
 db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open('chess-coach-public-games',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('games',{keyPath:'url'});r.result.createObjectStore('meta')};
  r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Close other Chess Coach tabs and reload.'));
  r.onsuccess=()=>resolve(r.result);
 });
 db.onversionchange=()=>db.close();
 await new Promise((resolve,reject)=>{
  const t=db.transaction(['games','meta']),r=t.objectStore('games').getAll(),m=t.objectStore('meta').get('owner');
  t.oncomplete=()=>{games=r.result;user=m.result?.user||'';revision=m.result?.revision;checked=m.result?.checked||0;direct=!!m.result?.direct;resolve()};
  t.onabort=()=>reject(t.error);
 });
 el('pcUser').value=user||prefill;el('pcConnect').open=!user;refresh();
 if(location.hash.startsWith('#coach')||connector)open();
 auto();setInterval(auto,3600000);
}
const prefill=nameOK(location.hash.slice(7))?location.hash.slice(7):'';
function open(){if(!dialog.open)dialog.showModal();refresh();dialog.scrollTop=0;setTimeout(autoScan)} // deferred so a sync due on opening goes first
function lock(flag){
 busy=flag;
 for(const id of ['pcSync','pcClear','pcFile','pcExport','pcAnalyze','pcUser'])el(id).disabled=flag;
 el('pcUser').readOnly=!!user||connector;
}
function validGame(g,account){
 if(!linkOK(g.url)||!modes.includes(g.time_class)||g.rules!=='chess'||!Number.isSafeInteger(g.end_time)||g.end_time<0||g.end_time>Date.now()/1000+3600||typeof g.pgn!=='string'||g.pgn.length>200000)throw Error('Unsupported game.');
 const {headers:h,tokens}=pgnMainline(g.pgn);
 const side=h.White?.toLowerCase()===account?'w':h.Black?.toLowerCase()===account?'b':null;
 const me=side==='w'?g.white:g.black;
 if(!side||me?.username?.toLowerCase()!==account||!['1-0','0-1','1/2-1/2'].includes(h.Result))throw Error('Incomplete game or wrong profile.');
 const parsed=tokens.every(t=>PGN_RESULTS.has(t))?{timeline:[],entries:[],source:{white:h.White,black:h.Black,event:'Chess.com',result:h.Result,plies:0}}:parseImportedPgn(g.pgn);
 const result=h.Result==='1/2-1/2'?'draw':h.Result===(side==='w'?'1-0':'0-1')?'win':'loss';
 const row={url:g.url,mode:g.time_class,side,rating:Number(me.rating)||0,opponent:clean(side==='w'?h.Black:h.White),time:g.end_time*1000,result,timeout:result==='loss'&&me.result==='timeout',opening:clean((h.ECOUrl||g.eco||'').split('/').pop().replace(/-\d+\..*/,'').replaceAll('-',' ')||h.ECO||'Other'),pgn:g.pgn,moves:parsed.timeline.length,scan:null};
 if(g.scan&&row.moves){
  const w=g.scan.worst;
  if(w){
   const e=parsed.entries.find(e=>e.before.turn===side&&fen(e.before)===w.fen&&uciMove(e.m)===w.move);
   if(!e||!lessonMove(e.before,w.best)||!Number.isFinite(w.loss)||w.loss<100)throw Error('Invalid scan.');
   studyEntry(w);
   row.scan={worst:{fen:w.fen,move:w.move,reply:w.reply,category:w.category,number:e.before.full,best:w.best,loss:w.loss}};
  }else row.scan={worst:null};
 }
 return row;
}
function transferable(g){
 const me={username:user,rating:g.rating,result:g.timeout?'timeout':g.result};
 return {url:g.url,rules:'chess',pgn:g.pgn,time_class:g.mode,end_time:g.time/1000,white:g.side==='w'?me:null,black:g.side==='b'?me:null,scan:g.scan};
}
async function get(path){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
 try{
 const r=await fetch('https://api.chess.com/pub/player/'+path,{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
 if(!r.ok)throw Error(r.status===404?'Username not found.':'Chess.com returned '+r.status+'. Try again later.');
 return await r.json();
 }finally{clearTimeout(timer)}
}
async function sync(file,automatic=false){
 if(busy||running)return;
 if(!db){if(!automatic)say('Still opening this device’s archive. Try again in a moment.');return}
 lock(true);let skipped=0,added=0;
 try{
 if(!file&&connector){const response=await fetch('/profile.json',{cache:'no-store'});if(!response.ok)throw Error('Open the Windows launcher again.');file=await response.blob();}
 let data,account=el('pcUser').value.trim().toLowerCase(),months;
 if(file){
  if(file.size>64000000)throw Error('Choose a file below 64 MB.');
  data=JSON.parse(await file.text());
  if(data.format!=='cc-public-v1'||!Array.isArray(data.games)||!data.games.length||data.games.length>25000)throw Error('Choose a full coach file.');
  account=data.user;
 }
 if(!nameOK(account)||account!==account.toLowerCase())throw Error('Enter a valid username.');
 if(user&&account!==user)throw Error('This file is for another player. Disconnect first.');
 const base=account+'/games/';
 say('Checking public games…');
 if(data)months=['file'];
 else{
 const result=await get(base+'archives');
 if(!Array.isArray(result.archives))throw Error('Unexpected archive list.');
 months=result.archives.map(x=>x.slice(-7)).filter(x=>/^\d{4}\/\d\d$/.test(x)).sort().reverse();
 if(automatic&&checked&&direct)months=months.filter((m,i)=>i<2||m>=new Date(checked).toISOString().slice(0,7).replace('-','/'));
 }
 const known=new Map(games.map(g=>[g.url,g])),batch=[];
 for(const m of months){
 say('Checking '+m+' · '+added+' new games');
 const raw=data||await get(base+m);
 if(!Array.isArray(raw.games))throw Error('Missing game list.');
 for(const [i,g] of raw.games.entries()){
  if(i%15===0)await delay();
  const old=known.get(g.url);
  if(old&&(!data||old.scan||!g.scan)){if(data&&old.pgn!==g.pgn)throw Error('Game history mismatch.');continue;}
  let row;
  try{row=validGame(g,account)}catch(e){if(data)throw e;skipped++;continue}
  if(old&&old.pgn!==row.pgn)throw Error('Game history mismatch.');
  known.set(row.url,row);batch.push(row);if(!old)added++;
 }
 if(!data&&batch.length){
  await storeRows(batch,{user:account,checked,direct});user=account;games=[...known.values()];batch.length=0;
 }
 }
 const stamp=Date.now();
 await storeRows(batch,{user:account,checked:stamp,direct:direct||!file});direct=direct||!file;
 user=account;games=[...known.values()];checked=stamp;el('pcUser').value=user;el('pcConnect').open=false;
 say(added+' new games · '+games.length+' total'+(skipped?' · '+skipped+' unsupported or incomplete skipped':''));
 }catch(e){
 say((file?'Import':'Refresh')+' failed. '+(e instanceof TypeError?'Chess.com may be unavailable or blocked by this browser. Use a coach file.':e.message)+' Your saved games are safe. Retry to finish.');
 }finally{el('pcFile').value='';lock(false);refresh();autoScan()}
}
function auto(){
 if(connector&&!document.hidden&&!busy&&!running){sync(null,true);return}
 if(user&&!document.hidden&&navigator.onLine&&Date.now()-checked>=43200000&&!busy&&!running)sync(null,true);
}
async function analyze(){
 if(running){stop();return}
 if(busy)return;
 running=true;const ticket=++serial;
 const stopped=new Promise((_,reject)=>stopScan=()=>reject(Error('Paused. Completed scans are saved.')));
 lock(true);el('pcAnalyze').disabled=false;el('pcAnalyze').textContent='Pause';
 try{
  worker=new Worker('./engine/stockfish.js');
  await Promise.race([initializeAnalysisWorker(worker),stopped]);
  for(const g of games){
   if(ticket!==serial)break;
   if(g.scan||!g.moves)continue;
   const scan=await Promise.race([archiveScan(worker,parseImportedPgn(g.pgn),g.side),stopped]);
   if(ticket!==serial)break;
   await storeRows([{...g,scan}],{user,checked,direct});g.scan=scan;
   progress();if(games.filter(g=>g.scan).length%10===0)paint();
  }
  say(ticket===serial?'Analysis complete. Your practice plan is ready.':'Paused. Completed scans are saved.');
 }catch(e){say(e.message)}
 finally{worker?.terminate();worker=null;stopScan=null;running=false;lock(false);refresh()}
}
function stop(){if(running){serial++;worker?.terminate();stopScan?.()}}


function progress(){
 const n=games.filter(g=>g.scan).length,total=games.filter(g=>g.moves).length;
 el('pcProgress').textContent=n+' / '+total+' games with moves · depth 8';
 el('pcAnalyze').textContent=running?'Pause':n&&n===total?'Analysis complete':n?'Continue analysis':'Analyze newest first';
 el('pcAnalyze').disabled=!running&&(busy||n===total);
}
// Newest turning points join Academy practice on their own, leaving room for game-review positions.
function queueTurningPoints(){
 try{
  const cards=studyCards(),keys=new Set(cards.map(studyKey)),dismissed=new Set(JSON.parse(localStorage.getItem(DISMISSED_KEY)||'[]')),now=Date.now(),add=[];
  for(const g of games){
   if(cards.length+add.length>=30)break;
   const w=g.scan?.worst;if(!w||keys.has(studyKey(w))||dismissed.has(studyKey(w)))continue;
   try{add.push(validStudyCard({...w,tries:0,hits:0,streak:0,updated:now,due:now}));keys.add(studyKey(w))}catch{}
  }
  if(add.length)localStorage.setItem(STUDY_KEY,JSON.stringify([...cards,...add]));
 }catch{}
}
function refresh(){
 games.sort((a,b)=>b.time-a.time);if(user)queueTurningPoints();
 el('pcContent').hidden=!user;el('pcExport').hidden=el('pcClear').hidden=!user;el('pcClear').hidden=!user||connector;
 el('pcUser').readOnly=!!user||connector;el('pcSync').textContent=user?'Refresh':'Connect';
 el('pcName').textContent=user?user+' · '+games.length+' games':'Your Chess.com games';
 entry.textContent='♞  Personal coach · '+(user?user+' · '+games.length+' games':'Connect Chess.com');
 if(!user){el('pcAnswer').replaceChildren();el('pcQuestion').value='';el('pcQuery').value='';el('pcTopic').value='';return;}
 if(!games.some(g=>g.mode===mode)&&games.length)mode=games[0].mode;
 progress();paint();
}
function paint(){
 const list=games.filter(g=>g.mode===mode),scanned=list.filter(g=>g.scan);
 const tabs=el('pcTabs');tabs.replaceChildren();
 for(const m of modes){
 const b=button(m[0].toUpperCase()+m.slice(1),()=>{mode=m;el('pcAnswer').replaceChildren();limit=12;el('pcTopic').value='';el('pcQuery').value='';paint()});
 b.disabled=!games.some(g=>g.mode===m);b.setAttribute('aria-pressed',String(m===mode));tabs.append(b);
 }
 const score=el('pcScore'),losses=count(list,'loss'),timeouts=list.filter(g=>g.timeout).length;
 const week=604800000,now=Date.now(),recent=list.filter(g=>g.time>now-week),previous=list.filter(g=>g.time<=now-week&&g.time>now-2*week);
 score.replaceChildren(text('small','LAST RATING  '+(list[0]?.rating||'—')+'   /   '+list.length+' GAMES'),text('h3',record(list)),text('p',timeouts+' of '+losses+' losses on time'),text('p','Last 7 days · '+record(recent)+'   /   Prior 7 · '+record(previous)));
 const stats=Object.entries(categories).map(([k,label])=>({k,label,entries:scanned.filter(g=>g.scan.worst?.category===k)})).sort((a,b)=>b.entries.length-a.entries.length);
 const patterns=el('pcPatterns');patterns.replaceChildren(text('h3','Turning points · '+scanned.length+' games scanned'));
 for(const t of stats.filter(t=>t.entries.length)){
  const b=button(t.label+' · '+t.entries.length,()=>{el('pcTopic').value=t.k;el('pcQuery').value='';limit=12;library();el('pcTopic').scrollIntoView({block:'center'})});
  b.style.setProperty('--portion',100*t.entries.length/Math.max(1,scanned.length)+'%');patterns.append(b);
 }
 patterns.append(text('small','One estimated loss of at least 100 centipawns per game at most. Categories describe the engine line, not a skill rating. Tap a category to filter.'));
 const plan=el('pcPlan');plan.replaceChildren(text('small','TODAY’S PRACTICE'));
 if(timeouts>=3&&timeouts>losses/3)plan.append(text('p','Time pressure stands out. Try an increment and reserve a few seconds for forcing replies.'));
 let history=[];try{history=studyCards()}catch{}
 const id=g=>studyKey(g.scan.worst),seen=new Set(),available=scanned.filter(g=>g.scan.worst);
 const due=available.filter(g=>history.some(c=>studyKey(c)===id(g)&&c.due<=now));
 const missed=new Set(history.filter(c=>c.tries&&!c.streak).map(c=>c.category));
 const dismissed=new Set(JSON.parse(localStorage.getItem(DISMISSED_KEY)||'[]'));
 const fresh=available.filter(g=>!dismissed.has(id(g))&&!history.some(c=>studyKey(c)===id(g))).sort((a,b)=>Number(missed.has(b.scan.worst.category))-Number(missed.has(a.scan.worst.category)));
 for(const g of [...due,...fresh]){
  const w=g.scan.worst;if(seen.has(w.category))continue;seen.add(w.category);
  plan.append(text('p',tips[w.category]),button((history.some(c=>studyKey(c)===id(g)&&c.tries)?'Revisit':'Practice')+' · '+g.opponent+' · move '+w.number,()=>practice(g)));
  if(seen.size===3)break;
 }
 const dueCount=(()=>{try{return studyCards().filter(c=>c.due<=now).length}catch{return 0}})();
 if(dueCount)plan.append(button('Practice all in Academy · '+dueCount+' due',()=>{stop();dialog.close();el('navAcademy').click();showAcademy('challenges');el('studyQueue')?.scrollIntoView({block:'start'})}));
 if(history.length>=60)plan.append(text('small','Practice queue full. New positions are unscored until you remove a position in Academy.'));
 if(!seen.size)plan.append(text('p',list.some(g=>g.moves&&!g.scan)?'Run analysis to build drills from your games. Keep this screen open.':'No new drills due. Review a game below.'));
 const openings=new Map();for(const g of list){if(!openings.has(g.opening))openings.set(g.opening,[]);openings.get(g.opening).push(g)}
 const panel=el('pcOpenings');panel.replaceChildren();
 for(const [name,a] of [...openings].sort((a,b)=>b[1].length-a[1].length).slice(0,12))panel.append(button(name+' · '+record(a),()=>{el('pcQuery').value=name;el('pcTopic').value='';library()}));
 library();
}
function library(){
 const q=el('pcQuery').value.trim().toLowerCase(),k=el('pcTopic').value;
 const list=games.filter(g=>g.mode===mode&&(!k||g.scan?.worst?.category===k)&&(g.opening+' '+g.opponent).toLowerCase().includes(q));
 const box=el('pcGames');box.replaceChildren(text('small',list.length+' matching games'));
 for(const g of list.slice(0,limit)){
  const row=text('article',''),w=g.scan?.worst;
  row.append(text('strong',g.opponent+' · '+g.result+(g.timeout?' on time':'')),text('p',new Date(g.time).toLocaleDateString()+' · '+(g.side==='w'?'White':'Black')+' · '+g.opening));
  if(w)row.append(button('Practice · '+categories[w.category],()=>practice(g)));
  if(g.moves)row.append(button('Review',()=>review(g)));
  const link=text('a','Original ↗');link.href=g.url;link.target='_blank';link.rel='noreferrer';row.append(link);box.append(row);
 }
 el('pcMore').hidden=list.length<=limit;
}
function practice(g){
 stop();
 const w=g.scan.worst,now=Date.now(),card=validStudyCard({...w,tries:0,hits:0,streak:0,updated:now,due:now});
 const cards=studyCards();
 if(cards.length<60&&!cards.some(c=>studyKey(c)===studyKey(card))&&!JSON.parse(localStorage.getItem(DISMISSED_KEY)||'[]').includes(studyKey(card)))localStorage.setItem(STUDY_KEY,JSON.stringify([...cards,card]));
 dialog.close();beginStudy(studyEntry(card));
}
function review(g){
 stop();
 const p=parseImportedPgn(g.pgn),key='cc-archive-copy:'+g.url;
 let id=localStorage.getItem(key);
 if(!id||!localStorage.getItem('cc-game:'+id)){
  id=newGameId();
  const copy={schema:1,id,version:APP_VERSION,playerSide:g.side,watchMode:false,settings:{name:'Imported game',elo:1000,style:'Balanced',personality:''},controls:{help:'0'},interrupt:false,timeline:p.timeline,cursor:p.timeline.length,drawClaims:[],importedSource:p.source,revision:newGameId(),savedAt:new Date(g.time).toISOString()};
  const raw=JSON.stringify(copy);decodeSavedGame(raw);localStorage.setItem('cc-game:'+id,raw);localStorage.setItem(key,id);
 }
 dialog.close();if(restoreSavedGame(id)){if(redoStates.length)jumpGameHistory(true);startReview();}
}
const tips={captures:'Which piece could your opponent take after your move?',checks:'Find your opponent’s strongest check before you commit.',mateAllowed:'Check your king’s escape squares and every forcing reply.',mateMissed:'Calculate checks before trading pieces. Can the king escape?',pawns:'What will the pawn stop protecting?',other:'Compare two candidate moves and one reply to each.'};
const count=(a,k)=>a.filter(g=>g.result===k).length;
const record=a=>count(a,'win')+'W · '+count(a,'draw')+'D · '+count(a,'loss')+'L';
const plural=(n,s)=>n+' '+s+(n===1?'':'s');
const points=a=>a.length?Math.round(100*(count(a,'win')+count(a,'draw')/2)/a.length):null;
const brief=a=>a.length?plural(a.length,'game')+' · '+record(a)+' · '+points(a)+'% score':'no games';
const words=s=>s.toLowerCase().split(/[^a-z]+/);
const SIDES={w:'White',b:'Black'},WEEK=604800000,MIN_GROUP=5,MIN_SCANS=10,MIN_COLOR=20;
const PHASES=[['moves 1–10',1,10],['moves 11–25',11,25],['move 26 onward',26,Infinity]];
const PROMPTS=['What should I work on?','How are my openings?','Is my king safe?','Do I lose on time?','White or Black?','What changed this week?','When do I slip?','Give me a practice position'];
const TOPICS=[
 ['practice',/\b(practi[cs]e|drills?|puzzles?|train|training|exercises?|examples?)\b/],
 ['week',/\b(week|weeks|weekly|lately|recent|recently|changed?|trend|progress|improving|rating)\b/],
 ['clock',/\b(clock|time|timeouts?|flag|flagged|slow|fast)\b/],
 ['king',/\b(kings?|mate|mates|mated|checkmate|checkmated|checks?)\b/],
 ['opening',/\b(openings?|repertoire|eco)\b/],
 ['phase',/\b(phases?|middlegame|endgames?|early|late|when|stage)\b/],
 ['color',/\b(white|black|colou?rs?)\b/],
 ['mistakes',/\b(mistakes?|blunders?|weak|weakness|weaknesses|work|improve|better|focus|captures?|tactics?|pawns?|lose|losing|why|study|learn)\b/]
];
// Words in opening names that are too common in ordinary questions to identify an opening.
const PLAIN=new Set('opening openings defense defence game games attack variation system white black king kings queen queens pawn pawns knight knights bishop bishops rook rooks center move moves main line open closed with from three four accepted declined other'.split(' '));
function lowClock(g){
 const clocks=[...g.pgn.matchAll(/\[%clk (\d+):(\d\d?):(\d\d?(?:\.\d+)?)\]/g)],base=Number(g.pgn.match(/\[TimeControl "(\d+)(?:\+\d+)?"\]/)?.[1]);
 if(!base||!g.moves||clocks.length!==g.moves)return null;
 const first=/\[FEN "\S+ b /.test(g.pgn)?'b':'w';
 return clocks.some((c,i)=>(i%2===0)===(g.side===first)&&c[1]*3600+c[2]*60+Number(c[3])<base/10);
}
function coachFacts(m){
 const list=games.filter(g=>g.mode===m),scanned=list.filter(g=>g.scan),turns=scanned.filter(g=>g.scan.worst),now=Date.now();
 const recent=list.filter(g=>g.time>now-WEEK),previous=list.filter(g=>g.time<=now-WEEK&&g.time>now-2*WEEK),older=list.find(g=>g.time<=now-WEEK);
 const groups=new Map();
 for(const g of list){if(g.opening==='Other')continue;const k=g.opening+' as '+SIDES[g.side];if(!groups.has(k))groups.set(k,[]);groups.get(k).push(g)}
 const timed=list.map(g=>({g,low:lowClock(g)})).filter(x=>x.low!==null);
 return {mode:m,list,scanned,turns,losses:list.filter(g=>g.result==='loss'),recent,previous,
  change:recent[0]?.rating&&older?.rating?recent[0].rating-older.rating:null,
  openings:[...groups].map(([name,a])=>({name,a})).sort((x,y)=>y.a.length-x.a.length),
  timed:timed.map(x=>x.g),low:timed.filter(x=>x.low).map(x=>x.g),
  categories:Object.keys(categories).map(k=>({k,a:turns.filter(g=>g.scan.worst.category===k)})).filter(c=>c.a.length).sort((x,y)=>y.a.length-x.a.length),
  phases:PHASES.map(([name,from,to])=>({name,a:turns.filter(g=>g.scan.worst.number>=from&&g.scan.worst.number<=to)}))};
}
function coachAnswer(question){
 const q=question.toLowerCase().replace(/['’]/g,''),asked=q.match(/\b(rapid|blitz|bullet)\b|\b(daily) (?:games?|chess)\b/);
 const f=coachFacts(asked?.[1]||asked?.[2]||mode),lines=[],{list,scanned,turns,losses}=f;
 const answer={facts:f,lines,practice:null,review:null,needsScan:false};
 if(!list.length){lines.push('There are no '+f.mode+' games in your archive.');return answer;}
 const dismissed=new Set(JSON.parse(localStorage.getItem(DISMISSED_KEY)||'[]'));
 const examples=(drills,reviews=drills)=>{
  answer.practice=drills.find(g=>g.scan?.worst&&!dismissed.has(studyKey(g.scan.worst)))||null;
  answer.review=reviews.find(g=>g.moves&&g.result==='loss')||reviews.find(g=>g.moves)||null;
 };
 const scanNote=()=>{
  if(scanned.length>=MIN_SCANS)return;
  answer.needsScan=list.some(g=>g.moves&&!g.scan);
  lines.push(scanned.length?'Only '+plural(scanned.length,'game')+' scanned so far. This is an early look, not a pattern.':'No '+f.mode+' games are scanned yet, so I can’t name your turning points.');
 };
 const white=/\bwhite\b/.test(q),black=/\bblack\b/.test(q),side=white===black?null:white?'w':'b';
 const known=new Set(list.flatMap(g=>words(g.opening))),named=[...new Set(words(q))].filter(w=>w.length>3&&!PLAIN.has(w)&&known.has(w));
 const topic=named.length?'named':TOPICS.find(([,test])=>test.test(q))?.[0];
 const top=f.categories[0];
 if(topic==='named'){
  const pool=side?list.filter(g=>g.side===side):list,a=pool.filter(g=>named.every(w=>words(g.opening).includes(w)));
  const suffix=side?' as '+SIDES[side]:'';
  lines.push('Openings matching “'+named.join(' ')+'”'+suffix+': '+brief(a)+'.');
  if(a.length)lines.push('All your '+f.mode+' games'+suffix+': '+points(pool)+'% score.');
  if(a.length<MIN_GROUP)lines.push('That is fewer than '+MIN_GROUP+' games, too few to judge the opening.');
  else lines.push('Results alone don’t show that the opening caused them.');
  examples(a);
 }else if(topic==='opening'){
  const rows=f.openings.filter(o=>!side||o.a[0].side===side),ranked=rows.filter(o=>o.a.length>=MIN_GROUP).sort((x,y)=>points(y.a)-points(x.a)||y.a.length-x.a.length);
  if(!ranked.length){
   lines.push('No opening'+(side?' as '+SIDES[side]:'')+' has '+MIN_GROUP+' games yet, so I won’t rank them.');
   if(rows[0]){lines.push('Most played: '+rows[0].name+', '+brief(rows[0].a)+'.');examples(rows[0].a);}
  }else{
   const best=ranked[0],worst=ranked.at(-1);
   lines.push('Highest score: '+best.name+', '+brief(best.a)+'.');
   if(points(worst.a)<points(best.a))lines.push('Lowest score: '+worst.name+', '+brief(worst.a)+'.');
   lines.push('I only rank openings with at least '+MIN_GROUP+' games. Small groups swing easily, and results alone don’t show that the opening caused them.');
   examples(worst.a);
  }
 }else if(topic==='king'){
  const ended=list.filter(g=>/\[Termination "/.test(g.pgn)),mates=ended.filter(g=>/\[Termination "[^"]*won by checkmate"/.test(g.pgn));
  if(ended.length)lines.push('You were checkmated in '+count(mates,'loss')+' of '+plural(count(ended,'loss'),'loss').replace(/losss$/,'losses')+' and gave checkmate in '+count(mates,'win')+' of '+plural(count(ended,'win'),'win')+'.');
  const kinds=['mateAllowed','mateMissed','checks'],n=k=>turns.filter(g=>g.scan.worst.category===k).length;
  if(scanned.length)lines.push('In '+plural(scanned.length,'scanned game')+', the biggest swing was allowing mate in '+n('mateAllowed')+', missing mate in '+n('mateMissed')+' and a strong checking reply in '+n('checks')+'.');
  scanNote();
  const worst=f.categories.find(c=>kinds.includes(c.k));
  if(worst)lines.push('Try this: '+tips[worst.k]);
  lines.push('This counts mates and checks. It doesn’t rate your king’s position.');
  examples(worst?worst.a:[],mates.filter(g=>g.result==='loss'));
 }else if(topic==='clock'){
  const out=list.filter(g=>g.timeout);
  lines.push(out.length+' of your '+losses.length+' '+f.mode+' losses were on time.');
  if(f.timed.length){
   const rest=f.timed.filter(g=>!f.low.includes(g));
   lines.push('Your clock fell below 10% of its starting time in '+f.low.length+' of '+plural(f.timed.length,'game')+' with clock data.');
   if(f.low.length>=MIN_GROUP&&rest.length>=MIN_GROUP)lines.push('Score in those games: '+points(f.low)+'%. In the others: '+points(rest)+'%.');
  }else lines.push('These games have no usable move-by-move clock data.');
  if(out.length>=3&&out.length>losses.length/3)lines.push('Time pressure stands out. Try an increment and reserve a few seconds for forcing replies.');
  else if(losses.length>=MIN_GROUP)lines.push('Most of these losses were not on time.');
  examples([],out.length?out:f.low);
 }else if(topic==='color'){
  const w=list.filter(g=>g.side==='w'),b=list.filter(g=>g.side==='b'),gap=points(w)-points(b);
  lines.push('White: '+brief(w)+'.','Black: '+brief(b)+'.');
  if(Math.min(w.length,b.length)<MIN_COLOR)lines.push('I’d want at least '+MIN_COLOR+' games with each color before comparing them.');
  else lines.push(Math.abs(gap)<5?'Your scores are close. Neither color stands out.':'You score '+Math.abs(gap)+' points higher as '+(gap>0?'White':'Black')+'. White’s first move gives a small edge in general.');
  examples(side?(side==='w'?w:b):gap>0?b:w);
 }else if(topic==='week'){
  const a=f.recent,b=f.previous;
  lines.push('Last 7 days: '+brief(a)+'.','Prior 7 days: '+brief(b)+'.');
  if(f.change!==null)lines.push('Rating change since the last game before this week: '+(f.change>0?'+':'')+f.change+'.');
  if(a.length)lines.push('Losses on time in the last 7 days: '+a.filter(g=>g.timeout).length+'.');
  if(Math.min(a.length,b.length)<MIN_GROUP)lines.push('One of these weeks has fewer than '+MIN_GROUP+' games, so this isn’t a trend.');
  else lines.push('Two weeks is a short window. Treat this as a snapshot.');
  examples(a);
 }else if(topic==='phase'){
  if(turns.length)lines.push('Biggest swings by move number: '+f.phases.map(p=>p.name+', '+p.a.length).join('; ')+'.');
  scanNote();
  const most=[...f.phases].sort((x,y)=>y.a.length-x.a.length)[0];
  if(turns.length>=MIN_SCANS)lines.push('The largest group is '+most.name+'.');
  if(turns.length)lines.push('Each scanned game counts once at most. Short games never reach the later moves.');
  examples(most.a);
 }else if(topic==='practice'){
  scanNote();
  examples(top?top.a:[]);
  if(!answer.practice)examples(turns);
  answer.review=null;
  const g=answer.practice;
  if(g)lines.push('Try the position before move '+g.scan.worst.number+' of your game against '+g.opponent+'. Turning point: '+categories[g.scan.worst.category].toLowerCase()+'.',tips[g.scan.worst.category]);
  else if(scanned.length)lines.push('I have no unused turning points from your scanned games.');
 }else if(topic==='mistakes'){
  if(top){
   lines.push('Most common turning point: '+categories[top.k].toLowerCase()+', in '+top.a.length+' of '+plural(scanned.length,'scanned game')+'.');
   if(f.categories[1])lines.push('Next: '+categories[f.categories[1].k].toLowerCase()+', in '+f.categories[1].a.length+'.');
   lines.push('Try this: '+tips[top.k]);
  }else if(scanned.length)lines.push('No swing of 100 centipawns or more showed up in your scanned games.');
  scanNote();
  const out=losses.filter(g=>g.timeout).length;
  if(out>=3&&out>losses.length/3)lines.push('The clock matters too: '+out+' of '+losses.length+' losses were on time.');
  examples(top?top.a:[],top?top.a:losses);
 }else lines.push('I can’t answer that from your archive.','Ask about openings, king safety, the clock, White and Black, this week, when mistakes happen, or practice.');
 return answer;
}
function coachContext(f){
 const group=a=>({games:a.length,wins:count(a,'win'),draws:count(a,'draw'),losses:count(a,'loss'),scorePercent:points(a)});
 return {mode:f.mode,all:group(f.list),white:group(f.list.filter(g=>g.side==='w')),black:group(f.list.filter(g=>g.side==='b')),last7Days:group(f.recent),prior7Days:group(f.previous),ratingChange7Days:f.change,
  lossesOnTime:f.losses.filter(g=>g.timeout).length,gamesWithClockData:f.timed.length,gamesBelowTenPercentClock:f.low.length,scannedGames:f.scanned.length,
  turningPoints:Object.fromEntries(f.categories.map(c=>[categories[c.k],c.a.length])),turningPointMoves:Object.fromEntries(f.phases.map(p=>[p.name,p.a.length])),
  openings:f.openings.filter(o=>o.a.length>=MIN_GROUP).slice(0,6).map(o=>({name:o.name,...group(o.a)}))};
}
function localCoach(question,facts){
 const box=text('div',''),note=text('p','');box.id='pcLocal';note.id='pcLocalNote';
 const b=button('Ask local coach',async()=>{
  b.disabled=true;note.textContent='Asking the coach on this computer…';
  try{
   const body=JSON.stringify({question:question.replace(new RegExp('(?<![\\w-])'+user+'(?![\\w-])','gi'),'me'),context:coachContext(facts)});
   if(body.length>5000)throw Error('The question is too long.');
   const r=await fetch('/coach-note',{method:'POST',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(95000)});
   if(!r.ok)throw Error('It returned '+r.status+'.');
   const data=await r.json();
   if(typeof data?.answer!=='string'||!data.answer.trim())throw Error('It sent no answer.');
   note.textContent='Local coach (generated, may be wrong): '+data.answer.trim().slice(0,4000);
  }catch(e){note.textContent='Local coach unavailable. '+(e.name==='TimeoutError'?'It took too long.':e instanceof TypeError||e instanceof SyntaxError?'Check that the launcher is running and supports it.':e.message);}
  finally{b.disabled=false}
 });
 b.id='pcLocalAsk';box.append(b,text('small','Sends your question and summary counts to this computer’s coach.'),note);
 return box;
}
async function leave(action,g){if(running){stop();while(running)await delay();}action(g);}
function ask(raw){
 const question=raw.trim().slice(0,300);if(!question||!user)return;
 const a=coachAnswer(question),f=a.facts,box=el('pcAnswer'),row=text('div','');row.className='pcRow';
 if(a.practice)row.append(button('Practice · '+a.practice.opponent+' · move '+a.practice.scan.worst.number,()=>leave(practice,a.practice)));
 if(a.review)row.append(button('Review · '+a.review.opponent+' · '+a.review.result,()=>leave(review,a.review)));
 if(a.needsScan&&!running)row.append(button('Analyze my games',()=>{if(!running){held=false;return analyze();}}));
 box.replaceChildren(text('h4',question),...a.lines.map(s=>text('p',s)),row,text('small','From your archive: '+f.mode+' · '+plural(f.list.length,'game')+' · '+f.scanned.length+' scanned at depth 8'));
 if(connector)box.append(localCoach(question,f));
 box.scrollIntoView({block:'nearest'});
}
// A manual Pause holds automatic analysis until the user continues or ticks the option again.
let held=false;
function autoScan(){if(el('pcAuto').checked&&!held&&dialog.open&&!document.hidden&&!busy&&!running&&games.some(g=>g.moves&&!g.scan))analyze()}
try{el('pcAuto').checked=localStorage.getItem('cc-coach-auto')!=='0'}catch{}
el('pcAuto').onchange=e=>{
 try{localStorage.setItem('cc-coach-auto',e.target.checked?'1':'0')}catch{say('Storage unavailable. This choice lasts until you reload.')}
 if(e.target.checked){held=false;autoScan()}
};
for(const p of PROMPTS)el('pcPrompts').append(button(p,()=>{el('pcQuestion').value=p;ask(p)}));
el('pcAskForm').onsubmit=e=>{e.preventDefault();try{ask(el('pcQuestion').value)}catch(error){fail(error)}};
el('pcDiagnostic').onclick=async()=>{
 const check=el('pcCheck'),btn=el('pcDiagnostic');btn.disabled=true;check.textContent='Testing storage and Stockfish…';let engine;
 try{
  if(!db)throw Error('Archive storage unavailable.');
  const key='device-check-'+newGameId();
  await new Promise((resolve,reject)=>{
   const t=db.transaction('meta','readwrite'),store=t.objectStore('meta');
   t.oncomplete=()=>resolve();t.onabort=()=>reject(t.error||Error('Archive write failed.'));
   store.put(key,key);const read=store.get(key);read.onsuccess=()=>{if(read.result!==key)t.abort()};store.delete(key);
  });
  engine=new Worker('./engine/stockfish.js');await initializeAnalysisWorker(engine);
  const start=initial(),test=await analyzeWithWorker(engine,start,5);
  if(!lessonMove(start,test.best))throw Error('No legal engine move.');
  check.textContent='Passed · archive read and write · legal Stockfish move · '+games.length+' games on this device.';
 }catch(e){check.textContent='Check failed. '+e.message}
 finally{engine?.terminate();btn.disabled=false}
};
el('pcClose').onclick=()=>dialog.close();dialog.onclose=stop;
el('pcForm').onsubmit=e=>{e.preventDefault();sync()};
el('pcMore').onclick=()=>{limit+=15;library()};
el('pcQuery').oninput=el('pcTopic').onchange=()=>{limit=12;library()};
el('pcFile').onchange=e=>{if(e.target.files[0])sync(e.target.files[0])};
el('pcAnalyze').onclick=()=>{held=running;analyze()};
el('pcExport').onclick=()=>{
 const a=document.createElement('a'),blob=new Blob([JSON.stringify({format:'cc-public-v1',user,games:games.map(transferable)})],{type:'application/json'});
 a.href=URL.createObjectURL(blob);a.download='personal-coach.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
};
el('pcClear').onclick=async()=>{
 if(busy||!user||!confirm('Remove this archive and scans from this browser? Saved copies and Academy progress will remain.'))return;
 try{await storeRows([],{},true);games=[];user='';checked=0;direct=false;el('pcUser').value='';el('pcCheck').textContent='';say('Disconnected.');refresh()}catch(e){fail(e)}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else{auto();autoScan()}});
// Dependency-free Node regressions define this hook; browsers never do.
if(typeof ccPersonalTestHook==='function')ccPersonalTestHook({validGame,lowClock,coachAnswer,sync,view:()=>({user,games,mode})});
init().catch(e=>{lock(true);fail(e)});
})();

async function archiveScan(worker,parsed,side){
 let worst=null,misses=0,decisions=0;
 for(const e of parsed.entries){
  if(e.before.turn!==side)continue;
  decisions++;
  const a=await analyzeWithWorker(worker,e.before,8);
  if(!a.best||a.best===uciMove(e.m))continue;
  const b=await analyzeWithWorker(worker,e.after,8);
  const loss=evaluationLoss(a,b,e.before,e.after);
  if(loss<100)continue;
  misses++;
  if(!worst||loss>worst.loss){
   const category=reviewedPatternCategory({...e,beforeAnalysis:a,afterAnalysis:b});
   worst={loss,category,fen:fen(e.before),move:uciMove(e.m),reply:b.best||'',best:a.best,number:e.before.full};
  }
 }
 return {worst,misses,decisions};
}
