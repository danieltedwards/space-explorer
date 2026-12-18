// Sol's real small bodies: the asteroid belt, Trojans and Kuiper belt from JPL data (a snapshot of about 1 January 2000),
// dwarf planets, comets Halley and Swift-Tuttle, meteor shower dust streams, and shooting stars near Earth.
import {ADD,T,V3,gauss,isTouch,rng} from './core.js';
import {dotTex} from './textures.js';
import {PR} from './renderer.js';
import {atmMat,outlineMat,planetMat} from './shaders.js';
import {S,tmp} from './state.js';
import {addCraft} from './spacecraft.js';
import {stepK} from './gfx.js';
import {COMETS,DWARFS,PLANET_LON,SB_CLASSES,SHOWERS} from './sol-data.js';

// AU -> game units, the same squeeze as Sol's planets (Earth at 270, Neptune near 1,480).
const SQ=a=>270*Math.sqrt(a);
// Ecliptic (x, y, z north) -> game space (x, z, y): the ecliptic is the game's flat plane.
function toGame(x,y,z,out=new V3()){const r=Math.hypot(x,y,z)||1e-9,k=SQ(r)/r;return out.set(x*k,z*k,y*k)}
const D2R=Math.PI/180;
// Position on an orbit (a, e, i, node, peri) at eccentric anomaly E, in ecliptic AU.
function orbitPos(el,E){const[a,e,i,O,w]=el,ci=Math.cos(i*D2R),si=Math.sin(i*D2R),cO=Math.cos(O*D2R),sO=Math.sin(O*D2R),cw=Math.cos(w*D2R),sw=Math.sin(w*D2R);
 const X=a*(Math.cos(E)-e),Y=a*Math.sqrt(1-e*e)*Math.sin(E);
 return[X*(cw*cO-sw*sO*ci)+Y*(-sw*cO-cw*sO*ci),X*(cw*sO+sw*cO*ci)+Y*(-sw*sO+cw*cO*ci),X*sw*si+Y*cw*si]}
// Where an orbit crosses 1 AU (Earth's distance), picking the crossing nearer the ascending or descending node.
function earthCrossing(el,node){const[a,e,i,O,w]=el,p=a*(1-e*e),c=(p-1)/e;if(Math.abs(c)>1)return null;
 const cands=[Math.acos(c),-Math.acos(c)].map(nu=>{const E=2*Math.atan(Math.sqrt((1-e)/(1+e))*Math.tan(nu/2));return{nu,pos:orbitPos(el,E)}});
 const want=node==='desc'?Math.PI:0;cands.sort((A,B)=>{const d=n=>Math.abs(Math.atan2(Math.sin(n.nu+w*D2R-want),Math.cos(n.nu+w*D2R-want)));return node?d(A)-d(B):Math.abs(A.pos[2])-Math.abs(B.pos[2])});return cands[0].pos}

// Class colors (main belt grey, near-Earth reddish, Trojans green, centaurs violet, Kuiper belt blue).
const CCOL={MBA:[.62,.57,.5],IMB:[.66,.6,.52],OMB:[.58,.55,.5],MCA:[.75,.55,.45],APO:[1,.5,.38],AMO:[.95,.58,.42],ATE:[1,.45,.35],IEO:[1,.45,.35],TJN:[.5,.85,.55],CEN:[.75,.65,1],TNO:[.5,.7,1],HYA:[.85,.75,.5]};
const ptVS=`attribute vec3 ac;attribute float sz;uniform float uScale;varying vec3 vC;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);
 float s=sz*uScale/-mv.z;vA=clamp(s/1.2,.75,1.2);vC=ac;gl_PointSize=clamp(s,1.7*${PR.toFixed(2)},5.*${PR.toFixed(2)});gl_Position=projectionMatrix*mv;}`;
const ptFS=`varying vec3 vC;varying float vA;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;gl_FragColor=vec4(vC*vA*(1.-r*.6),1.);}`;
const v2=new T.Vector2();
const pointsMat=()=>new T.ShaderMaterial({uniforms:{uScale:{value:600}},vertexShader:ptVS,fragmentShader:ptFS,transparent:true,depthWrite:false,blending:ADD});
function scaleHook(o){o.onBeforeRender=(r,sc,cam)=>{o.material.uniforms.uScale.value=r.getDrawingBufferSize(v2).y/(2*Math.tan(cam.fov*Math.PI/360))};o.frustumCulled=false}

let binP=null;const bin=()=>binP||(binP=fetch('assets/data/sol-small-bodies.bin').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)));
function belt(grp){bin().then(buf=>{const dv=new DataView(buf),n=buf.byteLength/8|0,step=(isTouch?2:1)+(stepK()<.6?1:0),m=Math.ceil(n/step);
 const pos=new Float32Array(m*3),col=new Float32Array(m*3),sz=new Float32Array(m),q=120/32767,v=new V3();let k=0;
 for(let i=0;i<n;i+=step){const o=i*8,c=SB_CLASSES[dv.getUint8(o+6)],s=dv.getUint8(o+7);toGame(dv.getInt16(o,true)*q,dv.getInt16(o+2,true)*q,dv.getInt16(o+4,true)*q,v);
  pos.set([v.x,v.y,v.z],k*3);col.set(CCOL[c]||[.6,.6,.6],k*3);sz[k]=.25+s*.06;k++}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos.subarray(0,k*3),3));g.setAttribute('ac',new T.BufferAttribute(col.subarray(0,k*3),3));g.setAttribute('sz',new T.BufferAttribute(sz.subarray(0,k),1));
 const p=new T.Points(g,pointsMat());scaleHook(p);grp.add(p)}).catch(()=>{})}

const PALS={Ceres:[[.5,.48,.46],[.36,.34,.33],[.66,.64,.6]],Vesta:[[.6,.55,.5],[.4,.36,.33],[.75,.7,.64]],Pallas:[[.52,.52,.55],[.38,.38,.42],[.66,.66,.7]],Hygiea:[[.4,.38,.36],[.3,.28,.27],[.52,.5,.47]],
 Pluto:[[.86,.76,.62],[.55,.4,.3],[.96,.93,.88]],Eris:[[.92,.92,.94],[.78,.78,.82],[1,1,1]],Makemake:[[.82,.62,.5],[.62,.42,.32],[.92,.8,.7]],Haumea:[[.9,.9,.92],[.7,.7,.75],[1,1,1]],Sedna:[[.75,.35,.25],[.5,.22,.16],[.85,.5,.38]],Quaoar:[[.7,.5,.42],[.5,.35,.3],[.82,.66,.58]]};
function rockBody(grp,list,name,type,fact,p,r,pal,ice,seed){const pg=new T.Group();pg.position.copy(p);grp.add(pg);
 const body=new T.Mesh(new T.SphereGeometry(r,40,28),planetMat({type:ice?3:0,pal,seed,r}));body.add(new T.Mesh(body.geometry,outlineMat(r*.03)));pg.add(body);
 const it={name,type,fact,obj:pg,body,r,spin:.06};list.push(it);return it}


// More of the real major moons (Earth's Moon, Jupiter's four and Titan are set in systems.js SOL). Sizes are relative to
// the planets like the rest of Sol; distances keep the real order but are squeezed. Triton orbits backwards (s<0).
// [planet, name, diameter km, game distance from the planet's center, icy, fact]
const MOONS=[
 ['Mars','Phobos',22,7,0,"Mars's larger moon, a lumpy rock 22 km across. It is slowly spiraling in and will break apart or crash in about 50 million years."],
 ['Mars','Deimos',12,10,0,"Mars's smaller moon, 12 km across and one of the smallest moons known."],
 ['Saturn','Mimas',396,44,1,"An icy moon 396 km across with one enormous crater, Herschel, a third as wide as the moon itself."],
 ['Saturn','Enceladus',504,48,1,"Geysers of water ice spray from cracks near its south pole, fed by an ocean under the ice. They supply Saturn's E ring."],
 ['Saturn','Tethys',1062,53,1,"Almost pure water ice, with a canyon, Ithaca Chasma, about 2,000 km long."],
 ['Saturn','Dione',1123,58,1,"An icy moon with bright cliffs of ice hundreds of meters high."],
 ['Saturn','Rhea',1527,62,1,"Saturn's second-largest moon, a cold, cratered ball of ice and rock."],
 ['Saturn','Iapetus',1469,86,1,"One side is as dark as coal and the other as bright as snow, and a ridge up to 20 km high runs around its equator."],
 ['Uranus','Miranda',471,16,1,"Its cliff Verona Rupes is about 20 km high, the tallest known in the solar system."],
 ['Uranus','Ariel',1158,20,1,"The brightest of Uranus's large moons, crossed by young valleys."],
 ['Uranus','Umbriel',1169,24,1,"The darkest of Uranus's large moons, heavily cratered."],
 ['Uranus','Titania',1577,29,1,"Uranus's largest moon, with canyons hundreds of kilometers long."],
 ['Uranus','Oberon',1523,34,1,"The outermost of Uranus's five large moons, old and heavily cratered."],
 ['Neptune','Triton',2707,19,1,"Neptune's big moon orbits backwards, so it was probably a captured Kuiper belt object. Voyager 2 saw nitrogen geysers in 1989."]];
const MPAL={0:[[.42,.38,.35],[.3,.27,.25],[.55,.5,.46]],1:[[.82,.82,.84],[.62,.62,.66],[.95,.95,.97]],Iapetus:[[.85,.83,.8],[.18,.15,.13],[.95,.93,.9]],Umbriel:[[.4,.4,.42],[.3,.3,.32],[.5,.5,.52]],Triton:[[.86,.8,.76],[.7,.6,.58],[.95,.92,.9]],Enceladus:[[.95,.97,1],[.85,.9,.95],[1,1,1]]};
function addMoons(grp,list){for(const [pn,n,km,d,ice,f] of MOONS){const P=list.find(b=>b.name===pn);if(!P)continue;
 const rr=Math.max(.3,2*(km/5150)**.6),mg=new T.Group(),mb=new T.Mesh(new T.SphereGeometry(rr,28,20),planetMat({type:ice?3:0,pal:MPAL[n]||MPAL[ice],seed:(n.length*131)%997,r:rr}));
 mb.add(new T.Mesh(mb.geometry,outlineMat(rr*.03)));mg.add(mb);grp.add(mg);
 const s=Math.min(.35,.08*(20/d)**1.5)*(n==='Triton'?-1:1);
 list.push({name:n,type:'Moon of '+pn,fact:f,obj:mg,body:mb,r:rr,moon:{p:P.obj,d,a:(n.charCodeAt(0)*37+n.length*11)%628/100,s},spin:.03})}}
// Adds everything to Sol's scene. Returns the farthest distance used, for the system edge.
function addSol(grp,list){const r=rng(2000);let far=0;belt(grp);addMoons(grp,list);far=addCraft(grp,list,toGame);
 for(const d of DWARFS){const p=toGame(...d.p),rr=Math.max(.9,3*(d.d/4879)**.6),it=rockBody(grp,list,d.n,d.k,d.f,p,rr,PALS[d.n]||PALS.Ceres,d.p[0]**2+d.p[1]**2>100,(d.n.length*977)%9999);
  if(d.n==='Haumea')it.body.scale.set(1.5,.8,1);far=Math.max(far,p.length());
  if(d.n==='Pluto'){const mg=new T.Group(),mb=new T.Mesh(new T.SphereGeometry(rr*.5,24,16),planetMat({type:3,pal:[[.6,.58,.56],[.45,.43,.42],[.72,.7,.68]],seed:7,r:rr*.5}));mg.add(mb);grp.add(mg);
   list.push({name:'Charon',type:'Moon of Pluto',fact:"Pluto's largest moon, half Pluto's size. The two always keep the same faces toward each other.",obj:mg,body:mb,r:rr*.5,moon:{p:it.obj,d:rr*3.2,a:0,s:.05},spin:.02})}}
 for(const c of COMETS){const p=toGame(...c.p),it=rockBody(grp,list,c.n,c.k,c.f,p,.8,[[.3,.3,.3],[.2,.2,.2],[.45,.45,.45]],false,5);
  const m=new T.SpriteMaterial({map:dotTex,color:new T.Color(.6,.8,1),transparent:true,opacity:.35,blending:ADD,depthWrite:false}),sp=new T.Sprite(m);sp.scale.set(6,6,1);it.obj.add(sp)}
 // Meteor shower dust streams along the parents' real orbits, and a marker where Earth crosses each one.
 const now=new Date();
 for(const sh of SHOWERS){if(sh.stream!==false){const N=isTouch?700:1400,pos=new Float32Array(N*3),col=new Float32Array(N*3),sz=new Float32Array(N),v=new V3();
   for(let i=0;i<N;i++){const E=(r()*2-1)*Math.PI,q=orbitPos(sh.el,E),rr=Math.hypot(...q),j=.012*rr;toGame(q[0]+gauss(r)*j,q[1]+gauss(r)*j,q[2]+gauss(r)*j,v);pos.set([v.x,v.y,v.z],i*3);const b=.35+r()*.4;col.set(sh.col.map(c=>c*b*.8),i*3);sz[i]=.4}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('ac',new T.BufferAttribute(col,3));g.setAttribute('sz',new T.BufferAttribute(sz,1));const p=new T.Points(g,pointsMat());scaleHook(p);grp.add(p)}
  const x=earthCrossing(sh.el,sh.node);if(!x)continue;const pg=new T.Group();toGame(...x,pg.position);grp.add(pg);
  const m=new T.SpriteMaterial({map:dotTex,color:new T.Color(...sh.col),transparent:true,opacity:.7,blending:ADD,depthWrite:false}),sp=new T.Sprite(m);sp.scale.set(7,7,1);pg.add(sp);
  const pk=new Date(now.getFullYear(),sh.peak[0]-1,sh.peak[1]),days=Math.round((pk-now)/864e5),mon=pk.toLocaleString(undefined,{month:'long',day:'numeric'});
  list.push({name:sh.n,type:'Meteor shower stream',fact:'Dust shed by '+sh.parent+'. Earth passes through here around '+mon+' each year, when it gives up to about '+sh.zhr+' meteors an hour.'+(Math.abs(days)<=3?' The peak is happening now!':days>3&&days<45?' Next peak in '+days+' days.':''),obj:pg,r:3})}
 return far}

// Sol's planets sit where they were on 1 January 2000, matching the asteroid snapshot (Trojans lead and trail Jupiter).
const solAngle=name=>PLANET_LON[name];

// ----- Shooting stars near Earth -----
// Streaks into Earth's upper atmosphere when you're close, more often around a real shower's peak date.
let met=null;const MN=8;
function peakBoost(){const n=new Date();return SHOWERS.some(sh=>Math.abs((new Date(n.getFullYear(),sh.peak[0]-1,sh.peak[1])-n)/864e5)<=2)?4:1}
function initMeteors(grp){const g=new T.BufferGeometry(),pos=new Float32Array(MN*6),col=new Float32Array(MN*6);g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3));
 const l=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:ADD,depthWrite:false}));l.frustumCulled=false;grp.add(l);
 // A glowing head on each streak (lines are only 1 px wide).
 const hg=new T.BufferGeometry();hg.setAttribute('position',new T.BufferAttribute(new Float32Array(MN*3),3));hg.setAttribute('color',new T.BufferAttribute(new Float32Array(MN*3),3));
 const h=new T.Points(hg,new T.PointsMaterial({map:dotTex,size:1.1,sizeAttenuation:true,vertexColors:true,transparent:true,blending:ADD,depthWrite:false}));h.frustumCulled=false;grp.add(h);
 met={l,h,pool:Array.from({length:MN},()=>({t:1,life:0})),boost:peakBoost(),acc:0}}
const pA=new V3(),pB=new V3(),dir=new V3(),tg=new V3(),toC=new V3();
function solTick(dt,cam){if(!S.curSys||!S.curSys.sol||!S.sysRoot)return;if(!met||met.l.parent!==S.sysRoot)initMeteors(S.sysRoot);
 const earth=S.bodies.find(b=>b.name==='Earth');if(!earth)return;const E=earth.obj.getWorldPosition(tmp),R=earth.r,near=cam.position.distanceTo(E)<R*14;
 met.acc+=dt*(near?1.2*met.boost:0);
 const P=met.l.geometry.attributes.position,C=met.l.geometry.attributes.color,HP=met.h.geometry.attributes.position,HC=met.h.geometry.attributes.color;
 for(const [i,m] of met.pool.entries()){if(m.t>=1&&met.acc>=1){met.acc-=1;toC.copy(cam.position).sub(E).normalize();
   do dir.set(gauss(Math.random)*1,gauss(Math.random),gauss(Math.random)).normalize();while(dir.dot(toC)<.25);
   tg.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).cross(dir).normalize();m.o=dir.clone().multiplyScalar(R*1.07).add(E);m.v=tg.clone().addScaledVector(dir,-.35).normalize().multiplyScalar(R*(1.2+Math.random()));m.t=0;m.life=.35+Math.random()*.4}
  if(m.t<1){m.t+=dt/m.life;const a=Math.min(1,m.t),f=Math.sin(Math.PI*a);pA.copy(m.o).addScaledVector(m.v,a*.6);pB.copy(pA).addScaledVector(m.v,-.4);HP.setXYZ(i,pA.x,pA.y,pA.z);HC.setXYZ(i,f,f*.95,f*.85);
   P.setXYZ(i*2,pA.x,pA.y,pA.z);P.setXYZ(i*2+1,pB.x,pB.y,pB.z);C.setXYZ(i*2,f,f*.95,f*.8);C.setXYZ(i*2+1,0,0,0)}else{C.setXYZ(i*2,0,0,0);C.setXYZ(i*2+1,0,0,0);HC.setXYZ(i,0,0,0)}}
 P.needsUpdate=true;C.needsUpdate=true;HP.needsUpdate=true;HC.needsUpdate=true}

export {addSol,solAngle,solTick,toGame};
