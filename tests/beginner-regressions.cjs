const {test}=require('node:test'),assert=require('node:assert/strict');
const {run}=require('./core-regressions.cjs');
const open=title=>run(`openLesson(${JSON.stringify(title)},'','')`);
const play=u=>run(`submitLessonMove(academyState,lessonMove(academyState.states[academyState.step],'${u}'))`);
test('guided starts name the moving side and explain switching sides without revealing squares',()=>{
 for(const [title,side] of [['Opposition','Black'],['Forks','Black'],['Opening principles','White']]){
  open(title);
  const intro=run("[$('lessonInstructions').textContent,...$('lessonExplanation').children.map(x=>x.textContent),$('lessonFeedback').textContent].join(' ')");
  assert.match(intro,new RegExp(side+' to move'));assert.match(intro,/both sides/);
  assert.doesNotMatch(intro,/[a-h][1-8]/);assert.equal(intro.match(/Show move/g)?.length,1);
 }
});
test('a safe alternate opening gets a clear retry signal before its purpose',()=>{
 open('Opening principles');play('a2a3');
 assert.match(run("$('lessonFeedback').textContent"),/^Try again.*centre/);
 assert.equal(run('academyState.step'),0);
});
test('opposition teaches the gap between kings on a legal alternative',()=>{
 open('Opposition');play('e6f6');
 assert.match(run("$('lessonFeedback').textContent"),/one square between/);
 assert.doesNotMatch(run("$('lessonFeedback').textContent"),/d6/);
});
test('a solved mate offers a different mating position, never before solving',()=>{
 open('Mate in one');assert.ok(run("$('lessonNext').disabled"));play('f7f8');
 assert.equal(run("$('lessonNext').disabled"),false);
 assert.match(run("$('lessonNext').textContent"),/Next challenge/);
 run('openNextChallenge(academyState)');
 assert.match(run('academyState.title'),/^Mate in one —/);assert.equal(run('academyState.step'),0);
});
test('review names a legal capture and gives a retry question',()=>{
 const detail=run(`(()=>{const before=make(initial(),lessonMove(initial(),'e2e4')),m=lessonMove(before,'d7d5'),after=make(before,m);
 return takeawayDetail({after,afterAnalysis:{best:'e4d5'}},'captures')})()`);
 assert.match(detail,/pawn on e4 can take your pawn on d5/);assert.match(detail,/\?/);
});
test('accuracy has a plain language explanation next to the cards',()=>{
 run('reviewEntries=[];renderReview()');
 assert.match(run("$('reviewSummary').textContent"),/Accuracy.*engine.*rating/);
});
