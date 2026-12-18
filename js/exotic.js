// Exotic objects: black holes (ray-traced light bending), pulsars, magnetars and jets.
import {ADD,T,V3,isTouch,rng} from './core.js';
import {stepK} from './gfx.js';
import {dotTex} from './textures.js';
import {panoTex} from './sky.js';
import {sunMat} from './shaders.js';
import {S} from './state.js';

// ----- Black hole -----
// A sphere (radius RL, in units of the Schwarzschild radius Rs) whose inside is ray-traced: each pixel's light ray is bent
// by the black hole (Schwarzschild photon orbits: a = -1.5 h^2 x / r^5), may cross the thin accretion disk, and either
// falls in (black) or escapes to the sky. Near the sphere's edge the bending is faded out so it joins the normal sky.
const RL=25;
const lensVS=`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const lensFS=`uniform vec3 uCam;uniform float uTime,uDin,uDout,uB,uPano;uniform mat3 uRot;uniform sampler2D uMap;uniform vec4 uComp;uniform vec3 uCompC;varying vec3 vP;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
vec3 sky(vec3 d){d=normalize(uRot*d);
 if(uPano>.5){float l=atan(d.z,-d.x),b=asin(clamp(d.y,-1.,1.));return texture2D(uMap,vec2(fract(.5-l/6.2831853),.5+b/3.1415927)).rgb*.85;}
 vec3 p=d*90.,i=floor(p),f=fract(p)-.5;float h=fract(sin(dot(i,vec3(127.1,311.7,74.7)))*43758.5);
 vec3 o=vec3(h,fract(h*7.13),fract(h*13.7))-.5;return vec3(.9,.95,1.)*smoothstep(.1,0.,length(f-o*.6))*step(.9,h)*1.4;}
vec4 disk(vec3 p,float r,vec3 v){float a=atan(p.z,p.x)-mod(uTime*1.6*pow(r,-1.5)*3.,6.2831853);
 vec2 q=vec2(cos(a),sin(a))*r;float n=vn(q*1.1)*.65+vn(q*2.7)*.35;n=.55+.45*sin(r*5.+n*6.)*n+.3*n;
 float e=pow(uDin/r,2.)*smoothstep(uDin,uDin*1.12,r)*(1.-smoothstep(uDout*.6,uDout,r));
 vec3 vel=normalize(vec3(-p.z,0.,p.x))*min(.7,sqrt(.5/max(r-1.,.6)));float gm=1./sqrt(1.-dot(vel,vel));
 float g=sqrt(1.-1./r)/(gm*(1.+dot(vel,normalize(v))));float t=pow(uDin/r,.6)*g;
 vec3 c=t<.7?mix(vec3(.9,.25,.05),vec3(1.,.62,.25),t/.7):t<1.1?mix(vec3(1.,.62,.25),vec3(1.,.93,.8),(t-.7)/.4):mix(vec3(1.,.93,.8),vec3(.75,.85,1.),min(1.,(t-1.1)/.6));
 return vec4(c*e*g*g*g*uB*n,clamp(e*3.*(.4+.6*n),0.,.95));}
void main(){vec3 ro=uCam,rd=normalize(vP-uCam);float c2=dot(ro,ro),bc=dot(ro,rd);
 if(c2>${RL*RL}.){float t=-bc-sqrt(max(0.,${RL*RL}.-(c2-bc*bc)));ro+=rd*max(t,0.);}
 vec3 L=cross(ro,rd);float h2=dot(L,L),w=1.-smoothstep(${RL*.7},${RL}.,sqrt(h2));
 vec3 x=ro,v=rd,col=vec3(0.);float Tr=1.;bool cap=true;
 for(int i=0;i<STEPS;i++){float r=length(x);if(r<1.)break;if(r>${RL}.5&&dot(x,v)>0.){cap=false;break;}
  float dt=clamp(.08*r,.03,2.);vec3 vh=v-.75*h2*x/(r*r*r*r*r)*dt,x2=x+vh*dt;float r2=length(x2);vec3 v2=vh-.75*h2*x2/(r2*r2*r2*r2*r2)*dt;
  if(uDout>0.&&x.y*x2.y<0.){vec3 p=mix(x,x2,x.y/(x.y-x2.y));float rp=length(p.xz);if(rp>uDin&&rp<uDout){vec4 d=disk(p,rp,v2);col+=Tr*d.rgb;Tr*=1.-d.a;}}
  x=x2;v=v2;}
 if(length(x)>4.)cap=false;
 float A=1.;if(!cap){vec3 dv=normalize(mix(rd,normalize(v),w)),bg=sky(dv);
  if(uComp.w>0.){vec3 oc=mix(ro,x,w)-uComp.xyz;float b=dot(oc,dv),cc=dot(oc,oc)-uComp.w*uComp.w,dd=b*b-cc;
   if(b<0.){if(dd>0.){vec3 n=normalize(oc+dv*(-b-sqrt(dd)));bg=uCompC*(.5+.9*pow(max(0.,-dot(n,dv)),.5));}else{float m=sqrt(max(0.,dot(oc,oc)-b*b))/uComp.w;bg+=uCompC*.7*exp(-(m-1.)*4.);}}}
  if(uPano>.5)col+=Tr*bg;else{col+=Tr*bg*w;A=1.-Tr*(1.-w);}}
 gl_FragColor=vec4(col,A);}`;
// cfg: rs (game units per Rs), disk [inner, outer] in Rs or null, bright, tilt [x, z] radians.
function blackHole(parent,cfg){const g=new T.Group();g.rotation.set(cfg.tilt?.[0]||0,0,cfg.tilt?.[1]||0);parent.add(g);
 const pano=S.cur&&S.cur.id==='mw',u={uCam:{value:new V3()},uTime:{value:0},uDin:{value:cfg.disk?cfg.disk[0]:0},uDout:{value:cfg.disk?cfg.disk[1]:0},uB:{value:cfg.bright||3},uPano:{value:pano?1:0},
  uRot:{value:new T.Matrix3()},uMap:{value:pano?panoTex():null},uComp:{value:new T.Vector4(0,0,0,0)},uCompC:{value:new T.Color(1,1,1)}};
 const m=new T.Mesh(new T.SphereGeometry(RL,48,32),new T.ShaderMaterial({uniforms:u,defines:{STEPS:Math.round((isTouch?90:150)*Math.max(.6,stepK()))},vertexShader:lensVS,fragmentShader:lensFS,side:T.BackSide,transparent:true,depthWrite:false,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));
 m.scale.setScalar(cfg.rs);m.renderOrder=1;m.frustumCulled=false;g.add(m);
 const tmp=new V3(),m4=new T.Matrix4();
 m.onBeforeRender=(r,sc,cam)=>{m.updateMatrixWorld();m4.copy(m.matrixWorld).invert();u.uCam.value.copy(cam.position).applyMatrix4(m4);u.uRot.value.setFromMatrix4(m.matrixWorld).multiplyScalar(1/cfg.rs);
  if(bh.comp){bh.comp.getWorldPosition(tmp).applyMatrix4(m4);u.uComp.value.set(tmp.x,tmp.y,tmp.z,bh.compR/cfg.rs)}};
 const bh={g,mesh:m,u,comp:null,compR:0,tick(t){u.uTime.value=t}};return bh}

// ----- Jet: particles streaming out along +y (and -y if twoSided), in the parent's frame -----
const jetVS=`attribute float s;uniform float uTime,uLen,uRad,uScale;varying float vA;void main(){float f=fract(s*7.31+uTime*.12*(1.+fract(s*3.7)*.5));float side=fract(s*19.)<uTwo?-1.:1.;
 float a=s*917.,rr=uRad*(.15+f)*(.3+fract(s*5.3));vec3 p=vec3(cos(a)*rr,side*f*uLen,sin(a)*rr);vec4 mv=modelViewMatrix*vec4(p,1.);
 vA=(1.-f)*(side<0.?.35:1.)*smoothstep(0.,.03,f);gl_PointSize=clamp(uRad*(1.2+f*2.)*uScale/-mv.z,1.,40.);gl_Position=projectionMatrix*mv;}`;
const jetFS=`uniform vec3 uCol;varying float vA;void main(){vec2 p=gl_PointCoord*2.-1.;float a=exp(-dot(p,p)*3.)*vA;if(a<.01)discard;gl_FragColor=vec4(uCol*a,1.);}`;
function jet(parent,len,rad,col,n,two){const s=new Float32Array(n);for(let i=0;i<n;i++)s[i]=i/n+.37/n;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('s',new T.BufferAttribute(s,1));
 const u={uTime:{value:0},uLen:{value:len},uRad:{value:rad},uScale:{value:600},uCol:{value:new T.Color(...col)}};
 const p=new T.Points(g,new T.ShaderMaterial({uniforms:u,defines:{uTwo:two?'.5':'0.'},vertexShader:jetVS,fragmentShader:jetFS,transparent:true,depthWrite:false,blending:ADD}));
 p.frustumCulled=false;p.renderOrder=2;p.onBeforeRender=(r,sc,cam)=>{u.uScale.value=r.getDrawingBufferSize(v2s).y/(2*Math.tan(cam.fov*Math.PI/360))};parent.add(p);return{p,tick(t){u.uTime.value=t}}}
const v2s=new T.Vector2();

// ----- Gas stream from a companion star into a disk (in the black hole's frame) -----
function stream(parent,from,rEnd,col,n){const pos=new Float32Array(n*3),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
 const m=new T.PointsMaterial({map:dotTex,color:new T.Color(...col),size:from.length()*.035,transparent:true,opacity:.8,blending:ADD,depthWrite:false});const p=new T.Points(g,m);p.renderOrder=2;p.frustumCulled=false;parent.add(p);
 const r0=from.length(),a0=Math.atan2(from.z,from.x),r=rng(7),j=Array.from({length:n},()=>[r(),(r()-.5),(r()-.5)]);
 return{p,tick(t,a){for(let i=0;i<n;i++){const f=(j[i][0]+t*.08)%1,rr=r0+(rEnd-r0)*Math.pow(f,.7),an=a+a0+f*1.9,sp=(1-f*.6)*r0*.04;pos[i*3]=Math.cos(an)*rr+j[i][1]*sp;pos[i*3+1]=j[i][2]*sp*.5;pos[i*3+2]=Math.sin(an)*rr+j[i][1]*sp}g.attributes.position.needsUpdate=true}}}

// ----- Pulsars and magnetars -----
// A neutron star spinning about y; its magnetic axis (tilted by alpha) carries two radio beams and dipole field lines.
// rev: turns per second shown on screen (real ones are often much faster, which would only strobe).
const beamVS=`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const beamFS=`uniform vec3 uCol;uniform float uA;varying vec2 vU;void main(){float a=pow(vU.y,1.6)*uA;gl_FragColor=vec4(uCol*a,1.);}`;
function neutronStar(parent,o){const g=new T.Group(),spin=new T.Group(),mag=new T.Group();g.position.copy(o.pos||new V3());parent.add(g);g.add(spin);spin.add(mag);mag.rotation.z=o.alpha??.55;
 const R=o.r,star=new T.Mesh(new T.SphereGeometry(R,32,24),new T.MeshBasicMaterial({color:new T.Color(...(o.surf||[.85,.92,1]))}));g.add(star);
 const glowM=new T.SpriteMaterial({map:dotTex,color:new T.Color(...o.col),transparent:true,opacity:.75,blending:ADD,depthWrite:false}),glow=new T.Sprite(glowM);glow.scale.setScalar(R*10);g.add(glow);
 const L=o.beam||R*40;if(L>0){const geo=new T.ConeGeometry(L*.13,L,32,1,true);geo.translate(0,-L/2,0);geo.rotateX(Math.PI);
  for(const sg of[1,-1]){const b=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{uCol:{value:new T.Color(...o.col)},uA:{value:.42}},vertexShader:beamVS,fragmentShader:beamFS,transparent:true,depthWrite:false,blending:ADD,side:T.DoubleSide}));
   b.material.uniforms.uA.value=o.beamA||.42;if(sg<0)b.rotation.z=Math.PI;mag.add(b)}}
 // dipole field lines: r = k sin^2(theta) in the magnetic frame
 const pts=[],nl=o.lines||8,shells=o.shells||[3,6,11];for(const k0 of shells)for(let i=0;i<nl;i++){const ph=i/nl*6.283+k0,k=k0*R,tw=o.twist||0;let prev=null;
  for(let j=0;j<=40;j++){const th=.12+j/40*(Math.PI-.24),rr=k*Math.sin(th)**2;if(rr<R*.98){prev=null;continue}const p2=ph+tw*Math.sin(th*2);const p=new V3(Math.sin(th)*Math.cos(p2)*rr,Math.cos(th)*rr,Math.sin(th)*Math.sin(p2)*rr);if(prev)pts.push(prev,p);prev=p}}
 const fl=new T.LineSegments(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:new T.Color(...(o.fcol||[.4,.8,1])),transparent:true,opacity:o.fop||.28,blending:ADD,depthWrite:false}));mag.add(fl);
 const ax=new V3(),to=new V3(),wp=new V3();
 return{g,star,R,tick(dt,t,cam){spin.rotation.y=(t*o.rev*6.283)%6.283;
  // lighthouse: flash when a beam sweeps across the camera
  if(L>0){ax.set(0,1,0).applyQuaternion(mag.getWorldQuaternion(qs));g.getWorldPosition(wp);to.copy(cam.position).sub(wp).normalize();const c=Math.abs(ax.dot(to)),f=Math.max(0,(c-.96)/.04);glowM.opacity=.55+f*.45;glow.scale.setScalar(R*(10+f*f*40))}
  fl.material.opacity=(o.fop||.28)*(1+(o.flare?o.flare(t):0)*2.5)}}}
const qs=new T.Quaternion();

// ----- Landmark builders. Each fills grp and list, and returns {start, edge, tick} -----
function addStar(grp,rad,col,pos){const m=new T.Mesh(new T.SphereGeometry(rad,48,32),sunMat(col));m.position.copy(pos);grp.add(m);S.suns.push(m);
 const sp=new T.Sprite(new T.SpriteMaterial({map:dotTex,color:new T.Color(...col),transparent:true,opacity:.5,blending:ADD,depthWrite:false}));sp.scale.setScalar(rad*6);m.add(sp);return m}
function buildBH(L,grp,list){const c=L.bh,rs=c.rs,bh=blackHole(grp,c),ticks=[t=>bh.tick(t)];
 list.push({name:L.name,type:L.sub,fact:L.fact,obj:bh.mesh,r:rs*2.7});let edge=rs*RL*1.6;
 // view from slightly above the disk, like the classic pictures
 const start=new V3(0,Math.sin(.16),Math.cos(.16)).multiplyScalar(rs*(c.view||17)).applyEuler(bh.g.rotation);
 if(c.jet){const j=jet(bh.g,rs*c.jet,rs*2.2,[.55,.7,1],isTouch?500:900,true);ticks.push(t=>j.tick(t))}
 if(c.comp){const [nm,ty,fact,col,rad,dist,per]=c.comp,orb=new T.Group();bh.g.add(orb);const st=addStar(orb,rs*rad,col,new V3(rs*dist,0,0));bh.comp=st;bh.compR=rs*rad;bh.u.uCompC.value.setRGB(...col.map(v=>v*.8));
  list.push({name:nm,type:ty,fact,obj:st,r:rs*rad,sun:true});edge=Math.max(edge,rs*dist*1.6);orb.rotation.y=2.2;
  let s=null;if(c.stream)s=stream(bh.g,new V3(rs*(dist-rad*.95),0,0),rs*c.disk[1]*.9,[.6,.75,1],isTouch?260:420);
  ticks.push((t,dt)=>{orb.rotation.y+=dt*6.283/per;if(s)s.tick(t,-orb.rotation.y)})}
 if(c.sstars){// S-stars: real orbit shape for S2 (e=0.885); their sizes are squeezed to fit
  const r=rng(42),list2=[['S2',.885,rs*95,0,28,1]];for(let i=0;i<7;i++)list2.push([null,.2+r()*.6,rs*(45+r()*80),r()*6.28,20+r()*40,0]);
  for(const [nm,e,a,w0,per,big] of list2){const og=new T.Group();og.rotation.set((r()-.5)*2.4,r()*6.28,(r()-.5)*1.2);bh.g.add(og);
   const b=a*Math.sqrt(1-e*e),line=new T.LineLoop(new T.BufferGeometry().setFromPoints(Array.from({length:200},(_,i)=>{const E=i/200*6.283;return new V3(a*(Math.cos(E)-e),0,b*Math.sin(E))})),new T.LineBasicMaterial({color:0x7fe3ff,transparent:true,opacity:big?.18:.06}));og.add(line);
   const st=big?addStar(og,rs*.9,[.7,.8,1],new V3()):(()=>{const sp=new T.Sprite(new T.SpriteMaterial({map:dotTex,color:new T.Color(.8,.88,1),transparent:true,opacity:.95,blending:ADD,depthWrite:false}));sp.scale.setScalar(rs*1.6);og.add(sp);return sp})();
   if(nm)list.push({name:nm,type:'Star orbiting Sagittarius A*',fact:L.sfact,obj:st,r:rs*.9,sun:true});
   let M=w0;ticks.push((t,dt)=>{M+=dt*6.283/per;let E=M;for(let k=0;k<8;k++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));st.position.set(a*(Math.cos(E)-e),0,b*Math.sin(E))})}
  edge=Math.max(edge,rs*190)}
 return{start,edge,tick:(dt,t)=>{for(const f of ticks)f(t,dt)}}}
function buildPulsar(L,grp,list){const P=L.psr,ticks=[];let edge=700,start=new V3(70,30,230);
 if(L.kind==='magnetar'){const ns=neutronStar(grp,{r:5,col:[.95,.6,1],surf:[1,.85,1],alpha:.3,rev:P.rev,beam:120,beamA:.18,lines:14,shells:[2.2,3.5,5,7.5,11,16],twist:.9,fcol:[.9,.45,1],fop:.3,flare:t=>flareK(t)});
  const fl=new T.Sprite(new T.SpriteMaterial({map:dotTex,color:new T.Color(1,.75,1),transparent:true,opacity:0,blending:ADD,depthWrite:false}));grp.add(fl);
  const ring=new T.Mesh(new T.RingGeometry(.92,1,96),new T.MeshBasicMaterial({color:0xffb0ff,transparent:true,opacity:0,blending:ADD,depthWrite:false,side:T.DoubleSide}));grp.add(ring);
  list.push({name:L.name,type:L.sub,fact:L.fact,obj:ns.star,r:5});
  ticks.push((dt,t,cam)=>{ns.tick(dt,t,cam);const k=flareK(t),f=(t%14)/14;fl.material.opacity=k;fl.scale.setScalar(60+k*900);ring.material.opacity=f<.25?(1-f/.25)*.6:0;ring.scale.setScalar(10+f*2400);ring.quaternion.copy(cam.quaternion)})}
 else for(const p of P.stars){const ns=neutronStar(grp,{r:4,col:p.col||[.6,.8,1],alpha:p.alpha,rev:p.rev,beam:p.beam||160,lines:7});
  list.push({name:p.name,type:p.type||'Neutron star (pulsar)',fact:p.fact,obj:ns.star,r:4});
  if(P.orbit){const ph=p.ph||0;ticks.push((dt,t,cam)=>{const a=t*6.283/P.orbit+ph;ns.g.position.set(Math.cos(a)*P.sep,0,Math.sin(a)*P.sep);ns.tick(dt,t,cam)})}else ticks.push((dt,t,cam)=>ns.tick(dt,t,cam))}
 if(P.orbit){const pts=Array.from({length:160},(_,i)=>new V3(Math.cos(i/160*6.283)*P.sep,0,Math.sin(i/160*6.283)*P.sep));grp.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0x7fe3ff,transparent:true,opacity:.12})));start=new V3(40,70,300)}
 return{start,edge,tick:(dt,t,cam)=>{for(const f of ticks)f(dt,t,cam)}}}
// Magnetar flare brightness: a sharp spike every 14 seconds that fades over about 2.
const flareK=t=>{const f=t%14;return f<2?Math.exp(-f*2.6)*(f<.08?f/.08:1):0};
export {blackHole,buildBH,buildPulsar,jet,neutronStar};
