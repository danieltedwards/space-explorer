// Rebindable controls: keyboard actions, their default keys, saved bindings and key names,
// plus the phone thumb layout (which thumb steers). Both are saved in localStorage and share onBindsChange.
// Bindings are physical key codes (KeyboardEvent.code), two slots per action, saved in localStorage.
import {load,save} from './core.js';

// ===== Key bindings =====
const ACTIONS=[
 ['throttleUp','Throttle up',['KeyW',null]],
 ['throttleDown','Throttle down',['KeyS',null]],
 ['turnLeft','Turn left',['KeyA','ArrowLeft']],
 ['turnRight','Turn right',['KeyD','ArrowRight']],
 ['pitchUp','Nose up',['ArrowUp',null]],
 ['pitchDown','Nose down',['ArrowDown',null]],
 ['boost','Boost (hold)',['ShiftLeft','ShiftRight']],
 ['stop','Full stop',['Space',null]],
 ['lock','Lock on / autopilot',['KeyL',null]],
 ['scan','Scan nearby body',['KeyC',null]],
 ['tour','Guided tour / next stop',['KeyT',null]],
 ['photo','Photo mode',['KeyP',null]],
 ['const','Constellations (in Sol)',['KeyK',null]],
 ['home','Fly home to the Sun',['KeyH',null]],
 ['dir','System directory',['KeyB',null]],
 ['time','Time speed (Sol and real systems)',['KeyY',null]],
 ['smap','System map (from above)',['KeyO',null]],
 ['enter','Enter system',['KeyE',null]],
 ['leave','Leave system',['KeyX',null]],
 ['gmap','Star map',['KeyM',null]],
 ['warp','Fast travel (star map)',['KeyF',null]],
 ['umap','Universe map',['KeyU',null]],
 ['jump','Jump (universe map)',['KeyJ',null]]];
const LABEL=Object.fromEntries(ACTIONS.map(a=>[a[0],a[1]]));
// Keys that keep a fixed job and can't be bound: Esc lets go / closes, Backspace and Delete clear a slot.
const RESERVED=new Set(['Escape','Backspace','Delete']);
const defaults=()=>Object.fromEntries(ACTIONS.map(a=>[a[0],a[2].slice()]));
const binds=defaults(),byCode=new Map(),subs=[];
{const saved=load('spx_keys',null);if(saved&&typeof saved==='object')for(const a in binds){const v=saved[a];
 if(Array.isArray(v))binds[a]=[0,1].map(i=>typeof v[i]==='string'&&!RESERVED.has(v[i])?v[i]:null)}}
function changed(persist){byCode.clear();for(const a in binds)for(const c of binds[a])if(c&&!byCode.has(c))byCode.set(c,a);
 if(persist)save('spx_keys',binds);for(const f of subs)f()}
changed(false);
const actionOf=code=>byCode.get(code)||null,onBindsChange=f=>subs.push(f);
// Put a key in an action's slot. The key leaves any other slot it was in; returns the action it was taken from.
function setBind(a,slot,code){let from=null;
 for(const b in binds)binds[b].forEach((c,i)=>{if(c===code&&!(b===a&&i===slot)){binds[b][i]=null;if(b!==a)from=b}});
 binds[a][slot]=code;if(!binds[a][0]&&binds[a][1]){binds[a][0]=binds[a][1];binds[a][1]=null}changed(true);return from}
function clearBind(a,slot){binds[a][slot]=null;if(slot===0&&binds[a][1]){binds[a][0]=binds[a][1];binds[a][1]=null}changed(true)}
function resetBinds(){Object.assign(binds,defaults());changed(true)}
function isDefault(){const d=defaults();return ACTIONS.every(([a])=>binds[a][0]===d[a][0]&&binds[a][1]===d[a][1])}

// ===== Key names =====
const NAMES={Space:'Space',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',ShiftLeft:'Left Shift',ShiftRight:'Right Shift',ControlLeft:'Left Ctrl',ControlRight:'Right Ctrl',AltLeft:'Left Alt',AltRight:'Right Alt',MetaLeft:'Left Cmd',MetaRight:'Right Cmd',Enter:'Enter',NumpadEnter:'Num Enter',Tab:'Tab',CapsLock:'Caps Lock',Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',PageUp:'Page Up',PageDown:'Page Down',Home:'Home',End:'End',Insert:'Insert',ContextMenu:'Menu'};
let layout=null;
// Show the letter printed on the player's own keyboard (AZERTY, QWERTZ...) where the browser can tell us.
try{if(navigator.keyboard&&navigator.keyboard.getLayoutMap)navigator.keyboard.getLayoutMap().then(m=>{layout=m;changed(false)}).catch(()=>{})}catch(e){}
function keyName(c){if(!c)return'';const l=layout&&/^(Key|Digit)/.test(c)&&layout.get(c);if(l)return l.toUpperCase();
 if(NAMES[c])return NAMES[c];if(c.startsWith('Key'))return c.slice(3);if(c.startsWith('Digit'))return c.slice(5);if(c.startsWith('Numpad'))return'Num '+c.slice(6);return c}
// The main key for an action, for hints on buttons and prompts.
const keyLabel=a=>binds[a][0]?keyName(binds[a][0]):'unset';

// ===== Phone thumbs =====
// Which half of the screen steers; the other half is the throttle. Right-thumb steering is the default.
const thumbs={steer:load('spx_thumbs',null)==='left'?'left':'right'};
const other=s=>s==='left'?'right':'left',throttleSide=()=>other(thumbs.steer);
function setSteerThumb(side){thumbs.steer=side==='left'?'left':'right';save('spx_thumbs',thumbs.steer);changed(false)}
const swapThumbs=()=>setSteerThumb(throttleSide());
export {ACTIONS,LABEL,RESERVED,actionOf,binds,clearBind,isDefault,keyLabel,keyName,onBindsChange,resetBinds,setBind,setSteerThumb,swapThumbs,throttleSide,thumbs};
