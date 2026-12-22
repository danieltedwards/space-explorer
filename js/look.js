// Look around: hold the right mouse button and drag to swing the camera around the ship (on a trackpad: hold Alt,
// click and drag). Let go and it eases back behind the ship. Flying is untouched:
// the ship keeps its course, and mouse steering pauses while you look.
// Phones: put two fingers down on the same half of the screen and drag them together. (One thumb on each half is still
// steer + throttle.) The steering stick lets go while you look.
// Camera distance: pinch those two fingers (or Ctrl/Shift + scroll, or pinch on a trackpad) to bring the chase camera
// closer or farther. It stays where you leave it; double-tap with two fingers or press Ctrl/Shift + middle click to reset.
import {$,T} from './core.js';
import {tStick} from './input.js';
import {cv} from './renderer.js';
import {S} from './state.js';

let yaw=0,pitch=0,held=false,lx=0,ly=0,zoom=1,zt=1;const ZMIN=.45,ZMAX=4;
const setZ=v=>{zt=Math.max(ZMIN,Math.min(ZMAX,v))};const q=new T.Quaternion(),e=new T.Euler(),o=new T.Vector3(),inv=new T.Quaternion();
const busy=()=>!S.started||S.gOpen||S.mapOpen||document.body.classList.contains('photo');
function down(ev){const t=ev.target;if(!(t===cv||(t.closest&&t.closest('.bcn'))))return; // the 3D view or a floating name
 if(ev.pointerType==='touch'||busy()||!(ev.button===2||(ev.button===0&&ev.altKey)))return;held=true;S.looking=true;lx=ev.clientX;ly=ev.clientY;ev.preventDefault();ev.stopImmediatePropagation()}
addEventListener('pointerdown',down,{capture:true}); // pointer events: the floating names cancel mouse events
addEventListener('contextmenu',ev=>{const t=ev.target;if(S.started&&(t===cv||(t.closest&&t.closest('.bcn'))))ev.preventDefault()});
addEventListener('pointermove',ev=>{if(!held)return;const dx=ev.clientX-lx,dy=ev.clientY-ly;lx=ev.clientX;ly=ev.clientY;
 yaw=Math.max(-Math.PI,Math.min(Math.PI,yaw-dx*.006));pitch=Math.max(-1.3,Math.min(1.3,pitch-dy*.006))});
const up=()=>{if(held){held=false;S.looking=false}};
addEventListener('pointerup',ev=>{if(ev.pointerType!=='touch')up()});addEventListener('blur',up);
// Ctrl/Shift + wheel (a trackpad pinch arrives as Ctrl + wheel): camera distance. Caught before the throttle's wheel.
addEventListener('wheel',ev=>{const t=ev.target;if(!(ev.ctrlKey||ev.shiftKey)||busy()||!(t===cv||(t.closest&&t.closest('.bcn'))))return;
 ev.preventDefault();ev.stopImmediatePropagation();setZ(zt*Math.exp((ev.deltaY||ev.deltaX)*.002))},{capture:true,passive:false});
addEventListener('auxclick',ev=>{if(ev.button===1&&(ev.ctrlKey||ev.shiftKey)&&!busy())setZ(1)});
// ----- touch: two fingers on one half -----
const tz=$('touch'),T2={};let tLook=false,ax=0,ay=0,sp=0,lastLook=0;
const spread=()=>{const v=Object.values(T2);return v.length>1?Math.hypot(v[0].x-v[1].x,v[0].y-v[1].y):0};
const side=x=>x<innerWidth/2?'L':'R',mid=()=>{let x=0,y=0,n=0;for(const k in T2){x+=T2[k].x;y+=T2[k].y;n++}return[x/n,y/n]};
if(tz){
 tz.addEventListener('pointerdown',ev=>{if(busy())return;const s=side(ev.clientX);
  if(!tLook&&Object.values(T2).some(t=>t.s===s)){T2[ev.pointerId]={x:ev.clientX,y:ev.clientY,s};tLook=held=true;S.looking=true;[ax,ay]=mid();sp=spread();
   const now=performance.now();if(now-lastLook<500)setZ(1);lastLook=now; // two-finger double tap: reset the distance
   tStick.x=tStick.y=0;const kn=$('knob');if(kn)kn.style.display='none';ev.stopImmediatePropagation();return}
  T2[ev.pointerId]={x:ev.clientX,y:ev.clientY,s}},{capture:true});
 tz.addEventListener('pointermove',ev=>{const t=T2[ev.pointerId];if(!t)return;t.x=ev.clientX;t.y=ev.clientY;if(!tLook)return;
  const [x,y]=mid(),dx=x-ax,dy=y-ay;ax=x;ay=y;const s2=spread();if(sp>20&&s2>20)setZ(zt*sp/s2);sp=s2;yaw=Math.max(-Math.PI,Math.min(Math.PI,yaw-dx*.008));pitch=Math.max(-1.3,Math.min(1.3,pitch-dy*.008));
  tStick.x=tStick.y=0;ev.stopImmediatePropagation()},{capture:true});
 const tup=ev=>{if(!T2[ev.pointerId])return;delete T2[ev.pointerId];if(tLook){tLook=false;up()}};
 tz.addEventListener('pointerup',tup,{capture:true});tz.addEventListener('pointercancel',tup,{capture:true})}
// Alt+click would also toggle steering: swallow that click
cv.addEventListener('click',ev=>{if(ev.altKey)ev.stopImmediatePropagation()},{capture:true});
let last=performance.now();
// Called by the main loop after the chase camera is placed: orbit it around the ship by the look angles.
S.lookCam=(cam,ship)=>{const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;
 zoom+=(zt-zoom)*(1-Math.exp(-dt*8));if(Math.abs(zoom-1)>1e-3&&!busy())cam.position.sub(ship.position).multiplyScalar(zoom).add(ship.position);
 S.camZoom=zoom;
 if(!held){const k=1-Math.exp(-dt*4);yaw-=yaw*k;pitch-=pitch*k;if(Math.abs(yaw)<1e-4&&Math.abs(pitch)<1e-4){yaw=pitch=0;return}}
 if(busy()){yaw=pitch=0;return}
 q.setFromEuler(e.set(pitch,yaw,0,'YXZ'));inv.copy(cam.quaternion).invert();
 o.copy(cam.position).sub(ship.position).applyQuaternion(inv).applyQuaternion(q).applyQuaternion(cam.quaternion);
 cam.position.copy(ship.position).add(o);cam.quaternion.multiply(q)};
