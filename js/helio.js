// The heliopause: where the Sun's wind gives way to the gas between the stars. Voyager 1 crossed it at 121.6 AU in
// August 2012 and Voyager 2 at 119 AU in November 2018. Drawn in Sol as a faint bubble at 120 AU (on the game's
// 270 * sqrt(AU) distance scale) that glows as you near it; crossing it says so. Its real shape is blunter at the front
// and trails behind like a comet; here it is a simple sphere.
import {$,ADD,T} from './core.js';
import {S} from './state.js';
import {ship} from './ship.js';
import {toGame} from './solar.js';

const R=toGame(120,0,0).length();
const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:ADD,side:T.DoubleSide,uniforms:{uA:{value:0},uN:{value:0}},
 vertexShader:'varying vec3 vN,vV,vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=cameraPosition-w.xyz;vP=position;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:'uniform float uA,uN;varying vec3 vN,vV,vP;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));float b=.6+.4*sin(vP.y*.012+sin(vP.x*.007)*2.)*sin(vP.z*.009);'+
  'float a=uA*(.04*b+.5*pow(f,3.))+uN*.35*b*b;gl_FragColor=vec4(vec3(.35,.7,1.)*a,1.);}'});
let mesh=null,root=null,side=0,tm=0,lastD=0;
function say(t){const x=$('scanT');if(!x)return;x.textContent=t;x.classList.add('on');clearTimeout(tm);tm=setTimeout(()=>x.classList.remove('on'),7000)}
function tick(){requestAnimationFrame(tick);
 const sol=S.mode==='system'&&S.curSys&&S.curSys.sol&&S.sysRoot;
 if(!sol){side=0;return}
 if(root!==S.sysRoot){root=S.sysRoot;mesh=new T.Mesh(new T.SphereGeometry(R,96,64),mat);mesh.renderOrder=-1;mesh.frustumCulled=false;root.add(mesh);side=0}
 const d=ship.position.length(),near=Math.max(0,1-Math.abs(d-R)/(R*.12));mat.uniforms.uA.value=Math.max(near,d>R?.35:0);mat.uniforms.uN.value=near*near; // the wall itself shows only up close
 // A big jump in one frame is an arrival or teleport (entering Sol starts the ship out in galaxy coordinates), not a crossing.
 const s=d>R?1:-1,jump=Math.abs(d-lastD)>R*.3;lastD=d;if(side&&s!==side&&!S.trans&&!jump){if(s>0)S.helioOut=true;say(s>0?'You crossed the heliopause, about 120 AU out: the Sun\'s wind ends and interstellar space begins. Voyager 1 did this in 2012.':'Back inside the heliopause, in the bubble of the Sun\'s wind.')}side=s}
requestAnimationFrame(tick);
export {R as helioR};
