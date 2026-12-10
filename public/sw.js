// Service worker mínimo de MaestroYa: permite instalar la app y muestra un aviso sin conexión.
const OFFLINE = "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'><body style='font-family:sans-serif;text-align:center;padding:40px;color:#12264A'><h2>Sin conexión</h2><p>Revisa tu internet e intenta de nuevo.</p></body>";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(() => new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } })));
});
