// Look around: hold the right mouse button and drag to swing the camera around the ship (on a trackpad: hold Alt,
// click and drag). Let go and it eases back behind the ship. Flying is untouched:
// the ship keeps its course, and mouse steering pauses while you look.
import {T} from './core.js';
import {cv} from './renderer.js';
import {S} from './state.js';

let yaw=0,pitch=0,held=false,lx=0,ly=0;const q=new T.Quaternion(),e=new T.Euler(),o=new T.Vector3(),inv=new T.Quaternion();
const busy=()=>!S.started||S.gOpen||S.mapOpen||document.body.classList.contains('photo');
function down(ev){const t=ev.target;if(!(t===cv||(t.closest&&t.closest('.bcn'))))return; // the 3D view or a floating name
 if(ev.pointerType==='touch'||busy()||!(ev.button===2||(ev.button===0&&ev.altKey)))return;held=true;S.looking=true;lx=ev.clientX;ly=ev.clientY;ev.preventDefault();ev.stopImmediatePropagation()}
addEventListener('pointerdown',down,{capture:true}); // pointer events: the floating names cancel mouse events
addEventListener('contextmenu',ev=>{const t=ev.target;if(S.started&&(t===cv||(t.closest&&t.closest('.bcn'))))ev.preventDefault()});
addEventListener('pointermove',ev=>{if(!held)return;const dx=ev.clientX-lx,dy=ev.clientY-ly;lx=ev.clientX;ly=ev.clientY;
 yaw=Math.max(-Math.PI,Math.min(Math.PI,yaw-dx*.006));pitch=Math.max(-1.3,Math.min(1.3,pitch-dy*.006))});
const up=()=>{if(held){held=false;S.looking=false}};
addEventListener('pointerup',up);addEventListener('blur',up);
// Alt+click would also toggle steering: swallow that click
cv.addEventListener('click',ev=>{if(ev.altKey)ev.stopImmediatePropagation()},{capture:true});
let last=performance.now();
// Called by the main loop after the chase camera is placed: orbit it around the ship by the look angles.
S.lookCam=(cam,ship)=>{const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;
 if(!held){const k=1-Math.exp(-dt*4);yaw-=yaw*k;pitch-=pitch*k;if(Math.abs(yaw)<1e-4&&Math.abs(pitch)<1e-4){yaw=pitch=0;return}}
 if(busy()){yaw=pitch=0;return}
 q.setFromEuler(e.set(pitch,yaw,0,'YXZ'));inv.copy(cam.quaternion).invert();
 o.copy(cam.position).sub(ship.position).applyQuaternion(inv).applyQuaternion(q).applyQuaternion(cam.quaternion);
 cam.position.copy(ship.position).add(o);cam.quaternion.multiply(q)};
