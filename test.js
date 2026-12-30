// node test.js : simulates learners through all levels
const A=require('assert'),L=require('./logic.js');
let seed=1;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
A.equal(new Set(L.CARDS.map(c=>c.id)).size,L.CARDS.length);
for(const[r,R]of Object.entries(L.REGIONS))for(const n in R.m)A(L.CARDS.some(c=>c.r===r&&c.name===n),`${r} ${n} is never taught`);
for(const[r,R]of Object.entries(L.SIDES))for(const n in R.m)A(L.PANELS[R.p].shapes.some(s=>s[0]===n),`${r} ${n} is not drawn`);
for(const n in L.FACTS)A(L.CARDS.some(c=>c.name===n),n);
for(const c of L.CARDS){A.equal(L.parts(c.name).join(c.name.includes(' ')?' ':''),c.name);A(L.parts(c.name).length>1,c.name)}
function run(skill,perDay,hard){
 const p=id=>id===hard?.4:skill,last={};let learned=0,early=0;
 const st=L.blank();let now=1e12,seen={},gapMax=0,mix=new Set,nextMix=new Set,ladder=[],qs=0,done=0,asks=0,turns=0;
 while(st.lv<=L.TOTAL){
  if(done&&done%perDay===0){now+=L.DAY;for(const t of L.composeReview(st,now,rnd)){L.grade(st,t.id,rnd()<p(t.id),st.lv,now);qs++;(seen[t.id]??=[]).push(st.lv)}}
  const n=st.lv,ts=L.compose(st,n,now,rnd),meets=ts.filter(t=>t.k==='meet'),news=meets[0]&&L.card(meets[0].id);
  A(meets.length<=(n===1?2:1));if(meets.length){A(!L.shaky(st,n),'new muscle on shaky knowledge');if(n>1)A(ts.filter(t=>t.id===news.id||t.ids?.includes(news.id)).length===3)}
  const tu=ts.filter(t=>t.k==='turn');A(tu.length<=1&&(!tu.length||n%2===0&&n%10&&!st.alt.includes(tu[0].side)));if(tu.length)A(ts.some(t=>t.easy&&t.side===tu[0].side)&&!ts.some(t=>!t.easy&&t.k!=='turn'&&(t.ids||[t.id]).includes(tu[0].id)),'the side view gives away an answer');
  mix=nextMix;nextMix=new Set;
  A(ts.length>=1&&ts.length<=15,`level ${n}: ${ts.length} tasks`);
  for(const t of ts){
   if(t.k==='meet'){L.add(st,t.id,n);continue}
   if(t.k==='turn'){A.equal(L.card(t.side).name,L.card(t.id).name);st.alt.push(t.side);continue}
   if(t.easy)continue; // right answers here are not graded
   for(const id of t.k==='board'?t.ids:[t.id]){
    A(st.it[id],`level ${n} asks ${id} before it was taught`);
    if(t.k==='q'){asks++;const v=L.turned(st,id,rnd);if(v){turns++;const o=L.options(st,id,'point',4,rnd,v).map(L.card);A(o.includes(v)&&o.length>=2&&o.every(x=>x.r===v.r)&&new Set(o).size===o.length)}
     const f=L.form(st,id,rnd);
     if(f.f==='build')A(L.tiles(L.card(id).name,rnd).length>=L.parts(L.card(id).name).length+1);
     else if(f.f!=='free'){const o=L.options(st,id,f.f,f.k,rnd);A(o.includes(id)&&o.length>=2,`${id} ${f.f}`);A.equal(new Set(o.map(x=>f.f!=='point'?L.card(x).name:x)).size,o.length)}
     ladder.push([n,L.LADDER.indexOf(f.f),f.k])}
    if(news&&t.k==='q'&&L.card(id).r!==news.r&&!mix.has(id)&&last[id]?.ok&&!last[id].t&&last[id].n===n-1&&last[id].day===Math.floor(done/perDay))early++;
    const ok=rnd()<p(id);qs++;L.grade(st,id,ok,n,now);
    if(!ok){const o=Object.keys(st.it).find(o=>o!==id&&L.card(o).r===L.card(id).r);if(o){L.confuse(st,id,o,n);nextMix.add(o)}}last[id]={n,ok,day:Math.floor(done/perDay),t:st.it[id].t};
    const s=(seen[id]??=[]);if(s.length)gapMax=Math.max(gapMax,n-s.at(-1));s.push(n)}
  }
  now+=9e4;done++;
  if(!learned&&Object.keys(st.it).length===L.CARDS.length)learned=n;
  st.lv++;
 }
 const c=Object.values(seen).map(s=>s.length),avg=(a,b)=>{const x=ladder.filter(l=>l[0]>a&&l[0]<=b);return(x.reduce((s,l)=>s+l[1],0)/x.length).toFixed(1)};
 A.equal(c.length,L.CARDS.length);
 console.log(`skill ${skill}, ${perDay}/day: ${qs} questions, per muscle min ${Math.min(...c)} avg ${(qs/c.length).toFixed(0)}, longest gap ${gapMax} levels, all taught by level ${learned}, hard one ${hard?seen[hard].length:'-'}, difficulty by 40 levels ${[0,40,80,120,160].map(a=>avg(a,a+40)).join(' ')}, side views shown ${st.alt.length}/${L.ALTS.length}, asked from the side ${(100*turns/asks).toFixed(0)}%, weak at end ${Object.values(st.it).filter(q=>q.s<4).length}`);
 if(skill>=.9&&!hard)A.equal(st.alt.length,L.ALTS.length);A(turns/asks>.1&&turns/asks<.35);A(Math.min(...c)>=5);A(gapMax<=100);A(learned>=60&&learned<=(skill<.8||hard?200:130),`all taught by ${learned}`);A.equal(early,0,'a remembered muscle came back in the very next level');
 if(hard)A(seen[hard].length>1.5*qs/c.length,'a hard muscle must come more often');
}
run(1,12);run(.9,12);run(.75,8);run(.9,200);run(.95,12,L.CARDS[5].id);
{ // two mistakes: in each of the next two levels, then a gap
 const st=L.blank(),id=L.CARDS[0].id,has=n=>L.compose(st,n,0,rnd).some(t=>t.id===id);
 L.add(st,id,1);L.grade(st,id,false,1,0);L.grade(st,id,false,1,0);
 A(has(2));L.grade(st,id,true,2,0);A(has(3));L.grade(st,id,true,3,0);A.equal(st.it[id].t,0);A.equal(st.it[id].nl,3+L.GAP[2]);
}
{ // a mix-up brings both back in the next level, each offered against the other
 const st=L.blank(),[a,b]=L.CARDS;for(const c of[a,b]){L.add(st,c.id,1);L.grade(st,c.id,true,1,0)}
 L.confuse(st,a.id,b.id,1);A.equal(st.it[b.id].nl,2);
 for(let i=0;i<20;i++)A(L.options(st,a.id,'name',3,rnd).includes(b.id)&&L.options(st,b.id,'name',3,rnd).includes(a.id));
}
{ // leaving level 1 in the middle does not pile up more new muscles
 const st=L.blank();for(const id of L.intro(st,1))L.add(st,id,1);
 A.equal(L.compose(st,1,0,rnd).filter(t=>t.k==='meet').length,2);
}
console.log('ok');
