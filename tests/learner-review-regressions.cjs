// Post-game review as a learner sees it: the mistake to retry first, plain words, engine settings tucked away.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const {run}=require('./core-regressions.cjs');let count=0;
let failed=0;function test(name,fn){try{fn();count++;console.log('PASS '+name);}catch(e){failed++;console.log('FAIL '+name+': '+e.message.split('\n')[0]);}}
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
test('depth and re-analysis controls live inside the collapsed Advanced analysis section',()=>{
 const adv=html.match(/<details class="review-cache-controls">([\s\S]*?)<\/details>/)[1];
 assert.match(adv,/<summary>Advanced analysis<\/summary>/);
 assert.match(adv,/id="reviewDepth"/);assert.match(adv,/id="reanalyze"/);
});
test('assistance context reads as plain words',()=>{
 const text=run(`reviewSupportCounts=()=>({independent:0,enabled:12,hint:2,unknown:0});reviewSupportText([{}],'w')`);
 assert.doesNotMatch(text,/independent-setting|assistance-enabled|hint-requested/);
 assert.match(text,/2 hints/);
});
test('the turning point names the move and offers Retry my mistake first',()=>{
 const out=run(`(()=>{const box=$('takeaway');box.dataset.ready='1';watchMode=false;reviewReady=true;playerSide='w';importedSource=false;
  rememberTurningPoint=()=>'id1';reviewedPatternCategory=()=>'captures';
  const s=parseAcademyFen('4k3/8/8/8/8/2n5/3P4/4K3 w - - 0 14'),m=legal(s).find(x=>uciMove(x)==='d2d3');
  reviewEntries=[{before:s,m,after:make(s,m),loss:400}];reviewTakeaway();
  return {head:box.children[0].textContent,texts:box.children.map(c=>c.textContent)};})()`);
 assert.match(out.head,/move 14/);assert.match(out.head,/d3/);
 const retry=out.texts.indexOf('Retry my mistake');assert.ok(retry>0&&retry<out.texts.indexOf('Inspect move'),out.texts.join(' | '));
});
test('home shows today\'s plan: up to three due positions, never the whole backlog',()=>{
 const out=run(`(()=>{const now=Date.now(),card=i=>({id:'c'+i,due:now-1000*i,tries:0,hits:0});studyCards=()=>Array.from({length:9},(_,i)=>card(i));renderToday();const box=$('todayPlan');return {hidden:box.hidden,text:box.children.map(c=>c.textContent).join(' | ')};})()`);
 assert.equal(out.hidden,false);assert.match(out.text,/3 positions/);assert.doesNotMatch(out.text,/9/);assert.match(out.text,/Start practice/);
 assert.equal(run(`(()=>{studyCards=()=>[];renderToday();return $('todayPlan').hidden;})()`),true,'nothing due keeps Start game first');
});
const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
test('no material warning when taking the piece walks into mate',()=>{
 const text=run(`(()=>{let s=parseAcademyFen('${START}');for(const u of ['f2f3','e7e5','g2g4'])s=make(s,lessonMove(s,u));return wrongLessonMove(s,lessonMove(s,'f8a3'),'FALLBACK');})()`);
 assert.equal(text,'FALLBACK');
});
test('guided lesson feedback has no move counter between moves',()=>{
 run(`openLesson('Opening principles','','');submitLessonMove(academyState,lessonMove(academyState.states[0],'e2e4'))`);
 assert.doesNotMatch(run(`$('lessonFeedback').textContent`),/Move \d+ of/);
});
test('the help summary counts every hint request, not just moves with a hint',()=>{
 const text=run(`(()=>{const v=validMoveSupport;validMoveSupport=()=>true;try{return reviewSupportText([{before:{turn:'w'},support:{hints:3}}],'w');}finally{validMoveSupport=v;}})()`);
 assert.match(text,/3 hints/);
});
test('Start practice on a damaged saved card shows a message instead of throwing',()=>{
 run(`studyCards=()=>[{due:0}];renderToday()`);
 assert.doesNotThrow(()=>run(`$('todayPlan').children.find(c=>c.textContent==='Start practice').onclick()`));
});
test('an en passant capture is not described as an already attacked piece',()=>{
 const text=run(`(()=>{const before=parseAcademyFen('4k3/8/8/8/3p4/8/4P3/4K3 w - - 0 1'),m=lessonMove(before,'e2e4'),after=make(before,m);return tacticalExplanation({before,m,after,loss:100,afterAnalysis:{best:'d4e3'}},true);})()`);
 assert.match(text,/take your pawn/);assert.doesNotMatch(text,/already under attack/);
});
console.log(`${count} learner review regressions passed`);if(failed){console.log(failed+' failed');process.exitCode=1;}
