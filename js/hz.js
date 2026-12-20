// Habitable zone: the band around a star where a rocky planet with air could have liquid water on its surface.
// Conservative edges from Kopparapu et al. 2014 (runaway greenhouse to maximum greenhouse, 1 Earth mass):
// d = sqrt(L / Seff) AU, with Seff a polynomial in the star's temperature (Sun: 0.95 to 1.68 AU).
// Shown at the top of the Directory in Sol and in real star systems; "Show ring" draws it as a faint green band in the
// orbital plane, placed by the system's own AU-to-game scale (worked out from where its real planets sit). Saved in spx_hz.
import {T,load,save} from './core.js';
import {S} from './state.js';
import {specInfo} from './systems.js';

const TE={O:35000,B:15000,A:8800,F:6600,G:5700,K:4500,M:3200,D:12000};
// temperature from the spectral type, with the subclass digit for F, G, K and M stars
function teff(sp,c){const n=parseFloat((sp||'').replace(/^[^OBAFGKM]*[OBAFGKM]/,''));if(isNaN(n))return TE[c];
 return {F:7200-120*n,G:5900-67*n,K:5270-150*n,M:3850-155*n}[c]||TE[c]}
function seff(T,k){const t=Math.max(2600,Math.min(7200,T))-5780;return k[0]+k[1]*t+k[2]*t*t+k[3]*t**3+k[4]*t**4}
const RG=[1.107,1.332e-4,1.580e-8,-8.308e-12,-1.931e-15],MG=[.356,6.171e-5,1.698e-9,-3.198e-12,-5.575e-16];
const LUM={O:1e5,B:1e3,A:20,F:3,G:1,K:.3,M:.01,D:.003};
const SOL_A={Mercury:.387,Venus:.723,Earth:1,Mars:1.524,Jupiter:5.203,Saturn:9.537,Uranus:19.19,Neptune:30.07};
let on=!!load('spx_hz',false),mesh=null,forSys=null,info=null;

const mat=new T.ShaderMaterial({uniforms:{uIn:{value:1},uOut:{value:2}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 vertexShader:`varying float vR;void main(){vR=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float uIn,uOut;varying float vR;void main(){float t=(vR-uIn)/(uOut-uIn),w=fwidth(t)*1.5;
  float edge=smoothstep(w*2.,0.,abs(t))+smoothstep(w*2.,0.,abs(t-1.));float fill=step(0.,t)*step(t,1.)*.07;
  gl_FragColor=vec4(vec3(.25,.95,.45)*(fill+edge*.5),1.);}`,extensions:{derivatives:true}});

// Star luminosity (Suns) and each planet's real distance (AU) paired with its game orbit radius.
function compute(s){const sun=S.bodies.find(b=>b.sun);if(!sun)return null;let L,Te=5772,pts=[];
 if(s.sol){L=1;for(const b of S.bodies)if(SOL_A[b.name])pts.push([SOL_A[b.name],b.obj.position.length()])}
 else if(s.real){const st=s.real[3][0],c=specInfo(st[1]).c;Te=teff(st[1],c);if(c==='D'||c==='O'||c==='B')return null;L=st[2];
  // no catalog luminosity: work it back from a planet's equilibrium temperature, T = Teff*sqrt(R/2a), then L = R^2 Teff^4
  if(!L){const est=s.real[4].filter(q=>q[1]&&q[5]).map(q=>{const R=2*q[1]*(q[5]/Te)**2/.00465;return R*R*(Te/5772)**4}).sort((x,y)=>x-y);L=est.length?est[est.length>>1]:LUM[c]}const Ms=Math.max(.08,Math.min(20,(st[2]||LUM[c])**(1/3.5)));
  for(const q of s.real[4]){const a=q[1]||(q[2]?Math.cbrt(Ms*(q[2]/365.25)**2):null),b=a&&S.bodies.find(x=>x.name===q[0]&&!x.moon);if(b)pts.push([a,b.obj.position.length()])}}
 else return null;
 pts.sort((x,y)=>x[0]-y[0]);
 // game radius for a distance in AU: follow the planets (straight line in sqrt(AU) between them), Sol's 270*sqrt(AU) with none
 const g=a=>{if(!pts.length)return Math.max(sun.r*1.6,270*Math.sqrt(a));const f=pts[0],l=pts[pts.length-1];
  if(a<=f[0])return Math.max(sun.r*1.3,f[1]*Math.sqrt(a/f[0]));if(a>=l[0])return l[1]*Math.sqrt(a/l[0]);
  for(let i=1;i<pts.length;i++){const p=pts[i-1],n=pts[i];if(a<=n[0]){const k=(Math.sqrt(a)-Math.sqrt(p[0]))/(Math.sqrt(n[0])-Math.sqrt(p[0])||1);return p[1]+(n[1]-p[1])*k}}};
 const ai=Math.sqrt(L/seff(Te,RG)),ao=Math.sqrt(L/seff(Te,MG));
 const inside=pts.filter(p=>p[0]>=ai&&p[0]<=ao).map(p=>S.bodies.find(b=>!b.moon&&b.obj.position.length()===p[1])).filter(Boolean).map(b=>b.name);
 return {L,ai,ao,gi:g(ai),go:g(ao),inside}}

function build(){if(mesh){mesh.parent&&mesh.parent.remove(mesh);mesh.geometry.dispose();mesh=null}
 if(!info||!S.sysRoot)return;mesh=new T.Mesh(new T.RingGeometry(Math.max(.1,info.gi*.97),info.go*1.03,256,1),mat);
 mat.uniforms.uIn.value=info.gi;mat.uniforms.uOut.value=info.go;mesh.rotation.x=-Math.PI/2;mesh.renderOrder=1;mesh.visible=on;S.sysRoot.add(mesh)}
function sync(){const s=S.mode==='system'&&S.curSys&&S.sysRoot&&S.bodies.length?S.curSys:null;
 if(s!==forSys||(mesh&&mesh.parent!==S.sysRoot)){forSys=s;info=s?compute(s):null;build()}if(mesh)mesh.visible=on}
function hzInfo(){sync();return info}
function hzShown(){return on}
function hzToggle(){on=!on;save('spx_hz',on);sync();return on}
function tick(){requestAnimationFrame(tick);if(S.mode!=='system'){if(forSys){forSys=null;info=null;mesh=null}return}if(S.curSys!==forSys||(on&&!mesh))sync()}
requestAnimationFrame(tick);
export {hzInfo,hzShown,hzToggle};
