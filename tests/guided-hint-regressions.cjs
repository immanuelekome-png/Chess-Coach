const assert=require('node:assert/strict');const {run}=require('./core-regressions.cjs');let count=0;
function test(name,fn){fn();count++;console.log('PASS '+name);}
// The fixture's replaceChildren keeps children, so the box text is joined from them.
const explained=()=>run(`(()=>{const e=$('lessonExplanation');return e.children.length?e.children.filter(c=>c.className!=='lesson-count').map(c=>c.textContent).join(' | '):e.textContent})()`);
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
 assert.match(feedback(),/Show move/);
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
console.log(`${count} guided hint regressions passed`);
