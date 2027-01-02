// GLSL materials for planets, clouds, atmospheres, rings, suns, outlines, the black-hole disk and star points.
import {ADD,T,V3} from './core.js';
import {PR} from './renderer.js';

// ===== Shaders =====
const NOISE=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;
const VS=`varying vec3 vP,vWN,vWP;varying vec2 vUv;void main(){vP=normalize(position);vUv=uv;vWN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const LIGHT=`vec3 N=normalize(vWN),L=normalize(uSun-vWP),V=normalize(cameraPosition-vWP);float ndl=dot(N,L);float dif=smoothstep(-.08,.55,ndl);dif=mix(dif,floor(dif*4.+.5)/4.,.18);float fr=pow(1.-max(dot(N,V),0.),3.);`;
const sunU=()=>({value:new V3()});
// Earth-like surface: oceans with shallow shelves, latitude biomes, deserts, ice. Used by Earth (from a baked map) and ocean worlds.
const TERRA=`vec3 terra(vec3 deep,vec3 shal,vec3 green,float land,float dry,float ice,float shelf,float v){float lat=abs(vP.y);
 vec3 sea=mix(deep,shal,shelf*shelf*shelf*(1.-land));
 vec3 g=mix(green*.8,green*1.12+vec3(.03,.02,0.),v);g=mix(g*vec3(.75,.95,.8),g,smoothstep(.2,.45,lat));g=mix(g,vec3(.36,.34,.27),smoothstep(.84,.94,lat+(v-.5)*.12));
 vec3 ds=mix(vec3(.74,.62,.45),vec3(.6,.46,.3),v);vec3 lc=mix(g,ds,smoothstep(.15,.75,dry+(v-.5)*.5));lc=mix(lc,vec3(.93,.95,1.),smoothstep(.3,.6,ice));
 vec3 c=mix(sea,lc,land);return mix(c,vec3(.86,.9,.95),smoothstep(.955,.975,lat+(v-.5)*.03)*(1.-land));}`;
// Shared lighting stays below the bloom threshold, so only suns and lava glow. d.map: Earth's real day photo (NASA Blue Marble);
// d.mask: R water (ocean glint), G city lights (NASA Black Marble).
function planetMat(d){return new T.ShaderMaterial({uniforms:{uC1:{value:new T.Color(...d.pal[0])},uC2:{value:new T.Color(...d.pal[1])},uC3:{value:new T.Color(...d.pal[2])},uAtm:{value:new T.Color(...(d.atm||[0,0,0]))},uSun:sunU(),uType:{value:d.map?5:d.type},uSeed:{value:d.seed%97},uBand:{value:d.band??1},uSpot:{value:d.spot||0},uHeat:{value:d.heat||0},uCap:{value:d.cap||0},uFreq:{value:d.bandFreq||1},uTurb:{value:d.turb??1},uMap:{value:d.map||null},uMask:{value:d.mask||null},uOcc:{value:[0,1,2,3].map(()=>new T.Vector4())},uRingN:{value:new V3(0,1,0)},uRingC:{value:new V3()},uRingR:{value:new T.Vector4()}},vertexShader:VS,fragmentShader:`
uniform vec4 uOcc[4],uRingR;uniform vec3 uRingN,uRingC;uniform vec3 uC1,uC2,uC3,uAtm,uSun;uniform float uType,uSeed,uBand,uSpot,uCap,uFreq,uTurb,uHeat;uniform sampler2D uMap,uMask;varying vec3 vP,vWN,vWP;varying vec2 vUv;${NOISE}${TERRA}
void main(){vec3 col;float emis=0.,wet=0.,city=0.;
 if(uType<.5){float h=fbm(vP*2.2+uSeed),d=fbm(vP*7.+uSeed*2.);col=mix(uC2,uC1,smoothstep(.3,.65,h));col=mix(col,uC3,smoothstep(.55,.75,d)*.6);
  float cn=n3(vP*9.+uSeed);col*=1.-.2*smoothstep(.6,.7,cn)+.12*smoothstep(.54,.6,cn)*(1.-smoothstep(.6,.66,cn));col=mix(col,vec3(.93,.92,.9),smoothstep(.88,.93,abs(vP.y)+(h-.5)*.12)*uCap);}
 else if(uType<1.5){vec3 q=vP*1.4+uSeed;q+=vec3(fbm(q*1.7),fbm(q*1.7+4.1),fbm(q*1.7+8.3))*.7-.35;float h=fbm(q),v=fbm(vP*12.+uSeed);
  float land=smoothstep(.535,.55,h),shelf=smoothstep(.49,.545,h),dry=smoothstep(.58,.74,fbm(vP*3.+uSeed*1.3))*(1.-smoothstep(.55,.75,abs(vP.y)));
  col=terra(uC1*.7,uC2,uC3,land,dry,smoothstep(.86,.92,abs(vP.y)+(h-.5)*.2),shelf,v);wet=1.-land;}
 else if(uType<2.5){float w=fbm(vP*vec3(2.,7.,2.)+uSeed),y=vP.y+(w-.5)*.1*uTurb;float b1=sin(y*11.*uFreq+uSeed)*.5+.5,b2=sin(y*29.*uFreq+uSeed*1.7+w*2.*uTurb)*.5+.5;
  col=mix(uC2,uC1,smoothstep(.15,.85,b1));col=mix(col,uC3,smoothstep(.55,.95,b2)*.55);col*=.9+.2*fbm(vec3(vP.x*4.,y*70.*uFreq,vP.z*4.)+uSeed);col=mix((uC1+uC2+uC3)/3.,col,uBand);col*=1.-.22*smoothstep(.7,1.,abs(vP.y));
  if(uSpot>.5&&uSpot<1.5){vec2 sp=vec2(atan(vP.z,vP.x)-1.,(vP.y+.35)*2.6);float e=length(sp*vec2(1.,1.6));col=mix(col,vec3(.98,.9,.82),smoothstep(.3,.22,e)*.6);col=mix(col,vec3(.72,.33,.2),smoothstep(.22,.13,e));
   // Jupiter's poles (Juno, 2016-2019): bluish, mottled caps; 8 cyclones ring one at the north pole (about 83 N),
   // 6 ring one at the south pole (about 84 S), each one roughly 4,000-4,500 km across
   for(int h=0;h<2;h++){float s=h==0?1.:-1.,cl=acos(clamp(vP.y*s,-1.,1.)),ph=atan(vP.z,vP.x)*s;
    col=mix(col,vec3(.56,.58,.62)*(.85+.3*fbm(vP*9.+uSeed)),smoothstep(.55,.25,cl)*.6);
    vec2 q=cl*vec2(cos(ph),sin(ph));float n=h==0?8.:6.,rr=h==0?.122:.105;
    for(int i=0;i<9;i++){float fi=float(i);if(fi>n)break;vec2 c=fi<.5?vec2(0.):rr*vec2(cos(6.2832*fi/n),sin(6.2832*fi/n));
     float sz=(h==1&&i==int(n))?.02:.031;vec2 dv=q-c;float d=length(dv)/sz;if(d>1.3)continue;
     float sw=sin(atan(dv.y,dv.x)*2.+d*9.*s)*.5+.5;
     col=mix(col,vec3(.42,.43,.46),smoothstep(1.25,1.,d)*.35);col=mix(col,mix(vec3(.62,.6,.58),vec3(.95,.92,.86),sw),smoothstep(1.,.75,d)*(1.-smoothstep(.25,0.,d)*.5)*.6);}}}
  if(uSpot>1.5){
   // Saturn's north-pole hexagon (Cassini): a six-sided jet stream at about 78 N, each side about 14,500 km;
   // inside it bluish-gold, with a dark hurricane-like vortex right on the pole
   float cl=acos(clamp(vP.y,-1.,1.)),a=mod(atan(vP.z,vP.x),1.0472)-.5236,e=cl-.2/cos(a);
   col=mix(col,col*vec3(.82,.9,.95)*(.92+.16*fbm(vP*30.+uSeed)),smoothstep(.012,-.012,e));
   col=mix(col,vec3(.98,.93,.78),smoothstep(.016,.0,abs(e))*.4);col=mix(col,col*.78,smoothstep(.05,.025,abs(e+.04))*.5);
   col=mix(col,vec3(.3,.31,.32),smoothstep(.045,.02,cl));col=mix(col,vec3(.8,.75,.6),smoothstep(.02,.0,abs(cl-.05))*.35);}}
 else if(uType<3.5){float h=fbm(vP*2.6+uSeed);col=mix(uC2,uC1,smoothstep(.35,.6,h));col=mix(col,uC3,smoothstep(.6,.72,fbm(vP*6.+uSeed))*.7);float ln=1.-abs(n3(vP*5.+uSeed)*2.-1.);col=mix(col,uC2*.85,smoothstep(.965,.995,ln)*.5);}
 else if(uType<4.5){float h=fbm(vP*3.+uSeed),rd=1.-abs(n3(vP*6.+uSeed)*2.-1.);col=mix(uC1,uC3,h*.6);emis=smoothstep(.86,.97,rd)+smoothstep(.75,.9,rd)*.25;}
 else{vec3 m=texture2D(uMask,vUv).rgb;col=texture2D(uMap,vUv).rgb;col=pow(col,vec3(.9))*1.12;wet=m.r;city=m.g;}
 ${LIGHT}
 // Shadows of moons on their planet, and of the planet on its moons (eclipses): spheres in uOcc (xyz centre, w radius,
 // 0 = unused) between this point and the star. Soft edge for the penumbra. A negative radius is a mostly-penumbra shadow:
 // the Moon's real umbra on Earth is only about 100 km wide inside a 7,000 km partial shadow.
 float shd=1.;for(int i=0;i<4;i++){vec4 o=uOcc[i];float ow=abs(o.w);if(ow>0.){vec3 oc=o.xyz-vWP;float t=dot(oc,L);if(t>0.){float dd=length(oc-L*t);shd*=o.w>0.?mix(.06,1.,smoothstep(ow*.8,ow*1.15,dd)):mix(.35,1.,smoothstep(0.,ow*1.1,dd));}}}
 // Ring shadow on the globe: where the line to the star crosses the ring plane inside the rings. uRingR = inner, outer,
 // planet radius, 1 for Saturn's C/B/A rings (same density profile as ringMat) or 0 for a plain faint ring.
 if(uRingR.y>0.){float dn=dot(L,uRingN);if(abs(dn)>1e-4){float tt=dot(uRingC-vWP,uRingN)/dn;if(tt>0.){float rr=length(vWP+L*tt-uRingC);
  if(rr>uRingR.x&&rr<uRingR.y){float x=rr/uRingR.z,op;
   if(uRingR.w>.5)op=x<1.53?.22:x<1.95?.85:x<2.03?.05:.68;else op=.35;
   shd*=1.-op*.85;}}}}
 dif*=shd;
 vec3 R=reflect(-L,N);float spec=pow(max(dot(R,V),0.),36.)*wet*.4*smoothstep(0.,.3,ndl);
 vec3 c=col*(.05+dif*.92)+uAtm*fr*(.06+.4*smoothstep(-.2,.4,ndl))+vec3(1.,.95,.85)*spec;c+=uC2*emis*1.7;c+=vec3(1.,.72,.38)*city*.6*smoothstep(.02,-.2,ndl);
 // Heat glow: planets hotter than about 750 K (uHeat = equilibrium temperature) glow with their own thermal light, like a
 // stove element: dull red near 1,000 K, orange near 2,000 K, yellow-white above 3,000 K. The day side of a close-in planet
 // is hotter than the night side, so it is brighter there; the night side shows the glow against the dark.
 if(uHeat>750.){float tl=uHeat*mix(.78,1.12,smoothstep(-.4,.8,ndl))*(.92+.16*fbm(vP*4.+uSeed));
  vec3 bb=vec3(1.,clamp(pow(max(tl-700.,0.)/3800.,.8),0.,1.)*.9,clamp((tl-2200.)/4000.,0.,1.)*.85);
  c+=bb*clamp((tl-700.)/2200.,0.,1.)*.8*(.45+.75*dot(col,vec3(.3,.5,.2)));}
 if(uType>4.5){float nt=smoothstep(.05,-.25,ndl);c+=col*vec3(.55,.65,1.)*.16*nt+vec3(1.,.78,.45)*city*.55*nt;} // Earth's night side: moonlit land and city lights stay readable
 gl_FragColor=vec4(c,1.);}`})}
const cloudMat=seed=>new T.ShaderMaterial({uniforms:{uSun:sunU(),uSeed:{value:seed%53}},vertexShader:VS,transparent:true,depthWrite:false,fragmentShader:`uniform vec3 uSun;uniform float uSeed;varying vec3 vP,vWN,vWP;${NOISE}
void main(){vec3 q=vP*vec3(2.2,4.2,2.2)+uSeed;q.x+=fbm(q*1.3)*1.2;float a=smoothstep(.52,.74,fbm(q))*(.55+.45*smoothstep(.1,.5,abs(vP.y)));${LIGHT}gl_FragColor=vec4(vec3(.86,.88,.9)*(.03+dif*.97),a*.8);}`});
const atmMat=(col,str)=>new T.ShaderMaterial({uniforms:{uSun:sunU(),uCol:{value:new T.Color(...col)},uS:{value:str}},vertexShader:VS,transparent:true,depthWrite:false,blending:ADD,fragmentShader:`uniform vec3 uSun,uCol;uniform float uS;varying vec3 vP,vWN,vWP;
void main(){${LIGHT}float a=pow(1.-max(dot(N,V),0.),2.6)*smoothstep(-.3,.35,ndl)*uS*.5;gl_FragColor=vec4(uCol*a,1.);}`});
// Rings. uPR: planet radius; uCen: planet centre (world); uSat 1 = Saturn's C/B/A rings with the Cassini division and Encke gap.
const ringMat=(col,ri,ro,seed,pr,sat,op=1)=>new T.ShaderMaterial({uniforms:{uOp:{value:op},uCol:{value:new T.Color(...col)},uIn:{value:ri},uOut:{value:ro},uSeed:{value:seed%31},uPR:{value:pr},uSat:{value:sat?1:0},uCen:{value:new V3()}},transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying float vR;varying vec3 vWP;void main(){vR=length(position.xy);vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform vec3 uCol,uCen;uniform float uIn,uOut,uSeed,uPR,uSat,uOp;varying float vR;varying vec3 vWP;${NOISE}
void main(){float t=(vR-uIn)/(uOut-uIn);float n=n3(vec3(t*70.,uSeed,0.))*.6+n3(vec3(t*14.,uSeed,3.))*.4,g=n3(vec3(t*90.,uSeed,7.));float a;vec3 c=uCol*(.8+.4*n);
 if(uSat>.5){float x=vR/uPR;a=x<1.53?.22*smoothstep(1.24,1.3,x):x<1.95?.85+.15*n:x<2.03?.05:.72*(1.-.95*smoothstep(.012,0.,abs(x-2.215)));a*=smoothstep(2.3,2.27,x)*(.8+.35*g);
  c=x<1.53?uCol*vec3(.62,.56,.5):x<1.95?uCol*(.92+.16*g):uCol*vec3(.82,.8,.78)*(.9+.2*g);}
 else{a=(.25+.75*n)*smoothstep(0.,.06,t)*smoothstep(1.,.88,t);a*=1.-.85*smoothstep(.025,0.,abs(t-.62));}
 vec3 dir=normalize(-vWP),oc=uCen-vWP;float tc=dot(oc,dir),d2=dot(oc,oc)-tc*tc;float sh=tc>0.?smoothstep(uPR*uPR*.9,uPR*uPR*1.05,d2):1.;
 gl_FragColor=vec4(c*(.12+.7*sh),min(1.,a)*.92*uOp);}`});
// Star surface: limb darkening (the edge is cooler and dimmer, I = 0.4 + 0.6*mu^0.7 roughly as on the Sun), boiling granulation,
// and a few sunspots with penumbras in the mid-latitude bands where sunspots form. Kept near the bloom threshold so the disc
// shows detail up close (within about 5 radii; it brightens back to a dazzle from 12 radii out); the glow sprites around the star still give the dazzle.
const sunMat=col=>new T.ShaderMaterial({uniforms:{uCol:{value:new T.Color(...col)},uTime:{value:0}},vertexShader:`varying vec3 vP,vWN,vWP;varying float vK;void main(){vP=normalize(position);vWN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;
 vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;vK=distance(cameraPosition,c)/distance(w.xyz,c);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform vec3 uCol;uniform float uTime;varying vec3 vP,vWN,vWP;varying float vK;${NOISE}
void main(){vec3 N=normalize(vWN),V=normalize(cameraPosition-vWP);float mu=max(dot(N,V),0.);vec3 p=vP,sd=uCol*7.3;
 float cv=smoothstep(.0,.25,uCol.r-uCol.b); // cool stars (G, K, M) boil and get spots; hot ones (A, F, B) are smoother
 float c1=n3(p*120.+vec3(uTime*.08)),c2=n3(p*260.-vec3(uTime*.12));float gran=1.-abs(c1*2.-1.);gran=mix(.6,gran*.75+c2*.25,smoothstep(14.,4.,vK)*(.25+.75*cv));
 float big=fbm(p*7.+sd+vec3(uTime*.003)),lat=abs(p.y),band=smoothstep(.06,.14,lat)*smoothstep(.6,.42,lat)*cv;
 float pen=smoothstep(.64,.68,big)*band,umb=smoothstep(.695,.72,big)*band,fac=smoothstep(.54,.62,big)*band*(1.-mu);
 vec3 hot=mix(uCol,uCol*vec3(1.,.74,.38),.6*cv);
 vec3 c=hot*(.82+.3*gran);c*=1.-.5*pen-.42*umb;c+=hot*fac*.4;
 c*=(.42+.58*pow(mu,.6))*mix(mix(vec3(1.,.85,.7),vec3(1.,.6,.35),cv),vec3(1.),pow(mu,.4));
 gl_FragColor=vec4(c*mix(1.08,1.5,smoothstep(5.,12.,vK)),1.);}`});
const outlineMat=(t,col=0x04060c)=>new T.ShaderMaterial({uniforms:{uT:{value:t},uC:{value:new T.Color(col)}},side:T.BackSide,vertexShader:`uniform float uT;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*uT,1.);}`,fragmentShader:`uniform vec3 uC;void main(){gl_FragColor=vec4(uC,1.);}`});
const diskMat=()=>new T.ShaderMaterial({uniforms:{uTime:{value:0}},transparent:true,depthWrite:false,blending:ADD,side:T.DoubleSide,
 vertexShader:`varying vec2 vXY;void main(){vXY=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float uTime;varying vec2 vXY;${NOISE}
void main(){float rr=length(vXY);float t=clamp((rr-40.)/130.,0.,1.);float an=atan(vXY.y,vXY.x);float sw=an+uTime*(.6/(t+.25));vec2 q=vec2(cos(sw),sin(sw))*rr;float n=fbm(vec3(q*.045,t*3.));vec3 c=mix(vec3(1.,.95,.85),vec3(1.,.42,.12),pow(t,.6));float a=pow(1.-t,1.4)*(.35+.9*n)*smoothstep(0.,.04,t);gl_FragColor=vec4(c*a*1.7,1.);}`});
const starMats=[];
// over: premultiplied "over" blending instead of additive, so overlapping stars can't stack to white. uK: local scale
// (see densityK in galaxy.js), so star sizes shrink with the ship. uFade 1: each star shows only within rg times the smaller of uK and
// its own local scale ks (sysRanges in galaxy.js; full brightness to 0.36 of that), unless it is labelled. hl: labelled right now; rings only show on those and landmarks.
function starMat(minPx,maxPx,spike,fixedScale,over){const m=new T.ShaderMaterial({uniforms:{uScale:{value:fixedScale||1000},uMin:{value:minPx*PR},uMax:{value:maxPx*PR},uSpike:{value:spike},uK:{value:1},uPR:{value:PR},uOv:{value:over?1:0},uFade:{value:0}},transparent:true,depthWrite:false,blending:over?T.CustomBlending:ADD,
 vertexShader:`attribute float sz,mk,hl,rg,ks;attribute vec3 ac;varying vec3 vC;varying float vS,vM,vPx,vR,vF;uniform float uScale,uMin,uMax,uK,uPR,uFade;void main(){vC=ac;vM=mk;vec4 mv=modelViewMatrix*vec4(position,1.);float s=sz*uK*uScale/-mv.z;vS=clamp((s-uMin)/(uMax-uMin+.001),0.,1.);float ps=clamp(s,uMin,uMax);
  vR=0.;if(mk>.5&&(hl>.5||mk>2.5)&&s>uMin*1.5){float rp=max(ps*1.15,(hl>.5?22.:16.)*uPR);vR=rp;ps=rp;}vPx=ps;gl_PointSize=ps;gl_Position=projectionMatrix*mv;
  vF=1.;if(uFade>.5&&hl<.5&&mk<2.5){vF=1.-smoothstep(.36,1.,length(mv.xyz)/(rg*min(uK,ks)));if(vF<.01)gl_Position=vec4(0.,0.,2.,1.);}}`,
 fragmentShader:`varying vec3 vC;varying float vS,vM,vPx,vR,vF;uniform float uSpike,uMin,uMax,uOv;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);
  float sc=vR>0.?clamp(mix(uMin,uMax,vS)/vR,0.,1.):1.;vec2 q=p/max(sc,.05);float rq=r/max(sc,.05);
  float core=exp(-rq*rq*16.);float halo=exp(-rq*rq*3.)*.3;float sp=uSpike*vS*(exp(-abs(q.x)*26.)+exp(-abs(q.y)*26.))*max(0.,1.-rq)*.7;float a=min(1.,core+halo+sp);vec3 col=vC*a+core*.5;
  if(vR>0.){float w=2./vPx;float ring=smoothstep(w*1.6,0.,abs(r-.86));vec3 rc=vM<1.5?vec3(.45,.88,1.):vM<2.5?vec3(1.,.7,.3):vec3(1.,.55,.95);col+=rc*ring*.8;a=max(a,ring*.8);}
  a*=vF;if(a<.01)discard;gl_FragColor=uOv>.5?vec4(col*a,a):vec4(col,a);}`});
 if(over){m.blendSrc=T.OneFactor;m.blendDst=T.OneMinusSrcAlphaFactor;m.blendSrcAlpha=T.OneFactor;m.blendDstAlpha=T.OneMinusSrcAlphaFactor}
 if(!fixedScale)starMats.push(m);return m}
function pointsGeo(pos,col,sz,mk){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('ac',new T.BufferAttribute(col,3));g.setAttribute('sz',new T.BufferAttribute(sz,1));g.setAttribute('mk',new T.BufferAttribute(mk||new Float32Array(sz.length),1));return g}
export {atmMat,cloudMat,diskMat,outlineMat,planetMat,pointsGeo,ringMat,starMat,starMats,sunMat};
