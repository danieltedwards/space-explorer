// Quick quiz: "which is bigger / farther / has more moons?" between two real Sol objects, using the numbers on
// their scan data sheets (scan-data.js, NASA fact sheets). Lives in a box on the Goals screen under Today's target.
// Each answer shows both real values. Best run of right answers in a row is saved in spx_quiz.
import {$,load,save} from './core.js';
import {S} from './state.js';
import {SCAN_DATA} from './scan-data.js';
import {sfx} from './audio.js';

const num=s=>{const m=String(s).replace(/,/g,'').match(/\d+(\.\d+)?/);return m?+m[0]:NaN};
// Average distance: a range "30 to 49 AU" (closest and farthest) averages to the size of the orbit.
const avg=s=>{const t=String(s).replace(/,/g,''),m=t.match(/([\d.]+)\s*to\s*(?:about\s*)?([\d.]+)/i);return m?(+m[1]+ +m[2])/2:num(t)};
const yrs=s=>{const v=num(s);return/day/.test(s)?v/365.25:v};
// [data row, question, value from the row, how to show it, smallest ratio between the two answers]
const Q=[
 ['Diameter','Which is bigger?',num,'km',1.06],
 ['Gravity','Where would you weigh more?',num,'g',1.15],
 ['Year','Which takes longer to go around the Sun?',yrs,'',1.15],
 ['Moons','Which has more known moons?',num,'',1.01],
 ['From the Sun','Which is farther from the Sun, on average?',avg,'',1.15]];
function facts(row,f){const out=[];for(const [n,rows] of Object.entries(SCAN_DATA)){const r=rows.find(x=>x[0]===row);if(!r)continue;const v=f(r[1]);if(isFinite(v))out.push({n,v,txt:r[1]})}return out}
const pick=a=>a[Math.random()*a.length|0];
function make(){for(let i=0;i<50;i++){const [row,q,f,,min]=pick(Q),list=facts(row,f);if(list.length<2)continue;
  const a=pick(list),b=pick(list),hi=Math.max(a.v,b.v),lo=Math.min(a.v,b.v);
  if(a===b||(lo>0?hi/lo<min:hi===0))continue;
  return{q,row,a,b,right:a.v>b.v?a:b}}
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
