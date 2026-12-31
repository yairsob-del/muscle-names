// Source of app.js. After a change run node build.mjs app in ../tools, and raise V3 in ../sw.js.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {LIST,DEEP,ATTACH,REGIONS,regionOf} from './muscles.js';
import * as L from './learn.js';
/* global FACTS */
const $=id=>document.getElementById(id),calm=matchMedia('(prefers-reduced-motion:reduce)'),COLORS=['#f7da5e','#90bfea','#a0d47c','#f59ac2'];
const act=n=>DEEP[n]||FACTS[n][0];

/* saved progress: its own key; the 2D game's progress is only read */
const KEY='muscles3d-v1';
let st;try{st=L.parse(localStorage[KEY])}catch{st=L.blank()}
const save=()=>{try{localStorage[KEY]=JSON.stringify(st)}catch{}};
const known=()=>{try{return new Set(Object.keys(JSON.parse(localStorage['muscles-v1']).it).map(id=>id.split('|')[1]).filter(n=>LIST.includes(n)))}catch{return new Set()}};
const today=()=>new Date().toDateString();

/* the body */
let renderer,scene,camera,orbit,see,dirs,parts=[];const centre={};
const flat=(color,more)=>new THREE.MeshStandardMaterial({color,roughness:.7,side:THREE.DoubleSide,...more});
const HI=flat('#ffc233',{emissive:'#6b4300'}),GOOD=flat('#6fdc94',{emissive:'#155c2e'}),GHOST=flat('#9fb2cf',{transparent:true,opacity:.1,depthWrite:false}),PAINT=COLORS.map(c=>flat(c,{emissive:new THREE.Color(c).multiplyScalar(.2)}));
// The marks lie on the bone, and the lighter bone may cover them: draw them as if 8 mm nearer.
const mark=c=>{const m=flat(c,{transparent:true,depthWrite:false,emissive:new THREE.Color(c).multiplyScalar(.6)});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 near8=projectionMatrix*(mvPosition+vec4(0.,0.,.008,0.));gl_Position.z=near8.z/near8.w*gl_Position.w;')};return m},ORIGIN=mark('#ff2d3a'),INSERT=mark('#2f7bff');
async function body(){
  const get=async(u,f)=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);return r[f]()};
  const[j,z]=await Promise.all([get('body.json','json'),get('body.bin','blob')]);
  const raw=await new Response(z.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),pb=j.vertices*6,p0=pb+(4-pb%4)%4;
  const P=new Int16Array(raw,0,j.vertices*3),I=new Uint32Array(raw,p0,j.indices),T=new Uint8Array(raw,p0+j.indices*4,j.vertices);
  see=j.see;dirs=j.dirs;
  for(const g of j.groups){
    const[v,vn]=g.v,geo=new THREE.BufferGeometry(),pos=Float32Array.from(P.subarray(v*3,(v+vn)*3),x=>x/j.scale),[k,n]=g.k.split(':'),x=/^x(\d)/.exec(k);
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setIndex(new THREE.BufferAttribute(vn<65536?Uint16Array.from(I.subarray(g.i[0],g.i[0]+g.i[1])):I.slice(g.i[0],g.i[0]+g.i[1]),1));geo.computeVertexNormals();
    let base;
    if(k==='o')base=ORIGIN;else if(k==='i')base=INSERT;else if(k==='bone')base=flat('#e8dcc4');else if(k==='soft')base=flat('#e6dccb');
    else{
      const c=new Uint8Array(vn*3);for(let i=0;i<vn;i++){const w=T[v+i]/255;c[i*3]=(.68+.22*w)*255;c[i*3+1]=(.23+.6*w)*255;c[i*3+2]=(.2+.52*w)*255}
      geo.setAttribute('color',new THREE.BufferAttribute(c,3,true));
      let h=0;for(const q of g.k)h=(h*31+q.charCodeAt())>>>0;
      base=flat(new THREE.Color().setHSL(h%100/100*.07,.45,.66+h%7*.05).multiplyScalar(1.35),{vertexColors:true}); // neighbours differ a little, so borders show
    }
    for(const side of g.k.endsWith(':mid')?[0]:/^[oi]$/.test(k)?[1]:[1,-1]){
      const mesh=new THREE.Mesh(geo,base);if(side<0)mesh.scale.x=-1;if(k==='o'||k==='i')mesh.renderOrder=9;
      mesh.updateMatrixWorld();mesh.matrixAutoUpdate=false;scene.add(mesh);
      const p={mesh,base,k,side,n:/^[moi]$/.test(k)?n:null,l:k==='m'?see[n].l:k==='soft'?1:x?+x[1]:9};mesh.userData.p=p;parts.push(p);
    }
    if(k==='m'&&!centre[n])centre[n]=geo.boundingBox?null:(geo.computeBoundingBox(),geo.boundingBox.getCenter(new THREE.Vector3()).toArray());
  }
}
let queued;const draw=()=>{queued||=requestAnimationFrame(()=>{queued=0;renderer.render(scene,camera)})};
// peel: layers already taken off. paint: Map(name -> material). side: 1 left, -1 right, 0 both
let look={};
function dress(o){
  look={peel:0,paint:new Map(),side:0,ghost:false,marks:null,hidden:new Set(),...o};
  for(const p of parts){
    const on=p.k==='m'&&look.paint.has(p.n)&&(!look.side||!p.side||p.side===look.side);
    p.mesh.visible=p.k==='bone'||(p.k==='o'||p.k==='i'?look.marks===p.n:!look.marks&&(on||p.l>look.peel&&!look.hidden.has(p.n)));
    p.mesh.material=on?look.paint.get(p.n):look.ghost&&p.k!=='bone'?GHOST:p.base;
  }
  draw();
}
const box=(names,side,kinds='m')=>{const b=new THREE.Box3();for(const p of parts)if(names.includes(p.n)&&kinds.includes(p.k)&&(!side||!p.side||p.side===side))b.expandByObject(p.mesh);return b};
const HOME=[[0,.05,1],[0,.88,0],.97];
let flight;
function fly(dir,to,half,ms=450){
  cancelAnimationFrame(flight);
  const dist=half/Math.tan(camera.fov*Math.PI/360)/Math.min(1,camera.aspect*(half>.9?1.8:1.1)),a=orbit.target.clone(),b=new THREE.Vector3(...to),t0=performance.now(),m=THREE.MathUtils.lerp;
  const s0=new THREE.Spherical().setFromVector3(camera.position.clone().sub(a)),s1=new THREE.Spherical().setFromVector3(new THREE.Vector3(...dir).setLength(dist));
  while(s1.theta-s0.theta>Math.PI)s1.theta-=2*Math.PI;while(s1.theta-s0.theta<-Math.PI)s1.theta+=2*Math.PI;
  if(calm.matches)ms=1;
  (function go(){const t=Math.min(1,(performance.now()-t0)/ms),e=1-(1-t)**3;orbit.target.lerpVectors(a,b,e);
    camera.position.setFromSpherical(new THREE.Spherical(m(s0.radius,s1.radius,e),m(s0.phi,s1.phi,e),m(s0.theta,s1.theta,e))).add(orbit.target);orbit.update();draw();if(t<1)flight=requestAnimationFrame(go)})();
}
function frame(names,side,dir,wide=1,kinds='m'){const b=box(names,side,kinds),s=b.getSize(new THREE.Vector3()).length();fly(dir,b.getCenter(new THREE.Vector3()).toArray(),Math.max(.1,s*.55*wide))}
const facing=(i,side)=>{const[x,y,z]=dirs[i],a=(Math.random()-.5)*.3;const X=x*Math.cos(a)+z*Math.sin(a),Z=z*Math.cos(a)-x*Math.sin(a);return[X*(side||1),y,Z]};

/* a tap, not a drag. A finger is wide: `want` also wins within 10 px */
let tap=null,down;const ray=new THREE.Raycaster();
function under(e,only){
  const r=$('c').getBoundingClientRect(),list=parts.filter(p=>p.mesh.visible&&p.mesh.material!==GHOST).map(p=>p.mesh);
  const hit=(dx,dy)=>{ray.setFromCamera({x:(e.clientX+dx-r.left)/r.width*2-1,y:1-(e.clientY+dy-r.top)/r.height*2},camera);const p=ray.intersectObjects(list,false)[0]?.object.userData.p;return p&&p.k!=='bone'?p:null};
  const first=hit(0,0);if(!only||first&&only(first))return first;
  for(const[x,y]of[[10,0],[-10,0],[0,10],[0,-10]]){const p=hit(x,y);if(p&&only(p))return p}
  return first;
}
function wire(){
  $('c').addEventListener('pointerdown',e=>{down=down&&!e.isPrimary?null:[e.clientX,e.clientY]});
  $('c').addEventListener('pointerup',e=>{if(down&&e.isPrimary&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<8)tap?.(e);if(e.isPrimary)down=null});
  orbit.addEventListener('start',()=>cancelAnimationFrame(flight));
  orbit.addEventListener('change',()=>{const d=camera.position.clone().sub(orbit.target).normalize();$('stage').dataset.side=d.z>.6?'front':d.z<-.6?'back':'side';draw()});
  new ResizeObserver(()=>{const w=$('stage').clientWidth,h=$('stage').clientHeight;if(!w)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw()}).observe($('stage'));
}

/* small helpers, same look as the game */
const el=(t,cls,parent,text='')=>{const e=document.createElement(t);e.className=cls;e.textContent=text;parent.append(e);return e};
const bdi=s=>{const b=document.createElement('bdi');b.dir='ltr';b.textContent=s;return b};
const tag=(name,fn)=>{const b=el('button','tag',$('tray'));b.append(document.createElement('i'),name);b.onclick=()=>fn(b);return b};
const button=(text,cls,parent,fn)=>{const b=el('button',cls,parent,text);b.onclick=fn;return b};
const noPass=()=>$('play').querySelector('.pass')?.remove();
const shake=e=>{e.classList.remove('no');void e.offsetWidth;e.classList.add('no')};
let ac;function beep(f,d,type='sine',wait=0){
  try{if(localStorage['mn-mute']==='1')return;ac??=new AudioContext();if(ac.state!=='running')ac.resume().catch(()=>{});const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+wait;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}catch{}
}
let run=0;const later=(ms,fn)=>{const me=run;setTimeout(()=>me===run&&fn(),ms)};
function clear(where){run++;tap=null;noPass();for(const i of['ask','tray','note'])$(i).replaceChildren();$('home').hidden=where!=='home';$('play').hidden=where==='home';$('bar').hidden=where!=='q';$('h1').hidden=where==='q';$('layers').hidden=where!=='explore'}

/* home */
function home(){
  clear('home');ses=null;
  const got=Object.keys(st.it),now=Date.now(),d=L.due(st,now).length,k=[...known()].filter(n=>!st.it[n]).length;
  dress({paint:new Map(got.map(n=>[n,st.it[n].s>=5?GOOD:HI]))});fly(...HOME);
  $('s1').textContent=`${got.length} מתוך ${LIST.length}`;$('s2').textContent=got.filter(n=>st.it[n].s>=5).length;$('s3').textContent=d;
  $('hint').textContent=got.length?'זהב: נלמד. ירוק: זכור היטב. אפשר לסובב ולקרב.':k?`${k===1?'שריר אחד שכבר למדת':k+' שרירים שכבר למדת'} במשחק ${k===1?'יופיע כאן ראשון':'יופיעו כאן ראשונים'}.`:'נתחיל משני שרירים. אפשר לסובב ולקרב את הגוף.';
}

/* practice */
let ses=null;
function begin(){const q=L.compose(st,known(),Date.now(),today());ses={q,done:0,right:0,total:0,missed:new Set()};next()}
function next(){
  const s=ses;clear('q');const p=s.done/(s.done+s.q.length||1);$('bar').firstElementChild.style.transform=`scaleX(${p})`;$('bar').ariaValueNow=Math.round(p*100);
  const t=s.t=s.q.shift();if(!t)return finish();t.k==='meet'?meet(t.n):ask(t);
}
const step=()=>{ses.done++;next()};
const more=()=>button('להמשיך','go',el('div','act',$('note')),step).focus({preventScroll:true});
// What was taken off so this muscle can be seen
const peeled=n=>see[n].l>1?' הוסרו השרירים שמעליו.':'';
function meet(n){
  const old=known().has(n);L.add(st,n,Date.now());if(st.day!==today()){st.day=today();st.fresh=0}if(!old)st.fresh++;save();
  dress({peel:see[n].l-1,paint:new Map([[n,HI]]),side:1});frame([n],1,facing(see[n].b,1),1.5);
  $('ask').replaceChildren(old?'מוכר מהמשחק, עכשיו בתלת־ממד: ':'שריר חדש: ',bdi(n));
  el('p','',$('note'),act(n)+'.'+peeled(n));el('p','hook',$('note'),'כדאי לסובב ולראות אותו מכמה צדדים');more();
}
function ask(t){
  const n=t.n,q=st.it[n],now=Date.now(),side=Math.random()<.5?1:-1,peel=see[n].l-1;
  let f=t.kind||(t.easy&&q.s<2?'name':L.kind(st,n)),set;
  const dir=L.direction(st,n,see,dirs,Math.random,f==='attach');
  if(f==='near'){set=L.neighbours(n,dir,see,centre);if(set.length<3)f='name'}
  q.v=dir;ses.kind=f;let miss=0,over=false;
  const missed=()=>{if(!miss++){ses.missed.add(n);if(!t.easy){ses.total++;ses.q.push({k:'q',n,easy:true})}L.grade(st,n,false,now);save()}};
  const fail=(said,e)=>{ // true when the answer must be shown
    if(e)shake(e);beep(150,.18,'triangle');if(said){q.x=said}
    missed();
    $('note').replaceChildren();if(miss<2){const p=el('p','',$('note'));p.append(...(said?['זה ',bdi(said),'. ננסה שוב']:['ננסה שוב']))}
    return miss>1;
  };
  const end=()=>{
    if(over)return;over=true;tap=null;noPass();const ok=!miss;if(ok){if(!t.easy){ses.total++;ses.right++}L.grade(st,n,true,now);save()}
    dress({peel,paint:new Map([[n,ok?GOOD:HI]]),side:f==='attach'?1:f==='find'?0:side});if(f==='find'||f==='attach')frame([n],f==='attach'?1:side,facing(see[n].b,f==='attach'?1:side),1.6);
    $('tray').replaceChildren();$('note').replaceChildren();$('ask').replaceChildren(ok?'נכון, ':'זה ',bdi(n));el('p','',$('note'),act(n)+'.'+peeled(n));
    if(ok){beep(560,.08);beep(840,.14,'sine',.07);later(1700,step)}else more();
  };
  $('tray').after(button('לא יודע, לדלג','pass',$('play'),()=>{missed();end()})); // a miss without a wrong muscle to remember
  if(f==='name'||f==='attach'){
    if(f==='attach'){dress({marks:n});frame([n],1,facing(dir,1),1.15,'oi');$('ask').textContent='מי מתחיל באדום ונאחז בכחול?'}
    else{dress({peel,paint:new Map([[n,HI]]),side,ghost:q.s>=2&&Math.random()<.3});frame([n],side,facing(dir,side),1.3+Math.random()*.7);$('ask').textContent='איך קוראים לשריר הצבוע?'}
    for(const o of L.options(st,n,f,Math.min(4,3+(q.s>1))))tag(o,b=>{if(over)return;if(o===n)return end();b.disabled=true;b.style.setProperty('--c','#f68c7d');if(fail(o,b))end()});
  }else if(f==='near'){
    dress({peel,paint:new Map(set.map((o,i)=>[o,PAINT[i]])),side});frame(set,side,facing(dir,side),1);
    $('ask').replaceChildren('לגעת בשריר הצבוע ששמו:');tag(n,()=>{}).tabIndex=-1;
    tap=e=>{const p=under(e,p=>p.n===n&&set.includes(p.n));if(!p||!set.includes(p.n))return;if(p.n===n)return end();if(p.mesh.material===p.base)return;if(fail(p.n,$('tray')))end()};
  }else{
    dress({peel});const r=LIST.filter(o=>regionOf(o)===regionOf(n)&&see[o].l>=see[n].l);
    frame(r,side,q.s>=4?facing(Math.random()*16|0,1):facing(dir,side),1);
    $('ask').textContent='למצוא את השריר. אפשר לסובב:';tag(n,()=>{}).tabIndex=-1;
    tap=e=>{const p=under(e,p=>p.n===n);if(!p)return;if(p.n===n)return end();if(fail(p.n,$('tray')))end()};
  }
}
function finish(){
  const s=ses;clear('done');st.done++;save();
  const names=[...s.missed];dress({paint:new Map(Object.keys(st.it).map(n=>[n,st.it[n].s>=5?GOOD:HI]))});fly(...HOME);[523,659,784].forEach((f,i)=>beep(f,.16,'sine',i*.11));
  $('ask').textContent=`${s.right} מתוך ${s.total} בניסיון ראשון`;
  if(names.length){el('p','',$('note'),'יחזרו בתרגול הבא:');const d=el('div','names',$('note'));d.append(...names.map(bdi))}
  const a=el('div','act',$('note'));button('עוד תרגול','go',a,begin).focus({preventScroll:true});button('סיום','',a,home);
}

/* free exploring */
function explore(){
  clear('explore');let peel=0,hidden=new Set(),n=null,side=0;
  const show=()=>{
    dress({peel,hidden,paint:n?new Map([[n,HI]]):new Map(),side});for(const b of $('layers').children)b.ariaPressed=+b.value===peel;
    $('ask').replaceChildren(...(n?[bdi(n)]:['לגעת בשריר כדי לראות את שמו']));$('note').replaceChildren();if(n)el('p','',$('note'),act(n)+'.');
    const a=el('div','act',$('note'));if(n)button('להסתיר אותו ולראות מה מתחת','go',a,()=>{hidden.add(n);n=null;show()});
    if(hidden.size)button('להחזיר את מה שהוסתר','',a,()=>{hidden.clear();show()});button('סיום','',a,home);
  };
  for(const b of $('layers').children)b.onclick=()=>{peel=+b.value;n=null;show()};
  tap=e=>{const p=under(e);n=p?.k==='m'?p.n:null;side=p?.side||0;show();if(p&&!n)$('ask').textContent='השריר הזה לא נלמד כאן'};
  show();fly(...HOME);
}

$('go').onclick=begin;$('free').onclick=explore;
$('exit').onclick=()=>$('home').hidden?home():location.assign('../');
(async()=>{
  try{
    renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    scene=new THREE.Scene();scene.background=new THREE.Color('#1f2e45');camera=new THREE.PerspectiveCamera(28,5/6,.02,20);camera.position.set(0,.9,4.5);
    const sun=new THREE.DirectionalLight('#fff4e6',2.6);sun.position.set(-.6,.9,1);camera.add(sun);scene.add(camera,new THREE.HemisphereLight('#dfe8ff','#5a4a48',1.5));
    orbit=new OrbitControls(camera,$('c'));orbit.enablePan=false;orbit.minDistance=.2;orbit.maxDistance=6;orbit.target.set(0,.88,0);
    wire();await body();$('load').hidden=true;for(const b of['go','free'])$(b).disabled=false;home();
    $('c').addEventListener('webglcontextrestored',draw);
  }catch(e){console.error(e);$('load').textContent='המודל לא נטען. צריך חיבור לאינטרנט בפעם הראשונה, ואז לפתוח שוב.'}
})();
if(location.hash==='#test')window.t3={L,st,LIST,ATTACH,get ses(){return ses},get see(){return see},get look(){return look},parts,box,camera,orbit,renderer,scene,THREE,ask:t=>{ses??={q:[],done:0,right:0,total:0,missed:new Set()};ses.t=t;clear('q');ask(t)},home};
