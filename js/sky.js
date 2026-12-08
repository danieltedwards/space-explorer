// Background sky that follows the camera: distant stars, other galaxies, the galactic band.
import {ADD,T,V3,gauss,hash,rng} from './core.js';
import {GAL,starCol} from './catalog.js';
import {haze} from './textures.js';
import {scene} from './renderer.js';
import {pointsGeo,starMat} from './shaders.js';
import {panoPath,tex,thumbTex} from './credits.js';

// ===== Sky (follows camera) =====
const sky=new T.Group();scene.add(sky);const SKY=14000;
{const n=2600,p=new Float32Array(n*3),c=new Float32Array(n*3),z=new Float32Array(n),r=rng(5);for(let i=0;i<n;i++){const u=r()*2-1,a=r()*6.283,s=Math.sqrt(1-u*u);p.set([Math.cos(a)*s*SKY,u*SKY,Math.sin(a)*s*SKY],i*3);const b=.45+r()*.55;c.set([b*.85,b*.9,b],i*3);z[i]=1+r()*1.5}
 sky.add(new T.Points(pointsGeo(p,c,z),starMat(1,3.4,0,SKY)))}
let skyBand=null;const skyGals=new T.Group();sky.add(skyGals);
// Galactic frame in world space (same as the Milky Way miniature): l=0 points from the Sun to the galactic center (-x),
// l=90 is +z, the north galactic pole is +y.
const galDir=(l,b)=>{l*=Math.PI/180;b*=Math.PI/180;return new V3(-Math.cos(b)*Math.cos(l),Math.sin(b),Math.cos(b)*Math.sin(l))};
// Real position of a galaxy relative to the Milky Way, from its sky position and distance.
const rp=g=>g.dist?galDir(g.l,g.b).multiplyScalar(g.dist):new V3();
function buildSky(cur){while(skyGals.children.length){const s=skyGals.children[0];s.material.dispose();skyGals.remove(s)}
 for(const g of GAL){if(g===cur)continue;const v=rp(g).sub(rp(cur)),d=v.length(),ang=g.dia/d,sc=Math.min(SKY*.7,Math.max(SKY*.014,ang*SKY*1.4));
  const m=new T.SpriteMaterial({map:g.img?thumbTex(g.img):haze(g),transparent:true,opacity:Math.min(.95,(g.img?.6:.45)+ang*4),blending:ADD,depthWrite:false});m.rotation=g.img?0:(hash(g.id)%628)/100;const s=new T.Sprite(m);s.position.copy(v.normalize().multiplyScalar(SKY*.9));s.scale.set(sc,sc,1);skyGals.add(s)}
 if(skyBand){sky.remove(skyBand);skyBand.geometry.dispose()}
 const n=7000,p=new Float32Array(n*3),c=new Float32Array(n*3),z=new Float32Array(n),r=rng(hash(cur.id)+21);
 for(let i=0;i<n;i++){const a=r()*6.283,lat=gauss(r)*(cur.kind==='irregular'?.35:.09),cl=Math.cos(lat);p.set([Math.cos(a)*cl*SKY*.95,Math.sin(lat)*SKY*.95,Math.sin(a)*cl*SKY*.95],i*3);const k=starCol(cur,r,r());c.set(k.map(v=>v*1.1),i*3);z[i]=.7+r()*1.2}
 skyBand=new T.Points(pointsGeo(p,c,z),starMat(.7,2.4,0,SKY*.95));skyBand.rotation.set(.5,.2,.3);sky.add(skyBand)}
// Real Milky Way sky (ESO/S. Brunier panorama, galactic coordinates), shown inside star systems of our galaxy.
// The texture is mapped by direction in the shader, so the galactic center in the photo lines up with Sagittarius A* on the map.
let pano=null;
function panoMesh(){if(pano)return pano;const t=tex(panoPath);t.generateMipmaps=false;t.minFilter=T.LinearFilter;
 pano=new T.Mesh(new T.SphereGeometry(SKY*.97,48,24),new T.ShaderMaterial({uniforms:{map:{value:t},uB:{value:.85}},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D map;uniform float uB;varying vec3 vD;void main(){vec3 d=normalize(vD);float l=atan(d.z,-d.x),b=asin(clamp(d.y,-1.,1.));
   vec2 uv=vec2(fract(.5-l/6.2831853),.5+b/3.1415927);gl_FragColor=vec4(texture2D(map,uv).rgb*uB,1.);}`}));
 pano.renderOrder=-1;pano.visible=false;sky.add(pano);return pano}
// Inside a star system: the real panorama in the Milky Way, a generated star band elsewhere. In galaxy view, neither.
function setSkyMode(sys,cur){const mw=sys&&cur.id==='mw';skyBand.visible=sys&&!mw;if(mw||pano)panoMesh().visible=mw}
const panoTex=()=>panoMesh().material.uniforms.map.value;
export {buildSky,galDir,panoTex,rp,setSkyMode,sky,skyBand,skyGals};
