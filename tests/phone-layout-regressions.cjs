const assert=require('node:assert/strict');
const {run}=require('./core-regressions.cjs');
const html=require('fs').readFileSync(require.resolve('../index.html'),'utf8');
const failures=[];
function check(name,ok){if(!ok)failures.push(name)}
run(`$('academySearch').value='';academyCompleted.add(lessons.openings[0][0]);showAcademy('openings')`);
check('completed mark and next unfinished lesson',run(`$('academyContent').children[0].children[0].textContent.startsWith('✓') && $('academyContent').children[1].children.some(n=>n.textContent==='Recommended next')`));
check('review title independent of close control',html.includes('<strong class="review-title">Game review</strong>'));
check('replay and coordinates share a toolbar',html.includes("lessonToolbar.append($('lessonReplay'),$('academyCoordinates').closest('label'))"));
assert.deepEqual(failures,[]);
console.log('Phone catalogue, review and lesson structure passed');
