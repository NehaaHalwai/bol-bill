// Bol-Bill service worker: the app opens offline. Network first (always fresh when online), cache fallback.
const V = "bolbill-v4";
const ASSETS = [
  "./",
  "index.html",
  "download.html",
  "manifest.json",
  "src/app.js",
  "src/deva.js",
  "src/khata.js",
  "src/stats.js",
  "src/i18n.js",
  "src/upi.js",
  "src/vendor/qrcode.js",
  "src/vendor/speech-recognition.js",
  "src/config.js",
  "src/numbers.js",
  "src/parser.js",
  "src/recorder.js",
  "src/voice.js",
  "fonts/ibm-plex-mono-latin-500-normal.woff2",
  "fonts/ibm-plex-mono-latin-600-normal.woff2",
  "fonts/mukta-devanagari-400-normal.woff2",
  "fonts/mukta-devanagari-600-normal.woff2",
  "fonts/mukta-devanagari-700-normal.woff2",
  "fonts/mukta-latin-400-normal.woff2",
  "fonts/mukta-latin-600-normal.woff2",
  "fonts/mukta-latin-700-normal.woff2",
  "fonts/rozha-one-devanagari-400-normal.woff2",
  "fonts/rozha-one-latin-400-normal.woff2",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(V)
      .then((c) => c.addAll(ASSETS))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((ks) =>
        Promise.all(ks.filter((k) => k != V).map((k) => caches.delete(k))),
      )
      .then(() => clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method != "GET" || u.pathname.includes("/api/")) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) {
          const copy = r.clone();
          caches.open(V).then((c) => c.put(e.request, copy));
        }
        return r;
      })
      .catch(() =>
        caches.match(e.request).then((m) => m || caches.match("index.html")),
      ),
  );
});
