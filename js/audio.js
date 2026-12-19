// Engine hum and jump whoosh (Web Audio), discovery sounds (scan, goals), plus the sound toggle.
import {$} from './core.js';
import {buzz} from './phone.js';

// ===== Audio =====
let ac=null,eng,engG,sound=true;
function audioInit(){try{ac=new(window.AudioContext||window.webkitAudioContext)();eng=ac.createOscillator();eng.type='sawtooth';eng.frequency.value=45;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=200;engG=ac.createGain();engG.gain.value=0;eng.connect(f).connect(engG).connect(ac.destination);eng.start()}catch(e){ac=null}}
function whoosh(len,peak){if(!ac||!sound)return;try{const t=ac.currentTime,b=ac.createBuffer(1,ac.sampleRate*len,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const s=ac.createBufferSource();s.buffer=b;const f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=2;f.frequency.setValueAtTime(180,t);f.frequency.exponentialRampToValueAtTime(3000,t+len*.45);f.frequency.exponentialRampToValueAtTime(140,t+len*.97);
 const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+len*.3);g.gain.linearRampToValueAtTime(0,t+len);s.connect(f).connect(g).connect(ac.destination);s.start()}catch(e){}}
// ----- Discovery sounds -----
// One soft note: sine body plus a quiet triangle overtone, quick attack and a bell-like fade.
function note(f,at,len,vol){const t=ac.currentTime+at,o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain(),g2=ac.createGain();
 o.type='sine';o.frequency.value=f;o2.type='triangle';o2.frequency.value=f*2;g2.gain.value=.18;
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.0008,t+len);
 o.connect(g);o2.connect(g2).connect(g);g.connect(ac.destination);o.start(t);o2.start(t);o.stop(t+len+.05);o2.stop(t+len+.05)}
// The scan: a gentle rising sweep with a soft pulse, as long as the scan itself.
function sweep(len){const t=ac.currentTime,o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),g=ac.createGain();
 o.type='sine';o.frequency.setValueAtTime(330,t);o.frequency.exponentialRampToValueAtTime(990,t+len);
 l.frequency.value=9;lg.gain.value=.025;l.connect(lg).connect(g.gain);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.045,t+.08);g.gain.setValueAtTime(.045,t+len-.12);g.gain.linearRampToValueAtTime(0,t+len);
 o.connect(g).connect(ac.destination);o.start(t);l.start(t);o.stop(t+len+.05);l.stop(t+len+.05);
 return()=>{try{const n=ac.currentTime;g.gain.cancelScheduledValues(n);g.gain.setValueAtTime(g.gain.value,n);g.gain.linearRampToValueAtTime(0,n+.06);o.stop(n+.08);l.stop(n+.08)}catch(e){}}}
const SFX={scan:len=>sweep(len||1.6),
 scanned:()=>{note(1046.5,0,.5,.07);note(1568,.09,.7,.06)},                                  // C6 then G6
 system:()=>[523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>note(f,i*.09,1.1,.06)),     // rising C major
 goal:()=>[[783.99,0],[1046.5,.12],[1318.5,.24],[1568,.36],[2093,.5]].forEach(([f,at])=>note(f,at,1.3,.055)),
 cancel:()=>note(220,0,.25,.05)};
let sfxN=0;
function sfx(name,arg){buzz(name);if(!ac||!sound||!SFX[name])return;try{if(ac.state==='suspended')ac.resume();sfxN++;return SFX[name](arg)}catch(e){}}
const sfxCount=()=>sfxN;
$('bSnd').addEventListener('click',e=>{sound=!sound;e.currentTarget.textContent=sound?'Sound on':'Sound off';e.currentTarget.setAttribute('aria-pressed',sound)});
export {ac,audioInit,eng,engG,sfx,sfxCount,sound,whoosh};
