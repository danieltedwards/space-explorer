// Real distances inside a star system, for labels, the Directory and the autopilot button.
// The game squeezes every system so it can be flown, so game units / 270 gave wrong numbers
// (Uranus showed about 3 AU from Earth instead of about 19). This undoes the squeeze:
// - Sol's eight planets sit on hand-set rings (150, 215, 270 ... 1300 units) at their real directions:
//   they count at their real distance from the Sun today (JPL elements, planetPos).
// - Everything else in Sol is placed at 270*sqrt(real AU) (SQ in solar.js).
// - A real star's planets sit at 270*sqrt(a) but are pushed out to stay at least 40-60 units apart
//   (realPlanets in systems.js), so they count at their catalogue orbit size, and the ship in between
//   is placed by the same ring-to-AU table that Sol uses.
// - Moons count at their real orbit size from their planet; the L1/L2 telescopes at 0.01 AU from Earth.
// - Close to a planet or moon, distances use the body's real size (its radius in game units = its real radius).
import {V3} from './core.js';
import {ship} from './ship.js';
import {AU,S} from './state.js';
import {moonKm,planetPos,solDate} from './solar.js';
import {kmOf} from './scan.js';
const KM=149597871,SOL=['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune'];
// game ring radius -> real AU, for the ship in open space in Sol (exact on each planet's ring)
const KN=[[0,0],[150,.387],[215,.723],[270,1],[350,1.524],[600,5.203],[850,9.537],[1080,19.19],[1300,30.07],[270*Math.sqrt(50),50]];
const a=new V3(),b=new V3(),c=new V3(),sh=new V3();
const sol=()=>!!(S.curSys&&S.curSys.sol);
// ring table for a real star: each planet's game ring -> its real orbit size (catalogue a)
let kSys=null,kTab=null;
function knots(){if(sol())return KN;if(kSys!==S.curSys){kSys=S.curSys;kTab=[[0,0]];
  for(const x of S.bodies.filter(x=>x.ex&&x.ex.a>0).map(x=>[x.obj.position.length(),x.ex.a]).sort((p,q)=>p[0]-q[0]))if(x[0]>kTab[kTab.length-1][0]&&x[1]>kTab[kTab.length-1][1])kTab.push(x);
  if(kTab.length<2)kTab=null}return kTab}
function rAt(r){const K=knots();if(!K)return r*r/(AU*AU);const[rl,Rl]=K[K.length-1];
 if(r>=rl)return sol()?(r>=KN[KN.length-1][0]?r*r/(AU*AU):Rl):Rl*r/rl;
 for(let i=1;i<K.length;i++)if(r<K[i][0]){const[r0,R0]=K[i-1],[r1,R1]=K[i];return R0+(R1-R0)*(r-r0)/(r1-r0)}}
// game position (star at the origin) -> real position in AU, same directions
function realAt(p,out){const r=p.length();return r<1e-9?out.set(0,0,0):out.copy(p).multiplyScalar(rAt(r)/r)}
// a moon's planet, or Earth for the L1/L2 telescopes; else the body itself
const root=bd=>{const m=bd.moon||bd.lag,o=m&&(m.p||m.from);if(!o)return bd;if(m.pb===undefined)m.pb=S.bodies.find(x=>x.obj===o)||null;return m.pb||bd};
// real radius in km (Sol from the data sheets, real planets from their catalogue size), 0 if unknown
const radKm=bd=>{if(bd.rk===undefined)bd.rk=bd.sun&&sol()?696000:bd.ex&&bd.ex.q&&bd.ex.q[3]?bd.ex.q[3]*6371:sol()?kmOf(bd)/2:0;return bd.rk};
function realOf(bd,out){
 if(bd.sun)return out.set(0,0,0);
 if(bd.moon&&bd.moon.p){const P=root(bd);if(P!==bd)return realOf(P,out);return realAt(bd.moon.p.getWorldPosition(c),out)}
 if(bd.lag){const P=bd.lag.from;realAt(P.getWorldPosition(c),out);const d=c.copy(bd.obj.position).sub(P.position).normalize();return out.addScaledVector(d,.01)}
 const p=bd.obj.getWorldPosition(c);
 if(bd.ex&&bd.ex.a>0){const r=p.length();return r>0?out.copy(p).multiplyScalar(bd.ex.a/r):out.set(0,0,0)}
 if(sol()&&SOL.includes(bd.name)){const q=planetPos(bd.name,solDate());const r=p.length();return q&&r>0?out.copy(p).multiplyScalar(Math.hypot(...q)/r):realAt(p,out)}
 // placed at 270*sqrt(AU) (comets, asteroids, dwarf planets, spacecraft): undo exactly, not through the ring table
 {const r=p.length();return r<1e-9?out.set(0,0,0):out.copy(p).multiplyScalar(r/(AU*AU))}}
// the body the ship is close to (its planet, if it is a moon), or null in open space
let aT=-1,aB=null;const anchor=()=>{const t=performance.now();if(t-aT>100){aT=t;aB=findAnchor()}return aB};
function findAnchor(){let best=null,bd=1e9;for(const x of S.bodies){if(x.sun)continue;const d=x.obj.getWorldPosition(a).distanceTo(ship.position)-x.r;if(d<bd){bd=d;best=x}}
 if(!best)return null;const P=root(best),z=zoneOf(P),d=P.obj.getWorldPosition(a).distanceTo(ship.position)-P.r;return d<4*z?{P,near:best,t:Math.max(0,Math.min(1,(d-z)/(3*z)))}:null}
// close to a planet, distances use its real size; from 1 to 4 zones out they fade into open-space distances
const zoneOf=P=>Math.max(8*P.r,40);
const surf=bd=>Math.max(0,bd.obj.getWorldPosition(a).distanceTo(ship.position)-bd.r);
// real distance in AU from the ship to a body's surface
function realAU(bd){
 if(!S.curSys||S.curSys.lm)return surf(bd)/AU; // black holes, pulsars: not a squeezed planetary system
 const An=anchor(),A=An&&An.P,t=An?An.t:1,R=root(bd);
 // open space: undo the squeeze at the ship, shifted so the nearest planet sits at its real place
 const open=()=>{realAt(ship.position,sh);if(A)sh.add(realOf(A,b)).sub(realAt(A.obj.getWorldPosition(c),c));return Math.max(0,sh.distanceTo(realOf(bd,b))-radKm(bd)/KM)};
 if(A&&R===A){ // close by: the planet itself, or one of its moons
  // km frame centred on the planet: moons at their real orbit size along their game direction,
  // the ship placed by the real size of whatever it is closest to (the planet or one of its moons)
  const kA=radKm(A)/A.r||KM*.007,kOf=x=>x===A?kA:radKm(x)/x.r||kA,pA=A.obj.getWorldPosition(new V3());
  const offK=(x,out)=>{if(x===A)return out.set(0,0,0);const g=x.obj.getWorldPosition(out).sub(pA),mk=sol()?(x.lag?.01*KM:moonKm(x.name)):0;return mk?g.setLength(mk):g.multiplyScalar(kA)};
  const M=An.near&&root(An.near)===A?An.near:A,so=offK(M,new V3()),gm=ship.position.clone().sub(M.obj.getWorldPosition(new V3()));
  so.addScaledVector(gm,kOf(M)); // ship offset in km from the planet's centre
  const near=Math.max(0,so.distanceTo(offK(bd,new V3()))-radKm(bd))/KM;
  return t>0?near+(open()-near)*t:near}
 if(A&&t<1){realOf(A,sh);const d0=Math.max(0,sh.distanceTo(realOf(bd,b))-radKm(bd)/KM);return t>0?d0+(open()-d0)*t:d0}
 return open()}
// "3.19 AU", "19 AU", "4.2 million km", "380,000 km"
function fmtAU(d,dp=2){if(d>=.01)return(d<10?d.toFixed(dp):Math.round(d).toLocaleString())+' AU';const km=d*KM;
 return km>=1e6?(km/1e6).toFixed(1)+' million km':km>=500?(Math.max(1,Math.round(km/1e3))*1e3).toLocaleString()+' km':'here'}
// Real AU per game unit where the ship is, for the speed readout: near a planet its real size sets the
// scale (same km frame as realAU), in open space the ring table (geometric mean of the radial and sideways stretch).
function scaleHere(){if(!S.curSys||S.curSys.lm)return 1/AU;
 const r=Math.max(2,ship.position.length()),rad=(rAt(r+1)-rAt(r-1))/2,tan=rAt(r)/r,open=Math.sqrt(Math.max(1e-12,rad*tan));
 const An=anchor();if(!An)return open;const A=An.P,kA=radKm(A)/A.r||KM*.007,M=An.near&&root(An.near)===A?An.near:A,k=(M===A?kA:radKm(M)/M.r||kA)/KM;
 return k*Math.pow(open/k,An.t)} // blend in log space: the two scales differ about 1,000 times
// real distance of a body from its star today, in AU
const sunAU=bd=>S.curSys&&!S.curSys.lm?realOf(bd,b).length():0;
export {fmtAU,realAU,realAt,scaleHere,sunAU};
