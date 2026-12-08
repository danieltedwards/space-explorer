// Star systems: star classes, names, Milky Way landmarks, the real solar system and generated planets.
import {ADD,T,V3,gauss,rng} from './core.js';
const earthMap=()=>earthMap.t||(earthMap.t=new T.TextureLoader().load('assets/earth-map.png',t=>{t.anisotropy=4}));
import {cloudTex,dotTex} from './textures.js';
import {sunLight} from './renderer.js';
import {atmMat,cloudMat,outlineMat,planetMat,ringMat,sunMat} from './shaders.js';
import {S} from './state.js';
import {imgTex} from './credits.js';
import {addSol,solAngle} from './solar.js';
import {PR} from './renderer.js';
import {isTouch} from './core.js';
import {buildBH,buildPulsar,neutronStar} from './exotic.js';

const CLS={M:{n:'Red dwarf',c:[1,.5,.32],r:22},K:{n:'Orange dwarf',c:[1,.72,.45],r:28},G:{n:'Yellow dwarf',c:[1,.92,.72],r:34},F:{n:'White star',c:[.95,.96,1],r:40},B:{n:'Blue giant',c:[.62,.76,1],r:56}};
// Classes only real stars use (generated systems pick from M to B).
Object.assign(CLS,{O:{n:'Blue star',c:[.55,.68,1],r:62},A:{n:'Hot white star',c:[.86,.9,1],r:46},D:{n:'White dwarf',c:[.92,.95,1],r:12}});
const TEFF={O:35000,B:15000,A:8800,F:6600,G:5700,K:4500,M:3200,D:12000};
// Spectral type text (e.g. "K1III", "sdM4", "DA2") to class letter, size factor and a plain-words name.
function specInfo(sp){sp=sp||'';const c=/^D/.test(sp)?'D':(sp.match(/[OBAFGKM]/)||['M'])[0],lc=(sp.match(/(Ia|Ib|III|II|IV|V)/)||[''])[0];
 const giant=lc==='III',sg=lc==='Ia'||lc==='Ib'||lc==='II',col={O:'Blue',B:'Blue',A:'White',F:'Yellow-white',G:'Yellow',K:'Orange',M:'Red',D:'White'}[c];
 return{c,k:sg?2.3:giant?1.7:1,n:sg?col+' supergiant':giant?col+' giant':CLS[c].n}}
const SY=['ka','ru','vel','tor','an','mi','zen','or','la','qua','sid','ne','ix','pha','ro','dun','el','tha','cor','ys','bre','va','ter','ul','gan','os','ki','mar'];
function genName(r){let s='';const k=2+(r()<.35);for(let i=0;i<k;i++)s+=SY[(r()*SY.length)|0];s=s[0].toUpperCase()+s.slice(1);return r()<.12?s+' Prime':s}

// ----- Real Milky Way landmarks (galactic longitude/latitude in degrees, distance in ly; rounded) -----
const LM=[
 {name:'Sagittarius A*',center:1,sub:'Supermassive black hole',kind:'bh',l:0,b:0,d:26000,col:[1,.6,.3],bh:{rs:12,disk:[3,13],bright:1.6,tilt:[.12,.05],sstars:1},
  sfact:'A star that loops around Sagittarius A* every 16 years. At its closest, in May 2018, it passed about 120 times the Earth-Sun distance from the black hole at nearly 3% of the speed of light. Its orbit shape is real; the size is squeezed here.',
  fact:'The black hole at the center of the Milky Way, about 4 million times the mass of the Sun. Its shadow was first imaged in 2022. Its gas glows only faintly, so it is quiet next to many other black holes. The light bending you see is ray-traced.'},
 {name:'Betelgeuse',sub:'Red supergiant',kind:'star',l:199.8,b:-9,d:550,col:[1,.45,.25],r:130,fact:"Orion's shoulder. A red supergiant so big that, in place of the Sun, it would reach beyond the orbit of Mars. Roughly 550 light-years away."},
 {name:'Rigel',sub:'Blue supergiant',kind:'star',l:209.2,b:-25.2,d:860,col:[.6,.75,1],r:80,fact:"Orion's brightest star, a blue supergiant shining roughly 100,000 times brighter than the Sun."},
 {name:'Polaris',sub:'The North Star',kind:'star',l:123.3,b:26.5,d:430,col:[1,.95,.82],r:65,fact:"A yellow-white supergiant. Earth's axis points almost straight at it, so it barely moves in our sky."},
 {name:'Antares',sub:'Red supergiant',kind:'star',l:352,b:15.1,d:550,col:[1,.4,.22],r:125,fact:"The red heart of Scorpius. Its name means 'rival of Mars' because of its color."},
 {name:'Deneb',sub:'White supergiant',kind:'star',l:84.3,b:2,d:2600,col:[.9,.94,1],r:95,fact:'One of the most luminous stars you can see without a telescope. Its distance is uncertain, roughly 2,600 light-years.'},
 {name:'Pleiades',img:'pleiades',sub:'Star cluster',kind:'cluster',l:166.6,b:-23.5,d:444,col:[.55,.7,1],fact:'The Seven Sisters: hot young blue stars about 444 light-years away, wrapped in dust that reflects their light.'},
 {name:'Orion Nebula',img:'orion',sub:'Star-forming nebula',kind:'nebula',neb:'orion',l:209,b:-19.4,d:1344,col:[1,.45,.6],fact:"The closest big star nursery to Earth, about 1,344 light-years away. You can see it without a telescope in Orion's sword."},
 {name:'Pillars of Creation',img:'pillars',sub:'In the Eagle Nebula',kind:'nebula',neb:'pillars',l:17,b:.8,d:6500,col:[.4,.9,.8],fact:'Towers of gas and dust where new stars form. Made famous by Hubble, then imaged again by James Webb in 2022.'},
 {name:'Carina Nebula',img:'carina',sub:'Star-forming nebula',kind:'nebula',neb:'carina',l:287.6,b:-.6,d:8500,col:[1,.65,.35],fact:"A giant star-forming cloud about 8,500 light-years away. Webb's \"Cosmic Cliffs\" image shows the edge of one of its gas bubbles."},
 {name:'Crab Nebula',img:'crab',sub:'Supernova remnant',kind:'nebula',neb:'crab',l:184.6,b:-5.8,d:6500,col:[1,.5,.3],fact:'The wreck of a star whose explosion was recorded by astronomers in 1054. A neutron star at its center spins about 30 times a second.'},
 // Added with the real images (Dec 2026). Keep new Milky Way entries before the ones in other galaxies (saved-progress keys).
 {name:'Southern Ring Nebula',img:'sring',sub:'Planetary nebula',kind:'nebula',neb:'shell',l:272.1,b:12.4,d:2500,col:[1,.62,.42],core:['NGC 3132 central star','Dying star','The fainter of the two stars at the center is the dying star that blew off these shells of gas.'],fact:'Shells of gas thrown off by a dying star, about 2,500 light-years away. One of the first Webb images, from July 2022.'},
 {name:'Ring Nebula',img:'ring',sub:'Planetary nebula',kind:'nebula',neb:'shell',l:63.2,b:14,d:2500,col:[1,.55,.45],core:['Ring Nebula white dwarf','White dwarf','The hot leftover core of the star that made the ring.'],fact:"A dying star's ring of glowing gas in Lyra, about 2,500 light-years away. Webb's image shows the ring is made of thousands of dense clumps."},
 {name:'Cassiopeia A',img:'casa',sub:'Supernova remnant',kind:'nebula',neb:'shell',l:111.7,b:-2.1,d:11000,col:[1,.5,.35],core:['Cas A neutron star','Neutron star','The collapsed core left behind by the explosion.'],fact:'The youngest known supernova remnant in our galaxy, about 11,000 light-years away. Light from the explosion reached Earth about 340 years ago.'},
 {name:'Rho Ophiuchi',img:'rhooph',sub:'Star-forming cloud',kind:'nebula',l:353.7,b:17.7,d:390,col:[1,.7,.5],fact:"The closest star-forming region to Earth, about 390 light-years away. Webb's first-anniversary image shows about 50 young stars."},
 {name:'Horsehead Nebula',img:'horsehead',sub:'Dark nebula',kind:'nebula',l:206.9,b:-16.6,d:1300,col:[.75,.6,1],fact:'A cold cloud of gas and dust shaped like a horse head, in Orion, about 1,300 light-years away. In infrared light, Hubble sees into its dark dust.'},
 {name:'Lagoon Nebula',img:'lagoon',sub:'Star-forming nebula',kind:'nebula',l:6,b:-1.2,d:4000,col:[1,.5,.55],fact:"A giant star nursery in Sagittarius, about 4,000 light-years away. Hubble's 28th birthday picture looks into its stormy heart."},
 {name:'Helix Nebula',img:'helix',sub:'Planetary nebula',kind:'nebula',neb:'shell',l:36.2,b:-57.1,d:650,col:[.5,.8,1],core:['Helix white dwarf','White dwarf','The hot core of the star that shed the Helix.'],fact:'One of the closest planetary nebulae to Earth, about 650 light-years away. It is sometimes called the Eye of God.'},
 {name:"Cat's Eye Nebula",img:'catseye',sub:'Planetary nebula',kind:'nebula',neb:'shell',l:96.5,b:30,d:3000,col:[.6,1,.7],core:["Cat's Eye central star",'Dying star','A dying star that has been shedding shells of gas at regular intervals.'],fact:'Layer upon layer of gas around a dying star in Draco, roughly 3,000 light-years away.'},
 // Phase 4 (Dec 2026): black holes, pulsars and a magnetar. Milky Way entries stay before the other galaxies' ones.
 {name:'Cygnus X-1',sub:'Black hole eating a blue supergiant',kind:'bh',l:71.3,b:3.1,d:7300,col:[.6,.75,1],bh:{rs:9,disk:[3,16],bright:3.2,tilt:[.3,-.1],stream:1,comp:['HDE 226868','Blue supergiant (O9.7 Iab)','The giant star that Cygnus X-1 feeds on. Gas blown off the star spirals into the disk around the black hole. The real star is far bigger and farther away than shown.',[.62,.75,1],5.5,52,60]},
  fact:'One of the first black holes ever found, spotted by its X-rays in 1964. It is about 21 times the mass of the Sun and pulls gas from a blue supergiant that it orbits every 5.6 days. Stephen Hawking bet it was not a black hole, and conceded in 1990. About 7,300 light-years away.'},
 {name:'Gaia BH1',sub:'Dormant black hole',kind:'bh',l:22.6,b:18,d:1560,col:[.9,.85,.75],bh:{rs:10,disk:null,tilt:[.2,0],view:14,comp:['Gaia BH1 star','Sun-like star (G type)','A star much like the Sun. It circles the black hole every 185 days, and its wobble gave the black hole away. Watch it bend into a ring as it passes behind.',[1,.9,.7],2.2,40,40]},
  fact:'The closest known black hole to Earth, about 1,560 light-years away, found in 2022 with data from the Gaia spacecraft. It has no glowing disk: it is about 9.6 times the mass of the Sun and was found only from the motion of the star that orbits it.'},
 {name:'Vela Pulsar',sub:'Pulsar',kind:'pulsar',l:263.6,b:-2.8,d:959,col:[.6,.8,1],psr:{stars:[{name:'Vela Pulsar',rev:.7,alpha:.6,fact:'A spinning neutron star, only about 20 km across yet heavier than the Sun. Its beams sweep past Earth about 11 times a second; shown slowed down here.'}]},
  fact:'A neutron star about 959 light-years away, left by a supernova roughly 11,000 years ago. It spins about 11 times a second and is the brightest pulsar in the radio sky. Its spin is slowed down here.'},
 {name:'PSR B1919+21',sub:'The first pulsar found',kind:'pulsar',l:55.8,b:3.5,d:1000,col:[.7,.85,1],psr:{stars:[{name:'PSR B1919+21',rev:1/1.337,alpha:.5,fact:'This neutron star turns once every 1.337 seconds, shown at its real speed. Each time a beam sweeps past Earth, radio telescopes see a pulse.'}]},
  fact:'The first pulsar ever found, by Jocelyn Bell Burnell on 28 November 1967. Its pulses came so regularly, every 1.337 seconds, that it was nicknamed LGM-1, for "little green men". A plot of its pulses became the cover of Joy Division\'s album Unknown Pleasures.'},
 {name:'Double Pulsar',sub:'Two pulsars orbiting each other',kind:'pulsar',l:245.2,b:-4.5,d:3750,col:[.6,.9,1],psr:{orbit:24,sep:70,stars:[
   {name:'PSR J0737-3039A',rev:1.4,alpha:.7,fact:'The fast one: it spins about 44 times a second (every 22.7 thousandths of a second). Shown slowed down.'},
   {name:'PSR J0737-3039B',rev:.36,alpha:.4,ph:Math.PI,col:[.8,.7,1],beam:110,fact:'The slow one: it turns once every 2.77 seconds, shown at its real speed.'}]},
  fact:'The only known pair of pulsars, about 3,750 light-years away, found in 2003. They orbit each other every 2.45 hours and are slowly spiraling together as they give off gravitational waves. They will merge in about 85 million years. Their orbit is slowed down here.'},
 {name:'SGR 1806-20',sub:'Magnetar',kind:'magnetar',l:10,b:-.2,d:42000,col:[1,.55,1],psr:{rev:1/7.56},
  fact:'A magnetar: a neutron star with a magnetic field over a million billion times stronger than Earth\'s, about 42,000 light-years away. On 27 December 2004 it let off a flare that released more energy in a tenth of a second than the Sun gives off in 150,000 years. It turns once every 7.56 seconds, shown at its real speed; the flares here come far more often than real ones.'},
 {name:'Tarantula Nebula',img:'tarantula',gal:'lmc',at:[.38,0,-.22],big:1,sub:'Star-forming nebula',kind:'nebula',col:[.6,.7,1],fact:'The biggest and brightest star-forming region in our Local Group of galaxies, about 161,000 light-years away in the Large Magellanic Cloud.'},
 {name:'NGC 602',img:'ngc602',gal:'smc',at:[.42,0,.22],sub:'Young star cluster',kind:'nebula',col:[.7,.6,1],fact:'Young stars carving a cavity in their birth cloud, in the Small Magellanic Cloud about 200,000 light-years away. Its gas is poor in heavy elements, like the early universe.'},
 {name:'M87*',gal:'m87',at:[0,0,0],sub:'Supermassive black hole',kind:'bh',col:[1,.7,.4],bh:{rs:14,disk:[3,12],bright:2.6,tilt:[.35,.2],jet:150,view:19},
  fact:'The first black hole ever imaged. The Event Horizon Telescope took the data in April 2017, and the picture was released on 10 April 2019. About 6.5 billion times the mass of the Sun, at the heart of the galaxy M87, 53.5 million light-years away. Its jet of particles reaches about 5,000 light-years.'}];
const sysType=s=>s.lm?s.lm.sub:s.real?specInfo(s.real[3][0][1]).n:CLS[s.cls].n,sysFact=s=>s.lm?s.lm.fact:s.real?realFact(s.real):s.sol?'Our home star system. Eight planets, from Mercury to Neptune.':'Generated star system. Enter to explore its planets.';

// ----- Star system -----
// Sol: orbit sizes are squeezed (270 * sqrt(AU), roughly); each planet sits at its real longitude on 1 January 2000 (solAngle).
const SOL=[
 {name:'Mercury',tn:'Rocky planet',type:0,r:3,orbit:150,ang:.4,pal:[[.55,.53,.5],[.33,.31,.3],[.7,.68,.65]],fact:'Smallest planet and closest to the Sun.'},
 {name:'Venus',tn:'Rocky planet under thick clouds',type:2,r:5,orbit:215,ang:2.1,band:.25,pal:[[.95,.85,.6],[.82,.66,.42],[.98,.92,.76]],atm:[1,.85,.55],fact:'The hottest planet, wrapped in thick clouds of carbon dioxide and sulfuric acid.'},
 {name:'Earth',tn:'Rocky planet',type:1,r:5.3,orbit:270,ang:-.6,earth:1,tilt:.41,pal:[[.04,.16,.45],[.1,.45,.75],[.28,.55,.25]],atm:[.35,.62,1],clouds:1,moons:[{name:'The Moon',r:1.4,d:12,fact:"Earth's only natural satellite."}],fact:'Home. The only world known to have life.'},
 {name:'Mars',tn:'Rocky planet',type:0,r:4,orbit:350,ang:1.2,cap:1,tilt:.44,pal:[[.72,.34,.17],[.45,.2,.1],[.85,.55,.36]],atm:[1,.6,.4],fact:'A cold desert world with the tallest volcano in the solar system, Olympus Mons.'},
 {name:'Jupiter',tn:'Gas giant',type:2,r:22,orbit:600,ang:-1.9,spot:1,pal:[[.85,.74,.58],[.58,.4,.27],[.95,.92,.85]],atm:[1,.9,.7],moons:[{name:'Io',r:1.5,d:34},{name:'Europa',r:1.3,d:42},{name:'Ganymede',r:2.1,d:52},{name:'Callisto',r:1.9,d:62}],fact:'The largest planet. The Great Red Spot is a storm bigger than Earth.'},
 {name:'Saturn',tn:'Gas giant',type:2,r:18,orbit:850,ang:.9,band:.85,bandFreq:1.6,turb:.35,tilt:.47,pal:[[.88,.76,.5],[.72,.58,.36],[.95,.9,.74]],atm:[1,.88,.6],ring:[1.24,2.3,[.9,.84,.7]],sat:1,moons:[{name:'Titan',r:2,d:50}],fact:'Its rings are mostly ice, from specks of dust to chunks as big as houses.'},
 {name:'Uranus',tn:'Ice giant',type:2,r:11,orbit:1080,ang:2.8,band:.2,tilt:1.7,pal:[[.55,.8,.85],[.47,.74,.8],[.68,.87,.9]],atm:[.6,.95,1],ring:[1.5,1.9,[.6,.7,.75]],fact:'It spins tipped on its side, at nearly 98 degrees.'},
 {name:'Neptune',tn:'Ice giant',type:2,r:10.5,orbit:1300,ang:-2.6,band:.45,pal:[[.24,.38,.85],[.17,.27,.7],[.45,.58,.95]],atm:[.4,.6,1],fact:'Home to the fastest winds in the solar system, over 2,000 km/h.'}];
const PAL={rocky:[[[.58,.53,.48],[.36,.32,.3],[.76,.7,.62]],[[.85,.6,.35],[.6,.38,.2],[.95,.8,.55]],[[.72,.32,.2],[.45,.18,.12],[.86,.56,.4]]],
 ice:[[[.85,.93,1],[.55,.7,.85],[1,1,1]],[[.75,.88,.9],[.5,.65,.72],[.95,1,1]]],lava:[[[.13,.09,.08],[1,.36,.05],[.32,.22,.19]]],
 terran:[[[.04,.18,.45],[.1,.45,.7],[.3,.55,.25]],[[.05,.25,.35],[.15,.55,.55],[.55,.45,.3]]],
 gas:[[[.86,.66,.46],[.6,.38,.22],[.96,.88,.76]],[[.56,.62,.86],[.36,.42,.72],[.86,.88,.98]],[[.42,.76,.7],[.26,.56,.56],[.76,.95,.9]],[[.66,.52,.8],[.46,.32,.6],[.9,.82,.96]]],
 icegiant:[[[.45,.7,.95],[.3,.5,.85],[.7,.88,1]],[[.5,.85,.85],[.35,.65,.7],[.8,.97,.97]]]};
const TYPEN={rocky:'Rocky world',ice:'Frozen world',lava:'Lava world',terran:'Ocean world',gas:'Gas giant',icegiant:'Ice giant'};
// ----- Real stars (js/near-stars.js) -----
const realFact=R=>{const n=R[4].length,k=R[3].length;return 'Real star, '+R[1].toLocaleString()+' light-years from the Sun.'+(k>1?' '+k+' stars.':'')+(n?' '+n+' known planet'+(n>1?'s':'')+'.':' No planets confirmed yet.')};
const METHOD={RV:'radial velocity',transit:'transit',imaging:'direct imaging',microlensing:'microlensing',timing:'timing'};
// Known planets become game planets: real order, sizes and temperatures; orbits squeezed like Sol's (270 * sqrt(AU)); colors are a guess.
function realPlanets(s,sunR){const R=s.real,st=R[3][0],si=specInfo(st[1]),L=st[2]||{O:1e5,B:1e3,A:20,F:3,G:1,K:.3,M:.01,D:.003}[si.c],Ts=TEFF[si.c],Ms=Math.max(.08,Math.min(20,L**(1/3.5)));
 const Rs=Math.sqrt(L)*(5772/Ts)**2*.00465,r=rng(s.seed),out=[];let prev=sunR*1.8+10;
 const pl=R[4].map(q=>({q,a:q[1]||(q[2]?Math.cbrt(Ms*(q[2]/365.25)**2):null)})).sort((x,y)=>(x.a??99)-(y.a??99));
 for(const {q,a} of pl){const [name,,P,Re0,Me,T0,yr,m]=q;const Re=Re0||(Me?(Me<2?Me**.28:Me<130?Me**.59:11):null)||1.5,T=T0||(a?Ts*Math.sqrt(Rs/(2*a)):300);
  let kind,tn;
  if(Re>=6){kind='gas';tn=T>900?'Hot Jupiter':'Gas giant'}else if(Re>2.8){kind=T<500?'icegiant':'gas';tn=T<500?'Neptune-like planet':'Warm Neptune-like planet'}
  else if(Re>1.6){kind=T>800?'lava':T<500?'icegiant':'rocky';tn=T<500?'Mini-Neptune or super-Earth':'Super-Earth'}
  else{kind=T>900?'lava':T>400?'rocky':T>=180?'rocky':'ice';tn=T>900?'Lava world':T>400?'Hot rocky planet':T>=180?'Rocky planet, temperate zone':'Frozen rocky planet'}
  const pals=kind==='gas'&&T>900?[PAL.gas[0]]:PAL[kind],orbit=Math.max(prev+(Re>6?60:40),a?270*Math.sqrt(a):prev+60);prev=orbit;
  const d={name,kind,type:{rocky:0,gas:2,icegiant:2,ice:3,lava:4}[kind],orbit,ang:r()*6.283,pal:pals[(r()*pals.length)|0],seed:(r()*1e6)|0,r:Math.max(2.2,Math.min(26,5.3*Re**.6)),tname:tn,band:kind==='icegiant'?.35:1,tilt:(r()-.5)*.3};
  if(kind==='gas'||kind==='icegiant')d.atm=d.pal[2];else if(kind==='lava')d.atm=[1,.4,.15];else if(kind==='rocky'&&T<400&&Re>1)d.atm=[.6,.75,1];
  const f=v=>v<10?v.toFixed(2):Math.round(v).toLocaleString();
  d.fact='Real planet, found '+(yr||'')+(m?' by '+(METHOD[m]||m):'')+'. '+(P?'Orbits in '+f(P)+' days':'Orbit')+(a?' at '+f(a)+' AU':'')+'. About '+f(Re)+' Earth radii'+(T0||a?', around '+Math.round(T-273)+' °C':'')+'. Colors are a guess.';
  out.push(d)}
 return out}
function genPlanets(s){const r=rng(s.seed),n=3+((r()*5)|0),out=[];let orbit=CLS[s.cls].r*3+60;const L='bcdefghi';
 for(let i=0;i<n;i++){orbit+=70+r()*120+(i>n*.45?120:0);const outer=i>n*.45,q=r();
  const kind=outer?(q<.55?'gas':q<.85?'icegiant':'ice'):(q<.45?'rocky':q<.65?'lava':q<.82?'terran':'ice');const pals=PAL[kind];
  const d={name:s.name+' '+L[i],kind,type:{rocky:0,terran:1,gas:2,icegiant:2,ice:3,lava:4}[kind],orbit,ang:r()*6.283,pal:pals[(r()*pals.length)|0],seed:(r()*1e6)|0};
  d.r=kind==='gas'?14+r()*10:kind==='icegiant'?9+r()*3:2.5+r()*3.5;d.band=kind==='icegiant'?.35:1;
  if(kind==='terran'){d.atm=[.4,.7,1];d.clouds=1}else if(kind==='gas'||kind==='icegiant')d.atm=d.pal[2];else if(kind==='lava')d.atm=[1,.4,.15];
  if((kind==='gas'&&r()<.45)||(kind==='icegiant'&&r()<.25))d.ring=[1.3+r()*.2,1.9+r()*.6,d.pal[2]];
  if(kind==='gas'||kind==='icegiant'){d.moons=[];for(let m=0,k=(r()*4)|0;m<k;m++)d.moons.push({name:d.name+' '+['I','II','III','IV'][m],r:1+r()*1.2,d:d.r*(1.8+m*.7)})}
  d.tilt=(r()-.5)*.5;d.fact='Generated world. Its details are made up by the game.';out.push(d)}return out}
function buildLandmark(s){const L=s.lm,grp=new T.Group(),list=[],r=rng(s.seed);let start,edge=900;const look=new V3();
 const glow=(sc,op,col,x=0,y=0,z=0,tex=dotTex,blend=ADD)=>{const m=new T.SpriteMaterial({map:tex,color:new T.Color(...col),transparent:true,opacity:op,blending:blend,depthWrite:false});m.rotation=r()*6.28;const sp=new T.Sprite(m);sp.position.set(x,y,z);sp.scale.set(sc,sc,1);grp.add(sp);return sp};
 const star=(rad,col,x=0,y=0,z=0)=>{const m=new T.Mesh(new T.SphereGeometry(rad,48,32),sunMat(col));m.position.set(x,y,z);grp.add(m);S.suns.push(m);glow(rad*6,.45,col,x,y,z);glow(rad*2.8,.5,[1,.97,.92],x,y,z);return m};
 sunLight.color.setRGB(...L.col.map(v=>Math.min(1,v*1.1)));
 if(L.kind==='star'){const m=star(L.r,L.col);list.push({name:L.name,type:L.sub,fact:L.fact,obj:m,r:L.r,sun:true});edge=L.r*9;start=new V3(L.r*2.2,L.r*.5,L.r*3.6)}
 else if(L.kind==='cluster'){['Alcyone','Atlas','Electra','Maia','Merope','Taygeta','Pleione'].forEach(nm=>{const rad=8+r()*8,m=star(rad,[.6,.75,1],gauss(r)*140,gauss(r)*60,gauss(r)*140);list.push({name:nm,type:'Blue-white star',fact:'One of the bright stars of the Pleiades.',obj:m,r:rad,sun:true})});
  for(let i=0;i<70;i++)glow(80+r()*220,.07+r()*.07,[.45,.6,1],gauss(r)*170,gauss(r)*70,gauss(r)*170,cloudTex);start=new V3(0,90,560)}
 else if(L.kind==='nebula'){const P={orion:{c:[[1,.4,.55],[1,.55,.4],[.5,.6,1]],n:150,sp:[260,180,220]},carina:{c:[[1,.6,.3],[.4,.6,1],[1,.4,.3]],n:170,sp:[340,160,260]},pillars:{c:[[.35,.85,.75],[1,.75,.4],[.4,.6,1]],n:120,sp:[300,220,220]},crab:{c:[[1,.45,.25],[1,.7,.3],[.4,.55,1]],n:150,sp:[220,160,170]}}[L.neb]||{c:[L.col,L.col.map(v=>Math.min(1,v*.6+.4)),[.5,.6,1]],n:120,sp:[260,200,220]};
  const shell=L.neb==='crab'||L.neb==='shell',im=!!L.img,n=im?Math.round(P.n*.3):P.n;
  for(let i=0;i<n;i++){let x=gauss(r)*P.sp[0]*.5,y=gauss(r)*P.sp[1]*.5,z=gauss(r)*P.sp[2]*.5;
   if(shell){const a=r()*6.283,u=r()*2-1,rr=P.sp[0]*(.35+r()*.25),q=Math.sqrt(1-u*u);x=Math.cos(a)*q*rr;y=u*rr*.75;z=Math.sin(a)*q*rr}
   glow(40+r()*140,(.07+r()*.1)*(im?.5:1),P.c[i%3],x,y,z,cloudTex)}
  for(let i=0;i<(im?20:40);i++)glow(4+r()*6,.9,[1,.95,.9],gauss(r)*P.sp[0]*.5,gauss(r)*P.sp[1]*.5,gauss(r)*P.sp[2]*.5);
  if(L.neb==='orion')[[0,0,0],[12,4,-6],[-8,-3,10],[5,-9,4]].forEach((p,i)=>{const m=star(5,[.75,.85,1],...p);list.push({name:['Theta1 Orionis C','Theta1 Orionis A','Theta1 Orionis B','Theta1 Orionis D'][i],type:'Trapezium star',fact:'One of the young, hot Trapezium stars that light up the nebula.',obj:m,r:5,sun:true})});
  if(L.neb==='pillars'&&!im)[[-90,-90,0,220],[10,-90,30,150],[90,-90,-10,110]].forEach(([x,y,z,h])=>{for(let k=0;k<h/10;k++){const t=k/(h/10);glow(44-t*18+r()*8,.85,[.2,.13,.1],x+gauss(r)*5+t*14,y+k*10,z+gauss(r)*5,dotTex,T.NormalBlending)}glow(46,.55,[1,.78,.5],x+14,y+h,z,cloudTex)});
  if(L.neb==='crab'){const ns=neutronStar(grp,{r:3,col:[.7,.85,1],alpha:.6,rev:.9,beam:130,lines:6});grp.userData.tick=(dt,t,cam)=>ns.tick(dt,t,cam);list.push({name:'Crab Pulsar',type:'Neutron star (pulsar)',fact:'A city-sized neutron star left over from the explosion, spinning about 30 times a second. Shown slowed down.',obj:ns.star,r:3})}
  if(L.core){const m=star(4,[.85,.92,1]);list.push({name:L.core[0],type:L.core[1],fact:L.core[2],obj:m,r:4,sun:true})}
  edge=700;start=new V3(0,P.sp[1]*.3,Math.max(...P.sp)*1.6);
  if(im){const H=L.big?1100:900;imageNebula(grp,L,H,r);start=new V3(0,0,H*.62);edge=Math.max(edge,H*.95)}}
 else{const b=L.kind==='bh'?buildBH(L,grp,list):buildPulsar(L,grp,list);start=b.start;edge=b.edge;grp.userData.tick=b.tick}
 S.sysEdge=edge;return{grp,list,start,look}}
// ----- Real nebula images -----
// The photo sits on a plane facing the arrival point, so the first view matches the real picture. A cloud of soft points
// sampled from the same photo gives it depth: both fade with viewing angle, so from the side you see a volume, not a card.
const nebVS=`varying vec2 vU;varying float vF;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vF=dot(normalize(cameraPosition-w.xyz),normalize(mat3(modelMatrix)*vec3(0.,0.,1.)));gl_Position=projectionMatrix*viewMatrix*w;}`;
const nebFS=`uniform sampler2D map;uniform float uB;varying vec2 vU;varying float vF;void main(){float f=pow(abs(vF),.9)*(vF<0.?.55:1.);gl_FragColor=vec4(texture2D(map,vU).rgb*uB*f,1.);}`;
const ptVS=`attribute vec3 ac;attribute float sz;uniform float uScale,uMax;varying vec3 vC;varying float vA;void main(){vec4 w=modelMatrix*vec4(position,1.),mv=viewMatrix*w;float f=abs(dot(normalize(cameraPosition-w.xyz),normalize(mat3(modelMatrix)*vec3(0.,0.,1.))));
 vA=(1.-.8*f)*smoothstep(15.,90.,-mv.z);vC=ac;gl_PointSize=clamp(sz*uScale/-mv.z,1.,uMax);gl_Position=projectionMatrix*mv;}`;
const ptFS=`varying vec3 vC;varying float vA;void main(){vec2 p=gl_PointCoord*2.-1.;float a=exp(-dot(p,p)*3.)*vA;if(a<.01)discard;gl_FragColor=vec4(vC*a,1.);}`;
function imageNebula(grp,L,H,r){const map=imgTex(L.img,img=>{
  const W=H*img.width/img.height;plane.scale.set(W,H,1);
  const cw=48,ch=Math.max(8,Math.round(cw*img.height/img.width)),c=document.createElement('canvas');c.width=cw;c.height=ch;const x=c.getContext('2d');x.drawImage(img,0,0,cw,ch);const px=x.getImageData(0,0,cw,ch).data;
  const N=isTouch?400:700,pos=new Float32Array(N*3),col=new Float32Array(N*3),sz=new Float32Array(N),cell=W/cw;let k=0,tries=0;
  while(k<N&&tries++<N*40){const i=(r()*cw)|0,j=(r()*ch)|0,o=(j*cw+i)*4,R=px[o]/255,G=px[o+1]/255,B=px[o+2]/255,lum=.3*R+.55*G+.15*B;if(r()>lum*1.4)continue;
   pos.set([(i/cw-.5)*W+(r()-.5)*cell,(.5-j/ch)*H+(r()-.5)*cell,gauss(r)*H*.16*(.4+lum)],k*3);col.set([R*.14,G*.14,B*.14],k*3);sz[k]=cell*(1.6+r()*2);k++}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos.subarray(0,k*3),3));g.setAttribute('ac',new T.BufferAttribute(col.subarray(0,k*3),3));g.setAttribute('sz',new T.BufferAttribute(sz.subarray(0,k),1));
  const u={uScale:{value:600},uMax:{value:(isTouch?120:200)*PR}},pts=new T.Points(g,new T.ShaderMaterial({uniforms:u,vertexShader:ptVS,fragmentShader:ptFS,transparent:true,depthWrite:false,blending:ADD}));
  pts.onBeforeRender=(rr,sc,cam)=>{u.uScale.value=rr.getDrawingBufferSize(v2s).y/(2*Math.tan(cam.fov*Math.PI/360))};pts.frustumCulled=false;grp.add(pts)});
 const plane=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms:{map:{value:map},uB:{value:.8}},vertexShader:nebVS,fragmentShader:nebFS,transparent:true,depthWrite:false,blending:ADD,side:T.DoubleSide}));
 plane.scale.set(H,H,1);grp.add(plane)}
const v2s=new T.Vector2();
function buildSystem(s){if(s.lm)return buildLandmark(s);const grp=new T.Group(),si=s.real?specInfo(s.real[3][0][1]):null,cl=CLS[s.cls],sunR=s.sol?40:cl.r*(si?si.k:1),list=[];
 S.sunMesh=new T.Mesh(new T.SphereGeometry(sunR,64,48),sunMat(cl.c));grp.add(S.sunMesh);S.suns.push(S.sunMesh);
 const glow=(sc,op,col)=>{const m=new T.SpriteMaterial({map:dotTex,color:new T.Color(...col),transparent:true,opacity:op,blending:ADD,depthWrite:false});const sp=new T.Sprite(m);sp.scale.set(sc,sc,1);grp.add(sp)};
 glow(sunR*7,.5,cl.c);glow(sunR*3.2,.55,[1,.97,.9]);sunLight.color.setRGB(...cl.c.map(v=>Math.min(1,v*1.1)));
 list.push({name:s.real?s.real[3][0][0]:s.name,type:si?si.n+(s.real[3][0][1]?' ('+s.real[3][0][1]+')':''):cl.n,fact:s.sol?'Our star. A yellow dwarf about 4.6 billion years old.':s.real?'A real star, '+s.real[1].toLocaleString()+' light-years from the Sun.':'The star at the heart of this system.',obj:S.sunMesh,r:sunR,sun:true});
 const defs=s.sol?SOL.map((d,i)=>({...d,ang:solAngle(d.name),seed:i*131+7,tname:d.tn})):s.real?realPlanets(s,sunR):genPlanets(s);
 for(const d of defs){const pg=new T.Group();pg.position.set(Math.cos(d.ang)*d.orbit,0,Math.sin(d.ang)*d.orbit);grp.add(pg);
  const tg=new T.Group();tg.rotation.z=d.tilt||0;pg.add(tg);const geo=new T.SphereGeometry(d.r,64,48),body=new T.Mesh(geo,planetMat(d.earth?{...d,map:earthMap()}:d));tg.add(body);
  body.add(new T.Mesh(geo,outlineMat(d.r*.025)));
  if(d.clouds){const cm=new T.Mesh(new T.SphereGeometry(d.r*1.02,64,48),cloudMat(d.seed));tg.add(cm);body.userData.clouds=cm}
  if(d.atm){tg.add(new T.Mesh(new T.SphereGeometry(d.r*1.045,48,32),atmMat(d.atm,d.type===2?.5:1.1)))}
  if(d.ring){const rg=new T.Mesh(new T.RingGeometry(d.r*d.ring[0],d.r*d.ring[1],160,1),ringMat(d.ring[2],d.r*d.ring[0],d.r*d.ring[1],d.seed,d.r,d.sat));rg.material.uniforms.uCen.value.copy(pg.position);rg.rotation.x=-Math.PI/2+(d.sat?0:.12);tg.add(rg)}
  const ol=new T.LineLoop(new T.BufferGeometry().setFromPoints(Array.from({length:160},(_,i)=>new V3(Math.cos(i/160*6.283)*d.orbit,0,Math.sin(i/160*6.283)*d.orbit))),new T.LineBasicMaterial({color:0x7fe3ff,transparent:true,opacity:.08}));grp.add(ol);
  const item={name:d.name,type:d.tname||TYPEN[d.kind],fact:d.fact,obj:pg,body,r:d.r,spin:.05+((d.seed%7)/40)};list.push(item);
  for(const[mi,m]of(d.moons||[]).entries()){const md={type:0,pal:PAL.rocky[0].map(c=>c.map(v=>v*.9+.08)),seed:d.seed+mi*17,atm:null};const mg=new T.Group(),mb=new T.Mesh(new T.SphereGeometry(m.r,32,24),planetMat(md));mb.add(new T.Mesh(mb.geometry,outlineMat(m.r*.03)));mg.add(mb);grp.add(mg);
   list.push({name:m.name,type:'Moon',fact:m.fact||(s.sol?'A moon of '+d.name+'.':'Generated moon.'),obj:mg,body:mb,r:m.r,moon:{p:pg,d:m.d+d.r,a:mi*2.1+d.seed%5,s:.08/(1+mi*.5)},spin:.03})}}
 // Companion stars of real systems, placed beyond the planets (their real separations vary a lot).
 const outer=defs.length?defs[defs.length-1].orbit:sunR*4;
 if(s.real)s.real[3].slice(1).forEach(([nm,sp],k)=>{const ci=specInfo(sp),cc=CLS[ci.c],rr=cc.r*ci.k,dd=Math.max(outer*1.5,sunR*8)+k*rr*6+rr*3,a=2.2+k*2.4;
  const m=new T.Mesh(new T.SphereGeometry(rr,48,32),sunMat(cc.c));m.position.set(Math.cos(a)*dd,0,Math.sin(a)*dd);grp.add(m);S.suns.push(m);
  const g1=new T.Sprite(new T.SpriteMaterial({map:dotTex,color:new T.Color(...cc.c),transparent:true,opacity:.5,blending:ADD,depthWrite:false}));g1.scale.set(rr*7,rr*7,1);g1.position.copy(m.position);grp.add(g1);
  list.push({name:nm,type:ci.n+(sp?' ('+sp+')':''),fact:'A companion star in the '+s.name+' system.',obj:m,r:rr,sun:true})});
 if(!defs.length){const st=new V3(sunR*2.4,sunR*.6,sunR*4.2);S.sysEdge=Math.max(sunR*10,list.length>1?list[list.length-1].obj.position.length()*1.3:0);return{grp,list,start:st,look:new V3()}}
 const first=s.sol?defs[2]:(defs.find(d=>d.orbit>200)||defs[0]),fp=new V3(Math.cos(first.ang)*first.orbit,0,Math.sin(first.ang)*first.orbit),out=fp.clone().normalize();
 const start=fp.clone().add(out.multiplyScalar(first.r*3+14)).add(new V3(first.r*1.5+6,first.r*.6+3,0));
 S.sysEdge=Math.max(defs[defs.length-1].orbit*1.25,list.filter(b=>b.sun).reduce((m,b)=>Math.max(m,b.obj.position.length()*1.3),0));if(s.sol)S.sysEdge=Math.max(S.sysEdge,addSol(grp,list)+150);return{grp,list,start,look:fp}}
export {CLS,LM,buildSystem,genName,specInfo,sysFact,sysType};
