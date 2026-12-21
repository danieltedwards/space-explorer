// Scanner: fly close to a planet, moon, star or comet and scan it (C, or the Scan button) to reveal its data sheet.
// Scans are saved (spx_scans) and counted per system, so finishing a system's catalogue is a goal.
// Sol's bodies get real NASA figures (scan-data.js); elsewhere the sheet uses what the game knows about the body.
import {$,isTouch,load,save} from './core.js';
import {S,AU} from './state.js';
import {actionOf,keyLabel,onBindsChange} from './keybinds.js';
import {SCAN_DATA,LM_DATA} from './scan-data.js';
import {ship} from './ship.js';
import {V3} from './core.js';
import {sfx} from './audio.js';

const DUR=1.6,scans=new Set(load('spx_scans',[]));
const btn=document.createElement('button');btn.id='scanB';btn.innerHTML='<span></span><i></i>';document.body.appendChild(btn);
const toast=document.createElement('div');toast.id='scanT';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');document.body.appendChild(toast);
const sheet=document.createElement('dl');sheet.id='pdata';$('pcard').insertBefore(sheet,$('pcr'));
// Size next to Earth: two discs drawn to scale from the real diameter on the data sheet (Sol only).
const cmp=document.createElement('div');cmp.id='pcmp';$('pcard').insertBefore(cmp,$('pcr'));
const EARTH_KM=12756;
function kmOf(b){const r=(SCAN_DATA[b.sun?'Sun':b.name]||[]).find(([k])=>/^(Diameter|Size|Nucleus)$/.test(k));if(!r)return 0;
 const m=r[1].replace(/,/g,'').match(/([\d.]+)[^a-z]*?(km|m)\b/);return m?+m[1]/(m[2]==='m'?1000:1):0} // small asteroids are given in meters
function sizeCmp(b){if(!S.curSys||!S.curSys.sol||b.name==='Earth')return '';const km=kmOf(b);if(!km)return '';
 const k=km/EARTH_KM,big=Math.max(k,1),R=20,rb=Math.max(.8,R*k/big),re=Math.max(.8,R/big),W=rb*2+re*2+18;
 const words=k>=1.5?(k>=10?Math.round(k):k.toFixed(1))+' times as wide as Earth':k>.95?'About the size of Earth':k>=.1?Math.round(k*100)+'% of Earth\'s width':'1/'+Math.round(1/k).toLocaleString()+' of Earth\'s width';
 const col=b.sun?'#ffd27a':'#c9b8a0';
 return '<svg viewBox="0 0 '+W.toFixed(1)+' '+(R*2+2)+'" width="'+W.toFixed(0)+'" height="'+(R*2+2)+'" aria-hidden="true">'+
  '<circle cx="'+(rb+1).toFixed(2)+'" cy="'+(R+1)+'" r="'+rb.toFixed(2)+'" fill="'+col+'"/>'+
  '<circle cx="'+(rb*2+12+re).toFixed(2)+'" cy="'+(R+1)+'" r="'+re.toFixed(2)+'" fill="#4f8fe0"/></svg>'+
  '<p><i>'+esc(b.name)+'</i> and <i>Earth</i> to scale<br>'+words+'</p>'}
let job=null,shownFor=null,toastT=0;
const sysKey=()=>S.cur&&S.curSys?S.cur.id+':'+(S.curSys.real?'r'+S.curSys.name:S.curSys.lm?'l'+S.curSys.name:S.curSys.i!=null?S.curSys.i:S.curSys.name):'';
const keyOf=b=>sysKey()+':'+b.name,isScanned=b=>scans.has(keyOf(b));
const count=()=>{let n=0;for(const b of S.bodies)if(isScanned(b))n++;return n};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// The data sheet for a body: real figures for Sol, otherwise what the game holds (type, size, distance from its star).
function rows(b){const k=b.sun&&S.curSys&&S.curSys.sol?'Sun':b.name;if(S.curSys&&S.curSys.sol&&SCAN_DATA[k])return SCAN_DATA[k];if(S.curSys&&S.curSys.lm&&LM_DATA[b.name])return LM_DATA[b.name];
 const r=[['Type',b.type]];
 if(!b.sun&&!b.moon&&b.body&&b.obj&&S.sunMesh){const d=b.obj.position.length();if(d>0&&!(S.curSys&&S.curSys.lm))r.push(['From its star','About '+((d/AU)**2).toFixed(d<AU?2:1)+' AU'])}
 if(S.curSys&&!S.curSys.sol&&!S.curSys.real&&!S.curSys.lm)r.push(['Note','This system is generated, not a real star']);
 return r}
function label(){const n=S.nearBody;btn.firstChild.textContent=n?(isScanned(n)?'Scanned ✓ ':'Scan ')+n.name+(isTouch?'':'  ('+keyLabel('scan')+')'):''}
// Scan the nearest body, or a given one (the guided tour passes its stop, which may not be the nearest: Earth's Moon).
const P=new V3(),inRange=b=>S.bodies.includes(b)&&b.obj.getWorldPosition(P).distanceTo(ship.position)-b.r<b.r*4+20;
function start(b=S.nearBody){if(!b||!inRange(b)||job||S.mode!=='system'||S.trans||isScanned(b))return;job={b,t:0,stop:sfx('scan',DUR)};btn.classList.add('busy')}
function finish(b){scans.add(keyOf(b));save('spx_scans',[...scans]);const n=count(),N=S.bodies.length;
 toast.textContent='Scan complete: '+b.name+'  ·  '+S.curSys.name+' '+n+' of '+N+(n===N?'  ·  System fully scanned!':'');toast.classList.add('on');toastT=n===N?6:3.5;shownFor=null;sfx(n===N?'system':'scanned')}
btn.addEventListener('click',e=>{e.stopPropagation();start()});
btn.addEventListener('pointerdown',e=>e.stopPropagation());
addEventListener('keydown',e=>{if(!S.started||S.keysOpen||S.credOpen||S.gOpen||S.mapOpen||(e.target&&e.target.tagName==='INPUT'))return;if(actionOf(e.code)==='scan')start()});
onBindsChange(label);
let last=performance.now();
function tick(now){requestAnimationFrame(tick);const dt=Math.min(.1,(now-last)/1000);last=now;
 const b=S.mode==='system'&&!S.trans&&S.started?S.nearBody:null;
 if(job&&(!b||(job.b!==b&&!inRange(job.b)))){if(job.stop){job.stop();sfx('cancel')}job=null;btn.classList.remove('busy')}
 if(job){job.t+=dt;btn.lastChild.style.width=Math.min(100,job.t/DUR*100)+'%';if(job.t>=DUR){const jb=job.b;job=null;btn.classList.remove('busy');finish(jb)}}
 else btn.lastChild.style.width='0';
 // once scanned the button steps aside (the card shows the data) unless the toast is still up
 btn.style.display=b&&(!isScanned(b)||toastT>0)?'block':'none';
 if(b){label();btn.classList.toggle('done',isScanned(b));
  // sit above the action button when it shows
  const act=$('act');btn.style.bottom=act.style.display==='block'?(innerHeight-act.getBoundingClientRect().top+8)+'px':''}
 const want=b&&isScanned(b)?b:null;
 if(want!==shownFor){shownFor=want;sheet.innerHTML=want?rows(want).map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'<dt class="sc">Scanned</dt><dd class="sc">'+count()+' of '+S.bodies.length+' in '+esc(S.curSys.name)+'</dd>':'';sheet.style.display=want?'':'none';const c=want?sizeCmp(want):'';cmp.innerHTML=c;cmp.style.display=c?'flex':'none'}
 if(toastT>0){toastT-=dt;if(toastT<=0)toast.classList.remove('on')}}
requestAnimationFrame(tick);
export {isScanned,scans,start as scanStart};
