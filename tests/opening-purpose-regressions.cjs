const {test}=require('node:test'),assert=require('node:assert/strict'),{run}=require('./core-regressions.cjs');
function attempt(moves,fen=''){
 return run(`(()=>{openLesson('Opening principles','','');const a=academyState;
 for(const u of ${JSON.stringify(moves)}){if('${fen}')a.states[a.step]=parseAcademyFen('${fen}');
 const m=lessonMove(a.states[a.step],u);if(!m)throw Error('Illegal fixture '+u);submitLessonMove(a,m)}
 return $('lessonFeedback').textContent})()`);
}
test('each guided opening step has a single fixed purpose and stays put on a wrong move',()=>{
 const titles=run('lessons.openings.map(l=>l[0])');
 for(const title of titles){
  run('openLesson('+JSON.stringify(title)+",'','')");
  const line=run('academyState.line');
  for(const [i,u] of line.entries()){
   const purpose=run('openingPurposes[academyState.title]?.[academyState.step]');
   assert.match(purpose,/^[^.!?]+\.$/,title+' '+i);
   const text=run(`(()=>{const a=academyState,s=a.states[a.step];submitLessonMove(a,legal(s).find(m=>uciMove(m)!=='${u}'));return $('lessonFeedback').textContent})()`);
   assert.ok(text.endsWith(purpose),title+' '+i);assert.equal(run('academyState.step'),i);
   assert.ok(text.split('.').length<=3);
   run("submitLessonMove(academyState,lessonMove(academyState.states[academyState.step],'"+u+"'))");
  }
 }
});
test('missing step purpose keeps the generic guided fallback',()=>{
 run('globalThis.savedPurpose=openingPurposes["Opening principles"][0];openingPurposes["Opening principles"][0]=null');
 try{assert.match(attempt(['a2a3']),/not the lesson move.*Show move/)}
 finally{run('openingPurposes["Opening principles"][0]=savedPurpose')}
});
test('wrong knight step explains development and pressure on the central pawn',()=>{
 assert.match(attempt(['e2e4','e7e5','a2a3']),/knight.*attacks.*pawn/i);
});
test('a hanging queen warning leads into the opening purpose',()=>{
 assert.match(attempt(['d1d4'],'4k3/8/8/2p5/8/8/8/3QK3 w - - 0 1'),/^Your opponent can take your queen and win material\. .*centre.*bishop.*queen\.$/);
});
test('a checking reply, fork and blocked bishop are explained first',()=>{
 assert.match(attempt(['e2e4','f7f6']),/^Your opponent can give check\./);
 assert.match(attempt(['a2a3'],'4k3/8/8/4n3/8/8/P7/2Q1K3 w - - 0 1'),/^Your opponent can attack two pieces at once\./);
 assert.match(attempt(['e2e4','e7e5','g1e2']),/^That move blocks your bishop\./);
});

test('moving a pawn or bishop out does not count as blocking itself',()=>{
 assert.doesNotMatch(attempt(['e2e3']),/blocks/);
 assert.doesNotMatch(attempt(['e2e4','e7e5','f1e2']),/blocks/);
 assert.match(attempt(['d1e3'],'4k3/8/8/8/8/8/4P3/3NK3 w - - 0 1'),/^That move blocks a central pawn/);
});
