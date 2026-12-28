// Opens every Academy lesson in a real browser, plays one wrong and the right move per step,
// and writes every line the coach voice would say to tools/voice/lines.json. Run: node tools/voice/collect-lines.cjs
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const server=require('../../tests/test-server.cjs')();
const out=path.join(__dirname,'lines.json');

const kindOf=text=>/^(Move|Step) \d+ of \d+/.test(text)?'explain'
 :/checkmate!|correct|complete|well done|excellent|great|solved|nice/i.test(text)?'praise'
 :/^(not quite|that move|that promotion|legal move|wrong|try again|incorrect|illegal)/i.test(text)?'wrong'
 :/hint|look for|try /i.test(text)?'hint':'explain';

(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const browser=await chromium.launch();
 try{
  const page=await (await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'})).newPage();
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});await page.locator('#start').waitFor();
  const {lines,reactions,skipped}=await page.evaluate(async()=>{
   // Opening feedback combines a warning and a purpose. Record the reusable sentences once.
   const purposes=Object.values(openingPurposes).flat();
   const seen=new Set([...purposes,...Object.values(openingWarnings),...['pawn','knight','bishop','rook','queen'].map(materialWarning)]),skipped=[];
   window.speak=list=>{for(const t of list)if(!purposes.some(p=>t.endsWith(p)))seen.add(t);};
   const settle=()=>new Promise(ok=>setTimeout(ok,0));
   const SKIP=new Set([MIXED_PRACTICE_TITLE,'Review your mistake']);// random or Stockfish-written text
   for(const [title,summary,example] of Object.values(lessons).flat()){
    if(SKIP.has(title)){skipped.push(title);continue;}
    try{
     openLesson(title,summary,example);await settle();
     for(let guard=0;guard<40&&academyState&&academyState.step<(academyState.line||[]).length;guard++){
      const a=academyState,s=a.states[a.step],want=a.line[a.step],step=a.step;
      const wrong=legal(s).find(m=>uciMove(m)!==want);
      if(wrong){submitLessonMove(a,wrong);await settle();}
      if(academyState!==a)break;
      submitLessonMove(a,lessonMove(a.states[a.step],want));await settle();
      if(academyState.step===step){lessonAdvance(lessonMove(a.states[a.step],want));await settle();}
     }
     // Fixed positions (Pins, study lessons) advance with Next instead of moves.
     for(let guard=0;guard<30&&academyState&&(academyState.pin||academyState.study)&&!academyState.finished;guard++){
      const before=academyState.step;document.getElementById('lessonNext').click();await settle();
      if(academyState.step===before&&!academyState.finished)break;
     }
    }catch(e){skipped.push(title+' ('+e.message+')');}
   }
   return {lines:[...seen],reactions:Object.values(VOICE_REACTIONS).flat(),skipped};
  });
  const rows=new Map();
  for(const text of lines)rows.set(await page.evaluate(t=>voiceId(t),text),{text:text.trim().replace(/\s+/g,' '),kind:kindOf(text)});
  for(const text of reactions)rows.set(await page.evaluate(t=>voiceId(t),text),{text,kind:'reaction'});
  for(const text of require('./practice-lines.cjs').PRACTICE_LINES)rows.set(await page.evaluate(t=>voiceId(t),text),{text,kind:kindOf(text)});
  const list=[...rows].map(([id,r])=>({id,...r})).sort((a,b)=>a.id.localeCompare(b.id));
  // Self-check: every kind is present and every puzzle note was heard.
  for(const kind of ['explain','hint','praise','wrong','reaction'])if(!list.some(r=>r.kind===kind))throw Error('No '+kind+' lines collected');
  const notes=await page.evaluate(()=>Object.values(academyPuzzles).map(p=>p.note));
  const texts=list.map(r=>r.text).join('\n');
  for(const note of notes)if(!texts.includes(note.trim().replace(/\s+/g,' ')))throw Error('Puzzle note never shown: '+note);
  // Fixed-position lessons step through explanations, not moves: every step's heading must be heard.
  const headings=await page.evaluate(()=>[...pinLessonSteps.map(x=>x.title),...Object.values(academyPositions).filter(d=>!d.line.length).flatMap(d=>d.notes.map(n=>n[0]))]);
  for(const h of headings)if(!texts.includes(h.trim().replace(/\s+/g,' ')))throw Error('Study step never shown: '+h);
  fs.writeFileSync(out,JSON.stringify(list,null,1)+'\n');
  console.log(list.length+' lines, '+list.reduce((n,r)=>n+r.text.length,0)+' characters → '+path.relative(process.cwd(),out));
  if(skipped.length)console.log('Skipped: '+skipped.join('; '));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
