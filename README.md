# Space Explorer

Fly a tiny ship through real galaxies, drop into star systems, and visit our own solar system.

A single-page Three.js game with no build step. It installs as an app (PWA) and is hosted on GitHub Pages.

## Play it
Once Pages is on, the game is at **https://danieltedwards.github.io/space-explorer/**

## Turn on GitHub Pages (one time)
1. Repo **Settings > General > Danger Zone > Change visibility > Public.** Pages is free only for public repos.
2. Repo **Settings > Pages > Source: Deploy from a branch**, Branch `main`, folder `/ (root)`, then **Save**.
3. Wait a minute, then open the link above.

## Update it
Edit the files and push to `main`. Pages redeploys on its own. When you change `index.html`, also bump the cache name in `sw.js` (`spx-v5` to `spx-v6`) so installed copies pick up the update.

## Install it as an app
- **Android (Chrome):** open the link, then menu (three dots) > Install app / Add to Home screen.
- **iPhone (Safari):** open the link, then Share > Add to Home Screen.
- **Computer (Chrome or Edge):** open the link, then click the install icon at the right end of the address bar.

It opens full screen in landscape, with no browser bars, and works offline after the first load.

## Files
- `index.html`: the whole game
- `sw.js`: offline cache (service worker)
- `manifest.webmanifest`, `icon-*.png`: app install info
- `HANDOFF.md`: design notes, priorities and next steps
