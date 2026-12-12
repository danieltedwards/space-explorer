# Space Explorer: handoff for Claude Code

Paste this to Claude Code at the start, with the project files (index.html, css/, js/, manifest.webmanifest, sw.js, icons, README.md) in the working folder.

## What it is
A space-exploration web game in the spirit of No Man's Sky, with a "mini model" feel: a tiny, detailed ship flying through real galaxies at diorama scale. It ships as a static web app in plain ES modules with no build step (Three.js r128 plus the postprocessing scripts from the CDN, loaded as classic scripts that set the global `THREE`). It's installable as a PWA (manifest plus service worker) and meant to be hosted on GitHub Pages. On phones it runs landscape only.

## Owner's priorities (Dan)
- **The Milky Way comes first.** Make it look great and play well before improving the other galaxies.
- **Clarity over glow.** Stars, systems and planets must be readable on a phone and on a 4K monitor. Earlier versions washed out into one bright blob; don't let that come back.
- **Cartoon realism.** Shaded planets with atmosphere rims and outlines, and a detailed ship, not blocky shapes.
- **Exploration-gamer progression later:** discovering stars and planets unlocks map reveals and upgrades, and Webb/Hubble-style landmarks are rewards. No kid "learning mode," planet builder or captain's log for now.
- **Controls must stay easy.**
  - Phone: left thumb steers anywhere, right thumb slides up and down anywhere for throttle, sliding past full throttle boosts.
  - Desktop: click to grab mouse steering, W/S or the wheel for throttle, Shift to boost.
  - Flight stays level (yaw and pitch only, no roll) because rolling got him stuck sideways.

## Current features (v4)
- **Universe map:** 8 real galaxies (Milky Way, Large and Small Magellanic Clouds, Andromeda, Triangulum, M81, Whirlpool, Sombrero) on a log-scale map, with a light-speed jump between them (hyperspace streaks and a flash).
- **Galaxy view:**
  - Procedural star field shaped by galaxy type.
  - About 1,400 visitable star systems in the Milky Way (900 on mobile); other galaxies have 700 (450 on mobile).
  - Systems are drawn with a custom point shader that clamps size in pixels; rings mark unvisited, visited and landmark systems.
- **Milky Way landmarks**, placed by real galactic coordinates and rounded distances from Sol: Sagittarius A* (black hole with an accretion disk), Betelgeuse, Rigel, Polaris, Antares, Deneb, the Pleiades, and the Orion, Eagle (Pillars of Creation), Carina and Crab nebulae.
- **Galaxy map overlay** (M): pan, pinch or wheel to zoom, tap a star, then "Set course."
- **Lock-on and autopilot:** a target candidate ahead gets a "Lock on" prompt (L, or tap a label). The autopilot turns, speeds up, slows down and auto-enters the system. Steering cancels it.
- **Star systems:**
  - Sol is the real solar system: 8 planets plus the Moon, Jupiter's four big moons and Titan, with real facts.
  - Other systems are generated (rocky, lava, ocean, frozen, gas giant, ice giant; rings and moons).
  - Planets use GLSL shaders (noise surfaces, toon-ish lighting, atmosphere fresnel, inverted-hull outlines, clouds and rings).
- **Ship:** lathe and extrude geometry, a canvas hull texture, a PMREM environment map, outlines, engine plume shader and nav lights.
- **Bloom:** UnrealBloomPass with a multisample render target; the galaxy view uses low strength and a high threshold.
- **Saved progress:** visited galaxies and systems are stored in localStorage.

## Known gaps / next steps
1. **Browser test (done, Dec 2026):** ran headless Chromium on desktop (1280x720) and a Pixel 7 in landscape. Start screen, Milky Way flight, entering and leaving Sol, galaxy map, universe map and the jump to Andromeda all work, with no JavaScript errors. Fixes from that pass: galaxy-map labels no longer overlap and are drawn on top of the dots, the galaxy-map core haze is dimmer so Sagittarius A* reads, the universe map is shifted so the info panel doesn't cover M81, and flight labels hide under the top buttons. **Still to do:** check frame rate on a real phone (the test machine had no GPU).
2. **Split into modules (done, Dec 2026):** the script now lives in `js/` (see README for the map) and the styles in `css/style.css`, with no behavior change. Mutable world state shared across modules is on the `S` object in `js/state.js` (for example `S.mode`, `S.cur`, `S.lock`); a module's own `let` variables are only assigned inside that module. The service worker is `spx-v6`, precaches every module, and fetches the game's own files network-first.
3. **Keyboard settings (Dec 2026):** "Change keys" on the start / help screen lets the player rebind every keyboard action (two keys each), with conflicts moved automatically and a reset to defaults. Bindings live in `js/keybinds.js` and are saved as `spx_keys`; Esc, the mouse and the wheel are fixed. Key hints on the HUD and the start screen follow the bindings. Service worker is `spx-v7`.
4. **Autopilot arrival and HUD buttons (Dec 2026):** the autopilot now brakes on a fixed-deceleration profile (`autopilot()` in `js/flight.js`), so it starts slowing a few hundred units out and stops at about 3x the target's radius plus 4 (2.6x for stars) instead of running into it. The top bar has Exit system (only inside a system; it never showed before because of a CSS `display:none`), Galaxy map, Universe map and Stop (also cancels the autopilot); on screens under 760px wide the labels shorten. Service worker is `spx-v11`.
5. **Realistic planets (Dec 2026):** planets no longer wash out. In star systems the bloom threshold sits above any lit planet (only suns and lava glow), and planet lighting tops out below 1. Earth uses a small baked climate map (`assets/earth-map.png`: land, desert, ice, shallow sea, from Natural Earth via `tools/bake-earth-map.js`) with procedural biomes, clouds, ocean glint and night-side city lights. Saturn has its real C, B and A rings with the Cassini division and Encke gap, lit, with the planet's shadow on them. Generated worlds improved by type (ocean worlds get continents, shelves, biomes and ice caps; gas giants finer bands; softer craters and ice cracks), so every system benefits at once. Service worker `spx-v12`.
6. **Real universe, phase 1 (Dec 2026):** real telescope images, all CC BY 4.0 with credits on an Image credits screen, on info cards and in `CREDITS.md`.
   - Inside any Milky Way star system the sky is the real ESO/S. Brunier Milky Way panorama, mapped by galactic coordinates so its core lines up with Sagittarius A*.
   - Other galaxies sit in the sky at their real galactic longitude and latitude and show real photos (sky sprites and the universe map).
   - Nebula landmarks show Webb or Hubble photos: a plane facing the arrival point plus a cloud of points sampled from the photo, both fading with viewing angle, so they read as volumes from the side. New landmarks: Southern Ring, Ring, Cassiopeia A, Rho Ophiuchi, Horsehead, Lagoon, Helix, Cat's Eye, plus the Tarantula Nebula (Large Magellanic Cloud) and NGC 602 (Small Magellanic Cloud). Landmarks can now belong to any galaxy (`gal` and `at` in `LM`).
   - Photos load only when needed and aren't precached. Service worker `spx-v13`.
   - Image hosts are blocked from the cloud sandbox; the photos were fetched in the browser on Dan's PC.
   - Next phases: 2 real nearby stars (HYG/Gaia) and known exoplanet systems (NASA Exoplanet Archive); 3 Sol's asteroid and Kuiper belts from real orbits, meteor showers; 4 black holes (Sagittarius A*, M87*), pulsars and magnetars.
7. **Real universe, phase 2 (Dec 2026):** the Sun's neighborhood is real. `js/near-stars.js` holds every star system within 20 light-years, every named star within 1,500, and every known planet host within about 108 (33 parsecs), at real galactic positions (HYG v4.1, CC BY-SA 4.0; planets from the NASA Exoplanet Archive via the Open Exoplanet Catalogue). Generated systems within 1,600 ly of the Sun are removed. Entering a real star shows its real class and size (giants and supergiants bigger), its companion stars, and its known planets in real order with real sizes and estimated temperatures; orbits are squeezed like Sol's (270 * sqrt(AU)) and colors are guesses, which the info card says. Stars with no known planets have no planets and no ring on the map. Saved-progress keys for real stars are `mw:100000+row`. Rebuild the data with `tools/build-near-stars.py`. Service worker `spx-v14`.
8. **Real universe, phase 3 (Dec 2026):** Sol is a snapshot of about 1 January 2000 from NASA JPL data: the planets sit at their real longitudes, and 18,172 asteroids, Trojans, centaurs and Kuiper belt objects are drawn as colored points (`assets/data/sol-small-bodies.bin`, 145 KB, loaded when you enter Sol; phones draw every other one). Ceres, Vesta, Pallas, Hygiea, Pluto (with Charon), Eris, Makemake, Haumea, Sedna and Quaoar and the comets Halley and Swift-Tuttle are bodies you can fly to. Dust streams of the Perseids, Orionids, Leonids and Geminids follow their parents' real orbits, with a marker where Earth crosses each, giving the peak date and rate. Near Earth, shooting stars streak through the upper atmosphere, four times as often within two days of a real shower peak. All of it uses the same squeeze as the planets (270 * sqrt(AU)); Sol's edge is now about 2,700 units. Rebuild with `tools/build-sol-small-bodies.py`. Service worker `spx-v15`.
9. **Real universe, phase 4 (Dec 2026):** black holes and other exotic objects, in `js/exotic.js`.
   - Black holes are ray-traced in a shader: a sphere 25 Schwarzschild radii across whose pixels follow bent light rays (Schwarzschild photon orbits). Rays cross a thin accretion disk (Doppler-brightened on the side moving toward you, redshifted on the other) and pick up the real Milky Way panorama behind, so you see the Einstein ring and the disk's far side bent over the top. Near the sphere's edge the bending fades out so it joins the normal sky. A companion star is traced too, so it shows lensed images when behind. Phones march 90 steps per pixel, computers 150.
   - Landmarks: Sagittarius A* (faint disk, S2 on its real e=0.885 orbit shape plus other S-stars), Cygnus X-1 (supergiant companion feeding a gas stream into the disk), Gaia BH1 (dormant, no disk, Sun-like companion), Vela Pulsar, PSR B1919+21 (real 1.337 s spin), the Double Pulsar, the magnetar SGR 1806-20 (twisted field, flares every 14 s) and the Crab Pulsar. Pulsars show beams that flash when they sweep past you; fast spins are slowed and the facts say so.
   - New galaxy M87 (supergiant elliptical, Virgo, 53.5 million ly) with a 5,000 ly jet in galaxy view, and M87* with its jet inside. No real photo of M87 yet (image hosts are blocked from the sandbox); it uses a generated haze.
   - Landmark kinds `bh`, `pulsar`, `magnetar`; `center:1` puts a landmark at the galactic center. Landmarks can set `grp.userData.tick(dt,time,cam)`, and galaxies too. Service worker `spx-v16`.
10. **Fly-through nebulae (Dec 2026):** every nebula landmark with a photo is now a volume you can fly around and into, built by one shared system in `js/nebula3d.js`.
   - From the arrival point you see the real photo. As you get closer than about 0.8 of the photo's height, or move off to the side, it crossfades into a cloud of soft gas sprites and stars built from the same photo.
   - Each gas sprite shows the patch of the photo under it, and the sprites are placed along the lines of sight from the arrival point, so the cloud looks just like the photo from there and opens up into depth as you move.
   - Depth comes from structure: bright connected features (pillars, cliffs, filaments) get a rounded thickness from their width (a distance transform), and fainter glow sits further back. Planetary nebulae and Cassiopeia A wrap onto a 3D shell; the Crab fills a blob.
   - Stars are found in the photo, removed from the gas texture and drawn as real points at their own depth, so they don't ghost.
   - Gas uses emission plus absorption blending, so thick gas settles to its color instead of blowing out to white, and clouds hide the stars behind them.
   - Budgets: 13,000 gas sprites and 500 stars on computers, 4,500 and 220 on phones, with a pixel size cap; nothing extra is drawn while the photo alone covers the view. Service worker `spx-v17`.
10b. **Readable star clusters (Dec 2026):** the real stars around the Sun no longer blow out to white in flight.
   - Local scale: real neighborhoods are packed far tighter than generated ones (stars a few light-years apart were a tenth of the ship's length). `densityK()` in `js/galaxy.js` sets a scale `S.gk` from the distance to the 6th-nearest system (1 at generated spacing, down to 0.03 near the Sun). The ship, camera distance, near plane, speeds, autopilot distances, the Enter range, label range and system-star sizes all scale by it, eased in log space, so the neighborhood opens up and the ship reads as small. Speeds in ly/s drop accordingly near the Sun and rise as you leave.
   - System stars use premultiplied "over" blending (`starMat(...,over)` in `js/shaders.js`), so a clump can't add up past its brightest star, and are capped at 24 px.
   - Rings only show on systems whose label is on screen (attribute `hl`) and on landmarks. Labels that would overlap a higher-priority one are hidden, and the label diamond sits on its star.
   - Service worker `spx-v20` (PR 11 used v18, PR 12 v19).
10c. **Holographic star map (Dec 2026):** the galaxy map (M, rebindable) is now a 3D hologram on a projector base, in `js/galaxy-map.js`, drawn by the main renderer in place of the flight view while open.
   - Drag to turn it, pinch or scroll to zoom (toward the cursor), two fingers or right-drag to pan. Whole galaxy and You buttons; You follows the ship while it flies.
   - Clarity: filters (All, Landmarks, Real stars, Known planets, Visited) with counts, search by name or type ("black hole", "red dwarf"), labels picked by priority with overlap removed, hover highlight on desktop, and a "Which one?" list when a tap lands on several stars.
   - Stalks drop to the plane under you, the selected and hovered system; scale rings around the look point show round light-year steps.
   - Info card: type, distance, stars, known planets, fact. Fast travel (F, rebindable) warps straight into the system with hyperspace streaks (transition kind `warp`); Set course still uses the autopilot.
   - Service worker `spx-v21`.
11. GitHub repo: `danieltedwards/space-explorer`. Pages serves `main` from the root folder.
12. **Phase 2:** scanning planets, XP and upgrades (hyperdrive range, scanner tiers), map reveal, and a discovery gallery.
13. Like No Man's Sky: hyperdrive jump range limits, and possibly "reach the core to go to the next galaxy."
