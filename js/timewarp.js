// Time speed in Sol: a button under the system name steps Live → ×1,000 → ×10,000 → ×100,000 → Live. It speeds up the
// real spins of the planets and the real orbits of the moons (Io goes round in 1.5 s at ×100,000), so you can watch
// Jupiter's moons dance and their shadows cross. The planets stay where they are today. Back to Live puts Earth's turn,
// our Moon and Jupiter's moons back where they really are now.
import {$} from './core.js';
import {S} from './state.js';
import {syncNow} from './solar.js';

const STEPS=[1,1e3,1e4,1e5];let k=0,wasSol=false;
const b=document.createElement('button');b.id='timeB';b.title='Speed up time: planets spin and moons orbit at their real speeds';
$('gsub').after(b);
function show(){S.timeK=STEPS[k];b.textContent=k?'⏱ Time ×'+STEPS[k].toLocaleString()+(k===STEPS.length-1?' · tap for live':''):'⏱ Live time';b.classList.toggle('on',k>0)}
b.addEventListener('click',e=>{e.stopPropagation();k=(k+1)%STEPS.length;if(!k&&S.bodies)syncNow(S.bodies);show()});
b.addEventListener('pointerdown',e=>e.stopPropagation());
show();
// Only in Sol; leaving Sol resets to live.
(function tick(){requestAnimationFrame(tick);const sol=S.mode==='system'&&S.curSys&&S.curSys.sol&&!S.trans;
 if(sol!==wasSol){wasSol=sol;b.style.display=sol?'inline-block':'none';if(!sol&&k){k=0;show()}}})();
export {STEPS};
