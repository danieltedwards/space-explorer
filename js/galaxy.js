// Builds the miniature galaxy and its visitable star systems.
import {ADD,T,V3,hash,isTouch,rng} from './core.js';
import {starCol,starPos,visSys} from './catalog.js';
import {cloudTex,dotTex,haze} from './textures.js';
import {pointsGeo,starMat,starMats} from './shaders.js';
import {PR} from './renderer.js';
import {CLS,LM,genName,specInfo} from './systems.js';
import {NEAR} from './near-stars.js';
const NEAR_R=1600; // ly: no generated systems this close to the Sun
import {thumbTex} from './credits.js';
import {jet} from './exotic.js';
import {R0,kpcUnits,mwClouds} from './milkyway.js';

// ----- Galaxy (miniature) -----
function buildGalaxy(g){const grp=new T.Group(),r=rng(hash(g.id)),R=g.R,o=[0,0,0,0],mw=g.id==='mw',kpc=kpcUnits(g);
 // The Milky Way gets its real shape (milkyway.js): stars plus glow and dust clouds, which carry the arms and lanes.
 if(mw){const c=mwClouds(rng(hash('mwc')),kpc,isTouch?2600:6500,isTouch?1500:3400,innerHeight*PR*.3);grp.add(c.glow,c.dust);for(const p of [c.glow,c.dust])starMats.push(p.material);grp.userData.mwc={glow:c.glow.material,dust:c.dust.material,kpc}}
 const N=mw?(isTouch?26000:52000):isTouch?16000:28000,p=new Float32Array(N*3),c=new Float32Array(N*3),z=new Float32Array(N);
 for(let i=0;i<N;i++){starPos(g,r,o);p.set([o[0],o[1],o[2]],i*3);const k=starCol(g,r,o[3]),f=o[3]<.05?.34:.6;c.set([k[0]*f,k[1]*f,k[2]*f],i*3);z[i]=.8+r()*1.1}
 grp.add(new T.Points(pointsGeo(p,c,z),starMat(1,2.4,0)));
 if(!mw){const hz=new T.Mesh(new T.PlaneGeometry(R*2.4,R*2.4),new T.MeshBasicMaterial({map:haze(g),transparent:true,opacity:.1,blending:ADD,depthWrite:false,side:T.DoubleSide}));hz.rotation.x=-Math.PI/2;grp.add(hz);grp.userData.hz=hz.material}
 const NC=[[1,.42,.68],[.45,.62,1],[.4,1,.88],[1,.6,.45]];
 const spr=(col,sc,op,x,y,z,tex)=>{const m=new T.SpriteMaterial({map:tex,color:new T.Color(...col),transparent:true,opacity:op,blending:ADD,depthWrite:false});m.rotation=r()*6.28;const sp=new T.Sprite(m);sp.position.set(x,y,z);sp.scale.set(sc,sc,1);grp.add(sp);return sp};
 if(g.kind!=='elliptical'&&!mw)for(let i=0;i<(g.kind==='irregular'?16:26);i++){let k=0;do starPos(g,r,o);while(o[3]<.25&&++k<20);spr(NC[(r()*4)|0],R*(.05+r()*.1),.05+r()*.06,o[0],o[1],o[2],cloudTex)}
 const csz=mw?R*.11:R*(g.kind==='sombrero'?.7:g.kind==='irregular'?.25:.32);grp.userData.core={sp:spr(g.core,csz,mw?.3:.4,0,0,0,dotTex),op:mw?.3:.4,sz:csz};
 // M87's jet, about 5,000 ly long (the galaxy is about 132,000 ly across)
 if(g.id==='m87'){const jg=new T.Group();jg.rotation.set(.9,0,-.6);grp.add(jg);const j=jet(jg,5000/(g.dia/(2*R)),6,[.5,.65,1],400,false);grp.userData.tick=(dt,t)=>j.tick(t)}
 if(g.kind==='sombrero'){const ring=new T.Mesh(new T.RingGeometry(R*.5,R*.8,96),new T.MeshBasicMaterial({color:0x0a0604,transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;grp.add(ring)}
 // visitable star systems
 const rs=rng(hash(g.id)+11),S=g.id==='mw'?(isTouch?900:1400):(isTouch?450:700),sys=[];
 for(let i=0;i<S;i++){starPos(g,rs,o);const q=rs(),cls=q<.35?'M':q<.6?'K':q<.8?'G':q<.92?'F':'B';sys.push({i,name:genName(rs),cls,pos:new V3(o[0],o[1],o[2]),seed:hash(g.id+':'+i)})}
 let place=L=>new V3(L.at[0]*R,L.at[1]*R,L.at[2]*R);
 if(g.id==='mw'){sys[0]={i:0,name:'Sol',cls:'G',pos:new V3(R0*kpc,.02*kpc,0),seed:1,sol:true}; // 8.15 kpc out, about 20 pc above the plane
  const sol=sys[0].pos,ec=new V3().sub(sol).setY(0).normalize(),up=new V3(0,1,0),e90=new V3().crossVectors(up,ec).normalize(),u=g.dia/(2*R);
  // Real stars near the Sun (HYG catalog + known exoplanets), at their real galactic positions. They replace generated
  // systems in the Sun's neighborhood. Saved-progress keys use 100000+row so other systems keep theirs.
  const RS=NEAR_R/u;for(let k=sys.length-1;k>0;k--)if(sys[k].pos.distanceTo(sol)<RS)sys.splice(k,1);
  NEAR.forEach((R,j)=>{const [x,y,z]=R[2],sp=specInfo(R[3][0][1]);sys.push({i:100000+j,name:R[0],cls:sp.c,real:R,pos:sol.clone().addScaledVector(ec,x/u).addScaledVector(e90,y/u).addScaledVector(up,z/u),seed:hash('real:'+R[0])})});
  place=L=>{const l=L.l*Math.PI/180,b=L.b*Math.PI/180,d=L.d/u;return L.center?new V3():sol.clone().addScaledVector(ec,Math.cos(b)*Math.cos(l)*d).addScaledVector(e90,Math.cos(b)*Math.sin(l)*d).addScaledVector(up,Math.sin(b)*d)}}
 // Real landmarks: Milky Way ones by galactic coordinates and distance from the Sun, others by a rough spot in their galaxy.
 // Milky Way landmarks come first in LM, so k (part of the saved-progress key) stays the same as before.
 LM.filter(L=>(L.gal||'mw')===g.id).forEach((L,k)=>{const pos=place(L);
  sys.push({i:S+k,name:L.name,lm:L,pos,seed:hash(L.gal?'lm'+L.name:'lm'+k)});
  if(L.img&&L.kind!=='star'){const m=new T.SpriteMaterial({map:thumbTex(L.img),transparent:true,opacity:.85,blending:ADD,depthWrite:false});const sp=new T.Sprite(m);sp.position.copy(pos);const sc=L.kind==='cluster'?11:L.big?20:14;sp.scale.set(sc,sc,1);grp.add(sp)}
  else if(L.kind==='nebula'||L.kind==='cluster')spr(L.col,L.kind==='cluster'?10:16,.45,pos.x,pos.y,pos.z,cloudTex)});
 const n=sys.length,sp=new Float32Array(n*3),sc=new Float32Array(n*3),ssz=new Float32Array(n),smk=new Float32Array(n);
 sys.forEach((s,i)=>{sp.set([s.pos.x,s.pos.y,s.pos.z],i*3);sc.set(s.lm?s.lm.col:CLS[s.cls].c,i*3);ssz[i]=s.lm?6:s.real&&!s.real[4].length?3:s.cls==='B'||s.cls==='O'?5:s.cls==='M'||s.cls==='D'?3:4;smk[i]=s.lm?3:visSys.has(g.id+':'+s.i)?2:s.real&&!s.real[4].length?0:1});
 // System stars use "over" blending (premultiplied), so a dense clump can never add up past its brightest star.
 // hl marks the few systems that carry a label right now; only those (and landmarks) draw a ring.
 const sg=pointsGeo(sp,sc,ssz,smk);sg.setAttribute('hl',new T.BufferAttribute(new Float32Array(n),1));sys.forEach((s,i)=>s.gi=i);
 const sm=starMat(3,24,1,0,true);grp.add(new T.Points(sg,sm));grp.userData.sysGeo=sg;grp.userData.sysMat=sm;
 return{grp,sys}}

// Local scale. Real star neighborhoods (the Sun's) are packed far tighter than the generated ones: stars a few
// light-years apart are a tenth of the ship's length at the galaxy's normal scale. So the ship, camera, speeds and
// ranges shrink by k where systems are dense, set from the distance to the 6th-nearest system: about 15 units
// (1 at generated spacing), down to 0.03 inside the Sun's neighborhood. Stars then sit many ship lengths apart.
const K_MIN=.03;
function densityK(systems,pos){const b=[1e9,1e9,1e9,1e9,1e9,1e9];
 for(const s of systems){const d=s.pos.distanceToSquared(pos);if(d<b[5]){let i=5;while(i>0&&b[i-1]>d){b[i]=b[i-1];i--}b[i]=d}}
 return Math.min(1,Math.max(K_MIN,Math.sqrt(b[5])/15))}

export {buildGalaxy,densityK};
