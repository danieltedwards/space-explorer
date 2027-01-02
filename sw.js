const C='spx-v130';
const ASSETS=[
 './',
 './index.html',
 './css/style.css',
 './js/audio.js',
 './js/catalog.js',
 './js/credits.js',
 './js/core.js',
 './js/flight.js',
 './js/galaxy-map.js',
 './js/galaxy.js',
 './js/input.js',
 './js/keybinds.js',
 './js/labels.js','./js/realdist.js','./js/waypoint.js','./js/skyspot.js','./js/shower-data.js','./js/const-bounds.js',
 './js/main.js',
 './js/milkyway.js',
 './js/starfield.js',
 './js/near-stars.js',
 './js/nebula3d.js',
 './js/nebula-vol.js',
 './js/renderer.js',
 './js/scan.js',
 './js/scan-data.js',
 './js/tour.js',
 './js/photo.js',
 './js/constsky.js',
 './js/constellations.js',
 './js/home.js',
 './js/goals.js','./js/directory.js','./js/sysmap.js','./js/phone.js','./js/tips.js','./js/homestar.js','./js/timewarp.js','./js/transits.js','./js/hz.js','./js/visited-data.js','./js/daily.js','./js/quiz.js','./js/comet-data.js','./js/cruise-data.js','./js/interstellar-data.js','./js/resume.js','./js/history.js','./js/helio.js','./js/tno-data.js','./js/skycal.js','./js/look.js','./js/sunbeam.js',
 './js/gfx.js',
 './js/settings.js',
 './js/shaders.js',
 './js/sol-data.js',
 './js/solar.js',
 './js/spacecraft.js',
 './js/exotic.js',
 './js/ship.js',
 './js/sky.js',
 './js/state.js',
 './js/streaks.js',
 './js/systems.js',
 './js/textures.js',
 './js/universe-map.js',
 './js/world.js',
 './manifest.webmanifest',
 './assets/earth-day.jpg',
 './assets/earth-mask.png',
// Real space photos (assets/space/) and Sol's asteroid data (assets/data/) aren't precached: each is cached the first time the game loads it.
 './icon-192.png',
 './icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))));self.clients.claim()});
// Network first for the game's own files (page, scripts, styles) so updates show up together;
// cache first for libraries and fonts from CDNs. The game's files skip the browser's HTTP cache
// (GitHub Pages lets browsers keep them for 10 minutes), so a new version shows on the next load.
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
 const page=r.mode==='navigate'||new URL(r.url).origin===location.origin;
 if(page){e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('./'):m))));return}
 e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res})))});
