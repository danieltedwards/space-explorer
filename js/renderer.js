// Renderer, camera, bloom, environment map and lights.
import {$,T,ctex,isTouch} from './core.js';
import {prCap} from './gfx.js';

// ===== Renderer, bloom, environment =====
const cv=$('c'),ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
const PR=Math.min(devicePixelRatio,prCap());ren.setPixelRatio(PR);
const scene=new T.Scene();scene.background=new T.Color(0x02040a);
const cam=new T.PerspectiveCamera(62,1,.04,40000);scene.add(cam);
let composer=null,bloom=null;
try{const rt=ren.capabilities.isWebGL2&&T.WebGLMultisampleRenderTarget?new T.WebGLMultisampleRenderTarget(innerWidth*PR,innerHeight*PR,{format:T.RGBAFormat}):undefined;composer=new T.EffectComposer(ren,rt);composer.addPass(new T.RenderPass(scene,cam));bloom=new T.UnrealBloomPass(new T.Vector2(256,256),.8,.45,.45);composer.addPass(bloom)}catch(e){composer=null}
const envTex=ctex(512,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2a3b5e');g.addColorStop(.48,'#0c1426');g.addColorStop(.52,'#141a2a');g.addColorStop(1,'#030409');x.fillStyle=g;x.fillRect(0,0,w,h);
 const b=(cx,cy,rad,col)=>{const q=x.createRadialGradient(cx,cy,0,cx,cy,rad);q.addColorStop(0,col);q.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=q;x.fillRect(0,0,w,h)};
 b(120,70,90,'rgba(255,240,220,.9)');b(380,120,160,'rgba(120,170,255,.35)');b(260,128,220,'rgba(255,200,150,.18)')});
envTex.mapping=T.EquirectangularReflectionMapping;
const pmrem=new T.PMREMGenerator(ren),envMap=pmrem.fromEquirectangular(envTex).texture;
const amb=new T.AmbientLight(0x8a98b4,.95),key=new T.DirectionalLight(0xfff2e0,1.7),sunLight=new T.PointLight(0xffffff,2.3,0,1);
key.position.set(-3,4,-2);scene.add(amb,key,sunLight);
export {PR,bloom,cam,composer,cv,envMap,key,ren,scene,sunLight};
