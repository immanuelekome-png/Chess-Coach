const {test}=require('node:test'),assert=require('node:assert/strict'),{run}=require('./core-regressions.cjs');
test('phone capture feedback stays true after a reply and teaches a safety check',()=>{
 const peek=run(`(()=>{const before=parseAcademyFen('4k3/8/8/2p5/8/8/8/3QK3 w - - 0 1'),m=lessonMove(before,'d1d4');
 return coachPreview(teachingSections(coachingMessage({before,m,after:make(before,m),loss:900,label:'Blunder',afterAnalysis:{best:'c5d4',pv:['c5d4'],cp:900}},2))[0].text)})()`);
 assert.match(peek,/pawn on c5 could take your queen on d4.*safe\?/);assert.doesNotMatch(peek,/Blunder/);
});
test('opposition starts with the gap rule',()=>{
 run("openLesson('Opposition','','')");assert.match(run("$('lessonExplanation').children[1].textContent"),/one square between/);
});
test('Scandinavian starts with a goal without squares',()=>{
 run("openLesson('Scandinavian — Early queen','','')");assert.equal(run("$('lessonHint').textContent"),'Hint: Put a pawn in the centre.');
});
test('board lead has a visible unit',()=>{
 run("game=parseAcademyFen('7k/8/8/8/8/8/P7/7K w - - 0 1');gameStates=[];playerSide='w';watchMode=false;importedSource=null;updateCaptured()");
 assert.equal(run("$('capturedWhite').children.at(-1).textContent"),'+1 pawn in value');
});
test('review progress hides empty results until ready',()=>{
 run('setReviewBusy(true)');assert.equal(run("$('analysis').dataset.busy"),'true');
 run('setReviewBusy(false)');assert.equal(run("$('analysis').dataset.busy"),'false');
});
test('technical depth belongs in advanced analysis',()=>{
 run('reviewEntries=[];renderReview()');assert.doesNotMatch(run("$('reviewSummary').textContent"),/engine terminal|depth/);
 assert.match(run("$('reviewDepthResult').textContent"),/terminal positions/);
});
test('practice history names the primary review action',()=>{
 run('practiceHistory.length=0;renderPracticeHistory()');assert.match(run("$('reviewPracticeHistory').textContent"),/Retry my mistake/);
});
test('selected opponent is named even when its tile is offscreen',()=>{
 run("cat='skill';chosen=2;showProfiles()");
 assert.match(run("$('selectedOpponent').textContent"),/Intermediate.*Balanced opponent/);
 run("$('profiles').children[0].onclick()");
 assert.match(run("$('selectedOpponent').textContent"),/Beginner.*Learning the basics/);
});
