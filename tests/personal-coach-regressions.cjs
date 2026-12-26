// Dependency-free checks for personal.js: game validation, coach-file import, clock parsing and
// Ask my coach answers. Every player and game is invented. Browser behaviour is covered by personal-browser.cjs.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {run,ctx,storage}=require('./core-regressions.cjs');
storage.clear();
ctx.localStorage.removeItem=k=>storage.delete(k);

// Element methods personal.js uses that the shared fixture lacks.
const patch=o=>Object.assign(o,{prepend(){},add(){},scrollIntoView(){},style:{...o.style,setProperty(){}}});
const {getElementById,createElement}=ctx.document;
ctx.document.getElementById=id=>patch(getElementById(id));
ctx.document.createElement=tag=>patch(createElement(tag));
ctx.document.body={append(){}};ctx.document.addEventListener=()=>{};ctx.document.hidden=false;

// A small IndexedDB stand-in: writes stage inside a transaction and apply on completion unless aborted.
const stores={games:new Map(),meta:new Map()};
const clone=v=>v===undefined?v:JSON.parse(JSON.stringify(v));
const db={onversionchange:null,transaction(){
 const staged={games:new Map(stores.games),meta:new Map(stores.meta)},t={aborted:false,error:null};
 const request=f=>{const r={};queueMicrotask(()=>{r.result=clone(f());r.onsuccess?.()});return r};
 t.objectStore=name=>({get:k=>request(()=>staged[name].get(k)),getAll:()=>request(()=>[...staged[name].values()]),
  put(v,k){staged[name].set(k??v.url,clone(v))},delete(k){staged[name].delete(k)},clear(){staged[name].clear()}});
 t.abort=()=>{t.aborted=true;queueMicrotask(()=>t.onabort?.())};
 setTimeout(()=>{if(t.aborted)return;stores.games=staged.games;stores.meta=staged.meta;t.oncomplete?.()});
 return t;
}};
Object.assign(ctx,{
 location:{origin:'http://127.0.0.1:1',pathname:'/',hash:''},navigator:{onLine:true},
 indexedDB:{open(){const r={};setTimeout(()=>{r.result=db;r.onsuccess()});return r}},
 Option:function(text,value){this.text=text;this.value=value},setInterval(){},
 fetch:async()=>{throw new TypeError('Network disabled in regressions.')},
 ccPersonalTestHook:api=>{ctx.pc=api}
});
const source=fs.readFileSync(path.join(__dirname,'../personal.js'),'utf8');
vm.runInContext(source,ctx);
// Pressed before the archive opens, Connect explains itself instead of doing nothing.
run("pc.sync()");
const earlyStatus=run("document.getElementById('pcStatus').textContent");

const json=s=>JSON.parse(run('JSON.stringify('+s+')'));
const status=()=>run("document.getElementById('pcStatus').textContent");
const ME='pc-unit-synthetic',NOW=Math.floor(Date.now()/1000),DAY=86400;
// Builds a Chess.com-shaped game. Clock comments count down from the start in seconds per ply.
function game(id,o){
 const mine=o.name||'PC-Unit-Synthetic',white=o.side==='w'?mine:o.opponent,black=o.side==='w'?o.opponent:mine;
 const tc=o.tc||'600',base=Number(tc.split('+')[0]),clocks=o.clocks||o.moves.map(()=>base-5);
 const fmt=s=>'0:'+String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
 const headers={Event:'Live Chess',Site:'Chess.com',White:white,Black:black,Result:o.result,ECOUrl:'https://www.chess.com/openings/'+(o.opening||'Kings-Pawn-Opening'),TimeControl:tc,...(o.termination?{Termination:o.termination}:{})};
 const moves=o.moves.map((m,i)=>(i>>1)+1+(i%2?'... ':'. ')+m+(o.noClock?'':' {[%clk '+fmt(clocks[i])+']}'));
 const mineResult=o.code||(o.result==='1/2-1/2'?'agreed':(o.result==='1-0')===(o.side==='w')?'win':'resigned');
 return {url:'https://www.chess.com/game/live/'+id,rules:o.rules||'chess',time_class:o.mode||'rapid',end_time:o.end??NOW-DAY,
  pgn:Object.entries(headers).map(([k,v])=>'['+k+' "'+v+'"]').join('\n')+'\n\n'+[...moves,o.result].join(' ')+'\n',
  white:{username:white,rating:1200,result:o.side==='w'?mineResult:'win'},black:{username:black,rating:1210,result:o.side==='b'?mineResult:'win'},...(o.scan?{scan:o.scan}:{})};
}
const valid=(g,account=ME)=>json('pc.validGame('+JSON.stringify(g)+','+JSON.stringify(account)+')');
const rejects=(g,pattern,account=ME)=>assert.throws(()=>run('pc.validGame('+JSON.stringify(g)+','+JSON.stringify(account)+')'),pattern);
const file=data=>({size:JSON.stringify(data).length,text:async()=>JSON.stringify(data)});
const importFile=async data=>{ctx.coachFile=file(data);await run('pc.sync(coachFile)');return status()};
const ask=q=>json('(()=>{const a=pc.coachAnswer('+JSON.stringify(q)+');return {lines:a.lines,practice:a.practice?.url||null,review:a.review?.url||null,needsScan:a.needsScan}})()');
const said=(q,pattern)=>{const a=ask(q);assert.match(a.lines.join(' '),pattern);return a};

// Black misses 2...Qh4#, so a legal turning point is unambiguous.
const missFen=run("(()=>{let s=initial();for(const u of ['f2f3','e7e5','g2g4'])s=make(s,lessonMove(s,u));return fen(s)})()");
const missScan={worst:{fen:missFen,move:'b8c6',reply:'',category:'mateMissed',number:2,best:'d8h4',loss:1000}};
const drill=game(910000001,{side:'b',opponent:'Synthetic-Alpha',moves:['f3','e5','g4','Nc6'],result:'1-0',opening:'Barnes-Opening',scan:missScan,end:NOW-2*DAY});
const rapid=[
 drill,
 game(910000002,{side:'w',opponent:'Synthetic-Beta',moves:['e4','c5'],result:'1-0',opening:'Sicilian-Defense',end:NOW-3*DAY}),
 game(910000003,{side:'w',opponent:'Synthetic-Gamma',moves:['e4','c5'],result:'0-1',code:'timeout',opening:'Sicilian-Defense',end:NOW-4*DAY,clocks:[300,30]}),
 game(910000004,{side:'b',opponent:'Synthetic-Delta',moves:['f3','e5','g4','Qh4#'],result:'0-1',termination:'PC-Unit-Synthetic won by checkmate',opening:'Barnes-Opening',end:NOW-9*DAY}),
 game(910000005,{side:'w',opponent:'Synthetic-Epsilon',moves:[],result:'1/2-1/2',opening:'Undefined',end:NOW-10*DAY})
];
const coachFile={format:'cc-public-v1',user:ME,games:rapid};

let count=0;const tests=[];
const test=(name,fn)=>tests.push([name,fn]);

test('Connect before the archive opens explains the wait',()=>assert.equal(earlyStatus,'Still opening this device’s archive. Try again in a moment.'));

test('valid games keep side, result, time loss and opening',()=>{
 const w=valid(rapid[1]);
 assert.deepEqual([w.side,w.result,w.timeout,w.opening,w.opponent,w.moves,w.rating,w.mode],['w','win',false,'Sicilian Defense','Synthetic-Beta',2,1200,'rapid']);
 const t=valid(rapid[2]);assert.deepEqual([t.result,t.timeout],['loss',true]);
 const b=valid(drill);assert.deepEqual([b.side,b.result,b.scan.worst.category,b.scan.worst.number],['b','loss','mateMissed',2]);
 assert.equal(valid(rapid[4]).moves,0);
 assert.equal(valid(rapid[4]).result,'draw');
});
test('username matching ignores case on both PGN tags and player records',()=>{
 assert.equal(valid(game(910000010,{side:'w',name:'pc-UNIT-synthetic',opponent:'Synthetic-Zeta',moves:['d4'],result:'1-0'})).side,'w');
});
test('variants, unfinished, foreign and malformed games are rejected',()=>{
 const base={side:'w',opponent:'Synthetic-Eta',moves:['e4'],result:'1-0'};
 rejects(game(910000020,{...base,rules:'chess960'}),/Unsupported game/);
 rejects({...game(910000021,base),url:'https://example.com/game/live/1'},/Unsupported game/);
 rejects({...game(910000022,base),url:'https://www.chess.com/game/live/1"onmouseover'},/Unsupported game/);
 rejects(game(910000023,{...base,end:NOW+DAY}),/Unsupported game/);
 rejects(game(910000024,{...base,mode:'puzzle'}),/Unsupported game/);
 rejects({...game(910000025,base),pgn:'x'.repeat(200001)},/Unsupported game/);
 rejects(game(910000026,{...base,result:'*'}),/Incomplete game or wrong profile/);
 rejects(game(910000027,base),/Incomplete game or wrong profile/,'someone-else-synthetic');
});
test('coach-file scans must match a legal position in that game',()=>{
 const scanned=(worst)=>({...drill,scan:{worst:{...missScan.worst,...worst}}});
 rejects(scanned({fen:run('fen(initial())')}),/Invalid scan/);
 rejects(scanned({best:'a7a1'}),/Invalid scan/);
 rejects(scanned({loss:99}),/Invalid scan/);
 rejects(scanned({category:'unknown'}),/Invalid practice position/);
 assert.equal(valid({...drill,scan:{worst:null}}).scan.worst,null);
});

test('clock parsing counts only the player’s own moves against a tenth of the base time',()=>{
 const four=['e4','e5','Nf3','Nc6'];
 const clock=(o,side='w')=>{const g=valid(game(910000031,{side,opponent:'Synthetic-Theta',result:side==='w'?'1-0':'0-1',moves:four,...o}));return run('pc.lowClock('+JSON.stringify(g)+')')};
 assert.equal(clock({clocks:[590,590,300,590]}),false);
 assert.equal(clock({clocks:[590,590,59,590]}),true);
 assert.equal(clock({clocks:[30,590,30,590]},'b'),false,'White’s low clock is not Black’s');
 assert.equal(clock({clocks:[590,40,590,590]},'b'),true);
 assert.equal(clock({tc:'180+2',clocks:[175,175,17,175]}),true,'increment base is the first number');
 assert.equal(clock({tc:'180+2',clocks:[175,175,18,175]}),false,'exactly a tenth is not below it');
 assert.equal(clock({noClock:true}),null,'no clock comments');
 const g=valid(game(910000032,{side:'w',opponent:'Synthetic-Theta',result:'1-0',moves:four}));
 assert.equal(run('pc.lowClock('+JSON.stringify({...g,pgn:g.pgn.replace('[%clk 0:09:55]','[%clk 0:00:05.3]')})+')'),true,'fractional seconds');
 assert.equal(run('pc.lowClock('+JSON.stringify({...g,pgn:g.pgn.replace(/\[TimeControl "[^"]*"\]\n/,'')})+')'),null,'no time control');
 assert.equal(run('pc.lowClock('+JSON.stringify({...g,moves:3})+')'),null,'clock count must match the moves');
 const blackFirst='[TimeControl "600"]\n[SetUp "1"]\n[FEN "4k3/8/8/8/8/8/4P3/4K3 b - - 0 1"]\n\n1... Kd7 {[%clk 0:00:30]} 2. e4 {[%clk 0:09:50]} *';
 assert.equal(run('pc.lowClock('+JSON.stringify({pgn:blackFirst,moves:2,side:'b'})+')'),true,'a Black-to-move start shifts whose clock is whose');
 assert.equal(run('pc.lowClock('+JSON.stringify({pgn:blackFirst,moves:2,side:'w'})+')'),false);
});

const stored=()=>JSON.stringify([[...stores.games.entries()].sort(),[...stores.meta.entries()]]);
const unscanned={...coachFile,games:coachFile.games.map(({scan,...g})=>g)};
test('a malformed coach file stores nothing',async()=>{
 assert.match(await importFile({...coachFile,format:'other'}),/^Import failed\. Choose a full coach file\. Your saved games are safe/);
 assert.match(await importFile({...coachFile,games:[]}),/Choose a full coach file/);
 assert.match(await importFile({...coachFile,user:'PC-Unit-Synthetic'}),/Enter a valid username/);
 assert.match(await importFile({...coachFile,games:[...rapid,game(910000040,{side:'w',opponent:'Synthetic-Iota',moves:['e4'],result:'1-0',rules:'chess960'})]}),/Unsupported game/);
 assert.equal(stores.games.size,0);assert.equal(stores.meta.size,0);
});
test('a coach file imports every game once',async()=>{
 assert.equal(await importFile(unscanned),'5 new games · 5 total');
 assert.deepEqual(json('pc.view().user'),ME);
 assert.equal(stores.games.size,5);assert.equal(stores.meta.get('owner').user,ME);
 const before=stored();
 assert.equal(await importFile(unscanned),'0 new games · 5 total');
 assert.equal(stored().replace(/"revision":"[^"]+"|"checked":\d+/g,''),before.replace(/"revision":"[^"]+"|"checked":\d+/g,''));
});
test('another player’s file or a changed game cannot overwrite the archive',async()=>{
 const before=stored();
 assert.match(await importFile({...coachFile,user:'other-synthetic'}),/This file is for another player\. Disconnect first\./);
 const changed=game(910000002,{side:'w',opponent:'Synthetic-Beta',moves:['e4','e6'],result:'1-0',opening:'Sicilian-Defense',end:NOW-3*DAY});
 assert.match(await importFile({...coachFile,games:[changed]}),/Game history mismatch/);
 assert.equal(stored(),before);
});
test('a later file adds scans to games already imported without them',async()=>{
 assert.equal(stores.games.get(drill.url).scan,null);
 assert.equal(await importFile(coachFile),'0 new games · 5 total');
 assert.equal(stores.games.get(drill.url).scan.worst.best,'d8h4');
 assert.equal(stores.games.size,5);
});

test('Ask my coach reports time losses and clock data without overclaiming',()=>{
 said('Do I lose on time?',/1 of your 2 rapid losses were on time\. Your clock fell below 10% of its starting time in 0 of 4 games with clock data\./);
 const a=ask('Do I lose on time?');assert.ok(!a.lines.join(' ').includes('Time pressure stands out'));
 assert.equal(a.review,rapid[2].url);
});
test('small opening and color samples are not ranked or compared',()=>{
 said('How are my openings?',/No opening has 5 games yet, so I won’t rank them\. Most played: /);
 said('White or Black?',/White: 3 games · 1W · 1D · 1L · 50% score\. Black: 2 games · 1W · 0D · 1L · 50% score\. I’d want at least 20 games/);
 const named=said('How is my Sicilian?',/Openings matching “sicilian”: 2 games · 1W · 0D · 1L · 50% score\./);
 assert.match(named.lines.join(' '),/fewer than 5 games, too few to judge/);
});
test('king safety counts mates from termination headers and flags a single scan',()=>{
 said('Is my king safe?',/checkmated in 0 of 0 losses and gave checkmate in 1 of 1 win\..*Only 1 game scanned so far\. This is an early look, not a pattern\./);
});
test('scanned Chess.com turning points go straight into Academy practice',()=>{
 const queue=JSON.parse(storage.get('cc-personal-practice-v1')||'[]');
 assert.ok(queue.some(c=>c.fen===missScan.worst.fen&&c.move==='b8c6'),'turning point not queued');
 assert.ok(queue.every(c=>!('loss' in c)),'cards keep only schedule fields');
});
test('mistake and practice answers use the scanned turning point',()=>{
 const a=said('What should I work on?',/Most common turning point: missed mate, in 1 of 1 scanned game\./);
 assert.deepEqual([a.practice,a.review,a.needsScan],[drill.url,drill.url,true]);
 const p=said('Give me a practice position',/before move 2 of your game against Synthetic-Alpha/);
 assert.equal(p.practice,drill.url);
});
test('a removed practice position is not offered again',()=>{
 run("localStorage.setItem(DISMISSED_KEY,JSON.stringify([studyKey(pc.view().games.find(g=>g.scan?.worst).scan.worst)]))");
 const a=said('Give me a practice position',/I have no unused turning points/);
 assert.equal(a.practice,null);
 run("localStorage.removeItem(DISMISSED_KEY)");
});
test('other modes and unrelated questions get plain limits',()=>{
 said('How are my bullet games?',/^There are no bullet games in your archive\.$/);
 said('What is the weather like?',/I can’t answer that from your archive\./);
 said('What changed this week?',/Last 7 days: 3 games.*Prior 7 days: 2 games.*fewer than 5 games, so this isn’t a trend/);
});

(async()=>{
 await new Promise(ok=>setTimeout(ok,10));
 for(const [name,fn] of tests){await fn();count++;console.log('PASS '+name)}
 console.log(count+' personal coach regressions passed');
})().catch(e=>{console.error(e);process.exitCode=1});
