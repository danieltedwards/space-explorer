// Universe map overlay.
import {$,rng} from './core.js';
import {GAL,byId,visSys,visited} from './catalog.js';
import {haze} from './textures.js';
import {credit,thumb} from './credits.js';
import {S,fmtDist} from './state.js';
import {startTrans} from './world.js';
import {setSteer} from './input.js';
import {toggleG} from './galaxy-map.js';

// ===== Universe map =====
const mc=$('mc'),mx2=mc.getContext('2d');
function mpos(g,W,H){const k=Math.min(W,H)*.42/Math.log10(1+6e7/2e4),rr=g.dist?Math.log10(1+g.dist/2e4)*k:0;const cx=W/2+(W>700?Math.min(140,W*.1):0);return[cx+Math.cos(g.ang)*rr,H/2+Math.sin(g.ang)*rr,k,cx]}
function drawMap(){const W=mc.clientWidth,H=mc.clientHeight,d=Math.min(devicePixelRatio,2);mc.width=W*d;mc.height=H*d;const x=mx2;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);
 const sr2=rng(8);x.fillStyle='rgba(220,235,255,.5)';for(let i=0;i<220;i++){x.fillRect(sr2()*W,sr2()*H,sr2()<.1?1.5:1,sr2()<.1?1.5:1)}
 const[,,k,CX]=mpos(GAL[0],W,H);x.font='12px "Exo 2",sans-serif';x.lineWidth=1;
 for(const[dd,l]of[[1e5,'100,000 ly'],[1e6,'1 million ly'],[1e7,'10 million ly'],[3e7,'30 million ly'],[6e7,'60 million ly']]){const rr=Math.log10(1+dd/2e4)*k;x.strokeStyle='rgba(127,227,255,.14)';x.beginPath();x.arc(CX,H/2,rr,0,6.283);x.stroke();x.fillStyle='rgba(127,227,255,.5)';x.textAlign='center';x.fillText(l,CX,H/2-rr-5)}
 if(S.sel&&S.sel!==S.cur.id){const a=mpos(S.cur,W,H),b=mpos(byId[S.sel],W,H);x.setLineDash([6,6]);x.strokeStyle='#ffb347';x.lineWidth=1.5;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke();x.setLineDash([]);x.lineWidth=1}
 for(const g of GAL){const[px,py]=mpos(g,W,H),s=9+Math.log10(g.dia/1e4)*9;
  x.globalCompositeOperation='lighter';const ti=g.img&&thumb(g.img);if(ti&&ti.complete&&ti.naturalWidth)x.drawImage(ti,px-s*1.15,py-s*1.15,s*2.3,s*2.3);else{x.drawImage(haze(g).image,px-s,py-s,s*2,s*2);if(ti&&!ti.onload)ti.onload=()=>{if(S.mapOpen)drawMap()}}x.globalCompositeOperation='source-over';
  if(g.id===S.cur.id||g.id===S.sel){x.strokeStyle=g.id===S.sel?'#ffb347':'#7fe3ff';x.lineWidth=1.5;x.beginPath();x.arc(px,py,s*.75+6,0,6.283);x.stroke();x.lineWidth=1}
  const right=Math.cos(g.ang)>=0||!g.dist,lx=g.dist?px+(right?1:-1)*(s*.75+10):px,ly=g.dist?py+4:py+s*.75+20;x.textAlign=g.dist?(right?'left':'right'):'center';
  x.font='500 13px "Exo 2",sans-serif';x.fillStyle=visited.has(g.id)?'#e3f1ff':'rgba(227,241,255,.6)';x.fillText(g.name,lx,ly);
  x.font='11px "Exo 2",sans-serif';x.fillStyle=g.id===S.cur.id?'#7fe3ff':'rgba(227,241,255,.45)';x.fillText(g.id===S.cur.id?'You are here':visited.has(g.id)?'Visited':'Uncharted',lx,ly+14)}}
function renderInfo(){const g=byId[S.sel||S.cur.id];$('iname').textContent=g.name;$('itype').textContent=g.type;$('idist').textContent=g.dist?fmtDist(g.dist)+' from the Milky Way':'Home galaxy';$('isize').textContent=g.size;$('istars').textContent=g.stars;$('inote').textContent=g.note;$('icr').textContent=g.img?credit(g.img):'';
 $('ivis').textContent=[...visSys].filter(k=>k.startsWith(g.id+':')).length.toString();const j=$('ijump');j.disabled=g.id===S.cur.id;j.firstChild.textContent=g.id===S.cur.id?'You are here':'Jump to light speed'}
function toggleMap(){if(S.trans)return;S.mapOpen=!S.mapOpen;$('map').classList.toggle('open',S.mapOpen);if(S.mapOpen){setSteer(false);if(!S.sel)S.sel=S.cur.id;renderInfo();drawMap()}}
mc.addEventListener('click',e=>{const b=mc.getBoundingClientRect();let best=null,bd=34;for(const g of GAL){const[px,py]=mpos(g,b.width,b.height),d=Math.hypot(px-(e.clientX-b.left),py-(e.clientY-b.top));if(d<bd){bd=d;best=g}}if(best){S.sel=best.id;renderInfo();drawMap()}});
$('ijump').addEventListener('click',()=>S.sel&&startTrans('jump',S.sel));$('mClose').addEventListener('click',toggleMap);$('bMap').addEventListener('click',()=>{if(S.started){if(S.mapOpen)toggleMap();toggleG()}});
export {drawMap,toggleMap};
