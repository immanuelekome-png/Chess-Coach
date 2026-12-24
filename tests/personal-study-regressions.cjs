const assert=require('node:assert/strict');
const {run,ctx,storage}=require('./core-regressions.cjs');
ctx.localStorage.removeItem=k=>storage.delete(k);
let count=0;
function test(name,fn){fn();count++;console.log('PASS '+name)}
run(`
function testCard(){
 let before=initial();for(const u of ['f2f3','e7e5'])before=make(before,lessonMove(before,u));
 const m=lessonMove(before,'g2g4'),after=make(before,m);return {before,m,after,afterAnalysis:{best:'d8h4',mate:1}};
}
const studyTestTime=Date.now()-10*STUDY_DAY;
const testId=rememberTurningPoint(testCard(),studyTestTime);
const examplePack={format:PACK_FORMAT,schema:1,games:[{id:'abc',moves:['e2e4','c7c5'],cursor:1,side:'w',claims:[],name:'My opening',source:{white:'Human',black:'Bot',event:'Game',plies:2,result:'*'}}],lines:[],completed:[[...curriculumTitles()][0]],concepts:[],cards:studyCards()};
`);
test('turning point replay retains the exact opponent reply',()=>assert.equal(run("studyEntry(studyCards()[0]).afterAnalysis.best"),'d8h4'));
test('repeated analysis keeps one position',()=>{run('rememberTurningPoint(testCard())');assert.equal(run('studyCards().length'),1)});
test('early and repeated tries do not count twice',()=>{run('scoreStudyAttempt(testId,true,studyTestTime);scoreStudyAttempt(testId,false,studyTestTime+500)');assert.equal(run('studyCards()[0].tries'),1);assert.equal(run('studyCards()[0].due-studyTestTime'),86400000)});
test('second successful scheduled try waits a week',()=>{run('scoreStudyAttempt(testId,true,studyTestTime+STUDY_DAY)');assert.equal(run('studyCards()[0].due-studyTestTime'),8*86400000)});
test('miss resets to tomorrow',()=>{run('scoreStudyAttempt(testId,false,studyTestTime+8*STUDY_DAY)');assert.equal(run('studyCards()[0].due-studyTestTime'),9*86400000)});
storage.clear();
test('preview makes no writes',()=>{run('planStudyPack(examplePack)');assert.equal(storage.size,0)});
test('malformed pack cannot import',()=>{for(const update of ["p.schema=2","p.games[0].moves[0]='e2e5'","p.cards[0].move='a3a6'","p.games[0].id='__proto__'","p.completed=['unknown']","p.cards[0].due=1e15"])assert.throws(()=>run("(()=>{const p=JSON.parse(JSON.stringify(examplePack));"+update+";planStudyPack(p)})()"));assert.equal(storage.size,0)});
test('quota failure rolls back every completed write',()=>{
 const original=ctx.localStorage.setItem,n=run('planStudyPack(examplePack).writes.size');
 for(let at=0;at<n;at++){
  let calls=0;ctx.localStorage.setItem=(k,v)=>{if(calls++===at)throw Error('quota');original(k,v)};
  assert.throws(()=>run('applyStudyPack(planStudyPack(examplePack))'),/quota/);assert.equal(storage.size,0);
 }
 ctx.localStorage.setItem=original;
});
test('stale preview preserves newer data',()=>{run("const pendingStudy=planStudyPack(examplePack);localStorage.setItem('cc-game:abc','changed')");assert.throws(()=>run('applyStudyPack(pendingStudy)'),/changed/);assert.equal(storage.get('cc-game:abc'),'changed');storage.clear()});
test('transfer replays cursor and redo tail without posting results',()=>{run('applyStudyPack(planStudyPack(examplePack))');const s=JSON.parse(storage.get('cc-game:abc'));assert.equal(s.cursor,1);assert.equal(s.timeline.length,2);assert.ok(s.importedSource);assert.equal(storage.has('cc-result:abc'),false)});
test('importing twice is a no-op',()=>assert.equal(run('planStudyPack(examplePack).writes.size'),0));
test('divergent versions survive an ID collision',()=>{run("examplePack.games[0].moves[1]='e7e5';applyStudyPack(planStudyPack(examplePack))");assert.equal(run('listSavedGames().records.length'),2);assert.equal(run('planStudyPack(examplePack).writes.size'),0)});
test('removal survives repeat review and pack import',()=>{run('dismissStudy(studyCards()[0])');assert.equal(run('rememberTurningPoint(testCard())'),false);assert.equal(run('planStudyPack(examplePack).writes.has(STUDY_KEY)'),false)});
test('large library can be exported in full',()=>{assert.equal(run('packParts({...examplePack,games:Array(210).fill(examplePack.games[0])}).reduce((n,p)=>n+p.games.length,0)'),210)});
console.log(count+' personal study regressions passed');
