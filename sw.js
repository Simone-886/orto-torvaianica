// Service worker: il sito si apre anche senza rete (dati e meteo restano quelli dell'ultima apertura)
// Quando modifichi i file del sito, aumenta il numero di VERSIONE.
const VERSIONE = 'orto-v148';
const FILE = [
  './', './index.html', './privacy.html', './manifest.webmanifest', './css/style.css',
  './img/irrigazione-vena.jpg', './img/irrigazione-ala.jpg', './js/app.js', './js/db.js', './js/regole.js', './js/meteo.js', './js/sole.js', './js/scena3d.js', './js/guida.js', './js/aiuto.js', './js/parole.js', './js/demo.js', './js/varieta.js', './js/ortomio.js', './js/catalogo.js', './js/terra.js', './js/problemi.js', './js/immagini.js', './js/config.js', './js/icone.js', './js/ntfy.js',
  './icons/icon-192.png', './icons/icon-512.png', './img/terreno.jpg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSIONE).then((c) => c.addAll(FILE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSIONE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function conTimeout(p, ms) {
  return new Promise((ok, ko) => { const t = setTimeout(() => ko(new Error('timeout')), ms); p.then((r) => { clearTimeout(t); ok(r); }, ko); });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Libreria Supabase dal CDN: prima la cache
  if (url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((risp) => {
      const copia = risp.clone(); caches.open(VERSIONE).then((c) => c.put(req, copia)); return risp;
    })));
    return;
  }
  // File del sito: prima la rete (per avere gli aggiornamenti), poi la cache se la rete è lenta o assente
  if (url.origin === self.location.origin) {
    // 'no-cache' = chiedi sempre al server se il file è cambiato: senza, il telefono può tenere la versione vecchia per una decina di minuti dopo ogni aggiornamento
    e.respondWith(conTimeout(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }), 4000).then((risp) => {
      if (risp.ok) { const copia = risp.clone(); caches.open(VERSIONE).then((c) => c.put(req, copia)); }
      return risp;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'))));
  }
  // Tutto il resto (database, meteo) va sempre in rete
});
