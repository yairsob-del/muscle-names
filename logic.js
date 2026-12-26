// Learning engine. No DOM here, so test.js can run it in Node.
if(typeof module!=='undefined')Object.assign(globalThis,require('./data.js'));
const TOTAL=200,DAY=864e5,NEW_PER_DAY=4,PASS=.8;
const GAP=[1,1,2,3,5,8,13,21,34];           // levels until a card returns, by strength
const card=id=>CARDS.find(c=>c.id===id);

// Which cards a level introduces. Every 10th level is a test; the rest add at most one card, the first adds two.
function plan(n){
 if(n%10===0||n>TOTAL)return{type:n>TOTAL?'practice':'test',intro:[]};
 const upto=j=>j<0?0:Math.min(CARDS.length,2+Math.floor(j*(CARDS.length-2)/152)),j=n-1-Math.floor((n-1)/10);
 const intro=CARDS.slice(upto(j-1),upto(j)).map(c=>c.id);
 return{type:intro.length?'new':'practice',intro};
}

const blank=()=>({v:1,lv:1,it:{},day:'',fresh:0});
// it[id] = s strength, nl next level, iv interval in days, d due time, i intro level, ok / no first-try counts
const add=(st,id,n)=>st.it[id]??={s:0,nl:n,iv:0,d:0,i:n,ok:0,no:0};

function grade(st,id,ok,n,now){
 const q=add(st,id,n);
 if(ok){
  q.ok++;
  if(n>=q.nl||(q.i===n&&q.s<2)){q.s=Math.min(8,q.s+1);q.nl=n+GAP[q.s]}
  if(now>=q.d){q.iv=q.iv?Math.min(120,q.iv*2.2):1;q.d=now+q.iv*DAY-4*36e5} // 4 h early, so "tomorrow" works at any hour
 }else{
  q.no++;q.s=Math.max(0,q.s-2);q.nl=n+1;q.iv=Math.max(1,q.iv*.35);q.d=now+q.iv*DAY-4*36e5;
 }
}
const due=(st,now)=>Object.keys(st.it).filter(id=>card(id)&&st.it[id].d<=now).sort((a,b)=>st.it[a].d-st.it[b].d);
function rank(st,n,now){ // most overdue first, by levels and by days; weaker first on a tie
 const u=q=>Math.max((n-q.nl+GAP[q.s])/GAP[q.s],q.iv?(now-q.d)/(q.iv*DAY)+1:0)-q.s/100;
 return Object.keys(st.it).filter(card).sort((a,b)=>u(st.it[b])-u(st.it[a]));
}
const shuffle=(a,rnd=Math.random)=>{a=[...a];for(let i=a.length;i>1;){const j=rnd()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};

const size=n=>Math.min(10,5+Math.floor(n/30));
function compose(st,n,now,rnd=Math.random,replay=false){
 const p=replay?{type:'practice',intro:[]}:plan(n),len=size(n),q=id=>({k:'q',id}),ranked=rank(st,n,now).filter(id=>!p.intro.includes(id));
 if(p.type==='test')return shuffle(ranked.slice(0,len+2),rnd).map(q);
 if(p.type==='new'){
  const old=shuffle(ranked.slice(0,len-3),rnd).map(q),out=p.intro.map(id=>({k:'meet',id}));
  if(p.intro.length>1)return[...out,...p.intro.map(q),...p.intro.map(q)];
  const id=p.intro[0];               // meet, ask at once, then again after growing gaps
  return[...out,q(id),...old.slice(0,1),q(id),...old.slice(1,3),q(id),...old.slice(3)];
 }
 let ids=ranked.slice(0,len);
 const regions={};for(const id of Object.keys(st.it))if(card(id))(regions[card(id).r]??=[]).push(id);
 const pick=Object.keys(regions).filter(r=>regions[r].length>=3).sort((a,b)=>score(b)-score(a))[0];
 function score(r){return ids.filter(id=>card(id).r===r).length+rnd()}
 const out=shuffle(ids,rnd).map(q);
 while(out.length&&out.length<4)out.push(...shuffle(ids,rnd).map(q));
 if(pick)out.splice(-2,2,{k:'board',r:pick,ids:shuffle(regions[pick],rnd).slice(0,6)});
 return out;
}
const composeReview=(st,now,rnd)=>shuffle(due(st,now).slice(0,12),rnd).map(id=>({k:'q',id}));

// The question gets harder with the strength of the card and, slowly, with the level.
const LADDER=['point','name','point','name','action','build','free'];
function form(st,id,n,rnd=Math.random){
 const s=Math.min(st.it[id].s,1+Math.floor(n/8)),f=s<LADDER.length?LADDER[s]:['build','free','action'][rnd()*3|0];
 return{f,k:Math.min(f==='point'?6:5,(s<2?2:3)+Math.floor(n/50)+(s>4?1:0))};
}
// Wrong options: other muscles, learned ones and look-alike names first as the card gets stronger.
function options(st,id,f,k,rnd=Math.random){
 const c=card(id),s=st.it[id].s,seen=new Set([c.name]);
 let pool=shuffle(CARDS,rnd).filter(o=>o.id!==id&&(f!=='point'||o.r===c.r)&&!(f==='action'&&o.codes.some(x=>c.codes.includes(x))));
 const alike=o=>o.name.split(' ').some(w=>c.name.split(' ').includes(w));
 const w=o=>(st.it[o.id]?4:0)+(o.r===c.r?2:0)+(s>=3&&alike(o)?3:0);
 pool=pool.sort((a,b)=>w(b)-w(a)).filter(o=>f==='point'||!seen.has(o.name)&&seen.add(o.name));
 return shuffle([id,...pool.slice(0,k-1).map(o=>o.id)],rnd);
}
const parts=name=>name.includes(' ')?name.split(' '):name.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]+$|[^aeiouy](?=[^aeiouyh]))?/gi);
function tiles(name,rnd=Math.random){
 const own=parts(name),multi=name.includes(' '),names=[...new Set(CARDS.map(c=>c.name))].filter(x=>x!==name&&x.includes(' ')===multi);
 const extra=shuffle([...new Set(names.flatMap(parts))],rnd).filter(x=>!own.some(o=>o.toLowerCase()===x.toLowerCase()));
 const like=extra.filter(x=>(x[0]===x[0].toUpperCase())===(own[0][0]===own[0][0].toUpperCase())).slice(0,1);
 return shuffle([...own,...like,...extra.filter(x=>!like.includes(x)).slice(0,1)],rnd);
}
if(typeof module!=='undefined')module.exports={TOTAL,DAY,GAP,plan,blank,add,grade,due,rank,compose,composeReview,form,options,tiles,parts,card,CARDS,REGIONS,FACTS,LADDER,PASS};
