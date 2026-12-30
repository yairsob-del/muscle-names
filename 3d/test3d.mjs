// node test3d.mjs : names, data and simulated learners
import assert from 'node:assert';import fs from 'node:fs';import {createRequire} from 'node:module';
import {LIST,DEEP,ATTACH,regionOf} from './muscles.js';import * as L from './learn.js';
const {FACTS}=createRequire(import.meta.url)('../logic.js'),j=JSON.parse(fs.readFileSync(new URL('body.json',import.meta.url))),ks=j.groups.map(g=>g.k);
assert.equal(new Set(LIST).size,LIST.length);
for(const n of Object.keys(FACTS))assert(LIST.includes(n),n+' is in the game but not here');
for(const n of LIST){assert(FACTS[n]||DEEP[n],n+' has no explanation');assert(ks.some(k=>k.split(':')[0]==='m'&&k.split(':')[1]===n),n+' is not in the model');assert(j.see[n]?.d.length,n+' cannot be seen')}
for(const n of ATTACH)assert(LIST.includes(n)&&ks.includes('o:'+n)&&ks.includes('i:'+n),n+' has no marks');
assert.throws(()=>L.parse('{}'));assert.deepEqual(L.parse('{"v":1,"it":{"Nope":{"s":1},"Soleus":{"s":1}}}').it,{});
const centre=Object.fromEntries(LIST.map((n,i)=>[n,[i/500,0,0]]));
for(const[skill,before]of[[.95,0],[.8,20],[.6,51]]){
  const st=L.blank(),known=new Set(Object.keys(FACTS).slice(0,before)),kinds={},views={};let now=1e12,asked=0,maxNew=0;
  for(let day=0;day<150;day++){for(let r=0;r<2;r++){
    const q=L.compose(st,known,now,'d'+day);assert(q.length,'empty session');maxNew=Math.max(maxNew,q.filter(t=>t.k==='meet'&&!known.has(t.n)).length);
    for(const t of q){if(t.k==='meet'){L.add(st,t.n,now);if(st.day!=='d'+day){st.day='d'+day;st.fresh=0}if(!known.has(t.n))st.fresh++;continue}
      assert(st.it[t.n],'asked before it was met: '+t.n);const k=L.kind(st,t.n),d=L.direction(st,t.n,j.see,j.dirs);kinds[k]=(kinds[k]||0)+1;(views[t.n]??=new Set).add(d);st.it[t.n].v=d;assert(j.see[t.n].d.includes(d)||d===j.see[t.n].b);
      const o=L.options(st,t.n,k,4);assert(o.includes(t.n)&&new Set(o).size===4);assert(L.neighbours(t.n,d,j.see,centre).includes(t.n));
      if(k==='attach')assert(ATTACH.includes(t.n));asked++;const ok=Math.random()<skill;L.grade(st,t.n,ok,now);if(!ok)st.it[t.n].x=o.find(x=>x!==t.n);now+=2e4}
    assert(st.fresh<=L.NEW_PER_DAY);now+=36e5}now+=L.DAY-72e5}
  const got=Object.keys(st.it).length;assert(maxNew<=2);if(skill>=.8)assert.equal(got,LIST.length);
  console.log(`skill ${skill}, ${before} known: ${asked} questions, met ${got}/${LIST.length}, strong ${Object.values(st.it).filter(q=>q.s>=5).length}, kinds ${JSON.stringify(kinds)}, views per muscle ${(Object.values(views).reduce((a,s)=>a+s.size,0)/got).toFixed(1)}`);
}
console.log('ok');
