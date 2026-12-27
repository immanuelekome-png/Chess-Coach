// Post-game review as a learner sees it: the mistake to retry first, plain words, engine settings tucked away.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const {run}=require('./core-regressions.cjs');let count=0;
function test(name,fn){fn();count++;console.log('PASS '+name);}
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
test('depth and re-analysis controls live inside the collapsed Advanced analysis section',()=>{
 const adv=html.match(/<details class="review-cache-controls">([\s\S]*?)<\/details>/)[1];
 assert.match(adv,/<summary>Advanced analysis<\/summary>/);
 assert.match(adv,/id="reviewDepth"/);assert.match(adv,/id="reanalyze"/);
});
test('assistance context reads as plain words',()=>{
 const text=run(`reviewSupportCounts=()=>({independent:0,enabled:12,hint:2,unknown:0});reviewSupportText([{}],'w')`);
 assert.doesNotMatch(text,/independent-setting|assistance-enabled|hint-requested/);
 assert.match(text,/2 hints/);
});
test('the turning point names the move and offers Retry my mistake first',()=>{
 const out=run(`(()=>{const box=$('takeaway');box.dataset.ready='1';watchMode=false;reviewReady=true;playerSide='w';importedSource=false;
  rememberTurningPoint=()=>'id1';reviewedPatternCategory=()=>'captures';
  const s=parseAcademyFen('4k3/8/8/8/8/2n5/3P4/4K3 w - - 0 14'),m=legal(s).find(x=>uciMove(x)==='d2d3');
  reviewEntries=[{before:s,m,after:make(s,m),loss:400}];reviewTakeaway();
  return {head:box.children[0].textContent,texts:box.children.map(c=>c.textContent)};})()`);
 assert.match(out.head,/move 14/);assert.match(out.head,/d3/);
 const retry=out.texts.indexOf('Retry my mistake');assert.ok(retry>0&&retry<out.texts.indexOf('Inspect move'),out.texts.join(' | '));
});
test('home shows today\'s plan: up to three due positions, never the whole backlog',()=>{
 const out=run(`(()=>{const now=Date.now(),card=i=>({id:'c'+i,due:now-1000*i,tries:0,hits:0});studyCards=()=>Array.from({length:9},(_,i)=>card(i));renderToday();const box=$('todayPlan');return {hidden:box.hidden,text:box.children.map(c=>c.textContent).join(' | ')};})()`);
 assert.equal(out.hidden,false);assert.match(out.text,/3 positions/);assert.doesNotMatch(out.text,/9/);assert.match(out.text,/Start practice/);
 const none=run(`(()=>{studyCards=()=>[];renderToday();return $('todayPlan').children.map(c=>c.textContent).join(' | ');})()`);
 assert.match(none,/Play a game/);assert.doesNotMatch(none,/Start practice/);
});
console.log(`${count} learner review regressions passed`);
