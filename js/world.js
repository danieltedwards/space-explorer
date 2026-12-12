// Mode switching: entering galaxies and systems, leaving systems, starting transitions.
import {$,V3,save} from './core.js';
import {byId,visSys,visited} from './catalog.js';
import {key,scene,sunLight} from './renderer.js';
import {starMats} from './shaders.js';
import {buildSky,rp,setSkyMode} from './sky.js';
import {ship} from './ship.js';
import {whoosh} from './audio.js';
import {S,camQ,dispose,fmtDist,st,tmp} from './state.js';
import {buildSystem,sysType} from './systems.js';
import {buildGalaxy,densityK} from './galaxy.js';
import {clearLabels} from './labels.js';
import {face} from './flight.js';
import {toggleMap} from './universe-map.js';
import {toggleG} from './galaxy-map.js';

// ===== Mode switching =====
function setHUD(){if(S.mode==='galaxy'){$('gname').textContent=S.cur.name;$('gsub').textContent=S.cur.type+(S.cur.dist?' · '+fmtDist(S.cur.dist)+' from home':' · home galaxy')}
 else{$('gname').textContent=S.curSys.name+(S.curSys.lm?'':' system');$('gsub').textContent=sysType(S.curSys)+' · '+S.cur.name}
 $('bLeave').style.display=S.mode==='system'?'inline-block':'none';$('spdu').textContent=S.mode==='galaxy'?'ly/s':'× light speed'}
function enterGalaxy(id,from,atSys){
 if(S.galRoot){scene.remove(S.galRoot);dispose(S.galRoot);starMats.length=0}if(S.sysRoot){scene.remove(S.sysRoot);dispose(S.sysRoot);S.sysRoot=null;S.bodies=[]}
 S.cur=byId[id];const b=buildGalaxy(S.cur);S.galRoot=b.grp;S.systems=b.sys;scene.add(S.galRoot);buildSky(S.cur);setSkyMode(false,S.cur);
 S.mode='galaxy';S.curSys=null;S.suns=[];S.lock=null;S.cand=null;S.lyU=S.cur.dia/(2*S.cur.R);sunLight.visible=false;key.visible=true;
 const R=S.cur.R;let pos,look=new V3();
 if(atSys){const k=densityK(S.systems,atSys.pos);pos=atSys.pos.clone().add(tmp.copy(atSys.pos).setY(0).normalize().multiplyScalar(9*k)).add(new V3(0,2.5*k,0));look.copy(atSys.pos).multiplyScalar(.5)}
 else if(!from&&id==='mw'){const sol=S.systems[0].pos,k=densityK(S.systems,sol);pos=sol.clone().add(new V3(5,1.6,9).multiplyScalar(k));look.set(0,0,0)}
 else{const dir=from?rp(byId[from]).sub(rp(S.cur)).setY(0).normalize():new V3(1,0,.6).normalize();pos=dir.multiplyScalar(R*1.12);pos.y=R*.1}
 ship.position.copy(pos);face(pos,look);camQ.copy(ship.quaternion);S.gk=S.gkT=densityK(S.systems,pos);
 if(!visited.has(id)){visited.add(id);save('spx_visited',[...visited])}setHUD();clearLabels()}
function enterSystem(s){S.curSys=s;S.galRoot.visible=false;setSkyMode(true,S.cur);S.suns=[];S.lock=null;S.cand=null;
 const b=buildSystem(s);S.sysRoot=b.grp;S.bodies=b.list;scene.add(S.sysRoot);S.mode='system';sunLight.visible=true;key.visible=false;sunLight.position.set(0,0,0);
 ship.position.copy(b.start);face(b.start,b.look);camQ.copy(ship.quaternion);
 st.speed=Math.min(st.speed,6);st.thr=Math.min(st.thr,.35);const key2=S.cur.id+':'+s.i;if(!visSys.has(key2)){visSys.add(key2);save('spx_systems',[...visSys])}
 const sg=S.galRoot.userData.sysGeo;if(sg&&!s.lm){const idx=S.systems.indexOf(s);if(idx>=0){sg.attributes.mk.array[idx]=2;sg.attributes.mk.needsUpdate=true}}setHUD();clearLabels()}
function leaveSystem(){const s=S.curSys;scene.remove(S.sysRoot);dispose(S.sysRoot);S.sysRoot=null;S.bodies=[];S.sunMesh=null;S.galRoot.visible=true;setSkyMode(false,S.cur);S.mode='galaxy';S.curSys=null;S.suns=[];S.lock=null;sunLight.visible=false;key.visible=true;
 const k=densityK(S.systems,s.pos);S.gk=S.gkT=k;const pos=s.pos.clone().add(tmp.copy(s.pos).setY(0).normalize().multiplyScalar(8*k)).add(new V3(0,2*k,0));ship.position.copy(pos);camQ.copy(ship.quaternion);st.speed=Math.min(st.speed,8*k);if(S.pendLock){S.lock={sys:S.pendLock};S.pendLock=null}setHUD();clearLabels()}
function startTrans(kind,payload){if(S.trans)return;if(S.mapOpen)toggleMap();if(S.gOpen)toggleG();
 if(kind==='jump'){if(payload===S.cur.id)return;S.trans={kind,t:0,dur:3.1,swap:1.5,payload,from:S.cur.id};whoosh(3.3,.35)}
 else if(kind==='warp'){S.trans={kind,t:0,dur:2,swap:1.05,payload};whoosh(2.2,.3)}
 else{S.trans={kind,t:0,dur:1.5,swap:.75,payload};whoosh(1.6,.22)}}
export {enterGalaxy,enterSystem,leaveSystem,startTrans};
