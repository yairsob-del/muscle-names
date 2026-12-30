// Makes layers.json. Started by `node build.mjs layers`.
// Finds how deep each part lies. A muscle is in the first layer where, from some direction, at least 40% of the
// side facing the viewer can be seen. That layer is then removed and the next one is measured. Bones always stay.
import {THREE,zanatomy} from './zanatomy.js';
export default async function measure(SIZE=1600){
  const m=await zanatomy(),host=new THREE.Scene();
  m.parts=m.parts.filter(p=>p.kind!='attach'||void p.mesh.removeFromParent());
  host.add(m.root);
  const r=new THREE.WebGLRenderer({antialias:false});r.setSize(SIZE,SIZE,false);r.setPixelRatio(1);
  const rt=new THREE.WebGLRenderTarget(SIZE,SIZE),px=new Uint8Array(SIZE*SIZE*4);
  const cam=new THREE.OrthographicCamera(-.95,.95,.95,-.95,.1,6),dirs=[];
  for(const [y,n] of [[0,12],[.5,8],[-.5,8]])for(let i=0;i<n;i++){const a=i/n*2*Math.PI;dirs.push(new THREE.Vector3(Math.sin(a),y,Math.cos(a)).normalize())}
  const was=m.parts.map(p=>p.mesh.material),v=new THREE.Vector3();
  m.parts.forEach((p,i)=>{
    const id=i+1;p.mesh.material=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Vector3((id&255)/255,(id>>8)/255,0)}},
      vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}'});
    p.s=sample(THREE,p.mesh,300);
  });
  const out={},left=new Set(m.parts.filter(p=>p.kind=='muscle'));
  for(let l=1;l<=3&&left.size;l++){
    for(const p of m.parts)p.mesh.visible=p.kind=='bone'||left.has(p);
    const best=new Map();
    for(const d of dirs){
      cam.position.copy(d).multiplyScalar(3).add(v.set(0,.88,0));cam.lookAt(0,.88,0);cam.updateMatrixWorld();
      r.setRenderTarget(rt);r.setClearColor(0,0);r.clear();r.render(host,cam);r.readRenderTargetPixels(rt,0,0,SIZE,SIZE,px);
      left.forEach(p=>{
        const id=m.parts.indexOf(p)+1;let face=0,see=0;
        for(const [q,n] of p.s){
          if(n.dot(d)<.15)continue;face++;v.copy(q).project(cam);
          const x=Math.round((v.x+1)/2*SIZE),y=Math.round((v.y+1)/2*SIZE);
          near:for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const o=((y+a)*SIZE+x+b)*4;if(px[o]+px[o+1]*256==id){see++;break near}}
        }
        const f=face>8?see/face:0,w=best.get(p);if(!w||f>w[0])best.set(p,[f,d]);
      });
    }
    const gone=new Set();
    for(const [p,[f,d]] of best){
      if(l<3&&f<.4)continue;
      const dir=[p.side=='right'?-d.x:d.x,d.y,d.z].map(n=>+n.toFixed(2)),o=out[p.id];
      if(!o||l<o.l||(l==o.l&&f>o.f))out[p.id]={l,f:+f.toFixed(2),d:dir};
      gone.add(p.id);
    }
    for(const p of [...left])if(gone.has(p.id))left.delete(p);
  }
  m.parts.forEach((p,i)=>{p.mesh.material=was[i];p.mesh.visible=true;delete p.s});
  r.dispose();rt.dispose();
  return out;
}

// Points spread evenly by area. Taking vertices instead would favour thin tendons, which have many of them.
export function sample(THREE,mesh,n){
  const g=mesh.geometry,P=g.attributes.position,N=g.attributes.normal,ix=g.index,T=(ix||P).count/3,at=i=>ix?ix.getX(i):i;
  const p=[0,1,2].map(()=>new THREE.Vector3()),sum=new Float32Array(T),nm=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);let total=0,seed=1;
  const corner=(t,a=P)=>p.forEach((v,k)=>v.fromBufferAttribute(a,at(t*3+k)));
  for(let t=0;t<T;t++){corner(t);sum[t]=total+=p[1].sub(p[0]).cross(p[2].sub(p[0])).length()}
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647,mix=(a,b)=>p[0].clone().multiplyScalar(1-a-b).addScaledVector(p[1],a).addScaledVector(p[2],b);
  return Array.from({length:n},()=>{
    const x=rnd()*total;let lo=0,hi=T-1;while(lo<hi){const m=lo+hi>>1;if(sum[m]<x)lo=m+1;else hi=m}
    let a=rnd(),b=rnd();if(a+b>1){a=1-a;b=1-b}
    corner(lo);const q=mix(a,b).applyMatrix4(mesh.matrixWorld);corner(lo,N);
    return [q,mix(a,b).applyMatrix3(nm).normalize()];
  });
}
