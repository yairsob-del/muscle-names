// node test.js : simulates learners through all levels
const A=require('assert'),L=require('./logic.js');
let seed=1;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
A.equal(new Set(L.CARDS.map(c=>c.id)).size,L.CARDS.length);
for(const[r,R]of Object.entries(L.REGIONS))for(const n in R.m)A(L.CARDS.some(c=>c.r===r&&c.name===n),`${r} ${n} is never taught`);
for(const n in L.FACTS)A(L.CARDS.some(c=>c.name===n),n);
for(const c of L.CARDS){A.equal(L.parts(c.name).join(c.name.includes(' ')?' ':''),c.name);A(L.parts(c.name).length>1,c.name)}
function run(skill,perDay,hard){
 const p=id=>id===hard?.4:skill,last={};let learned=0,early=0;
 const st=L.blank();let now=1e12,seen={},gapMax=0,ladder=[],qs=0,done=0;
 while(st.lv<=L.TOTAL){
  if(done&&done%perDay===0){now+=L.DAY;for(const t of L.composeReview(st,now,rnd)){L.grade(st,t.id,rnd()<p(t.id),st.lv,now);qs++;(seen[t.id]??=[]).push(st.lv)}}
  const n=st.lv,ts=L.compose(st,n,now,rnd);
  A(ts.length>=1&&ts.length<=15,`level ${n}: ${ts.length} tasks`);
  for(const t of ts){
   if(t.k==='meet'){L.add(st,t.id,n);continue}
   for(const id of t.k==='board'?t.ids:[t.id]){
    A(st.it[id],`level ${n} asks ${id} before it was taught`);
    if(t.k==='q'){const f=L.form(st,id,rnd);
     if(f.f==='build')A(L.tiles(L.card(id).name,rnd).length>=L.parts(L.card(id).name).length+1);
     else if(f.f!=='free'){const o=L.options(st,id,f.f,f.k,rnd);A(o.includes(id)&&o.length>=2,`${id} ${f.f}`);A.equal(new Set(o.map(x=>f.f!=='point'?L.card(x).name:x)).size,o.length)}
     ladder.push([n,L.LADDER.indexOf(f.f),f.k])}
    if(n<20&&!L.isTest(n)&&t.k==='q'&&last[id]?.ok&&!last[id].t&&last[id].n===n-1&&last[id].day===Math.floor(done/perDay))early++;
    const ok=rnd()<p(id);qs++;L.grade(st,id,ok,n,now);last[id]={n,ok,day:Math.floor(done/perDay),t:st.it[id].t};
    const s=(seen[id]??=[]);if(s.length)gapMax=Math.max(gapMax,n-s.at(-1));s.push(n)}
  }
  now+=9e4;done++;
  if(!learned&&Object.keys(st.it).length===L.CARDS.length)learned=n;
  st.lv++;
 }
 const c=Object.values(seen).map(s=>s.length),avg=(a,b)=>{const x=ladder.filter(l=>l[0]>a&&l[0]<=b);return(x.reduce((s,l)=>s+l[1],0)/x.length).toFixed(1)};
 A.equal(c.length,L.CARDS.length);
 console.log(`skill ${skill}, ${perDay}/day: ${qs} questions, per muscle min ${Math.min(...c)} avg ${(qs/c.length).toFixed(0)}, longest gap ${gapMax} levels, all taught by level ${learned}, hard one ${hard?seen[hard].length:'-'}, difficulty by 40 levels ${[0,40,80,120,160].map(a=>avg(a,a+40)).join(' ')}, weak at end ${Object.values(st.it).filter(q=>q.s<4).length}`);
 A(Math.min(...c)>=5);A(gapMax<=100);A(learned&&learned<=70);A.equal(early,0,'a remembered muscle came back in the very next level');
 if(hard)A(seen[hard].length>1.8*qs/c.length,'a hard muscle must come more often');
}
run(1,12);run(.9,12);run(.75,8);run(.9,200);run(.95,12,L.CARDS[5].id);
{ // two mistakes: in each of the next two levels, then a gap
 const st=L.blank(),id=L.CARDS[0].id,has=n=>L.compose(st,n,0,rnd).some(t=>t.id===id);
 L.add(st,id,1);L.grade(st,id,false,1,0);L.grade(st,id,false,1,0);
 A(has(2));L.grade(st,id,true,2,0);A(has(3));L.grade(st,id,true,3,0);A(!has(4));
}
{ // leaving level 1 in the middle does not pile up more new muscles
 const st=L.blank();for(const id of L.intro(st,1))L.add(st,id,1);
 A.equal(L.compose(st,1,0,rnd).filter(t=>t.k==='meet').length,3);
}
console.log('ok');
