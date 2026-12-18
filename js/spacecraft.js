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
export {CRAFT,addCraft};
