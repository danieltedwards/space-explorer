#!/usr/bin/env python3
"""Bake the real space photos in assets/space/ from full-size downloads.

Input: a JSON file {image_id: {"data": "data:image/jpeg;base64,..."}} holding the
ESA/Webb, ESA/Hubble and ESO images listed in js/credits.js (any size, ideally the
1280 px "screen" versions and the 6000 px Milky Way panorama).
Run with:  python3 -I tools/bake-space-images.py images.json [key=thumb-source.png ...]
(key=path uses that already-cropped picture for the thumbnail, e.g. a sharper crop from the "large" file.)

Writes:
- assets/space/milkyway-4k.jpg and -2k.jpg: the panorama (desktop / phone)
- assets/space/<key>.jpg: nebula photos, at most 1024 px, edges faded to black
- assets/space/thumbs/<key>.jpg: 256 px round-faded thumbnails (galaxy view, sky, universe map)
"""
import base64, io, json, os, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'space')
# key in js/credits.js -> image id at the source
IDS = {
 'orion': 'heic0601a', 'pillars': 'weic2216a', 'carina': 'weic2205a', 'crab': 'weic2326a', 'pleiades': 'b11',
 'sring': 'weic2207b', 'ring': 'weic2320b', 'casa': 'weic2311a', 'rhooph': 'weic2316a', 'horsehead': 'heic1307a',
 'lagoon': 'heic1808a', 'helix': 'heic0307a', 'catseye': 'heic0414a', 'tarantula': 'weic2212a', 'ngc602': 'weic2425a',
 'lmc': 'b01', 'smc': 'b01', 'm31': 'b07', 'm33': 'heic1901a', 'm81': 'heic0710a', 'm51': 'heic0506a', 'm104': 'opo0328a'}
NEBULAE = ['orion', 'pillars', 'carina', 'crab', 'sring', 'ring', 'casa', 'rhooph', 'horsehead', 'lagoon', 'helix',
           'catseye', 'tarantula', 'ngc602']
# Thumbnail crops as fractions of the photo (left, top, right, bottom); default is the centered square.
CROP = {'lmc': (.735, 0, .98, .385), 'smc': (.15, .48, .32, .75), 'pleiades': (.414, .152, .805, .598), 'm31': (.328, .634, .547, .884)}


def load(pack, iid):
    d = pack[iid]['data'] if isinstance(pack[iid], dict) else pack[iid]
    return Image.open(io.BytesIO(base64.b64decode(d.split(',', 1)[1]))).convert('RGB')


def fade(im, inner, round_):
    """Multiply by a mask that is 1 in the middle and falls to 0 at the edges."""
    w, h = im.size
    m = Image.new('L', (w, h), 0)
    dr = ImageDraw.Draw(m)
    if round_:
        r = min(w, h) / 2 * inner
        dr.ellipse([w / 2 - r, h / 2 - r, w / 2 + r, h / 2 + r], fill=255)
        blur = min(w, h) * (1 - inner) / 2.2
    else:
        bw = min(w, h) * (1 - inner) / 2
        dr.rectangle([bw, bw, w - bw, h - bw], fill=255)
        blur = bw / 1.6
    m = m.filter(ImageFilter.GaussianBlur(blur))
    return ImageChops.multiply(im, Image.merge('RGB', [m, m, m]))


def square(im, crop):
    w, h = im.size
    if crop:
        return im.crop((int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h)))
    s = min(w, h)
    return im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))


def main(path, extra):
    pack = json.load(open(path))
    over = dict(a.split('=', 1) for a in extra)
    os.makedirs(os.path.join(ROOT, 'thumbs'), exist_ok=True)
    pano = load(pack, 'eso0932a')
    for w, name in ((4096, '4k'), (2048, '2k')):
        pano.resize((w, w // 2), Image.LANCZOS).save(os.path.join(ROOT, f'milkyway-{name}.jpg'), quality=(74 if w > 2048 else 80), optimize=True, progressive=True)
    for key in NEBULAE:
        im = load(pack, IDS[key])
        im.thumbnail((1024, 1024), Image.LANCZOS)
        fade(im, .8, False).save(os.path.join(ROOT, key + '.jpg'), quality=80, optimize=True, progressive=True)
    for key, iid in IDS.items():
        if key in over:
            t = Image.open(over[key]).convert('RGB').resize((256, 256), Image.LANCZOS)
        elif iid not in pack:
            print('missing', key, iid)
            continue
        else:
            t = square(load(pack, iid), CROP.get(key)).resize((256, 256), Image.LANCZOS)
        fade(t, .62, True).save(os.path.join(ROOT, 'thumbs', key + '.jpg'), quality=82, optimize=True)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
