const {test}=require('node:test'),assert=require('node:assert/strict'),{run}=require('./core-regressions.cjs');
const titles=Array.from(run("lessons.challenges.map(l=>l[0]).filter(t=>academyPuzzles[t]?.transfer)"));
function family(type){
 const list=titles.filter(t=>run('academyPuzzles['+JSON.stringify(t)+'].type')===type);
 assert.equal(list.length,6);return list;
}
function open(title){run('openLesson('+JSON.stringify(title)+",'','')")}
run(`
function transferCheck(title){
 const p=academyPuzzles[title],s=parseImportedFen(p.fen),accepted=[],mates=[],forks=[],checks=[];
 if(inCheck(s,s.turn))throw Error('Unexpected starting check: '+title);
 for(const m of legal(s)){
  const a=make(s,m),u=uciMove(m),replies=legal(a);
  if(academyObjective(p,s,a,m))accepted.push(u);
  if(!inCheck(a,a.turn))continue;
  if(!replies.length){mates.push(u);continue;}
  checks.push(u);
  if(p.type!=='fork')continue;
  // Independent of the app objective: every legal defence must leave the same
  // queen or rook available to the checking piece, without a recapture.
  const target=a.b.findIndex(x=>color(x)===a.turn&&/^[qr]$/i.test(x));
  const king=a.b.indexOf(a.turn==='w'?'K':'k');
  if(target<0||!pieceAttacksSquare(a,m.t,king)||!pieceAttacksSquare(a,m.t,target))continue;
  if(replies.every(r=>{
   const b=make(a,r);
   return r.f!==target&&r.t!==m.t&&legal(b).some(c=>c.f===m.t&&c.t===target&&!legal(make(b,c)).some(d=>d.t===target));
  }))forks.push(u);
 }
 return {accepted,mates,forks,checks,answer:p.answer,piece:s.b[sqIndex(p.answer.slice(0,2))].toLowerCase()};
}`);
test('twelve distinct challenge positions alternate sides and hide the solution until played',()=>{
 assert.equal(titles.length,12);
 const seen=new Set();
 for(const [i,t] of titles.entries()){
  open(t);const p=run('academyPuzzles[academyState.title]');
  const key=p.fen.split(' ')[0];assert.ok(!seen.has(key));seen.add(key);
  assert.equal(run('academyState.states[0].turn'),i%2?'b':'w');
  assert.equal(run("$('lessonBoard').children.at(-64).style.order"),i%2?'63':'0');
  const intro=run("['lessonInstructions','lessonExplanation','lessonHint'].map(id=>$(id).textContent).join(' ')");
  assert.ok(intro.includes(p.note));assert.ok(!intro.includes(p.answer.slice(2)));
  assert.ok(!intro.includes(p.explanation));
 }
});
test('four knight forks, one pawn fork and one queen fork each force exactly one safe win',()=>{
 const pieces=[];
 for(const t of family('fork')){
  const r=run('transferCheck('+JSON.stringify(t)+')');pieces.push(r.piece);
  assert.deepEqual([...r.forks],[r.answer],t);assert.deepEqual([...r.accepted],[r.answer],t);assert.equal(r.mates.length,0);
 }
 assert.equal(pieces.sort().join(''),'nnnnpq');
});
test('each mating theme has one legal mate and the decoy check permits a reply',()=>{
 const list=family('mate');
 for(const t of list){
  const r=run('transferCheck('+JSON.stringify(t)+')');
  assert.deepEqual([...r.mates],[r.answer],t);assert.deepEqual([...r.accepted],[r.answer],t);
  if(t===list.at(-1))assert.ok(r.checks.length>0);
 }
});
test('misses schedule a revisit, solving explains the move and preserves the personal queue',()=>{
 assert.equal(titles.length,12);
 for(const t of titles){
  open(t);
  run(`{const a=academyState,s=a.states[0],m=legal(s).find(x=>uciMove(x)!==a.line[0]);submitLessonMove(a,m);submitLessonMove(a,m)}`);
  assert.equal(run('academyState.step'),0);assert.equal(run('readConceptRecord(academyState.title)?.misses'),1);
  run('submitLessonMove(academyState,lessonMove(academyState.states[0],academyState.line[0]))');
  assert.ok(run('academyCompleted.has(academyState.title)&&readConceptRecord(academyState.title).dueAt>Date.now()'));
  assert.ok(run("$('lessonExplanation').textContent===academyPuzzles[academyState.title].explanation"));
  assert.ok(run('openConceptReview(academyState.title)'));assert.equal(run('academyState.step'),0);
 }
 assert.equal(run('studyCards().length'),0);
});
