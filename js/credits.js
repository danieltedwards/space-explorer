// Real space images: where each one comes from, its credit line, lazy texture loading and the Credits screen.
// Every image here is CC BY 4.0 (ESA/Webb, ESA/Hubble, ESO). The licence asks for the credit line, unaltered, with a live link.
import {T,isTouch} from './core.js';

const CC='https://creativecommons.org/licenses/by/4.0/';
const SRC={webb:['ESA/Webb','https://esawebb.org/images/'],hub:['ESA/Hubble','https://esahubble.org/images/'],eso:['ESO','https://www.eso.org/public/images/']};
// key: [site, image id, what it shows, credit line exactly as published]
const IMG={
 milkyway:['eso','eso0932a','The Milky Way panorama (the sky backdrop inside our galaxy)','ESO/S. Brunier'],
 orion:['hub','heic0601a','Orion Nebula (Hubble)','NASA, ESA, M. Robberto (Space Telescope Science Institute/ESA) and the Hubble Space Telescope Orion Treasury Project Team'],
 pillars:['webb','weic2216a','Pillars of Creation (Webb)','NASA, ESA, CSA, STScI; J. DePasquale, A. Koekemoer, A. Pagan (STScI).'],
 carina:['webb','weic2205a','Cosmic Cliffs in the Carina Nebula (Webb)','NASA, ESA, CSA, and STScI'],
 crab:['webb','weic2326a','Crab Nebula (Webb)','NASA, ESA, CSA, STScI, T. Temim (Princeton University)'],
 pleiades:['eso','b11','The Pleiades','ESO/S. Brunier'],
 sring:['webb','weic2207b','Southern Ring Nebula (Webb)','NASA, ESA, CSA, STScI, and the Webb ERO Production Team'],
 ring:['webb','weic2320b','Ring Nebula (Webb)','ESA/Webb, NASA, CSA, M. Barlow, N. Cox, R. Wesson'],
 casa:['webb','weic2311a','Cassiopeia A (Webb)','NASA, ESA, CSA, D. Milisavljevic (Purdue University), T. Temim (Princeton University), I. De Looze (UGent), J. DePasquale (STScI)'],
 rhooph:['webb','weic2316a','Rho Ophiuchi cloud complex (Webb)','NASA, ESA, CSA, STScI, K. Pontoppidan (STScI), A. Pagan (STScI)'],
 horsehead:['hub','heic1307a','Horsehead Nebula in infrared (Hubble)','NASA, ESA, and the Hubble Heritage Team (AURA/STScI)'],
 lagoon:['hub','heic1808a','Lagoon Nebula (Hubble)','NASA, ESA, STScI'],
 helix:['hub','heic0307a','Helix Nebula (Hubble)','NASA, NOAO, ESA, the Hubble Helix Nebula Team, M. Meixner (STScI), and T.A. Rector (NRAO).'],
 catseye:['hub','heic0414a',"Cat's Eye Nebula (Hubble)",'ESA, NASA, HEIC and The Hubble Heritage Team (STScI/AURA)'],
 tarantula:['webb','weic2212a','Tarantula Nebula (Webb)','NASA, ESA, CSA, and STScI'],
 ngc602:['webb','weic2425a','NGC 602 (Webb)','ESA/Webb, NASA & CSA, P. Zeidler, E. Sabbi, A. Nota, M. Zamani (ESA/Webb)'],
 lmc:['eso','b01','Large and Small Magellanic Clouds','ESO/S. Brunier'],
 m31:['eso','b07','Andromeda Galaxy','ESO/S. Brunier'],
 m33:['hub','heic1901a','Triangulum Galaxy, M33 (Hubble)','NASA, ESA, and M. Durbin, J. Dalcanton, and B. F. Williams (University of Washington)'],
 m81:['hub','heic0710a',"Bode's Galaxy, M81 (Hubble)",'NASA, ESA and the Hubble Heritage Team (STScI/AURA). Acknowledgment: A. Zezas and J. Huchra (Harvard-Smithsonian Center for Astrophysics)'],
 m51:['hub','heic0506a','Whirlpool Galaxy, M51 (Hubble)','NASA, ESA, S. Beckwith (STScI), and The Hubble Heritage Team (STScI/AURA)'],
 m104:['hub','opo0328a','Sombrero Galaxy, M104 (Hubble)','NASA/ESA and The Hubble Heritage Team (STScI/AURA)']};
// The SMC thumbnail is cut from the same ESO photo as the LMC one.
const FILE={smc:'lmc'};
const credit=k=>{const i=IMG[FILE[k]||k];return i?'Image: '+i[3]:''};
const link=k=>{const i=IMG[FILE[k]||k];return SRC[i[0]][1]+i[1]+'/'};

// ----- Lazy textures (each file is fetched the first time it's needed, then cached) -----
const ld=new T.TextureLoader(),tc={};
function tex(path,onImg){if(tc[path]){if(onImg)tc[path].then(onImg);return tc[path].t}
 let res;const p=new Promise(r=>res=r);const t=ld.load(path,tt=>{tt.needsUpdate=true;res(tt.image)});p.t=t;tc[path]=p;if(onImg)p.then(onImg);return t}
const imgTex=(k,onImg)=>tex('assets/space/'+k+'.jpg',onImg);
const thumbTex=k=>tex('assets/space/thumbs/'+k+'.jpg');
const thumbImg={};function thumb(k){if(!thumbImg[k]){const im=new Image();im.src='assets/space/thumbs/'+k+'.jpg';thumbImg[k]=im}return thumbImg[k]}
const panoPath='assets/space/milkyway-'+(isTouch?'2k':'4k')+'.jpg';

export {CC,IMG,SRC,credit,imgTex,link,panoPath,tex,thumb,thumbTex};
