// Constellations: the 88 IAU stick figures and names drawn on Sol's sky, lined up with the real Milky Way panorama.
// K (rebindable) or the Constellations button turns them on and off (saved as spx_const). Only in Sol, because the
// figures are the view from Earth; from other stars the same stars would make different shapes.
import {$,T,isTouch,load,save} from './core.js';
import {S} from './state.js';
import {sky,galDir} from './sky.js';
import {actionOf,keyLabel,onBindsChange} from './keybinds.js';
import {CONST} from './constellations.js';

const R=14000*.9;let grp=null,on=!!load('spx_const',false);
function label(name){const c=document.createElement('canvas'),x=c.getContext('2d'),f=40;x.font='500 '+f+'px "Exo 2",system-ui,sans-serif';
 const w=Math.ceil(x.measureText(name).width)+16;c.width=w;c.height=f+16;x.font='500 '+f+'px "Exo 2",system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';
 x.shadowColor='rgba(0,0,0,.9)';x.shadowBlur=8;x.fillStyle='rgba(150,200,255,.8)';x.fillText(name,w/2,c.height/2);
 const t=new T.CanvasTexture(c),m=new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,sizeAttenuation:false}),s=new T.Sprite(m);s.userData.ar=w/c.height;return s}
function build(){grp=new T.Group();const p=[];
 for(const k of CONST)for(const pl of k.s)for(let i=0;i+3<pl.length;i+=2){const a=galDir(pl[i],pl[i+1]).multiplyScalar(R),b=galDir(pl[i+2],pl[i+3]).multiplyScalar(R);p.push(a.x,a.y,a.z,b.x,b.y,b.z)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 const ln=new T.LineSegments(g,new T.LineBasicMaterial({color:new T.Color(.45,.68,1),transparent:true,opacity:.42,depthWrite:false}));grp.add(ln);
 const seen=new Set();for(const k of CONST){if(seen.has(k.n))continue;seen.add(k.n);const s=label(k.n);s.position.copy(galDir(k.a[0],k.a[1]).multiplyScalar(R*.99));grp.add(s)}
 sizeLabels();grp.renderOrder=0;sky.add(grp)}
// Labels keep a fixed size on screen (sizeAttenuation off: scale is a fraction of the screen height).
function sizeLabels(){if(!grp)return;const h=(isTouch?13:14)/innerHeight*2;for(const s of grp.children)if(s.isSprite)s.scale.set(h*s.userData.ar,h,1)}
addEventListener('resize',sizeLabels);
const avail=()=>S.mode==='system'&&S.curSys&&S.curSys.sol&&!S.trans;
const btn=document.createElement('button');btn.id='constB';document.body.appendChild(btn);
for(const e of ['pointerdown','click'])btn.addEventListener(e,ev=>ev.stopPropagation());
function setOn(v){on=v;save('spx_const',on);txt();if(on){const t=$('scanT');if(t){t.textContent='Constellations as seen from Earth';t.classList.add('on');setTimeout(()=>t.classList.remove('on'),3000)}}}
function txt(){btn.textContent=(on?'Hide':'Show')+' constellations'+(isTouch?'':' ('+keyLabel('const')+')');btn.classList.toggle('on',on)}
btn.addEventListener('click',()=>setOn(!on));onBindsChange(txt);txt();
addEventListener('keydown',e=>{if(!S.started||S.keysOpen||S.credOpen||S.gOpen||S.mapOpen||(e.target&&e.target.tagName==='INPUT'))return;if(actionOf(e.code)==='const'&&avail())setOn(!on)});
let last='';
function tick(){requestAnimationFrame(tick);const a=avail()&&S.started,show=a&&on;
 if(show&&!grp)build();if(grp)grp.visible=show;const k=a?'b':'';if(k!==last){last=k;btn.style.display=a?'block':'none'}}
requestAnimationFrame(tick);
