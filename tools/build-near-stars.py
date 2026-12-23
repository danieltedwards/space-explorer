#!/usr/bin/env python3
"""Build js/near-stars.js: the real star systems in the game's Milky Way and their known planets.

Inputs (download them first):
- HYG star catalog v4.1, hygdata_v41.csv, from https://github.com/astronexus/HYG-Database (CC BY-SA 4.0)
- NASA Exoplanet Archive data as packaged by the Open Exoplanet Catalogue,
  systems-exoplanetarchive.xml.gz, from https://github.com/OpenExoplanetCatalogue/oec_gzip (MIT)
Run with:  python3 -I tools/build-near-stars.py hygdata_v41.csv systems-exoplanetarchive.xml.gz

Kept: every star system within 20 light-years, every named star within 1,500 light-years, and every
star with known planets at any distance (about 4,800 systems, out to the galactic bulge). Far hosts use the
exoplanet catalog's distance (mostly Gaia), which beats the star catalog's old Hipparcos parallaxes. Companion stars are grouped with
their primary. Positions are galactic x (toward the galactic center), y (toward l=90) and z (north),
in light-years from the Sun.
"""
import csv, gzip, json, math, os, re, sys
import xml.etree.ElementTree as ET

PC = 3.26156
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'near-stars.js')
# Equatorial (J2000) to galactic rotation.
G = [[-0.0548755604, -0.8734370902, -0.4838350155],
     [0.4941094279, -0.4448296300, 0.7469822445],
     [-0.8676661490, -0.1980763734, 0.4559837762]]
# Already in the game as landmarks (their own scenes), so left out here.
SKIP = {'Sol', 'Betelgeuse', 'Rigel', 'Polaris', 'Antares', 'Deneb', 'Alcyone', 'Atlas', 'Electra', 'Maia', 'Merope',
        'Taygeta', 'Pleione', 'Celaeno', 'Asterope'}
RENAME = {'Rigil Kentaurus': 'Alpha Centauri'}
# Catalog spectral types that are placeholders or wrong.
SPECT = {'Capella': 'G3III'}


def suspect(r):
    """A giant or supergiant type with a dwarf's brightness: a catalog mix-up, left out."""
    lum = num(r['lum']) or 0
    return bool(re.search(r'(I|II|III)(?![V])', r['spect'] or '')) and not re.search(r'IV|V', r['spect'] or '') and lum < 5


def gal(ra_deg, dec_deg, d_ly):
    a, d = math.radians(ra_deg), math.radians(dec_deg)
    e = (math.cos(d) * math.cos(a), math.cos(d) * math.sin(a), math.sin(d))
    return [round(sum(G[i][j] * e[j] for j in range(3)) * d_ly, 2) for i in range(3)]


def num(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return None


def sexa(s, hours):
    p = [float(v) for v in s.replace('+', '').split()]
    sign = -1 if s.strip().startswith('-') else 1
    v = abs(p[0]) + (p[1] if len(p) > 1 else 0) / 60 + (p[2] if len(p) > 2 else 0) / 3600
    return sign * v * (15 if hours else 1)


def cls_from_t(t):
    """Spectral class from the star's temperature when the catalog gives no type."""
    if not t:
        return 'K'
    return 'B' if t >= 10000 else 'A' if t >= 7500 else 'F' if t >= 6000 else 'G' if t >= 5200 else 'K' if t >= 3900 else 'M'


def r1(x, n=2):
    return None if x is None else round(x, n)


def load_planets(path):
    """Every system with a known distance from the exoplanet file."""
    root = ET.fromstring(gzip.open(path).read())
    out = []
    for s in root.findall('system'):
        d = num(s.findtext('distance'))
        if d is None:
            continue
        names = [n.text for n in s.iter('name')]
        stars = s.findall('.//star')
        pls = []
        for st in stars:
            for p in st.findall('planet'):
                rj, mj = num(p.findtext('radius')), num(p.findtext('mass'))
                pls.append({'n': p.findtext('name'), 'a': num(p.findtext('semimajoraxis')), 'P': num(p.findtext('period')),
                            'R': r1(rj * 11.21 if rj else None), 'M': r1(mj * 317.8 if mj else None, 1),
                            'T': num(p.findtext('temperature')), 'y': p.findtext('discoveryyear'),
                            'm': p.findtext('discoverymethod'), 'e': num(p.findtext('eccentricity'))})
        if not pls:
            continue
        st = stars[0] if stars else None
        out.append({'names': names, 'd': d, 'ra': sexa(s.findtext('rightascension'), True),
                    'dec': sexa(s.findtext('declination'), False), 'pl': pls,
                    'star': None if st is None else {'n': st.findtext('name'), 'sp': st.findtext('spectraltype') or '',
                                                     'R': num(st.findtext('radius')), 'M': num(st.findtext('mass')),
                                                     'T': num(st.findtext('temperature'))}})
    return out


def key_names(row):
    ks = set()
    if row['hip']:
        ks.add('HIP ' + row['hip'])
    if row['hd']:
        ks.add('HD ' + row['hd'])
    if row['gl']:
        g = re.sub(r'^(Gl|GJ|NN|Wo)\s*', '', row['gl'])
        ks.add('GJ ' + g)
        ks.add('GJ ' + re.sub(r'[A-Z]$', '', g))
    if row['proper']:
        ks.add(row['proper'])
    return ks


def main(hyg_path, exo_path):
    rows = [r for r in csv.DictReader(open(hyg_path)) if r['dist'] and float(r['dist']) < 100000]
    byid = {r['id']: r for r in rows}
    systems = load_planets(exo_path)
    name_to_sys = {}
    for s in systems:
        for n in s['names']:
            name_to_sys.setdefault(n, s)
    keep, used = {}, set()
    for r in rows:
        ly = float(r['dist']) * PC
        prim = r['comp_primary'] or r['id']
        hit = next((name_to_sys[k] for k in key_names(r) if k in name_to_sys), None)
        if r['proper'] in SKIP or byid.get(prim, r)['proper'] in SKIP or (suspect(r) and not r['proper']):
            continue
        if ly <= 20 or (r['proper'] and ly <= 1500) or hit:
            keep.setdefault(prim, set()).add(r['id'])
            if hit:
                used.add(id(hit))
    out = []
    for prim, ids in keep.items():
        p = byid.get(prim) or byid[sorted(ids)[0]]
        members = sorted({*ids, *(r['id'] for r in rows if r['comp_primary'] == prim)}, key=lambda i: float(byid[i]['mag'] or 99))
        if byid[members[0]]['proper'] in SKIP:
            continue
        pl, exo = [], None
        for i in members:
            h = next((name_to_sys[k] for k in key_names(byid[i]) if k in name_to_sys), None)
            if h and not exo:
                exo = h
                used.add(id(h))
        if exo:
            pl = exo['pl']
        ly = float(p['dist']) * PC
        if exo and exo['d'] * PC > 300:
            ly = exo['d'] * PC
        first = byid[members[0]]
        name = first['proper'] or (exo['names'][0] if exo else '') or first['gl'] or ('HD ' + first['hd'] if first['hd'] else 'HIP ' + first['hip'])
        name = RENAME.get(name, name)
        stars = [[byid[i]['proper'] or byid[i]['gl'] or ('HD ' + byid[i]['hd'] if byid[i]['hd'] else 'HIP ' + byid[i]['hip']),
                  SPECT.get(byid[i]['proper'], byid[i]['spect']), r1(num(byid[i]['lum']), 4)] for i in members if not suspect(byid[i]) or i == members[0]]
        out.append({'n': name, 'd': round(ly, 1), 'p': gal(float(p['ra']) * 15, float(p['dec']), ly), 's': stars, 'pl': pl})
    # Planet hosts not in the star catalog (faint red dwarfs such as TRAPPIST-1).
    have = {o['n'] for o in out}
    for s in systems:
        if id(s) in used or any(n in have for n in s['names']):
            continue
        ly = s['d'] * PC
        st = s['star'] or {}
        out.append({'n': s['names'][0], 'd': round(ly, 1), 'p': gal(s['ra'], s['dec'], ly),
                    's': [[st.get('n') or s['names'][0], st.get('sp') or cls_from_t(st.get('T')), None]], 'pl': s['pl']})
    out.sort(key=lambda s: s['d'])
    # The star catalog lists a few stars twice under one name; keep the copy with planets.
    best = {}
    for o in out:
        if o['n'] not in best or len(o['pl']) > len(best[o['n']]['pl']):
            best[o['n']] = o
    out = [o for o in out if best[o['n']] is o]
    # Compact rows: [name, ly, [x,y,z], [[star, spectral type, luminosity]], [[planet, a AU, period d, R earths, M earths, T K, year, method, e]]]
    rows_out = [[s['n'], s['d'], s['p'], s['s'], [[q['n'], r1(q['a'], 4), r1(q['P'], 2), q['R'], q['M'], r1(q['T'], 0), q['y'], q['m'], r1(q['e'], 2)] for q in s['pl']]] for s in out]
    js = ('// Real star systems of the Milky Way and their known planets. Generated by tools/build-near-stars.py; do not edit by hand.\n'
          '// Stars: HYG database v4.1 (astronexus, CC BY-SA 4.0). Planets: NASA Exoplanet Archive via the Open Exoplanet Catalogue (MIT).\n'
          '// Row: [name, light-years, [x toward galactic center, y toward l=90, z north] in ly, [[star, spectral type, luminosity in suns]],\n'
          '//       [[planet, semi-major axis AU, period days, radius Earths, mass Earths, temperature K, year found, method, eccentricity]]]\n'
          'export const NEAR=' + json.dumps(rows_out, separators=(',', ':')).replace('],[', '],\n[') + ';\n')
    open(OUT, 'w').write(js)
    print(len(rows_out), 'systems,', sum(len(s[4]) for s in rows_out), 'planets,', len(js) // 1024, 'KB')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
