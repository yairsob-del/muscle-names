// Learning engine. No DOM here, so test.js can run it in Node.
if(typeof module!=='undefined')Object.assign(globalThis,require('./data.js'));
const TOTAL=200,DAY=864e5,NEW_PER_DAY=6;
const GAP=[1,2,4,8,15,25,40,60,90];           // levels until a card returns, by strength
const card=id=>CARDS.find(c=>c.id===id);

const isTest=n=>n%10===0&&n<=TOTAL;
// One group (body region) at a time, one new muscle per level. Shaky knowledge first gets up to two levels without a new one. Every 5th level only looks back.
const shaky=(st,n)=>{const all=Object.values(st.it),open=all.filter(q=>q.t);return(open.length>1||open.some(q=>q.t>1))&&n-Math.max(...all.map(q=>q.i))<3};
function intro(st,n){
 if(n%5===0)return[];
 const begun=Object.keys(st.it).filter(id=>card(id)&&st.it[id].i===n); // the level was left in the middle
 const count=n===1?2:shaky(st,n)?0:1,on=new Set(Object.keys(st.it).map(id=>card(id)?.r)),left=CARDS.filter(c=>!st.it[c.id]);
 const r=(left.find(c=>on.has(c.r))||left[0])?.r; // finish an open group before starting another
 return[...begun.filter(id=>!(st.it[id].ok+st.it[id].no)),...left.filter(c=>c.r===r).slice(0,Math.max(0,count-begun.length)).map(c=>c.id)];
}

const blank=()=>({v:1,lv:1,it:{},day:'',fresh:0});
// it[id] = s strength, nl next level, iv interval in days, d due time, i intro level, ok / no first-try counts, t open mistakes, x the muscle it was last mixed up with, l last level seen
const add=(st,id,n)=>st.it[id]??={s:0,nl:n,iv:0,d:0,i:n,ok:0,no:0,t:0};

const ready=(q,n,now)=>n>=q.nl||q.iv>0&&now>=q.d;
function grade(st,id,ok,n,now){
 const q=add(st,id,n);q.l=n;
 if(ok){
  q.ok++;
  // every open mistake costs one more visit, level after level, before the long gaps resume
  if(ready(q,n,now)){q.s=Math.min(8,q.s+1);q.t=Math.max(0,q.t-1);q.nl=n+(q.t?1:GAP[q.s])}
  if(now>=q.d){q.iv=q.iv?Math.min(120,q.iv*2.2):1;q.d=now+q.iv*DAY-4*36e5} // 4 h early, so "tomorrow" works at any hour
 }else{
  q.no++;q.t=Math.min(4,q.t+1);q.s=Math.max(0,q.s-2);q.nl=n+1;q.iv=Math.max(1,q.iv*.35);q.d=now+q.iv*DAY-4*36e5;
 }
}
// Mixed up two muscles: both return in the next level, and each is offered against the other.
function confuse(st,id,other,n){
 const a=st.it[id],b=st.it[other];if(!a||id===other)return;
 a.x=other;if(b){b.x=id;b.nl=Math.min(b.nl,n+1);b.l=0}
}
const due=(st,now)=>Object.keys(st.it).filter(id=>card(id)&&st.it[id].d<=now).sort((a,b)=>st.it[a].d-st.it[b].d);
function rank(st,n,now){ // open mistakes first, then most overdue by levels or by days
 const u=q=>Math.max((n-q.nl+GAP[q.s])/GAP[q.s],q.iv?(now-q.d)/(q.iv*DAY)+1:0)-q.s/100+q.t*100;
 return Object.keys(st.it).filter(card).sort((a,b)=>u(st.it[b])-u(st.it[a]));
}
const shuffle=(a,rnd=Math.random)=>{a=[...a];for(let i=a.length;i>1;){const j=rnd()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};

function compose(st,n,now,rnd=Math.random,replay=false){
 const fresh=replay?[]:intro(st,n),q=id=>({k:'q',id}),ranked=rank(st,n,now).filter(id=>!fresh.includes(id));
 const back=ranked.filter(id=>ready(st.it[id],n,now)).slice(0,7),seen=id=>st.it[id].nl-(st.it[id].t?1:GAP[st.it[id].s]);
 const fill=k=>[...back,...ranked.filter(id=>!back.includes(id)).sort((a,b)=>seen(a)-seen(b)).slice(0,Math.max(0,k-back.length))]; // longest unseen
 if(isTest(n)&&!replay)return shuffle(fill(10),rnd).map(q);
 if(fresh.length){ // meet the new one, look back, ask it, then check the whole group with it
  const mates=ranked.filter(id=>card(id).r===card(fresh[0]).r).slice(0,5-fresh.length),on=[...fresh,...mates];
  const old=shuffle(back.filter(id=>!on.includes(id)&&(st.it[id].t||st.it[id].l!==n-1)).slice(0,4),rnd),first=old.length?old.slice(0,2):mates.slice(0,1);
  return[...fresh.map(id=>({k:'meet',id})),...[...first,...shuffle(fresh,rnd),...old.slice(2)].map(q),
   ...on.length>2?[{k:'board',r:card(fresh[0]).r,ids:shuffle(on,rnd)}]:[...mates.filter(id=>!first.includes(id)),...fresh].map(q)];
 }
 const ids=fill(5);                   // nothing new to teach: a short level
 const regions={};for(const id of ranked)(regions[card(id).r]??=[]).push(id);
 const hits=r=>regions[r].slice(0,6).filter(id=>ids.includes(id)).length;
 const pick=n%2&&Object.keys(regions).filter(r=>regions[r].length>=3).sort((a,b)=>hits(b)-hits(a))[0];
 if(!pick)return shuffle(ids,rnd).map(q);
 const on=regions[pick].slice(0,6);
 return[...shuffle(ids.filter(id=>!on.includes(id)),rnd).map(q),{k:'board',r:pick,ids:shuffle(on,rnd)}];
}
const composeReview=(st,now,rnd)=>shuffle(due(st,now).slice(0,12),rnd).map(id=>({k:'q',id}));

// The question gets harder with the strength of the card.
const LADDER=['point','name','action','build','free'];
function form(st,id,rnd=Math.random){
 const s=st.it[id].s,f=s<LADDER.length?LADDER[s]:['build','free','action'][rnd()*3|0];
 return{f,k:Math.min(5,3+s)};
}
// Wrong options: other muscles, learned ones and look-alike names first as the card gets stronger.
function options(st,id,f,k,rnd=Math.random){
 const c=card(id),s=st.it[id].s,seen=new Set([c.name]);
 let pool=shuffle(CARDS,rnd).filter(o=>o.id!==id&&(f!=='point'||o.r===c.r)&&!(f==='action'&&o.codes.some(x=>c.codes.includes(x))));
 const alike=o=>o.name.split(' ').some(w=>c.name.split(' ').includes(w));
 const w=o=>(st.it[o.id]?4:0)+(o.r===c.r?2:0)+(s>=3&&alike(o)?3:0)+(o.id===st.it[id].x?20:0);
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
if(typeof module!=='undefined')module.exports={TOTAL,DAY,GAP,isTest,intro,blank,add,grade,confuse,shaky,due,rank,compose,composeReview,form,options,tiles,parts,card,CARDS,REGIONS,FACTS,LADDER};
