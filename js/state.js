// Shared world state and scratch objects.
import {T,V3} from './core.js';

// ===== World state =====
// Mutable world state, shared across modules as properties of S.
const S={suns:[],lock:null,wp:null,cand:null,pendLock:null,actState:null,gOpen:false,mode:'galaxy',cur:null,galRoot:null,sysRoot:null,systems:[],curSys:null,bodies:[],sunMesh:null,sysEdge:1000,lyU:1,started:false,trans:null,mapOpen:false,keysOpen:false,sel:null,nearSys:null,nearBody:null,gk:1,gkT:1};
const tmp3=new V3(),st={speed:0,thr:.25,p:0,y:0,boost:false,yaw:0,pitch:0},eul=new T.Euler(),tmp2=new V3(),camQ=new T.Quaternion(),v2=new T.Vector2(),fwd=new V3(),off=new V3(),pv=new V3(),tmp=new V3();
// Ship size relative to the world (the camera follows it, so on screen the ship looks the same): in the galaxy it is
// SHIP_G times the local scale S.gk, in star systems SHIP_S. Smaller than 1 so suns, planets and black holes dwarf it.
const SHIP_G=.5,SHIP_S=.35;
// The chase camera sits this much further back than it used to (in ship lengths), so the ship takes less of the screen.
const CAM_BACK=1.45;
const AU=270,fmtDist=d=>d===0?'Home':d<1e6?Math.round(d).toLocaleString()+' ly':(d/1e6).toLocaleString(undefined,{maximumFractionDigits:2})+' million ly';
function dispose(o){o.traverse(c=>{if(c.geometry)c.geometry.dispose();if(c.material&&c.material.dispose)c.material.dispose()})}
export {CAM_BACK,SHIP_G,SHIP_S,AU,S,camQ,dispose,eul,fmtDist,fwd,off,pv,st,tmp,tmp2,tmp3,v2};
