// Time speed in Sol and in real star systems: a button under the system name steps Live → ×1,000 → ×10,000 → ×100,000 → Live. It speeds up the
// real spins of the planets and the real orbits of the moons (Io goes round in 1.5 s at ×100,000), so you can watch
// Jupiter's moons dance and their shadows cross. The planets stay where they are today. Back to Live puts Earth's turn,
// our Moon and Jupiter's moons back where they really are now.
import {$} from './core.js';
import {S} from './state.js';
import {syncNow} from './solar.js';
import {actionOf,keyLabel,onBindsChange} from './keybinds.js';

const STEPS=[1,1e3,1e4,1e5];let k=0,wasSol=false;
const b=document.createElement('button');b.id='timeB';b.title='Speed up time: planets spin, moons and planets orbit at their real speeds';
$('gsub').after(b);
function show(){S.timeK=STEPS[k];b.textContent=k?'⏱ Time ×'+STEPS[k].toLocaleString()+(k===STEPS.length-1?' · tap for live':''):'⏱ Live time';b.classList.toggle('on',k>0)}
function step(){k=(k+1)%STEPS.length;if(!k&&S.bodies&&S.curSys&&S.curSys.sol)syncNow(S.bodies);show()}
b.addEventListener('click',e=>{e.stopPropagation();step()});
addEventListener('keydown',e=>{if(!S.started||S.keysOpen||S.credOpen||S.gOpen||S.mapOpen||(e.target&&e.target.tagName==='INPUT'))return;if(actionOf(e.code)==='time'&&b.style.display!=='none')step()});
const tip=()=>{b.title='Speed up time: planets spin, moons and planets orbit at their real speeds (key '+keyLabel('time')+')'};tip();onBindsChange(tip);
b.addEventListener('pointerdown',e=>e.stopPropagation());
show();
// In real star systems the known planets go round their star at their real periods (TRAPPIST-1 b in 1.5 days, so
// 1.3 s at x100,000). Where each one is along its orbit right now isn't in the game's data, so they start at made-up
// angles; only the speed is real.
let orbSys=null,orb=[];
function orbits(dt){if(S.curSys!==orbSys){orbSys=S.curSys;orb=[];if(S.curSys&&S.curSys.real)for(const it of S.bodies){const P=it.ex&&it.ex.q[2];if(!P||it.moon)continue;
  const p=it.obj.position;orb.push({p,r:Math.hypot(p.x,p.z),a:Math.atan2(p.z,p.x),w:2*Math.PI/(P*86400)})}}
 for(const o of orb){o.a+=o.w*dt*S.timeK;o.p.x=Math.cos(o.a)*o.r;o.p.z=Math.sin(o.a)*o.r}}
// Shown in Sol and in real systems with known orbits; leaving resets to live.
let lastT=performance.now();
(function tick(now){requestAnimationFrame(tick);const dt=Math.min(.1,((now||lastT)-lastT)/1000);lastT=now||lastT;
 const inSys=S.mode==='system'&&S.curSys&&!S.trans,on=inSys&&(S.curSys.sol||(S.curSys.real&&S.bodies.some(it=>it.ex&&it.ex.q[2])));
 if(on!==wasSol){wasSol=on;b.style.display=on?'inline-block':'none';if(!on&&k){k=0;show()}}
 if(inSys&&S.curSys.real)orbits(dt);else orbSys=null})();
export {STEPS};
