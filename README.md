# Space Explorer

Fly a tiny ship through real galaxies, drop into star systems, and visit our own solar system.

A Three.js game in plain ES modules, with no build step. It installs as an app (PWA) and is hosted on GitHub Pages.

## Play it
Once Pages is on, the game is at **https://danieltedwards.github.io/space-explorer/**

## Turn on GitHub Pages (one time)
1. Repo **Settings > General > Danger Zone > Change visibility > Public.** Pages is free only for public repos.
2. Repo **Settings > Pages > Source: Deploy from a branch**, Branch `main`, folder `/ (root)`, then **Save**.
3. Wait a minute, then open the link above.

## Update it
Edit the files and push to `main`. Pages redeploys on its own. When you change any file, also bump the cache name in `sw.js` (for example `spx-v7` to `spx-v8`) so installed copies refresh their offline cache. If you add or rename a file in `js/` or `css/`, add it to the `ASSETS` list in `sw.js` too.

The game uses ES modules, so open it through a web server (Pages, or `python3 -m http.server` locally), not by double-clicking `index.html`.

## Install it as an app
- **Android (Chrome):** open the link, then menu (three dots) > Install app / Add to Home screen.
- **iPhone (Safari):** open the link, then Share > Add to Home Screen.
- **Computer (Chrome or Edge):** open the link, then click the install icon at the right end of the address bar.

It opens full screen in landscape, with no browser bars, and works offline after the first load.

## Files
- `index.html`: page markup; loads three.js from the CDN, then `js/main.js`
- `css/style.css`: all styles
- `js/`: the game, one ES module per area:
  - `main.js`: entry point, main loop, resize, service worker registration
  - `core.js`: shared helpers (three.js alias, DOM lookup, storage, seeded randomness)
  - `state.js`: shared world state (`S`) and scratch vectors
  - `catalog.js`: the real galaxies, saved progress, galaxy star shapes
  - `renderer.js`, `shaders.js`, `textures.js`: scene, bloom, lights, GLSL materials, canvas textures
  - `sky.js`, `galaxy.js`, `systems.js`: background sky, the miniature galaxy, star systems and landmarks
  - `ship.js`, `streaks.js`, `audio.js`: the ship, hyperspace streaks, sound
  - `world.js`: entering and leaving galaxies and systems
  - `flight.js`, `input.js`, `labels.js`: flight and autopilot, controls and HUD buttons, flight labels
  - `keybinds.js`, `settings.js`: rebindable keyboard controls (saved in localStorage as `spx_keys`) and the "Change keys" screen
  - `galaxy-map.js`, `universe-map.js`: the two map overlays
- `js/credits.js`: the real space photos (source, credit line, lazy loading); the Image credits screen is in `settings.js`
- `assets/space/`: real photos from ESA/Webb, ESA/Hubble and ESO (CC BY 4.0, see `CREDITS.md`): the Milky Way panorama (`milkyway-2k.jpg` for phones, `-4k` for computers), nebula photos and 256 px thumbnails, baked by `tools/bake-space-images.py`
- `assets/earth-map.png`: Earth's land, deserts, ice and shallow seas (512x256), baked from Natural Earth coastlines (public domain) by `tools/bake-earth-map.js`
- `sw.js`: offline cache (service worker)
- `manifest.webmanifest`, `icon-*.png`: app install info
- `HANDOFF.md`: design notes, priorities and next steps
