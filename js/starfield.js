// The Milky Way's ordinary stars around the ship. The real catalogued systems (near-stars.js) are not spread like real
// stars: they are where planet hunters have pointed telescopes, a ball around the Sun plus the Kepler telescope's narrow
// cone toward Cygnus. So flight draws a catalogued system only once the ship is close to it (sysRanges in galaxy.js), and
// this field supplies the background: anonymous points thinned with height above the disk and distance from the center
// like the real galaxy's stars. They are scenery, like the galaxy's glow: nothing here can be named, targeted or visited.
//
// The field is a square tile centered on the camera that wraps as it moves, so it never runs out and costs the same
// everywhere. Heights are absolute, so the stars form the disk's band; the tile's edge fades out in every direction.
import {T,gauss,isTouch,rng} from './core.js';
import {PR} from './renderer.js';

const TILE=4; // kpc across
function starField(kpc){const n=isTouch?16000:30000,r=rng(4711),p=new Float32Array(n*3),c=new Float32Array(n*3),q=new Float32Array(n*2);
 for(let i=0;i<n;i++){
  // scale heights: thin disk about 0.25 kpc, thick disk about 0.8 kpc
  const h=r()<.82?.25:.8,y=-Math.log(1-r()*.995)*h*(r()<.5?-1:1);p.set([r(),y*kpc,r()],i*3);
  const u=r(),k=u<.14?[1,.66,.42]:u<.42?[1,.83,.62]:u<.78?[1,.95,.86]:u<.94?[.88,.93,1]:[.66,.79,1];c.set(k,i*3);
  // q: how luminous (few are bright), and the threshold that thins the disk outward
  q[i*2]=Math.pow(r(),5);q[i*2+1]=r()}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('ac',new T.BufferAttribute(c,3));g.setAttribute('q',new T.BufferAttribute(q,2));
 const m=new T.ShaderMaterial({uniforms:{uCam:{value:new T.Vector3()},uL:{value:TILE*kpc},uKpc:{value:kpc},uPR:{value:PR}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute vec3 ac;attribute vec2 q;uniform vec3 uCam;uniform float uL,uKpc,uPR;varying vec3 vC;
  void main(){vec3 w=position;w.xz=uCam.xz+(fract(position.xz-uCam.xz/uL)-.5)*uL;
   float R=length(w.xz)/uKpc,d=distance(w,uCam)/(uL*.5),dens=min(1.,exp((5.-R)/5.))*smoothstep(17.,14.,R);
   float a=(1.-smoothstep(.5,1.,d))*smoothstep(0.,.02,dens-q.y);
   // nearer and more luminous stars are brighter and a little bigger
   float b=clamp((.15+q.x)*.3/(d*d+.03),.16,1.);
   vC=ac*a*b;gl_PointSize=(1.5+2.6*b)*uPR;gl_Position=a>.004?projectionMatrix*viewMatrix*vec4(w,1.):vec4(0.,0.,2.,1.);}`,
  fragmentShader:`varying vec3 vC;void main(){float r=length(gl_PointCoord*2.-1.);float f=exp(-r*r*5.)*(1.-smoothstep(.8,1.,r));if(f<.01)discard;gl_FragColor=vec4(vC*f,1.);}`});
 const s=new T.Points(g,m);s.frustumCulled=false;s.onBeforeRender=(_,__,cam)=>m.uniforms.uCam.value.copy(cam.position);return s}
export {starField};
