const assert=require('node:assert/strict');const {run}=require('./core-regressions.cjs');let count=0;
function test(name,fn){fn();count++;console.log('PASS '+name);}
// The fixture's replaceChildren keeps children, so the box text is joined from them.
const explained=()=>run(`(()=>{const e=$('lessonExplanation');return e.children.length?e.children.filter(c=>c.className!=='lesson-count').map(c=>c.textContent).join(' | '):e.textContent})()`);
// Drills set plain textContent, which the fixture does not mirror into children.
const drillText=()=>run(`$('lessonExplanation').textContent`);
const hint=()=>run(`$('lessonHint').textContent`),feedback=()=>run(`$('lessonFeedback').textContent`);
const play=u=>run(`submitLessonMove(academyState,lessonMove(academyState.states[academyState.step],'${u}'))`);
const open=t=>run(`openLesson(${JSON.stringify(t)},'','')`);

test('before the first move the box gives a goal hint, never the move or its write-up',()=>{
 open('Opening principles');
 assert.doesNotMatch(explained(),/e4|claims d5/);
 assert.equal(hint(),'Hint: Occupy the centre.');
 assert.doesNotMatch(hint(),/e4/);
});
test('after a move the box explains the move just played and hints the next one',()=>{
 play('e2e4');
 assert.match(explained(),/^1\. e4 — Occupy the centre \| The e-pawn claims d5/);
 assert.equal(hint(),'Hint: Challenge White\'s centre.');
});
test('a wrong move gets the hint, not the answer squares',()=>{
 open('Opening principles');play('a2a3');
 assert.equal(run('academyState.step'),0);
 assert.doesNotMatch(feedback(),/e2|e4/);
 assert.match(feedback(),/centre.*bishop.*queen/);
});
// Button handlers sit past the fixture's cut; Show move calls lessonAdvance, Back steps back and re-renders.
test('Show move plays the move and explains it',()=>{
 open('Opening principles');run(`lessonAdvance(lessonMove(academyState.states[0],academyState.line[0]))`);
 assert.equal(run('academyState.step'),1);
 assert.match(explained(),/^1\. e4 — Occupy the centre/);
 assert.equal(run(`$('lessonNext').textContent`),'Show move →');
});
test('the last move is explained at the end and no hint is left',()=>{
 open('Opening principles');for(const u of ['e2e4','e7e5','g1f3','b8c6','f1c4'])play(u);
 assert.match(explained(),/^3\. Bc4 — The Italian Game/);
 assert.equal(hint(),'');
});
test('a position lesson explains its last move and keeps its closing summary',()=>{
 open('Opposition');
 const notes=run(`academyPositions['Opposition'].notes.map(n=>n[1])`),line=run(`academyPositions['Opposition'].line`);
 assert.doesNotMatch(explained(),/Kd6|Kf5/);
 for(const u of line)play(u);
 assert.match(explained(),new RegExp(notes[line.length-1].slice(0,30).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
 if(notes.length>line.length)assert.match(feedback(),new RegExp(notes[line.length].slice(0,30).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
});
test('Back shows the explanation for the move that is now on the board',()=>{
 open('Opening principles');play('e2e4');play('e7e5');run(`academyState.step--;renderLesson()`);
 assert.equal(run('academyState.step'),1);
 assert.match(explained(),/^1\. e4 — Occupy the centre/);
});
test('no hint in any guided lesson names the square its move lands on',()=>run(`for(const [title,s,e] of Object.values(lessons).flat()){if(title===MIXED_PRACTICE_TITLE||title==='Review your mistake')continue;openLesson(title,s,e);const a=academyState;if(!a.line||a.pin||a.study||a.puzzle||a.drill||a.reviewPractice||a.lab||a.replyLab)continue;for(let i=0;i<a.line.length;i++){if(academyState!==a)break;const h=$('lessonHint').textContent;if(h.includes(a.line[i].slice(2,4)))throw Error(title+' step '+i+': '+h);lessonAdvance(lessonMove(a.states[a.step],a.line[a.step]));}}`));
test('the lesson description does not print the move sequence until the end',()=>{
 run(`openLesson('Opening principles','Summary text.','1.e4 e5 2.Nf3 Nc6 3.Bc4')`);
 assert.doesNotMatch(run(`$('lessonInstructions').textContent`),/1\.e4/);
 for(const u of ['e2e4','e7e5','g1f3','b8c6','f1c4'])play(u);
 assert.match(run(`$('lessonInstructions').textContent`),/1\.e4 e5/);
});
test('a finished lesson ignores further moves',()=>{
 play('e8e7');
 assert.equal(run('academyState.step'),5);
 assert.equal(run('academyState.states.length'),6);
});
const fool='Fool’s Mate — two-move trap';
test('a drill gives a hint, not the move, before each of the learner moves',()=>{
 open(fool);
 assert.doesNotMatch(drillText()+' '+run(`$('lessonInstructions').textContent`)+' '+feedback(),/e5|Qh4|h4/);
 assert.match(hint(),/^Hint: /);assert.doesNotMatch(hint(),/e5/);
 play('e7e5');assert.match(drillText(),/e5/);
 run('drillAutoReply()');assert.equal(run('academyState.step'),2);
 assert.match(hint(),/^Hint: /);assert.doesNotMatch(hint()+drillText(),/h4/);
});
test('a drill offers Show move on the learner turn',()=>{
 assert.equal(run(`$('lessonNext').disabled`),false);
 assert.equal(run(`$('lessonNext').textContent`),'Show move →');
 run('drillAutoReply()');assert.equal(run('academyState.step'),3);
 assert.match(drillText(),/Qh4#/);assert.equal(hint(),'');
});
test('a drill reply after Back replaces the later moves instead of stacking them',()=>{
 open(fool);play('e7e5');run('academyState.step--;renderLesson();drillAutoReply()');
 assert.equal(run('academyState.states.length'),2);
});
test('no explanation of a played move names the move that must come next',()=>run(`for(const [title,s,e] of Object.values(lessons).flat()){if(title===MIXED_PRACTICE_TITLE||title==='Review your mistake')continue;openLesson(title,s,e);const a=academyState;if(!a.line||a.pin||a.study||a.puzzle||a.drill||a.reviewPractice)continue;const notes=a.notes||academyMoveTeaching[title]||[];while(a.step<a.line.length&&academyState===a){if(a.step>0){const m=lessonMove(a.states[a.step],a.line[a.step]),nx=sanMove(a.states[a.step],m).replace(/[+#]/g,''),n=notes[a.step-1]||['',''];if((n[0]+' '+n[1]).includes(nx))throw Error(title+' note '+(a.step-1)+' names '+nx);}lessonAdvance(lessonMove(a.states[a.step],a.line[a.step]));}}`));
test('the lesson summary, which can list the moves, waits until the end',()=>{
 run(`openLesson('London System','White often uses d4, Bf4, e3, Nf3, c3 and Bd3.','')`);
 assert.doesNotMatch(run(`$('lessonInstructions').textContent`),/Bf4/);
 for(const u of run('academyState.line'))play(u);
 assert.match(run(`$('lessonInstructions').textContent`),/Bf4/);
});
test('hints that only describe the move are left out',()=>{
 for(const tag of ['Black responds','White builds','Normal counterplay','The Italian Game','Checkmate','Black must yield the opposition'])assert.equal(run(`lessonHint(${JSON.stringify('1. x — '+tag)})`),'',tag);
 assert.equal(run(`lessonHint('1. e4 — Occupy the centre')`),'Occupy the centre');
 open('Scandinavian — Early queen');assert.equal(hint(),'Hint: Put a pawn in the centre.');play('e2e4');
 assert.equal(hint(),'','Black responds is not a hint');assert.doesNotMatch(explained(),/Move \d|White builds|Black responds/);
});
test('the guided lesson box shows no move counter',()=>{
 open('Opening principles');play('e2e4');
 assert.ok(!run(`$('lessonExplanation').children.some(c=>c.className==='lesson-count')`));
 assert.doesNotMatch(run(`$('lessonExplanation').children.map(c=>c.textContent).join(' ')`),/MOVE \d/);
});
test('a lesson without a hint never points the learner to one',()=>{
 open('Opening principles');play('a2a3');
 assert.doesNotMatch(feedback()+explained()+run(`$('lessonInstructions').textContent`),/hint/i);
});
test('study lessons do not count steps out loud',()=>{
 open('Pins');assert.doesNotMatch(feedback(),/Step \d+ of/);
});
console.log(`${count} guided hint regressions passed`);
