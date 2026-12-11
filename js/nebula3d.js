// Fly-through nebulae: one shared system that turns a real telescope photo into a volume you can fly around and into.
// From far away and head-on you see the photo itself (a plane). As you get close or move off-axis it crossfades into a
// cloud of soft gas particles and embedded stars built from the same photo:
//  - color comes from the photo's pixels;
//  - depth comes from structure: bright, connected features (pillars, cliffs, filaments) are given a rounded thickness
//    from their width (a distance transform), so a pillar becomes a column, while the fainter background glow sits
//    further back as a thin far wall;
//  - planetary nebulae and supernova remnants ('shell' / 'crab') are wrapped onto a 3D shell or blob instead.
// Particle energy is matched to the photo, so the head-on view of the volume looks like the picture.
// Budgets and size caps are lower on phones; the volume isn't drawn at all while the photo fully covers it.
import {ADD,T,isTouch} from './core.js';
import {PR} from './renderer.js';
import {imgTex} from './credits.js';

// Gas: each sprite shows the patch of the (starless) photo under it, so head-on the overlapping sprites rebuild the full
// picture at full detail, while from any other angle the patches sit at different depths and the cloud has thickness.
const gasVS=`attribute vec2 ap;attribute float sz,ae;uniform float uScale,uMax,uA;uniform vec2 uWH;varying vec2 vP,vS;varying float vA;
void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float z=-mv.z,px=sz*uScale/max(z,.001);
 vA=uA*ae*smoothstep(sz*.35,sz*1.4,z);vP=ap;vS=sz/uWH;gl_PointSize=clamp(px,1.,uMax);gl_Position=projectionMatrix*mv;}`;
// Blending is emission + absorption (ONE, ONE_MINUS_SRC_ALPHA): each sprite glows and also dims what is behind it a
// little. Head-on that is close to plain adding, but looking through a lot of gas it settles to the gas color instead of
// piling up into white, and the clouds hide the stars behind them.
const gasFS=`uniform sampler2D map;uniform float uK;varying vec2 vP,vS;varying float vA;void main(){vec2 p=gl_PointCoord*2.-1.;float a=exp(-dot(p,p)*3.)*vA;if(a<.002)discard;
 gl_FragColor=vec4(texture2D(map,vP+vec2(p.x,-p.y)*.5*vS).rgb*a*(1.+uK*.45),a*uK);}`;
const starVS=`attribute vec3 ac;attribute float sz;uniform float uScale,uMin,uA;varying vec3 vC;varying float vA;
void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float z=-mv.z,px=sz*uScale/max(z,.001);
 vA=uA*smoothstep(1.,6.,z);vC=ac;gl_PointSize=clamp(px,uMin,uMin*7.);gl_Position=projectionMatrix*mv;}`;
const starFS=`varying vec3 vC;varying float vA;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p),a=(exp(-d*14.)+.12*exp(-d*3.))*vA;if(a<.004)discard;gl_FragColor=vec4(vC*a,1.);}`;
const planeVS=`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const planeFS=`uniform sampler2D map;uniform float uB;varying vec2 vU;void main(){gl_FragColor=vec4(texture2D(map,vU).rgb*uB,1.);}`;

const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const v2s=new T.Vector2(),camL=new T.Vector3(),camF=new T.Vector3(),gq=new T.Quaternion();

// Pixels of an image drawn at w x h, as rgb floats and luminance.
function pixels(img,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(img,0,0,w,h);
 const d=x.getImageData(0,0,w,h).data,rgb=new Float32Array(w*h*3),lum=new Float32Array(w*h);
 for(let i=0;i<w*h;i++){const R=d[i*4]/255,G=d[i*4+1]/255,B=d[i*4+2]/255;rgb[i*3]=R;rgb[i*3+1]=G;rgb[i*3+2]=B;lum[i]=.3*R+.55*G+.15*B}return{rgb,lum}}
// Separable box blur, radius k, run twice (close to a gaussian).
function blur(a,w,h,k){let s=a,t=new Float32Array(w*h);
 for(let pass=0;pass<2;pass++){const o=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0,n=0;for(let d=-k;d<=k;d++){const xx=x+d;if(xx>=0&&xx<w){v+=s[y*w+xx];n++}}t[y*w+x]=v/n}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0,n=0;for(let d=-k;d<=k;d++){const yy=y+d;if(yy>=0&&yy<h){v+=t[yy*w+x];n++}}o[y*w+x]=v/n}
  s=o}return s}
// Chamfer distance transform: for each cell inside the mask, its distance (in cells) to the nearest cell outside.
function distT(m,w,h){const d=new Float32Array(w*h),I=1e9,g=(x,y)=>x<0||y<0||x>=w||y>=h?0:d[y*w+x];
 for(let i=0;i<w*h;i++)d[i]=m[i]?I:0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(d[i])d[i]=Math.min(d[i],g(x-1,y)+1,g(x,y-1)+1,g(x-1,y-1)+1.414,g(x+1,y-1)+1.414)}
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(d[i])d[i]=Math.min(d[i],g(x+1,y)+1,g(x,y+1)+1,g(x+1,y+1)+1.414,g(x-1,y+1)+1.414)}
 return d}

// grp: landmark group. L: landmark (L.img photo key, L.neb shape hint). H: height of the photo in world units. r: seeded random.
function nebula3D(grp,L,H,r){
 // E: the point the volume is built to be seen from (the arrival view); from there every particle lines up with the photo.
 const mode=L.neb==='shell'?'shell':L.neb==='crab'?'blob':'slab',E=H*.72;
 const planeU={map:{value:null},uB:{value:.8}},gasU={uK:{value:1},map:{value:null},uWH:{value:new T.Vector2(H,H)},uScale:{value:600},uMax:{value:(isTouch?110:220)*PR},uA:{value:0}},starU={uScale:{value:600},uMin:{value:1.6*PR},uA:{value:0}};
 const plane=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms:planeU,vertexShader:planeVS,fragmentShader:planeFS,transparent:true,depthWrite:false,blending:ADD,side:T.DoubleSide}));
 plane.scale.set(H,H,1);plane.frustumCulled=false;grp.add(plane);
 const vol=new T.Group();vol.visible=false;grp.add(vol);let W=H;
 // Every frame: work out where the camera is relative to the photo, and crossfade photo <-> volume.
 plane.onBeforeRender=(rr,sc,cam)=>{camL.copy(cam.position);grp.worldToLocal(camL);
  const d=camL.length()||1,f=camL.z/d,far=sstep(.5*H,.78*H,d),front=sstep(.62,.9,f),inside=Math.abs(camL.x)<W*.5&&Math.abs(camL.y)<H*.5&&Math.abs(camL.z)<H*.3;
  let p=inside?0:far*front;planeU.uB.value=.8*p;
  // Thick gas saturates by itself (see gasFS); only a slab seen edge-on gets a mild extra dimming.
  camF.set(0,0,-1).applyQuaternion(cam.quaternion).applyQuaternion(grp.getWorldQuaternion(gq).conjugate());
  const af=Math.abs(inside?camF.z:f),a=(1-p)*(mode==='slab'?.7+.3*af:1);
  gasU.uA.value=a;starU.uA.value=a;vol.visible=a>.01;
  gasU.uScale.value=starU.uScale.value=rr.getDrawingBufferSize(v2s).y/(2*Math.tan(cam.fov*Math.PI/360))};
 planeU.map.value=imgTex(L.img,img=>{
  W=H*img.width/img.height;plane.scale.set(W,H,1);
  const gw=isTouch?96:128,gh=Math.max(8,Math.round(gw*img.height/img.width)),cell=W/gw,n=gw*gh;
  const {rgb,lum}=pixels(img,gw,gh),b=blur(lum,gw,gh,1);
  // Structure mask: brighter than most of the lit part of the photo.
  const lit=[];for(let i=0;i<n;i++)if(b[i]>.04)lit.push(b[i]);lit.sort((x,y)=>x-y);
  const thr=lit.length?lit[(lit.length*.55)|0]:.2,m=new Uint8Array(n);for(let i=0;i<n;i++)m[i]=b[i]>thr?1:0;
  const dist=blur(distT(m,gw,gh),gw,gh,1);
  // A gentle bend so the whole formation isn't on one flat sheet.
  const ph=[r()*6.28,r()*6.28,r()*6.28],bend=(u,v)=>H*.1*(Math.sin(u*3.1+ph[0])*.6+Math.sin(v*2.3+ph[1])*.5+Math.sin((u+v)*4.7+ph[2])*.25);
  // Shell/blob: centre and radius of the lit region.
  let cx=0,cy=0,cw=0;for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){const k=b[j*gw+i];if(k>thr){cx+=i*k;cy+=j*k;cw+=k}}cx=cw?cx/cw:gw/2;cy=cw?cy/cw:gh/2;
  let Rs=0;for(let j=0;j<gh;j++)for(let i=0;i<gw;i++)if(b[j*gw+i]>thr*.5)Rs=Math.max(Rs,Math.hypot(i-cx,j-cy));Rs=Math.max(Rs*1.03,4);
  // Depth of one sample at cell i,j.
  const depth=(i,j)=>{const k=j*gw+i,u=i/gw,v=j/gh,jit=(r()-.5)*cell*2;
   if(mode!=='slab'){const q=Math.hypot(i-cx,j-cy)/Rs;if(q>=1)return jit;const zs=Math.sqrt(1-q*q)*Rs*cell*.85;
    return mode==='shell'?(r()<.5?zs:-zs)*(.88+r()*.12)+jit:(r()*2-1)*zs+jit}
   const z0=bend(u,v);
   if(m[k]){const hd=(Math.min(dist[k],10)*2.4+.8)*cell;return z0+(r()*2-1)*hd}
   // Background glow: dimmer is further back, in a thin layer.
   return z0-H*.16-(1-b[k]/thr)*H*.18+(r()-.5)*H*.14};
  // Stars: sharp local peaks in a finer copy of the photo, placed inside the volume at that spot.
  const sw=256,sh=Math.round(sw*img.height/img.width),P=pixels(img,sw,sh),mean=blur(P.lum,sw,sh,2),found=[];
  for(let j=1;j<sh-1;j++)for(let i=1;i<sw-1;i++){const k=j*sw+i,v=P.lum[k];if(v<.5||v-mean[k]<.16)continue;let peak=true;
   for(let dy=-1;dy<=1&&peak;dy++)for(let dx=-1;dx<=1;dx++)if((dx||dy)&&P.lum[k+dy*sw+dx]>v){peak=false;break}if(peak)found.push([v-mean[k],i,j,k])}
  found.sort((a,c)=>c[0]-a[0]);const NS=Math.min(found.length,isTouch?220:500),sp=new Float32Array(NS*3),sc=new Float32Array(NS*3),ss=new Float32Array(NS);

  for(let k=0;k<NS;k++){const[ct,i,j,o]=found[k],gi=Math.min(gw-1,(i*gw/sw)|0),gj=Math.min(gh-1,(j*gh/sh)|0);
   const z=depth(gi,gj),q=(E-z)/E;sp[k*3]=(i/sw-.5)*W*q;sp[k*3+1]=(.5-j/sh)*H*q;sp[k*3+2]=z;
   const mx=Math.max(P.rgb[o*3],P.rgb[o*3+1],P.rgb[o*3+2],.01),g=Math.min(1,.3+ct*1.6);for(let c=0;c<3;c++)sc[k*3+c]=(P.rgb[o*3+c]/mx*.6+.4)*g;ss[k]=cell*(.5+ct*1.5)}
  // A starless copy of the photo for the gas (stars are drawn as real points at their own depth, so no ghost copies).
  const TW=isTouch?512:1024,TH=Math.round(TW*img.height/img.width),cv=document.createElement('canvas');cv.width=TW;cv.height=TH;const cx2=cv.getContext('2d');cx2.drawImage(img,0,0,TW,TH);
  const mr=blur(P.rgb.filter((_,q)=>q%3===0),sw,sh,3),mg=blur(P.rgb.filter((_,q)=>q%3===1),sw,sh,3),mb=blur(P.rgb.filter((_,q)=>q%3===2),sw,sh,3),f2=TW/sw;
  for(const[ct,i,j,o]of found.slice(0,NS*2)){const rad=f2*(1.6+ct*5),g=cx2.createRadialGradient((i+.5)*f2,(j+.5)*f2,0,(i+.5)*f2,(j+.5)*f2,rad),cs=`${mr[o]*255|0},${mg[o]*255|0},${mb[o]*255|0}`;
   g.addColorStop(0,`rgba(${cs},1)`);g.addColorStop(.6,`rgba(${cs},.9)`);g.addColorStop(1,`rgba(${cs},0)`);cx2.fillStyle=g;cx2.fillRect((i+.5)*f2-rad,(j+.5)*f2-rad,rad*2,rad*2)}
  const st=new T.CanvasTexture(cv);gasU.map.value=st;
  // Gas: one sprite per cell of a regular lattice over the lit part of the photo (sized to the budget), wide enough to
  // overlap ~5 neighbours each way, so head-on the weights sum to an even 1 and the result is the photo without blotches.
  const N=isTouch?4500:13000;let nl=0;for(let i=0;i<n;i++)if(b[i]>.025)nl++;
  const G=Math.max(24,Math.round(gw*Math.sqrt(N/Math.max(1,nl)))),G2=Math.round(G*gh/gw),c2=W/G,M=G*G2,uB=.8;
  const pos=new Float32Array(M*3),ap=new Float32Array(M*2),ae=new Float32Array(M),sz=new Float32Array(M);let k=0;
  for(let j2=0;j2<G2;j2++)for(let i2=0;i2<G;i2++){const i=Math.min(gw-1,(i2*gw/G)|0),j=Math.min(gh-1,(j2*gh/G2)|0);if(b[j*gw+i]<=.025||k>=N*1.2)continue;
   const u=(i2+.5+(r()-.5)*.3)/G,v=(j2+.5+(r()-.5)*.3)/G2,z=depth(i,j),q=(E-z)/E,s=c2*(isTouch?5:6)*(.92+r()*.16);
   pos[k*3]=(u-.5)*W*q;pos[k*3+1]=(.5-v)*H*q;pos[k*3+2]=z;ap[k*2]=u;ap[k*2+1]=1-v;ae[k]=c2*c2*uB*4/(.995*s*s);sz[k]=s*q;k++}
  const gg=new T.BufferGeometry();gg.setAttribute('position',new T.BufferAttribute(pos.subarray(0,k*3),3));gg.setAttribute('ap',new T.BufferAttribute(ap.subarray(0,k*2),2));gg.setAttribute('ae',new T.BufferAttribute(ae.subarray(0,k),1));gg.setAttribute('sz',new T.BufferAttribute(sz.subarray(0,k),1));
  const gas=new T.Points(gg,new T.ShaderMaterial({uniforms:gasU,vertexShader:gasVS,fragmentShader:gasFS,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));gas.frustumCulled=false;vol.add(gas);
  gasU.uWH.value.set(W,H);
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(sp,3));sg.setAttribute('ac',new T.BufferAttribute(sc,3));sg.setAttribute('sz',new T.BufferAttribute(ss,1));
  const stars=new T.Points(sg,new T.ShaderMaterial({uniforms:starU,vertexShader:starVS,fragmentShader:starFS,transparent:true,depthWrite:false,blending:ADD}));stars.frustumCulled=false;stars.renderOrder=1;vol.add(stars)});
 return plane}
export {nebula3D,pixels,blur,distT,starVS,starFS};
