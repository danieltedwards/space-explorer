// The real shape of the Milky Way: a barred spiral seen from outside, a band of light and dust from inside.
// Spiral arms follow the log-periodic fits of Reid et al. 2019 (ApJ 885, 131, Table 2), made from radio parallaxes
// of star-forming regions. Beyond the measured stretch (mostly the far side of the galaxy, which nobody has mapped
// well) each arm keeps winding at its measured pitch, held between 9 and 16 degrees. The long bar follows
// Wegg, Gerhard & Portail 2015 (half-length about 5 kpc, 28 degrees from the Sun-center line, near end at
// positive galactic longitude); the boxy bulge lies along it. Sun at R0 = 8.15 kpc.
//
// Frame (same as galaxy.js and sky.js): the center at the origin, the Sun on +x, the north galactic pole +y,
// galactic rotation from +x toward +z. Azimuth beta: 0 toward the Sun, growing with rotation, so a point at
// radius R kpc is (R cos beta, 0, R sin beta). Arms trail: R shrinks as beta grows.
import {T,gauss} from './core.js';

const D2R=Math.PI/180,R0=8.15,BAR_ANG=28*D2R,BAR_LEN=5,KPC_LY=3261.56;
// name, beta range drawn (deg), beta_kink, R_kink (kpc), pitch below and above the kink (deg), half-width (kpc),
// measured beta range (deg), weight (share of arm stars), label spots (beta, deg).
const ARMS=[
 {id:'norma',name:'Norma Arm',b:[-150,60],bk:18,rk:4.46,p:[-1,19.5],w:.3,m:[5,54],wt:.8,lab:[-60]},
 {id:'sct',name:'Scutum-Centaurus Arm',b:[-215,106],bk:23,rk:4.91,p:[14.1,12.1],w:.36,m:[0,104],wt:1.35,lab:[60,-110]},
 {id:'sgr',name:'Sagittarius-Carina Arm',b:[-200,150],bk:24,rk:6.04,p:[17.1,1],w:.34,m:[2,97],wt:1,lab:[55,-45]},
 {id:'local',name:'Orion Spur',b:[-22,44],bk:9,rk:8.26,p:[11.4,11.4],w:.3,m:[-8,34],wt:.28,lab:[22]},
 {id:'per',name:'Perseus Arm',b:[-160,215],bk:40,rk:8.87,p:[10.3,8.7],w:.4,m:[-23,115],wt:1.35,lab:[30,150]},
 {id:'outer',name:'Outer Arm',b:[-110,190],bk:18,rk:12.24,p:[3,9.4],w:.55,m:[-16,71],wt:.75,lab:[20]},
 {id:'3kn',name:'Near 3-kpc Arm',b:[-8,40],bk:15,rk:3.52,p:[-4.2,-4.2],w:.18,m:[15,18],wt:.1,lab:[]},
 {id:'3kf',name:'Far 3-kpc Arm',b:[172,220],bk:195,rk:3.52,p:[-4.2,-4.2],w:.18,m:[195,198],wt:.08,lab:[]}];
const clampP=p=>Math.max(9,Math.min(16,Math.abs(p)))*Math.sign(p||1);
// Arm radius (kpc) at azimuth beta (deg): the measured fit inside its range, then the edge pitch carried on.
function armR(a,b){const lnR=(b0,r0,p)=>r0*Math.exp(-(b-b0)*D2R*Math.tan(p*D2R));
 const fit=bb=>Math.log(a.rk)-(bb-a.bk)*D2R*Math.tan((bb<a.bk?a.p[0]:a.p[1])*D2R);
 if(b<a.m[0]){const r0=Math.exp(fit(a.m[0]));return lnR(a.m[0],r0,clampP(a.p[0]))}
 if(b>a.m[1]){const r0=Math.exp(fit(a.m[1]));return lnR(a.m[1],r0,clampP(a.p[1]))}
 return Math.exp(fit(b))}
for(const a of ARMS){a.len=a.b[1]-a.b[0];a.rmax=Math.max(armR(a,a.b[0]),armR(a,a.b[1]))}
const WT=ARMS.reduce((s,a)=>s+a.wt,0);
const pickArm=r=>{let q=r()*WT;for(const a of ARMS){q-=a.wt;if(q<=0)return a}return ARMS[0]};
// A point along an arm (kpc), denser toward the middle of the galaxy. Returns [x, z, R].
function armPoint(r,a,spread){for(let k=0;k<30;k++){const b=a.b[0]+r()*a.len,R=armR(a,b);if(R>17.5||r()>Math.exp(-(R-3)/6.5))continue;
  const w=(a.w*spread)*(1+R/14),d=gauss(r)*w*.6,R2=R+d,bb=b*D2R+gauss(r)*w*.25/R;return[R2*Math.cos(bb),R2*Math.sin(bb),R2]}
 return[R0,0,R0]}
const barDir=[Math.cos(BAR_ANG),Math.sin(BAR_ANG)];
// Rotate bar-frame (along, across) to x, z.
const barXZ=(u,v)=>[u*barDir[0]-v*barDir[1],u*barDir[1]+v*barDir[0]];

// One star (or one star system) of the Milky Way, in game units: o = [x, y, z, t]. t is how young/arm-like the
// light is (0 bulge, about .1 bar, .45 disk, 1 arms), used by starCol for color. kpc: units per kpc.
function mwStar(r,o,kpc){const q=r();let x,y,z,t;
 if(q<.11){const u=gauss(r)*.9,v=gauss(r)*.42,h=gauss(r)*.4*(1-Math.min(1,Math.abs(u)/2.6)*.4);[x,z]=barXZ(u,v);y=h;t=0}
 else if(q<.19){const u=(r()*2-1)*BAR_LEN*Math.sqrt(r()),v=gauss(r)*.38,h=gauss(r)*.14;[x,z]=barXZ(u,v);y=h;t=.1}
 else if(q<.63){const a=pickArm(r),p=armPoint(r,a,1);x=p[0];z=p[1];y=gauss(r)*(.09+p[2]*.008);t=.75+r()*.25}
 else if(q<.975){const R=Math.min(17,2+2.8*-Math.log(1-r()*.995)),b=r()*6.283;x=R*Math.cos(b);z=R*Math.sin(b);y=gauss(r)*(.18+R*.015);t=.45}
 else{const R=3+r()*14,u=r()*2-1,b=r()*6.283,s=Math.sqrt(1-u*u);x=R*s*Math.cos(b);y=R*u*.7;z=R*s*Math.sin(b);t=.02}
 o[0]=x*kpc;o[1]=y*kpc;o[2]=z*kpc;o[3]=t}

// Which part of the galaxy a point (game units) is in, in words, for the HUD and the star map.
function region(p,kpc){const x=p.x/kpc,y=p.y/kpc,z=p.z/kpc,R=Math.hypot(x,z),bd=Math.atan2(z,x)/D2R;
 if(R>19)return'Outside the disk';if(Math.abs(y)>2.2&&R>2.5)return(y>0?'Above':'Below')+' the disk';
 const u=x*barDir[0]+z*barDir[1],v=-x*barDir[1]+z*barDir[0];if(R<1.4)return'Central bulge';if(Math.abs(u)<BAR_LEN&&Math.abs(v)<.7)return'Galactic bar';
 let best=null,bdist=1e9,inner=null,outer=null,di=1e9,dout=1e9;
 for(const a of ARMS){for(let k=-2;k<=2;k++){const b=bd+360*k;if(b<a.b[0]||b>a.b[1])continue;const ra=armR(a,b),d=R-ra;
   if(Math.abs(d)<bdist){bdist=Math.abs(d);best=a}if(d>0&&d<di){di=d;inner=a}if(d<0&&-d<dout){dout=-d;outer=a}}}
 if(best&&bdist<best.w*1.4)return best.name;
 if(R>15)return'Outer disk';
 if(inner&&outer)return'Between the '+inner.name+' and the '+outer.name;
 return R<4?'Inner galaxy':'Galactic disk'}

// ===== Light and dust =====
// Soft sprites sized in world units: glow (additive, the diffuse light of billions of unresolved stars) and dust
// (dark, normal blending, the lanes along the inner edges of the arms). Each sprite is a flat pancake lying in the
// galactic plane (fl: thickness / width): face-on it is round, edge-on it squashes to a thin streak, so from inside
// the disk the light and dust form a thin band across the sky, like the real Milky Way seen from Earth.
// Near the camera they fade out, so flying through one never fills the screen. uScale is set each frame (starMats).
function cloudMat(dark,maxPx,gain,near){const m=new T.ShaderMaterial({uniforms:{uScale:{value:1000},uMax:{value:maxPx},uGain:{value:gain},uNear:{value:near}},transparent:true,depthWrite:false,
 blending:dark?T.NormalBlending:T.AdditiveBlending,
 vertexShader:`attribute vec3 ac;attribute float sz,fl;uniform float uScale,uMax,uNear;varying vec3 vC;varying float vA,vK;varying vec2 vN;
 void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float d=-mv.z;gl_Position=projectionMatrix*mv;vC=ac;
  vec3 up=normalize(mat3(modelViewMatrix)*vec3(0.,1.,0.));float f=abs(dot(up,normalize(mv.xyz)));vK=max(f,fl);
  vN=length(up.xy)>1e-4?normalize(up.xy):vec2(0.,1.);
  float s=sz*uScale/max(d,.001);vA=smoothstep(sz*uNear,sz*uNear*4.,d)*min(1.6,inversesqrt(vK));if(s>uMax){vA*=uMax/s;s=uMax;}if(s<1.){vA*=s;s=1.;}gl_PointSize=d>0.&&vA>.002?s:0.;}`,
 fragmentShader:`uniform float uGain;varying vec3 vC;varying float vA,vK;varying vec2 vN;void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;
 float a=dot(p,vN)/vK,b=dot(p,vec2(-vN.y,vN.x));float r2=a*a+b*b;if(r2>1.)discard;float f=exp(-r2*3.2)*(1.-r2);
 ${dark?'gl_FragColor=vec4(vC,min(.85,f*vA*uGain));':'gl_FragColor=vec4(vC*f*vA*uGain,1.);'}}`});return m}
function cloudGeo(n){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('ac',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('sz',new T.BufferAttribute(new Float32Array(n),1));g.setAttribute('fl',new T.BufferAttribute(new Float32Array(n),1));return g}
// Glow and dust for the Milky Way, in game units. Returns {glow, dust} Points (not yet added to a scene).
function mwClouds(r,kpc,nGlow,nDust,maxPx){
 const gg=cloudGeo(nGlow),gp=gg.attributes.position.array,gc=gg.attributes.ac.array,gs=gg.attributes.sz.array;
 const gf=gg.attributes.fl.array,set=(i,x,y,z,c,s,fl)=>{gp[i*3]=x*kpc;gp[i*3+1]=y*kpc;gp[i*3+2]=z*kpc;gc.set(c,i*3);gs[i]=s*kpc;gf[i]=fl};
 for(let i=0;i<nGlow;i++){const q=r();
  if(q<.16){const u=gauss(r)*.75,v=gauss(r)*.38,[x,z]=barXZ(u,v),f=1-Math.min(1,Math.hypot(u,v*2)/3)*.6;set(i,x,gauss(r)*.32,z,[.045*f,.034*f,.02*f],1+r()*1,.65)}
  else if(q<.26){const u=(r()*2-1)*BAR_LEN*Math.sqrt(r()),[x,z]=barXZ(u,gauss(r)*.3);set(i,x,gauss(r)*.12,z,[.04,.032,.021],.8+r()*.5,.3)}
  else if(q<.82){const a=pickArm(r),p=armPoint(r,a,.85),b=.85+r()*.3,pink=r()<.12,R=p[2],warm=Math.max(0,1-R/9)*.5;
   set(i,p[0],gauss(r)*.07,p[1],pink?[.15*b,.045*b,.08*b]:[(.04+.022*warm)*b,(.05+.013*warm)*b,.075*b],pink?.16+r()*.18:.7+r()*.7,pink?.5:.3)}
  else{const R=Math.min(16,1.5+2.6*-Math.log(1-r()*.99)),b=r()*6.283;const w=Math.max(0,1-R/10);set(i,R*Math.cos(b),gauss(r)*.2,R*Math.sin(b),[.03+.025*w,.03+.016*w,.034],1.1+r()*1.3,.35)}}
 const dg=cloudGeo(nDust),dp=dg.attributes.position.array,dc=dg.attributes.ac.array,ds=dg.attributes.sz.array;
 for(let i=0;i<nDust;i++){let x,z,s;const q=r();
  if(q<.72){const a=pickArm(r);for(let k=0;k<30;k++){const b=a.b[0]+r()*a.len,R=armR(a,b);if(R>15||r()>Math.exp(-(R-3)/6))continue;
    // dust lanes ride the inner (concave) edge of each arm
    const R2=R-a.w*.75+gauss(r)*a.w*.3,bb=b*D2R+gauss(r)*.08/R*3;x=R2*Math.cos(bb);z=R2*Math.sin(bb);break}s=.3+r()*.45}
  else if(q<.77){const u=(r()*2-1)*BAR_LEN*.8,side=r()<.5?-1:1;[x,z]=barXZ(u,side*(.3+Math.abs(u)*.06)+gauss(r)*.08);s=.25+r()*.25}
  else{const R=3+r()*10,b=r()*6.283;x=R*Math.cos(b);z=R*Math.sin(b);s=.4+r()*.5}
  if(x===undefined){x=R0;z=0}
  dp.set([x*kpc,gauss(r)*.035*kpc,z*kpc],i*3);dc.set([.035,.022,.014],i*3);ds[i]=s*kpc;dg.attributes.fl.array[i]=.2}
 const glow=new T.Points(gg,cloudMat(false,maxPx,1,.8)),dust=new T.Points(dg,cloudMat(true,maxPx,.32,1.3));
 glow.frustumCulled=dust.frustumCulled=false;glow.renderOrder=-2;dust.renderOrder=-1;return{glow,dust}}

// Points along each arm's center line (game units), for the star map's arm traces and labels.
function armLines(kpc){return ARMS.filter(a=>a.lab.length||a.id[0]==='3').map(a=>{const pts=[];for(let b=a.b[0];b<=a.b[1];b+=2){const R=armR(a,b);if(R>17)continue;pts.push(new T.Vector3(R*Math.cos(b*D2R)*kpc,0,R*Math.sin(b*D2R)*kpc))}
 const labs=a.lab.map(b=>{const R=armR(a,b);return new T.Vector3(R*Math.cos(b*D2R)*kpc,0,R*Math.sin(b*D2R)*kpc)});return{a,pts,labs}})}
const kpcUnits=g=>KPC_LY/(g.dia/(2*g.R));
export {ARMS,R0,armLines,armR,cloudMat,kpcUnits,mwClouds,mwStar,region};
