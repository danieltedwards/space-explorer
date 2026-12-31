// Spacecraft working out among the planets right now, at their real positions. Orbital elements around the Sun from
// NASA JPL Horizons for 22 December 2026 (osculating, ecliptic J2000): [a (AU), e, inclination, ascending node,
// argument of perihelion, mean anomaly (degrees)] at epoch JD. solar.js runs each forward from there; good until
// each craft's next planet flyby (the earliest is Lucy's asteroid Eurybates in August 2027; Hera is parked at Didymos).
// at: parked at that body (drawn beside it); off: a small nudge in game units so it doesn't sit inside it.
// orb: [distance in game units, hours per lap] circles that body like a moon (BepiColombo at Mercury; the lap time is
// only for show, its orbits are being adjusted).
export const CRUISE=[
 {n:'Parker Solar Probe',k:'Spacecraft (NASA, launched 2018)',el:[.388433,.882026,3.3911,76.4814,68.6413,81.2973],jd:2461396.5,
  f:"The fastest thing people have ever built: it whips past the Sun at about 190 km/s, 6.9 million km from its center, once every 88 days, flying through the Sun's outer atmosphere behind a carbon heat shield. Next closest pass: about 28 February 2027."},
 {n:'Europa Clipper',k:'Spacecraft (NASA, launched 2024)',el:[3.235855,.710234,2.9499,71.3549,331.8483,6.5412],jd:2461396.5,
  f:"The largest planetary spacecraft NASA has built, heading for Jupiter after swinging past Mars in March 2025 and Earth on 3 December 2026. It arrives in April 2030 and will fly past the icy moon Europa 49 times to study the ocean under its ice."},
 {n:'JUICE',k:'Spacecraft (ESA, launched 2023)',el:[1.630558,.478908,.0044,177.9197,245.0197,19.8993],jd:2461396.5,
  f:"The JUpiter ICy moons Explorer. After flybys of the Moon, Earth and Venus it swings past Earth once more in January 2029, reaches Jupiter in July 2031, and in 2034 becomes the first spacecraft to orbit another planet's moon: Ganymede."},
 {n:'Lucy',k:'Spacecraft (NASA, launched 2021)',el:[3.354388,.713354,4.4199,261.2354,160.4172,120.8923],jd:2461396.5,
  f:"On a 12-year tour of the Trojan asteroids that share Jupiter's orbit, leftovers from when the planets formed. On the way it found that asteroid Dinkinesh has a two-lobed moon (2023) and flew past Donaldjohanson (2025). First Trojan: Eurybates, August 2027."},
 {n:'Psyche spacecraft',k:'Spacecraft (NASA, launched 2023)',el:[2.152014,.333374,2.7318,157.4486,230.4697,60.1348],jd:2461396.5,
  f:"Cruising on the soft blue glow of its electric ion thrusters toward the metal-rich asteroid Psyche, after a boost from Mars in May 2026. It arrives in 2029."},
 {n:'Hera',k:'Spacecraft (ESA, launched 2024)',el:[1.642664,.383070,3.4137,72.9858,319.5774,352.6133],jd:2461396.5,at:'Didymos and Dimorphos',off:[3,2,2],
  f:"Arrived at the double asteroid Didymos and Dimorphos in late 2026 to survey the crater left by NASA's DART impact in 2022, so we know how well a crash can push a dangerous asteroid aside."},
 {n:'BepiColombo',k:'Two orbiters (ESA and JAXA, launched 2018)',el:[.387099,.205636,7.0049,48.2969,29.2042,211.3481],jd:2461406.5,at:'Mercury',orb:[6.5,30],
  f:"Europe's MPO and Japan's Mio, which flew to Mercury stacked together for eight years, past Earth once, Venus twice and Mercury six times. Mercury's gravity captured them on 21 November 2026, and they split apart on 10 December. Their science work begins in April 2027."},
 {n:'OSIRIS-APEX',k:'Spacecraft (NASA, launched 2016)',el:[1.064332,.226852,.0042,353.4321,95.4429,354.1044],jd:2461406.5,
  f:"Called OSIRIS-REx when it brought a sample of asteroid Bennu home in 2023. Renamed, it is now chasing Apophis: it reaches the asteroid in April 2029, just after Apophis passes closer to Earth than our TV satellites, then studies it for about a year and a half."},
 {n:'Hayabusa2',k:'Spacecraft (JAXA, launched 2014)',el:[0.915311,.160008,4.3081,76.7471,118.7700,238.0818],jd:2461406.5,
  f:"Japan's probe brought pieces of asteroid Ryugu home in 2020, then kept going. In July 2026 it flew past the two-lobed asteroid Torifune, about 450 m long. After swinging past Earth in 2027 and 2028 it reaches the tiny, fast-spinning asteroid 1998 KY26 in 2031."}];
