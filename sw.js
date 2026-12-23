// 영광을 높이세 웹앱 – 저장해 둔 파일을 먼저 쓰고, 없으면 인터넷에서 받는다.
const CACHE = "yk-0.01.000";
self.addEventListener("install", (e) => {
  // 첫 화면 파일만 바로 저장(악보·음원은 페이지가 진행 표시와 함께 받는다)
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "index.html", "manifest.webmanifest", "offline-list.json"]).catch(() => {})));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("yk-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // 새로고침(cache: no-cache 로 옴): 인터넷에서 받되, 안 되면 저장본으로 연다
  if (e.request.mode === "navigate" && e.request.cache !== "default") {
    e.respondWith(fetch(e.request).catch(() => caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || Response.error())));
    return;
  }
  // 페이지가 새 판을 받을 때(cache: no-cache/no-store)는 저장본 말고 꼭 인터넷에서
  if (e.request.cache === "no-cache" || e.request.cache === "no-store") { e.respondWith(fetch(e.request)); return; }
  if (url.pathname.endsWith("offline-list.json")) {          // 판 목록은 늘 새로(인터넷 없으면 저장본)
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request, { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request))));
});
