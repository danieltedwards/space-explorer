// Shared helpers: three.js alias, DOM lookup, touch detection, storage, seeded randomness, canvas textures.

const T=THREE,$=id=>document.getElementById(id),isTouch=matchMedia('(pointer:coarse)').matches,V3=T.Vector3,ADD=T.AdditiveBlending;
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
// ===== Seeded randomness & galaxy shapes =====
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0}
const gauss=r=>(r()+r()+r()+r()-2)*1.732;
function ctex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return new T.CanvasTexture(c)}
export {$,ADD,T,V3,ctex,gauss,hash,isTouch,load,rng,save};
