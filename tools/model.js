// Makes the light model of the game from Z-Anatomy. Runs in a browser page, started by build.mjs.
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {MeshoptSimplifier as S} from 'three/addons/libs/meshopt_simplifier.module.js';
import {sample} from './measure.js';
import {THREE,zanatomy} from './zanatomy.js';
import {LIST,ATTACH} from '../3d/muscles.js';
const JOIN={'Extensor carpi radialis longus':'Extensor carpi radialis','Extensor carpi radialis brevis':'Extensor carpi radialis',Iliacus:'Iliopsoas','Psoas major':'Iliopsoas'};
export default async function build(){
  await S.ready;const m=await zanatomy();
  const layers=await fetch('layers.json').then(r=>r.json()),groups=new Map(),sym=[];
  const put=(k,p)=>{if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p)};
  for(const p of m.parts){
    const n=JOIN[p.name]||p.name,half=p.side=='midline'?'mid':'half';
    if(p.kind=='attach'){if(p.side=='left'&&ATTACH.includes(n))put((p.mesh.userData.attachmentKind=='origin'?'o:':'i:')+n,p);continue}
    if(p.side=='right')continue;
    if(p.kind=='bone')put('bone:'+half,p);
    else if(p.kind=='soft'){if(/calcaneal|linea alba|extensor digitorum longus/i.test(p.id))put('soft:'+half,p)}
    else if(LIST.includes(n))put('m:'+n+(half=='mid'?':mid':''),p);
    else put('x'+(layers[p.id]?.l||1)+':'+half,p);
  }
  // Is the right side really a mirror of the left?
  for(const p of m.parts)if(p.kind=='muscle'&&p.side=='left'){const q=m.parts.find(q=>q.id==p.id&&q.side=='right'&&q.kind=='muscle');if(!q){sym.push(p.id+' no right');continue}
    const a=new THREE.Box3().setFromObject(p.mesh),b=new THREE.Box3().setFromObject(q.mesh),d=Math.max(Math.abs(a.min.x+b.max.x),Math.abs(a.max.x+b.min.x),Math.abs(a.min.y-b.min.y),Math.abs(a.max.y-b.max.y));if(d>.006)sym.push(p.id+' '+Math.round(d*1000)+'mm')}
  const out=[],pos=[],ten=[],idx=[];let v0=0,i0=0,before=0;
  for(const [k,ps] of groups){
    const P=[],T=[],I=[];
    for(const p of ps){
      let g=new THREE.BufferGeometry(),a=p.mesh.geometry;
      const uv=a.attributes.color,w=new Float32Array(a.attributes.position.count);
      if(k[0]=='m'||k[0]=='x')for(let i=0;i<w.length;i++)w[i]=uv?Math.min(1,Math.max(0,(uv.getY(i)-.23)/.6)):0;
      // average the tendon weight of vertices that share a place, so they can be welded
      const q=a.attributes.position,at=new Map();for(let i=0;i<w.length;i++){const s=q.getX(i)+','+q.getY(i)+','+q.getZ(i);const o=at.get(s)||[0,0];o[0]+=w[i];o[1]++;at.set(s,o)}
      for(let i=0;i<w.length;i++){const o=at.get(q.getX(i)+','+q.getY(i)+','+q.getZ(i));w[i]=o[0]/o[1]}
      g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(Array.from({length:w.length*3},(_,i)=>q.getComponent(i/3|0,i%3))),3));g.setAttribute('t',new THREE.BufferAttribute(w,1));g.setIndex(a.index?Array.from(a.index.array):null);
      g.applyMatrix4(p.mesh.matrixWorld);g=mergeVertices(g,1e-5);
      const ix=new Uint32Array(g.index.array),ratio=k[0]=='x'?.25:k[0]=='b'?.35:k[0]=='m'?.55:.6;before+=ix.length/3;
      const [r]=S.simplify(ix,g.attributes.position.array,3,Math.max(36,Math.floor(ix.length*ratio/3)*3),k[0]=='x'?.03:.012);
      const flip=p.mesh.matrixWorld.determinant()<0,used=new Map(),base=P.length/3;
      for(let i=0;i<r.length;i+=3)for(const j of flip?[0,2,1]:[0,1,2]){const o=r[i+j];let u=used.get(o);if(u==null){used.set(o,u=used.size);for(let c=0;c<3;c++)P.push(g.attributes.position.array[o*3+c]);T.push(g.attributes.t.array[o])}I.push(base+u)}
    }
    out.push({k,v:[v0,T.length],i:[i0,I.length]});v0+=T.length;i0+=I.length;
    for(const x of P)pos.push(Math.round(x*16000));for(const t of T)ten.push(Math.round(t*255));for(const i of I)idx.push(i);
  }
  const bytes=new Uint8Array(new Blob([new Int16Array(pos),new Uint32Array(idx),new Uint8Array(ten)]).size),b1=new Uint8Array(new Int16Array(pos).buffer);
  // positions first, padded to 4 bytes, then indices, then tendon weights
  const pad=(4-b1.length%4)%4,all=new Uint8Array(b1.length+pad+idx.length*4+ten.length);
  all.set(b1);all.set(new Uint8Array(new Uint32Array(idx).buffer),b1.length+pad);all.set(ten,b1.length+pad+idx.length*4);
  const gz=new Uint8Array(await new Response(new Blob([all]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  const see=look(THREE,out,pos,idx);
  let s='';for(let i=0;i<gz.length;i+=32768)s+=String.fromCharCode(...gz.subarray(i,i+32768));
  return {bin:btoa(s),json:{scale:16000,vertices:v0,indices:i0,groups:out,dirs:see.dirs,see:see.out},info:{before:Math.round(before),after:i0/3,groups:out.length,gz:gz.length,sym}};
}
// For every muscle: the layer that uncovers it, and from which directions at least 35% of its facing side is seen then.
function look(THREE,groups,pos,idx,SIZE=1600){
  const scene=new THREE.Scene(),parts=[];
  for(const g of groups){
    if(/^[oi]:/.test(g.k))continue;
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos.slice(g.v[0]*3,(g.v[0]+g.v[1])*3).map(x=>x/16000),3));geo.setIndex(idx.slice(g.i[0],g.i[0]+g.i[1]));geo.computeVertexNormals();
    for(const s of g.k.endsWith('mid')?[1]:[1,-1]){
      const id=parts.length+1,mesh=new THREE.Mesh(geo,new THREE.ShaderMaterial({side:2,uniforms:{c:{value:new THREE.Vector3((id&255)/255,(id>>8)/255,0)}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}'}));
      mesh.scale.x=s;mesh.updateMatrixWorld();scene.add(mesh);const x=/^x(\d)/.exec(g.k);
      parts.push({id,mesh,s,n:g.k[0]=='m'?g.k.split(':')[1]:null,l:g.k[0]=='b'?9:g.k[0]=='s'?1:x?+x[1]:0,pts:g.k[0]=='m'&&s==1?sample(THREE,mesh,400):null});
    }
  }
  const r=new THREE.WebGLRenderer();r.setSize(SIZE,SIZE,false);const rt=new THREE.WebGLRenderTarget(SIZE,SIZE),px=new Uint8Array(SIZE*SIZE*4),cam=new THREE.OrthographicCamera(-.95,.95,.95,-.95,.1,6),v=new THREE.Vector3(),dirs=[],out={};
  for(const [y,n] of [[0,16],[.4,12],[-.35,12]])for(let i=0;i<n;i++){const a=i/n*2*Math.PI;dirs.push(new THREE.Vector3(Math.sin(a),y,Math.cos(a)).normalize())}
  const left=new Set(parts.filter(p=>p.pts));
  for(let l=1;l<=3;l++){
    const f=new Map([...left].map(p=>[p,[]]));
    for(const p of parts)p.mesh.visible=!(p.l&&p.l<l)&&!(p.n&&out[p.n]?.l<l);
    for(const d of dirs){
      cam.position.copy(d).multiplyScalar(3).add(v.set(0,.88,0));cam.lookAt(0,.88,0);cam.updateMatrixWorld();r.setRenderTarget(rt);r.setClearColor(0,0);r.clear();r.render(scene,cam);r.readRenderTargetPixels(rt,0,0,SIZE,SIZE,px);
      for(const p of left){let a=0,s=0;for(const [q,n] of p.pts){if(n.dot(d)<.15)continue;a++;v.copy(q).project(cam);const x=Math.round((v.x+1)/2*SIZE),y=Math.round((v.y+1)/2*SIZE);
        near:for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const o=((y+i)*SIZE+x+j)*4;if(px[o]+px[o+1]*256==p.id){s++;break near}}}
        f.get(p).push(a>12?s/a:0)}
    }
    for(const [p,a] of f){const best=Math.max(...a);if(best<.6&&l<3)continue;
      out[p.n]={l,b:a.indexOf(best),f:+best.toFixed(2),d:a.flatMap((x,i)=>x>=Math.min(.35,best*.8)?[i]:[])};left.delete(p)}
  }
  // Origin and insertion marks on the bare bones: a = directions from which both are seen, w = share seen at best.
  const bones=parts.filter(p=>p.l==9),marks=[];
  for(const p of parts)p.mesh.visible=bones.includes(p);
  for(const g of groups)if(/^[oi]:/.test(g.k)){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos.slice(g.v[0]*3,(g.v[0]+g.v[1])*3).map(x=>x/16000),3));geo.setIndex(idx.slice(g.i[0],g.i[0]+g.i[1]));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo);mesh.updateMatrixWorld();marks.push({k:g.k[0],n:g.k.slice(2),pts:sample(THREE,mesh,120),f:[]})}
  const bm=new THREE.ShaderMaterial({side:2,vertexShader:'varying float z;void main(){vec4 p=modelViewMatrix*vec4(position,1.);z=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'varying float z;void main(){float d=z/6.*255.;gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);}'});
  for(const p of bones)p.mesh.material=bm;
  for(const d of dirs){
    cam.position.copy(d).multiplyScalar(3).add(v.set(0,.88,0));cam.lookAt(0,.88,0);cam.updateMatrixWorld();r.setClearColor(0xffffff,1);r.clear();r.render(scene,cam);r.readRenderTargetPixels(rt,0,0,SIZE,SIZE,px);
    for(const m of marks){let s=0;for(const [q] of m.pts){const z=-v.copy(q).applyMatrix4(cam.matrixWorldInverse).z;v.copy(q).project(cam);const o=(Math.round((v.y+1)/2*SIZE)*SIZE+Math.round((v.x+1)/2*SIZE))*4;if(z<(px[o]+px[o+1]/255)/255*6+.006)s++}m.f.push(s/m.pts.length)}
  }
  for(const o of marks.filter(m=>m.k=='o')){const i=marks.find(m=>m.k=='i'&&m.n==o.n);if(!i)continue;const both=o.f.map((x,j)=>Math.min(x,i.f[j])),w=Math.max(...both);out[o.n].w=+w.toFixed(2);out[o.n].a=both.flatMap((x,j)=>x>=Math.max(.3,w*.7)?[j]:[])}
  r.dispose();return {dirs:dirs.map(d=>d.toArray().map(x=>+x.toFixed(3))),out};
}
