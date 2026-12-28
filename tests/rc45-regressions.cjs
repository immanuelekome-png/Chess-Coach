const {test}=require('node:test'),assert=require('node:assert/strict');
const {run,ctx}=require('./core-regressions.cjs');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

test('Black drills and mistake retries put a8 at bottom right',()=>{
 for(const lesson of ["Object.keys(academyDrills).find(t=>academyDrills[t].side==='b')","'Review your mistake'"]){
  run("academyPracticeSource=(()=>{const before=parseAcademyFen(academyPositions.Opposition.fen),m=lessonMove(before,'e6d6');return {before,m,after:make(before,m)}})(); $('lessonBoard').replaceChildren();openLesson("+lesson+",'','')");
  assert.equal(run("$('lessonBoard').children[0].style.order"),'63');
 }
});
test('graph labels both advantages, equality and move direction',()=>{
 const labels=run("reviewEntries=[{whiteScore:100},{whiteScore:-100}];renderGraph();$('evalGraph').children.map(n=>n.textContent).join(' ')");
 for(const label of ['White','Black','Equal','Moves'])assert.ok(labels.includes(label),label);
});
test('position change clears an earlier coach answer',()=>{
 run("renderBoardMarks=()=>{};game=parseAcademyFen(academyPositions.Opposition.fen);drawReviewBoard(game);$('pcAnswer').append('old answer');drawReviewBoard(game)");
 assert.equal(run("$('pcAnswer').children.length"),1);
 run("drawReviewBoard(make(game,lessonMove(game,'e6d6')))");
 assert.equal(run("$('pcAnswer').children.length"),0);
});
test('coach cue skips speech that starts during audio unlock',async()=>{
 let tones=0;
 ctx.unlockAudio=async()=>{ctx.voiceSpeaking=()=>true;return {createOscillator(){tones++;throw Error('tone over speech')}}};
 assert.equal(await run("playCue('coach')"),false);
 assert.equal(tones,0);
});
test('reopening repeats instructions but ordinary redraws stay quiet',async()=>{
 let observe;
 const area={id:'lessonInstructions',nodeType:1,closest:()=>area,childNodes:[{textContent:'Play again.'}]};
 const calls=[],voice={Audio:class{pause(){} addEventListener(){}},localStorage:{getItem(){}},fetch:async()=>({ok:false}),queueMicrotask,
 document:{getElementById:id=>id===area.id?area:null,addEventListener(){}},MutationObserver:class{constructor(fn){observe=fn}observe(){}}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../voice.js'),'utf8'),voice);
 voice.speak=lines=>calls.push(...lines);
 ctx.resetLessonVoice=voice.resetLessonVoice;
 for(const reopen of [true,false,true]){
  if(reopen)run("openLesson('Opposition','','')");
  observe([{target:area}]);await Promise.resolve();
 }
 assert.deepEqual(calls,['Play again.','Play again.']);
});
test('Opposition checkpoint gives one plain instruction without counters',()=>{
 assert.match(run('academyCheckpoints.Opposition.question'),/^Choose which king must (step aside|move away) in the starting position\.$/);
});
