// Solid 3D nebulae: a ray-marched gas volume whose shape and color come from the real Webb/Hubble photo.
// We don't have 3D data for a nebula, so the photo gives what it can: color, brightness (how much gas) and the outline
// of every pillar, cliff and filament. Depth is inferred: each bright connected shape gets a rounded thickness from how
// wide it is (a pillar becomes a column), the faint glow sits further back, planetary nebulae become hollow shells and
// the Crab a filled blob. 3D noise at two scales carves wisps and lumps into the gas so it keeps detail up close.
// The gas both glows and absorbs (emission + absorption), so it hides the stars and the Milky Way behind it instead of
// lying over them like a photo. From the arrival point it lines up with the photo (the volume is built in the
// perspective of that point), and from anywhere else it is a real 3D cloud.
// Phones march fewer steps, and the step count adapts to the frame rate on every device.
import {ADD,T,isTouch} from './core.js';
import {stepK} from './gfx.js';
import {PR,ren} from './renderer.js';
import {imgTex} from './credits.js';
import {blur,distT,pixels,starFS,starVS} from './nebula3d.js';

const vs=`uniform vec3 uBS,uBO;varying vec3 vP;void main(){vP=position*uBS+uBO;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fs=`precision highp sampler3D;
#define DETAIL3(p) ${isTouch?'.5':'texture(uNoise,p*uN2*2.1+.71).r'}
uniform sampler2D uField,uCol;uniform sampler3D uNoise;uniform vec3 uL,uCam,uLo,uHi;uniform vec2 uWH,uC;
uniform float uPixT,uFL,uBias,uDet,uWarp,uE,uZ0,uZ1,uR,uK,uG,uA,uN1,uN2,uSteps;uniform int uMode;varying vec3 vP;
// Interleaved gradient noise: an even, fine dither for the ray start (less sandy than white noise).
float hash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// Gas at local point p (dt = step length: layers are never thinner than a step, so coarse steps on slow devices
// thicken the gas a little instead of skipping it, keeping the same total brightness): x = optical density, y = photo brightness there, zw = photo uv for its color.
// The photo lookup is pushed around by the same 3D noise, so color and shape change with depth instead of being
// stretched straight back (which looked like streaks), and the photo's rectangle edge frays out into wisps.
float nOut;
vec4 gas(vec3 p,float dt,float lod){
 float n1=texture(uNoise,p*uN1).r,n2=texture(uNoise,p*uN2+.37).r;nOut=n2;
 float w=uWarp>0.?texture(uNoise,p*vec3(1.,1.,3.5)*uN2*.6+.53).r:.5;
 vec2 s=p.xy*uE/(uE-p.z)+(vec2(n1,w)-.5)*uWarp;vec2 uv=s/uWH+.5;
 float e=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));e=smoothstep(0.,.09,e+(n1-.5)*.1);if(e<=0.)return vec4(0.);
 vec4 f=textureLod(uField,uv,max(0.,lod-uFL)+uBias*1.2);if(f.r<.004)return vec4(0.);
 float prof,L;
 if(uMode==0){float zc=mix(uZ0,uZ1,f.b),hd=max(f.g*(uZ1-uZ0),dt*1.3);prof=1.-smoothstep(.35,1.,abs(p.z-zc)/hd);L=hd*1.3;}
 else{vec2 d=s-uC;float q=length(d)/uR,r3=length(vec3(d,p.z))/uR;
  if(uMode==1){float w=max(.14,dt*1.3/uR);prof=exp(-pow((r3-1.)/w,2.));L=uR*w*3.6/sqrt(max(1.-q*q,.06));}
  else{prof=1.-smoothstep(.6,1.,r3);L=uR*max(1.6*sqrt(max(1.-q*q,0.)),.15);}}
 if(prof<.001)return vec4(0.);
 // Big lumps and folds, then fine wisps. Thin edges get eaten away first, but gas never fully vanishes inside the
 // nebula's outline (holes there showed the Milky Way through it like dark blotches).
 float n3=DETAIL3(p),n=n1*.6+n2*.28+n3*.12;
 float d=(prof*.35+.65*clamp(prof*1.4-(1.-n)*.8*uDet,0.,1.))*mix(1.,smoothstep(.3,.72,n)*1.9+.08,uDet);
 return vec4(f.r*d*e/L,f.r,uv);}
void main(){
 vec3 ro=uCam,rd=normalize(vP-uCam),inv=1./rd,t0=(uLo-ro)*inv,t1=(uHi-ro)*inv,tn=min(t0,t1),tf=max(t0,t1);
 float a=max(max(tn.x,tn.y),max(tn.z,0.)),b=min(min(tf.x,tf.y),tf.z);if(b<=a)discard;
 float dt=(b-a)/uSteps,t=a+dt*hash(gl_FragCoord.xy);vec3 col=vec3(0.);float Tr=1.;
 for(int i=0;i<96;i++){if(float(i)>=uSteps||Tr<.02)break;vec3 p=ro+rd*t;float lod=log2(max(1.,t*uPixT))+uBias;vec4 g=gas(p,dt,lod);
  if(g.x>0.){vec3 c=textureLod(uCol,g.zw,lod).rgb;
   // Where the photo is dark inside a bright area (small dust specks), let more light through rather than punch black holes.
   float tau=g.x*uK*dt*mix(.25,1.,smoothstep(.02,.22,dot(c,vec3(.3,.55,.15)))),al=1.-exp(-tau);float tz=g.y*uK*.5;
   // Source color: the photo's color, raised so that head-on (optical depth t0) the result matches the photo.
   // Cheap self-shading: compare the fine noise here with a step toward the light, so billows get a lit side and a
   // shadowed side up close (faded out from far away, where the photo's own shading is what you see).
   float sh=1.+uDet*clamp((nOut-texture(uNoise,(p+uL)*uN2+.37).r)*2.2,-.45,.45);
   col+=Tr*al*c*sh*uG/max(.3,1.-exp(-tz));Tr*=1.-al;}
  t+=dt;}
 float A=(1.-Tr)*uA;gl_FragColor=vec4(col*uA,A);}`;

// Tileable 3D value-noise fbm, 64^3, made once. One tile holds lattices of 8, 16 and 32 cells, so a tile scaled to
// size X has features from X/8 down to X/32.
let noiseTex=null;
function noise3D(){if(noiseTex)return noiseTex;const S=64,d=new Uint8Array(S*S*S),acc=new Float32Array(S*S*S);let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 [[8,.55],[16,.3],[32,.15]].forEach(([P,w])=>{const g=new Float32Array(P*P*P);for(let i=0;i<g.length;i++)g[i]=rnd();const G=(x,y,z)=>g[((z%P)*P+(y%P))*P+(x%P)],sm=t=>t*t*(3-2*t);
  for(let z=0;z<S;z++)for(let y=0;y<S;y++)for(let x=0;x<S;x++){const fx=x*P/S,fy=y*P/S,fz=z*P/S,ix=fx|0,iy=fy|0,iz=fz|0,u=sm(fx-ix),v=sm(fy-iy),w2=sm(fz-iz);
   const l=(a,b,t)=>a+(b-a)*t,c00=l(G(ix,iy,iz),G(ix+1,iy,iz),u),c10=l(G(ix,iy+1,iz),G(ix+1,iy+1,iz),u),c01=l(G(ix,iy,iz+1),G(ix+1,iy,iz+1),u),c11=l(G(ix,iy+1,iz+1),G(ix+1,iy+1,iz+1),u);
   acc[(z*S+y)*S+x]+=w*l(l(c00,c10,v),l(c01,c11,v),w2)}});
 for(let i=0;i<acc.length;i++)d[i]=Math.max(0,Math.min(255,((acc[i]-.5)*1.7+.5)*255));
 const t=new T.DataTexture3D(d,S,S,S);t.format=T.RedFormat;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return noiseTex=t}

const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const camL=new T.Vector3(),v2s=new T.Vector2(),inv=new T.Matrix4();
let ema=16,lastT=0;
// grp: landmark group, L: landmark (img, neb), H: photo height in world units, r: seeded random. Returns false if the
// device can't do it (no WebGL2), so the caller falls back to the sprite version; otherwise the arrival distance.
function nebulaVolume(grp,L,H,r){
 if(!ren.capabilities.isWebGL2||!T.DataTexture3D)return false;
 let texW=1024;// E: the arrival point the volume is built to line up with. Round shells and blobs need little perspective help and
 // are seen from further out, so they get a far E (almost straight-on).
 const mode=L.neb==='shell'?1:L.neb==='crab'?2:0,E=mode?H*1.25:H*.72,maxSteps=Math.max(isTouch?14:20,Math.round((isTouch?40:80)*stepK()));
 const U={uBS:{value:new T.Vector3(1,1,1)},uBO:{value:new T.Vector3()},uField:{value:null},uCol:{value:null},uNoise:{value:noise3D()},uCam:{value:new T.Vector3()},uLo:{value:new T.Vector3()},uHi:{value:new T.Vector3()},uWH:{value:new T.Vector2(H,H)},uC:{value:new T.Vector2()},
  uE:{value:E},uWarp:{value:0},uL:{value:new T.Vector3(0,.5,.85).multiplyScalar(H*.02)},uDet:{value:1},uBias:{value:0},uPixT:{value:1},uFL:{value:1},uZ0:{value:-H*.4},uZ1:{value:H*.3},uR:{value:H*.4},uK:{value:2.2},uG:{value:mode===2?.62:.85},uA:{value:0},uN1:{value:1/(H*1.1)},uN2:{value:1/(H*.32)},uSteps:{value:maxSteps},uMode:{value:mode}};
 const box=new T.Mesh(new T.BoxGeometry(1,1,1),new T.ShaderMaterial({uniforms:U,vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,side:T.BackSide,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));
 box.frustumCulled=false;box.visible=false;grp.add(box);
 box.onBeforeRender=(rr,sc,cam)=>{inv.copy(box.matrixWorld).invert();camL.copy(cam.position).applyMatrix4(inv);
  // The box is a unit cube scaled to the volume; march in its scaled local space.
  U.uCam.value.copy(camL).multiply(box.scale).add(box.position);
  // Level of detail: from far away the gas follows the photo exactly (sharp, like the picture); as you close in, the
  // 3D noise folds and displaces it more and more, so up close it is lumpy, wispy gas rather than a blurred photo.
  // The photo's fine pixels are also blurred away up close (mip bias): stretched through the depth they looked like streaks.
  const dd=camL.copy(cam.position);grp.worldToLocal(dd);const near=1-sstep(.45*H,.9*H,dd.length());U.uWarp.value=H*.08*near;U.uDet.value=.35+.65*near;U.uBias.value=2*near;
  // Texture detail level from the size of a pixel at each distance (explicit, since ray-marching loops can't use
  // the GPU's automatic choice: that made radial streaks).
  U.uPixT.value=2*Math.tan(cam.fov*Math.PI/360)/rr.getDrawingBufferSize(v2s).y/(U.uWH.value.x/texW);
  // Adapt the step count to the frame rate (only drop when frames are clearly slow; climb back slowly).
  const now=performance.now();if(lastT){ema=ema*.95+Math.min(100,now-lastT)*.05}lastT=now;
  if(ema>24)U.uSteps.value=Math.max(isTouch?14:20,U.uSteps.value-1);else if(ema<17)U.uSteps.value=Math.min(maxSteps,U.uSteps.value+.25)};
 U.uCol.value=imgTex(L.img,img=>{
  // Stars: sharp local peaks in a finer copy of the photo, placed inside the gas at that spot.
  const W=H*img.width/img.height,gw=isTouch?192:384,gh=Math.max(8,Math.round(gw*img.height/img.width)),cell=W/gw,n=gw*gh;U.uWH.value.set(W,H);
  const sw=256,sh=Math.round(sw*img.height/img.width),P=pixels(img,sw,sh),mean=blur(P.lum,sw,sh,2),found=[];
  for(let j=1;j<sh-1;j++)for(let i=1;i<sw-1;i++){const k=j*sw+i,v=P.lum[k];if(v<.5||v-mean[k]<.16)continue;let peak=true;
   for(let dy=-1;dy<=1&&peak;dy++)for(let dx=-1;dx<=1;dx++)if((dx||dy)&&P.lum[k+dy*sw+dx]>v){peak=false;break}if(peak)found.push([v-mean[k],i,j,k])}
  found.sort((a,c)=>c[0]-a[0]);const NS=Math.min(found.length,isTouch?220:500),sp=new Float32Array(NS*3),sc=new Float32Array(NS*3),ss=new Float32Array(NS);
  // A starless copy of the photo colors the gas (stars are drawn as real points, so they don't smear into the gas).
  const TW=isTouch?512:1024,TH=Math.round(TW*img.height/img.width),cv=document.createElement('canvas');cv.width=TW;cv.height=TH;const x2=cv.getContext('2d');x2.drawImage(img,0,0,TW,TH);
  const ch=c=>blur(P.rgb.filter((_,q)=>q%3===c),sw,sh,3),mr=ch(0),mg=ch(1),mb=ch(2),f2=TW/sw;
  for(const[ct,i,j,o]of found.slice(0,NS*2)){const rad=f2*(1.6+ct*5),gr=x2.createRadialGradient((i+.5)*f2,(j+.5)*f2,0,(i+.5)*f2,(j+.5)*f2,rad),cs=`${mr[o]*255|0},${mg[o]*255|0},${mb[o]*255|0}`;
   gr.addColorStop(0,`rgba(${cs},1)`);gr.addColorStop(.6,`rgba(${cs},.9)`);gr.addColorStop(1,`rgba(${cs},0)`);x2.fillStyle=gr;x2.fillRect((i+.5)*f2-rad,(j+.5)*f2-rad,rad*2,rad*2)}
  U.uCol.value=new T.CanvasTexture(cv);texW=TW;
  // The gas field comes from the starless photo, so stars don't turn into lumps of dense gas.
  const {lum}=pixels(cv,gw,gh),b=blur(lum,gw,gh,1),bb=blur(lum,gw,gh,Math.round(gw/40));
  const lit=[];for(let i=0;i<n;i++)if(b[i]>.04)lit.push(b[i]);lit.sort((x,y)=>x-y);
  const thr=lit.length?lit[(lit.length*.55)|0]:.2,top=lit.length?lit[(lit.length*.97)|0]:1,m=new Uint8Array(n);for(let i=0;i<n;i++)m[i]=b[i]>thr?1:0;
  const dist=blur(distT(m,gw,gh),gw,gh,1);
  const ph=[r()*6.28,r()*6.28,r()*6.28],bend=(u,v)=>H*.08*(Math.sin(u*3.1+ph[0])*.6+Math.sin(v*2.3+ph[1])*.5+Math.sin((u+v)*4.7+ph[2])*.25);
  // Slab: centre depth and half-thickness of the gas at each cell.
  const zc=new Float32Array(n),hd=new Float32Array(n);let z0=1e9,z1=-1e9;
  for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const k=j*gw+i;
   if(m[k]){zc[k]=bend(i/gw,j/gh);hd[k]=Math.max(H*.06,(Math.min(dist[k],24)*2.2+3)*cell)}
   else{zc[k]=bend(i/gw,j/gh)-H*.14-Math.max(0,1-bb[k]/thr)*H*.16;hd[k]=H*.08}
  }
  // Smooth depth and thickness so neighbouring gas joins up: a sudden jump in depth opened see-through gaps (dark
  // crescents) when viewed slightly off-axis.
  const zs=blur(zc,gw,gh,Math.max(2,Math.round(gw/40))),hs=blur(hd,gw,gh,Math.max(1,Math.round(gw/90)));zc.set(zs);hd.set(hs);
  for(let k=0;k<n;k++)if(bb[k]>.02){z0=Math.min(z0,zc[k]-hd[k]);z1=Math.max(z1,zc[k]+hd[k])}
  // Shell / blob: centre and radius of the lit region.
  let cx=0,cy=0,cw=0;for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const k=b[j*gw+i];if(k>thr){cx+=i*k;cy+=j*k;cw+=k}}cx=cw?cx/cw:gw/2;cy=cw?cy/cw:gh/2;
  let Rs=0;for(let j=0;j<gh;j++)for(let i=0;i<gw;i++)if(b[j*gw+i]>thr*.5)Rs=Math.max(Rs,Math.hypot(i-cx,j-cy));Rs=Math.max(Rs*1.03,4)*cell;
  U.uFL.value=Math.log2(TW/gw);U.uC.value.set((cx/gw-.5)*W,(.5-cy/gh)*H);U.uR.value=Rs;
  if(mode){z0=-Rs*1.15;z1=Rs*1.15}
  z0-=cell*2;z1+=cell*2;U.uZ0.value=z0;U.uZ1.value=z1;
  const fd=new Uint8Array(n*4);
  for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const k=j*gw+i,o=((gh-1-j)*gw+i)*4;
   fd[o]=bb[k]<.02?0:Math.min(255,Math.pow(Math.max(b[k],bb[k]*.45)/top,.85)*255);fd[o+1]=Math.min(255,hd[k]/(z1-z0)*255);fd[o+2]=Math.max(0,Math.min(255,(zc[k]-z0)/(z1-z0)*255))}
  const ft=new T.DataTexture(fd,gw,gh,T.RGBAFormat);ft.magFilter=T.LinearFilter;ft.minFilter=T.LinearMipmapLinearFilter;ft.generateMipmaps=true;ft.needsUpdate=true;U.uField.value=ft;
  // The box must hold the whole frustum-warped volume: x,y spread out with depth behind the photo plane.
  const g=(E-z0)/E,cxw=mode?Math.abs(U.uC.value.x)+Rs*1.2*g:W*.5*g,cyw=mode?Math.abs(U.uC.value.y)+Rs*1.2*g:H*.5*g;
  U.uLo.value.set(-cxw,-cyw,z0);U.uHi.value.set(cxw,cyw,z1);box.scale.set(cxw*2,cyw*2,z1-z0);box.position.set(0,0,(z0+z1)/2);U.uBS.value.copy(box.scale);U.uBO.value.copy(box.position);
  for(let k=0;k<NS;k++){const[ct,i,j,o]=found[k],gi=Math.min(gw-1,(i*gw/sw)|0),gj=Math.min(gh-1,(j*gh/sh)|0),c=gj*gw+gi;
   let z;if(mode){const dx=(i/sw-.5)*W-U.uC.value.x,dy=(.5-j/sh)*H-U.uC.value.y,q=Math.min(1,Math.hypot(dx,dy)/Rs),zs=Math.sqrt(1-q*q)*Rs;z=mode===1?(r()<.5?zs:-zs):(r()*2-1)*zs}else z=zc[c]+(r()*2-1)*hd[c]*.8;
   const q=(E-z)/E;sp[k*3]=(i/sw-.5)*W*q;sp[k*3+1]=(.5-j/sh)*H*q;sp[k*3+2]=z;
   const mx=Math.max(P.rgb[o*3],P.rgb[o*3+1],P.rgb[o*3+2],.01),gg=Math.min(1,.3+ct*1.6);for(let c2=0;c2<3;c2++)sc[k*3+c2]=(P.rgb[o*3+c2]/mx*.6+.4)*gg;ss[k]=cell*(.5+ct*1.5)}
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(sp,3));sg.setAttribute('ac',new T.BufferAttribute(sc,3));sg.setAttribute('sz',new T.BufferAttribute(ss,1));
  const su={uScale:{value:600},uMin:{value:1.6*PR},uA:{value:1}},stars=new T.Points(sg,new T.ShaderMaterial({uniforms:su,vertexShader:starVS,fragmentShader:starFS,transparent:true,depthWrite:false,blending:ADD}));
  stars.frustumCulled=false;stars.renderOrder=2;stars.onBeforeRender=(rr,s2,cam)=>{su.uScale.value=rr.getDrawingBufferSize(v2s).y/(2*Math.tan(cam.fov*Math.PI/360))};grp.add(stars);
  U.uA.value=1;box.visible=true});
 return mode?H*1.25:H*.86}
export {nebulaVolume};
