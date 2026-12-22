// More real comets (and the Geminids' rocky parent), with orbital elements from the JPL Small-Body Database as given on
// each object's Wikipedia page: [a (AU), e, inclination, ascending node, argument of perihelion (degrees), mean anomaly
// (degrees) at epoch JD]. Hale-Bopp's mean anomaly is 0 at its 1 April 1997 perihelion. solar.js runs each one forward
// to today, the same way as visited-data.js. comet: 1 grows a tail when it is near the Sun. d = size in km.
export const MORE_COMETS=[
 {n:'2P/Encke',k:'Comet',el:[2.218,.84711,11.344,334.01,187.28,167.19],jd:2460800.5,d:4.9,comet:1,
  f:"The comet with the shortest known orbit of any big comet: once every 3.3 years, from just inside Mercury's orbit out to the asteroid belt. Its dust causes the Taurid meteors each autumn. Next closest pass to the Sun: 10 February 2027."},
 {n:'55P/Tempel-Tuttle',k:'Comet',el:[10.354,.90587,162.48,235.41,172.45,271.09],jd:2460000.5,d:3.6,comet:1,
  f:"Parent of the Leonid meteors every November. It goes round backwards every 33 years; on its returns the Leonids can become meteor storms, with thousands an hour in 1833, 1966 and 1999. Next closest pass to the Sun: May 2031."},
 {n:'12P/Pons-Brooks',k:'Comet',el:[17.225,.95466,74.19,255.86,199.01,5.223],jd:2460800.5,d:17,comet:1,
  f:"A big comet that comes back every 71 years and is known for outbursts that gave it horn-like shapes. It was visible with binoculars in spring 2024. Next closest pass to the Sun: 2095."},
 {n:'Hale-Bopp',k:'Comet',el:[177.43,.99498,89.288,282.73,130.41,0],jd:2450539.5,d:60,comet:1,
  f:"The Great Comet of 1997, seen without a telescope for a record 18 months, with a nucleus about 60 km across. It is now far out, heading away, and won't be back for more than 2,000 years."},
 {n:'3200 Phaethon',k:'Rocky comet-like asteroid',el:[1.2714,.8899,22.26,265.22,322.19,313.94],jd:2458600.5,d:5.8,
  f:"The 5.8 km parent of the Geminids, the strongest meteor shower of the year. It passes closer to the Sun than any other named asteroid (0.14 AU), where heat cracks its rock and sheds dust. Japan's DESTINY+ mission plans to fly past it."}];
