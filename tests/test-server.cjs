const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.wasm':'application/wasm','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.css':'text/css','.mp3':'audio/mpeg'};
module.exports=()=>http.createServer((req,res)=>{
  let p;
  try {p=decodeURIComponent(new URL(req.url,'http://localhost').pathname)} catch {res.writeHead(400).end();return}
  const resolved=path.resolve(root,'.'+p,(p.endsWith('/')?'index.html':''));
  if(!(resolved===root||resolved.startsWith(root+path.sep))){res.writeHead(403).end();return}
  fs.readFile(resolved,(err,data)=>{if(err){res.writeHead(404).end('Not found');return}res.writeHead(200,{'Content-Type':mime[path.extname(resolved)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data)});
});
