// Small worlds that spacecraft have explored (or will soon), with real orbital elements from the JPL Small-Body Database
// as given on each object's Wikipedia page: [a (AU), e, inclination, ascending node, argument of perihelion (degrees),
// mean anomaly (degrees) at epoch JD]. solar.js runs each one forward to today. d = size in km; sc = shape stretch.
export const VISITED=[
 {n:'Bennu',k:'Near-Earth asteroid',el:[1.1264,.2038,6.0349,2.0609,66.2231,101.7039],jd:2455562.5,d:.49,
  f:"A rubble-pile asteroid about 490 m wide. NASA's OSIRIS-REx grabbed a sample from it in 2020 and dropped it back to Earth in September 2023."},
 {n:'Ryugu',k:'Near-Earth asteroid',el:[1.1896,.1902,5.8837,251.62,211.43,3.9832],jd:2455907.5,d:.9,
  f:"A spinning-top-shaped asteroid about 900 m wide. Japan's Hayabusa2 touched down on it twice in 2019 and brought samples home in December 2020."},
 {n:'Itokawa',k:'Near-Earth asteroid',el:[1.3241,.2801,1.6214,69.081,162.82,288.88],jd:2458600.5,d:.35,sc:[1.6,.9,.8],
  f:"A peanut-shaped asteroid 535 m long. Japan's Hayabusa brought back the first ever asteroid sample from it in 2010."},
 {n:'Eros',k:'Near-Earth asteroid',el:[1.4579,.2226,10.828,304.32,178.82,71.28],jd:2458000.5,d:16.8,sc:[1.8,.75,.75],
  f:"A 34 km long, banana-shaped asteroid. NASA's NEAR Shoemaker orbited it for a year and then landed on it in February 2001, the first landing on an asteroid."},
 {n:'Didymos and Dimorphos',k:'Near-Earth asteroid (double)',el:[1.6442,.38385,3.4079,73.196,319.32,232.01],jd:2459600.5,d:.77,
  f:"A 765 m asteroid with a 160 m moon, Dimorphos. In September 2022 NASA's DART spacecraft crashed into Dimorphos on purpose and shortened its orbit by 32 minutes: the first test of pushing an asteroid aside. ESA's Hera arrived in late 2026 to study the result."},
 {n:'Apophis',k:'Near-Earth asteroid',el:[.9224,.1911,3.341,203.9,126.7,90.28],jd:2460800.5,d:.37,
  f:"A 370 m asteroid that will pass just 31,600 km above Earth on 13 April 2029, closer than many satellites and bright enough to see without a telescope. It will not hit us."},
 {n:'Psyche',k:'Metal-rich asteroid',el:[2.92,.1343,3.097,150,229.8,40.6],jd:2461000.5,d:222,
  f:"A 222 km asteroid in the main belt that may be largely metal, perhaps the exposed core of a shattered young planet. NASA's Psyche spacecraft, launched in 2023, arrives in 2029."},
 {n:'67P/Churyumov-Gerasimenko',k:'Comet',el:[3.457,.64989,3.8719,36.33,22.15,73.57],jd:2460000.5,d:4,comet:1,
  f:"A two-lobed comet about 4 km across. ESA's Rosetta orbited it from 2014 to 2016, and its lander Philae made the first landing on a comet in November 2014."},
 {n:'Arrokoth',k:'Kuiper belt object',el:[44.231,.0378,2.45,159.045,183.861,315.242],jd:2461000.5,d:36,sc:[1.6,.9,.7],
  f:"A 36 km snowman-shaped world of two lobes that gently stuck together. New Horizons flew past it on 1 January 2019, the farthest object ever explored up close."}];
