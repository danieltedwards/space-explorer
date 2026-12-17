# Bake Earth's textures from NASA's Blue Marble (day) and Black Marble (city lights), both public domain.
# The source images come in the three-globe npm package (MIT; example/img/):
#   npm pack three-globe@2.45.7 && tar xzf three-globe-2.45.7.tgz package/example/img
#   python3 tools/bake-earth-textures.py package/example/img assets
# Writes earth-day.jpg (2048x1024, the real colors) and earth-mask.png (1024x512: R = water, G = city lights).
# Both are equirectangular with longitude -180 at the left edge and north at the top.
import sys, numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
Image.open(f'{src}/earth-blue-marble.jpg').convert('RGB').resize((2048, 1024), Image.LANCZOS).save(f'{out}/earth-day.jpg', quality=86)
W, H = 1024, 512
water = Image.open(f'{src}/earth-water.png').convert('L').resize((W, H), Image.BOX)
n = np.asarray(Image.open(f'{src}/earth-night.jpg').convert('RGB')).astype(np.float32)
# City lights are the warm pixels; the night image's faint blue moonlit ground is left out.
lit = np.clip((n[..., 0] - n[..., 2] * .8 - 8) / 60, 0, 1)
lit = Image.fromarray((lit * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).resize((W, H), Image.BOX)
lit = np.clip(np.asarray(lit).astype(np.float32) / 255 * 2.2, 0, 1) ** .7
m = np.zeros((H, W, 3), np.uint8); m[..., 0] = np.asarray(water); m[..., 1] = (lit * 255).astype(np.uint8)
Image.fromarray(m).save(f'{out}/earth-mask.png')
