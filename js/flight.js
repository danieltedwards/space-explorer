// Flight model, autopilot and collisions.
import {ship} from './ship.js';
import {SHIP_S,S,eul,fwd,st,tmp,tmp2,tmp3} from './state.js';
import {startTrans} from './world.js';
import {setLock} from './labels.js';
import {clamp,dz,held,mx,my,steer,tBoost,tStick} from './input.js';

// ===== Flight =====
function fly(dt){let pi=0,yi=0;
 if(steer&&!S.looking){pi=-dz((my-innerHeight/2)/(innerHeight/2));yi=-dz((mx-innerWidth/2)/(innerWidth/2))}
 pi+=(held('pitchUp')?1:0)-(held('pitchDown')?1:0)-tStick.y;yi+=(held('turnLeft')?1:0)-(held('turnRight')?1:0)-tStick.x;
 if(S.lock){if(Math.abs(pi)+Math.abs(yi)>.6)setLock(null,true);else{autopilot(dt);return}}
 if(held('throttleUp'))st.thr=Math.min(1,st.thr+dt*.7);if(held('throttleDown'))st.thr=Math.max(0,st.thr-dt*.7);
 st.boost=held('boost')||tBoost;const k=1-Math.exp(-dt*4);
 st.p+=(clamp(pi)*1.05-st.p)*k;st.y+=(clamp(yi)*1.1-st.y)*k;
 st.yaw+=st.y*dt;st.pitch=Math.max(-1.4,Math.min(1.4,st.pitch+st.p*dt));orient()
 const gk=S.mode==='galaxy'?S.gk:1,cruise=(S.mode==='galaxy'?45:24)*gk,boostV=(S.mode==='galaxy'?260:130)*gk,target=st.boost?boostV:st.thr*cruise;
 st.speed+=(target-st.speed)*(1-Math.exp(-dt*(st.boost?1.4:1.3)))}
function autopilot(dt){const tb=S.lock.body,tp=S.lock.sys?S.lock.sys.pos:tb.obj.getWorldPosition(tmp3),d=tp.distanceTo(ship.position),dir=tmp2.copy(tp).sub(ship.position).normalize();
 let dy=Math.atan2(-dir.x,-dir.z)-st.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));const dp=Math.asin(Math.max(-1,Math.min(1,dir.y)))-st.pitch;
 const yr=Math.max(-1.7,Math.min(1.7,dy*2.6)),pr=Math.max(-1.3,Math.min(1.3,dp*2.6));st.y+=(yr-st.y)*(1-Math.exp(-dt*6));st.p=pr;st.yaw+=st.y*dt;st.pitch=Math.max(-1.4,Math.min(1.4,st.pitch+pr*dt));orient();
 fwd.set(0,0,-1).applyQuaternion(ship.quaternion);const err=Math.acos(Math.max(-1,Math.min(1,fwd.dot(dir))));
 // Braking profile: the speed is capped by how fast the ship can still stop with a fixed deceleration (brake),
 // so it starts slowing early from light speed and never overshoots. Close in, a linear tail eases it to a halt.
 // The stop point is scaled to the target's size, so big stars and small moons both end up nicely framed.
  // In the galaxy everything scales with the local scale k (densityK in galaxy.js).
 const gal=S.mode==='galaxy',k=gal?S.gk:1,stop=gal?6*k:tb.r*(tb.sun?2.2:2.4)+4*SHIP_S,vmax=(gal?260:130)*k,cruise=(gal?45:24)*k,brake=(gal?70:30)*k,x=Math.max(0,d-stop);
 const prof=Math.min(vmax,Math.sqrt(2*brake*x),x*(gal?3:1.5)+.6*k),target=prof*Math.max(.12,Math.cos(Math.min(err,1.5)));
 // Time left on the autopilot: integrate dx/v over the braking profile still ahead (for the HUD; smoothed so it counts down steadily).
 {let t=0;const n=40,h=x/n,c=gal?3:1.5;for(let i=0;i<n;i++){const xi=(i+.5)*h;t+=h/Math.max(.05,Math.min(vmax,Math.sqrt(2*brake*xi),xi*c+.6*k))}
  if(!S.apEta||S.apEta.lock!==S.lock)S.apEta={lock:S.lock,t,x:d};else{S.apEta.t+=(t-S.apEta.t)*Math.min(1,dt*1.5);S.apEta.x=d}}
 st.speed+=(target-st.speed)*(1-Math.exp(-dt*2.2));st.speed=Math.min(st.speed,prof);st.boost=st.speed>cruise*1.05;st.thr=Math.min(1,st.speed/cruise);
 if(gal&&d<9*k){const t=S.lock.sys;S.lock=null;startTrans('enter',t)}else if(!gal&&d<stop+1.5){S.lock=null;st.thr=0;st.speed*=.3;st.boost=false}}
function orient(){ship.quaternion.setFromEuler(eul.set(st.pitch,st.yaw,0,'YXZ'))}
function face(pos,target){const d=tmp2.copy(target).sub(pos).normalize();st.yaw=Math.atan2(-d.x,-d.z);st.pitch=Math.asin(Math.max(-1,Math.min(1,d.y)));orient()}
function move(dt,v){fwd.set(0,0,-1).applyQuaternion(ship.quaternion);ship.position.addScaledVector(fwd,v*dt);
 if(S.mode==='system')for(const b of S.bodies){if(b.nocol)continue;const p=b.obj.getWorldPosition(tmp),min=b.r*(b.sun?1.25:1.12)+.6*SHIP_S,d=ship.position.distanceTo(p);if(d<min){ship.position.sub(p).setLength(min).add(p);st.speed*=.9}}}
export {face,fly,move};
