const COLORS=['#86d0aa','#f59ac2','#f68c7d','#f0b765','#f7da5e','#90bfea','#bb9de2','#a0d47c'];
const $=id=>document.getElementById(id), calm=matchMedia('(prefers-reduced-motion:reduce)');

/* drawing */
const nums=s=>s.match(/-?[\d.]+/g).map(Number);
function toPath(s){
 if(s[0]==='e'){const[x,y,a,b]=nums(s);return`M${x-a},${y}a${a},${b} 0 1 0 ${2*a},0a${a},${b} 0 1 0 ${-2*a},0Z`}
 if(s[0]==='c'){const[x,y,X,Y,w]=nums(s),l=Math.hypot(X-x,Y-y),a=(Y-y)/l*w/2,b=(x-X)/l*w/2,r=w/2;return`M${x+a},${y+b}L${X+a},${Y+b}A${r},${r} 0 0 1 ${X-a},${Y-b}L${x-a},${y-b}A${r},${r} 0 0 1 ${x+a},${y+b}Z`}
 const sym=s[0]==='=';
 let p=s.replace('=','').split(' ').map(q=>{const[x,y]=nums(q);return{x,y,c:q.endsWith('!')}});
 if(sym)p=[...p,...p.filter(q=>q.x).reverse().map(q=>({...q,x:-q.x}))];
 return curve(p,true);
}
function curve(p,closed){
 const n=p.length,at=i=>closed?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))],t=i=>at(i).c?[0,0]:[(at(i+1).x-at(i-1).x)/6,(at(i+1).y-at(i-1).y)/6];
 let d=`M${p[0].x},${p[0].y}`;
 for(let i=0;i<(closed?n:n-1);i++){const a=at(i),b=at(i+1),u=t(i),v=t(i+1);d+=`C${a.x+u[0]},${a.y+u[1]} ${b.x-v[0]},${b.y-v[1]} ${b.x},${b.y}`}
 return closed?d+'Z':d;
}
const lines=s=>s.split('|').map(q=>q[0]==='e'?toPath(q):curve(q.split(' ').map(r=>{const[x,y]=nums(r);return{x,y,c:r.endsWith('!')}}))).join('');
const angles=new Set();
function figure(shapes,side,x){
 return`<g transform="translate(${x})">`+shapes.map(([name,k,pts,ang,ln])=>{
  const d=pts.split('|').map(toPath).join(''),cls={b:'base',m:'mu',h:'hole'}[k];
  if(ang!=null)angles.add(ang);
  const half=`<path class="${cls}" d="${d}"/>`+(ang!=null?`<path class="fib" d="${d}" style="fill:url(#f${ang})"/>`:'')+(ln?`<path class="ln" d="${lines(ln)}"/>`:'');
  const mid=pts[0]==='='||/^e 0,/.test(pts);
  return`<g${name?` data-m="${side}${name}"`:''}>${half}${mid?'':`<g transform="scale(-1 1)">${half}</g>`}</g>`;
 }).join('')+'</g>';
}
$('body').innerHTML=figure(FRONT,'F',0)+figure(BACK,'B',BX);
$('defs').innerHTML=[...angles].map(a=>`<pattern id="f${a}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(${a})"><path d="M0,4H8" stroke="#16223a" stroke-opacity=".2" stroke-width="1.2"/></pattern>`).join('');

/* saved progress */
const KEY='muscles-v1';
function load(){
 try{
  const s=JSON.parse(localStorage[KEY]);
  if(s.v!==1||!(s.lv>=1&&s.lv<=TOTAL+1)||typeof s.it!=='object')throw 0;
  for(const[id,q]of Object.entries(s.it))if(!card(id)||!['s','nl','iv','d','i','ok','no'].every(k=>Number.isFinite(q[k])))delete s.it[id];
  s.lv=Math.floor(s.lv);
  for(let n=1;n<s.lv;n++)for(const id of plan(n).intro)add(s,id,s.lv); // a damaged card starts over
  return s;
 }catch{return blank()}
}
let st=blank();
const save=()=>{try{localStorage[KEY]=JSON.stringify(st)}catch{}};
const today=()=>new Date().toDateString();

/* stage */
let cam=null,items=[],run=0,busy=false;
const node=c=>$('body').querySelector(`[data-m="${c.key}"]`);
const view=v=>({x:v[0]-v[2]*5/12,y:v[1]-v[2]/2,h:v[2]}), WHOLE=view([450,790,1890]);
const tint=c=>{const l=CARDS.filter(o=>o.r===c.r);return COLORS[l.indexOf(c)%COLORS.length]};
function setCam(c){
 cam=c;$('body').setAttribute('viewBox',`${c.x} ${c.y} ${c.h*5/6} ${c.h}`);
 const k=$('stage').clientHeight/c.h;
 for(const it of items){it.px=(it.c.wx-c.x)*k;it.py=(it.c.y-c.y)*k;if(it.dot){it.dot.style.left=it.px+'px';it.dot.style.top=it.py+'px'}}
}
function fly(to,then){
 const me=run,from=cam||to,far=Math.hypot(to.x-from.x,to.y-from.y)+Math.abs(to.h-from.h),ms=calm.matches||far<1?0:500+Math.min(700,far*.6),t0=performance.now();
 busy=true;
 const step=t=>{
  if(me!==run)return;
  const p=ms?Math.min(1,Math.max(0,(t-t0)/ms)):1,e=p<.5?4*p**3:1-(2-2*p)**3/2;
  setCam({x:from.x+(to.x-from.x)*e,y:from.y+(to.y-from.y)*e,h:from.h+(to.h-from.h)*e});
  if(p<1)requestAnimationFrame(step);else{busy=false;then?.()}
 };step(t0);
}
function labels(){ // spread pills down each side so they never overlap, then draw leader lines
 const H=$('stage').clientHeight,on=items.filter(i=>i.pill);let w='';
 for(const s of'LR'){
  const col=on.filter(i=>i.c.side===s).sort((a,b)=>a.py-b.py);let last=-99;
  for(const i of col)last=i.ly=Math.max(i.py,last+31,18);
  let max=H-18;for(const i of col.reverse()){i.ly=Math.min(i.ly,max);max=i.ly-31}
 }
 for(const i of on){
  i.pill.style.top=i.ly+'px';
  const x=i.c.side==='L'?i.pill.offsetWidth+8:$('stage').clientWidth-i.pill.offsetWidth-8;
  w+=`<path d="M${x},${i.ly}L${i.px},${i.py}"/><circle cx="${i.px}" cy="${i.py}" r="2.5"/>`;
 }
 $('wire').innerHTML=w;
}
const el=(tag,cls,parent,text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e};
const tag=(name,parent)=>{const b=el('button','tag',parent);b.append(document.createElement('i'),name);return b};
const paint=(c,col=tint(c))=>{const n=node(c);n.classList.add('on');n.style.setProperty('--c',col)};
function clear(){
 items=[];tap=null;$('over').innerHTML=$('wire').innerHTML='';$('stage').className='stage';
 $('body').querySelectorAll('.on').forEach(e=>{e.classList.remove('on');e.style.cssText=''});
 for(const i of['ask','tray','note'])$(i).innerHTML='';
}
const cream=r=>CARDS.filter(c=>c.r===r).forEach(c=>node(c).classList.add('on'));
function pill(c){
 let it=items.find(i=>i.c===c);if(!it){it={c};items.push(it);setCam(cam)}
 if(it.pill)return;
 it.dot?.remove();it.dot=null;
 it.pill=el('span','pill',$('over'),c.name);it.pill.style.setProperty('--c',tint(c));it.pill.style[c.side==='L'?'left':'right']='8px';labels();
}
function shake(e){e.classList.remove('no');void e.offsetWidth;e.classList.add('no')}
const show=id=>{for(const i of['home','play','done'])$(i).hidden=i!==id;$('stage').hidden=id==='done';
 for(const i of['num','bar','exit'])$(i).hidden=id==='home';for(const i of['help','h1'])$(i).hidden=id!=='home';scrollTo(0,0)};
const button=(text,cls,parent,fn)=>{const b=el('button',cls,parent,text);b.onclick=fn;return b};
const bdi=s=>{const b=document.createElement('bdi');b.dir='ltr';b.textContent=s;return b};

/* home: the body fills with colour as memory gets stronger */
function home(){
 run++;ses=null;clear();show('home');$('stage').classList.add('home');
 for(const c of CARDS)if(st.it[c.id])paint(c,`color-mix(in srgb,${tint(c)} ${25+Math.round(st.it[c.id].s*9.4)}%,#465975)`);
 fly(WHOLE);
 const got=Object.keys(st.it),d=due(st,Date.now()).filter(id=>st.it[id].iv),lv=st.lv;
 $('s1').textContent=`${got.length} מתוך ${CARDS.length}`;$('s2').textContent=got.filter(i=>st.it[i].s>=5).length;$('s3').textContent=d.length;
 const go=$('go');go.innerHTML='';
 if(d.length)button(`חזרה יומית, ${d.length===1?'שריר אחד':d.length+' שרירים'}`,'go',go,()=>begin('review'));
 button(lv>TOTAL?'תרגול חופשי':lv===1?'להתחיל בשלב 1':`${plan(lv).type==='test'?'מבחן, שלב':'שלב'} ${lv}`,d.length?'':'go',go,()=>begin('level',lv));
 $('map').innerHTML='';
 for(let n=1;n<=TOTAL;n++){
  const b=button(n,n<lv?'ok':n===lv?'cur':'',$('map'),()=>begin(n<lv?'again':'level',n));b.disabled=n>lv;
  b.ariaLabel=`${n%10?'שלב':'מבחן'} ${n}${n<lv?', הושלם':''}`;
 }
}

/* a session: a queue of questions; missed ones come back until answered right */
let ses=null;
function begin(mode,n=Math.min(st.lv,TOTAL)){
 const now=Date.now(),tasks=mode==='review'?composeReview(st,now):mode==='again'?compose(st,st.lv,now,Math.random,true):compose(st,n,now);
 if(!tasks.length)return home();
 ses={mode,n,q:tasks,done:0,right:0,total:0,missed:new Set(),again:{},test:mode==='level'&&n%10===0&&n<=TOTAL};
 show('play');$('num').textContent=mode==='review'?'↻':n;$('num').ariaLabel=mode==='review'?'חזרה יומית':`שלב ${n}`;
 next();
}
function next(){
 const s=ses;run++;clear();
 const p=s.done/(s.done+s.q.length||1);$('bar').firstElementChild.style.transform=`scaleX(${p})`;$('bar').ariaValueNow=Math.round(p*100);
 const t=s.q.shift();if(!t)return finish();
 s.t=t;s.first=true;
 if(t.k==='meet')meet(t);else if(t.k==='board')board(t);else ask(t);
}
function scored(id,ok){ // only the first try of each question counts
 const s=ses,n=s.mode==='level'?s.n:st.lv;
 s.total++;if(ok)s.right++;else{
  s.missed.add(id);
  if((s.again[id]=(s.again[id]||0)+1)<=3)s.q.splice(Math.min(2,s.q.length),0,{k:'q',id,easy:true});
 }
 grade(st,id,ok,n,Date.now());save();
}
const step=()=>{ses.done++;next()};
function explain(c,full){
 const p=el('p','',$('note'));p.append(c.act);
 if(full)el('p','hook',$('note')).append(...c.hook.split(/([A-Za-z][A-Za-z -]*[A-Za-z])/).map((x,i)=>i%2?bdi(x):x));
}
function wait(ms,fn){const me=run;setTimeout(()=>me===run&&fn(),ms)}
function solved(c,ok){
 busy=true;paint(c);pill(c);$('tray').innerHTML='';$('note').innerHTML='';
 $('ask').replaceChildren(ok?'נכון, ':'זה ',bdi(c.name));explain(c,!ok);
 if(ok){beep(560,.08);beep(840,.14,'sine',.07);wait(1500,step)}
 else button('להמשיך','go',el('div','act',$('note')),step).focus({preventScroll:true});
}

function meet(t){
 const c=card(t.id),known=CARDS.find(o=>o!==c&&o.name===c.name&&st.it[o.id]);
 add(st,c.id,ses.n);if(st.day!==today()){st.day=today();st.fresh=0}
 if(!t.again){st.fresh++;t.again=true}save();
 paint(c);fly(view(REGIONS[c.r].v),()=>pill(c));
 $('ask').replaceChildren(known?'שריר מוכר, מזווית אחרת: ':'שריר חדש: ',bdi(c.name));explain(c,true);
 button('להמשיך','go',el('div','act',$('note')),step);
}

function ask(t){
 const c=card(t.id),n=ses.mode==='level'?ses.n:st.lv,q=t.easy?{f:rung(c),k:3}:form(st,c.id,n);
 let miss=0;
 const wrong=(e,said)=>{
  shake(e);beep(150,.18,'triangle');if(!miss++)scored(c.id,false);
  $('note').innerHTML='';if(said)el('p','',$('note')).append('זה ',bdi(said),miss<2?'. ננסה שוב':'');
  return miss>=2;
 };
 const right=()=>{if(!miss)scored(c.id,true);solved(c,!miss)};
 if(q.f==='point'||q.f==='free'){
  cream(c.r);$('ask').replaceChildren(q.f==='free'?'לגעת בשריר, בלי נקודות:':'איפה השריר?');tag(c.name,$('tray')).tabIndex=-1;
  const set=q.f==='free'?[]:options(st,c.id,'point',q.k).map(card);
  items=set.map((o,i)=>({c:o,dot:el('button','dot',$('over'))}));
  const reveal=()=>{paint(c);$('tray').firstChild.style.setProperty('--c',tint(c));$('ask').textContent='הנה הוא. לגעת בו כדי להמשיך'};
  const hit=(o,e)=>{
   if(busy)return;if(o===c)return right();
   const it=items.find(i=>i.c===o);it?.dot?.classList.add('bad');
   if(wrong(e,o.name))reveal();
  };
  items.forEach((it,i)=>{it.dot.ariaLabel=`נקודה ${i+1}`;it.dot.onclick=()=>hit(it.c,it.dot)});
  tap=e=>{ // a finger is wider than a thin muscle: the target also wins within 12 px
   const near=[[0,0],[12,0],[-12,0],[0,12],[0,-12],[8,8],[-8,8],[8,-8],[-8,-8]].map(([x,y])=>document.elementFromPoint(e.clientX+x,e.clientY+y)?.closest('[data-m]')?.dataset.m);
   if(near.includes(c.key))return hit(c);
   const o=CARDS.find(o=>o.r===c.r&&o.key===near[0]);if(o&&(q.f==='free'||set.includes(o)))hit(o,$('tray').firstChild);
  };
  fly(view(REGIONS[c.r].v));
 }else if(q.f==='build'){
  paint(c);$('ask').textContent='להרכיב את השם';fly(view(REGIONS[c.r].v));build(c,wrong,right);
 }else{
  if(q.f==='action'){$('ask').replaceChildren(`איזה שריר ${c.act}?`);fly(WHOLE)}
  else{cream(c.r);paint(c);$('ask').textContent='איך קוראים לשריר הצבוע?';fly(view(REGIONS[c.r].v))}
  for(const o of options(st,c.id,q.f,q.k).map(card)){
   const b=tag(o.name,$('tray'));
   b.onclick=()=>{
    if(busy)return;
    if(o===c){if(q.f==='action'){const me=run;cream(c.r);paint(c);fly(view(REGIONS[c.r].v),()=>me===run&&right());return}return right()}
    b.style.setProperty('--c','#f68c7d');
    if(wrong(b,q.f==='name'?'':o.name))for(const x of $('tray').children)if(x.textContent===c.name)x.style.setProperty('--c',tint(c));
    if(miss<2&&q.f==='action'){$('note').innerHTML='';el('p','',$('note')).append(bdi(o.name),` ${o.act}`)}
   };
  }
 }
}
const rung=c=>st.it[c.id].no%2?'name':'point';

function build(c,wrong,right){
 const own=parts(c.name),sep=c.name.includes(' ')?' ':'',set=tiles(c.name),got=[],slots=el('div','slots',$('tray')),chips=set.map(x=>el('button','chip',$('tray'),x));
 const draw=()=>{slots.innerHTML='';own.forEach((_,i)=>{if(got[i]===undefined)return el('span','gap',slots);const b=el('button','chip',slots,set[got[i]]);b.onclick=()=>{if(!busy){got.splice(i,1);draw()}}});chips.forEach((b,i)=>b.disabled=got.includes(i))};
 chips.forEach((b,i)=>b.onclick=()=>{
  if(busy||got.length>=own.length)return;got.push(i);beep(420,.05);draw();
  if(got.length<own.length)return;
  if(got.map(i=>set[i]).join(sep)===c.name)return right();
  if(wrong(slots))$('note').replaceChildren(bdi(c.name));
  busy=true;wait(500,()=>{got.length=0;busy=false;draw()});
 });
 draw();
}

function board(t){ // the original round: place every name you know in this region
 const left=t.ids.map(card),miss={};let picked=null;
 cream(t.r);items=left.map((c,i)=>({c,dot:el('button','dot',$('over'))}));fly(view(REGIONS[t.r].v));
 $('ask').textContent=`${REGIONS[t.r].t}: לבחור שם, ואז לגעת בשריר`;
 const pick=c=>{picked=c;for(const b of $('tray').children)b.ariaPressed=b.textContent===c?.name;$('stage').classList.toggle('picking',!!c)};
 for(const c of shuffle(left))tag(c.name,$('tray')).onclick=()=>{pick(picked===c?null:c);beep(420,.05)};
 const hit=(o,e)=>{
  if(busy||!left.includes(o))return;
  if(!picked){shake($('tray'));return}
  const p=picked,b=[...$('tray').children].find(b=>b.textContent===p.name);pick(null);
  if(o!==p){
   shake(e||b);shake(b);beep(150,.18,'triangle');if(!miss[p.id])scored(p.id,false);
   if((miss[p.id]=(miss[p.id]||0)+1)>=2){paint(p);b.style.setProperty('--c',tint(p))}
   return;
  }
  if(!miss[p.id])scored(p.id,true);
  paint(p);pill(p);b.remove();left.splice(left.indexOf(p),1);beep(560,.08);beep(840,.14,'sine',.07);
  if(!left.length){busy=true;wait(1100,step)}
 };
 items.forEach((it,i)=>{it.dot.ariaLabel=`נקודה ${i+1}`;it.dot.onclick=()=>hit(it.c,it.dot)});
 tap=e=>{const c=CARDS.find(c=>c.r===t.r&&c.key===e.target.closest('[data-m]')?.dataset.m);if(c)hit(c)};
}
let tap=null;
$('body').onclick=e=>ses&&!$('play').hidden&&['q','board'].includes(ses.t?.k)&&tap?.(e);

function finish(){
 const s=ses,me=run,ok=s.right/s.total,passed=!s.test||ok>=PASS,first=s.mode==='level'&&s.n===st.lv;
 if(first&&passed&&st.lv<=TOTAL){st.lv++;save()}
 busy=true;
 const seen=[...new Set(Object.keys(st.it))].filter(id=>card(id).r===(s.t.r||card(s.t.id).r)).map(card);
 cream(seen[0].r);seen.forEach(c=>paint(c));seen.forEach(c=>node(c).style.setProperty('--d',(c.y-(REGIONS[c.r].v[1]-REGIONS[c.r].v[2]/2))/REGIONS[c.r].v[2]+'s'));
 fly(view(REGIONS[seen[0].r].v),()=>{busy=true;seen.slice(0,8).forEach(pill);if(passed){$('stage').classList.add('scan');[523,659,784,1047].forEach((f,i)=>beep(f,.16,'sine',i*.11))}
  wait(calm.matches||!passed?700:2100,()=>{
   if(me!==run)return;
   const w=$('stage').offsetWidth,c=$('stage').cloneNode(true);c.className='stage';c.style.cssText=`width:${w}px;transform:scale(${126/w})`;
   c.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));c.removeAttribute('id');
   $('clip').replaceChildren(c);$('gem').textContent=$('num').textContent;$('gem').hidden=!passed;
   show('done');$('bar').firstElementChild.style.transform='scaleX(1)';
   $('dt').textContent=!passed?'עוד סיבוב אחד לפני שממשיכים':s.mode==='review'?'החזרה היומית הושלמה':s.n===TOTAL&&first?'כל 200 השלבים הושלמו':s.test?'עברת את המבחן':'השלב הושלם';
   const rest=first&&st.day===today()&&st.fresh>=NEW_PER_DAY&&plan(st.lv).intro.length;
   $('dp').textContent=`${s.right} מתוך ${s.total} בניסיון ראשון. `+(rest?`נלמדו היום ${st.fresh} שרירים חדשים. שינה עוזרת לקבע אותם, כדאי להמשיך מחר. `:'')+(s.missed.size?'יחזרו בקרוב:':'');
   $('dn').replaceChildren(...[...s.missed].map(id=>bdi(card(id).name)));
   const a=$('da');a.innerHTML='';
   const on=()=>begin('level',st.lv),go=button(!passed?'לנסות שוב':st.lv>TOTAL?'תרגול חופשי':`לשלב ${st.lv}`,rest?'':'go',a,on),h=button('הגוף שלי',rest?'go':'',a,home);
   (rest?h:go).focus({preventScroll:true});
  })});
}

/* sound */
let ac,muted=false;try{muted=localStorage['mn-mute']==='1'}catch{}
function beep(f,d,type='sine',wait=0){
 if(muted)return;
 try{ac??=new AudioContext();ac.resume();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+wait;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}catch{}
}
const showMute=()=>{$('wave').setAttribute('d',muted?'m16 9 6 6m0-6-6 6':'M15.5 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11');$('mute').ariaPressed=!muted};
$('mute').onclick=()=>{muted=!muted;try{localStorage['mn-mute']=muted?'1':'0'}catch{}showMute();beep(560,.1)};showMute();

$('exit').onclick=home;
$('help').onclick=()=>$('how').showModal();
new ResizeObserver(()=>{if(cam&&!$('stage').hidden){setCam(cam);labels()}}).observe($('stage'));
addEventListener('visibilitychange',()=>{if(!document.hidden&&!$('home').hidden)home()}); // a new day may have started
st=load();home();
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator&&(location.hostname.endsWith('.github.io')||location.hash==='#sw'))navigator.serviceWorker.register('sw.js').catch(()=>{});

// Self-check, open with #check: every point must sit on the visible part of its own muscle.
if(location.hash==='#check'){
 window.checkResult=CARDS.filter(c=>{
  const fig=$('body').children[c.back?1:0],hit=g=>[...g.querySelectorAll('.mu,.base,.hole')].some(p=>p.isPointInFill(new DOMPoint(p.parentNode.parentNode===fig?c.x:-c.x,c.y)));
  return[...fig.children].filter(hit).pop()?.dataset.m!==c.key;
 }).map(c=>c.id);
}
