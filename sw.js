// 오프라인에서도 열리게 하는 서비스 워커. 목록과 버전은 tools-build-sw.py 가 채웁니다.
const VERSION = '1b620bbb27';
const FILES = ["./", "acts.js", "app.js", "audio.js", "data.js", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "index.html", "lib/addons/controls/OrbitControls.js", "lib/fonts/Pretendard-OFL.txt", "lib/fonts/Pretendard-subset.woff2", "lib/three.LICENSE", "lib/three.module.min.js", "manifest.webmanifest", "models.js", "play-data.js", "play.css", "play.js", "shaders.js", "tex/callisto.jpg", "tex/ceres.jpg", "tex/charon.jpg", "tex/clouds.jpg", "tex/deimos.jpg", "tex/earth.jpg", "tex/enceladus.jpg", "tex/eris.jpg", "tex/europa.jpg", "tex/ganymede.jpg", "tex/halley.jpg", "tex/haumea.jpg", "tex/iapetus.jpg", "tex/io.jpg", "tex/jupiter.jpg", "tex/makemake.jpg", "tex/mars.jpg", "tex/mercury.jpg", "tex/mimas.jpg", "tex/miranda.jpg", "tex/moon.jpg", "tex/neptune.jpg", "tex/night.jpg", "tex/oberon.jpg", "tex/phobos.jpg", "tex/pluto.jpg", "tex/rhea.jpg", "tex/ring.png", "tex/saturn.jpg", "tex/stars.jpg", "tex/sun.jpg", "tex/thumbs.png", "tex/titan.jpg", "tex/titania.jpg", "tex/triton.jpg", "tex/uranus.jpg", "tex/venus.jpg", "tex/venusair.jpg", "tex/vesta.jpg", "tools-build-font.py", "tools-thumbs-lumpy.py"];
const CACHE = 'solar-' + VERSION;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // 화면을 여는 데 꼭 필요한 파일은 하나라도 실패하면 설치를 미룬다
    const need = FILES.filter(f => !f.startsWith('tex/') || ['sun', 'stars', 'earth', 'ring'].some(n => f.includes(n)));
    await c.addAll(need);
    await Promise.all(FILES.filter(f => !need.includes(f)).map(f => c.add(f).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('solar-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(r, { ignoreSearch: true });
    if (hit) return hit; // 사진과 코드 모두 먼저 보관본을 보여 준다. 새 버전은 버전이 바뀔 때 통째로 바뀐다.
    try { const n = await fetch(r); if (n.ok) c.put(r, n.clone()); return n; }
    catch { return r.mode === 'navigate' ? (await c.match('./')) || Response.error() : Response.error(); }
  })());
});
