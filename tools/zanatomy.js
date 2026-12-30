// Loads the Z-Anatomy files as one list of parts, on a body scaled to 1.75 m. The body's left is +x, and it faces +z.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {isSoft,muscleOf} from './names.js';
export {THREE};
const gltf=new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('node_modules/three/examples/jsm/libs/draco/'));
const load=async n=>{const s=(await gltf.loadAsync('model/'+n+'.glb')).scene,a=[];s.updateMatrixWorld(true);s.traverse(o=>o.isMesh&&a.push(o));return a};
const part=(mesh,id,name,side,kind)=>({mesh,id,name,side,kind});
export async function zanatomy(){
  const f=['muscles.outer','muscles.deep','arm.muscles','bones.outer','bones.deep','arm.bones'],parts=[];
  (await Promise.all(f.map(load))).forEach((g,i)=>{for(const m of g){
    const u=m.userData;
    if(i<3){const t=m.geometry.attributes.uv&&tendon(m.geometry);tint(m.geometry,k=>{const w=t?t[k]:0;return [.68+.22*w,.23+.6*w,.2+.52*w]})}
    parts.push(part(m,u.baseName,muscleOf(u.baseName),u.side,i>2?'bone':isSoft(u.baseName)?'soft':'muscle'));
  }});
  for(const g of await Promise.all(['attachments','arm.attachments'].map(load)))for(const m of g){const u=m.userData;parts.push(part(m,u.originalName,muscleOf(u.muscleBase),/r$/.test(u.originalName)?'right':'left','attach'))}
  const root=new THREE.Group(),box=new THREE.Box3();
  for(const p of parts){const m=p.mesh.matrixWorld.clone();p.mesh.removeFromParent();p.mesh.matrix.copy(m);p.mesh.matrixAutoUpdate=false;root.add(p.mesh);if(p.kind=='bone')box.expandByObject(p.mesh)}
  const k=1.75/(box.max.y-box.min.y),mid=box.getCenter(new THREE.Vector3());
  root.scale.setScalar(k);root.position.set(-mid.x*k,-box.min.y*k,-mid.z*k);root.updateMatrixWorld(true);
  return {parts,root};
}
function tint(geo,rgb){
  const n=geo.attributes.position.count,c=new Uint8Array(n*3);
  for(let i=0;i<n;i++){const v=rgb(i);for(let j=0;j<3;j++)c[i*3+j]=v[j]*255}
  geo.setAttribute('color',new THREE.BufferAttribute(c,3,true));
}
// Tendon is marked per triangle (u = 1), which leaves a jagged edge. Averaging over neighbours makes it fade.
function tendon(geo){
  const P=geo.attributes.position,uv=geo.attributes.uv,ix=geo.index.array,seen=new Map(),id=new Int32Array(P.count);
  for(let i=0;i<P.count;i++){const k=P.getX(i)+','+P.getY(i)+','+P.getZ(i);let j=seen.get(k);if(j==null)seen.set(k,j=seen.size);id[i]=j}
  let w=new Float32Array(seen.size),n=new Float32Array(seen.size);
  for(let i=0;i<P.count;i++){w[id[i]]+=uv.getX(i)>.5;n[id[i]]++}
  w=w.map((x,i)=>x/n[i]);
  for(let r=0;r<4;r++){
    const s=w.slice(),c=new Float32Array(w.length).fill(1);
    for(let i=0;i<ix.length;i+=3)for(let e=0;e<3;e++){const a=id[ix[i+e]],b=id[ix[i+(e+1)%3]];s[a]+=w[b];s[b]+=w[a];c[a]++;c[b]++}
    w=s.map((x,i)=>x/c[i]);
  }
  return Array.from(id,i=>w[i]);
}
