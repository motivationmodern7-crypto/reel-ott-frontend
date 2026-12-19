self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;

  // Non-GET requests browser ko directly handle karne dein
  if (req.method !== "GET") return;

  // Video/audio Range probes (e.g. iOS Safari bytes=0-1) bypass karein
  if (req.headers.has("range")) return;

  // Media elements directly browser networking se load hon
  if (req.destination === "video" || req.destination === "audio") return;

  // Cross-origin (Render backend, Supabase, CDNs) aur /api/ requests bypass karein
  let url;
  try {
    url = new URL(req.url);
  } catch (_) {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Same-origin requests ke liye safe fallback (kabhi undefined return nahi karega)
  event.respondWith(
    fetch(req).catch(async () => {
      const cached = await caches.match(req);
      return cached || Response.error();
    })
  );
});
