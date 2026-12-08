// Entry point: touch layout, resize, the main loop and service worker registration.
// Load every module in the original order, so all listeners are registered.
import './core.js';
import './catalog.js';
import './textures.js';
import './renderer.js';
import './shaders.js';
import './sky.js';
import './ship.js';
import './streaks.js';
import './audio.js';
import './state.js';
import './systems.js';
import './galaxy.js';
import './world.js';
import './labels.js';
import './input.js';
import './flight.js';
import './universe-map.js';
import './galaxy-map.js';
import './keybinds.js';
import './settings.js';
import './credits.js';
import {$,isTouch} from './core.js';
import {visSys} from './catalog.js';
import {PR,bloom,cam,composer,ren,scene} from './renderer.js';
import {starMats} from './shaders.js';
import {sky,skyGals} from './sky.js';
import {hull,ship} from './ship.js';
import {sMat,updStreaks} from './streaks.js';
import {ac,eng,engG,sound} from './audio.js';
import {AU,S,camQ,fwd,off,pv,st,tmp,tmp3,v2} from './state.js';
import {sysFact,sysType} from './systems.js';
import {enterGalaxy,enterSystem,leaveSystem} from './world.js';
import {LP,assignLabels} from './labels.js';
import {fly,move} from './flight.js';
import {drawMap} from './universe-map.js';
import {drawG} from './galaxy-map.js';
import {keyLabel} from './keybinds.js';
import {credit} from './credits.js';
import {solTick} from './solar.js';

if(isTouch){document.body.classList.add('touch');$('ctlD').style.display='none';$('ctlT').style.display='';$('hint').textContent='Left thumb steers, right thumb throttles'}
// ===== Loop =====
function resize(){const W=innerWidth,H=innerHeight;ren.setSize(W,H,false);if(S.gOpen)drawG();if(composer){composer.setSize(W,H);bloom.resolution.set(W*PR*.5,H*PR*.5)}cam.aspect=W/H;cam.updateProjectionMatrix();if(S.mapOpen)drawMap()}
addEventListener('resize',resize);resize();enterGalaxy('mw');
let last=performance.now(),frame=0,flashed=false,time=0;
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;frame++;time+=dt;
 let I=0;
 if(S.trans){const t=S.trans;t.t+=dt;const p=t.t;
  if(t.kind==='jump')I=p<.9?(p/.9)**2:p<2.4?1:p<3.1?1-(p-2.4)/.7:0;else I=.6*Math.sin(Math.PI*Math.min(1,p/t.dur));
  if(p>t.swap&&!t.done){t.done=true;flashed=false;if(t.kind==='jump')enterGalaxy(t.payload,t.from);else if(t.kind==='enter')enterSystem(t.payload);else leaveSystem()}
  const hide=t.kind==='jump'&&p>1&&p<2.35;if(S.galRoot)S.galRoot.visible=S.mode==='galaxy'&&!hide;skyGals.visible=!hide;
  if(p>(t.kind==='jump'?2.35:t.swap)&&!flashed){flashed=true;const f=$('flash');f.classList.add('on');requestAnimationFrame(()=>requestAnimationFrame(()=>f.classList.remove('on')))}
  move(dt,(S.mode==='galaxy'?20:8)*(1-I));if(p>=t.dur){S.trans=null;skyGals.visible=true;if(t.kind==='jump'){st.speed=10;st.thr=.4}}
 }else{if(S.started&&!S.mapOpen&&!S.gOpen)fly(dt);else st.boost=false;move(dt,st.speed)}
 if(I>0||sMat.opacity>0)updStreaks(dt,I);
 scene.background.setRGB(.02+.03*I,.032+.06*I,.07+.14*I);
 const cruise=S.mode==='galaxy'?45:24,sf=Math.min(1,st.speed/cruise),boost=st.boost&&!S.trans;
 // world animation
 if(S.mode==='system'){for(const m of S.suns)m.material.uniforms.uTime.value=time;const ud=S.sysRoot&&S.sysRoot.userData;
  if(ud){if(ud.disk)ud.disk.material.uniforms.uTime.value=time;if(ud.ph)ud.ph.quaternion.copy(cam.quaternion);if(ud.pulse){const k=26+22*Math.abs(Math.sin(time*5));ud.pulse.scale.set(k,k,1)}if(ud.orb)for(const o of ud.orb){o.a+=o.v*dt;o.s.position.set(Math.cos(o.a)*o.rr,Math.sin(o.a)*o.rr*o.inc,Math.sin(o.a)*o.rr)}}
  solTick(dt,cam);
  for(const b of S.bodies){if(b.moon){b.moon.a+=b.moon.s*dt;const pp=b.moon.p.position;b.obj.position.set(pp.x+Math.cos(b.moon.a)*b.moon.d,pp.y+Math.sin(b.moon.a*.7)*b.moon.d*.08,pp.z+Math.sin(b.moon.a)*b.moon.d)}
   if(b.body){b.body.rotation.y+=b.spin*dt*.3;if(b.body.userData.clouds)b.body.userData.clouds.rotation.y+=b.spin*dt*.4}}
}
 if(bloom){const gm=S.mode==='galaxy';bloom.strength=gm?.35:.7;bloom.threshold=gm?.75:.88;if(bloom.highPassUniforms)bloom.highPassUniforms.luminosityThreshold.value=bloom.threshold}
 if(S.mode==='galaxy'&&S.galRoot&&S.galRoot.userData.hz){const R=S.cur.R,dc=Math.hypot(ship.position.x,ship.position.z),h=Math.abs(ship.position.y);S.galRoot.userData.hz.opacity=.05+.25*Math.min(1,Math.max(0,(dc-R*.9)/(R*.8)))+.2*Math.min(1,Math.max(0,(h-R*.12)/(R*.5)))}
 // camera
 camQ.slerp(ship.quaternion,1-Math.exp(-dt*8));off.set(0,.34,1.6+sf*.25+(boost?.45:0)).applyQuaternion(camQ);cam.position.copy(ship.position).add(off);cam.quaternion.copy(camQ);
 const sh=(boost?.012:0)+(S.trans&&S.trans.kind==='jump'&&S.trans.t<.9?S.trans.t*.03:0);if(sh)cam.position.add(off.set((Math.random()-.5)*sh,(Math.random()-.5)*sh,0));
 const fov=62+(boost?12:0)+40*I;if(Math.abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*(1-Math.exp(-dt*5));cam.updateProjectionMatrix()}
 const sScale=ren.getDrawingBufferSize(v2).y/(2*Math.tan(cam.fov*Math.PI/360));for(const m of starMats)m.uniforms.uScale.value=sScale;
 hull.rotation.z+=(st.y*.5-hull.rotation.z)*(1-Math.exp(-dt*5));
 const pm=ship.userData.plMat;pm.uniforms.uA.value=.25+sf*.75+(boost?.6:0)+I;pm.uniforms.uBoost.value=boost||I>0?1:0;for(const m of ship.userData.plumes)m.scale.set(1,1,.4+sf*.9+(boost?1.4:0)+I*2);
 const blink=(time%1.4)<.12;hull.children.forEach(c=>{if(c.userData.nav)c.visible=blink||(time%1.4>.3&&time%1.4<.42)});
 sky.position.copy(cam.position);
 if(ac&&engG){engG.gain.value=sound&&S.started?.022+sf*.035+(boost?.04:0):0;eng.frequency.value=40+sf*45+(boost?35:0)}
 // proximity & HUD
 if(frame%5===0&&!S.trans){S.nearSys=null;S.nearBody=null;fwd.set(0,0,-1).applyQuaternion(ship.quaternion);
  if(S.mode==='galaxy'){let bd=12;for(const s of S.systems){const d=s.pos.distanceTo(ship.position);if(d<bd){bd=d;S.nearSys=s}}}
  else{let bd=1e9;for(const b of S.bodies){const d=b.obj.getWorldPosition(tmp).distanceTo(ship.position)-b.r;if(d<b.r*4+20&&d<bd){bd=d;S.nearBody=b}}}
  S.cand=null;if(!S.lock){let bs=1e9;const gal=S.mode==='galaxy';for(const s of gal?S.systems:S.bodies){const p=gal?s.pos:s.obj.getWorldPosition(tmp3);tmp.copy(p).sub(ship.position);const d=tmp.length();if(d>(gal?1100:2200)||d<(s.r||0)+2)continue;const c=tmp.dot(fwd)/d;if(c<.94)continue;const sc=d*(1+(1-c)*30)*(s.lm?.5:1);if(sc<bs){bs=sc;S.cand=s}}if(S.cand===S.nearSys||S.cand===S.nearBody)S.cand=null}
  const act=$('act'),out=S.mode==='system'&&ship.position.length()>S.sysEdge,K=a=>isTouch?'':'  ('+keyLabel(a)+')';S.actState=null;
  if(S.mode==='galaxy'&&S.nearSys&&!S.lock){S.actState='enter';act.textContent=(S.nearSys.lm?'Explore ':'Enter the ')+S.nearSys.name+(S.nearSys.lm?'':' system')+K('enter')}
  else if(out&&!S.lock){S.actState='leave';act.textContent='Leave this '+(S.curSys.lm?'area':'system')+K('leave')}
  else if(S.lock){S.actState='cancel';act.textContent='Autopilot to '+(S.lock.sys||S.lock.body).name+' · cancel'+K('lock')}
  else if(S.cand){S.actState='lock';act.textContent=(S.mode==='galaxy'?'Lock on ':'Fly to ')+S.cand.name+K('lock')}
  act.style.display=S.actState?'block':'none';
  const pc=$('pcard'),card=(n,t,f,im)=>{pc.style.display='block';$('pn').textContent=n;$('pt').textContent=t;$('pf').textContent=f;$('pcr').textContent=im?credit(im):''};
  if(S.nearBody)card(S.nearBody.name,S.nearBody.type,S.nearBody.fact);else if(S.mode==='galaxy'&&S.nearSys)card(S.nearSys.name,sysType(S.nearSys)+(visSys.has(S.cur.id+':'+S.nearSys.i)?' · visited':''),sysFact(S.nearSys),S.nearSys.lm&&S.nearSys.lm.img);
  else if(S.mode==='system'&&S.curSys.lm)card(S.curSys.name,S.curSys.lm.sub,S.curSys.lm.fact,S.curSys.lm.img);else pc.style.display='none';
  const w=$('warn');if(S.mode==='galaxy'&&ship.position.length()>S.cur.R*1.8){w.style.display='block';w.textContent='Leaving the galaxy. Open the map to jump to another one.'}else w.style.display='none';
  if(frame%15===0)assignLabels();if(S.gOpen&&frame%30===0)drawG()}
 const W=innerWidth,H=innerHeight,hudTop=$('hudTR').getBoundingClientRect().bottom+6;
 for(const l of LP){if(!l.item)continue;const p=l.item.obj?l.item.obj.getWorldPosition(pv):pv.copy(l.item.p);p.project(cam);const vis=p.z<1&&!S.trans&&!S.mapOpen&&!S.gOpen&&Math.abs(p.x)<1.05&&Math.abs(p.y)<1.05&&(-p.y*.5+.5)*H>hudTop;l.d.style.display=vis?'block':'none';if(vis)l.d.style.transform=`translate(${(p.x*.5+.5)*W}px,${(-p.y*.5+.5)*H}px)`}
 if(frame%4===0){const v=S.trans?I*(S.mode==='galaxy'?2e4:600):st.speed;$('spdv').textContent=S.mode==='galaxy'?Math.round(v*S.lyU).toLocaleString():Math.round(v/AU*499).toLocaleString();
  const tb=$('thrbar');tb.style.width=(boost?100:st.thr*100)+'%';tb.classList.toggle('boost',boost);$('gfill').style.height=(boost?100:st.thr*82)+'%';$('gfill').style.background=boost?'var(--amber)':''}
 if(composer)composer.render();else ren.render(scene,cam)}
requestAnimationFrame(loop);
try{if('serviceWorker'in navigator&&!/claude\.ai|claudeusercontent/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
