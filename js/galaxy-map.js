// Galaxy map overlay: pan, zoom, pick a star, set course.
import {$} from './core.js';
import {visSys} from './catalog.js';
import {haze} from './textures.js';
import {ship} from './ship.js';
import {S,tmp} from './state.js';
import {CLS,sysFact,sysType} from './systems.js';
import {startTrans} from './world.js';
import {setLock} from './labels.js';
import {setSteer} from './input.js';
import {toggleMap} from './universe-map.js';

// ===== Galaxy map =====
const gc=$('gc'),gx=gc.getContext('2d'),gv={s:.45,cx:0,cz:0};let gsel=null,gInit=false;
const shipG=()=>S.mode==='galaxy'?ship.position:S.curSys.pos;
const g2s=(x,z,W,H)=>[W/2+(x-gv.cx)*gv.s,H/2+(z-gv.cz)*gv.s];
function gFit(){gv.s=Math.min(gc.clientWidth,gc.clientHeight)*.46/(S.cur.R*1.1);gv.cx=0;gv.cz=0;drawG()}
function gZoom(f,sx,sy){const W=gc.clientWidth,H=gc.clientHeight;if(sx==null){sx=W/2;sy=H/2}const wx=gv.cx+(sx-W/2)/gv.s,wz=gv.cz+(sy-H/2)/gv.s;gv.s=Math.max(.06,Math.min(10,gv.s*f));gv.cx=wx-(sx-W/2)/gv.s;gv.cz=wz-(sy-H/2)/gv.s;drawG()}
function drawG(){if(!S.gOpen)return;const W=gc.clientWidth,H=gc.clientHeight,dp=Math.min(devicePixelRatio,2);gc.width=W*dp;gc.height=H*dp;const x=gx;x.setTransform(dp,0,0,dp,0,0);x.clearRect(0,0,W,H);
 const half=S.cur.R*1.2,[hx,hy]=g2s(-half,-half,W,H);x.globalCompositeOperation='lighter';x.globalAlpha=.45;x.drawImage(haze(S.cur).image,hx,hy,half*2*gv.s,half*2*gv.s);x.globalAlpha=1;x.globalCompositeOperation='source-over';
 const names=gv.s>.55;let named=0;x.textAlign='left';
 const boxes=[],lbl=[],ord=S.systems.filter(s=>s.sol||s.lm).concat(S.systems.filter(s=>s.real&&s.real[4].length),S.systems.filter(s=>s.real&&!s.real[4].length),S.systems.filter(s=>!s.sol&&!s.lm&&!s.real));for(const s of ord){const[px,py]=g2s(s.pos.x,s.pos.z,W,H);if(px<-30||py<-30||px>W+30||py>H+30)continue;const c=s.lm?s.lm.col:CLS[s.cls].c,rad=s.lm?3.6:gv.s>1.2?2.6:1.7;
  x.fillStyle=`rgb(${c[0]*255|0},${c[1]*255|0},${c[2]*255|0})`;x.beginPath();x.arc(px,py,rad,0,6.283);x.fill();
  if(visSys.has(S.cur.id+':'+s.i)){x.strokeStyle='#ffb347';x.lineWidth=1;x.beginPath();x.arc(px,py,rad+3,0,6.283);x.stroke()}
  if(s.lm||s.sol||(names&&named<90)){x.font=(s.lm||s.sol?'500 12px':'11px')+' "Exo 2",sans-serif';const tw=x.measureText(s.name).width,bx=[px+5,py-8,px+9+tw,py+6];
   if(boxes.some(q=>bx[0]<q[2]&&bx[2]>q[0]&&bx[1]<q[3]&&bx[3]>q[1]))continue;boxes.push(bx);if(!s.lm&&!s.sol)named++;
   lbl.push([s,px,py,x.font])}}
 for(const[s,px,py,f]of lbl){x.font=f;if(s.lm||s.sol){x.lineWidth=3;x.strokeStyle='rgba(2,4,10,.9)';x.strokeText(s.name,px+7,py+4)}x.fillStyle=s.lm?'#ffc8f4':s.sol?'#fff2b0':'rgba(227,241,255,.72)';x.fillText(s.name,px+7,py+4)}
 const sp=shipG(),[sx,sy]=g2s(sp.x,sp.z,W,H);
 const tg=S.lock&&S.lock.sys;if(tg){const[bx,by]=g2s(tg.pos.x,tg.pos.z,W,H);x.setLineDash([5,5]);x.strokeStyle='#ffb347';x.lineWidth=1.5;x.beginPath();x.moveTo(sx,sy);x.lineTo(bx,by);x.stroke();x.setLineDash([])}
 if(gsel){const[px,py]=g2s(gsel.pos.x,gsel.pos.z,W,H);x.strokeStyle='#ffb347';x.lineWidth=2;x.beginPath();x.arc(px,py,10,0,6.283);x.stroke()}
 const f=tmp.set(0,0,-1).applyQuaternion(ship.quaternion);x.save();x.translate(sx,sy);x.rotate(Math.atan2(f.z,f.x));x.fillStyle='#7fe3ff';x.beginPath();x.moveTo(11,0);x.lineTo(-7,7);x.lineTo(-3,0);x.lineTo(-7,-7);x.closePath();x.fill();x.restore();
 x.fillStyle='#7fe3ff';x.font='500 12px "Exo 2",sans-serif';x.fillText('You',sx+12,sy-9);
 const ly=gv.s>1.5?500:gv.s>.4?2000:gv.s>.12?10000:25000,px=ly/S.lyU*gv.s;x.strokeStyle='rgba(127,227,255,.7)';x.lineWidth=1.5;x.beginPath();x.moveTo(W-16-px,H-18);x.lineTo(W-16,H-18);x.stroke();x.textAlign='right';x.fillStyle='rgba(127,227,255,.85)';x.font='12px "Exo 2",sans-serif';x.fillText(ly.toLocaleString()+' ly',W-16,H-24)}
function renderG(){const i=$('ginfo');if(!gsel){i.style.display='none';return}i.style.display='block';$('gn').textContent=gsel.name;$('gty').textContent=sysType(gsel)+(visSys.has(S.cur.id+':'+gsel.i)?' · visited':'');
 $('gd').textContent=Math.round(gsel.pos.distanceTo(shipG())*S.lyU).toLocaleString()+' light-years from you';$('gf').textContent=sysFact(gsel);const b=$('gGo'),here=S.mode==='system'&&S.curSys===gsel;b.disabled=here;b.textContent=here?'You are here':'Set course'}
function toggleG(){if(S.trans)return;S.gOpen=!S.gOpen;$('gmap').classList.toggle('open',S.gOpen);if(S.gOpen){setSteer(false);$('gmt').textContent=S.cur.name;if(!gInit){gInit=true;const sp=shipG();gv.s=.45;gv.cx=sp.x;gv.cz=sp.z}gsel=S.lock&&S.lock.sys||gsel;renderG();drawG()}}
{const ps=new Map();let moved=0,pinch=0;
 gc.addEventListener('pointerdown',e=>{gc.setPointerCapture(e.pointerId);ps.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;if(ps.size===2){const[a,b]=[...ps.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y)}});
 gc.addEventListener('pointermove',e=>{const p=ps.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(ps.size===1){gv.cx-=dx/gv.s;gv.cz-=dy/gv.s;moved+=Math.abs(dx)+Math.abs(dy);p.x=e.clientX;p.y=e.clientY;drawG()}
  else if(ps.size===2){p.x=e.clientX;p.y=e.clientY;const[a,b]=[...ps.values()],d=Math.hypot(a.x-b.x,a.y-b.y),r=gc.getBoundingClientRect();if(pinch)gZoom(d/pinch,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);pinch=d;moved=99}});
 const up=e=>{if(!ps.has(e.pointerId))return;ps.delete(e.pointerId);if(ps.size<2)pinch=0;
  if(e.type==='pointerup'&&moved<8&&ps.size===0){const r=gc.getBoundingClientRect(),W=r.width,H=r.height;let best=null,bd=24;for(const s of S.systems){const[px,py]=g2s(s.pos.x,s.pos.z,W,H),d=Math.hypot(px-(e.clientX-r.left),py-(e.clientY-r.top))-(s.lm||s.sol?6:0);if(d<bd){bd=d;best=s}}gsel=best;renderG();drawG()}};
 gc.addEventListener('pointerup',up);gc.addEventListener('pointercancel',up);
 gc.addEventListener('wheel',e=>{e.preventDefault();const r=gc.getBoundingClientRect();gZoom(e.deltaY<0?1.2:1/1.2,e.clientX-r.left,e.clientY-r.top)},{passive:false})}
$('gzIn').addEventListener('click',()=>gZoom(1.6));$('gzOut').addEventListener('click',()=>gZoom(1/1.6));$('gFit').addEventListener('click',gFit);
$('gClose').addEventListener('click',toggleG);$('gUni').addEventListener('click',()=>{toggleG();toggleMap()});
$('gGo').addEventListener('click',()=>{if(!gsel)return;const t=gsel;toggleG();if(S.mode==='system'){S.pendLock=t;startTrans('leave')}else if(S.mode==='galaxy')setLock({sys:t})});
export {drawG,toggleG};
