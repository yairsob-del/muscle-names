// node build.mjs app     3d/src.js + three.js -> 3d/app.js
// node build.mjs model   tools/model/*.glb -> 3d/body.bin, 3d/body.json (needs: npx playwright install chromium)
// node build.mjs layers  tools/model/*.glb -> tools/layers.json (needs the same; only if the source model changes)
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(here),what=process.argv[2];
if(what==='app'){
  const {buildSync}=await import('esbuild');
  buildSync({entryPoints:[root+'/3d/src.js'],bundle:true,minify:true,format:'esm',target:'safari16',legalComments:'eof',outfile:root+'/3d/app.js',logLevel:'info',nodePaths:[here+'/node_modules']});
}else if(what==='model'||what==='layers'){
  const {chromium}=await import('playwright'),type={'.js':'text/javascript','.json':'application/json','.wasm':'application/wasm','.glb':'model/gltf-binary'};
  const page='<!doctype html><script type="importmap">{"imports":{"three":"./node_modules/three/build/three.module.js","three/addons/":"./node_modules/three/examples/jsm/"}}</'+'script>';
  const server=http.createServer((q,a)=>{const u=decodeURIComponent(new URL(q.url,'http://x').pathname);if(u==='/tools/'){a.setHeader('content-type','text/html');return a.end(page)}
    const f=path.join(root,u);if(!f.startsWith(root+path.sep))return a.writeHead(403).end();fs.readFile(f,(e,b)=>{a.writeHead(e?404:200,{'content-type':type[path.extname(f)]||'application/octet-stream'});a.end(b)})}).listen(0,'127.0.0.1');
  await new Promise(r=>server.once('listening',r));
  const b=await chromium.launch({headless:true,args:process.platform==='win32'?['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader']});
  try{
    const p=await b.newPage();p.setDefaultTimeout(0);p.on('pageerror',e=>console.error(e.message));await p.goto(`http://127.0.0.1:${server.address().port}/tools/`);
    const o=await p.evaluate(async f=>(await import(f)).default(),what==='model'?'./model.js':'./measure.js');
    if(what==='layers')fs.writeFileSync(here+'/layers.json',JSON.stringify(o));
    else{fs.writeFileSync(root+'/3d/body.bin',Buffer.from(o.bin,'base64'));fs.writeFileSync(root+'/3d/body.json',JSON.stringify(o.json));console.log(JSON.stringify(o.info))}
  }finally{await b.close();server.close()}
}else{console.error('node build.mjs app | model | layers');process.exit(1)}
