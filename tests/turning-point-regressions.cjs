const {test}=require('node:test'),assert=require('node:assert/strict');
const {run,storage}=require('./core-regressions.cjs');
run(`
closeMobilePanels=()=>{};showAcademy=()=>{};
$('academyPractice').scrollIntoView=()=>{};
$('reviewBoard').scrollIntoView=()=>{};showReviewPosition=()=>{};
$('takeaway').dataset.ready='1';
function syntheticReview(side='w',resultCode=null,plies=8){
 watchMode=false;reviewReady=true;playerSide=side;game=initial();reviewEntries=[];
 const scores=[[-150,150],[-100,240],[-350,600],[0,300]];
 for(const u of ['e2e4','e7e5','g1f3','b8c6','f1c4','g8f6','d2d3','f8c5']){
  const before=game,m=lessonMove(before,u);game=make(before,m);
  const [score,loss]=scores[before.full-1];
  reviewEntries.push({before,m,after:game,whiteBefore:score*(side==='w'?1:-1),whiteScore:(score-loss)*(side==='w'?1:-1),loss:before.turn===side?loss:900});
 }
 importedSource=resultCode?{result:resultCode,plies}:null;
 if(!importedSource)game={...game,resigned:side};
}
function takeawayTitle(){reviewTakeaway();return $('takeaway').children[0]?.textContent||''}
function pressTakeaway(label){$('takeaway').children.find(n=>n.textContent===label).onclick()}
`);
test('White loss highlights the first preventable mistake and retries that exact board',()=>{
 storage.clear();run('syntheticReview()');
 const title=run('takeawayTitle()');
 run("pressTakeaway('Retry my mistake');pressTakeaway('Inspect move')");
 assert.equal(run('fen(academyState.states[0])'),run('fen(initial())'));
 assert.equal(run('reviewIndex'),0);
 assert.match(title,/The game turned here.*move 1 · e4 ·/);assert.doesNotMatch(title,/→/);
 assert.doesNotMatch(title,/centipawn|[+-]\d|\bcp\b/i);
});
test('Black loss reverses White scores and skips earlier small or already bad mistakes',()=>{
 run("syntheticReview('b','1-0');reviewEntries[1].loss=149");
 assert.match(run('takeawayTitle()'),/turned here.*move 2 · Nc6 ·/);
 run("reviewEntries[1].loss=200;reviewEntries[1].whiteBefore=151");
 assert.match(run('takeawayTitle()'),/turned here.*move 2/);
});
test('legacy card keeps its progress when a new turning point is scheduled',()=>{
 storage.clear();run(`syntheticReview();rememberTurningPoint(reviewEntries[4]);const old=studyCards()[0];old.tries=3;old.hits=1;localStorage.setItem(STUDY_KEY,JSON.stringify([old]));reviewTakeaway()`);
 assert.equal(run('studyCards().length'),2);
 assert.equal(run("studyCards().find(c=>c.move==='f1c4').tries"),3);
 assert.equal(run("uciMove(studyEntry(studyCards().find(c=>c.move==='e2e4')).m)"),'e2e4');
 assert.equal(run('uciMove(studyEntry(old).m)'),'f1c4');
});
test('wins, draws, unfinished games and partial imports keep the biggest mistake',()=>{
 for(const args of ["'w','1-0'","'w','1/2-1/2'","'w','*'","'w','0-1',10"]){
  assert.match(run('syntheticReview('+args+');takeawayTitle()'),/biggest mistake.*move 3/);
 }
});
test('no earlier candidate, missing scores or a competitive biggest swing keep the original card',()=>{
 for(const setup of ['reviewEntries[4].whiteBefore=-300','delete reviewEntries[4].whiteBefore','reviewEntries[0].loss=149;reviewEntries[2].whiteBefore=-151']){
  assert.match(run('syntheticReview();'+setup+';takeawayTitle()'),/biggest mistake.*move 3/);
 }
});
for(const [color,side,first,sign] of [['White','w',0,1],['Black','b',1,-1]]){
 test(color+' skips a drop from +900 to +740 and retries the real turning point',()=>{
  storage.clear();
  run(`syntheticReview('${side}');
   Object.assign(reviewEntries[${first}],{whiteBefore:${900*sign},whiteScore:${740*sign},loss:160})`);
  assert.match(run('takeawayTitle()'),/turned here.*move 2/);
  run("pressTakeaway('Retry my mistake');pressTakeaway('Inspect move')");
  assert.equal(run('reviewIndex'),first+2);
  assert.equal(run('fen(academyState.states[0])'),run('fen(reviewEntries['+(first+2)+'].before)'));
 });
 test(color+' accepts +100 after the move but falls back above it or without a score',()=>{
  run(`syntheticReview('${side}');reviewEntries[${first}].loss=0`);
  for(const after of [101,100,null]){
   run(`Object.assign(reviewEntries[${first+2}],{whiteBefore:${300*sign},whiteScore:${after===null?'null':after*sign},loss:${300-(after??100)}})`);
   assert.match(run('takeawayTitle()'),after===100?/turned here.*move 2/:/biggest mistake.*move 3/);
  }
 });
}
