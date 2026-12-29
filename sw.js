/* Service Worker — أدوات مجانية تعمل على متصفحك
   - التنقل (الصفحة وأدواتها): شبكة أولاً ثم كاش، فيعمل الموقع بلا إنترنت بعد أول زيارة.
   - الأصول الثابتة (qr.js · الأيقونات · manifest): كاش أولاً مع تحديث خلفي.
*/
const V = "tools-pwa-v3";
const CORE = ["/", "/qr.js", "/icon-192.png", "/icon-512.png", "/manifest.webmanifest"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(V)
      .then((c) => Promise.allSettled(CORE.map((u) => c.add(new Request(u, { cache: "reload" })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== V).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // التنقل: شبكة أولاً، وكاش احتياطاً
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(new Request(req, { cache: "no-store" }))
        .then((res) => {
          const copy = res.clone();
          caches.open(V).then((c) => c.put("/", copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match("/").then((hit) => hit || new Response(
          "<!DOCTYPE html><html lang=\"ar\" dir=\"rtl\"><meta charset=\"utf-8\">" +
          "<h1 style=\"font-family:sans-serif\">لا اتصال</h1>" +
          "<p style=\"font-family:sans-serif\">افتح الموقع مرة واحدة وأنت متصل، ثم يعمل بلا إنترنت.</p></html>",
          { headers: { "content-type": "text/html; charset=utf-8" } }
        )))
    );
    return;
  }

  // الأصول: كاش أولاً + تحديث خلفي
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(V).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
