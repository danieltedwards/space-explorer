// Keyboard controls screen: view and rebind keys, reset to defaults. Opened from the start / help screen.
import {$,isTouch} from './core.js';
import {S} from './state.js';
import {ACTIONS,LABEL,RESERVED,binds,clearBind,isDefault,keyLabel,keyName,onBindsChange,resetBinds,setBind} from './keybinds.js';
import {releaseKeys} from './input.js';

// ===== Controls screen =====
const panel=$('keys'),list=$('klist'),msg=$('kmsg');
let cap=null; // slot waiting for a key: {a,slot,btn}
function build(){list.innerHTML='';for(const [a,name] of ACTIONS){const row=document.createElement('div');row.className='krow';
 const n=document.createElement('span');n.textContent=name;row.append(n);
 for(const slot of [0,1]){const b=document.createElement('button');b.className='kslot';b.dataset.a=a;b.dataset.s=slot;b.addEventListener('click',()=>startCap(a,slot,b));row.append(b)}
 list.append(row)}render()}
function render(){for(const b of list.querySelectorAll('.kslot')){const c=binds[b.dataset.a][+b.dataset.s];const waiting=cap&&cap.btn===b;
 b.textContent=waiting?'Press a key…':c?keyName(c):'—';b.classList.toggle('wait',!!waiting);b.classList.toggle('empty',!c&&!waiting);
 b.setAttribute('aria-label',LABEL[b.dataset.a]+(b.dataset.s==='0'?', main key: ':', second key: ')+(c?keyName(c):'none'))}
 $('kReset').disabled=isDefault()}
function startCap(a,slot,btn){cap={a,slot,btn};msg.textContent='Press the new key for '+LABEL[a]+'. Esc cancels, Backspace clears.';render()}
function endCap(note){cap=null;msg.textContent=note||'';render()}
function open(){S.keysOpen=true;releaseKeys();panel.classList.add('open');endCap();list.querySelector('.kslot').focus()}
function close(){S.keysOpen=false;cap=null;releaseKeys();panel.classList.remove('open');$('bKeys').focus()}
addEventListener('keydown',e=>{if(!S.keysOpen)return;
 if(!cap){if(e.code==='Escape'){e.preventDefault();close()}return}
 e.preventDefault();e.stopPropagation();const {a,slot}=cap;
 if(e.code==='Escape')return endCap();
 if(e.code==='Backspace'||e.code==='Delete'){clearBind(a,slot);return endCap(LABEL[a]+': key cleared.')}
 if(!e.code||RESERVED.has(e.code))return;
 const from=setBind(a,slot,e.code);const btn=cap.btn;
 endCap(from?keyName(e.code)+' moved from '+LABEL[from]+' to '+LABEL[a]+'.'+(binds[from][0]?'':' '+LABEL[from]+' now has no key.'):'');btn.focus()},true);
$('bKeys').addEventListener('click',open);$('kDone').addEventListener('click',close);
$('kReset').addEventListener('click',()=>{resetBinds();endCap('Keys reset to the defaults.')});

// ===== Key hints everywhere else (start screen list, HUD buttons) =====
function hints(){
 const k=a=>keyLabel(a),rows=[['Steer','Mouse (click to grab)'],['Throttle',k('throttleUp')+' / '+k('throttleDown')+' or wheel'],['Turn',k('turnLeft')+' / '+k('turnRight')],['Nose up / down',k('pitchUp')+' / '+k('pitchDown')],
  ['Boost',k('boost')+' (hold)'],['Full stop',k('stop')],['Lock on / autopilot',k('lock')],['Enter system',k('enter')],['Leave system',k('leave')],['Galaxy map',k('gmap')],['Universe map',k('umap')],['Let go / close','Esc']];
 const d=$('ctlD');d.innerHTML='';for(const [t,v] of rows){const r=document.createElement('div'),b=document.createElement('b');r.textContent=t;b.textContent=v;r.append(b);d.append(r)}
 for(const el of document.querySelectorAll('kbd[data-k]'))el.textContent=keyLabel(el.dataset.k);
 if(S.keysOpen)render()}
onBindsChange(hints);hints();build();
if(isTouch)$('bKeys').style.display='none';
