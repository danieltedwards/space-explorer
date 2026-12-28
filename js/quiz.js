// Quick quiz: "which is bigger / farther / colder / spins faster?" between two real objects (Sol's worlds, and the
// Milky Way's stars, black holes and pulsars), using the numbers on their scan data sheets (scan-data.js). Lives in a box on the Goals screen under Today's target.
// Each answer shows both real values. Best run of right answers in a row is saved in spx_quiz.
import {$,load,save} from './core.js';
import {S} from './state.js';
import {LM_DATA,SCAN_DATA} from './scan-data.js';
import {sfx} from './audio.js';
import {NEAR} from './near-stars.js';

const num=s=>{const m=String(s).replace(/,/g,'').match(/\d+(\.\d+)?/);return m?+m[0]:NaN};
// Average distance: a range "30 to 49 AU" (closest and farthest) averages to the size of the orbit.
const avg=s=>{const t=String(s).replace(/,/g,''),m=t.match(/([\d.]+)\s*to\s*(?:about\s*)?([\d.]+)/i);return m?(+m[1]+ +m[2])/2:num(t)};
const yrs=s=>{const v=num(s);return/day/.test(s)?v/365.25:v};
// "53 million light-years", "6.5 billion Suns": the number times its word.
const big=s=>{const t=String(s).replace(/,/g,''),m=t.match(/([\d.]+)\s*(?:to\s*(?:about\s*)?([\d.]+)\s*)?(million|billion)?/i);if(!m)return NaN;
 const v=m[2]?(+m[1]+ +m[2])/2:+m[1];return v*(/million/i.test(m[3]||'')?1e6:/billion/i.test(m[3]||'')?1e9:1)};
// A single temperature with its sign ("-65 °C"); ranges ("-180 to 430 °C") are left out.
const degC=s=>{const t=String(s).replace(/,/g,'');if(/\bto\b/.test(t.split('°')[0]))return NaN;const m=t.match(/(-?\d+(\.\d+)?)\s*°C/);return m?+m[1]:NaN};
// Spin rate in turns a second: "30 times a second" or "Once every 7.6 s".
const hz=s=>{const t=String(s).replace(/,/g,''),m=t.match(/([\d.]+)\s*times a second/i);if(m)return+m[1];const o=t.match(/once every\s*([\d.]+)\s*s/i);return o?1/+o[1]:NaN};
// Each question: data rows to read, where (sol = Sol's sheets, lm = the Milky Way landmarks), how to read the value,
// and how far apart two answers must be (ratio, or degrees for temperatures). low: the smaller value is the answer.
const Q=[
 {rows:['Diameter'],q:'Which is bigger?',f:num,min:1.06},
 {rows:['Gravity'],q:'Where would you weigh more?',f:num,min:1.15},
 {rows:['Year'],q:'Which takes longer to go around the Sun?',f:yrs,min:1.15},
 {rows:['Moons'],q:'Which has more known moons?',f:num,min:1.01},
 {rows:['From the Sun'],q:'Which is farther from the Sun, on average?',f:avg,min:1.15},
 {rows:['Average temperature','Cloud-top temperature','Surface','Temperature'],q:'Which is colder?',f:s=>{const v=degC(s);return v<1000?v:NaN},diff:15,low:true},
 {rows:['Distance'],src:'lm',q:'Which is farther away from us?',f:big,min:1.2},
 {rows:['Mass'],src:'lm',q:'Which is heavier?',f:big,min:1.2},
 {rows:['Surface'],src:'both',q:'Which star has the hotter surface?',f:s=>{const v=degC(s);return v>2000?v:NaN},min:1.15},
 {rows:['Spin'],src:'lm',q:'Which spins faster?',f:hz,min:1.2},
 // Real exoplanets and their stars (NASA Exoplanet Archive numbers, as on the star map), kept to within 100 light-years.
 {src:'exo',k:'year',q:'Which planet has the shorter year?',min:1.3,low:true},
 {src:'exo',k:'near',q:'Which star is closer to us?',min:1.3,low:true},
 {src:'exo',k:'size',q:'Which planet is wider?',min:1.3}];
const fmt=v=>v<10?v.toFixed(1):Math.round(v).toLocaleString();
let EXO=null;
function exo(k){if(!EXO){EXO={year:[],near:[],size:[]};for(const R of NEAR){if(!(R[1]<=100))continue;const pl=R[4];if(!pl||!pl.length)continue;
  EXO.near.push({n:R[3][0][0]||R[0],v:R[1],txt:fmt(R[1])+' light-years away'});
  for(const p of pl){if(p[2]>0)EXO.year.push({n:p[0],v:p[2],txt:'A year of '+(p[2]<730?fmt(p[2])+' days':fmt(p[2]/365.25)+' years')});
   if(p[3]>0&&p[7]==='transit')EXO.size.push({n:p[0],v:p[3],txt:Math.abs(p[3]-1)<.06?'About as wide as Earth':fmt(p[3])+' times as wide as Earth'})}}}
 return EXO[k]}
function facts(Qi){if(Qi.src==='exo')return exo(Qi.k);const out=[],src=Qi.src||'sol',sets=src==='both'?[SCAN_DATA,LM_DATA]:[src==='lm'?LM_DATA:SCAN_DATA];
 for(const D of sets)for(const [n,rows] of Object.entries(D)){const r=rows.find(x=>Qi.rows.includes(x[0]));if(!r)continue;const v=Qi.f(r[1]);if(isFinite(v))out.push({n,v,txt:r[1]})}return out}
const pick=a=>a[Math.random()*a.length|0];
function make(){for(let i=0;i<60;i++){const Qi=pick(Q),list=facts(Qi);if(list.length<2)continue;
  const a=pick(list),b=pick(list),hi=Math.max(a.v,b.v),lo=Math.min(a.v,b.v);if(a===b||a.n===b.n)continue;
  if(Qi.diff?hi-lo<Qi.diff:(lo>0?hi/lo<Qi.min:hi===0))continue;
  return{q:Qi.q,a,b,right:(a.v>b.v)!==!!Qi.low?a:b}}
 return null}

let st=load('spx_quiz',{best:0}),run=0,cur=null,answered=false;
S.quizBest=st.best||0;
const box=document.createElement('div');box.id='quiz';
box.innerHTML='<h3>Quick quiz</h3><p class="qq"></p><div class="qb"></div><p class="qa" aria-live="polite"></p><p class="qs"></p>';
const qq=box.querySelector('.qq'),qb=box.querySelector('.qb'),qa=box.querySelector('.qa'),qs=box.querySelector('.qs');
function score(){qs.textContent=(run?'Right in a row: '+run+'  ·  ':'')+'Best: '+(st.best||0)}
function ask(){cur=make();answered=false;qa.textContent='';qb.textContent='';if(!cur){qq.textContent='No questions right now.';return}
 qq.textContent=cur.q;
 for(const o of Math.random()<.5?[cur.a,cur.b]:[cur.b,cur.a]){const b=document.createElement('button');b.textContent=o.n;b.addEventListener('click',()=>answer(o,b));qb.append(b)}
 score()}
function answer(o,btn){if(answered)return;answered=true;const ok=o===cur.right;
 for(const b of qb.querySelectorAll('button')){b.disabled=true;if(b.textContent===cur.right.n)b.classList.add('ok')}
 if(!ok)btn.classList.add('no');
 run=ok?run+1:0;if(run>(st.best||0)){st.best=run;S.quizBest=run;save('spx_quiz',st)}
 const other=cur.right===cur.a?cur.b:cur.a;
 qa.textContent=(ok?'✓ Right. ':'✗ Not quite. ')+cur.right.n+': '+cur.right.txt+'. '+other.n+': '+other.txt+'.';
 const nx=document.createElement('button');nx.className='qn';nx.textContent='Next question';nx.addEventListener('click',()=>{ask();const f=qb.querySelector('button');if(f)f.focus()});qb.append(nx);
 sfx(ok?'scanned':'cancel');score()}
{const d=$('daily'),gl=$('glist');if(d&&d.parentNode)d.parentNode.insertBefore(box,d.nextSibling);else if(gl)gl.parentNode.insertBefore(box,gl);
 const gb=$('bGoals');if(gb)gb.addEventListener('click',()=>{if(!cur||answered)ask();else score()})}
export {make as quizQuestion};
export const quizNow=()=>cur;
