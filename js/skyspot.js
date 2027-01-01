// Where a real star sits in Earth's sky: its constellation (IAU boundaries, js/const-bounds.js) and how bright it looks
// from Earth. The direction comes from the star's galactic x, y, z in near-stars.js, turned into J2000 RA/Dec; the
// brightness from its visual luminosity (HYG) and distance: M = 4.83 - 2.5 log L, m = M + 5 log(d / 10 pc).
import {BOUNDS} from './const-bounds.js';
// galactic -> equatorial (J2000): the transpose of the Hipparcos ICRS-to-galactic rotation
const T=[[-.0548755604,-.8734370902,-.4838350155],[.4941094279,-.4448296300,.7469822445],[-.8676661490,-.1980763734,.4559837762]];
function raDec([x,y,z]){const e=[0,1,2].map(i=>T[0][i]*x+T[1][i]*y+T[2][i]*z),r=Math.hypot(...e);
 return [((Math.atan2(e[1],e[0])*180/Math.PI)+360)%360,Math.asin(e[2]/r)*180/Math.PI]}
function inside(a,x,y){let c=false;for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){const xi=a[i],yi=a[i+1],xj=a[j],yj=a[j+1];
 if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}
function constOf(ra,dec){for(const k of [0,360,-360])for(const [n,a] of BOUNDS)if(inside(a,ra+k,dec))return n;return null}
const appMag=(L,ly)=>L>0&&ly>0?4.83-2.5*Math.log10(L)+5*Math.log10(ly/3.2616/10):null;
// "In Centaurus. About magnitude 11: you need a telescope."
function skyText(xyz,L,ly){const c=xyz?constOf(...raDec(xyz)):null,m=appMag(L,ly);let t=c?'In '+c+'.':'';
 if(m!=null){const s=m<1.5?'one of the brightest stars in the night sky':m<6?'you can see it without a telescope from a dark place':m<9?'you need binoculars':'you need a telescope';
  t+=(t?' ':'')+'About magnitude '+(Math.abs(m)<10?m.toFixed(1):Math.round(m))+': '+s+'.'}
 return t||null}
// The constellation a star-map system lies in, worked out once: real stars by their galactic x, y, z; landmarks
// (Betelgeuse, the Orion Nebula...) by their galactic longitude and latitude. Null for Sol and other galaxies' objects.
const lbDir=(l,b)=>{l*=Math.PI/180;b*=Math.PI/180;return [Math.cos(b)*Math.cos(l),Math.cos(b)*Math.sin(l),Math.sin(b)]};
const sysCon=s=>s._con!==undefined?s._con:(s._con=s.real?constOf(...raDec(s.real[2])):s.lm&&!s.lm.gal&&s.lm.l!=null&&s.lm.b!=null?constOf(...raDec(lbDir(s.lm.l,s.lm.b))):null);
export {raDec,constOf,appMag,skyText,sysCon};
