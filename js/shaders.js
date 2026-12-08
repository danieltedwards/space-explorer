// GLSL materials for planets, clouds, atmospheres, rings, suns, outlines, the black-hole disk and star points.
import {ADD,T,V3} from './core.js';
import {PR} from './renderer.js';

// ===== Shaders =====
const NOISE=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;
const VS=`varying vec3 vP,vWN,vWP;void main(){vP=normalize(position);vWN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const LIGHT=`vec3 N=normalize(vWN),L=normalize(uSun-vWP),V=normalize(cameraPosition-vWP);float ndl=dot(N,L);float dif=smoothstep(-.08,.55,ndl);dif=mix(dif,floor(dif*4.+.5)/4.,.18);float fr=pow(1.-max(dot(N,V),0.),3.);`;
const sunU=()=>({value:new V3()});
function planetMat(d){return new T.ShaderMaterial({uniforms:{uC1:{value:new T.Color(...d.pal[0])},uC2:{value:new T.Color(...d.pal[1])},uC3:{value:new T.Color(...d.pal[2])},uAtm:{value:new T.Color(...(d.atm||[0,0,0]))},uSun:sunU(),uType:{value:d.type},uSeed:{value:d.seed%97},uBand:{value:d.band??1},uSpot:{value:d.spot?1:0}},vertexShader:VS,fragmentShader:`
uniform vec3 uC1,uC2,uC3,uAtm,uSun;uniform float uType,uSeed,uBand,uSpot;varying vec3 vP,vWN,vWP;${NOISE}
void main(){vec3 col;float emis=0.;
 if(uType<.5){float h=fbm(vP*2.2+uSeed),d=fbm(vP*7.+uSeed*2.);col=mix(uC2,uC1,smoothstep(.3,.65,h));col=mix(col,uC3,smoothstep(.55,.75,d)*.6);float cr=smoothstep(.6,.66,n3(vP*9.+uSeed));col*=1.-cr*.28;}
 else if(uType<1.5){float h=fbm(vP*1.8+uSeed);col=h<.5?mix(uC1,uC2,smoothstep(.28,.5,h)):mix(uC3,uC3*.65+vec3(.2,.14,.06),smoothstep(.55,.75,h));col=mix(col,vec3(.95),smoothstep(.8,.88,abs(vP.y)+(h-.5)*.3));}
 else if(uType<2.5){float w=fbm(vP*vec3(2.,6.,2.)+uSeed)*1.6;float b=sin(vP.y*10.+w*2.5)*.5+.5;col=mix(uC2,uC1,b);col=mix(col,uC3,smoothstep(.55,.9,sin(vP.y*23.+w*3.)*.5+.5)*.5);col=mix((uC1+uC2+uC3)/3.,col,uBand);
  if(uSpot>.5){vec2 sp=vec2(atan(vP.z,vP.x)-1.,(vP.y+.35)*2.6);col=mix(col,vec3(.78,.34,.2),smoothstep(.22,.12,length(sp*vec2(1.,1.6))));}}
 else if(uType<3.5){float h=fbm(vP*2.6+uSeed);col=mix(uC2,uC1,smoothstep(.35,.6,h));col=mix(col,uC3,smoothstep(.6,.72,fbm(vP*6.+uSeed))*.7);}
 else{float h=fbm(vP*3.+uSeed),rd=1.-abs(n3(vP*6.+uSeed)*2.-1.);col=mix(uC1,uC3,h*.6);emis=smoothstep(.86,.97,rd)+smoothstep(.75,.9,rd)*.25;}
 ${LIGHT}
 vec3 c=col*(.2+dif*1.15)+uAtm*fr*(.22+.95*smoothstep(-.2,.4,ndl))+col*fr*.18;c+=uC2*emis*1.7;
 gl_FragColor=vec4(c,1.);}`})}
const cloudMat=seed=>new T.ShaderMaterial({uniforms:{uSun:sunU(),uSeed:{value:seed%53}},vertexShader:VS,transparent:true,depthWrite:false,fragmentShader:`uniform vec3 uSun;uniform float uSeed;varying vec3 vP,vWN,vWP;${NOISE}
void main(){float a=smoothstep(.5,.72,fbm(vP*vec3(2.4,4.,2.4)+uSeed));${LIGHT}gl_FragColor=vec4(vec3(1.)*(.2+dif),a*.85);}`});
const atmMat=(col,str)=>new T.ShaderMaterial({uniforms:{uSun:sunU(),uCol:{value:new T.Color(...col)},uS:{value:str}},vertexShader:VS,transparent:true,depthWrite:false,blending:ADD,fragmentShader:`uniform vec3 uSun,uCol;uniform float uS;varying vec3 vP,vWN,vWP;
void main(){${LIGHT}float a=pow(1.-max(dot(N,V),0.),2.2)*smoothstep(-.35,.3,ndl)*uS;gl_FragColor=vec4(uCol*a,1.);}`});
const ringMat=(col,ri,ro,seed)=>new T.ShaderMaterial({uniforms:{uCol:{value:new T.Color(...col)},uIn:{value:ri},uOut:{value:ro},uSeed:{value:seed%31}},transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying float vR;void main(){vR=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform vec3 uCol;uniform float uIn,uOut,uSeed;varying float vR;${NOISE}
void main(){float t=(vR-uIn)/(uOut-uIn);float n=n3(vec3(t*70.,uSeed,0.))*.6+n3(vec3(t*14.,uSeed,3.))*.4;float a=(.25+.75*n)*smoothstep(0.,.06,t)*smoothstep(1.,.88,t);a*=1.-.85*smoothstep(.025,0.,abs(t-.62));gl_FragColor=vec4(uCol*(.75+.5*n),a*.9);}`});
const sunMat=col=>new T.ShaderMaterial({uniforms:{uCol:{value:new T.Color(...col)},uTime:{value:0}},vertexShader:VS,fragmentShader:`uniform vec3 uCol;uniform float uTime;varying vec3 vP,vWN,vWP;${NOISE}
void main(){vec3 N=normalize(vWN),V=normalize(cameraPosition-vWP);float n=fbm(vP*4.+vec3(uTime*.04));float g=fbm(vP*14.-vec3(uTime*.08));vec3 c=uCol*(1.15+.7*n)+vec3(1.,.95,.85)*g*.45;c*=.6+.55*max(dot(N,V),0.);gl_FragColor=vec4(c*1.35,1.);}`});
const outlineMat=(t,col=0x04060c)=>new T.ShaderMaterial({uniforms:{uT:{value:t},uC:{value:new T.Color(col)}},side:T.BackSide,vertexShader:`uniform float uT;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*uT,1.);}`,fragmentShader:`uniform vec3 uC;void main(){gl_FragColor=vec4(uC,1.);}`});
const diskMat=()=>new T.ShaderMaterial({uniforms:{uTime:{value:0}},transparent:true,depthWrite:false,blending:ADD,side:T.DoubleSide,
 vertexShader:`varying vec2 vXY;void main(){vXY=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float uTime;varying vec2 vXY;${NOISE}
void main(){float rr=length(vXY);float t=clamp((rr-40.)/130.,0.,1.);float an=atan(vXY.y,vXY.x);float sw=an+uTime*(.6/(t+.25));vec2 q=vec2(cos(sw),sin(sw))*rr;float n=fbm(vec3(q*.045,t*3.));vec3 c=mix(vec3(1.,.95,.85),vec3(1.,.42,.12),pow(t,.6));float a=pow(1.-t,1.4)*(.35+.9*n)*smoothstep(0.,.04,t);gl_FragColor=vec4(c*a*1.7,1.);}`});
const starMats=[];
function starMat(minPx,maxPx,spike,fixedScale){const m=new T.ShaderMaterial({uniforms:{uScale:{value:fixedScale||1000},uMin:{value:minPx*PR},uMax:{value:maxPx*PR},uSpike:{value:spike}},transparent:true,depthWrite:false,blending:ADD,
 vertexShader:`attribute float sz,mk;attribute vec3 ac;varying vec3 vC;varying float vS,vM,vPx;uniform float uScale,uMin,uMax;void main(){vC=ac;vM=mk;vec4 mv=modelViewMatrix*vec4(position,1.);float s=sz*uScale/-mv.z;vS=clamp((s-uMin)/(uMax-uMin+.001),0.,1.);gl_PointSize=clamp(s,uMin,uMax);vPx=gl_PointSize;gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`varying vec3 vC;varying float vS,vM,vPx;uniform float uSpike;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);float core=exp(-r*r*16.);float halo=exp(-r*r*3.)*.3;float sp=uSpike*vS*(exp(-abs(p.x)*26.)+exp(-abs(p.y)*26.))*max(0.,1.-r)*.7;float a=core+halo+sp;vec3 col=vC*a+core*.5;
 if(vM>.5&&vPx>14.){float w=2./vPx;float ring=smoothstep(w*1.6,0.,abs(r-.86));vec3 rc=vM<1.5?vec3(.45,.88,1.):vM<2.5?vec3(1.,.7,.3):vec3(1.,.55,.95);col+=rc*ring*.8;a=max(a,ring*.8);}
 if(a<.01)discard;gl_FragColor=vec4(col,a);}`});
 if(!fixedScale)starMats.push(m);return m}
function pointsGeo(pos,col,sz,mk){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('ac',new T.BufferAttribute(col,3));g.setAttribute('sz',new T.BufferAttribute(sz,1));g.setAttribute('mk',new T.BufferAttribute(mk||new Float32Array(sz.length),1));return g}
export {atmMat,cloudMat,diskMat,outlineMat,planetMat,pointsGeo,ringMat,starMat,starMats,sunMat};
