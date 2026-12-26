// Coach voice: plays pre-recorded clips (voice/<id>.mp3) for text the coach shows. See tools/voice/README.md.
(()=>{
let ids=null,queue=[],current=null,last=[],enabled=localStorage.getItem('cc-voice')!=='0';
const audio=new Audio();
function voiceId(text){
 let h=0x811c9dc5;for(const b of new TextEncoder().encode(String(text).trim().replace(/\s+/g,' '))){h^=b;h=Math.imul(h,0x01000193)>>>0;}
 return h.toString(16).padStart(8,'0');
}
function stopVoice(){queue=[];if(current){current=null;audio.pause();}}
function next(){
 current=queue.shift()||null;if(!current)return;
 audio.src='voice/'+current+'.mp3';
 audio.play().catch(()=>{queue=[];current=null;});
}
function speak(lines){
 stopVoice();if(!enabled||!ids)return;
 last=lines;queue=lines.map(voiceId).filter(id=>ids.has(id));next();
}
function setVoiceEnabled(on){enabled=!!on;localStorage.setItem('cc-voice',enabled?'1':'0');if(!enabled)stopVoice();}
const voiceEnabled=()=>enabled;
const replayVoice=()=>speak(last);
audio.addEventListener('ended',()=>{if(current)next();});
fetch('voice/manifest.json').then(r=>r.ok?r.json():null).then(m=>{if(Array.isArray(m?.ids))ids=new Set(m.ids);}).catch(()=>{});
Object.assign(globalThis,{voiceId,speak,stopVoice,setVoiceEnabled,voiceEnabled,replayVoice});
// Dependency-free Node regressions define this hook; browsers never do.
if(typeof ccVoiceTestHook==='function')ccVoiceTestHook({voiceId,speak,stopVoice,setVoiceEnabled,voiceEnabled,replayVoice,state:()=>({queue,current})});
})();
