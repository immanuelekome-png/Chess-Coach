const buildVersion=require('node:fs').readFileSync(require('node:path').join(__dirname,'../sw.js'),'utf8').match(/const BUILD='([^']+)'/)[1];
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root='https://example.test/Chess-Coach/',maps=new Map(),handlers={};let down=false,badPath='',wrongBuild=false,quota=false,skips=0,claims=0,count=0;
const key=x=>typeof x==='string'?x:x.url;
async function network(request){if(down)throw Error('offline');if(typeof request!=='string'&&request.headers?.get('range'))return new Response('as',{status:206});const u=new URL(key(request));if(u.pathname===badPath)return new Response('unavailable',{status:503});if(u.pathname.endsWith('/voice/0fa11bac.mp3'))return new Response('<!doctype html>Not found',{status:200,headers:{'Content-Type':'text/html'}});if(u.pathname.endsWith('.mp3'))return new Response('asset',{status:200,headers:{'Content-Type':'audio/mpeg'}});return new Response(u.pathname.endsWith('/')||u.pathname.endsWith('/index.html')?'<script>const APP_VERSION="'+(wrongBuild?'old':buildVersion)+'";</script>':'asset',{status:200});}
class Cache{constructor(){this.map=new Map();}async match(k){return this.map.get(key(k))?.clone();}async put(k,r){if(quota)throw Error('quota');if(r.status===206)throw TypeError('Partial response is unsupported');this.map.set(key(k),r.clone());}async addAll(requests){const responses=await Promise.all(requests.map(network));if(responses.some(r=>!r.ok))throw Error('download failed');for(let i=0;i<requests.length;i++)await this.put(requests[i],responses[i]);}}
const caches={async open(n){if(!maps.has(n))maps.set(n,new Cache());return maps.get(n);},async keys(){return [...maps.keys()];},async delete(n){return maps.delete(n);}};
const context=vm.createContext({Request,Response,URL,AbortController,setTimeout,clearTimeout,caches,fetch:network,self:{location:{href:root+'sw.js',origin:new URL(root).origin},clients:{async claim(){claims++;}},async skipWaiting(){skips++;},addEventListener(type,handler){handlers[type]=handler;}}});
vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../sw.js'),'utf8'),context);const run=code=>vm.runInContext(code,context);
const event=async(type,data={})=>{let promise;handlers[type]({...data,waitUntil(p){promise=p;}});await promise;};
const test=async(name,fn)=>{await fn();count++;console.log('PASS '+name);};
(async()=>{
 await test('installation stages matching files and waits before activating updates',async()=>{await caches.open('chess-coach-old');await event('install');const status=await run('cacheStatus()');assert.equal(status.ready,true);assert.equal(status.cached,status.total);assert.equal(skips,0);assert.ok(maps.has('chess-coach-old'));assert.ok(!(await caches.keys()).some(k=>k.endsWith('-staging')));});
 await test('offline navigation with query parameters uses the canonical cached page',async()=>{down=true;const r=await run(`servePage(new Request('${root}?test=1'))`);assert.equal(r.status,200);assert.ok((await r.text()).includes(buildVersion));down=false;});
 await test('HTTP failures and mismatched app versions cannot poison the offline page',async()=>{badPath='/Chess-Coach/index.html';const r=await run(`servePage(new Request('${root}index.html'))`);assert.ok((await r.text()).includes(buildVersion));badPath='';wrongBuild=true;const newer=await run(`servePage(new Request('${root}'))`);assert.ok((await newer.text()).includes(buildVersion));wrongBuild=false;});
 await test('runtime asset misses are cached and retry URLs reuse the downloaded asset offline',async()=>{const cache=await caches.open(run('CACHE'));cache.map.delete(root+'pieces/classic-wK.png');await run(`serveAsset(new Request('${root}pieces/classic-wK.png?retry=1'))`);down=true;const r=await run(`serveAsset(new Request('${root}pieces/classic-wK.png'))`);assert.equal(r.status,200);down=false;});
 await test('failed repairs leave the active cache and old page intact',async()=>{badPath='/Chess-Coach/pieces/alpha-wK.png';await assert.rejects(run('cacheAppFiles()'));badPath='';wrongBuild=true;await assert.rejects(run('cacheAppFiles()'));wrongBuild=false;assert.equal((await run('cacheStatus()')).ready,true);assert.ok(!(await caches.keys()).some(k=>k.endsWith('-staging')));});
 await test('cache quota errors do not block valid online responses',async()=>{quota=true;const r=await run(`servePage(new Request('${root}'))`);assert.equal(r.status,200);const cache=await caches.open(run('CACHE'));cache.map.delete(root+'icon.svg');const asset=await run(`serveAsset(new Request('${root}icon.svg'))`);assert.equal(asset.status,200);quota=false;await run('cacheAppFiles()');});
 await test('status messages report readiness and only an explicit message skips waiting',async()=>{let status;await event('message',{data:{type:'CACHE_STATUS'},ports:[{postMessage(x){status=x;}}]});assert.equal(status.ready,true);assert.equal(status.version,buildVersion);await event('message',{data:{type:'SKIP_WAITING'}});assert.equal(skips,1);await event('activate');assert.equal(claims,1);assert.ok(!maps.has('chess-coach-old'));});
 await test('uncached offline startup is explicit and unrelated requests are untouched',async()=>{maps.get(run('CACHE')).map.clear();down=true;const r=await run(`servePage(new Request('${root}'))`);assert.equal(r.status,503);assert.match(await r.text(),/not ready offline/);down=false;for(const request of [new Request('https://other.test/icon.png'),new Request(root+'unknown'),new Request(root+'status.html'),new Request(root+'build.json'),new Request(root,{method:'POST',body:'x'})]){let intercepted=false;handlers.fetch({request,respondWith(){intercepted=true;}});assert.equal(intercepted,false);}});
 await test('coach voice clips are cached on first play, served offline and kept across releases',async()=>{
  const clip=root+'voice/0123abcd.mp3';let routed;handlers.fetch({request:new Request(clip),respondWith(p){routed=p;}});assert.equal((await routed).status,200);
  assert.ok(await (await caches.open(run('VOICE_CACHE'))).match(clip));assert.ok(!run('VOICE_CACHE').startsWith('chess-coach-'));
  down=true;assert.equal((await run(`serveVoice(new Request('${clip}'))`)).status,200);
  assert.equal((await run(`serveVoice(new Request('${root}voice/ffffffff.mp3'))`)).status,504);down=false;
  await event('activate');assert.ok(maps.has(run('VOICE_CACHE')));
 });
 await test('ranged voice requests cache the whole clip and are answered with partial content offline',async()=>{
  const clip=root+'voice/0badc0de.mp3',ranged=new Request(clip,{headers:{Range:'bytes=0-'}});
  const first=await run('serveVoice')(ranged);assert.equal(first.status,206);
  const stored=await (await caches.open(run('VOICE_CACHE'))).match(clip);assert.equal(stored.status,200);assert.equal(await stored.text(),'asset');
  down=true;const part=await run('serveVoice')(new Request(clip,{headers:{Range:'bytes=1-3'}}));
  assert.equal(part.status,206);assert.equal(part.headers.get('Content-Range'),'bytes 1-3/5');assert.equal(await part.text(),'sse');
  const whole=await run('serveVoice')(new Request(clip));assert.equal(whole.status,200);down=false;
 });
 await test('an HTML page answered for a clip is never cached as audio',async()=>{
  const clip=root+'voice/0fa11bac.mp3';await run('serveVoice')(new Request(clip));
  assert.equal(await (await caches.open(run('VOICE_CACHE'))).match(clip),undefined);
 });
 await test('suffix and differently cased byte ranges are answered with partial content',async()=>{
  const clip=root+'voice/0badc0de.mp3';down=true;
  const tail=await run('serveVoice')(new Request(clip,{headers:{Range:'bytes=-2'}}));assert.equal(tail.status,206);assert.equal(tail.headers.get('Content-Range'),'bytes 3-4/5');assert.equal(await tail.text(),'et');
  const cased=await run('serveVoice')(new Request(clip,{headers:{Range:'Bytes=0-1'}}));assert.equal(cased.status,206);assert.equal(await cased.text(),'as');down=false;
 });
 console.log(`${count} offline worker regressions passed`);
})().catch(e=>{console.error(e);process.exitCode=1});
