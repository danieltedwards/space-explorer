// Sol's real small bodies: the asteroid belt, Trojans and Kuiper belt from JPL data (a snapshot of about 1 January 2000,
// moved forward to today), dwarf planets, comets Halley and Swift-Tuttle, meteor shower dust streams, and shooting stars near Earth.
// The planets sit where they really are today (JPL approximate orbital elements).
import {ADD,T,V3,gauss,isTouch,rng} from './core.js';
import {dotTex} from './textures.js';
import {PR} from './renderer.js';
import {atmMat,outlineMat,planetMat} from './shaders.js';
import {S,tmp} from './state.js';
import {addCraft,addLagrange,probe} from './spacecraft.js';
import {stepK} from './gfx.js';
import {COMETS,DWARFS,PLANET_LON,SB_CLASSES,SHOWERS as SH0} from './sol-data.js';
import {MORE_SHOWERS} from './shower-data.js';
const SHOWERS=[...SH0,...MORE_SHOWERS];
import {VISITED} from './visited-data.js';
import {MORE_TNO} from './tno-data.js';
import {MORE_COMETS} from './comet-data.js';
import {CRUISE} from './cruise-data.js';
import {INTERSTELLAR} from './interstellar-data.js';

// AU -> game units, the same squeeze as Sol's planets (Earth at 270, Neptune near 1,480).
const SQ=a=>270*Math.sqrt(a);
// Ecliptic (x, y, z north) -> game space (x, z, y): the ecliptic is the game's flat plane.
function toGame(x,y,z,out=new V3()){const r=Math.hypot(x,y,z)||1e-9,k=SQ(r)/r;return out.set(x*k,z*k,y*k)}
const D2R=Math.PI/180;
// Position on an orbit (a, e, i, node, peri) at eccentric anomaly E, in ecliptic AU.
function orbitPos(el,E){const[a,e]=el;return rotEl(el,a*(Math.cos(E)-e),a*Math.sqrt(1-e*e)*Math.sin(E))}
// The same for an open (hyperbolic) path, e > 1 and a < 0, at hyperbolic anomaly H.
function hypPos(el,H){const[a,e]=el;return rotEl(el,a*(Math.cosh(H)-e),-a*Math.sqrt(e*e-1)*Math.sinh(H))}
function keplerH(M,e){let H=Math.asinh(M/e);for(let k=0;k<40;k++)H-=(e*Math.sinh(H)-H-M)/(e*Math.cosh(H)-1);return H}
function rotEl(el,X,Y){const[,,i,O,w]=el,ci=Math.cos(i*D2R),si=Math.sin(i*D2R),cO=Math.cos(O*D2R),sO=Math.sin(O*D2R),cw=Math.cos(w*D2R),sw=Math.sin(w*D2R);
 return[X*(cw*cO-sw*sO*ci)+Y*(-sw*cO-cw*sO*ci),X*(cw*sO+sw*cO*ci)+Y*(-sw*sO+cw*cO*ci),X*sw*si+Y*cw*si]}
// Where an orbit crosses 1 AU (Earth's distance), picking the crossing nearer the ascending or descending node.
function earthCrossing(el,node){const[a,e,i,O,w]=el,p=a*(1-e*e),c=(p-1)/e;
 // the parent no longer crosses Earth's orbit (e.g. 2003 EH1): mark the stream where its node nearest 1 AU meets Earth's orbit
 if(Math.abs(c)>1){const ns=[-w*D2R,Math.PI-w*D2R].map(nu=>{const E=2*Math.atan(Math.sqrt((1-e)/(1+e))*Math.tan(nu/2)),q=orbitPos(el,E),r=Math.hypot(...q);return{q,r}}).sort((A,B)=>Math.abs(A.r-1)-Math.abs(B.r-1));
  const{q,r}=ns[0];return Math.abs(r-1)<.5?q.map(x=>x/r):null}
 const cands=[Math.acos(c),-Math.acos(c)].map(nu=>{const E=2*Math.atan(Math.sqrt((1-e)/(1+e))*Math.tan(nu/2));return{nu,pos:orbitPos(el,E)}});
 const want=node==='desc'?Math.PI:0;cands.sort((A,B)=>{const d=n=>Math.abs(Math.atan2(Math.sin(n.nu+w*D2R-want),Math.cos(n.nu+w*D2R-want)));return node?d(A)-d(B):Math.abs(A.pos[2])-Math.abs(B.pos[2])});return cands[0].pos}

// ----- Today's sky -----
// JPL "Keplerian Elements for Approximate Positions of the Major Planets" (Standish), valid 1800-2050:
// a (AU), e, inclination, mean longitude, longitude of perihelion, ascending node (degrees), each with its change per century.
const PEL={Mercury:[.38709927,.00000037,.20563593,.00001906,7.00497902,-.00594749,252.2503235,149472.67411175,77.45779628,.16047689,48.33076593,-.12534081],
 Venus:[.72333566,.0000039,.00677672,-.00004107,3.39467605,-.0007889,181.9790995,58517.81538729,131.60246718,.00268329,76.67984255,-.27769418],
 Earth:[1.00000261,.00000562,.01671123,-.00004392,-.00001531,-.01294668,100.46457166,35999.37244981,102.93768193,.32327364,0,0],
 Mars:[1.52371034,.00001847,.0933941,.00007882,1.84969142,-.00813131,-4.55343205,19140.30268499,-23.94362959,.44441088,49.55953891,-.29257343],
 Jupiter:[5.202887,-.00011607,.04838624,-.00013253,1.30439695,-.00183714,34.39644051,3034.74612775,14.72847983,.21252668,100.47390909,.20469106],
 Saturn:[9.53667594,-.0012506,.05386179,-.00050991,2.48599187,.00193609,49.95424423,1222.49362201,92.59887831,-.41897216,113.66242448,-.28867794],
 Uranus:[19.18916464,-.00196176,.04725744,-.00004397,.77263783,-.00242939,313.23810451,428.48202785,170.9542763,.40805281,74.01692503,.04240589],
 Neptune:[30.06992276,.00026291,.00859048,.00005105,1.77004347,.00035372,-55.12002969,218.45945325,44.96476227,-.32241464,131.78422574,-.00508664]};
const SNAP=Date.UTC(2000,0,1),YR=365.25*864e5;
// Solves Kepler's equation M = E - e sin E.
function kepler(M,e){let E=M+e*Math.sin(M);for(let i=0;i<8;i++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));return E}
// A planet's heliocentric ecliptic position (AU) on a date.
function planetPos(n,date){const T=(date-Date.UTC(2000,0,1,12))/(YR*100),k=PEL[n];if(!k)return null;
 const a=k[0]+k[1]*T,e=k[2]+k[3]*T,L=k[6]+k[7]*T,wb=k[8]+k[9]*T,O=k[10]+k[11]*T,M=((((L-wb)%360)+540)%360-180)*D2R;
 return orbitPos([a,e,k[4]+k[5]*T,O,wb-O],kepler(M,e))}
// Turns a snapshot position around the Sun by the angle it has covered since 2000 (circular-orbit estimate).
function spinOn(x,y,z,yrs,lock){const r=Math.hypot(x,y,z),da=lock??2*Math.PI*yrs/Math.pow(Math.max(r,.3),1.5),c=Math.cos(da),s=Math.sin(da);return[x*c-y*s,x*s+y*c,z]}
// Comets: find where the snapshot puts them on their orbit, then run the clock forward.
function cometNow(el,p,yrs){let bE=0,bd=1e9;const f=E=>{const q=orbitPos(el,E);return Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])};
 for(let E=-Math.PI;E<Math.PI;E+=.002){const d=f(E);if(d<bd){bd=d;bE=E}}
 const[a,e]=el,M=bE-e*Math.sin(bE)+2*Math.PI*yrs/Math.pow(a,1.5);return orbitPos(el,kepler(M,e))}
const solDate=()=>S.solDate||(S.solDate=new Date());
const sinceSnap=()=>(solDate()-SNAP)/YR;
// Trojans and Hildas are locked to Jupiter, so they move round with it.
const jupShift=()=>{const q=planetPos('Jupiter',solDate());return Math.atan2(q[1],q[0])-PLANET_LON.Jupiter};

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
 const pos=new Float32Array(m*3),col=new Float32Array(m*3),sz=new Float32Array(m),q=120/32767,v=new V3(),yrs=sinceSnap(),js=jupShift();let k=0;
 for(let i=0;i<n;i+=step){const o=i*8,c=SB_CLASSES[dv.getUint8(o+6)],s=dv.getUint8(o+7);toGame(...spinOn(dv.getInt16(o,true)*q,dv.getInt16(o+2,true)*q,dv.getInt16(o+4,true)*q,yrs,c==='TJN'||c==='HYA'?js:undefined),v);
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
// Comet tails. A comet only grows one near the Sun (inside about 3 AU, where its ice starts to boil off), longer the
// closer it gets. Two tails, as in real comets: a straight blue gas (ion) tail pointing straight away from the Sun, and
// a wider, pale yellow dust tail that curves back along the orbit. Lengths are squeezed like Sol's distances.
const tailMat=(col,op)=>new T.ShaderMaterial({uniforms:{uCol:{value:new T.Color(...col)},uOp:{value:op}},transparent:true,depthWrite:false,blending:ADD,side:T.DoubleSide,
 vertexShader:'varying float vT;varying vec3 vN,vV;void main(){vT=clamp(-position.y,0.,1.);vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
 fragmentShader:'uniform vec3 uCol;uniform float uOp;varying float vT;varying vec3 vN,vV;void main(){float e=pow(abs(dot(normalize(vN),normalize(vV))),1.6);float a=pow(1.-vT,1.6)*smoothstep(0.,.06,vT)*e*uOp;gl_FragColor=vec4(uCol*a,a);}'});
function tailLen(rAU){return rAU>=3?0:70*Math.pow(Math.max(rAU,.25),-1.5)*Math.min(1,(3-rAU)/1)}
function cometTail(it,q,vel){const r=Math.hypot(...q),L=tailLen(r);it.tail=Math.round(L);if(L<=0)return;
 const away=it.obj.position.clone().normalize(),back=vel.clone().normalize().negate();
 const mk=(dir,w,col,op)=>{const g=new T.ConeGeometry(1,1,40,8,true);g.translate(0,-.5,0); // apex at the comet, open end 1 unit down -y
  const m=new T.Mesh(g,tailMat(col,op));m.scale.set(L*w,L,L*w);m.quaternion.setFromUnitVectors(new V3(0,-1,0),dir);m.renderOrder=2;m.frustumCulled=false;it.obj.add(m)};
 mk(away,.05,[.45,.72,1],1.1);
 mk(away.clone().addScaledVector(back,.45).normalize(),.2,[1,.9,.7],.9);
 {const sp=new T.Sprite(new T.SpriteMaterial({map:dotTex,color:new T.Color(.75,.9,1),transparent:true,opacity:.7,blending:ADD,depthWrite:false}));sp.scale.set(L*.14,L*.14,1);it.obj.add(sp)} // the bright coma around the nucleus
 it.fact+=' Its tails are out now: the blue gas tail points straight away from the Sun, the pale dust tail curves back along its path.'}
function todayComet(it,q){const E=planetPos('Earth',solDate()),r=Math.hypot(...q),de=Math.hypot(q[0]-E[0],q[1]-E[1],q[2]-E[2]);
 it.fact+=' Today: '+r.toFixed(2)+' AU from the Sun and '+(de*AU_KM/1e6).toLocaleString(undefined,{maximumFractionDigits:0})+' million km from Earth.'}

// Adds everything to Sol's scene. Returns the farthest distance used, for the system edge.
function addSol(grp,list){const r=rng(2000);let far=0;belt(grp);addMoons(grp,list);placeGalilean(list);far=addCraft(grp,list,toGame);addLagrange(grp,list);
 const yrs=sinceSnap();todayFacts(list);realEarth(list);realMoon(list);realRates(list);placeMoons(list);
 for(const d of DWARFS){const p=toGame(...spinOn(...d.p,yrs)),rr=Math.max(.9,3*(d.d/4879)**.6),it=rockBody(grp,list,d.n,d.k,d.f,p,rr,PALS[d.n]||PALS.Ceres,d.p[0]**2+d.p[1]**2>100,(d.n.length*977)%9999);
  if(d.n==='Haumea')it.body.scale.set(1.5,.8,1);far=Math.max(far,p.length());
  if(d.n==='Pluto'){const mg=new T.Group(),mb=new T.Mesh(new T.SphereGeometry(rr*.5,24,16),planetMat({type:3,pal:[[.6,.58,.56],[.45,.43,.42],[.72,.7,.68]],seed:7,r:rr*.5}));mg.add(mb);grp.add(mg);
   list.push({name:'Charon',type:'Moon of Pluto',fact:"Pluto's largest moon, half Pluto's size. The two always keep the same faces toward each other, turning together once every 6.4 days.",obj:mg,body:mb,r:rr*.5,moon:{p:it.obj,d:rr*3.2,a:0,s:2*Math.PI/(6.38723*86400)},spin:.02});
   // Pluto's real spin axis (IAU 2015 pole RA 132.99, Dec -6.16: tipped about 120 degrees to its orbit), one turn in 6.39 days; Charon circles in its equator.
   const q=new T.Quaternion().setFromUnitVectors(new V3(0,1,0),poleGame(132.993,-6.163)),tg=new T.Group();tg.quaternion.copy(q);it.obj.add(tg);tg.add(it.body);it.obj.userData.poleQ=tg.quaternion;
   it.spin=EARTH_SIGN*2*Math.PI/(6.38723*86400)/.3;it.fact+=' It spins tipped over by about 120 degrees, so Charon circles it almost on end.'}}
 placeMoons(list); // again, now that Charon exists
 for(const c of COMETS){const p=toGame(...(c.el?cometNow(c.el,c.p,yrs):spinOn(...c.p,yrs))),it=rockBody(grp,list,c.n,c.k,c.f,p,.8,[[.3,.3,.3],[.2,.2,.2],[.45,.45,.45]],false,5);
  const m=new T.SpriteMaterial({map:dotTex,color:new T.Color(.6,.8,1),transparent:true,opacity:.35,blending:ADD,depthWrite:false}),sp=new T.Sprite(m);sp.scale.set(6,6,1);it.obj.add(sp);if(c.el){it.el=c.el;const q=cometNow(c.el,c.p,yrs);cometTail(it,q,toGame(...cometNow(c.el,c.p,yrs+1/365.25)).sub(p))}}
 // Small worlds explored by spacecraft, at today's real positions from their orbital elements.
 for(const v of [...VISITED,...MORE_COMETS,...MORE_TNO]){const[a,e,i,O,w,M0]=v.el,elAt=t=>{const days=(t-(v.jd-2440587.5)*864e5)/864e5,M=(M0+360*days/(365.25*a**1.5))*D2R;return orbitPos([a,e,i,O,w],kepler(M%(2*Math.PI),e))};
  const q=elAt(solDate()),p=toGame(...q),rr=Math.max(.6,Math.min(1.6,.6+.25*Math.log10(1+v.d)*2)),pal=v.comet?[[.3,.3,.3],[.2,.2,.2],[.45,.45,.45]]:[[.42,.38,.34],[.3,.27,.25],[.56,.52,.47]];
  const it=rockBody(grp,list,v.n,v.k,v.f,p,rr,pal,false,(v.n.length*613)%9999);it.el=[a,e,i,O,w];if(v.sc)it.body.scale.set(...v.sc);it.visited=VISITED.includes(v);far=Math.max(far,p.length());
  if(MORE_COMETS.includes(v))todayComet(it,q);
  if(v.comet){const m=new T.SpriteMaterial({map:dotTex,color:new T.Color(.6,.8,1),transparent:true,opacity:.3,blending:ADD,depthWrite:false}),sp=new T.Sprite(m);sp.scale.set(5,5,1);it.obj.add(sp);
   cometTail(it,q,toGame(...elAt(solDate().getTime()+864e5)).sub(p))}}
 // Interstellar visitors on their open paths (js/interstellar-data.js, JPL Horizons): placed by the hyperbolic Kepler equation.
 for(const v of INTERSTELLAR){const[a,e,i,O,w,M0]=v.el,at=t=>{const days=(t-(v.jd-2440587.5)*864e5)/864e5;return hypPos(v.el,keplerH((M0+360*days/(365.25*(-a)**1.5))*D2R,e))};
  const q=at(solDate()),p=toGame(...q),pal=v.comet?[[.3,.3,.3],[.2,.2,.2],[.45,.45,.45]]:[[.5,.36,.3],[.36,.25,.2],[.62,.48,.4]];
  const it=rockBody(grp,list,v.n,v.k,v.f,p,.7,pal,false,(v.n.length*733)%9999);it.el=[a,e,i,O,w];if(v.sc)it.body.scale.set(...v.sc);far=Math.max(far,p.length());
  it.fact+=' Leaving at about '+v.v+' km/s.';todayComet(it,q);
  if(v.comet){const sp=new T.Sprite(new T.SpriteMaterial({map:dotTex,color:new T.Color(.6,.8,1),transparent:true,opacity:.3,blending:ADD,depthWrite:false}));sp.scale.set(5,5,1);it.obj.add(sp);cometTail(it,q,toGame(...at(solDate().getTime()+864e5)).sub(p))}}
 // Spacecraft at work among the planets, at today's real positions (js/cruise-data.js, JPL Horizons).
 for(const c of CRUISE){const[a,e,i,O,w,M0]=c.el,days=(solDate()-(c.jd-2440587.5)*864e5)/864e5,M=(M0+360*days/(365.25*a**1.5))*D2R;
  const q=orbitPos([a,e,i,O,w],kepler(((M%(2*Math.PI))+2*Math.PI)%(2*Math.PI),e)),pg=new T.Group();toGame(...q,pg.position);if(c.at){const t=list.find(b=>b.name===c.at);if(t)pg.position.copy(t.obj.position)}if(c.off)pg.position.add(new V3(...c.off));grp.add(pg);
  const body=probe(.45);body.lookAt(new V3());pg.add(body);
  // the probe's colors are set for the dim outer solar system; this close to the Sun they would blow out under bloom
  body.traverse(m=>{if(m.isMesh&&m.material.color){m.material=m.material.clone();m.material.color.multiplyScalar(.18*Math.min(1,q[0]**2+q[1]**2+q[2]**2))}});
  const it={name:c.n,type:c.k,fact:c.f,obj:pg,r:.6,craft:true,spin:0,el:c.at?null:[a,e,i,O,w]};
  if(c.orb){const t=list.find(b=>b.name===c.at);if(t)it.moon={p:t.obj,a:1,s:2*Math.PI/(c.orb[1]*3600),d:c.orb[0],real:1}}todayComet(it,q);list.push(it);far=Math.max(far,pg.position.length())}
 // Meteor shower dust streams along the parents' real orbits, and a marker where Earth crosses each one.
 const now=new Date();
 for(const sh of SHOWERS){if(sh.stream!==false){const N=isTouch?700:1400,pos=new Float32Array(N*3),col=new Float32Array(N*3),sz=new Float32Array(N),v=new V3();
   for(let i=0;i<N;i++){const E=(r()*2-1)*Math.PI,q=orbitPos(sh.el,E),rr=Math.hypot(...q),j=.012*rr;toGame(q[0]+gauss(r)*j,q[1]+gauss(r)*j,q[2]+gauss(r)*j,v);pos.set([v.x,v.y,v.z],i*3);const b=.35+r()*.4;col.set(sh.col.map(c=>c*b*.8),i*3);sz[i]=.4}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('ac',new T.BufferAttribute(col,3));g.setAttribute('sz',new T.BufferAttribute(sz,1));const p=new T.Points(g,pointsMat());scaleHook(p);grp.add(p)}
  // mk: Earth's heliocentric longitude at the peak, for a stream that has drifted away from its parent's orbit
  const x=sh.mk!=null?[Math.cos(sh.mk*D2R),Math.sin(sh.mk*D2R),0]:earthCrossing(sh.el,sh.node);if(!x)continue;const pg=new T.Group();toGame(...x,pg.position);grp.add(pg);
  const m=new T.SpriteMaterial({map:dotTex,color:new T.Color(...sh.col),transparent:true,opacity:.7,blending:ADD,depthWrite:false}),sp=new T.Sprite(m);sp.scale.set(7,7,1);pg.add(sp);
  const pk=new Date(now.getFullYear(),sh.peak[0]-1,sh.peak[1]),days=Math.round((pk-now)/864e5),mon=pk.toLocaleString(undefined,{month:'long',day:'numeric'});
  list.push({name:sh.n,type:'Meteor shower stream',fact:'Dust shed by '+sh.parent+'. Earth passes through here around '+mon+' each year, when it gives up to about '+sh.zhr+' meteors an hour.'+(sh.note?' '+sh.note:'')+(Math.abs(days)<=3?' The peak is happening now!':days>3&&days<45?' Next peak in '+days+' days.':''),obj:pg,r:3})}
 return far}

// Sol's planets sit at their real longitudes today (the belts above are moved forward to match).
const solAngle=name=>{const q=planetPos(name,solDate());return q?Math.atan2(q[1],q[0]):PLANET_LON[name]};
// Adds today's distances to the planets' info cards, and the date to the Sun's.
const AU_KM=149597870.7,LMIN=AU_KM/299792.458/60;
const lt=au=>{const m=au*LMIN;return m<90?Math.round(m)+' minutes':(m/60).toFixed(1)+' hours'};
function todayFacts(list){const d=solDate(),E=planetPos('Earth',d),day=d.toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'});
 for(const b of list){if(b.sun&&!b.today){b.today=1;b.fact+=' The planets here are where they really are today, '+day+'.'}
  const q=PEL[b.name]&&planetPos(b.name,d);if(!q||b.today)continue;b.today=1;const r=Math.hypot(...q);
  if(b.name==='Earth'){b.fact+=' Today it is '+(r*AU_KM/1e6).toFixed(1)+' million km from the Sun.';continue}
  const de=Math.hypot(q[0]-E[0],q[1]-E[1],q[2]-E[2]);b.fact+=' Today: '+r.toFixed(2)+' AU from the Sun and '+(de*AU_KM/1e6).toLocaleString(undefined,{maximumFractionDigits:0})+' million km from Earth (light takes '+lt(de)+' to cross that).'}}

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
// The real orbit of whatever you're near, locked on or pointing at (comets, asteroids, spacecraft and planets with known
// elements; not planets), drawn through the same squeeze as Sol's distances, so you can see how stretched and tilted it is.
let orb=null;const ORB_N=1024;
// (Planets keep their own circular guide lines; their game positions sit on those.)
const orbitOf=b=>b.el||null;
function orbitTick(){const b=S.lock&&S.lock.body||S.nearBody||S.cand,el=b&&b.obj&&b.obj.parent?orbitOf(b):null;
 if(!el){if(orb){orb.loop.visible=orb.strip.visible=false}return}
 if(!orb){const mk=C=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(ORB_N*3),3));const l=new C(g,new T.LineBasicMaterial({color:new T.Color(1,.7,.35),transparent:true,opacity:.55,blending:ADD,depthWrite:false}));l.frustumCulled=false;return l};
  orb={loop:mk(T.LineLoop),strip:mk(T.Line),b:null}}
 const open=el[1]>=1,line=open?orb.strip:orb.loop;(open?orb.loop:orb.strip).visible=false;
 if(line.parent!==b.obj.parent)b.obj.parent.add(line);line.visible=true;if(orb.b===b)return;orb.b=b;
 const P=line.geometry.attributes.position,v=new V3();
 if(open){const q=el[0]*(1-el[1]),h=ORB_N/2; // open path: out to 80 AU from the Sun on both sides, points packed near the Sun
  for(let j=0;j<ORB_N;j++){const t=Math.abs(j-h+.5)/(h-.5),r=q+(80-q)*t*t,H=Math.acosh(Math.max(1,(1-r/el[0])/el[1]))*(j<h?-1:1);toGame(...hypPos(el,H),v);P.setXYZ(j,v.x,v.y,v.z)}}
 else for(let j=0;j<ORB_N;j++){toGame(...orbitPos(el,j/ORB_N*2*Math.PI),v);P.setXYZ(j,v.x,v.y,v.z)} // even steps in eccentric anomaly
 P.needsUpdate=true;line.geometry.computeBoundingSphere()}
function solTick(dt,cam){if(!S.curSys||!S.curSys.sol||!S.sysRoot){if(orb){orb.loop.visible=orb.strip.visible=false}return}orbitTick();if(!met||met.l.parent!==S.sysRoot)initMeteors(S.sysRoot);
 const earth=S.bodies.find(b=>b.name==='Earth');if(!earth)return;const E=earth.obj.getWorldPosition(tmp),R=earth.r,near=cam.position.distanceTo(E)<R*14;
 met.acc+=dt*(near?1.2*met.boost:0);
 const P=met.l.geometry.attributes.position,C=met.l.geometry.attributes.color,HP=met.h.geometry.attributes.position,HC=met.h.geometry.attributes.color;
 for(const [i,m] of met.pool.entries()){if(m.t>=1&&met.acc>=1){met.acc-=1;toC.copy(cam.position).sub(E).normalize();
   do dir.set(gauss(Math.random)*1,gauss(Math.random),gauss(Math.random)).normalize();while(dir.dot(toC)<.25);
   tg.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).cross(dir).normalize();m.o=dir.clone().multiplyScalar(R*1.07).add(E);m.v=tg.clone().addScaledVector(dir,-.35).normalize().multiplyScalar(R*(1.2+Math.random()));m.t=0;m.life=.35+Math.random()*.4}
  if(m.t<1){m.t+=dt/m.life;const a=Math.min(1,m.t),f=Math.sin(Math.PI*a);pA.copy(m.o).addScaledVector(m.v,a*.6);pB.copy(pA).addScaledVector(m.v,-.4);HP.setXYZ(i,pA.x,pA.y,pA.z);HC.setXYZ(i,f,f*.95,f*.85);
   P.setXYZ(i*2,pA.x,pA.y,pA.z);P.setXYZ(i*2+1,pB.x,pB.y,pB.z);C.setXYZ(i*2,f,f*.95,f*.8);C.setXYZ(i*2+1,0,0,0)}else{C.setXYZ(i*2,0,0,0);C.setXYZ(i*2+1,0,0,0);HC.setXYZ(i,0,0,0)}}
 P.needsUpdate=true;C.needsUpdate=true;HP.needsUpdate=true;HC.needsUpdate=true}

// Earth turns once a day at the real rate, set to the real time of day (so its night side, and city lights,
// are where night is right now), and its axis leans the real way: the north pole tips toward ecliptic longitude
// 90 degrees, so the north has winter in December and summer in June.
const EARTH_SIGN=1,DAY=86400; // solar day, s (the Sun stays put in Sol)
function realEarth(list){const E=list.find(b=>b.name==='Earth');if(!E||!E.body||!E.body.parent)return;
 const tg=E.body.parent,p=E.obj.position,ang=Math.atan2(p.z,p.x),now=new Date(),h=now.getUTCHours()+now.getUTCMinutes()/60+now.getUTCSeconds()/3600;
 tg.rotation.set(23.44*D2R,0,0);E.body.rotation.y=Math.PI-ang+EARTH_SIGN*(h-12)/24*2*Math.PI;E.spin=EARTH_SIGN*2*Math.PI/DAY/.3;
 E.fact+=' Day and night here match the real time on Earth right now.';aurora(E)}
// Auroras: rings of glowing curtains around both poles, about 100 to 300 km up, where particles from the Sun hit the
// upper air (green from oxygen low down, red higher up). Brightest on the night side. Centred on the geographic poles
// for simplicity (the real ovals sit around the magnetic poles, a few degrees off).
const AUR_VS=`varying vec2 vUv;varying vec3 vWP;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const AUR_FS=`uniform float uT;uniform vec3 uCen;varying vec2 vUv;varying vec3 vWP;
void main(){float a=vUv.x*6.2831853,h=vUv.y;
 float n=.5+.5*sin(a*9.+uT*.25+sin(a*3.-uT*.1)*2.);n*=.7+.3*sin(a*31.-uT*.6+sin(a*5.)*3.);n=pow(max(n,0.),1.2);
 float v=smoothstep(0.,.18,h)*pow(1.-h,1.3);vec3 col=mix(vec3(.15,1.,.45),vec3(1.,.25,.45),smoothstep(.55,1.,h));
 vec3 up=normalize(vWP-uCen),toSun=normalize(-uCen);float night=smoothstep(.2,-.3,dot(up,toSun));
 gl_FragColor=vec4(col*n*v*(.12+.88*night)*1.35,1.);}`;
function aurora(E){const R=E.r,g=new T.Group();
 for(const sgn of [1,-1]){const lat=67*D2R,rr=R*1.035*Math.cos(lat),hh=R*.1,geo=new T.CylinderGeometry(rr,rr*1.04,hh,160,1,true);
  const m=new T.ShaderMaterial({uniforms:{uT:{value:0},uCen:{value:new V3()}},vertexShader:AUR_VS,fragmentShader:AUR_FS,transparent:true,blending:ADD,depthWrite:false,side:T.DoubleSide});
  const ring=new T.Mesh(geo,m);ring.position.y=sgn*(R*1.035*Math.sin(lat)+hh*.2);if(sgn<0)ring.rotation.x=Math.PI;
  ring.onBeforeRender=()=>{m.uniforms.uT.value=performance.now()/1000;E.obj.getWorldPosition(m.uniforms.uCen.value)};g.add(ring)}
 E.body.add(g);E.fact+=' Green auroras glow around both poles, where particles from the Sun hit the upper air.'}
// The Moon sits at its real place around Earth today (low-precision lunar theory, good to about a degree),
// moving at its real rate, so its phase seen from Earth is tonight's phase. Its card names the phase.
const PHASES=['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'];
// Phase name from the Moon's angle past the Sun: new, quarters and full only within about a day of the exact
// moment (12 degrees, as almanacs use them); crescent or gibbous in between.
const MAIN4=['New moon','First quarter','Full moon','Last quarter'];
function phaseOf(el){const d=el*180/Math.PI,k=Math.round(d/90)%4;if(Math.abs(d-Math.round(d/90)*90)<=12)return MAIN4[k];return PHASES[2*Math.floor(d/90)+1]}
function moonNow(date){const d=(date-Date.UTC(2000,0,1,12))/864e5,L=218.316+13.176396*d,M=(134.963+13.064993*d)*D2R,F=(93.272+13.22935*d)*D2R;
 return{lon:(L+6.289*Math.sin(M))*D2R,lat:5.128*Math.sin(F)*D2R}}
// Real rates for the time-speed control (js/timewarp.js): planet days and moon months (sidereal, in Earth days; minus =
// backwards).
const SPIN_D={Mercury:58.646,Venus:-243.02,Mars:1.026,Jupiter:.4135,Saturn:.444,Uranus:-.7183,Neptune:.6713};
const MONTH_D={Phobos:.31891023,Deimos:1.26244,Titan:15.945421,Mimas:.942422,Enceladus:1.370218,Tethys:1.887802,Dione:2.736915,Rhea:4.518212,Iapetus:79.3215,
 Miranda:1.413479,Ariel:2.520379,Umbriel:4.144177,Titania:8.705872,Oberon:13.463239,Triton:-5.876854,Charon:6.387};
// Where the moons of Mars, Saturn, Uranus, Neptune and Pluto really were on 1 Jan 2027 00:00 TDB, from NASA JPL Horizons
// (km from the planet's center, ecliptic J2000). The game turns each into an angle in the planet's equator and runs it
// forward at the real month above, so they sit in their real places today (to within a few degrees a year).
const MOON_EPOCH=Date.UTC(2027,0,1,0,0,-69),MOON_EPH={Charon:[-1865.1,-11742.9,-15578.7],Phobos:[1260.4,9182.6,-145.7],Deimos:[-5086.7,22588,3712.2],
 Mimas:[-71830.6,-149413.6,91048.4],Enceladus:[188523.5,-134899.4,52437.8],Tethys:[-106772,-238429.8,136282.7],Dione:[376081,-19708.8,-25972.3],
 Rhea:[-510961.3,129816.1,-20785.4],Titan:[572658.6,-958198.9,437090.9],Iapetus:[2880606.1,-1961410.3,-127618.6],
 Miranda:[66508.6,-34992.1,-106099],Ariel:[11282.9,23783.5,189202.2],Umbriel:[69536.9,20262.1,255261.9],Titania:[424560.1,-96525.8,-25254.6],
 Oberon:[537023.3,-87274.7,209252.1],Triton:[-158057.4,158572.9,275130.2]};
// A north pole (J2000 RA/Dec, degrees) as a game direction: equatorial -> ecliptic -> game (x, ecliptic z, ecliptic y).
function poleGame(ra,dec){const r=D2R,e=23.4393*r,x=Math.cos(dec*r)*Math.cos(ra*r),y=Math.cos(dec*r)*Math.sin(ra*r),z=Math.sin(dec*r);
 return new V3(x,-y*Math.sin(e)+z*Math.cos(e),y*Math.cos(e)+z*Math.sin(e)).normalize()}
function placeMoons(list,now=new Date()){const dt=(now-MOON_EPOCH)/1000;
 for(const [n,e] of Object.entries(MOON_EPH)){const b=list.find(x=>x.name===n&&x.moon);if(!b)continue;
  const v=new T.Vector3(e[0],e[2],e[1]).normalize(),q=b.moon.p.userData.poleQ;if(q)v.applyQuaternion(q.clone().invert()); // ecliptic (x,y,z) -> game (x,z,y)
  b.moon.a=Math.atan2(v.z,v.x)+b.moon.s*dt;b.moon.real=1}}
function realRates(list){for(const b of list){const P=SPIN_D[b.name];if(P&&!b.moon)b.spin=EARTH_SIGN*2*Math.PI/(P*86400)/.3;
 const M=MONTH_D[b.name];if(M&&b.moon){b.moon.s=2*Math.PI/(M*86400);if(M<0)b.moon.s=-Math.abs(b.moon.s)}}}
// Back to live after speeding time up: Earth's turn, our Moon and Jupiter's moons return to where they are right now.
function syncNow(list){const E=list.find(b=>b.name==='Earth');if(E&&E.body){const p=E.obj.position,ang=Math.atan2(p.z,p.x),now=new Date(),h=now.getUTCHours()+now.getUTCMinutes()/60+now.getUTCSeconds()/3600;E.body.rotation.y=Math.PI-ang+EARTH_SIGN*(h-12)/24*2*Math.PI}
 const m=list.find(b=>b.name==='The Moon');if(m&&m.moon)m.moon.a=moonNow(new Date()).lon;placeGalilean(list);placeMoons(list)}
function realMoon(list){const m=list.find(b=>b.name==='The Moon'),E=list.find(b=>b.name==='Earth');if(!m||!m.moon||!E)return;
 const now=new Date(),{lon}=moonNow(now),q=planetPos('Earth',now),sunLon=Math.atan2(-q[1],-q[0]);
 m.moon.a=lon;m.moon.s=2*Math.PI/(27.32*86400);
 const el=((lon-sunLon)%(2*Math.PI)+2*Math.PI)%(2*Math.PI),lit=Math.round((1-Math.cos(el))/2*100),ph=phaseOf(el);
 const days=Math.round((el/(2*Math.PI))*29.53*10)/10;
 m.fact+=' Tonight it is a '+ph.toLowerCase()+(/moon$/i.test(ph)?'':' moon')+', '+lit+'% lit ('+days+' days since new moon). It sits where it really is around Earth right now.';
 m.phase={name:ph,lit}}
// ----- Tonight's sky, as seen from Earth -----
// Which naked-eye planets are up in the evening or morning (by their angle from the Sun), the Moon's phase and next
// full moon, and the next meteor shower peak. Used by the directory in Sol.
const NAKED=['Mercury','Venus','Mars','Jupiter','Saturn'];
// The major yearly meteor showers: [name, peak month, day, meteors an hour at best] (International Meteor Organization).
const MAJOR=[['Quadrantids',1,3,110],['Lyrids',4,22,18],['Eta Aquariids',5,6,50],['Southern Delta Aquariids',7,30,25],['Perseids',8,12,100],['Orionids',10,21,20],['Leonids',11,17,15],['Geminids',12,14,150],['Ursids',12,22,10]];
const wrap=a=>((a%(2*Math.PI))+3*Math.PI)%(2*Math.PI)-Math.PI;
function moonEl(date){const q=planetPos('Earth',date);return((moonNow(date).lon-Math.atan2(-q[1],-q[0]))%(2*Math.PI)+2*Math.PI)%(2*Math.PI)}
// Jupiter's four big moons where they really are (Meeus, Astronomical Algorithms ch. 44, low-accuracy method: good to
// a few hundredths of Jupiter's width). u is each moon's angle around Jupiter from the point nearest Earth, counted
// the way the moons go; X is how far it sits from Jupiter as Earth sees it, in Jupiter radii, plus to the west.
const GAL=[['Io',163.8069,203.4058646,5.9057],['Europa',358.414,101.2916335,9.3966],['Ganymede',5.7176,50.234518,14.9883],['Callisto',224.8092,21.48798,26.3627]];
function galilean(now=new Date()){const d=(now-Date.UTC(2000,0,1,12))/864e5,sn=x=>Math.sin(x*D2R),cs=x=>Math.cos(x*D2R);
 const V=172.74+.00111588*d,M=357.529+.9856003*d,N=20.02+.0830853*d+.329*sn(V),J=66.115+.9025179*d-.329*sn(V);
 const A=1.915*sn(M)+.02*sn(2*M),B=5.555*sn(N)+.168*sn(2*N),K=J+A-B,R=1.00014-.01671*cs(M)-.00014*cs(2*M),r=5.20872-.25208*cs(N)-.00611*cs(2*N);
 const De=Math.sqrt(r*r+R*R-2*r*R*cs(K)),psi=Math.asin(R/De*sn(K))/D2R,t=d-De/173;
 const u=GAL.map(([,u0,w])=>u0+w*t+psi-B),G=331.18+50.310482*t,H=87.45+21.569231*t;
 u[0]+=.473*sn(2*(u[0]-u[1]));u[1]+=1.065*sn(2*(u[1]-u[2]));u[2]+=.165*sn(G);u[3]+=.843*sn(H);
 return GAL.map(([n,,w,a],i)=>{const X=a*sn(u[i]),c=cs(u[i]);return{n,u:u[i]*D2R,X,w:w*D2R/86400,hid:Math.abs(X)<1?(c>0?'in front of Jupiter':'behind Jupiter'):''}})}
// Put the game's Galilean moons at those angles (in Jupiter's equator, real rates, so they barely move while you watch).
function placeGalilean(list,now=new Date()){const Jb=list.find(b=>b.name==='Jupiter');if(!Jb)return;
 const E=planetPos('Earth',now),Jp=planetPos('Jupiter',now),ex=E[0]-Jp[0],ey=E[1]-Jp[1],el=Math.hypot(ex,ey),e=[ex/el,ey/el];
 for(const g of galilean(now)){const b=list.find(x=>x.name===g.n&&x.moon);if(!b)continue;
  const v=new T.Vector3(Math.cos(g.u)*e[0]-Math.sin(g.u)*e[1],0,Math.cos(g.u)*e[1]+Math.sin(g.u)*e[0]); // ecliptic (x,y) -> game (x,z)
  const q=b.moon.p.userData.poleQ;if(q)v.applyQuaternion(q.clone().invert());b.moon.a=Math.atan2(v.z,v.x);b.moon.s=g.w;b.moon.real=1}}
function skyTonight(now=new Date()){const E=planetPos('Earth',now),sun=Math.atan2(-E[1],-E[0]),up=[];
 for(const n of NAKED){const q=planetPos(n,now),g=[q[0]-E[0],q[1]-E[1]],d=wrap(Math.atan2(g[1],g[0])-sun),el=Math.abs(d)*180/Math.PI;
  const min=n==='Mercury'?18:n==='Venus'?15:20;if(el<min){up.push({n,when:'hidden in the Sun\'s glare',el,vis:false});continue}
  up.push({n,el,vis:true,when:el>145?'up all night':d>0?'evening sky, '+(el>90?'high after dark':'in the west after sunset'):'morning sky, '+(el>90?'high before dawn':'in the east before sunrise')})}
 const el=moonEl(now),lit=Math.round((1-Math.cos(el))/2*100),ph=phaseOf(el);
 let full=null,prev=el;for(let h=6;h<24*31;h+=6){const t=new Date(+now+h*36e5),e=moonEl(t);if(prev<Math.PI&&e>=Math.PI){full=t;break}prev=e}
 // the next new moon or quarter (full has its own line): the next 90-degree mark ahead of now
 let next=null;{const q=Math.floor(el/(Math.PI/2))+1,tgt=q*Math.PI/2,n=MAIN4[q%4];if(n!=='Full moon'){let p=el;for(let h=3;h<24*10;h+=3){const t=new Date(+now+h*36e5);let e=moonEl(t);if(e<p-1)e+=2*Math.PI;if(e>=tgt){next={n,d:t};break}p=e}}}
 const y=now.getFullYear(),pk=MAJOR.map(([n,m,dd,zhr])=>{let d=new Date(y,m-1,dd);if(d<now-2*864e5)d=new Date(y+1,m-1,dd);return{n,d,zhr}}).sort((a,b)=>a.d-b.d)[0];
 return{planets:up,moon:{ph,lit,full,next},shower:pk}}
// distance of a Sol moon from its planet's center in km (real orbit size), 0 if unknown
const MOON_KM={'The Moon':384400,Io:421700,Europa:671100,Ganymede:1070400,Callisto:1882700};
const moonKm=n=>MOON_KM[n]||(MOON_EPH[n]?Math.hypot(...MOON_EPH[n]):0);
export {skyTonight,planetPos,galilean,moonKm,solDate};
export {addSol,placeMoons,solAngle,solTick,syncNow,toGame};
