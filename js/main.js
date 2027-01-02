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
import './scan.js';
import './tour.js';
import './photo.js';
import './constsky.js';
import './home.js';
import './resume.js';
import './history.js';
import './helio.js';
import './goals.js';
import './daily.js';
import './quiz.js';
import './look.js';
import './directory.js';
import './sysmap.js';
import './tips.js';
import './homestar.js';
import './timewarp.js';
import './transits.js';
import {$,V3,isTouch} from './core.js';
const moonV=new V3(); // a moon's offset from its planet, tipped into the planet's equator
import {visSys} from './catalog.js';
import {PR,bloom,cam,composer,ren,scene} from './renderer.js';
import {starMats} from './shaders.js';
import {sky,skyGals} from './sky.js';
import {hull,ship} from './ship.js';
import {sMat,updStreaks} from './streaks.js';
import {ac,eng,engG,sound} from './audio.js';
import {CAM_BACK,SHIP_G,SHIP_S,AU,S,camQ,fwd,off,pv,st,tmp,tmp3,v2} from './state.js';
import {sysFact,sysType} from './systems.js';
import {enterGalaxy,enterSystem,leaveSystem} from './world.js';
import {LP,assignLabels} from './labels.js';
import {wpTick} from './waypoint.js';
import {fmtAU,realAU,scaleHere} from './realdist.js';
import {fly,move} from './flight.js';
import {drawMap} from './universe-map.js';
import {holoRender} from './galaxy-map.js';
import {keyLabel} from './keybinds.js';
import {credit} from './credits.js';
import {solTick} from './solar.js';
import {densityK} from './galaxy.js';
import {kpcUnits,region} from './milkyway.js';

if(isTouch){document.body.classList.add('touch');$('ctlD').style.display='none';$('ctlT').style.display=''}
// ===== Loop =====
function resize(){const W=innerWidth,H=innerHeight;ren.setSize(W,H,false);if(composer){composer.setSize(W,H);bloom.resolution.set(W*PR*.5,H*PR*.5)}cam.aspect=W/H;cam.updateProjectionMatrix();if(S.mapOpen)drawMap()}
addEventListener('resize',resize);resize();enterGalaxy('mw');
// Info card: on phones the description shows for 6 s when a new card appears, then folds to its title; tap to open or fold it.
let cardName='',cardT=0,cardPinned=false;$('pcard').addEventListener('pointerdown',e=>{e.stopPropagation();const pc=$('pcard');cardPinned=!pc.classList.contains('open');pc.classList.toggle('open',cardPinned);cardT=time});
let last=performance.now(),frame=0,flashed=false,time=0,lastHl='';
const apV=document.createElement('div');apV.id='apV';document.body.appendChild(apV);
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;frame++;time+=dt;
 let I=0;
 if(S.trans){const t=S.trans;t.t+=dt;const p=t.t;
  if(t.kind==='jump')I=p<.9?(p/.9)**2:p<2.4?1:p<3.1?1-(p-2.4)/.7:0;else if(t.kind==='warp')I=p<.7?(p/.7)**2:p<1.4?1:p<2?1-(p-1.4)/.6:0;else I=.6*Math.sin(Math.PI*Math.min(1,p/t.dur));
  if(p>t.swap&&!t.done){t.done=true;flashed=false;if(t.kind==='jump')enterGalaxy(t.payload,t.from);else if(t.kind==='warp'){if(S.mode==='system')leaveSystem();enterSystem(t.payload)}else if(t.kind==='enter')enterSystem(t.payload);else leaveSystem()}
  const hide=(t.kind==='jump'&&p>1&&p<2.35)||(t.kind==='warp'&&p>.7&&p<1.4);if(S.galRoot)S.galRoot.visible=S.mode==='galaxy'&&!hide;skyGals.visible=!hide;
  if(p>(t.kind==='jump'?2.35:t.swap)&&!flashed){flashed=true;const f=$('flash');f.classList.add('on');requestAnimationFrame(()=>requestAnimationFrame(()=>f.classList.remove('on')))}
  move(dt,(S.mode==='galaxy'?20*S.gk:8)*(1-I));if(p>=t.dur){S.trans=null;skyGals.visible=true;if(t.kind==='jump'){st.speed=10;st.thr=.4}}
 }else{if(S.started&&!S.mapOpen&&!S.gOpen)fly(dt);else st.boost=false;move(dt,st.speed)}
 if(I>0||sMat.opacity>0)updStreaks(dt,I);
 scene.background.setRGB(.02+.03*I,.032+.06*I,.07+.14*I);
 const gk=S.mode==='galaxy'?S.gk:1,cruise=(S.mode==='galaxy'?45:24)*gk,sf=Math.min(1,st.speed/cruise),boost=st.boost&&!S.trans;
 // world animation
 if(S.mode==='system'){for(const m of S.suns)m.material.uniforms.uTime.value=time;const ud=S.sysRoot&&S.sysRoot.userData;
  if(ud&&ud.tick)ud.tick(dt,time,cam)
  solTick(dt,cam);
  const wk=S.curSys&&S.curSys.sol?S.timeK||1:1,wdt=dt*wk; // time speed (js/timewarp.js) for Sol's real spins and orbits
  for(const b of S.bodies){if(b.moon){b.moon.a+=b.moon.s*wdt;const pp=b.moon.p.position,m=b.moon;moonV.set(Math.cos(m.a)*m.d,m.real?0:Math.sin(m.a*.7)*m.d*.08,Math.sin(m.a)*m.d);if(m.q)moonV.applyQuaternion(m.q);b.obj.position.copy(pp).add(moonV)}
   if(b.body){b.body.rotation.y+=b.spin*wdt*.3;if(b.body.userData.clouds)b.body.userData.clouds.rotation.y+=b.spin*wdt*.4}}
  for(const b of S.bodies)if(b.occ){const u=b.body.material.uniforms.uOcc.value;for(let i=0;i<4;i++){const o=b.occ[i];if(o){o.obj.getWorldPosition(moonV);u[i].set(moonV.x,moonV.y,moonV.z,o.name==='The Moon'?-o.r:o.r)}else u[i].w=0}}
}
 if(bloom){const gm=S.mode==='galaxy';bloom.strength=gm?.35:.7;bloom.threshold=gm?.75:.88;if(bloom.highPassUniforms)bloom.highPassUniforms.luminosityThreshold.value=bloom.threshold}
 if(S.mode==='galaxy'&&S.galRoot&&S.galRoot.userData.tick)S.galRoot.userData.tick(dt,time,cam);
 // the core glow is a camera-facing sprite; fade it as you fly into it so the center doesn't turn into a flat haze
 if(S.mode==='galaxy'&&S.galRoot&&S.galRoot.userData.core){const c=S.galRoot.userData.core,dc=cam.position.length();c.sp.material.opacity=c.op*Math.min(1,Math.max(0,(dc/(c.sz*.5)-.5)/.8))}
 if(S.mode==='galaxy'&&S.galRoot&&S.galRoot.userData.hz){const R=S.cur.R,dc=Math.hypot(ship.position.x,ship.position.z),h=Math.abs(ship.position.y);S.galRoot.userData.hz.opacity=.05+.25*Math.min(1,Math.max(0,(dc-R*.9)/(R*.8)))+.2*Math.min(1,Math.max(0,(h-R*.12)/(R*.5)))}
 // Milky Way light and dust: seen from inside the disk the whole edge-on column of light adds up, so it is dimmed there
 if(S.mode==='galaxy'&&S.galRoot&&S.galRoot.userData.mwc){const m=S.galRoot.userData.mwc,c=cam.position,out=Math.min(1,Math.max(Math.abs(c.y)/(m.kpc*2.5),(Math.hypot(c.x,c.z)/m.kpc-14)/6,0));
  m.glow.uniforms.uGain.value=.42+.58*out;m.dust.uniforms.uGain.value=.26+.06*out}
 // local scale: ship, camera distance, near plane and system-star sizes follow S.gk (densityK in galaxy.js), eased in log space
 if(S.mode==='galaxy'){S.gk=Math.exp(Math.log(S.gk)+(Math.log(S.gkT)-Math.log(S.gk))*(1-Math.exp(-dt*1.5)));const sm=S.galRoot&&S.galRoot.userData.sysMat;if(sm)sm.uniforms.uK.value=S.gk}
 const vk=S.mode==='galaxy'?S.gk*SHIP_G:SHIP_S;ship.scale.setScalar(vk);const nr=.04*vk;if(Math.abs(cam.near-nr)>nr*.02){cam.near=nr;cam.updateProjectionMatrix()}
 // camera
 camQ.slerp(ship.quaternion,1-Math.exp(-dt*8));off.set(0,.27,1.6+sf*.25+(boost?.45:0)).multiplyScalar(vk*CAM_BACK).applyQuaternion(camQ);cam.position.copy(ship.position).add(off);cam.quaternion.copy(camQ);
 const sh=(boost?.012:0)+(S.trans&&S.trans.kind==='jump'&&S.trans.t<.9?S.trans.t*.03:0);if(sh)cam.position.add(off.set((Math.random()-.5)*sh*vk,(Math.random()-.5)*sh*vk,0));
 if(S.lookCam&&!S.trans)S.lookCam(cam,ship); // look around (look.js): right-drag swings the camera round the ship
 if(S.photoCam)S.photoCam(cam,vk); // photo mode (photo.js) swings the camera around the frozen ship
 const fov=62+(boost?12:0)+40*I;if(Math.abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*(1-Math.exp(-dt*5));cam.updateProjectionMatrix()}
 const sScale=ren.getDrawingBufferSize(v2).y/(2*Math.tan(cam.fov*Math.PI/360));for(const m of starMats)m.uniforms.uScale.value=sScale;
 hull.rotation.z+=(st.y*.5-hull.rotation.z)*(1-Math.exp(-dt*5));
 const pm=ship.userData.plMat;pm.uniforms.uA.value=.25+sf*.75+(boost?.6:0)+I;pm.uniforms.uBoost.value=boost||I>0?1:0;for(const m of ship.userData.plumes)m.scale.set(1,1,.4+sf*.9+(boost?1.4:0)+I*2);
 const blink=(time%1.4)<.12;hull.children.forEach(c=>{if(c.userData.nav)c.visible=blink||(time%1.4>.3&&time%1.4<.42)});
 sky.position.copy(cam.position);
 if(ac&&engG){engG.gain.value=sound&&S.started?.022+sf*.035+(boost?.04:0):0;eng.frequency.value=40+sf*45+(boost?35:0)}
 // proximity & HUD
 if(frame%5===0&&!S.trans){S.nearSys=null;S.nearBody=null;fwd.set(0,0,-1).applyQuaternion(ship.quaternion);
  if(S.mode==='galaxy'){S.gkT=densityK(S.systems,ship.position);let bd=12*S.gk;for(const s of S.systems){const d=s.pos.distanceTo(ship.position);if(d<bd){bd=d;S.nearSys=s}}}
  else{let bd=1e9;for(const b of S.bodies){const d=b.obj.getWorldPosition(tmp).distanceTo(ship.position)-b.r;if(d<b.r*4+20&&d<bd){bd=d;S.nearBody=b}}}
  S.cand=null;if(!S.lock){let bs=1e9;const gal=S.mode==='galaxy';for(const s of gal?S.systems:S.bodies){const p=gal?s.pos:s.obj.getWorldPosition(tmp3);tmp.copy(p).sub(ship.position);const d=tmp.length();if(d>(gal?1100:2200)||d<(s.r||0)+(gal?2*S.gk:2))continue;const c=tmp.dot(fwd)/d;if(c<.94)continue;const sc=d*(1+(1-c)*30)*(s.lm?.5:1);if(sc<bs){bs=sc;S.cand=s}}if(S.cand===S.nearSys||S.cand===S.nearBody)S.cand=null}
  // distance and time left on the autopilot, e.g. " · 0.52 AU · 14 s"
  const apLeft=()=>{const e=S.apEta;if(!e||e.lock!==S.lock)return '';const ly=e.x*S.lyU,dist=S.mode==='galaxy'?(ly<10?ly.toFixed(1):Math.round(ly).toLocaleString())+' ly':S.lock.body?fmtAU(realAU(S.lock.body)):(e.x/AU).toFixed(2)+' AU',t=Math.ceil(e.t);return ' · '+dist+' · '+(t<60?t+' s':Math.floor(t/60)+' min'+(t%60?' '+t%60+' s':''))};
  const act=$('act'),out=S.mode==='system'&&ship.position.length()>S.sysEdge,K=a=>isTouch?'':'  ('+keyLabel(a)+')';S.actState=null;
  if(S.mode==='galaxy'&&S.nearSys&&!S.lock){S.actState='enter';act.textContent=(S.nearSys.lm?'Explore ':'Enter the ')+S.nearSys.name+(S.nearSys.lm?'':' system')+K('enter')}
  else if(out&&!S.lock){S.actState='leave';act.textContent='Leave this '+(S.curSys.lm?'area':'system')+K('leave')}
  else if(S.lock){S.actState='cancel';act.textContent=isTouch?'➜ '+(S.lock.sys||S.lock.body).name+apLeft()+'  ✕':'Autopilot to '+(S.lock.sys||S.lock.body).name+apLeft()+' · cancel'+K('lock')}
  else if(S.cand){S.actState='lock';act.textContent=(S.mode==='galaxy'?'Lock on ':'Fly to ')+S.cand.name+K('lock')}
  else if(S.wp){S.actState='resume';act.textContent='Autopilot to '+(S.wp.sys||S.wp.body).name+K('lock')}
  act.style.display=S.actState?'block':'none';
  // In the galaxy, how long a real probe would take: Voyager 1 cruises at about 17 km/s, 3.6 AU a year, so ~17,600 years per light-year.
  {const e=S.apEta,on=S.mode==='galaxy'&&S.lock&&e&&e.lock===S.lock&&e.x*S.lyU>.05;apV.style.display=on?'block':'none';if(on){const y=e.x*S.lyU*17600,r=y<1e4?Math.round(y/100)*100:y<1e6?Math.round(y/1e3)*1e3:Math.round(y/1e5)*1e5,t='Voyager 1 would need '+r.toLocaleString()+' years for this trip';if(apV.textContent!==t)apV.textContent=t}}
  const pc=$('pcard'),card=(n,t,f,im)=>{pc.style.display='block';if(n!==cardName){cardName=n;cardT=time;pc.classList.add('open')}else if(isTouch&&time-cardT>6&&!cardPinned)pc.classList.remove('open');$('pn').textContent=n;$('pt').textContent=t;$('pf').textContent=f;$('pcr').textContent=im?credit(im):''};
  if(S.nearBody)card(S.nearBody.name,S.nearBody.type,S.nearBody.fact);else if(S.mode==='galaxy'&&S.nearSys)card(S.nearSys.name,sysType(S.nearSys)+(visSys.has(S.cur.id+':'+S.nearSys.i)?' · visited':''),sysFact(S.nearSys),S.nearSys.lm&&S.nearSys.lm.img);
  else if(S.mode==='system'&&S.curSys.lm)card(S.curSys.name,S.curSys.lm.sub,S.curSys.lm.fact,S.curSys.lm.img);else pc.style.display='none';
  const w=$('warn');if(S.mode==='galaxy'&&ship.position.length()>S.cur.R*1.8){w.style.display='block';w.textContent='Leaving the galaxy. Open the map to jump to another one.'}else w.style.display='none';
  if(frame%15===0){assignLabels();
   // where you are in the Milky Way: arm, bar or bulge, and the distance from the center
   if(S.mode==='galaxy'&&S.cur.id==='mw'&&!S.trans){const t=region(ship.position,kpcUnits(S.cur))+' · '+(Math.round(Math.hypot(ship.position.x,ship.position.z)*S.lyU/100)*100).toLocaleString()+' ly from the center';if($('gsub').textContent!==t)$('gsub').textContent=t}}}
 const W=innerWidth,H=innerHeight,hudTop=$('hudTR').getBoundingClientRect().bottom+6;
 // Labels in priority order (target first, then nearest); one that would overlap a label already placed is hidden.
 // The systems whose labels show get a ring (hl); no other system does, so rings never pile up.
 const placed=[],hl=[];
 for(const l of LP){if(!l.item)continue;const p=l.item.obj?l.item.obj.getWorldPosition(pv):pv.copy(l.item.p);p.project(cam);let vis=p.z<1&&!S.trans&&!S.mapOpen&&!S.gOpen&&Math.abs(p.x)<1.05&&Math.abs(p.y)<1.05&&(-p.y*.5+.5)*H>hudTop;
  if(vis){l.d.style.display='block';if(!l.w){l.w=l.d.offsetWidth-20;l.h=l.d.offsetHeight-16}const x=(p.x*.5+.5)*W-5,y=(-p.y*.5+.5)*H-9,x2=x+l.w,y2=y+l.h;
   if(!l.item.tg&&placed.some(r=>x<r[2]+6&&x2>r[0]-6&&y<r[3]+3&&y2>r[1]-3))vis=false;else{placed.push([x,y,x2,y2]);if(l.item.sys)hl.push(l.item.sys.gi)}}
  l.d.style.display=vis?'block':'none';if(vis)l.d.style.transform=`translate(${(p.x*.5+.5)*W-5}px,${(-p.y*.5+.5)*H-9}px)`}
 if(S.homeStar)S.homeStar(W,H,hudTop);
 wpTick(cam,W,H,hudTop);
 const sg=S.mode==='galaxy'&&S.galRoot&&S.galRoot.userData.sysGeo,hk=hl.join();if(sg&&hk!==lastHl){const a=sg.attributes.hl.array;a.fill(0);for(const i of hl)a[i]=1;sg.attributes.hl.needsUpdate=true;lastHl=hk}
 if(frame%4===0){const v=S.trans?I*(S.mode==='galaxy'?2e4:600):st.speed;if(S.mode==='galaxy')$('spdv').textContent=Math.round(v*S.lyU).toLocaleString();else{
   // real speed where you are (see scaleHere in realdist.js): times light speed, or km/s when slower than a tenth of it
   const c=v*scaleHere()*499.005,slow=c<.1,u=slow?'km/s':'× light speed';$('spdv').textContent=slow?Math.round(c*299792).toLocaleString():c<10?c.toFixed(c<1?2:1):Math.round(c).toLocaleString();if($('spdu').textContent!==u)$('spdu').textContent=u}
  const tb=$('thrbar');tb.style.width=(boost?100:st.thr*100)+'%';tb.classList.toggle('boost',boost);$('gfill').style.height=(boost?100:st.thr*82)+'%';$('gfill').style.background=boost?'var(--amber)':''}
 if(S.gOpen)holoRender(dt);else if(composer)composer.render();else ren.render(scene,cam);
 if(S.photoAfter)S.photoAfter()}
requestAnimationFrame(loop);
try{if('serviceWorker'in navigator&&!/claude\.ai|claudeusercontent/.test(location.hostname))navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
