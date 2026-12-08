// Canvas textures: star dot, nebula cloud, galaxy haze.
import {T,ctex,gauss,hash,rng} from './core.js';
import {starCol,starPos} from './catalog.js';

// ===== Textures =====
const dotTex=ctex(64,64,(x,s)=>{const g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.22,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,s,s)});
const cloudTex=ctex(128,128,(x,s)=>{const r=rng(99);x.globalCompositeOperation='lighter';for(let i=0;i<26;i++){const px=s/2+gauss(r)*s*.08,py=s/2+gauss(r)*s*.08,rad=s*(.06+r()*.14),g=x.createRadialGradient(px,py,0,px,py,rad);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,s,s)}});
const hazeCache={};
function haze(g){if(hazeCache[g.id])return hazeCache[g.id];
 const s=256,c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d'),r=rng(hash(g.id)+7),o=[0,0,0,0],half=g.R*1.2;
 x.globalCompositeOperation='lighter';x.globalAlpha=.07;
 for(let i=0;i<7000;i++){starPos(g,r,o);const k=starCol(g,r,o[3]);x.fillStyle=`rgb(${k[0]*255|0},${k[1]*255|0},${k[2]*255|0})`;x.beginPath();x.arc((o[0]/half*.5+.5)*s,(o[2]/half*.5+.5)*s,2.2,0,6.283);x.fill()}
 x.globalAlpha=1;const gr=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s*.12);gr.addColorStop(0,'rgba(255,235,200,.5)');gr.addColorStop(1,'rgba(255,235,200,0)');x.fillStyle=gr;x.fillRect(0,0,s,s);
 return hazeCache[g.id]=new T.CanvasTexture(c)}
export {cloudTex,dotTex,haze};
