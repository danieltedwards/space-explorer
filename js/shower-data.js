// More yearly meteor showers, each along its parent's real orbit (osculating elements from NASA JPL Horizons for
// 1 January 2027, ecliptic J2000: [a (AU), e, inclination, ascending node, argument of perihelion]). Peaks and best
// rates (ZHR) from the International Meteor Organization. mk: where Earth is at the peak (heliocentric ecliptic
// longitude, degrees), used for the marker when the parent's orbit no longer lines up with the stream. Same shape as SHOWERS in sol-data.js.
export const MORE_SHOWERS=[
 {n:'Quadrantids',parent:'asteroid 2003 EH1',peak:[1,3],zhr:110,col:[.6,.75,1],el:[3.123432,.618567,70.8705,283.0045,171.3517],
  note:'Its parent is probably a dead comet; its orbit has since drifted, so today it passes about 0.2 AU outside Earth\'s orbit, but the dust stream is still in our way. The peak lasts only a few hours.'},
 {n:'Lyrids',parent:'comet Thatcher (C/1861 G1)',peak:[4,22],zhr:18,col:[.9,.9,1],el:[56.2368,.983063,79.5830,31.8514,213.4702],
  note:'Chinese records describe Lyrid meteors 2,700 years ago, the oldest known shower. Thatcher itself is not due back until about 2276.'},
 {n:'Draconids',parent:'comet 21P/Giacobini-Zinner',peak:[10,8],zhr:10,col:[1,.9,.5],el:[3.488385,.711288,32.0964,195.2436,172.9345],
  note:'Usually weak, but it has stormed: thousands an hour in 1933 and 1946. Best seen in the evening, unlike most showers.'},
 {n:'Taurids',parent:'comet 2P/Encke',peak:[11,5],zhr:5,col:[1,.7,.45],el:[2.218,.84711,11.344,334.01,187.28],mk:43,
  note:'Slow and often very bright fireballs. The stream is old and so broad that Earth spends weeks in it, in two branches that peak around 5 and 12 November; Encke\'s own orbit has drifted away from where Earth meets it.'},
 {n:'Ursids',parent:'comet 8P/Tuttle',peak:[12,22],zhr:10,col:[.7,1,.85],el:[5.707045,.820761,54.9619,270.1803,207.4900],
  note:'Radiates from near the Little Dipper, around the winter solstice.'}];
