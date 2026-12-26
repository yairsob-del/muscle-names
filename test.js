// node test.js : simulates learners through all levels
const A=require('assert'),L=require('./logic.js');
let seed=1;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
A.equal(new Set(L.CARDS.map(c=>c.id)).size,L.CARDS.length);
for(const[r,R]of Object.entries(L.REGIONS))for(const n in R.m)A(L.CARDS.some(c=>c.r===r&&c.name===n),`${r} ${n} is never taught`);
for(const n in L.FACTS)A(L.CARDS.some(c=>c.name===n),n);
for(const c of L.CARDS){A.equal(L.parts(c.name).join(c.name.includes(' ')?' ':''),c.name);A(L.parts(c.name).length>1,c.name)}
let all=[];for(let n=1;n<=L.TOTAL;n++){const i=L.plan(n).intro;A(i.length<=(n===1?2:1));all.push(...i)}
A.deepEqual(all,L.CARDS.map(c=>c.id));
function run(skill,perDay){
 const st=L.blank();let now=1e12,seen={},gapMax=0,retry=0,ladder=[],qs=0,done=0;
 while(st.lv<=L.TOTAL){
  if(done&&done%perDay===0){now+=L.DAY;for(const t of L.composeReview(st,now,rnd)){L.grade(st,t.id,rnd()<skill,st.lv,now);qs++;(seen[t.id]??=[]).push(st.lv)}}
  const n=st.lv,p=L.plan(n),ts=L.compose(st,n,now,rnd);let good=0,tot=0;
  A(ts.length>=3&&ts.length<=13,`level ${n}: ${ts.length} tasks`);
  for(const t of ts){
   if(t.k==='meet'){L.add(st,t.id,n);continue}
   for(const id of t.k==='board'?t.ids:[t.id]){
    A(st.it[id],`level ${n} asks ${id} before it was taught`);
    if(t.k==='q'){const f=L.form(st,id,n,rnd);
     if(f.f==='build')A(L.tiles(L.card(id).name,rnd).length>=L.parts(L.card(id).name).length+1);
     else if(f.f!=='free'){const o=L.options(st,id,f.f,f.k,rnd);A(o.includes(id)&&o.length>=2,`${id} ${f.f}`);A.equal(new Set(o.map(x=>f.f!=='point'?L.card(x).name:x)).size,o.length)}
     ladder.push([n,L.LADDER.indexOf(f.f),f.k])}
    const ok=rnd()<skill;tot++;qs++;good+=ok;L.grade(st,id,ok,n,now);
    const s=(seen[id]??=[]);if(s.length)gapMax=Math.max(gapMax,n-s.at(-1));s.push(n)}
  }
  now+=9e4;done++;
  if(p.type==='test'&&good/tot<L.PASS&&++retry<500)continue;
  st.lv++;
 }
 const c=Object.values(seen).map(s=>s.length),avg=(a,b)=>{const x=ladder.filter(l=>l[0]>a&&l[0]<=b);return(x.reduce((s,l)=>s+l[1],0)/x.length).toFixed(1)};
 A.equal(c.length,L.CARDS.length);
 console.log(`skill ${skill}, ${perDay}/day: ${qs} questions, per muscle min ${Math.min(...c)} avg ${(qs/c.length).toFixed(0)}, longest gap ${gapMax} levels, test retries ${retry}, difficulty by 40 levels ${[0,40,80,120,160].map(a=>avg(a,a+40)).join(' ')}, weak at end ${Object.values(st.it).filter(q=>q.s<4).length}`);
 A(Math.min(...c)>=6);A(gapMax<=60);
}
run(1,12);run(.9,12);run(.75,8);run(.9,200);
console.log('ok');
