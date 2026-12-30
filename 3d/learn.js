// Learning rules of the 3D mode. No DOM and no three.js here, so test3d.mjs can run it in Node.
import {LIST,MUSCLES,ATTACH,DEEP,regionOf} from './muscles.js';
export const DAY=864e5,NEW_PER_DAY=6,LENGTH=10;
const GAP=[0,.5,1,3,7,16,35,70,120];            // days until a muscle returns, by strength
export const blank=()=>({v:1,it:{},day:'',fresh:0,done:0});
// it[name] = s strength, d due time, t open mistakes, x last mixed up with, v last direction shown, ok / no first-try counts
export function parse(text){
  const s=JSON.parse(text);if(s.v!==1||!s.it||typeof s.it!=='object')throw Error('bad save');
  const it={};for(const[n,q]of Object.entries(s.it))if(LIST.includes(n)&&['s','d','t','ok','no'].every(k=>Number.isFinite(q?.[k])))it[n]={...q,s:Math.min(8,Math.max(0,Math.round(q.s)))};
  return{...blank(),it,day:String(s.day||''),fresh:+s.fresh||0,done:+s.done||0};
}
export const add=(st,n,now)=>st.it[n]??={s:0,d:now,t:0,ok:0,no:0};
export function grade(st,n,ok,now){
  const q=add(st,n,now);
  if(ok){q.ok++;if(q.d<=now){if(q.t)q.t--;q.s=Math.min(8,q.s+1);q.d=now+(q.t?.3:GAP[q.s])*DAY}}
  else{q.no++;q.t=Math.min(3,q.t+1);q.s=Math.max(0,q.s-2);q.d=now}
}
export const shuffle=(a,rnd=Math.random)=>{a=[...a];for(let i=a.length;i>1;){const j=rnd()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
export const due=(st,now)=>Object.keys(st.it).filter(n=>st.it[n].d<=now).sort((a,b)=>st.it[b].t-st.it[a].t||st.it[a].d-st.it[b].d);

// known: names already learned in the 2D game. They come first and need no introduction as a new muscle.
export function compose(st,known,now,today,rnd=Math.random){
  const old=due(st,now).slice(0,8),open=Object.values(st.it).filter(q=>q.t).length,fresh=st.day===today?st.fresh:0;
  const started=new Set(Object.keys(st.it).map(regionOf)),rank=n=>(known.has(n)?0:4)+(DEEP[n]&&!MUSCLES[regionOf(n)].some(m=>st.it[m])?2:0)+(started.has(regionOf(n))?0:1);
  const left=LIST.filter(n=>!st.it[n]).sort((a,b)=>rank(a)-rank(b)),room=Math.max(0,LENGTH-old.length);
  let news=[];
  if(open<=2+Object.keys(st.it).length/8){news=left.filter(n=>known.has(n)).slice(0,Math.min(4,room));if(news.length<2)news.push(...left.filter(n=>!known.has(n)).slice(0,Math.min(2-news.length,Math.max(0,NEW_PER_DAY-fresh))))}
  const rest=Object.keys(st.it).filter(n=>!old.includes(n)).sort((a,b)=>st.it[a].d-st.it[b].d).slice(0,Math.max(0,LENGTH-old.length-news.length*2));
  // meet, look at something else, then ask; and ask the new ones once more at the end
  const back=shuffle([...old,...rest],rnd),q=n=>({k:'q',n});
  return[...news.map(n=>({k:'meet',n})),...back.slice(0,2).map(q),...shuffle(news,rnd).map(q),...back.slice(2).map(q),...shuffle(news,rnd).map(n=>({k:'q',n,easy:true}))];
}
// The question gets harder with strength. From 5 on every kind may come.
export function kind(st,n,rnd=Math.random){
  const s=st.it[n].s,hard=ATTACH.includes(n)?'attach':'find';
  return['name','near','find','name',hard][s]??['name','near','find',hard][rnd()*4|0];
}
// see = body.json's data: d lists the directions from which the muscle is really visible.
export function direction(st,n,see,dirs,rnd=Math.random,marks=false){
  const m=see[n],q=st.it[n]||{s:0},dot=(a,b)=>dirs[a].reduce((t,x,i)=>t+x*dirs[b][i],0);
  let c=marks?m.a:m.d;if(q.s<2&&!marks)c=c.filter(i=>dot(i,m.b)>.8);
  const other=c.filter(i=>q.v==null||dot(i,q.v)<.9);if(other.length)c=other; // not the picture of last time
  return c.length?c[rnd()*c.length|0]:m.b;
}
const CLASH=[['Semitendinosus','Semimembranosus','Gracilis','Sartorius'],['Infraspinatus','Teres minor','Supraspinatus']]; // marks lie side by side: not fair to choose between them
export function options(st,n,f,count,rnd=Math.random){
  const w=o=>(regionOf(o)===regionOf(n)?3:0)+(st.it[o]?3:0)+(o===st.it[n]?.x?20:0)+((st.it[n]?.s>=3)&&o.split(' ').some(x=>n.split(' ').includes(x))?3:0);
  const pool=shuffle(LIST.filter(o=>o!==n&&!(f==='attach'&&CLASH.some(c=>c.includes(o)&&c.includes(n)))),rnd).sort((a,b)=>w(b)-w(a));
  return shuffle([n,...pool.slice(0,count-1)],rnd);
}
// Neighbours that lie in the same layer and are visible from the same side.
export function neighbours(n,dir,see,centre,rnd=Math.random){
  const far=o=>Math.hypot(...centre[o].map((x,i)=>x-centre[n][i]));
  return shuffle([n,...LIST.filter(o=>o!==n&&see[o].l===see[n].l&&see[o].d.includes(dir)&&far(o)<.4).sort((a,b)=>far(a)-far(b)).slice(0,3)],rnd);
}
