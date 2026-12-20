// Our Sun in the sky of other stars: inside any other star system of the Milky Way, the Sun is drawn as a star in its real
// direction (both are placed from real catalog positions), with a label giving its distance. Tap the label for how bright
// the Sun looks from here (apparent magnitude m = 4.83 + 5·log10(d / 10 pc)) and how old its light is when it arrives.
import {$,ADD,T,V3} from './core.js';
import {cam} from './renderer.js';
import {dotTex} from './textures.js';
import {sky} from './sky.js';
import {S} from './state.js';

const SKYR=14000*.86,LY_PC=3.2616;
const spr=new T.Sprite(new T.SpriteMaterial({map:dotTex,color:0xfff1c8,transparent:true,blending:ADD,depthWrite:false,depthTest:false}));
spr.visible=false;spr.renderOrder=2;sky.add(spr);
const lab=document.createElement('div');lab.id='homeStar';lab.className='bcn';
const nm=document.createElement('b'),sub=document.createElement('span'),more=document.createElement('i');
nm.textContent='Our Sun';lab.append(nm,sub,more);$('labels').append(lab);
let open=false,forSys=null,dir=new V3(),info=null;
lab.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();open=!open;lab.classList.toggle('open',open)});

const sol=()=>S.cur&&S.cur.id==='mw'?S.systems.find(s=>s.sol):null;
const fmt=ly=>ly<10?ly.toFixed(1):Math.round(ly).toLocaleString();
function looks(m){
 if(m<-1)return 'one of the brightest stars in the sky';
 if(m<1.5)return 'a bright star, easy to spot';
 if(m<4)return 'a plain star, easy to see on a clear night';
 if(m<6.5)return 'a faint star, only visible from a dark sky';
 if(m<10)return 'too faint to see without binoculars';
 return 'far too faint to see without a big telescope'}
function setup(s){forSys=s;const h=sol();info=null;if(!h)return;
 dir.copy(h.pos).sub(s.pos);const ly=s.real&&s.real[1]?s.real[1]:dir.length()*S.lyU;dir.normalize();
 const m=4.83+5*Math.log10(ly/LY_PC/10);info={ly,m};
 sub.textContent=fmt(ly)+' ly';
 more.textContent=`Magnitude ${m.toFixed(1)}: ${looks(m)}. The sunlight reaching you here left the Sun ${fmt(ly)} years ago.`;
 // brighter suns get a bigger glow; past naked-eye limit only the marker shows
 const k=m<6.5?Math.min(1,Math.max(.18,(6.5-m)/7)):0;spr.material.opacity=k?.55+.45*k:0;spr.scale.setScalar(SKYR*(.006+.016*k));
 spr.position.copy(dir).multiplyScalar(SKYR)}
const p=new V3();
S.homeStar=(W,H,hudTop)=>{
 const s=S.mode==='system'&&S.curSys&&!S.curSys.sol&&S.cur&&S.cur.id==='mw'?S.curSys:null;
 if(s!==forSys){open=false;lab.classList.remove('open');if(s)setup(s);else forSys=null}
 const on=!!(s&&info)&&!S.trans&&!S.mapOpen&&!S.gOpen;spr.visible=on&&spr.material.opacity>0;
 if(!on){lab.style.display='none';return}
 p.copy(cam.position).addScaledVector(dir,SKYR).project(cam);
 const y=(-p.y*.5+.5)*H;
 if(p.z>=1||Math.abs(p.x)>1.02||Math.abs(p.y)>1.02||y<hudTop){lab.style.display='none';return}
 lab.style.display='block';lab.style.transform=`translate(${(p.x*.5+.5)*W-5}px,${y-9}px)`};
export {};
