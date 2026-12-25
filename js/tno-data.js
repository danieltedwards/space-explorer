// More large worlds beyond Neptune, dwarf planet candidates. Elements from NASA JPL Horizons (heliocentric, ecliptic
// J2000) for 2026-12-25 00:00 TDB: [a (AU), e, inclination, ascending node, argument of perihelion, mean anomaly (deg)].
// d = size in km. solar.js runs each one forward to today, like the explored small worlds.
export const MORE_TNO=[
 {n:'Gonggong',k:'Dwarf planet candidate',el:[66.857,.50510,30.921,336.837,206.633,111.906],jd:2461399.5,d:1230,
  f:"One of the biggest worlds beyond Neptune, about 1,230 km across and very red. Its long, tilted orbit swings from 33 to 101 AU and takes about 547 years. It has a small moon, Xiangliu, and was named in 2019 after a Chinese water god, chosen in a public vote."},
 {n:'Orcus',k:'Dwarf planet candidate',el:[39.407,.21965,20.558,268.432,73.395,190.101],jd:2461399.5,d:910,
  f:"The 'anti-Pluto': about 910 km across, it is locked in the same 2-to-3 dance with Neptune as Pluto, but always on the opposite side of its orbit. Its large moon Vanth is about a third its size."},
 {n:'Varuna',k:'Kuiper belt object',el:[43.208,.05089,17.144,97.225,273.199,116.591],jd:2461399.5,d:670,sc:[1.25,.9,.85],
  f:"About 670 km across, it spins once every 6.3 hours, so fast that it is stretched into an egg shape. It stays 41 to 45 AU from the Sun."}];
