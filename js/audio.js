// Engine hum and jump whoosh (Web Audio), plus the sound toggle.
import {$} from './core.js';

// ===== Audio =====
let ac=null,eng,engG,sound=true;
function audioInit(){try{ac=new(window.AudioContext||window.webkitAudioContext)();eng=ac.createOscillator();eng.type='sawtooth';eng.frequency.value=45;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=200;engG=ac.createGain();engG.gain.value=0;eng.connect(f).connect(engG).connect(ac.destination);eng.start()}catch(e){ac=null}}
function whoosh(len,peak){if(!ac||!sound)return;try{const t=ac.currentTime,b=ac.createBuffer(1,ac.sampleRate*len,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const s=ac.createBufferSource();s.buffer=b;const f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=2;f.frequency.setValueAtTime(180,t);f.frequency.exponentialRampToValueAtTime(3000,t+len*.45);f.frequency.exponentialRampToValueAtTime(140,t+len*.97);
 const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+len*.3);g.gain.linearRampToValueAtTime(0,t+len);s.connect(f).connect(g).connect(ac.destination);s.start()}catch(e){}}
$('bSnd').addEventListener('click',e=>{sound=!sound;e.currentTarget.textContent=sound?'Sound on':'Sound off';e.currentTarget.setAttribute('aria-pressed',sound)});
export {ac,audioInit,eng,engG,sound,whoosh};
