// Photo mode: freeze the ship, hide the HUD and swing the camera around it to frame a shot, then save a picture.
// P (rebindable) or the camera button in the top bar opens it; drag to orbit, wheel or pinch to zoom, Esc or P to leave.
// main.js calls photoCam after it places the chase camera and photoAfter after it renders.
import {$,V3,T} from './core.js';
import {S,st} from './state.js';
import {ship} from './ship.js';
import {cv} from './renderer.js';
import {actionOf,keyLabel,onBindsChange} from './keybinds.js';
import {setSteer} from './input.js';
import {setLock} from './labels.js';
import {tourEnd} from './tour.js';

const ov=document.createElement('div');ov.id='photoOv';
ov.innerHTML='<div id="photoBar"><span id="photoTip">Drag to move the camera · scroll or pinch to zoom</span><button id="phLab">Labels off</button><button id="phSave">Save picture</button><button id="phX">Done</button></div>';
document.body.appendChild(ov);
const btn=document.createElement('button');btn.id='bPhoto';btn.setAttribute('aria-label','Photo mode');btn.innerHTML='📷<span class="w"> Photo</span><kbd data-k="photo">P</kbd>';
{const h=$('hudTR'),help=$('bHelp');help&&help.parentNode===h?h.insertBefore(btn,help):h.appendChild(btn)}
let on=false,yaw=0,pitch=.15,dist=4,labels=false,want=false,shotName='';
const ps=new Map(),q=new T.Quaternion(),e=new T.Euler(),o=new V3();
function open(){if(on||!S.started||S.trans||S.gOpen||S.mapOpen)return;on=true;tourEnd();if(S.lock)setLock(null);setSteer(false);
 yaw=0;pitch=.15;dist=4;labels=false;document.body.classList.add('photo');document.body.classList.remove('photo-lab');$('phLab').textContent='Labels on'}
function close(){if(!on)return;on=false;ps.clear();document.body.classList.remove('photo','photo-lab')}
btn.addEventListener('click',e=>{e.stopPropagation();on?close():open()});btn.addEventListener('pointerdown',e=>e.stopPropagation());
$('phX').addEventListener('click',close);
$('phLab').addEventListener('click',()=>{labels=!labels;document.body.classList.toggle('photo-lab',labels);$('phLab').textContent=labels?'Labels off':'Labels on'});
$('phSave').addEventListener('click',()=>{want=true;shotName=(S.nearBody&&S.nearBody.name)||(S.curSys&&S.curSys.name)||(S.nearSys&&S.nearSys.name)||(S.cur&&S.cur.name)||'space'});
for(const b of $('photoBar').querySelectorAll('button'))b.addEventListener('pointerdown',e=>e.stopPropagation());
addEventListener('keydown',ev=>{if(S.keysOpen||S.credOpen||(ev.target&&ev.target.tagName==='INPUT'))return;
 if(on&&ev.code==='Escape'){close();return}if(actionOf(ev.code)==='photo'&&S.started)on?close():open()});
// orbit and zoom
ov.addEventListener('pointerdown',ev=>{ov.setPointerCapture(ev.pointerId);ps.set(ev.pointerId,{x:ev.clientX,y:ev.clientY})});
ov.addEventListener('pointermove',ev=>{const p=ps.get(ev.pointerId);if(!p)return;
 if(ps.size===1){yaw-=(ev.clientX-p.x)*.006;pitch=Math.max(-1.45,Math.min(1.45,pitch+(ev.clientY-p.y)*.006))}
 else if(ps.size===2){const [a,b]=[...ps.values()],d0=Math.hypot(a.x-b.x,a.y-b.y);p.x=ev.clientX;p.y=ev.clientY;const [c,d]=[...ps.values()],d1=Math.hypot(c.x-d.x,c.y-d.y);if(d0>0&&d1>0)zoom(d0/d1);return}
 p.x=ev.clientX;p.y=ev.clientY});
const up=ev=>ps.delete(ev.pointerId);ov.addEventListener('pointerup',up);ov.addEventListener('pointercancel',up);
ov.addEventListener('wheel',ev=>{ev.preventDefault();zoom(Math.exp(ev.deltaY*.0015))},{passive:false});
function zoom(f){dist=Math.max(1.6,Math.min(60,dist*f))}
// Called by main.js each frame once the chase camera is placed: hold the ship still and orbit the camera around it.
function photoCam(cam,vk){if(!on)return;st.thr=0;st.speed*=.85;st.boost=false;
 q.copy(ship.quaternion).multiply(new T.Quaternion().setFromEuler(e.set(-pitch,yaw,0,'YXZ')));
 o.set(0,0,dist*vk).applyQuaternion(q);cam.position.copy(ship.position).add(o);cam.quaternion.copy(q)}
// Called by main.js right after the frame is drawn, while the picture is still in the canvas.
function photoAfter(){if(!want)return;want=false;try{const a=document.createElement('a');a.href=cv.toDataURL('image/jpeg',.92);a.download='space-explorer-'+shotName.replace(/[^\w-]+/g,'-').toLowerCase()+'.jpg';document.body.appendChild(a);a.click();a.remove();S.photoSaved=true;
 $('photoTip').textContent='Saved';setTimeout(()=>{$('photoTip').textContent='Drag to move the camera · scroll or pinch to zoom'},2000)}catch(err){$('photoTip').textContent='Could not save the picture'}}
onBindsChange(()=>{const k=btn.querySelector('kbd');if(k)k.textContent=keyLabel('photo')});
S.photoCam=photoCam;S.photoAfter=photoAfter;
export {photoAfter,photoCam};
