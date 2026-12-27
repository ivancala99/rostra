/* Primero la red, para tener siempre la última versión; sin conexión, la copia guardada. GitHub nunca pasa por aquí. */
const CAJA = 'rostra-1';
const BASE = ["./", "app.js", "datos/argumentos.json", "datos/autores.json", "datos/citas.json", "datos/clinica.json", "datos/conceptos.json", "datos/dinamicas.json", "datos/discursos.json", "datos/fichas.json", "datos/figuras.json", "datos/libros.json", "datos/persuasion.json", "datos/ruta.json", "datos/talleres.json", "docx.js", "escena.js", "estilo.css", "icon-192.png", "index.html", "manifest.webmanifest", "sincro.js"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CAJA).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('rostra-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), propia = u.origin === location.origin;
  if (e.request.method !== 'GET' || !(propia || /^(fonts\.(googleapis|gstatic)|cdnjs\.cloudflare)\.com$/.test(u.hostname))) return;
  const guarda = r => { if (r.ok) { const k = r.clone(); caches.open(CAJA).then(c => c.put(e.request, k)); } return r; };
  const copia = () => caches.open(CAJA).then(c => c.match(e.request, { ignoreSearch: propia }));
  e.respondWith(propia ? fetch(e.request, { cache: 'no-cache' }).then(guarda).catch(() => copia().then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))) : copia().then(r => r || fetch(e.request).then(guarda)));
});
