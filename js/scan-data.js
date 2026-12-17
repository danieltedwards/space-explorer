// Real data sheets that a scan reveals for Sol's bodies. Rounded figures from the NASA planetary and lunar fact sheets
// (nssdc.gsfc.nasa.gov/planetary/factsheet) and NASA/JPL mission pages; moon counts as listed in late 2026.
// Each row is [label, value]. Bodies elsewhere get a sheet built from what the game knows about them (scan.js).
const R=(...rows)=>rows;
export const SCAN_DATA={
 'Sun':R(['Diameter','1,392,700 km (109 Earths)'],['Mass','333,000 Earths'],['Surface','5,500 °C'],['Core','15 million °C'],['Spin','25 days at the equator, 35 at the poles'],['Age','4.6 billion years'],['Light to Earth','8 min 20 s']),
 'Mercury':R(['Diameter','4,879 km'],['Gravity','0.38 g'],['Day (sunrise to sunrise)','176 Earth days'],['Year','88 days'],['Temperature','-180 to 430 °C'],['Moons','0'],['From the Sun','0.39 AU']),
 'Venus':R(['Diameter','12,104 km'],['Gravity','0.90 g'],['Spin','243 days, backwards'],['Year','225 days'],['Temperature','464 °C, day and night'],['Air pressure','92 times Earth'],['Moons','0'],['From the Sun','0.72 AU']),
 'Earth':R(['Diameter','12,756 km'],['Gravity','1 g (9.8 m/s²)'],['Day','24 hours'],['Year','365.25 days'],['Average temperature','15 °C'],['Moons','1'],['From the Sun','1 AU (150 million km)']),
 'The Moon':R(['Diameter','3,475 km'],['Gravity','0.17 g'],['Orbit','27.3 days, always the same face to Earth'],['Temperature','-170 to 120 °C'],['From Earth','384,400 km (1.3 light-seconds)'],['People who walked here','12 (1969 to 1972)']),
 'Mars':R(['Diameter','6,792 km'],['Gravity','0.38 g'],['Day','24 h 37 min'],['Year','687 days'],['Average temperature','-65 °C'],['Moons','2 (Phobos, Deimos)'],['From the Sun','1.52 AU']),
 'Jupiter':R(['Diameter','142,984 km (11 Earths)'],['Mass','318 Earths'],['Gravity at the cloud tops','2.5 g'],['Day','9 h 56 min'],['Year','11.9 years'],['Cloud-top temperature','-110 °C'],['Moons','115 known'],['From the Sun','5.2 AU']),
 'Io':R(['Diameter','3,643 km'],['Gravity','0.18 g'],['Orbit','1.8 days around Jupiter'],['Volcanoes','About 400 active, the most of any world'],['Surface','-130 °C, lava up to 1,600 °C']),
 'Europa':R(['Diameter','3,122 km'],['Gravity','0.13 g'],['Orbit','3.6 days around Jupiter'],['Surface','-160 °C ice'],['Under the ice','A salty ocean with about twice the water of Earth\'s oceans']),
 'Ganymede':R(['Diameter','5,268 km, bigger than Mercury'],['Gravity','0.15 g'],['Orbit','7.2 days around Jupiter'],['Notable','The only moon with its own magnetic field']),
 'Callisto':R(['Diameter','4,821 km'],['Gravity','0.13 g'],['Orbit','16.7 days around Jupiter'],['Surface','The most cratered surface in the solar system']),
 'Saturn':R(['Diameter','120,536 km (9.4 Earths)'],['Mass','95 Earths'],['Density','Less than water'],['Day','10 h 34 min'],['Year','29.4 years'],['Cloud-top temperature','-140 °C'],['Moons','293 known'],['Main rings','About 280,000 km wide, mostly 10 m thick'],['From the Sun','9.6 AU']),
 'Titan':R(['Diameter','5,150 km'],['Gravity','0.14 g'],['Orbit','16 days around Saturn'],['Air','1.5 times Earth\'s pressure, mostly nitrogen'],['Surface','-179 °C, with lakes of liquid methane']),
 'Uranus':R(['Diameter','51,118 km (4 Earths)'],['Mass','14.5 Earths'],['Tilt','98°, it rolls around the Sun on its side'],['Day','17 h 14 min'],['Year','84 years'],['Cloud-top temperature','-195 °C'],['Moons','29 known'],['From the Sun','19.2 AU']),
 'Neptune':R(['Diameter','49,528 km (3.9 Earths)'],['Mass','17 Earths'],['Day','16 h 6 min'],['Year','165 years'],['Winds','Up to 2,000 km/h, the fastest measured'],['Cloud-top temperature','-200 °C'],['Moons','16 known'],['From the Sun','30 AU']),
 'Ceres':R(['Diameter','939 km'],['Gravity','0.03 g'],['Day','9 h 4 min'],['Year','4.6 years'],['Share of the asteroid belt\'s mass','About a third'],['From the Sun','2.8 AU']),
 'Pallas':R(['Diameter','About 512 km'],['Day','7 h 49 min'],['Year','4.6 years'],['Orbit tilt','35° to the planets']),
 'Vesta':R(['Diameter','About 525 km'],['Day','5 h 20 min'],['Year','3.6 years'],['Notable','Some meteorites found on Earth came from Vesta']),
 'Hygiea':R(['Diameter','About 434 km'],['Day','13 h 50 min'],['Year','5.6 years']),
 'Pluto':R(['Diameter','2,377 km'],['Gravity','0.06 g'],['Day','6.4 Earth days, backwards'],['Year','248 years'],['Temperature','-230 °C'],['Moons','5'],['From the Sun','30 to 49 AU']),
 'Charon':R(['Diameter','1,212 km'],['Orbit','6.4 days around Pluto'],['Notable','So big that Pluto and Charon circle a point between them']),
 'Eris':R(['Diameter','2,326 km'],['Mass','27% more than Pluto'],['Year','559 years'],['Moons','1 (Dysnomia)'],['From the Sun','38 to 98 AU']),
 'Makemake':R(['Diameter','About 1,430 km'],['Day','22.8 hours'],['Year','306 years'],['Moons','1'],['From the Sun','About 45 AU']),
 'Haumea':R(['Shape','Egg-shaped, about 2,100 km long'],['Day','3.9 hours, one of the fastest spins of any large body'],['Year','284 years'],['Moons','2, plus a ring'],['From the Sun','35 to 51 AU']),
 'Sedna':R(['Diameter','About 1,000 km'],['Day','10.3 hours'],['Year','About 11,000 years'],['From the Sun','76 to about 940 AU']),
 'Quaoar':R(['Diameter','About 1,110 km'],['Day','17.7 hours'],['Year','289 years'],['Moons','1 (Weywot)'],['From the Sun','About 43 AU']),
 '1P/Halley':R(['Nucleus','15 × 8 km'],['Orbit','76 years'],['Closest to the Sun','0.59 AU'],['Last seen','1986'],['Next visit','2061']),
 '109P/Swift-Tuttle':R(['Nucleus','26 km'],['Orbit','133 years'],['Last seen','1992'],['Next visit','2126'],['Notable','The largest object that regularly passes near Earth'])
};
