// The five spacecraft leaving the solar system, at their real directions and rounded distances for late 2026.
// Directions are each craft's sky position seen from the Sun (RA/Dec, J2000; NASA/JPL), turned into Sol's ecliptic
// frame; distances in AU are rounded (Voyager 1 passed one light-day from Earth in November 2026).
import {T,V3} from './core.js';
import {dotTex} from './textures.js';
import {ADD} from './core.js';

// [name, RA hours, Dec degrees, distance AU, type, fact]
const CRAFT=[
 ['Voyager 1',17.23,12.0,173,'Spacecraft (NASA, launched 1977)',"The farthest human-made object. It flew past Jupiter and Saturn, crossed into interstellar space in 2012 and is still sending data, a day's light-travel away."],
 ['Voyager 2',20.1,-57.9,145,'Spacecraft (NASA, launched 1977)','The only craft to visit Uranus and Neptune. It entered interstellar space in 2018 and is still talking to Earth.'],
 ['New Horizons',19.1,-20.6,65,'Spacecraft (NASA, launched 2006)','Flew past Pluto in 2015 and the Kuiper belt object Arrokoth in 2019, and is still heading out.'],
 ['Pioneer 10',5.2,26.0,141,'Spacecraft (NASA, launched 1972)','The first craft to cross the asteroid belt and fly past Jupiter. Its last signal reached Earth in 2003; it is coasting toward Aldebaran.'],
 ['Pioneer 11',18.85,-8.4,119,'Spacecraft (NASA, launched 1973)','The first craft to fly past Saturn, in 1979. It fell silent in 1995 and is coasting toward the constellation Aquila.']];
const EPS=23.4393*Math.PI/180;
// RA/Dec to an ecliptic unit vector (x toward the March equinox, z toward the north ecliptic pole)
function ecl(raH,dec){const a=raH*15*Math.PI/180,d=dec*Math.PI/180,x=Math.cos(d)*Math.cos(a),y=Math.cos(d)*Math.sin(a),z=Math.sin(d);
 return [x,y*Math.cos(EPS)+z*Math.sin(EPS),-y*Math.sin(EPS)+z*Math.cos(EPS)]}
// A small probe: a white dish on a box with a boom, and a faint radio beacon glow so it can be found.
function probe(dish){const g=new T.Group(),m=new T.MeshLambertMaterial({color:0x5e5c57}),gold=new T.MeshLambertMaterial({color:0x6a5020});
 const d=new T.Mesh(new T.CylinderGeometry(dish,dish*.25,dish*.28,24,1,true),m);d.material.side=T.DoubleSide;d.rotation.x=Math.PI/2;g.add(d);
 const bus=new T.Mesh(new T.BoxGeometry(dish*.5,dish*.32,dish*.5),gold);bus.position.z=dish*.3;g.add(bus);
 const boom=new T.Mesh(new T.CylinderGeometry(dish*.025,dish*.025,dish*2.4,6),m);boom.rotation.z=Math.PI/2;boom.position.z=dish*.3;g.add(boom);
 const rtg=new T.Mesh(new T.CylinderGeometry(dish*.08,dish*.08,dish*.4,8),m);rtg.position.set(-dish*1.15,0,dish*.3);rtg.rotation.z=Math.PI/2;g.add(rtg);
 const sp=new T.Sprite(new T.SpriteMaterial({map:dotTex,color:new T.Color(.55,.85,1),transparent:true,opacity:.22,blending:ADD,depthWrite:false}));sp.scale.set(dish*2.2,dish*2.2,1);g.add(sp);
 return g}
function addCraft(grp,list,toGame){let far=0;
 for(const [n,ra,dec,au,type,fact] of CRAFT){const u=ecl(ra,dec),pg=new T.Group();toGame(u[0]*au,u[1]*au,u[2]*au,pg.position);grp.add(pg);
  const body=probe(.45);body.lookAt(new V3());pg.add(body);far=Math.max(far,pg.position.length());
  list.push({name:n,type,fact,obj:pg,r:.6,craft:true,spin:0})}
 return far}

// ----- Observatories at the Sun-Earth Lagrange points -----
// L1 and L2 are about 1.5 million km from Earth, toward and away from the Sun (about four times the Moon's distance; shortened here).
// Each craft is drawn a little off the point because
// they really fly wide "halo" orbits around it.
const LPT=[
 ['James Webb Space Telescope','L2',[0,5,0],'jwst','Space telescope (NASA, ESA, CSA; launched 2021)','The largest telescope in space. Its gold mirror, 6.5 m across, sees infrared light from the first galaxies, newborn stars and the air of exoplanets. A sunshield the size of a tennis court keeps it at -233 °C.'],
 ['Euclid','L2',[0,-4,6],'euclid','Space telescope (ESA, launched 2023)','Mapping billions of galaxies across a third of the sky to measure dark matter and dark energy, the unseen 95% of the universe.'],
 ['SOHO','L1',[0,3,4],'soho','Solar observatory (ESA and NASA, launched 1995)','Has watched the Sun nonstop for three decades from L1, warning of solar storms. Amateurs using its pictures have found more than 5,000 comets.']];
const LD=40; // game units from Earth's center: beyond the Moon (about 17), shortened like every distance in Sol
const lam=c=>new T.MeshLambertMaterial({color:c,side:T.DoubleSide});
function hexMirror(r){const g=new T.Group(),m=lam(0x7a5a18),h=r*.18;
 const cells=[[0,0]];for(let i=0;i<6;i++)cells.push([Math.cos(i*Math.PI/3+Math.PI/6)*h*1.75,Math.sin(i*Math.PI/3+Math.PI/6)*h*1.75]);
 for(let i=0;i<12;i++){const a=i*Math.PI/6+(i%2?0:Math.PI/6*0),d=i%2?h*3.03:h*3.5;cells.push([Math.cos(i*Math.PI/6)*d,Math.sin(i*Math.PI/6)*d])}
 for(const [x,y] of cells.slice(1)){const c=new T.Mesh(new T.CircleGeometry(h*.95,6),m);c.position.set(x,y,0);c.rotation.z=Math.PI/6;g.add(c)}
 return g}
function model(kind){const g=new T.Group();
 if(kind==='jwst'){ // sunshield (faces the Sun, +z here), mirror and boom on the cold side
  const sh=new T.Mesh(new T.PlaneGeometry(1,1),lam(0x5d5468));sh.rotation.z=Math.PI/4;sh.scale.set(.9,.6,1);g.add(sh);
  for(let i=1;i<3;i++){const l=sh.clone();l.position.z=-i*.025;g.add(l)}
  const mir=hexMirror(.7);mir.position.set(0,.18,-.32);mir.rotation.x=.25;g.add(mir);
  const sec=new T.Mesh(new T.CylinderGeometry(.008,.008,.42,5),lam(0x55524c));sec.rotation.x=Math.PI/2;sec.position.set(0,.18,-.5);g.add(sec);
  const bus=new T.Mesh(new T.BoxGeometry(.18,.12,.12),lam(0x4a4640));bus.position.z=.1;g.add(bus)}
 else if(kind==='euclid'){
  const tube=new T.Mesh(new T.CylinderGeometry(.14,.14,.42,20),lam(0x5a5852));tube.rotation.x=Math.PI/2;g.add(tube);
  const sh=new T.Mesh(new T.PlaneGeometry(.5,.55),lam(0x3c3e55));sh.position.set(0,.2,0);sh.rotation.x=Math.PI/2;sh.rotation.y=0;g.add(sh)}
 else{ // SOHO: a box with two solar wings
  const box=new T.Mesh(new T.BoxGeometry(.22,.22,.3),lam(0x6a5a30));g.add(box);
  for(const sx of [-1,1]){const w=new T.Mesh(new T.PlaneGeometry(.42,.16),lam(0x2a3258));w.position.x=sx*.32;g.add(w)}}
 const sp=new T.Sprite(new T.SpriteMaterial({map:dotTex,color:new T.Color(.55,.85,1),transparent:true,opacity:.18,blending:ADD,depthWrite:false}));sp.scale.set(1.4,1.4,1);g.add(sp);
 return g}
function addLagrange(grp,list){const E=list.find(b=>b.name==='Earth');if(!E)return;const ep=E.obj.position,out=ep.clone().normalize(),up=new V3(0,1,0),side=new V3().crossVectors(out,up).normalize();
 for(const [n,pt,[ox,oy,oz],kind,type,fact] of LPT){const pg=new T.Group();pg.position.copy(ep).addScaledVector(out,pt==='L2'?LD:-LD).addScaledVector(up,oy).addScaledVector(side,oz);grp.add(pg);
  const body=model(kind);body.lookAt(pg.position.clone().sub(pg.position.clone().normalize()));pg.add(body); // +z toward the Sun
  list.push({name:n,type,fact:fact+' It orbits the Sun-Earth '+pt+' point, about 1.5 million km '+(pt==='L2'?'beyond Earth, away from':'from Earth toward')+' the Sun.',obj:pg,r:.8,craft:true,spin:0,lag:{from:E.obj}})}}
export {probe,CRAFT,addCraft,addLagrange};
