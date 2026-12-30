// Raise V on every release: the phone then downloads all files together, never a mix.
const V='muscles-10',FILES=['./','index.html','style.css','data.js','logic.js','app.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
const CSS='https://fonts.googleapis.com/css2?family=Rubik:wght@400;600&family=Suez+One&display=swap';
async function fonts(c){ // best effort: without them the system font is used
 const r=await fetch(CSS);if(!r.ok)return;await c.put(CSS,r.clone());
 await Promise.all([...(await r.text()).matchAll(/\/\* (hebrew|latin) \*\/[^}]*url\((.+?)\)/g)].map(m=>c.add(m[2])));
}
addEventListener('install',e=>e.waitUntil(caches.open(V).then(async c=>{await c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})));await fonts(c).catch(()=>{});await skipWaiting()})));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('muscles-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
// The 3D mode is 2 MB, so it is kept only once it has been opened.
const get=async q=>{
 const c=await caches.open(V),old=await c.match(q,{ignoreVary:true});if(old)return old;
 if(!q.url.startsWith(registration.scope+'3d/'))return fetch(q);
 const r=await fetch(q.url,{cache:'reload'});if(r.ok)await c.put(q.url,r.clone()).catch(()=>{});return r;
};
addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(get(e.request))});
