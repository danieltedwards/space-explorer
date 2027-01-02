// Scanner: fly close to a planet, moon, star or comet and scan it (C, or the Scan button) to reveal its data sheet.
// Scans are saved (spx_scans) and counted per system, so finishing a system's catalogue is a goal.
// Sol's bodies get real NASA figures (scan-data.js); elsewhere the sheet uses what the game knows about the body.
import {$,isTouch,load,save} from './core.js';
import {S,AU} from './state.js';
import {actionOf,keyLabel,onBindsChange} from './keybinds.js';
import {SCAN_DATA,LM_DATA} from './scan-data.js';
import {METHOD,TEFF,specInfo} from './systems.js';
import {ship} from './ship.js';
import {V3} from './core.js';
import {sfx} from './audio.js';
import {sunAU} from './realdist.js';
import {skyText} from './skyspot.js';

const DUR=1.6,scans=new Set(load('spx_scans',[]));
const btn=document.createElement('button');btn.id='scanB';btn.innerHTML='<span></span><i></i>';document.body.appendChild(btn);
const toast=document.createElement('div');toast.id='scanT';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');document.body.appendChild(toast);
const sheet=document.createElement('dl');sheet.id='pdata';$('pcard').insertBefore(sheet,$('pcr'));
// Size next to Earth: two discs drawn to scale from the real diameter on the data sheet (Sol only).
const cmp=document.createElement('div');cmp.id='pcmp';$('pcard').insertBefore(cmp,$('pcr'));
const EARTH_KM=12756;
function kmOf(b){const r=(SCAN_DATA[b.sun?'Sun':b.name]||[]).find(([k])=>/^(Diameter|Size|Nucleus)$/.test(k));if(!r)return 0;
 const m=r[1].replace(/,/g,'').match(/([\d.]+)[^a-z]*?(km|m)\b/);return m?+m[1]/(m[2]==='m'?1000:1):0} // small asteroids are given in meters
function sizeCmp(b){if(!S.curSys||b.name==='Earth')return '';const km=b.ex?(b.ex.q[3]?b.ex.q[3]*EARTH_KM:0):S.curSys.sol?kmOf(b):0;if(!km)return '';
 const k=km/EARTH_KM,big=Math.max(k,1),R=20,rb=Math.max(.8,R*k/big),re=Math.max(.8,R/big),W=rb*2+re*2+18;
 const words=k>=1.5?(k>=10?Math.round(k):k.toFixed(1))+' times as wide as Earth':k>.95?'About the size of Earth':k>=.1?Math.round(k*100)+'% of Earth\'s width':'1/'+Math.round(1/k).toLocaleString()+' of Earth\'s width';
 const col=b.sun?'#ffd27a':'#c9b8a0';
 return '<svg viewBox="0 0 '+W.toFixed(1)+' '+(R*2+2)+'" width="'+W.toFixed(0)+'" height="'+(R*2+2)+'" aria-hidden="true">'+
  '<circle cx="'+(rb+1).toFixed(2)+'" cy="'+(R+1)+'" r="'+rb.toFixed(2)+'" fill="'+col+'"/>'+
  '<circle cx="'+(rb*2+12+re).toFixed(2)+'" cy="'+(R+1)+'" r="'+re.toFixed(2)+'" fill="#4f8fe0"/></svg>'+
  '<p><i>'+esc(b.name)+'</i> and <i>Earth</i> to scale<br>'+words+'</p>'}
let job=null,shownFor=null,toastT=0;
const keyFor=(sys,g=S.cur)=>g&&sys?g.id+':'+(sys.real?'r'+sys.name:sys.lm?'l'+sys.name:sys.i!=null?sys.i:sys.name):'';
const sysKey=()=>keyFor(S.curSys);
// Star map: how many objects you've scanned in any system. The total is saved the first time you scan there (spx_scanN);
// for a real system you haven't scanned yet it's the known stars plus planets.
const scanN=load('spx_scanN',{});let perSys=null,perSize=-1;
function scanInfo(sys,g=S.cur){if(perSize!==scans.size){perSys={};perSize=scans.size;for(const k of scans){const i=k.lastIndexOf(':'),sk=k.slice(0,i);perSys[sk]=(perSys[sk]||0)+1}}
 const k=keyFor(sys,g),n=perSys[k]||0,N=scanN[k]||(sys.real?sys.real[3].length+sys.real[4].length:0);return {n,N:Math.max(N,n)}}
const keyOf=b=>sysKey()+':'+b.name,isScanned=b=>scans.has(keyOf(b));
const count=()=>{let n=0;for(const b of S.bodies)if(isScanned(b))n++;return n};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// The data sheet for a body: real figures for Sol, otherwise what the game holds (type, size, distance from its star).
// Real stars and their known planets: the catalogue figures (NASA Exoplanet Archive via the Open Exoplanet Catalogue, HYG for stars).
const num=v=>v>=100?Math.round(v).toLocaleString():v>=10?v.toFixed(1).replace(/\.0$/,''):v>=.1?v.toFixed(2).replace(/\.?0+$/,''):v.toPrecision(2);
const NOW=new Date().getFullYear(),lightRow=ly=>ly<NOW-1?['Its light left','In '+(ly<1?'the last year':Math.round(NOW-ly)+', '+num(ly)+' years ago')]:['Its light left',Math.round(ly).toLocaleString()+' years ago'];
function exoRows(b){const {q,a,aEst,T,tEst,Re,rEst}=b.ex,[,,P,R0,Me,,yr,m,e]=q,r=[['Type',b.type]];
 if(yr||m)r.push(['Found',(yr||'')+(m?' by '+(METHOD[m]||m):'')]);
 if(P)r.push(['Year',P<2?num(P*24)+' hours':P<730?num(P)+' days':num(P/365.25)+' Earth years']);
 if(a)r.push(['Orbit size',(aEst?'About ':'')+num(a)+' AU'+(a<.39?', closer than Mercury is to the Sun':a<1.6&&a>.7?', about Earth\'s distance from the Sun':a>5&&a<40?', out where the Sun\'s giant planets are':'')]);
 if(e!=null&&P)r.push(['Orbit shape',e<.05?'Nearly a circle':e<.3?'Slightly oval ('+e.toFixed(2)+')':'Very oval ('+e.toFixed(2)+')']);
 const rG=rEst||m!=='transit'; // only planets seen crossing their star have a measured width
 if(R0||Me)r.push(['Size',(rG?'Roughly ':'')+num(Re)+' times Earth\'s width'+(rG?' (estimated from its mass)':'')]);
 if(Me)r.push(['Mass',(m==='RV'?'At least ':'')+num(Me)+' Earth masses'+(Me>=100?' ('+num(Me/317.8)+' Jupiters)':'')]);
 r.push(['Temperature',(tEst?'Roughly ':'About ')+Math.round(T-273).toLocaleString()+' °C'+(tEst?' (estimated from its star)':' if it had no air')]);
 if(T>=800)r.push(['Glow',T<1300?'Hot enough to glow a dull red, like a stove ring':T<2200?'Hot enough to glow orange, like embers':T<3200?'Its day side glows yellow-orange, as hot as a lamp filament':'Its day side glows nearly white, hotter than some stars']);
 const sl=starFrom(a,q[5]);if(sl)r.push(['Its star from here',sl]);
 if(b.ly!=null)r.push(['From Earth',num(b.ly)+' light-years']);
 return r}
// How strong the star's light is at this planet and how big the star looks in its sky, next to the Sun from Earth.
// Light = L/a^2 when the catalogue gives the star's luminosity. HYG luminosities come from visual brightness,
// which badly undercounts red dwarfs (Proxima would get 1/24 of Earth's sunlight instead of about 2/3), so for
// M stars, or with no luminosity, it works back from the planet's catalogue temperature (zero-albedo
// equilibrium, Earth = 278.6 K; papers differ on albedo, so that says Roughly). Star width from L and the usual surface temperature for its
// spectral type (Pecaut & Mamajek dwarf scale), so it is approximate. With neither, it says Roughly.
const TSEQ=[[5,42000],[10,31000],[15,15700],[20,9700],[25,8100],[30,7200],[35,6500],[40,5900],[45,5600],[50,5200],[55,4400],[60,3850],[62,3550],[64,3200],[65,3050],[66,2850],[67,2650],[68,2500],[69,2400]];
function teffOf(sp){if(/^D/.test(sp||''))return 12000;const m=(sp||'').match(/([OBAFGKM])(\d(\.\d)?)?/);if(!m)return 0;const x='OBAFGKM'.indexOf(m[1])*10+(m[2]!=null?+m[2]:5);
 if(x<=TSEQ[0][0])return TSEQ[0][1];for(let i=1;i<TSEQ.length;i++)if(x<=TSEQ[i][0]){const[x0,t0]=TSEQ[i-1],[x1,t1]=TSEQ[i];return t0+(t1-t0)*(x-x0)/(x1-x0)}return 2400}
function starFrom(a,T0){const st=S.curSys&&S.curSys.real&&S.curSys.real[3]&&S.curSys.real[3][0];if(!st||!a)return '';
 const si=specInfo(st[1]),Ts=teffOf(st[1])||TEFF[si.c];let L=st[2],f;const useL=L>0&&(si.c!=='M'||!T0),est=!useL;
 if(useL)f=L/(a*a);else if(T0){f=(T0/278.6)**4;L=f*a*a}else{L={O:1e5,B:1e3,A:20,F:3,G:1,K:.3,M:.01,D:.003}[si.c];f=L/(a*a)}if(!Ts||!L)return '';
 const w=Math.sqrt(L)*(5772/Ts)**2/a;
 return (est?'Roughly ':'About ')+lightPhrase(f,w,'The star','the Sun does')}
// "4.2 times the sunlight Earth gets. The star looks 3 times as wide as the Sun does from Earth."
const ip=v=>v>=10?Math.round(v).toLocaleString():num(v);
function lightPhrase(f,w,who,ref){
 const lt=f>=1.1?num(f)+' times the sunlight Earth gets':f>.9?'About as much sunlight as Earth gets':f>=.1?Math.round(f*100)+'% of the sunlight Earth gets':'1/'+ip(1/f)+' of the sunlight Earth gets';
 const wd=w>=1.1?'looks '+num(w)+' times as wide as the Sun does from Earth':w>.9?'looks about as wide as the Sun does from Earth':'looks '+(w>=.1?Math.round(w*100)+'%':'1/'+ip(1/w))+' as wide as the Sun does from Earth';
 return lt.replace(/^About /,'')+'. '+who+' '+wd.replace('the Sun does',ref)+'.'}
// Sol: the Sun from this world today (real distance from the Sun, see realdist.js). The Sun is about
// 400,000 times brighter than the full Moon from Earth, so even from far out it outshines it.
function sunFrom(b){if(b.sun||!S.curSys||!S.curSys.sol)return null;const d=sunAU(b);if(!(d>0)||Math.abs(d-1)<.03)return null;
 const f=1/(d*d),m=4e5*f;
 return ['The Sun from here','About '+lightPhrase(f,1/d,'The Sun','it does')+(d>4?' It still shines about '+(m>=1e3?Math.round(m/1e3)*1e3:Math.round(m/10)*10).toLocaleString()+' times brighter than the full Moon does on Earth.':'')]}
function starRows(b){const [,sp,L]=b.st,si=specInfo(sp),r=[['Type',b.type]];
 if(L>0)r.push(['Brightness',L>=1?num(L)+' times the Sun':'1/'+Math.round(1/L).toLocaleString()+' of the Sun']);
 if(TEFF[si.c])r.push(['Surface',si.c==='D'?'White dwarf, very hot and tiny':'About '+(Math.round((TEFF[si.c]-273)/100)*100).toLocaleString()+' °C, typical for its type']);
 if(b.ly!=null){r.push(['From Earth',num(b.ly)+' light-years']);r.push(lightRow(b.ly))}
 // where to look for it from Earth: constellation, and whether you need binoculars or a telescope (skyspot.js)
 const R=S.curSys&&S.curSys.real,sk=R&&skyText(R[2],L,b.ly);if(sk)r.push(['In our sky',sk]);
 return r}
function rows(b){if(b.ex)return exoRows(b);if(b.st)return starRows(b);const k=b.sun&&S.curSys&&S.curSys.sol?'Sun':b.name;if(S.curSys&&S.curSys.sol&&SCAN_DATA[k]){const s=sunFrom(b);return s?[...SCAN_DATA[k],s]:SCAN_DATA[k]}if(S.curSys&&S.curSys.lm&&LM_DATA[b.name])return LM_DATA[b.name];
 const r=[['Type',b.type]];
 if(!b.sun&&!b.moon&&b.body&&b.obj&&S.sunMesh){const d=b.obj.position.length();if(d>0&&!(S.curSys&&S.curSys.lm))r.push(['From its star','About '+((d/AU)**2).toFixed(d<AU?2:1)+' AU'])}
 return r}
function label(){const n=S.nearBody;btn.firstChild.textContent=n?(isScanned(n)?'Scanned ✓ ':'Scan ')+n.name+(isTouch?'':'  ('+keyLabel('scan')+')'):''}
// Scan the nearest body, or a given one (the guided tour passes its stop, which may not be the nearest: Earth's Moon).
const P=new V3(),inRange=b=>S.bodies.includes(b)&&b.obj.getWorldPosition(P).distanceTo(ship.position)-b.r<b.r*4+20;
function start(b=S.nearBody){if(!b||!inRange(b)||job||S.mode!=='system'||S.trans||isScanned(b))return;job={b,t:0,stop:sfx('scan',DUR)};btn.classList.add('busy')}
function finish(b){scans.add(keyOf(b));save('spx_scans',[...scans]);const n=count(),N=S.bodies.length;scanN[sysKey()]=N;save('spx_scanN',scanN);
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
// A body's width in Earth widths, and whether that is an estimate: Sol from the NASA sheet, exoplanets from the catalogue
// (measured only for planets found crossing their star; otherwise worked out from the mass).
function widthE(b){if(b.ex){const {q,Re,rEst}=b.ex;return Re?[Re,rEst||!q[3]||q[7]!=='transit']:null}
 if(S.curSys&&S.curSys.sol){const km=kmOf(b);return km?[km/EARTH_KM,false]:null}return null}
export {isScanned,kmOf,lightRow,scanInfo,scans,start as scanStart,widthE};
