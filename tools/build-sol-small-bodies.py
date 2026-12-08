#!/usr/bin/env python3
"""Build Sol's real small bodies: asteroids, Trojans, Kuiper belt objects, dwarf planets, comets and meteor streams.

Input: the data folder of https://github.com/eleanorlutz/asteroids_atlas_of_space (GPL-3.0 code; the data in it is
NASA JPL Small-Body Database and HORIZONS output, public domain). Each object's file holds heliocentric ecliptic J2000
positions (km) up to the end of 1999; the last row is used, so everything is a snapshot of about 1 January 2000.
Run with:  python3 -I tools/build-sol-small-bodies.py path/to/asteroids_atlas_of_space/data

Writes:
- assets/data/sol-small-bodies.bin: 8 bytes per object: int16 x, y, z (AU * 32767 / 120), uint8 class, uint8 size
- js/sol-data.js: planet longitudes on that date, named dwarf planets and big asteroids, comets, meteor showers
"""
import csv, glob, json, math, os, struct, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
AU = 149597870.7
Q = 32767 / 120
GM = 2.9591220828559115e-4  # AU^3 / day^2
CLASSES = ['MBA', 'IMB', 'OMB', 'MCA', 'APO', 'AMO', 'ATE', 'IEO', 'TJN', 'CEN', 'TNO', 'HYA', 'AST', 'PAA']
NAMED = {  # pdes: (name, kind, fact)
 '1': ('Ceres', 'Dwarf planet', 'The largest object in the asteroid belt, about 940 km across. NASA\'s Dawn spacecraft orbited it from 2015 to 2018 and found bright salt deposits.'),
 '4': ('Vesta', 'Asteroid', 'The brightest asteroid seen from Earth, about 525 km across. Dawn orbited it in 2011 and 2012.'),
 '2': ('Pallas', 'Asteroid', 'One of the largest asteroids, about 510 km across, on a steeply tilted orbit.'),
 '10': ('Hygiea', 'Asteroid', 'The fourth-largest asteroid, about 430 km across. It may be round enough to count as a dwarf planet.'),
 '134340': ('Pluto', 'Dwarf planet', 'A dwarf planet in the Kuiper belt with mountains of water ice and a heart-shaped nitrogen glacier. New Horizons flew past in 2015.'),
 '136199': ('Eris', 'Dwarf planet', 'Almost the same size as Pluto but more massive. Its discovery in 2005 led to Pluto being reclassified.'),
 '136472': ('Makemake', 'Dwarf planet', 'A bright, reddish dwarf planet in the Kuiper belt, about 1,400 km across.'),
 '136108': ('Haumea', 'Dwarf planet', 'A fast-spinning dwarf planet stretched into an egg shape, with a ring and two moons.'),
 '90377': ('Sedna', 'Distant minor planet', 'Its orbit takes it more than 900 AU from the Sun and lasts about 11,000 years.'),
 '50000': ('Quaoar', 'Kuiper belt object', 'A large Kuiper belt object about 1,100 km across, with a ring far outside where rings should be stable.')}
DIAM = {'136199': 2326, '136472': 1430, '136108': 1600, '90377': 1000, '50000': 1110}
COMETS = {'90000033': ('1P/Halley', 'Comet', 'The most famous comet, back every 75 to 76 years. Next visit: 2061. Its dust causes the Eta Aquariids and Orionids.'),
          '90000942': ('109P/Swift-Tuttle', 'Comet', 'A 26 km comet that returns every 133 years. Its dust causes the Perseids every August.')}
# Meteor showers: parent, orbit source, peak, rate. node: which crossing of Earth's orbit (nearer the ascending or
# descending node) when the parent's orbit passes near Earth twice, as Halley's does. Elements (a AU, e, i, node, peri in degrees) for parents without a track
# come from the JPL Small-Body Database as listed on Wikipedia.
SHOWERS = [
 {'n': 'Perseids', 'parent': '109P/Swift-Tuttle', 'peak': [8, 12], 'zhr': 100, 'col': [1, .75, .4]},
 {'n': 'Orionids', 'parent': '1P/Halley', 'peak': [10, 21], 'zhr': 20, 'col': [.55, .8, 1], 'node': 'asc'},
 {'n': 'Eta Aquariids', 'parent': '1P/Halley', 'peak': [5, 6], 'zhr': 50, 'col': [.55, .8, 1], 'node': 'desc', 'stream': False},
 {'n': 'Leonids', 'parent': '55P/Tempel-Tuttle', 'el': [10.354, .90587, 162.48, 235.41, 172.45], 'peak': [11, 17], 'zhr': 15, 'col': [.75, 1, .6]},
 {'n': 'Geminids', 'parent': '3200 Phaethon', 'el': [1.2714, .8899, 22.26, 265.22, 322.19], 'peak': [12, 14], 'zhr': 150, 'col': [1, .55, .55]}]


def last_rows(path, n=2):
    rows = [l for l in open(path).read().splitlines() if l[:1].isdigit()]
    return [[float(v) for v in r.split(',')[2:5]] for r in rows[-n:]]


def elements(r, v):
    """Orbital elements (a, e, i, node, peri in degrees) from position (AU) and velocity (AU/day)."""
    rx, ry, rz = r
    vx, vy, vz = v
    h = (ry * vz - rz * vy, rz * vx - rx * vz, rx * vy - ry * vx)
    hn = math.sqrt(sum(c * c for c in h))
    rn = math.sqrt(rx * rx + ry * ry + rz * rz)
    v2 = vx * vx + vy * vy + vz * vz
    a = 1 / (2 / rn - v2 / GM)
    ev = [((v2 - GM / rn) * c - (rx * vx + ry * vy + rz * vz) * w) / GM for c, w in zip(r, v)]
    e = math.sqrt(sum(c * c for c in ev))
    i = math.degrees(math.acos(h[2] / hn))
    nvec = (-h[1], h[0], 0)
    nn = math.hypot(nvec[0], nvec[1])
    node = math.degrees(math.atan2(nvec[1], nvec[0])) % 360
    peri = math.degrees(math.acos(max(-1, min(1, (nvec[0] * ev[0] + nvec[1] * ev[1]) / (nn * e)))))
    if ev[2] < 0:
        peri = 360 - peri
    return [round(a, 4), round(e, 5), round(i, 3), round(node, 3), round(peri, 3)]


def main(data):
    seen, recs, named, comets = set(), [], [], []
    for group in ('large_asteroids', 'small_asteroids', 'any_inner_asteroids', 'any_outer_asteroids'):
        for row in csv.DictReader(open(os.path.join(data, group + '.csv'))):
            f = os.path.join(data, group, row['horizons'] + '.csv')
            if row['spkid'] in seen or not os.path.isfile(f):
                continue
            seen.add(row['spkid'])
            rows = last_rows(f)
            if not rows:
                continue
            x, y, z = (c / AU for c in rows[-1])
            if max(abs(x), abs(y), abs(z)) >= 119:
                continue
            if row['pdes'] in NAMED:
                nm, kind, fact = NAMED[row['pdes']]
                named.append({'n': nm, 'k': kind, 'f': fact, 'p': [round(x, 3), round(y, 3), round(z, 3)],
                              'd': float(row['diameter'] or DIAM.get(row['pdes'], 1000))})
                continue
            cls = CLASSES.index(row['class']) if row['class'] in CLASSES else 12
            d = float(row['diameter']) if row['diameter'] else 0
            size = 0 if d <= 0 else min(15, max(1, int(round(math.log2(d) * 1.6 - 3))))
            recs.append(struct.pack('<hhhBB', round(x * Q), round(y * Q), round(z * Q), cls, size))
    for spk, (nm, kind, fact) in COMETS.items():
        f = os.path.join(data, 'large_comets', spk + '.csv')  # HORIZONS record number
        (r0, r1) = [[c / AU for c in r] for r in last_rows(f)]
        v = [b - a for a, b in zip(r0, r1)]
        comets.append({'n': nm, 'k': kind, 'f': fact, 'p': [round(c, 3) for c in r1], 'el': elements(r1, v)})
    el = {c['n']: c['el'] for c in comets}
    for s in SHOWERS:
        if 'el' not in s:
            s['el'] = el[s['parent']]
    planets = {}
    for i, nm in enumerate(['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']):
        x, y, z = last_rows(os.path.join(data, 'planets', f'{i + 1}99.csv'), 1)[0]
        planets[nm] = round(math.atan2(y, x), 4)
    os.makedirs(os.path.join(ROOT, 'assets', 'data'), exist_ok=True)
    open(os.path.join(ROOT, 'assets', 'data', 'sol-small-bodies.bin'), 'wb').write(b''.join(recs))
    js = ('// Sol\'s real small bodies on about 1 January 2000. Generated by tools/build-sol-small-bodies.py; do not edit by hand.\n'
          '// Positions: heliocentric ecliptic J2000, AU (NASA JPL Small-Body Database and HORIZONS, via eleanorlutz/asteroids_atlas_of_space).\n'
          '// The asteroid cloud itself is in assets/data/sol-small-bodies.bin (int16 x,y,z in AU*32767/120, uint8 class, uint8 size).\n'
          'export const SB_CLASSES=' + json.dumps(CLASSES) + ';\n'
          'export const PLANET_LON=' + json.dumps(planets) + ';\n'
          'export const DWARFS=' + json.dumps(named, separators=(',', ':')) + ';\n'
          'export const COMETS=' + json.dumps(comets, separators=(',', ':')) + ';\n'
          '// el: [a AU, e, inclination, ascending node, argument of perihelion] in degrees; peak: [month, day]; zhr: meteors per hour at best.\n'
          'export const SHOWERS=' + json.dumps(SHOWERS, separators=(',', ':')) + ';\n')
    open(os.path.join(ROOT, 'js', 'sol-data.js'), 'w').write(js)
    print(len(recs), 'small bodies,', len(named), 'named,', len(comets), 'comets;', [c['el'] for c in comets])


if __name__ == '__main__':
    main(sys.argv[1])
