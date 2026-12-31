/* Senza rete e con poca linea: la copia salvata. Le regole stanno nel pezzo comune rete_o_copia.js (rete con un limite di 3 s, poi la copia).
   Se cambia un file: alzare il numero in NOME (e ?v= in index.html). Se si aggiunge un file: metterlo in BASE.
   Niente skipWaiting: una versione nuova non toglie i file a una pagina aperta. */
importScripts('rete_o_copia.js');
var NOME = 'giochi-del-mondo-12', BASE = ['./', 'index.html', 'stile.css', 'app.js', 'regole.js', 'nomi_mappa.js', 'logica.js', 'ricerca.js', 'collegamenti.js', 'affidabilita.js', 'omonimi.js', 'ponte.js', 'vicino.js', 'suoni.js', 'giochi.js', 'novita.js', 'salva.js', 'ricordi.js', 'miei.js', 'voce.js', 'segnala.js', 'elisione.js', 'lingue.js', 'app.webmanifest', 'app.ca.webmanifest', 'icone/icona.svg', 'icone/icona-180.png', 'icone/icona-192.png', 'icone/icona-512.png', 'icone/icona-piena-512.png',
  'lib/maplibre-gl.js', 'lib/maplibre-gl.css', 'lib/mapbox-gl-rtl-text.js', 'lib/caratteri/PatrickHand.ttf', 'motore.js', 'scacchi.js', 'pedine.js', 'tavolieri.js', 'partite.js', 'distanza.js', 'lezioni_dati.js', 'lezione.js', 'insegnante.js', 'seconda.js', 'testo.js', 'per_scuola.js', 'globo.js', 'mappamondo.js', 'versione.js', 'adesso.js', 'percorsi.js', 'dati/luoghi.json', 'dati/prove.json', 'dati/percorsi.json', 'dati/novita_mese.json', 'dati/ponte.json'];
var AMBIENTE = { caches: caches, fetch: function (r) { return fetch(r); }, Request: Request, nome: NOME, attesa: function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }, errore: function () { return Response.error(); } };
self.addEventListener('install', function (e) { e.waitUntil(ReteOCopia.installa(AMBIENTE, NOME, BASE)); });
/* Sullo stesso indirizzo vivono anche gli altri atlanti: si cancellano solo le copie vecchie di questo. */
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf('giochi-del-mondo-') === 0 && n !== NOME; }).map(function (n) { return caches.delete(n); })); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(ReteOCopia.rispondi(r, Object.assign({}, AMBIENTE, { waitUntil: function (p) { e.waitUntil(p); } })));
});
