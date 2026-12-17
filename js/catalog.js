// Galaxy catalog (real galaxies, rounded published figures), saved progress, and galaxy star shapes.
import {gauss,hash,load,rng} from './core.js';
import {kpcUnits,mwStar} from './milkyway.js';

// ===== Catalog: real galaxies, rounded published figures =====
// l,b: galactic longitude and latitude in degrees (where the galaxy sits in our sky); img: real photo key in credits.js.
// ang is only used to lay out the universe map.
const GAL=[
 {id:'mw',name:'Milky Way',type:'Barred spiral',kind:'barred',arms:4,tw:1.7,dist:0,ang:0,dia:100000,size:'about 100,000 ly',stars:'100 to 400 billion',R:2000,core:[1,.86,.64],arm:[.66,.78,1],note:'Home. The Sun orbits about 26,000 light-years from the center, where the black hole Sagittarius A* sits.'},
 {id:'lmc',l:280.5,b:-32.9,img:'lmc',name:'Large Magellanic Cloud',type:'Dwarf (Magellanic spiral)',kind:'irregular',dist:160000,ang:-2.0,dia:32000,size:'about 32,000 ly',stars:'about 30 billion',R:1100,core:[1,.92,.8],arm:[.72,.84,1],note:'A satellite of the Milky Way, seen from the Southern Hemisphere. Home of the Tarantula Nebula, a giant star nursery.'},
 {id:'smc',l:302.8,b:-44.3,img:'smc',name:'Small Magellanic Cloud',type:'Dwarf irregular',kind:'irregular',dist:200000,ang:-2.9,dia:19000,size:'about 19,000 ly',stars:'several hundred million',R:800,core:[1,.9,.82],arm:[.75,.85,1],note:'The smaller companion of the Large Magellanic Cloud, also circling the Milky Way.'},
 {id:'m31',l:121.2,b:-21.6,img:'m31',name:'Andromeda (M31)',type:'Spiral',kind:'spiral',arms:2,tw:2.4,dist:2500000,ang:.55,dia:200000,size:'about 150,000 to 220,000 ly',stars:'about 1 trillion',R:2400,core:[1,.84,.62],arm:[.68,.8,1],note:'The nearest large galaxy. It is moving toward us, and a merger billions of years from now is possible.'},
 {id:'m33',l:133.6,b:-31.3,img:'m33',name:'Triangulum (M33)',type:'Spiral',kind:'spiral',arms:3,tw:1.4,dist:2730000,ang:.95,dia:60000,size:'about 60,000 ly',stars:'about 40 billion',R:1400,core:[1,.9,.75],arm:[.55,.72,1],note:'The third-largest galaxy in our Local Group, after Andromeda and the Milky Way.'},
 {id:'m81',l:142.1,b:40.9,img:'m81',name:"Bode's Galaxy (M81)",type:'Grand-design spiral',kind:'spiral',arms:2,tw:2.0,dist:12000000,ang:2.6,dia:90000,size:'about 90,000 ly',stars:'about 250 billion',R:1900,core:[1,.85,.62],arm:[.7,.8,1],note:'A bright spiral in Ursa Major, next door to the starburst galaxy M82.'},
 {id:'m51',l:104.9,b:68.6,img:'m51',name:'Whirlpool (M51)',type:'Interacting spiral',kind:'spiral',arms:2,tw:2.6,dist:28000000,ang:2.0,dia:76000,size:'about 76,000 ly',stars:'not well pinned down',R:1800,core:[1,.86,.66],arm:[.62,.78,1],note:'Famous for its sweeping arms, pulled out by its companion galaxy NGC 5195.'},
 {id:'m87',l:283.8,b:74.5,name:'M87 (Virgo A)',type:'Supergiant elliptical',kind:'elliptical',dist:53500000,ang:1.3,dia:132000,size:'about 132,000 ly',stars:'several trillion',R:2600,core:[1,.86,.66],arm:[1,.8,.6],note:'A giant ball of old stars at the heart of the Virgo Cluster. Its central black hole, M87*, was the first ever imaged (2019), and it fires a jet about 5,000 light-years long.'},
 {id:'m104',l:298.5,b:51.1,img:'m104',name:'Sombrero (M104)',type:'Spiral, nearly edge-on',kind:'sombrero',dist:29000000,ang:-.9,dia:50000,size:'about 50,000 ly',stars:'not well pinned down',R:1800,core:[1,.88,.7],arm:[.85,.85,.95],note:'A huge bright bulge circled by a dark dust lane, like a wide-brimmed hat.'}
];
const byId=Object.fromEntries(GAL.map(g=>[g.id,g]));
for(const g of GAL)if(g.kind==='barred')g.ph=-g.tw*Math.log(3.8);
const visited=new Set(load('spx_visited',[])),visSys=new Set(load('spx_systems',[]));
function initClumps(g){const r=rng(hash(g.id)+3),R=g.R;g._cl=[];
 if(g.id==='lmc'){for(let i=0;i<5;i++)g._cl.push([(i-2)*R*.17,0,(i-2)*R*.05,R*.13]);g._cl.push([R*.38,0,-R*.22,R*.1])}
 for(let i=0;i<6;i++)g._cl.push([(r()*2-1)*R*.6,(r()*2-1)*R*.06,(r()*2-1)*R*.5,R*(.12+r()*.22)])}
function starPos(g,r,o){const R=g.R,k=g.kind;
 if(g.id==='mw')return mwStar(r,o,g.kpc||(g.kpc=kpcUnits(g)));
 if(k==='irregular'){if(!g._cl)initClumps(g);const c=g._cl[(r()*g._cl.length)|0];o[0]=c[0]+gauss(r)*c[3];o[1]=c[1]+gauss(r)*c[3]*.3;o[2]=c[2]+gauss(r)*c[3];o[3]=Math.min(1,.3+Math.hypot(o[0],o[2])/R);return}
 if(g.id==='m51'&&r()<.09){o[0]=R*1.15+gauss(r)*R*.09;o[1]=R*.05+gauss(r)*R*.06;o[2]=R*.35+gauss(r)*R*.09;o[3]=.15;return}
 if(k==='elliptical'){const rr=R*Math.min(1,.07*Math.pow(-Math.log(1-r()*.999),1.9)),u=r()*2-1,a=r()*6.283,q=Math.sqrt(1-u*u);o[0]=rr*q*Math.cos(a);o[1]=rr*u*.8;o[2]=rr*q*Math.sin(a);o[3]=Math.min(1,rr/R*1.4);return}
 const bul=k==='sombrero'?.45:k==='barred'?.16:.13;
 if(r()<bul){const s=R*(k==='sombrero'?.24:.13);o[0]=gauss(r)*s;o[1]=gauss(r)*s*(k==='sombrero'?.7:.5);o[2]=gauss(r)*s;o[3]=0;return}
 if(k==='barred'&&r()<.1){o[0]=(r()*2-1)*R*.28;o[1]=gauss(r)*R*.012;o[2]=gauss(r)*R*.035;o[3]=.12;return}
 let rr,a;
 if(k==='sombrero'){rr=R*(.3+r()*.7);a=r()*6.283;o[0]=rr*Math.cos(a);o[1]=gauss(r)*R*.01;o[2]=rr*Math.sin(a);o[3]=.75;return}
 rr=R*Math.min(1,.05-Math.log(1-r()*.97)*.3);
 if(r()<.25)a=r()*6.283;else{const arm=(r()*g.arms)|0;a=arm*6.283/g.arms+g.tw*Math.log(1+rr/(R*.1))+(g.ph||0)+gauss(r)*.2}
 o[0]=rr*Math.cos(a);o[1]=gauss(r)*R*.012*(1.3-rr/R);o[2]=rr*Math.sin(a);o[3]=Math.min(1,rr/R*1.7)}
function starCol(g,r,t){const q=r();let c;
 if(g.kind==='elliptical'&&q<.2)c=[1,.72,.5];else if(q<.035&&t>.3)c=[1,.5,.68];else if(q<.12)c=[1,.7,.5];else if(q<.2&&t>.3)c=[.6,.75,1];else c=[0,1,2].map(i=>g.core[i]+(g.arm[i]-g.core[i])*t);
 const b=.45+r()*.55;return[c[0]*b,c[1]*b,c[2]*b]}
export {GAL,byId,starCol,starPos,visSys,visited};
