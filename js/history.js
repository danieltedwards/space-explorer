// On this day in space: a real event from this calendar date, shown under the start screen's title. When nothing on the
// list falls today, it shows the next one coming up. Dates are UTC dates of the event as NASA, ESA and the IAU give them.
import {$} from './core.js';

const EV=[
 ['01-01',1801,'Giuseppe Piazzi spotted Ceres, the first asteroid ever found.'],
 ['01-01',2019,'New Horizons flew past Arrokoth, the most distant world any spacecraft has visited.'],
 ['01-04',2004,'The rover Spirit landed on Mars.'],
 ['01-07',1610,'Galileo first saw moons circling Jupiter.'],
 ['01-14',2005,"ESA's Huygens probe landed on Titan, Saturn's biggest moon."],
 ['01-24',1986,'Voyager 2 flew past Uranus, still the only visit.'],
 ['01-31',1958,'Explorer 1, the first US satellite, was launched.'],
 ['02-14',1990,'Voyager 1 looked back and took the Pale Blue Dot photo of Earth.'],
 ['02-15',2013,'A meteor exploded over Chelyabinsk, Russia, brighter than the Sun.'],
 ['02-18',1930,'Clyde Tombaugh discovered Pluto.'],
 ['02-20',1962,'John Glenn became the first American to orbit Earth.'],
 ['02-22',2017,'Astronomers announced seven Earth-sized planets around TRAPPIST-1.'],
 ['03-13',1781,'William Herschel discovered Uranus, the first planet found with a telescope.'],
 ['03-18',1965,'Alexei Leonov made the first spacewalk.'],
 ['04-10',2019,'The first image of a black hole, M87*, was released.'],
 ['04-12',1961,'Yuri Gagarin became the first person in space.'],
 ['04-24',1990,'The Hubble Space Telescope was launched.'],
 ['05-05',1961,'Alan Shepard became the first American in space.'],
 ['05-12',2022,"The first image of Sagittarius A*, the Milky Way's central black hole, was released."],
 ['06-13',2010,"Hayabusa brought pieces of asteroid Itokawa back to Earth."],
 ['06-16',1963,'Valentina Tereshkova became the first woman in space.'],
 ['06-30',1908,'An asteroid or comet exploded over Tunguska, Siberia, flattening 2,000 square km of forest.'],
 ['07-04',1997,'Mars Pathfinder landed, carrying the first Mars rover, Sojourner.'],
 ['07-14',2015,'New Horizons flew past Pluto.'],
 ['07-16',1994,'Pieces of comet Shoemaker-Levy 9 began crashing into Jupiter.'],
 ['07-20',1969,'Apollo 11 landed on the Moon.'],
 ['08-06',2012,'The rover Curiosity landed on Mars.'],
 ['08-20',1977,'Voyager 2 was launched.'],
 ['08-24',2006,'Astronomers voted to call Pluto a dwarf planet.'],
 ['08-25',2012,'Voyager 1 crossed into interstellar space.'],
 ['09-05',1977,'Voyager 1 was launched.'],
 ['09-14',2015,'LIGO first detected gravitational waves, from two black holes merging.'],
 ['09-15',2017,'Cassini ended its mission by diving into Saturn.'],
 ['09-23',1846,'Johann Galle found Neptune, where math said it would be.'],
 ['09-24',2023,'OSIRIS-REx dropped off pieces of asteroid Bennu on Earth.'],
 ['09-26',2022,'DART crashed into the moonlet Dimorphos and changed its orbit.'],
 ['10-04',1957,'Sputnik 1, the first satellite, was launched.'],
 ['10-06',1995,'The first planet around a Sun-like star, 51 Pegasi b, was announced.'],
 ['10-19',2017,"'Oumuamua, the first known visitor from another star, was discovered."],
 ['11-03',1957,'The dog Laika rode Sputnik 2 into orbit.'],
 ['11-12',2014,'Philae became the first probe to land on a comet, 67P.'],
 ['11-20',1998,'Zarya, the first piece of the International Space Station, was launched.'],
 ['11-26',2018,'InSight landed on Mars to listen for marsquakes.'],
 ['12-03',2018,'OSIRIS-REx arrived at asteroid Bennu.'],
 ['12-07',1972,'Apollo 17 astronauts took the Blue Marble photo of the whole Earth.'],
 ['12-14',1972,'Apollo 17 left the Moon: the last time people walked there.'],
 ['12-21',1968,'Apollo 8 launched, the first crew to leave Earth orbit.'],
 ['12-24',1968,"Apollo 8's crew orbited the Moon and photographed Earthrise."],
 ['12-25',2021,'The James Webb Space Telescope was launched.']];

const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const md=d=>String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
// Today's events, or else the next date on the list (wrapping past New Year).
function onThisDay(now=new Date()){const k=md(now),today=EV.filter(e=>e[0]===k);if(today.length)return {today:true,list:today};
 const nx=EV.find(e=>e[0]>k)||EV[0];return {today:false,list:EV.filter(e=>e[0]===nx[0])}}
const el=document.createElement('p');el.id='otd';
{const sub=document.querySelector('#start .sub');if(sub)sub.after(el)}
function show(){const {today,list}=onThisDay(),e=list[list.length-1],[m,d]=e[0].split('-');
 const b=document.createElement('b');b.textContent=today?'On this day in '+e[1]+': ':'Coming up on '+MON[+m-1]+' '+(+d)+': in '+e[1]+', ';
 el.textContent='';el.append(b,e[2])}
show();
export {EV,onThisDay};
