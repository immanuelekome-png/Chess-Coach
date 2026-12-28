const {test}=require('node:test'),assert=require('node:assert/strict'),{run}=require('./core-regressions.cjs');
function attempt(title,u,fen=''){
 return run(`(()=>{openLesson(${JSON.stringify(title)},'','');const a=academyState;if('${fen}')a.states[0]=parseAcademyFen('${fen}');submitLessonMove(a,lessonMove(a.states[0],'${u}'));return $('lessonFeedback').textContent})()`);
}
test('mate explains check, escape, capture, block and finish',()=>{
 const t='Mate in one';
 assert.match(attempt(t,'f7f5'),/not (give )?check/);
 assert.match(attempt(t,'f7f8','7k/5Q2/8/8/8/8/8/K7 w - - 0 1'),/escape to [gh]7/);
 assert.match(attempt(t,'f7g8'),/capture.*g8/);
 assert.match(attempt(t,'f7f8','7k/5Q2/5nK1/8/8/8/8/8 w - - 0 1'),/block.*g8/);
 const mate=attempt(t,'f7f8');assert.match(mate,/queen.*check.*escape/i);assert.equal(mate.match(/[.!?]/g).length,1);
});
test('guided and drill losses warn without solution squares',()=>{
 for(const t of ['Opening principles','Fool’s Mate — two-move trap']){
 const msg=attempt(t,'d1d4','4k3/8/8/2p5/8/8/8/3QK3 w - - 0 1');
 assert.match(msg,t==='Opening principles'?/take your queen.*centre/:/take your queen.*Look again/);assert.doesNotMatch(msg,/e[2457]/);
 }
 assert.match(attempt('Pawn chains','a2a3'),/not the lesson move/);
});
test('consequence leads and phone preview ends cleanly',()=>{
 const msg=run(`(()=>{const before=parseAcademyFen('4k3/8/8/2p5/8/8/8/3QK3 w - - 0 1'),m=lessonMove(before,'d1d4');return coachingMessage({before,m,after:make(before,m),loss:900,label:'Blunder',afterAnalysis:{best:'c5d4',pv:['c5d4'],cp:900}},2)})()`);
 assert.match(msg,/^Black’s pawn on c5 could take your queen on d4\..*Stockfish depth \d+ estimate\.$/);
 assert.equal(run("coachPreview('One sentence. '+'x'.repeat(110))"),'One sentence.');
});
test('second actual loss prompts once per game',()=>{
 run(`gameStates=[];playerSide='w';currentGameId='synthetic';game=parseAcademyFen('4k3/8/8/2p2p2/3N2B1/8/PP6/4K3 w - - 0 1');
 function pair(a,b){for(const u of [a,b]){const before=game,m=lessonMove(game,u);game=make(game,m);gameStates.push({before,m,after:game})}return lossHabit()}`);
 assert.equal(run("pair('a2a3','c5d4')"),'');
 assert.match(run("pair('b2b3','f5g4')"),/^That is the second piece lost while it was under attack\. Before each move, check what your opponent can take\.$/);
 assert.equal(run('lossHabit()'),'');
 assert.match(run("withLossHabit('Black took your bishop.',gameStates.at(-1).before)"),/^Black took your bishop\. That is the second/);
});
