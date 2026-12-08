// Hyperspace streaks shown during jumps.
import {ADD,T,rng} from './core.js';
import {cam} from './renderer.js';

// ===== Hyperspace streaks =====
const NS=260,sPos=new Float32Array(NS*6),sCol=new Float32Array(NS*6),sDat=[],sr=rng(3);
for(let i=0;i<NS;i++){const a=sr()*6.283,rad=3+sr()*30;sDat.push({x:Math.cos(a)*rad,y:Math.sin(a)*rad,z:-sr()*700});sCol.set([.8,.92,1,.1,.2,.55],i*6)}
const sGeo=new T.BufferGeometry();sGeo.setAttribute('position',new T.BufferAttribute(sPos,3));sGeo.setAttribute('color',new T.BufferAttribute(sCol,3));
const sMat=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0,blending:ADD,depthWrite:false});
const streaks=new T.LineSegments(sGeo,sMat);streaks.frustumCulled=false;cam.add(streaks);
function updStreaks(dt,I){const len=2+420*I*I,v=100+2400*I;for(let i=0;i<NS;i++){const d=sDat[i];d.z+=v*dt;if(d.z>8)d.z-=720;sPos[i*6]=sPos[i*6+3]=d.x;sPos[i*6+1]=sPos[i*6+4]=d.y;sPos[i*6+2]=d.z;sPos[i*6+5]=d.z-len}sGeo.attributes.position.needsUpdate=true;sMat.opacity=I}
export {sMat,updStreaks};
