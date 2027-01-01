// Holographic star map (M): a 3D hologram of the current galaxy, like a projector table on the ship's bridge.
// Turn it, zoom into any neighborhood, filter and search, tap a system to inspect it, then fast travel or set a course.
// While it's open the main renderer draws the hologram scene instead of the flight view (see holoRender in main.js).
import {$,ADD,T,V3,hash,isTouch,load,rng,save} from './core.js';
import {starCol,starPos,visSys} from './catalog.js';
import {PR,ren} from './renderer.js';
import {cloudTex,dotTex} from './textures.js';
import {thumbTex} from './credits.js';
import {ship} from './ship.js';
import {S} from './state.js';
import {CLS,isTemperate,sysFact,sysType} from './systems.js';
import {lightRow,scanInfo} from './scan.js';
import {skyText,raDec,constOf,appMag} from './skyspot.js';
import {BOUNDS} from './const-bounds.js';
import {startTrans} from './world.js';
import {setLock} from './labels.js';
import {setSteer} from './input.js';
import {toggleMap} from './universe-map.js';
import {face} from './flight.js';
import {armLines,kpcUnits,mwClouds,region} from './milkyway.js';

// ===== Scene =====
const hs=new T.Scene();hs.background=new T.Color(0x01040a);
const hc=new T.PerspectiveCamera(50,1,1,1e5);
const root=new T.Group();hs.add(root); // the hologram itself; its y scale animates when the projector switches on
const AMBER=0xffb347,CYAN=0x7fe3ff;
// One point shader for the galaxy's dust and the visitable systems. Size is in world units, clamped in pixels.
// mk: 0 dust or plain system, 1 system with planets, 2 visited (amber ring), 3 landmark (diamond). on: 0 hides (filters).
const ptMat=(minPx,maxPx,tint)=>new T.ShaderMaterial({uniforms:{uScale:{value:600},uMin:{value:minPx*PR},uMax:{value:maxPx*PR},uTint:{value:tint},uTime:{value:0},uFade:{value:1}},
 transparent:true,depthWrite:false,blending:ADD,
 vertexShader:`attribute vec3 ac;attribute float sz,mk,on;uniform float uScale,uMin,uMax,uTint,uTime;varying vec3 vC;varying float vM,vA;
 void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
  float px=clamp(sz*uScale/max(-mv.z,.001),uMin,uMax)*(mk>2.5?1.8:mk>1.5?1.25:1.);gl_PointSize=on>.5?px:0.;
  vC=mix(ac,vec3(.45,.9,1.),uTint);vM=mk;vA=.86+.14*sin(uTime*2.3+position.x*.031+position.z*.047);}`,
 fragmentShader:`uniform float uFade;varying vec3 vC;varying float vM,vA;
 void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;vec3 c=vC;float a=smoothstep(.62,.05,r);
  if(vM>2.5){float d=abs(q.x)+abs(q.y);a=max(smoothstep(.38,.05,r),.9*smoothstep(.13,0.,abs(d-.78)));}
  else if(vM>1.5){float ring=smoothstep(.14,0.,abs(r-.78));c=mix(c,vec3(1.,.7,.28),ring);a=max(smoothstep(.45,.05,r),ring);}
  gl_FragColor=vec4(c*a*vA*uFade,a);}`});
const dustMat=ptMat(1.1,3,.5),sysMat=ptMat(2.6,7.5,.25);
const lineMat=(col,op)=>new T.LineBasicMaterial({color:col,transparent:true,opacity:op,blending:ADD,depthWrite:false});
function ringLine(r,seg,y,mat,a0=0,a1=Math.PI*2){const p=[];for(let i=0;i<=seg;i++){const a=a0+(a1-a0)*i/seg;p.push(new V3(Math.cos(a)*r,y,Math.sin(a)*r))}return new T.Line(new T.BufferGeometry().setFromPoints(p),mat)}
function ringTex(draw){const c=document.createElement('canvas');c.width=c.height=128;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);return t}
const selTex=ringTex(x=>{x.strokeStyle='#ffb347';x.lineWidth=7;x.beginPath();x.arc(64,64,44,0,6.283);x.stroke();x.lineWidth=8;for(let i=0;i<4;i++){const a=i*Math.PI/2;x.beginPath();x.moveTo(64+Math.cos(a)*50,64+Math.sin(a)*50);x.lineTo(64+Math.cos(a)*62,64+Math.sin(a)*62);x.stroke()}});
const hovTex=ringTex(x=>{x.strokeStyle='#bff2ff';x.lineWidth=5;x.setLineDash([14,10]);x.beginPath();x.arc(64,64,46,0,6.283);x.stroke()});
const sprite=(tex,col)=>{const s=new T.Sprite(new T.SpriteMaterial({map:tex,color:col||0xffffff,transparent:true,depthWrite:false,depthTest:false,blending:ADD}));s.renderOrder=5;s.visible=false;hs.add(s);return s};
const selS=sprite(selTex),hovS=sprite(hovTex);
// "You": a small arrow pointing where the ship faces, kept a constant size on screen.
const youM=new T.Mesh(new T.ConeGeometry(.35,1.1,12).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:CYAN,depthTest:false,transparent:true}));youM.renderOrder=6;hs.add(youM);
const youGlow=sprite(dotTex,CYAN);
// Stalks drop from the selected, hovered and your own position to the galactic plane so height reads in 3D.
const stalkGeo=new T.BufferGeometry();stalkGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(3*2*3+3*2*2*3),3));
const stalks=new T.LineSegments(stalkGeo,lineMat(CYAN,.55));stalks.renderOrder=4;stalks.frustumCulled=false;hs.add(stalks);
const courseMat=new T.LineDashedMaterial({color:AMBER,dashSize:1,gapSize:.6,transparent:true,opacity:.9,depthTest:false});
const course=new T.Line(new T.BufferGeometry().setFromPoints([new V3(),new V3(0,0,1)]),courseMat);course.renderOrder=4;course.frustumCulled=false;hs.add(course);
// Local scale rings around the point you're looking at, in round light-year steps, labelled on the overlay.
const local=new T.Group();hs.add(local);const localMat=lineMat(CYAN,.22);for(let i=1;i<=3;i++)local.add(ringLine(i,96,0,localMat));

// ===== Build the hologram for the current galaxy =====
let built=null,sysGeo=null,proj=null,base=null,spin=null,core=null,clouds=null,arms=[];
function build(){if(built===S.systems)return;built=S.systems;
 for(const c of [...root.children]){root.remove(c);c.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
 const g=S.cur,R=g.R,r=rng(hash(g.id)+21),o=[0,0,0,0];
 // dust: the galaxy's own shape, from the same star-shape function as the flight view
 const N=isTouch?7000:12000,p=new Float32Array(N*3),c=new Float32Array(N*3),z=new Float32Array(N);
 for(let i=0;i<N;i++){starPos(g,r,o);p.set([o[0],o[1],o[2]],i*3);const k=starCol(g,r,o[3]);c.set([k[0]*.6,k[1]*.6,k[2]*.6],i*3);z[i]=2.5+r()*2.5}
 root.add(new T.Points(geo(p,c,z,new Float32Array(N),new Float32Array(N).fill(1)),dustMat));
 core=new T.Sprite(new T.SpriteMaterial({map:dotTex,color:new T.Color(...g.core).lerp(new T.Color(CYAN),.35),transparent:true,opacity:.55,blending:ADD,depthWrite:false}));const cs=g.id==='mw'?R*.14:R*.45;core.scale.set(cs,cs,1);root.add(core);
 // Milky Way: the same glow and dust as the flight view (its real arms, bar and lanes), plus a faint trace and a name
 // along each arm's center line (Reid et al. 2019 fits; see milkyway.js).
 clouds=null;arms=[];if(g.id==='mw'){const kpc=kpcUnits(g),c=mwClouds(rng(hash('mwc')),kpc,isTouch?2200:4500,isTouch?1200:2600,innerHeight*PR*.3);c.glow.renderOrder=c.dust.renderOrder=0;root.add(c.glow,c.dust);clouds=[c.glow.material,c.dust.material];
  c.glow.material.uniforms.uGain.value=.8;c.dust.material.uniforms.uGain.value=.3;
  const am=lineMat(CYAN,.13);for(const L of armLines(kpc)){root.add(new T.Line(new T.BufferGeometry().setFromPoints(L.pts),am));for(const p of L.labs)arms.push({p,name:L.a.name})}}
 // galactic plane grid: rings every fifth of the radius, spokes every 30 degrees
 const gm=lineMat(CYAN,.1);for(let i=1;i<=5;i++)root.add(ringLine(R*i*.2,128,0,gm));
 const sp=[];for(let i=0;i<12;i++){const a=i*Math.PI/6;sp.push(new V3(Math.cos(a)*R*.2,0,Math.sin(a)*R*.2),new V3(Math.cos(a)*R,0,Math.sin(a)*R))}root.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(sp),gm));
 // projector: an emitter disc below the galaxy and a faint cone of light rising into it
 const by=-R*.42;base=new T.Group();base.position.y=by;hs.add(base);
 base.add(ringLine(R*.5,96,0,lineMat(CYAN,.5)),ringLine(R*.56,96,0,lineMat(CYAN,.25)));
 spin=new T.Group();for(let i=0;i<6;i++){const a=i*Math.PI/3;spin.add(ringLine(R*.64,16,0,lineMat(CYAN,.45),a,a+.7))}base.add(spin);
 const disc=new T.Mesh(new T.CircleGeometry(R*.5,64).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:dotTex,color:CYAN,transparent:true,opacity:.35,blending:ADD,depthWrite:false}));base.add(disc);
 proj=new T.Mesh(new T.CylinderGeometry(R*1.1,R*.5,-by,64,1,true),new T.ShaderMaterial({uniforms:{uTime:{value:0}},transparent:true,depthWrite:false,blending:ADD,side:T.DoubleSide,
  vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float uTime;varying vec2 vU;void main(){float s=.55+.45*sin(vU.x*240.+uTime*.7);float a=.055*(1.-vU.y)*(.4+.6*vU.y*4.*(1.-vU.y)+.3)*s;gl_FragColor=vec4(vec3(.45,.9,1.)*a,a);}'}));
 proj.position.y=-by/2;base.add(proj);
 // visitable systems
 const n=S.systems.length,P=new Float32Array(n*3),C=new Float32Array(n*3),Z=new Float32Array(n),M=new Float32Array(n),O=new Float32Array(n).fill(1);
 S.systems.forEach((s,i)=>{P.set([s.pos.x,s.pos.y,s.pos.z],i*3);const col=s.lm?s.lm.col:CLS[s.cls].c,dim=s.real&&!s.real[4].length?.6:1;C.set([col[0]*dim,col[1]*dim,col[2]*dim],i*3);
  Z[i]=s.lm?6:s.sol?6:s.real?(s.real[4].length?4.5:3):s.cls==='B'?5:4});
 sysGeo=geo(P,C,Z,M,O);const pts=new T.Points(sysGeo,sysMat);pts.renderOrder=2;root.add(pts);
 // landmark icons: the photo for nebulae and clusters, a small holo drawing for black holes, pulsars and stars.
 // They fade in once they'd be bigger than a dot on screen, so zooming in shows what each landmark is.
 icons.length=0;S.systems.forEach(s=>{if(!s.lm)return;const L=s.lm,k=L.kind,img=L.img&&k!=='star';
  const t=img?thumbTex(L.img):k==='bh'?bhTex:k==='pulsar'||k==='magnetar'?psrTex:k==='star'?dotTex:cloudTex;
  const m=new T.SpriteMaterial({map:t,color:img||k==='bh'||k==='pulsar'||k==='magnetar'?0xffffff:new T.Color(...L.col),transparent:true,opacity:0,blending:ADD,depthWrite:false,depthTest:false});
  const sp=new T.Sprite(m),w=img?(k==='cluster'?11:L.big?20:14):k==='bh'?(L.center?14:9):k==='star'?5:8;sp.position.copy(s.pos);sp.scale.set(w,w,1);sp.renderOrder=3;root.add(sp);icons.push({sp,s,w})});
 scr=new Float32Array(n*3);marks();filt();chipCounts()}
const icons=[];
// Holo drawings for landmarks that have no photo.
const bhTex=ringTex(x=>{const g=x.createRadialGradient(64,64,10,64,64,62);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.32,'rgba(0,0,0,0)');g.addColorStop(.4,'rgba(255,190,110,.95)');g.addColorStop(.55,'rgba(255,140,60,.35)');g.addColorStop(1,'rgba(255,120,40,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
 x.save();x.translate(64,64);x.scale(1,.28);const d=x.createRadialGradient(0,0,20,0,0,62);d.addColorStop(0,'rgba(255,220,160,0)');d.addColorStop(.35,'rgba(255,220,160,1)');d.addColorStop(1,'rgba(255,140,60,0)');x.fillStyle=d;x.beginPath();x.arc(0,0,62,0,6.283);x.fill();x.restore();
 x.fillStyle='#000';x.beginPath();x.arc(64,64,19,0,6.283);x.fill()});
const psrTex=ringTex(x=>{const g=x.createRadialGradient(64,64,0,64,64,18);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(150,200,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
 for(const s of [-1,1]){const b=x.createLinearGradient(64,64,64+s*20,64-s*62);b.addColorStop(0,'rgba(170,215,255,.9)');b.addColorStop(1,'rgba(170,215,255,0)');x.fillStyle=b;x.beginPath();x.moveTo(64,64);x.lineTo(64+s*30,64-s*62);x.lineTo(64+s*8,64-s*62);x.closePath();x.fill()}});
// Planet preview around the selected real system when zoomed in: one ring per known planet (spacing by the square root
// of the orbit, not to scale), the planet as a dot sized by its radius. Kept a fixed size on screen.
const prev=new T.Group();prev.visible=false;hs.add(prev);let prevFor=null;
const SOLP=[['Mercury',.39,0,.38,0,440],['Venus',.72,0,.95,0,737],['Earth',1,0,1,0,288],['Mars',1.52,0,.53,0,210],['Jupiter',5.2,0,11.2,0,165],['Saturn',9.58,0,9.4,0,134],['Uranus',19.2,0,4,0,76],['Neptune',30.1,0,3.9,0,72]];
function buildPrev(s){prevFor=s;for(const c of [...prev.children]){prev.remove(c);if(c.geometry)c.geometry.dispose();if(c.material)c.material.dispose()}
 const pl=s.sol?SOLP:s.real?s.real[4]:[];if(!pl.length)return;const am=Math.max(...pl.map((p,i)=>p[1]||(i+1)*.1)),rm=lineMat(CYAN,.35);
 pl.forEach((p,i)=>{const a=p[1]||(i+1)*.1,r=.22+.78*Math.sqrt(a/am),ring=ringLine(r,64,0,rm);ring.renderOrder=4;prev.add(ring);
  const T0=p[5]||300,col=T0>1000?[1,.55,.3]:T0>400?[1,.8,.5]:T0>200?[.55,.8,1]:[.7,.85,1],sz=.05+Math.min(.09,Math.sqrt(p[3]||1)*.02);
  const d=new T.Sprite(new T.SpriteMaterial({map:dotTex,color:new T.Color(...col),transparent:true,blending:ADD,depthWrite:false,depthTest:false}));const an=hash(s.name+i)%628/100;d.position.set(Math.cos(an)*r,0,Math.sin(an)*r);d.scale.setScalar(sz);d.renderOrder=5;prev.add(d)})}
function geo(p,c,z,m,on){const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(p,3));b.setAttribute('ac',new T.BufferAttribute(c,3));b.setAttribute('sz',new T.BufferAttribute(z,1));b.setAttribute('mk',new T.BufferAttribute(m,1));b.setAttribute('on',new T.BufferAttribute(on,1));return b}
const vis=s=>visSys.has(S.cur.id+':'+s.i),hasPlanets=s=>s.sol||(s.real&&s.real[4].length>0);
function marks(){const m=sysGeo.attributes.mk.array;S.systems.forEach((s,i)=>{m[i]=s.lm?3:vis(s)?2:hasPlanets(s)||!s.real?1:0});sysGeo.attributes.mk.needsUpdate=true}

// ===== Filters and search =====
const temps=s=>s.real?s.real[4].filter(isTemperate):[];
const FILTERS={all:()=>true,lm:s=>!!s.lm,real:s=>!!(s.real||s.sol),planets:hasPlanets,temp:s=>s.sol||temps(s).length>0,visited:vis,scanned:s=>scanInfo(s).n>0};
let filter='all';const passes=s=>FILTERS[filter](s);
function filt(){const on=sysGeo.attributes.on.array;S.systems.forEach((s,i)=>{on[i]=passes(s)?1:0});sysGeo.attributes.on.needsUpdate=true}
function chipCounts(){for(const b of document.querySelectorAll('#gchips .chip')){const f=b.dataset.f,n=f==='all'?S.systems.length:S.systems.filter(FILTERS[f]).length;b.querySelector('i').textContent=n.toLocaleString()}}
for(const b of document.querySelectorAll('#gchips .chip'))b.addEventListener('click',()=>{filter=b.dataset.f;for(const c of document.querySelectorAll('#gchips .chip'))c.classList.toggle('on',c===b);filt();hidePick();if(sel&&!passes(sel)&&filter!=='all')select(null)});
const q=$('gq'),res=$('gres');
// Recently visited systems (spx_recent, newest first): shown in the search list while the box is empty, so going back
// somewhere is one tap.
const recent=load('spx_recent',[]);let lastSys=null;
setInterval(()=>{const c=S.mode==='system'&&!S.trans&&S.curSys&&S.cur;if(!c||S.curSys===lastSys)return;lastSys=S.curSys;const k=S.cur.id+'|'+S.curSys.name;
 const i=recent.indexOf(k);if(i>=0)recent.splice(i,1);recent.unshift(k);recent.length=Math.min(recent.length,8);save('spx_recent',recent)},1000);
function showRecent(){const list=recent.filter(k=>k.startsWith(S.cur.id+'|')).map(k=>S.systems.find(s=>s.name===k.slice(k.indexOf('|')+1))).filter(Boolean).slice(0,6);
 if(!list.length){res.style.display='none';return}const h=document.createElement('div');h.className='none';h.textContent='Recently visited';res.append(h);
 for(const s of list)res.append(pickBtn(s,()=>{q.blur();res.style.display='none';select(s);focus(s)}));res.style.display='block'}
function search(){const t=q.value.trim().toLowerCase();res.innerHTML='';if(!t){if(document.activeElement===q)showRecent();else res.style.display='none';return}
 // names first, then type words, so "black hole", "pulsar" or "red dwarf" work too
 // a constellation's name lists the real stars inside it, brightest (as seen from Earth) first
 const cn=S.cur.id==='mw'&&t.length>=3?[...new Set(BOUNDS.map(b=>b[0]))].find(n=>n.toLowerCase().startsWith(t)):null;
 if(cn){const inC=S.systems.filter(s=>(s.real||s.lm)&&conOf(s)===cn).sort((a,b)=>(!!b.lm-!!a.lm)||magOf(a)-magOf(b));const h=document.createElement('div');h.className='none';
  h.textContent=inC.length?'In '+cn+' on this map: '+inC.length.toLocaleString()+', famous sights and brightest stars first':'No stars in '+cn+' on this map';res.append(h);
  for(const s of inC.slice(0,8))res.append(pickBtn(s,()=>{q.value='';search();q.blur();select(s);focus(s)}))}
 const sc=s=>{const n=s.name.toLowerCase();return n.startsWith(t)?3:n.includes(t)?2:sysType(s).toLowerCase().includes(t)?1:0};
 const hits=S.systems.filter(s=>sc(s)>0).sort((a,b)=>(sc(b)-sc(a))||(!!b.lm-!!a.lm)||(!!(b.real||b.sol)-!!(a.real||a.sol))||a.name.localeCompare(b.name)).slice(0,8);
 if(!hits.length&&!cn){const d=document.createElement('div');d.className='none';d.textContent='Nothing by that name in '+S.cur.name;res.append(d)}
 // names that match come first when a constellation also matches (typing "tau" should still find Tau Ceti)
 if(cn){const top=hits.filter(s=>sc(s)>=2).slice(0,4);if(top.length){const h=document.createElement('div');h.className='none';h.textContent='Names';res.prepend(h);for(const s of top.reverse())h.after(pickBtn(s,()=>{q.value='';search();q.blur();select(s);focus(s)}))}res.style.display='block';return}
 for(const s of hits)res.append(pickBtn(s,()=>{q.value='';search();q.blur();select(s);focus(s)}));res.style.display='block'}
q.addEventListener('input',search);
q.addEventListener('focus',search);q.addEventListener('blur',()=>setTimeout(()=>{if(!q.value.trim()&&document.activeElement!==q)res.style.display='none'},200));
q.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){q.value='';search();q.blur()}else if(e.key==='Enter'){const b=res.querySelector('button');if(b)b.click()}});
// constellation and brightness from Earth for real systems, worked out once each (skyspot.js)
// landmarks (Betelgeuse, the Orion Nebula...) use their galactic longitude and latitude
const lbDir=(l,b)=>{l*=Math.PI/180;b*=Math.PI/180;return [Math.cos(b)*Math.cos(l),Math.cos(b)*Math.sin(l),Math.sin(b)]};
const conOf=s=>s._con!==undefined?s._con:(s._con=s.real?constOf(...raDec(s.real[2])):s.lm&&s.lm.l!=null&&s.lm.b!=null?constOf(...raDec(lbDir(s.lm.l,s.lm.b))):null);
const magOf=s=>{if(s._mag===undefined){const m=s.real&&appMag(s.real[3][0][2],s.real[1]);s._mag=m==null?99:m}return s._mag};
function pickBtn(s,go){const b=document.createElement('button');b.className='pk';const n=document.createElement('b');n.textContent=s.name;const t=document.createElement('span');t.textContent=sysType(s)+' · '+ly(s);b.append(n,t);
 b.addEventListener('click',go);b.addEventListener('pointerenter',()=>{hov=s});b.addEventListener('pointerleave',()=>{if(hov===s)hov=null});return b}

// ===== Camera: orbit around a target point, with smooth moves to a goal =====
const cv={t:new V3(),d:800,yaw:.6,pitch:.75},goal={t:new V3(),d:800,on:false};
let follow=false; // keep the view on your ship while it flies, until you pan or look elsewhere
function followYou(d){follow=true;goal.t.copy(shipG());goal.d=d||cv.d;goal.on=true}
const minD=()=>Math.max(.25,S.cur.R*.00015),maxD=()=>S.cur.R*3.6;
function setD(d){cv.d=Math.max(minD(),Math.min(maxD(),d))}
function placeCam(){const cp=Math.cos(cv.pitch);hc.position.set(cv.t.x+cp*Math.sin(cv.yaw)*cv.d,cv.t.y+Math.sin(cv.pitch)*cv.d,cv.t.z+cp*Math.cos(cv.yaw)*cv.d);hc.lookAt(cv.t);
 hc.near=cv.d*.01;hc.far=cv.d*12+S.cur.R*8;hc.updateProjectionMatrix()}
function focus(s,d){follow=false;goal.t.copy(s?s.pos:shipG());goal.d=d||Math.min(cv.d,s&&(s.real||s.sol)?Math.max(minD()*8,6):S.cur.R*.08);goal.on=true}
function fitAll(){follow=false;goal.t.set(0,0,0);goal.d=S.cur.R*2.2;goal.on=true;cv.pitch=Math.max(cv.pitch,S.cur.id==='mw'?1.05:.7)} // the Milky Way opens more face-on, so its arms read
const wpp=()=>2*cv.d*Math.tan(hc.fov*Math.PI/360)/innerHeight; // world units per CSS pixel at the target
function pan(dx,dy){const k=wpp();goal.on=false;follow=false;cv.t.x+=-Math.cos(cv.yaw)*dx*k-Math.sin(cv.yaw)*dy*k/Math.max(.35,Math.sin(cv.pitch));cv.t.z+=Math.sin(cv.yaw)*dx*k-Math.cos(cv.yaw)*dy*k/Math.max(.35,Math.sin(cv.pitch))}
const ray=new T.Raycaster(),plane=new T.Plane(),hit=new V3();
function zoomAt(f,sx,sy){if(sel&&!follow){goal.t.copy(sel.pos);goal.d=Math.max(minD(),Math.min(maxD(),(goal.on?goal.d:cv.d)*f));goal.on=true;return} // with a star selected, zoom in and out on it
 if(follow||(goal.on&&sx==null)){goal.d=Math.max(minD(),Math.min(maxD(),goal.d*f));return}goal.on=false;const d0=cv.d;setD(cv.d*f);const k=cv.d/d0;if(sx==null){return}
 placeCam();ray.setFromCamera({x:sx/innerWidth*2-1,y:-sy/innerHeight*2+1},hc);plane.set(new V3(0,1,0),-cv.t.y);// zoom toward the point under the cursor on the look plane
 
 if(ray.ray.intersectPlane(plane,hit)&&hit.distanceTo(cv.t)<cv.d/k*4)cv.t.sub(hit).multiplyScalar(k).add(hit)}

// ===== Picking =====
let scr=null,sel=null,hov=null;const pv=new V3();
function project(){const W=innerWidth,H=innerHeight;S.systems.forEach((s,i)=>{pv.copy(s.pos).project(hc);const ok=pv.z<1&&pv.z>-1;scr[i*3]=(pv.x*.5+.5)*W;scr[i*3+1]=(-pv.y*.5+.5)*H;scr[i*3+2]=ok?pv.z:9})}
function near(x,y,rad){const out=[];S.systems.forEach((s,i)=>{if(scr[i*3+2]>1||!passes(s))return;const d=Math.hypot(scr[i*3]-x,scr[i*3+1]-y)-(s.lm||s.sol?5:0);if(d<rad)out.push([d,s])});return out.sort((a,b)=>a[0]-b[0])}
const pick=$('gpick');function hidePick(){pick.style.display='none';pick.innerHTML=''}
// A tap picks the system under it. If several sit within reach and none is clearly closest, list them so you choose.
function tap(x,y,dbl){hidePick();const c=near(x,y,isTouch?26:16);
 if(!c.length){if(!dbl)select(null);return}
 if(c.length===1||c[0][0]<c[1][0]*.45||dbl){select(c[0][1]);if(dbl)focus(c[0][1]);return}
 const h=document.createElement('div');h.className='ph';h.textContent=c.length>6?'Several stars here, zoom in or pick one:':'Which one?';pick.append(h);
 for(const [,s] of c.slice(0,6))pick.append(pickBtn(s,()=>{hidePick();select(s)}));
 pick.style.display='block';const pw=pick.offsetWidth,ph=pick.offsetHeight;pick.style.left=Math.min(innerWidth-pw-8,Math.max(8,x+14))+'px';pick.style.top=Math.min(innerHeight-ph-8,Math.max(8,y-ph/2))+'px'}

// ===== Info panel and travel =====
const shipG=()=>S.mode==='galaxy'?ship.position:S.curSys.pos,ly=s=>{const d=Math.round(s.pos.distanceTo(shipG())*S.lyU);return d?d.toLocaleString()+' ly':'here'};
function select(s){sel=s;const i=$('ginfo');if(!s){i.style.display='none';return}i.style.display='block';
 $('gn').textContent=s.name;$('gty').textContent=sysType(s)+(vis(s)?' · visited':'');
 const here=S.mode==='system'&&S.curSys===s,rows=[['Distance',here?'You are here':ly(s)+' from you']];
 if(s.real){const st=s.real[3];rows.push(['Stars',st.length+' · '+st.map(x=>x[1]).filter(Boolean).slice(0,2).join(', ')],['Known planets',String(s.real[4].length||'none')]);const t=temps(s);if(t.length)rows.push(['Temperate',t.map(p=>p[0]).join(', ')])}
 else if(s.sol)rows.push(['Planets','8, plus dwarf planets and comets']);
 const lyS=s.real?s.real[1]:s.lm&&s.lm.d;if(lyS>0&&S.cur.id==='mw'){const lr=lightRow(lyS);rows.push(['Light we see left',lr[1]])} // from Earth: the starlight reaching us now
 if(s.real&&S.cur.id==='mw'){const k=skyText(s.real[2],s.real[3][0][2],s.real[1]);if(k)rows.push(['In our sky',k])}
 const si=scanInfo(s);if(si.n)rows.push(['Your scans',si.n+(si.N?' of '+si.N:'')+(si.N&&si.n>=si.N?' · all done':'')]);
 const dl=$('gdl');dl.innerHTML='';for(const [k,v] of rows){const a=document.createElement('dt'),b=document.createElement('dd');a.textContent=k;b.textContent=v;dl.append(a,b)}
 $('gf').textContent=sysFact(s);$('gWarp').disabled=here;$('gGo').disabled=here}
// Surprise me: a real system with known planets you haven't visited, inside the current filter. Half the picks come from
// within 150 light-years so nearby worlds turn up as often as the thousands of distant Kepler and TESS systems.
let lastPick=null;
function surprise(){const f=filter==='visited'?'all':filter,ok=s=>s.real&&s.real[4].length&&!vis(s)&&FILTERS[f](s)&&s!==lastPick&&!(S.mode==='system'&&S.curSys===s);
 let pool=S.systems.filter(ok);if(!pool.length)pool=S.systems.filter(s=>s.real&&s.real[4].length&&FILTERS[f](s)&&s!==lastPick);if(!pool.length)return;
 const near=pool.filter(s=>s.pos.distanceTo(shipG())*S.lyU<150);if(near.length&&Math.random()<.5)pool=near;
 const s=pool[(Math.random()*pool.length)|0];lastPick=s;if(filter==='visited'){filter='all';for(const c of document.querySelectorAll('#gchips .chip'))c.classList.toggle('on',c.dataset.f==='all');filt()}
 hidePick();select(s);focus(s)}
function warp(){if(!sel||S.trans||(S.mode==='system'&&S.curSys===sel))return;const t=sel;if(S.mode==='galaxy')face(ship.position,t.pos);toggleG();startTrans('warp',t)}
function setCourse(){if(!sel)return;const t=sel;toggleG();if(S.mode==='system'){if(S.curSys===t)return;S.pendLock=t;startTrans('leave')}else setLock({sys:t})}
$('gWarp').addEventListener('click',warp);$('gGo').addEventListener('click',setCourse);$('gFocus').addEventListener('click',()=>sel&&focus(sel));

// ===== Open and close =====
let openT=1;
function toggleG(){if(S.trans)return;S.gOpen=!S.gOpen;$('gmap').classList.toggle('open',S.gOpen);document.body.classList.toggle('gopen',S.gOpen);hidePick();
 if(!S.gOpen){q.blur();return}
 setSteer(false);build();marks();chipCounts();$('gmt').textContent=S.cur.name;$('gwhere').textContent=S.cur.id==='mw'?'You are in: '+region(shipG(),kpcUnits(S.cur)):'';openT=0;
 const first=!cv.inited;if(first||cv.gal!==S.cur.id){cv.inited=true;cv.gal=S.cur.id;cv.t.copy(shipG());cv.d=S.cur.R*(S.cur.id==='mw'?.22:.5);cv.yaw=.6;cv.pitch=.75;goal.on=false;follow=false}
 if(!sel&&!(S.lock&&S.lock.sys))followYou(cv.d);
 hov=null;select(S.lock&&S.lock.sys||(sel&&S.systems.includes(sel)?sel:null))}
const drawG=()=>{}; // kept for callers; the hologram redraws every frame while open

// ===== Frame =====
const gc=$('gc'),gx=gc.getContext('2d'),tv=new V3();let time=0;
function screenScale(obj,px){return obj.position.distanceTo(hc.position)*2*Math.tan(hc.fov*Math.PI/360)/innerHeight*px}
let planeY=0;function setStalk(i,p){const a=stalkGeo.attributes.position.array;if(!p){a.fill(0,i*18,i*18+18);return}
 const s=screenScale({position:p},5);const y=planeY;a.set([p.x,p.y,p.z,p.x,y,p.z, p.x-s,y,p.z,p.x+s,y,p.z, p.x,y,p.z-s,p.x,y,p.z+s],i*18)}
function holoRender(dt){if(!built)return;time+=dt;openT=Math.min(1,openT+dt*2.2);
 if(follow){goal.t.copy(shipG());goal.on=true}
 if(goal.on){const k=1-Math.exp(-dt*5);cv.t.lerp(goal.t,k);cv.d=Math.exp(Math.log(cv.d)+(Math.log(goal.d)-Math.log(cv.d))*k);if(cv.t.distanceTo(goal.t)<cv.d*.002&&Math.abs(cv.d/goal.d-1)<.01)goal.on=false}
 hc.aspect=innerWidth/innerHeight;placeCam();const R=S.cur.R;
 const e=1-Math.pow(1-openT,3);root.scale.set(1,.02+.98*e,1);dustMat.uniforms.uFade.value=sysMat.uniforms.uFade.value=e*(openT<1?.75+.25*Math.random():1);
 const sc=ren.getDrawingBufferSize(new T.Vector2()).y/(2*Math.tan(hc.fov*Math.PI/360));for(const m of [dustMat,sysMat]){m.uniforms.uScale.value=sc;m.uniforms.uTime.value=time}if(clouds)for(const m of clouds)m.uniforms.uScale.value=sc;
 if(proj)proj.material.uniforms.uTime.value=time;if(base)base.visible=cv.d>R*.6;if(spin)spin.rotation.y=time*.15;
 // markers
 const you=shipG();youM.position.copy(you);youM.quaternion.copy(ship.quaternion);youM.scale.setScalar(screenScale(youM,14));youGlow.visible=true;youGlow.position.copy(you);youGlow.scale.setScalar(screenScale(youGlow,16));youGlow.material.opacity=.6;
 for(const [sp,s,px] of [[selS,sel,30],[hovS,hov!==sel?hov:null,24]]){sp.visible=!!s;if(s){sp.position.copy(s.pos);sp.scale.setScalar(screenScale(sp,px));sp.material.rotation=sp===selS?time*.6:0}}
 const pxW=sc/PR;for(const ic of icons){const px=ic.w*pxW/Math.max(.001,ic.sp.position.distanceTo(hc.position)),on=passes(ic.s);ic.sp.visible=on&&px>9;ic.sp.material.opacity=on?Math.min(1,(px-9)/30,Math.max(0,(1100-px)/600))*.95*e:0}
 // stars grow a little as you zoom in, so a neighborhood isn't all pinpricks
 sysMat.uniforms.uMax.value=PR*(7.5+10*Math.min(1,Math.max(0,1-Math.log10(cv.d/(R*.0005))/2.5)));
 // the core glow fades as you get into it, so the center doesn't wash out to grey
 if(core){const dc=hc.position.length();core.material.opacity=.55*Math.min(1,Math.max(0,(dc/(R*.25)-.35)/.65))}
 const showPrev=!!sel&&(sel.sol||(sel.real&&sel.real[4].length))&&cv.d<R*.012;if(showPrev&&prevFor!==sel)buildPrev(sel);prev.visible=showPrev;if(showPrev){prev.position.copy(sel.pos);prev.scale.setScalar(screenScale(prev,90))}
 const step=nice(cv.d*.22*S.lyU)/S.lyU;local.visible=cv.d<R*.7;planeY=local.visible?cv.t.y:0;local.position.set(cv.t.x,planeY,cv.t.z);local.scale.setScalar(step);
 setStalk(0,you);setStalk(1,sel&&sel.pos);setStalk(2,hov&&hov.pos);stalkGeo.attributes.position.needsUpdate=true;
 const tgt=sel||(S.lock&&S.lock.sys);course.visible=!!tgt&&!(S.mode==='system'&&S.curSys===tgt);
 if(course.visible){const a=course.geometry.attributes.position.array;a.set([you.x,you.y,you.z,tgt.pos.x,tgt.pos.y,tgt.pos.z]);course.geometry.attributes.position.needsUpdate=true;course.computeLineDistances();const L=you.distanceTo(tgt.pos);courseMat.dashSize=Math.max(L,1e-3)/40;courseMat.gapSize=courseMat.dashSize*.7}
 ren.render(hs,hc);
 project();overlay(step)}
function nice(v){const p=Math.pow(10,Math.floor(Math.log10(v))),m=v/p;return(m<1.5?1:m<3.5?2:m<7.5?5:10)*p}
// Labels and scale, drawn on the 2D canvas over the hologram. Overlapping labels are skipped, most important first.
function overlay(step){const W=innerWidth,H=innerHeight,dp=Math.min(devicePixelRatio,2);if(gc.width!==Math.round(W*dp)||gc.height!==Math.round(H*dp)){gc.width=Math.round(W*dp);gc.height=Math.round(H*dp)}
 const x=gx;x.setTransform(dp,0,0,dp,0,0);x.clearRect(0,0,W,H);if(openT<.6)return;
 const boxes=[],R=S.cur.R,zoomed=cv.d<R*.5,idx=new Map();S.systems.forEach((s,i)=>idx.set(s,i));
 const put=(s,font,col,bold)=>{const i=idx.get(s),px=scr[i*3],py=scr[i*3+1];if(scr[i*3+2]>1||px<0||py<0||px>W||py>H)return;x.font=font;const tw=x.measureText(s.name).width,b=[px+6,py-9,px+12+tw,py+7];
  if(boxes.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]))return;boxes.push(b);if(bold){x.lineWidth=3.5;x.strokeStyle='rgba(1,4,10,.92)';x.strokeText(s.name,px+9,py+4)}x.fillStyle=col;x.fillText(s.name,px+9,py+4)};
 x.textAlign='left';
 // reserve the You label first
 pv.copy(shipG()).project(hc);if(pv.z<1){const ux=(pv.x*.5+.5)*W,uy=(-pv.y*.5+.5)*H;x.font='700 12px "Exo 2",sans-serif';x.lineWidth=3.5;x.strokeStyle='rgba(1,4,10,.92)';x.strokeText('You',ux+12,uy-10);x.fillStyle='#7fe3ff';x.fillText('You',ux+12,uy-10);boxes.push([ux+10,uy-22,ux+42,uy-6])}
 if(sel)put(sel,'700 13px "Exo 2",sans-serif','#ffb347',1);if(hov&&hov!==sel)put(hov,'500 12px "Exo 2",sans-serif','#d8f7ff',1);
 const ord=[];S.systems.forEach((s,i)=>{if(!passes(s)||scr[i*3+2]>1)return;const pri=s.sol?0:s.lm?1:2;if(pri===2&&!zoomed)return;ord.push([pri,pri<2?0:s.pos.distanceToSquared(cv.t)/(hasPlanets(s)||!s.real?1:4),s])});
 ord.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let n=0;
 // arm names go in after Sol and the landmarks, ahead of plain star names
 const armNames=()=>{if(cv.d<R*.12)return;x.font='italic 500 13px "Exo 2",sans-serif';for(const A of arms){pv.copy(A.p).project(hc);if(pv.z>1)continue;const px=(pv.x*.5+.5)*W,py=(-pv.y*.5+.5)*H,tw=x.measureText(A.name).width,b=[px-tw/2-4,py-10,px+tw/2+4,py+6];
  if(px<0||py<0||px>W||py>H||boxes.some(q=>b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1]))continue;boxes.push(b);x.textAlign='center';x.lineWidth=3;x.strokeStyle='rgba(1,4,10,.85)';x.strokeText(A.name,px,py+4);x.fillStyle='rgba(150,225,255,.78)';x.fillText(A.name,px,py+4);x.textAlign='left'}};let armsDone=false;
 for(const [pri,,s] of ord){if(pri===2&&!armsDone){armsDone=true;armNames()}if(pri===2&&++n>45)break;if(s.sol)put(s,'500 12px "Exo 2",sans-serif','#fff2b0',1);else if(s.lm){const c=s.lm.col;put(s,'500 12px "Exo 2",sans-serif',`rgb(${200+55*c[0]|0},${190+65*c[1]|0},${200+55*c[2]|0})`,1)}else put(s,'11px "Exo 2",sans-serif','rgba(200,240,255,.7)',0)}
 if(!armsDone)armNames();
 // scale: the local rings' step, or a bar when zoomed out
 x.textAlign='right';x.font='12px "Exo 2",sans-serif';x.fillStyle='rgba(127,227,255,.85)';const sy=H-14;
 const lyStep=Math.round(step*S.lyU),barPx=step/wpp();x.strokeStyle='rgba(127,227,255,.7)';x.lineWidth=1.5;x.beginPath();x.moveTo(W-70-barPx,sy);x.lineTo(W-70,sy);x.stroke();
 x.fillText(lyStep.toLocaleString()+' ly'+(cv.d<R*.7?' (ring spacing)':''),W-70,sy-6)}

// ===== Pointer and wheel =====
{const ps=new Map();let moved=0,pinch=0,mid=null,lastTap=0,panMode=false;
 gc.addEventListener('contextmenu',e=>e.preventDefault());
 gc.addEventListener('pointerdown',e=>{gc.setPointerCapture(e.pointerId);ps.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;panMode=e.button===2||e.button===1||e.shiftKey;hidePick();if(document.activeElement===q)q.blur();
  if(ps.size===2){const[a,b]=[...ps.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y);mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2}}});
 gc.addEventListener('pointermove',e=>{const p=ps.get(e.pointerId);
  if(!p){if(e.pointerType==='mouse'){const c=near(e.clientX,e.clientY,14);hov=c.length?c[0][1]:null;gc.style.cursor=hov?'pointer':'grab'}return}
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
  if(ps.size===1){if(panMode)pan(dx,dy);else{cv.yaw-=dx*.006;cv.pitch=Math.max(.22,Math.min(1.45,cv.pitch+dy*.005))}}
  else if(ps.size===2){const[a,b]=[...ps.values()],d=Math.hypot(a.x-b.x,a.y-b.y),m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
   if(mid&&!sel)pan(m.x-mid.x,m.y-mid.y);if(pinch&&d>0)zoomAt(pinch/d,m.x,m.y);pinch=d;mid=m;moved=99}});
 const up=e=>{if(!ps.has(e.pointerId))return;ps.delete(e.pointerId);if(ps.size<2){pinch=0;mid=null}
  if(e.type==='pointerup'&&moved<8&&ps.size===0){const now=performance.now(),dbl=now-lastTap<320;lastTap=dbl?0:now;tap(e.clientX,e.clientY,dbl)}};
 gc.addEventListener('pointerup',up);gc.addEventListener('pointercancel',up);gc.addEventListener('pointerleave',()=>{if(!ps.size)hov=null});
 gc.addEventListener('wheel',e=>{e.preventDefault();zoomAt(Math.pow(1.0015,e.deltaY*(e.deltaMode?40:1)),e.clientX,e.clientY)},{passive:false})}
$('gzIn').addEventListener('click',()=>zoomAt(1/1.6));$('gzOut').addEventListener('click',()=>zoomAt(1.6));$('gFit').addEventListener('click',fitAll);$('gRand').addEventListener('click',surprise);$('gYou').addEventListener('click',()=>followYou(Math.min(cv.d,S.cur.R*.22)));
$('gClose').addEventListener('click',toggleG);$('gUni').addEventListener('click',()=>{toggleG();toggleMap()});
function holoKey(e){if(!S.gOpen)return false;if(e.code==='Escape'&&pick.style.display==='block'){hidePick();return true}return false}
export {drawG,holoKey,holoRender,toggleG,warp};
