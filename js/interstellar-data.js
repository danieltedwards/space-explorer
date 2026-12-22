// The three known interstellar objects: visitors from other stars on open (hyperbolic) paths that pass the Sun once and
// leave forever. Osculating elements from NASA JPL Horizons for 22 December 2026 (ecliptic J2000): [a (AU, negative for
// an open orbit), e (above 1), inclination, ascending node, argument of perihelion, mean anomaly (degrees)] at epoch JD.
// solar.js solves the hyperbolic Kepler equation to place each one today. v: speed far from the Sun, km/s.
export const INTERSTELLAR=[
 {n:"1I/'Oumuamua",k:'Interstellar object',el:[-1.273929,1.209667,123.2296,24.9317,242.6028,2325.458],jd:2461396.5,d:.2,sc:[2.6,.7,.7],v:26,
  f:"The first visitor known to come from another star, spotted on 19 October 2017 by the Pan-STARRS telescope in Hawaii, already on its way out. It was strangely stretched or flat, about 100 to 400 m long, showed no tail, yet sped up slightly as it left, most likely pushed by gas too faint to see."},
 {n:'2I/Borisov',k:'Interstellar comet',el:[-.851236,3.353044,44.2826,307.7712,209.3569,3224.787],jd:2461396.5,d:.8,comet:1,v:32,
  f:"The first interstellar comet, found on 30 August 2019 by amateur astronomer Gennady Borisov with a telescope he built himself in Crimea. It looked much like our own comets, but its gas was unusually rich in carbon monoxide ice, a clue to the cold place where it formed around another star."},
 {n:'3I/ATLAS',k:'Interstellar comet',el:[-.263895,6.123591,175.2401,323.0229,128.7953,3043.137],jd:2461396.5,d:2,comet:1,v:58,
  f:"The third known interstellar object, found on 1 July 2025 by the ATLAS survey telescope in Chile. The fastest yet, at about 58 km/s, it passed closest to the Sun on 29 October 2025 (1.36 AU) and was watched by spacecraft at Mars and on the way to Jupiter. It may be older than the solar system itself."}];
