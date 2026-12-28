// Coach voice: plays pre-recorded clips (voice/<id>.mp3) for text the coach shows. See tools/voice/README.md.
(()=>{
let ids=null,queue=[],current=null,last=[],waiting=null,generation=0,unlocked=false,enabled=localStorage.getItem('cc-voice')!=='0';
const audio=new Audio();
function voiceId(text){
 let h=0x811c9dc5;for(const b of new TextEncoder().encode(String(text).trim().replace(/\s+/g,' '))){h^=b;h=Math.imul(h,0x01000193)>>>0;}
 return h.toString(16).padStart(8,'0');
}
const voiceSpeaking=()=>current!==null;
const heard={};
function resetLessonVoice(){stopVoice();for(const id of Object.keys(heard))delete heard[id];}
function stopVoice(){generation++;queue=[];waiting=null;current=null;audio.pause();}
function next(){
 current=queue.shift()||null;if(!current)return;
 audio.src='voice/'+current+'.mp3';
 const g=generation;audio.play().catch(()=>{if(g===generation){queue=[];current=null;}});// a stale clip's rejection must not cancel newer lines
}
// A line with game moves in it has no clip of its own: play the recorded sentences inside it instead.
const sentences=t=>String(t).trim().replace(/([.!?…])\s+/g,'$1\n').split(/\n|\s+·\s+/).map(s=>/[.!?…:;]$/.test(s)?s:s+'.');
function clipsFor(line){const id=voiceId(line);return ids.has(id)?[id]:sentences(line).map(voiceId).filter(x=>ids.has(x));}
function speak(lines){
 stopVoice();if(!enabled)return;last=lines;
 if(!ids){waiting=lines;return;}// played when the manifest arrives
 queue=lines.flatMap(clipsFor);next();
}
function setVoiceEnabled(on){enabled=!!on;if(!enabled)stopVoice();try{localStorage.setItem('cc-voice',enabled?'1':'0');}catch{}}
const voiceEnabled=()=>enabled;
const replayVoice=()=>speak(last);
audio.addEventListener('ended',()=>{if(current)next();});
const VOICE_REACTIONS={
 best:['Yes! That is the move.','Beautiful. Exactly what the position wanted.','Oh, I like that a lot!'],
 mistake:['Hmm, careful. That one gives something away.','Not quite. There was something better there.','Oof, that lets your opponent back in.'],
 blunder:['Oh no! That one really hurts.','Ouch! Something just got left hanging.','Wait, wait! That changes everything. Let us look at it.'],
 checkmate:['Checkmate! You did it!','Yes! Checkmate! What a finish!','That is mate! Brilliant work!'],
 win:['You won! Great game.','A win! That was well played.','Victory! I am proud of that one.'],
 loss:['That one got away. We will learn from it.','A tough loss. Let us review what happened.','Not this time. Every loss teaches something.'],
 draw:['A draw. Hard fought on both sides.','Honors even. That was a battle.','A draw. Not bad at all.']
};
function voiceReaction(kind){const lines=VOICE_REACTIONS[kind];if(lines)speak([lines[Math.floor(Math.random()*lines.length)]]);}
if(typeof document!=='undefined'){
 // Speak Academy text in reading order, once per render, whenever the lesson panel changes it.
 // The lesson panel is rebuilt after this script runs, so watch the page and match the three areas by id.
 // Read an area's parts as sentences, skipping the on-screen step counter.
 const spokenText=el=>[...el.childNodes].filter(n=>!n.classList?.contains('lesson-count')).map(n=>n.textContent.trim()).filter(Boolean).map((t,i,all)=>i<all.length-1&&!/[.!?:]$/.test(t)?t+'.':t).join(' ');
 const AREAS=['lessonInstructions','lessonExplanation','lessonFeedback','lessonHint'];let changed=new Set(),pending=false;
 const flush=()=>{pending=false;const lines=[];
  // Redraws repeat the same text on every tap: speak an area only when its text is new.
  for(const id of AREAS){if(!changed.has(id))continue;const el=document.getElementById(id),text=el?spokenText(el):'';if(text&&text!==heard[id])lines.push(text);heard[id]=text;}
  changed=new Set();if(lines.length)globalThis.speak(lines);};
 if(typeof MutationObserver!=='undefined')new MutationObserver(records=>{for(const r of records){const area=(r.target.nodeType===1?r.target:r.target.parentElement)?.closest?.('#'+AREAS.join(',#'));if(area){changed.add(area.id);if(!pending){pending=true;queueMicrotask(flush);}}}}).observe(document.body,{childList:true,characterData:true,subtree:true});
 const box=document.getElementById('voiceEnabled');if(box)box.checked=enabled;
 document.addEventListener('change',e=>{if(e.target?.id==='voiceEnabled')setVoiceEnabled(e.target.checked);});
 document.addEventListener('click',e=>{if(e.target?.closest?.('#lessonReplay'))replayVoice();});
 // iPhone only lets an audio element play later (after Stockfish answers) once a tap has played it; retry until one works.
 const SILENCE='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';
 document.addEventListener('pointerdown',()=>{if(unlocked||current)return;audio.src=SILENCE;audio.play().then(()=>{unlocked=true;},()=>{});},{capture:true});
}
fetch('voice/manifest.json').then(r=>r.ok?r.json():null).then(m=>{if(Array.isArray(m?.ids)){ids=new Set(m.ids);if(waiting)speak(waiting);}}).catch(()=>{});
Object.assign(globalThis,{voiceSpeaking,resetLessonVoice,voiceId,speak,stopVoice,setVoiceEnabled,voiceEnabled,replayVoice,voiceReaction,VOICE_REACTIONS});
// Dependency-free Node regressions define this hook; browsers never do.
if(typeof ccVoiceTestHook==='function')ccVoiceTestHook({voiceId,speak,stopVoice,setVoiceEnabled,voiceEnabled,replayVoice,voiceReaction,VOICE_REACTIONS,state:()=>({queue,current})});
})();
