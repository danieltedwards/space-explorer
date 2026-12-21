// Today's target: one real object a day to track down and scan, given only as clues from its data sheet (name hidden).
// Picked from what you haven't scanned yet (Sol's objects and the Milky Way landmarks' data sheets), fixed for the day,
// saved in spx_daily with a streak of days in a row. Shown once when you launch on a new day, and at the top of Goals.
import {$,hash,load,save} from './core.js';
import {S} from './state.js';
import {scans} from './scan.js';
import {SCAN_DATA,LM_DATA} from './scan-data.js';
import {sfx} from './audio.js';

const dayKey=(d=new Date())=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
const yesterday=()=>{const d=new Date();d.setDate(d.getDate()-1);return dayKey(d)};
const has=n=>{for(const k of scans)if(k.endsWith(':'+n))return true;return false};
const pool=()=>[...Object.keys(SCAN_DATA).filter(n=>n!=='Sun').map(n=>[n,'sol']),...Object.keys(LM_DATA).map(n=>[n,'lm'])];
let st=load('spx_daily',{});
function today(){const d=dayKey();if(st.d!==d){const all=pool(),left=all.filter(([n])=>!has(n)),list=left.length?left:all,
  [n,w]=list[hash('daily:'+d)%list.length];st={...st,d,n,w,done:false,seen:false};save('spx_daily',st)}return st}
// Clues: up to three rows of the data sheet, with the name (and its first word) blanked out.
function clues(){const t=today(),rows=(t.w==='sol'?SCAN_DATA:LM_DATA)[t.n]||[],words=[t.n,t.n.split(/[ /]/)[0]].filter(w=>w.length>2);
 const hide=s=>words.reduce((a,w)=>a.split(w).join('???'),s);
 return rows.slice(0,3).map(([k,v])=>[k,hide(v)])}
const where=()=>today().w==='sol'?'It is in Sol, our solar system. The Directory lists everything there.':'It is beyond the solar system, at one of the Milky Way\'s landmarks. Search the star map.';

// box at the top of the Goals screen
const box=document.createElement('div');box.id='daily';
function render(){const t=today();box.textContent='';const h=document.createElement('h3');h.textContent=t.done?'Today\'s target: found ✓':'Today\'s target';box.append(h);
 if(t.done){const p=document.createElement('p');p.textContent=t.n+'. A new target tomorrow.';box.append(p)}
 else{const dl=document.createElement('dl');for(const [k,v] of clues()){const a=document.createElement('dt'),b=document.createElement('dd');a.textContent=k;b.textContent=v;dl.append(a,b)}
  const p=document.createElement('p');p.textContent=where()+' Find it and scan it.';box.append(dl,p)}
 const s=document.createElement('p');s.className='streak';s.textContent=(st.streak||0)>0?'Streak: '+st.streak+' day'+(st.streak>1?'s':'')+' in a row':'Find one each day to build a streak.';box.append(s)}
{const gl=$('glist');if(gl)gl.parentNode.insertBefore(box,gl);const gb=$('bGoals');if(gb)gb.addEventListener('click',()=>{render();box.scrollIntoView({block:'start'})})}

// toasts: today's clue once per day after launch, and the find
const toast=document.createElement('div');toast.id='dailyT';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');document.body.appendChild(toast);
let tt=0,acc=0,last=performance.now(),flying=0;
function show(txt,sec){toast.textContent=txt;toast.classList.add('on');tt=sec}
function tick(now){requestAnimationFrame(tick);const dt=(now-last)/1000;last=now; // wall-clock seconds, so slow devices see the same timings
 if(tt>0){tt-=dt;if(tt<=0)toast.classList.remove('on')}
 if(!S.started||S.trans)return;flying+=Math.min(dt,1);acc+=dt;if(acc<.5)return;acc=0;const t=today();
 if(!t.done&&has(t.n)){t.done=true;st.streak=st.last===yesterday()?(st.streak||0)+1:1;st.last=t.d;save('spx_daily',st);
  show('★ Today\'s target found: '+t.n+'  ·  streak '+st.streak+(st.streak>1?' days':' day'),6);sfx('goal');return}
 if(!t.seen&&!t.done&&flying>8&&!document.body.classList.contains('photo')){t.seen=true;save('spx_daily',st);
  const c=clues()[0];show('Today\'s target: '+(c?c[0]+' '+c[1]:'a mystery object')+'. More clues under Goals.',8)}}
requestAnimationFrame(tick);
export {today as dailyTarget};
