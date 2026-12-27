// Dependency-free coach voice regressions: voice.js runs in a VM with a fake Audio element.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../voice.js'),'utf8');
const log={played:[],paused:0};let rejectNext=false,held=null;
class FakeAudio{
 constructor(){this.listeners={};FakeAudio.last=this;}
 addEventListener(type,fn){this.listeners[type]=fn;}
 play(){if(held){log.played.push(this.src);return new Promise((ok,no)=>held.push({ok,no}));}if(rejectNext){rejectNext=false;return Promise.reject(Object.assign(Error('blocked'),{name:'NotAllowedError'}));}log.played.push(this.src);return Promise.resolve();}
 pause(){log.paused++;}
 end(){this.listeners.ended?.();}
}
function load({manifest,fetchFails=false,stored=null,document,storageFails=false}={}){
 const storage=new Map(stored?Object.entries(stored):[]);let api,release;
 const manifestReady=new Promise(ok=>release=ok);
 const ctx=vm.createContext({console,Audio:FakeAudio,TextEncoder,Promise,setTimeout,queueMicrotask,
  localStorage:{getItem:k=>storage.has(k)?storage.get(k):null,setItem:(k,v)=>{if(storageFails)throw Error('quota');storage.set(k,String(v));}},
  fetch:async()=>{await manifestReady;if(fetchFails)throw TypeError('offline');return {ok:true,json:async()=>manifest};},
  ccVoiceTestHook:x=>api=x,...(document?{document}:{})});
 vm.runInContext(source,ctx);
 return {api,storage,release};
}
const settle=()=>new Promise(ok=>setTimeout(ok,0));
const reset=()=>{log.played=[];log.paused=0;rejectNext=false;held=null;};
const tests=[];const test=(name,fn)=>tests.push([name,fn]);
let ids;

test('voiceId is FNV-1a over UTF-8 and ignores spacing differences',()=>{
 const {api}=load();ids=id=>api.voiceId(id);
 assert.equal(api.voiceId(''),'811c9dc5');assert.equal(api.voiceId('a'),'e40c292c');
 assert.equal(api.voiceId('  Hello   world '),api.voiceId('Hello world'));
 assert.notEqual(api.voiceId('Fool’s Mate'),api.voiceId("Fool's Mate"));
});
test('speak plays listed lines in order and skips unknown text',async()=>{
 reset();const {api,release}=load({manifest:{ids:[ids('Hello'),ids('Second line')]}});release();await settle();
 api.speak(['Hello','Unknown','Second line']);await settle();
 assert.deepEqual(log.played,['voice/'+ids('Hello')+'.mp3']);
 FakeAudio.last.end();await settle();
 assert.deepEqual(log.played,['voice/'+ids('Hello')+'.mp3','voice/'+ids('Second line')+'.mp3']);
 FakeAudio.last.end();await settle();assert.equal(log.played.length,2);
});
test('a new line stops the current clip and drops the old queue',async()=>{
 reset();const {api,release}=load({manifest:{ids:[ids('Hello'),ids('Second line')]}});release();await settle();
 api.speak(['Hello','Hello']);await settle();api.speak(['Second line']);await settle();
 assert.ok(log.paused>=1);assert.equal(log.played.at(-1),'voice/'+ids('Second line')+'.mp3');
 FakeAudio.last.end();await settle();assert.equal(log.played.length,2);
});
test('switching voice off stops playback, saves the choice and silences later lines',async()=>{
 reset();const {api,storage,release}=load({manifest:{ids:[ids('Hello'),ids('Second line')]}});release();await settle();
 api.speak(['Hello','Second line']);await settle();api.setVoiceEnabled(false);
 assert.ok(log.paused>=1);assert.equal(storage.get('cc-voice'),'0');assert.equal(api.voiceEnabled(),false);
 FakeAudio.last.end();api.speak(['Hello']);await settle();assert.equal(log.played.length,1);
 api.setVoiceEnabled(true);assert.equal(storage.get('cc-voice'),'1');
});
test('a saved off choice is respected at start',async()=>{
 reset();const {api,release}=load({manifest:{ids:[ids('Hello')]},stored:{'cc-voice':'0'}});release();await settle();
 assert.equal(api.voiceEnabled(),false);api.speak(['Hello']);await settle();assert.equal(log.played.length,0);
});
test('a blocked play is ignored without throwing',async()=>{
 reset();const {api,release}=load({manifest:{ids:[ids('Hello'),ids('Second line')]}});release();await settle();
 rejectNext=true;api.speak(['Hello','Second line']);await settle();await settle();
 assert.equal(log.played.length,0);assert.equal(api.state().queue.length,0);
});
test('nothing plays when the manifest cannot load',async()=>{
 reset();
 const broken=load({fetchFails:true});broken.release();await settle();broken.api.speak(['Hello']);await settle();assert.equal(log.played.length,0);
});
test('replay repeats the last spoken lines',async()=>{
 reset();const {api,release}=load({manifest:{ids:[ids('Hello')]}});release();await settle();
 api.speak(['Hello']);await settle();FakeAudio.last.end();api.replayVoice();await settle();
 assert.deepEqual(log.played,['voice/'+ids('Hello')+'.mp3','voice/'+ids('Hello')+'.mp3']);
});

test('voiceReaction speaks one recorded line of the requested kind and ignores unknown kinds',async()=>{
 reset();const {api,release}=load({manifest:{ids:[]}});const all=Object.values(api.VOICE_REACTIONS).flat();
 const loaded=load({manifest:{ids:all.map(ids)}});loaded.release();await settle();
 for(const kind of ['best','mistake','blunder','checkmate','win','loss','draw'])assert.equal(api.VOICE_REACTIONS[kind].length,3,kind);
 assert.ok(all.every(line=>!/[a-h][1-8]/.test(line)),'reaction lines contain no squares');
 loaded.api.voiceReaction('blunder');await settle();
 assert.equal(log.played.length,1);assert.ok(loaded.api.VOICE_REACTIONS.blunder.map(l=>'voice/'+ids(l)+'.mp3').includes(log.played[0]));
 loaded.api.voiceReaction('nonsense');await settle();assert.equal(log.played.length,1);release();
});

test('every collected coach line has a recorded clip listed in the manifest',()=>{
 const lines=JSON.parse(fs.readFileSync(path.join(__dirname,'../tools/voice/lines.json'),'utf8'));
 const listed=new Set(JSON.parse(fs.readFileSync(path.join(__dirname,'../voice/manifest.json'),'utf8')).ids);
 const missing=lines.filter(l=>!listed.has(l.id)||!fs.existsSync(path.join(__dirname,'../voice',l.id+'.mp3')));
 assert.equal(missing.length,0,missing.length+' of '+lines.length+' lines have no clip; run tools/voice/record.py');
 for(const l of lines)assert.equal(ids(l.text),l.id,'collected id matches voiceId: '+l.text);
});

test('a tap plays a silent sound until one succeeds, so later reactions may play on iPhone',async()=>{
 reset();const listeners={};const document={body:{},getElementById:()=>null,addEventListener(type,fn,opts){(listeners[type]??=[]).push([fn,opts]);}};
 const {release}=load({manifest:{ids:[]},document});release();await settle();
 const tap=listeners.pointerdown[0][0];
 rejectNext=true;tap();await settle();assert.equal(log.played.length,0,'blocked attempt');
 tap();await settle();assert.equal(log.played.length,1);assert.match(log.played[0],/^data:audio\/wav;base64,/);
 tap();await settle();assert.equal(log.played.length,1,'no more unlock attempts after one worked');
});
test('a late rejection from an earlier clip does not cancel the newer line',async()=>{
 reset();const {api,release}=load({manifest:{ids:[ids('Hello'),ids('Second line'),ids('Third')]}});release();await settle();
 held=[];api.speak(['Hello']);await settle();api.speak(['Second line','Third']);await settle();
 held[0].no(Object.assign(Error('aborted'),{name:'AbortError'}));await settle();
 assert.equal(api.state().current,ids('Second line'));assert.deepEqual(api.state().queue,[ids('Third')]);
 const paused=log.paused;api.setVoiceEnabled(false);assert.ok(log.paused>paused,'switching off pauses the newer clip');
});
test('a line requested before the manifest loads plays once it arrives and can be replayed',async()=>{
 reset();const {api,release}=load({manifest:{ids:[ids('Hello')]}});api.speak(['Hello']);await settle();assert.equal(log.played.length,0);
 release();await settle();await settle();assert.deepEqual(log.played,['voice/'+ids('Hello')+'.mp3']);
 FakeAudio.last.end();api.replayVoice();await settle();assert.equal(log.played.length,2);
});
test('switching voice off stops playback even when saving the setting fails',async()=>{
 reset();const {api,release}=load({manifest:{ids:[ids('Hello')]},storageFails:true});release();await settle();
 api.speak(['Hello']);await settle();const paused=log.paused;
 assert.doesNotThrow(()=>api.setVoiceEnabled(false));assert.ok(log.paused>paused);assert.equal(api.voiceEnabled(),false);
});

test('a line without its own clip plays the recorded sentences inside it, in order',async()=>{
 reset();const {api,release}=load({manifest:{ids:[ids('Practice your own game.'),ids('You are White.'),ids('Look for checks, captures and threats.')]}});release();await settle();
 api.speak(['Practice your own game · You are White · 0/5 decisions completed.','Your original move was Rc8+. Look for checks, captures and threats.']);await settle();
 assert.equal(log.played.length,1);assert.equal(api.state().current,ids('Practice your own game.'));
 assert.deepEqual(api.state().queue,[ids('You are White.'),ids('Look for checks, captures and threats.')]);
});
test('every fixed Game Review practice sentence is still shown by the app and collected for recording',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),{PRACTICE_LINES}=require('../tools/voice/practice-lines.cjs');
 assert.ok(PRACTICE_LINES.length>=10);
 for(const line of PRACTICE_LINES)assert.ok(html.includes(line.replace(/\.$/,'')),'not in index.html: '+line);
 const collected=new Set(JSON.parse(fs.readFileSync(path.join(__dirname,'../tools/voice/lines.json'),'utf8')).map(l=>l.text));
 for(const line of PRACTICE_LINES)assert.ok(collected.has(line),'not collected: '+line);
});

(async()=>{let count=0;for(const [name,fn] of tests){await fn();count++;console.log('PASS '+name)}console.log(count+' coach voice regressions passed');})().catch(e=>{console.error(e);process.exitCode=1});
