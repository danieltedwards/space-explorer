// Earth's sky calendar: the next solstice or equinox, and the next eclipses.
// Solstices and equinoxes: Meeus, Astronomical Algorithms, table 27.a (mean instants, years 2000-3000; within about
// an hour, so the date is right). Eclipses: NASA / Wikipedia lists of 21st-century solar and lunar eclipses (UTC dates).
const SEASONS=[['March equinox',[2451623.80984,365242.37404,.05169,-.00411,-.00057]],['June solstice',[2451716.56767,365241.62603,.00325,.00888,-.0003]],
 ['September equinox',[2451810.21715,365242.01767,-.11575,.00337,.00078]],['December solstice',[2451900.05952,365242.74049,-.06223,-.00823,.00032]]];
const SAY={'March equinox':'day and night are about equal everywhere; spring starts in the north, autumn in the south',
 'June solstice':'the longest day in the north and the shortest in the south',
 'September equinox':'day and night are about equal everywhere; autumn starts in the north, spring in the south',
 'December solstice':'the longest night in the north and the longest day in the south'};
const jdDate=jd=>new Date((jd-2440587.5)*864e5);
function seasonDate(i,year){const Y=(year-2000)/1000,c=SEASONS[i][1];return jdDate(c[0]+c[1]*Y+c[2]*Y*Y+c[3]*Y**3+c[4]*Y**4)}
// The next solstice or equinox (today's counts as next until the day is over), with what it means.
function nextSeason(now=new Date()){const day0=new Date(now);day0.setHours(0,0,0,0);
 for(let y=now.getFullYear();y<=now.getFullYear()+1;y++)for(let i=0;i<4;i++){const d=seasonDate(i,y);if(d>=day0)return{n:SEASONS[i][0],d,say:SAY[SEASONS[i][0]]}}}
// [date (UTC), kind, type, longest totality or annular phase, where]
const ECL=[['2027-02-06','solar','Annular','7 min 51 s','Chile, Argentina and the South Atlantic'],['2027-02-20','lunar','Penumbral'],
 ['2027-07-18','lunar','Penumbral'],['2027-08-02','solar','Total','6 min 23 s','Spain, North Africa, Egypt, Saudi Arabia, Yemen and Somalia'],['2027-08-17','lunar','Penumbral'],
 ['2028-01-12','lunar','Partial'],['2028-01-26','solar','Annular','10 min 27 s','Ecuador, Peru, Brazil, Portugal and Spain'],['2028-07-06','lunar','Partial'],
 ['2028-07-22','solar','Total','5 min 10 s','Australia and New Zealand'],['2028-12-31','lunar','Total','1 h 11 min'],['2029-01-14','solar','Partial',null,'North and Central America'],
 ['2029-06-12','solar','Partial',null,'Northern Europe, Greenland, Alaska and Canada'],['2029-06-26','lunar','Total','1 h 42 min'],['2029-07-11','solar','Partial',null,'Southern Chile and Argentina'],
 ['2029-12-05','solar','Partial',null,'Southern Argentina, Chile and Antarctica'],['2029-12-20','lunar','Total','53 min'],
 ['2030-06-01','solar','Annular','5 min 21 s','North Africa, Greece, Turkey, Russia, China and Japan'],['2030-06-15','lunar','Partial'],
 ['2030-11-25','solar','Total','3 min 44 s','Namibia, Botswana, South Africa and Australia'],['2030-12-09','lunar','Penumbral'],
 ['2031-05-07','lunar','Penumbral'],['2031-05-21','solar','Annular','5 min 26 s','Southern Africa, India, Sri Lanka, Thailand, Malaysia and Indonesia'],
 ['2031-06-05','lunar','Penumbral'],['2031-10-30','lunar','Penumbral'],['2031-11-14','solar','Hybrid','1 min 8 s','the Pacific and Panama']].map(([d,k,t,dur,w])=>({d:new Date(d+'T12:00:00Z'),k,t,dur,w}));
// The next eclipse of any kind, and the next total ones (where those differ).
function nextEclipses(now=new Date()){const day0=+now-864e5,up=ECL.filter(e=>+e.d>=day0);if(!up.length)return[];
 const out=[up[0]];for(const k of ['solar','lunar']){const t=up.find(e=>e.k===k&&e.t==='Total');if(t&&!out.includes(t))out.push(t)}return out}
export {nextSeason,nextEclipses};
