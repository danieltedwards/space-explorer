// Background sky that follows the camera: distant stars, other galaxies, the galactic band.
import {ADD,T,V3,gauss,hash,rng} from './core.js';
import {GAL,starCol} from './catalog.js';
import {haze} from './textures.js';
import {scene} from './renderer.js';
import {pointsGeo,starMat} from './shaders.js';

// ===== Sky (follows camera) =====
const sky=new T.Group();scene.add(sky);const SKY=14000;
{const n=2600,p=new Float32Array(n*3),c=new Float32Array(n*3),z=new Float32Array(n),r=rng(5);for(let i=0;i<n;i++){const u=r()*2-1,a=r()*6.283,s=Math.sqrt(1-u*u);p.set([Math.cos(a)*s*SKY,u*SKY,Math.sin(a)*s*SKY],i*3);const b=.45+r()*.55;c.set([b*.85,b*.9,b],i*3);z[i]=1+r()*1.5}
 sky.add(new T.Points(pointsGeo(p,c,z),starMat(1,3.4,0,SKY)))}
let skyBand=null;const skyGals=new T.Group();sky.add(skyGals);
const rp=g=>new V3(Math.cos(g.ang)*g.dist,g.dist*.06*Math.sin(g.ang*3),Math.sin(g.ang)*g.dist);
function buildSky(cur){while(skyGals.children.length){const s=skyGals.children[0];s.material.dispose();skyGals.remove(s)}
 for(const g of GAL){if(g===cur)continue;const v=rp(g).sub(rp(cur)),d=v.length(),ang=g.dia/d,sc=Math.min(SKY*.7,Math.max(SKY*.014,ang*SKY*1.4));
  const m=new T.SpriteMaterial({map:haze(g),transparent:true,opacity:Math.min(.95,.45+ang*4),blending:ADD,depthWrite:false});m.rotation=(hash(g.id)%628)/100;const s=new T.Sprite(m);s.position.copy(v.normalize().multiplyScalar(SKY*.9));s.scale.set(sc,sc,1);skyGals.add(s)}
 if(skyBand){sky.remove(skyBand);skyBand.geometry.dispose()}
 const n=7000,p=new Float32Array(n*3),c=new Float32Array(n*3),z=new Float32Array(n),r=rng(hash(cur.id)+21);
 for(let i=0;i<n;i++){const a=r()*6.283,lat=gauss(r)*(cur.kind==='irregular'?.35:.09),cl=Math.cos(lat);p.set([Math.cos(a)*cl*SKY*.95,Math.sin(lat)*SKY*.95,Math.sin(a)*cl*SKY*.95],i*3);const k=starCol(cur,r,r());c.set(k.map(v=>v*1.1),i*3);z[i]=.7+r()*1.2}
 skyBand=new T.Points(pointsGeo(p,c,z),starMat(.7,2.4,0,SKY*.95));skyBand.rotation.set(.5,.2,.3);sky.add(skyBand)}
export {buildSky,rp,sky,skyBand,skyGals};
