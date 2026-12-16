// ============================================================
//  Service worker: el "ayudante" que permite usar la app sin internet.
//  Guarda una copia de los archivos de la app en el teléfono (caché)
//  y los usa cuando no hay conexión.
// ============================================================

// Nombre de la caché. Si cambiás algún archivo de la app y querés que los
// teléfonos ya instalados se actualicen, cambiá el número (v1 -> v2).
const CACHE = "mis-gastos-v4";

// Archivos que se guardan para que la app funcione sin internet
const ARCHIVOS = [
  "./",
  "./index.html",
  "./estilos.css",
  "./app.js",
  "./pdf.js",
  "./respaldo.js",
  "./menu.js",
  "./jspdf.umd.min.js",
  "./manifest.json",
  "./iconos/icon-192.png",
  "./iconos/icon-512.png",
  "./iconos/icon-maskable-512.png",
  "./iconos/apple-touch-icon.png"
];

// 1) INSTALAR: la primera vez, descarga y guarda todos los archivos
self.addEventListener("install", (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ARCHIVOS)));
  self.skipWaiting(); // se activa enseguida, sin esperar
});

// 2) ACTIVAR: borra las cachés viejas (de versiones anteriores)
self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((nombres) => Promise.all(nombres.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// 3) PEDIDOS: cada vez que la app pide un archivo
//    - Con internet: lo baja de la red (siempre la versión más nueva) y actualiza la copia.
//    - Sin internet: usa la copia guardada.
self.addEventListener("fetch", (evento) => {
  if (evento.request.method !== "GET") return;

  evento.respondWith(
    fetch(evento.request)
      .then((respuesta) => {
        // Solo guarda copia si la respuesta es correcta (no errores 404, etc.)
        if (respuesta.ok) {
          const copia = respuesta.clone();
          caches.open(CACHE).then((cache) => cache.put(evento.request, copia));
        }
        return respuesta;
      })
      .catch(() => caches.match(evento.request).then((guardado) => guardado || caches.match("./index.html")))
  );
});
