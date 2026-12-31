/* Il mappamondo sulla lavagna: l'aspetto e la vita della mappa di QUESTO atlante (file proprio, 28/12/2026).
   Stefano: «rivedi bene la grafica del mappamondo… che sia più interessante la navigazione, ora è un po' noioso e banale».
   Che cosa fa:
     - lo sfondo «Lavagna»: il mondo disegnato a gesso (coste, fiumi, meridiani e paralleli), con le stesse tessere della «Carta»; la «Carta» ha più dettagli;
     - attorno al globo: la lavagna con i tavolieri disegnati a gesso (disegni propri, fatti qui dal codice), un alone giallo gesso e l'ombra che lo fa tondo;
     - i punti sono pedine con il segno della famiglia; i gruppi hanno un anello a spicchi con i colori delle famiglie che contengono;
     - passando col mouse compare un cartellino (mai durante la caccia sul globo: svelerebbe la risposta);
     - il gioco scelto ha un'onda che parte dalle sue prove e l'anno su ognuna (★ = la prova più antica, la stessa della scheda);
     - all'apertura il globo fa un giro lento, uno solo, e si ferma al primo tocco; niente movimento per chi ha chiesto «meno movimento».
   Niente linee fra le prove di un gioco: direbbero un viaggio che le fonti non raccontano (dove un gioco è stato trovato non è dove è nato).
   Le funzioni senza pagina le prova prove/prova_mappamondo.mjs.
   Come si usa, subito dopo new maplibregl.Map:
     mondo = Mappamondo.collega({ mappa, colori, famiglie, famNome(f), tr, cartellino(id) → { nome, fam, colore, sotto }, libero() → niente di aperto, muto() → niente cartellini })
       → { parti, pulsa, sfondo(s, strati con il testo) } */
var Mappamondo = (function () {
  'use strict';
  var GESSO = '#f3f0e8', ORO = '#ffe85a', SCURO = '#1b2227', PARTI = 12, GIRO = 6.2832, GRADI_AL_SECONDO = 3;
  var SFONDI = ['lavagna', 'sat', 'carta'];
  /* il cielo quando da vicino ci si inclina, e un velo d'aria sul bordo del globo */
  var CIELO = { 'sky-color': '#10161a', 'horizon-color': '#ffe9a0', 'fog-color': '#fff3c4', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.3,
    'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 5, 0.6, 7, 0] };

  /* ---------- conti e nomi senza pagina ---------- */
  function sfondoGiusto(s) { return SFONDI.indexOf(s) >= 0 ? s : SFONDI[0]; }
  /* gli spicchi dell'anello di un gruppo: quante parti su 12 a ogni famiglia */
  function spicchi(conti, famiglie) {
    var tot = 0; famiglie.forEach(function (f) { tot += conti[f] || 0; });
    return famiglie.map(function (f) { return tot ? Math.round(PARTI * (conti[f] || 0) / tot) : 0; });
  }
  function idAnello(q) { return 'anello-' + q.join('-'); }
  function leggiAnello(id, quante) {
    var m = /^anello-(\d+(?:-\d+)*)$/.exec(id); if (!m) return null;
    var q = m[1].split('-').map(Number); return q.length === quante ? q : null;
  }
  /* lo stesso conto detto alla mappa, che lo fa per ogni gruppo: il nome dell'immagine dice già com'è fatta */
  function espressioneAnello(famiglie) {
    var e = ['concat', 'anello'];
    famiglie.forEach(function (f) { e.push('-', ['to-string', ['round', ['*', PARTI, ['/', ['get', f], ['get', 'point_count']]]]]); });
    return e;
  }
  function contiGruppo(famiglie) { var o = {}; famiglie.forEach(function (f) { o[f] = ['+', ['case', ['==', ['get', 'f'], f], 1, 0]]; }); return o; }
  /* le famiglie di un gruppo dalla più numerosa: per il cartellino */
  function famiglieDi(p, famiglie) {
    return famiglie.map(function (f) { return [f, Number(p[f]) || 0]; }).filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; });
  }
  /* il bordo del globo sullo schermo, in px: la sfera vista in prospettiva da «distanza» px (misurato sulla mappa vera: torna entro 1 px) */
  function bordoGlobo(zoom, lat, distanza) {
    var R = 512 * Math.pow(2, zoom) / GIRO / Math.cos(lat * Math.PI / 180);
    return distanza * R / Math.sqrt(distanza * distanza + 2 * distanza * R);
  }
  /* le prove del gioco scelto: una per punto, con l'anno più antico di quel punto; la più antica di tutte porta la stella */
  function scelti(prove, annoTesto) {
    var per = {}, ordine = [], prima = null;
    (prove || []).forEach(function (p) {
      if (p[1] == null || p[2] == null) return;
      var k = p[1] + '|' + p[2], v = per[k];
      if (!v) { v = per[k] = { lat: p[1], lon: p[2], anno: null }; ordine.push(v); }
      if (p[4] != null && (v.anno == null || p[4] < v.anno)) v.anno = p[4];
    });
    ordine.forEach(function (v) { if (v.anno != null && (!prima || v.anno < prima.anno)) prima = v; });
    return { type: 'FeatureCollection', features: ordine.map(function (v) {
      return { type: 'Feature', geometry: { type: 'Point', coordinates: [v.lon, v.lat] },
        properties: { a: v.anno == null ? '' : (v === prima ? '★ ' : '') + annoTesto(v.anno), o: v.anno == null ? 99999 : v.anno } };
    }) };
  }
  /* «Sorprendimi»: un gioco dell'elenco che ha un punto sulla mappa, mai quello già aperto */
  function aCaso(lista, aperto, caso) {
    var l = (lista || []).filter(function (g) { return g && g.lat != null && g !== aperto; });
    return l.length ? l[Math.min(l.length - 1, Math.floor((caso || Math.random)() * l.length))] : null;
  }
  /* meridiani e paralleli ogni 30 gradi; equatore e meridiano di Greenwich un po' più marcati */
  function reticolo() {
    var ff = [], i, j, c;
    function riga(coord, forte) { ff.push({ type: 'Feature', properties: { e: forte ? 1 : 0 }, geometry: { type: 'LineString', coordinates: coord } }); }
    for (i = -180; i < 180; i += 30) { c = []; for (j = -80; j <= 80; j += 10) c.push([i, j]); riga(c, i === 0); }
    for (j = -60; j <= 60; j += 30) { c = []; for (i = -180; i <= 180; i += 10) c.push([i, j]); riga(c, j === 0); }
    return { type: 'FeatureCollection', features: ff };
  }

  /* ---------- gli strati ---------- */
  function classe(v) { return ['in', ['get', 'class'], ['literal', v]]; }
  function z(a) { return ['interpolate', ['linear'], ['zoom']].concat(a); }
  var FONDI = {
    /* la «Carta» è disegnata dalle tessere vettoriali: così i nomi sono quelli dell'atlante, nella lingua scelta */
    carta: [
      { id: 'carta-fondo', type: 'background', paint: { 'background-color': '#f2ece0' } },
      { id: 'carta-erba', type: 'fill', source: 'nomi', 'source-layer': 'landcover', filter: classe(['grass', 'farmland']), paint: { 'fill-color': '#e6ecd0' } },
      { id: 'carta-boschi', type: 'fill', source: 'nomi', 'source-layer': 'landcover', filter: classe(['wood', 'forest']), paint: { 'fill-color': '#d3e3c2' } },
      { id: 'carta-sabbia', type: 'fill', source: 'nomi', 'source-layer': 'landcover', filter: classe(['sand']), paint: { 'fill-color': '#efe2bd' } },
      { id: 'carta-ghiaccio', type: 'fill', source: 'nomi', 'source-layer': 'landcover', filter: classe(['ice']), paint: { 'fill-color': '#ffffff' } },
      { id: 'carta-acqua', type: 'fill', source: 'nomi', 'source-layer': 'water', paint: { 'fill-color': '#a9cde4' } },
      { id: 'carta-costa', type: 'line', source: 'nomi', 'source-layer': 'water', paint: { 'line-color': '#7fb0cc', 'line-width': 0.8 } },
      { id: 'carta-fiumi', type: 'line', source: 'nomi', 'source-layer': 'waterway', minzoom: 3, filter: classe(['river']), paint: { 'line-color': '#8fbcd6', 'line-width': z([3, 0.5, 9, 1.8]) } },
      { id: 'carta-strade', type: 'line', source: 'nomi', 'source-layer': 'transportation', minzoom: 5, filter: classe(['motorway', 'trunk', 'primary', 'secondary']), paint: { 'line-color': '#ffffff', 'line-width': 1.2 } }
    ],
    /* la «Lavagna»: terra color lavagna, mare più scuro, coste e fiumi tirati col gesso */
    lavagna: [
      { id: 'lav-fondo', type: 'background', paint: { 'background-color': '#33443d' } },
      { id: 'lav-boschi', type: 'fill', source: 'nomi', 'source-layer': 'landcover', filter: classe(['wood', 'forest']), paint: { 'fill-color': '#3d5a47', 'fill-opacity': 0.55 } },
      { id: 'lav-sabbia', type: 'fill', source: 'nomi', 'source-layer': 'landcover', filter: classe(['sand']), paint: { 'fill-color': '#c99a5d', 'fill-opacity': 0.2 } },
      { id: 'lav-ghiaccio', type: 'fill', source: 'nomi', 'source-layer': 'landcover', filter: classe(['ice']), paint: { 'fill-color': GESSO, 'fill-opacity': 0.16 } },
      { id: 'lav-acqua', type: 'fill', source: 'nomi', 'source-layer': 'water', paint: { 'fill-color': '#1a2328' } },
      { id: 'lav-reticolo', type: 'line', source: 'reticolo', maxzoom: 6, paint: { 'line-color': GESSO, 'line-opacity': ['case', ['==', ['get', 'e'], 1], 0.26, 0.13], 'line-width': 1, 'line-dasharray': [2, 4] } },
      { id: 'lav-costa-polvere', type: 'line', source: 'nomi', 'source-layer': 'water', paint: { 'line-color': GESSO, 'line-opacity': 0.18, 'line-width': 5, 'line-blur': 4 } },
      { id: 'lav-costa', type: 'line', source: 'nomi', 'source-layer': 'water', paint: { 'line-color': GESSO, 'line-opacity': 0.85, 'line-width': z([0, 1, 6, 1.4]) } },
      { id: 'lav-fiumi', type: 'line', source: 'nomi', 'source-layer': 'waterway', minzoom: 3, filter: classe(['river']), paint: { 'line-color': '#9fc4d8', 'line-opacity': 0.55, 'line-width': z([3, 0.5, 9, 1.8]) } },
      { id: 'lav-strade', type: 'line', source: 'nomi', 'source-layer': 'transportation', minzoom: 6, filter: classe(['motorway', 'trunk', 'primary']), paint: { 'line-color': GESSO, 'line-opacity': 0.22, 'line-width': 1 } }
    ]
  };
  var STRATI = { carta: FONDI.carta.map(function (x) { return x.id; }), lavagna: FONDI.lavagna.map(function (x) { return x.id; }) };
  function visibile(si) { return si ? 'visible' : 'none'; }
  /* tutti gli sfondi insieme, acceso solo quello scelto (il satellite spento non scarica nemmeno le sue tessere) */
  function stratiSfondo(sfondo) {
    var l = [{ id: 'sat', type: 'raster', source: 'sat', layout: { visibility: visibile(sfondo === 'sat') } }];
    ['carta', 'lavagna'].forEach(function (k) { FONDI[k].forEach(function (x) { l.push(Object.assign({}, x, { layout: { visibility: visibile(sfondo === k) } })); }); });
    return l;
  }
  /* gruppi, pedine e il gioco scelto. I cerchi «gruppi» e «punti» restano sotto: sono loro a sentire il tocco */
  function stratiPunti(famiglie) {
    var conto = ['get', 'point_count'], passo = ['step', conto, 0.9, 10, 1.05, 50, 1.3, 300, 1.6], soli = ['!', ['has', 'point_count']];
    return [
      { id: 'gruppi', type: 'circle', source: 'luoghi', filter: ['has', 'point_count'], paint: { 'circle-color': '#20282d', 'circle-radius': ['*', 11.8, passo] } },
      { id: 'gruppi-anello', type: 'symbol', source: 'luoghi', filter: ['has', 'point_count'],
        layout: { 'icon-image': espressioneAnello(famiglie), 'icon-size': passo, 'icon-allow-overlap': true } },   // l'anello tiene lontani i nomi dei paesi: niente scritte a metà sotto
      { id: 'gruppi-numero', type: 'symbol', source: 'luoghi', filter: ['has', 'point_count'],
        layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Bold'], 'text-size': ['step', conto, 11, 10, 12, 50, 13, 300, 15], 'text-allow-overlap': true },
        paint: { 'text-color': '#ffffff' } },
      { id: 'punti', type: 'circle', source: 'luoghi', filter: soli,
        paint: { 'circle-color': ['get', 'c'], 'circle-radius': z([2, 5, 6, 7.4, 10, 9.9]), 'circle-stroke-color': SCURO, 'circle-stroke-width': 1.2 } },
      { id: 'punti-pedina', type: 'symbol', source: 'luoghi', filter: soli,
        layout: { 'icon-image': ['step', ['zoom'], ['concat', 'pedina-', ['get', 'f']], 4, ['concat', 'segno-', ['get', 'f']]], 'icon-size': z([2, 0.56, 6, 0.82, 10, 1.1]),
          'icon-allow-overlap': true, 'icon-ignore-placement': true } },
      { id: 'nomi-luoghi', type: 'symbol', source: 'luoghi', minzoom: 5, filter: soli,
        layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-offset': [0, 1.25], 'text-anchor': 'top', 'text-optional': true },
        paint: { 'text-color': '#ffffff', 'text-halo-color': SCURO, 'text-halo-width': 1.4 } },
      { id: 'scelto-onda', type: 'circle', source: 'scelto', paint: { 'circle-radius': 12, 'circle-color': 'transparent', 'circle-stroke-color': ORO, 'circle-stroke-width': 2, 'circle-stroke-opacity': 0 } },
      { id: 'scelto', type: 'circle', source: 'scelto', paint: { 'circle-radius': 13, 'circle-color': 'transparent', 'circle-stroke-color': ORO, 'circle-stroke-width': 2.5 } },
      { id: 'scelto-anni', type: 'symbol', source: 'scelto', filter: ['!=', ['get', 'a'], ''],
        layout: { 'text-field': ['get', 'a'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-offset': [0, -1.5], 'text-anchor': 'bottom', 'symbol-sort-key': ['get', 'o'] },
        paint: { 'text-color': ORO, 'text-halo-color': SCURO, 'text-halo-width': 1.6 } }
    ];
  }
  /* i colori delle scritte e dei segni secondo lo sfondo: chiaro per la Carta, gesso per la Lavagna */
  function colori(m, sfondo, conTesto) {
    var chiaro = sfondo === 'carta', lav = sfondo === 'lavagna', bianco = lav ? GESSO : '#ffffff';
    var testo = { 'ov-nomi-mari': chiaro ? '#3f6f8f' : '#bfe3ff', 'ov-nomi-regioni': chiaro ? '#6a5a3a' : '#fff6b0' };
    function metti(id, k, v) { if (m.getLayer(id)) m.setPaintProperty(id, k, v); }
    (conTesto || []).concat(['nomi-luoghi']).forEach(function (id) {
      metti(id, 'text-color', testo[id] || (chiaro ? '#2a241a' : bianco));
      metti(id, 'text-halo-color', chiaro ? 'rgba(255,255,255,.9)' : 'rgba(20,16,10,.85)');
    });
    metti('ov-confini-stati', 'line-color', chiaro ? '#8c856a' : bianco); metti('ov-confini-stati', 'line-opacity', lav ? 0.55 : 0.8);
    metti('scelto', 'circle-stroke-color', chiaro ? '#2a2410' : ORO); metti('scelto-onda', 'circle-stroke-color', chiaro ? '#8a6d00' : ORO);
    metti('scelto-anni', 'text-color', chiaro ? '#5a4500' : ORO); metti('scelto-anni', 'text-halo-color', chiaro ? 'rgba(255,255,255,.95)' : SCURO);
    metti('zona-bordo', 'line-color', chiaro ? '#8a6d00' : '#fff6b0'); metti('zona-fondo', 'fill-color', chiaro ? '#b58a00' : ORO);
  }

  /* ---------- i disegni (solo nella pagina) ---------- */
  /* la lavagna attorno al globo: tavolieri tirati a gesso, un po' tremolanti come fatti a mano. Disegni propri, nati da queste righe */
  function disegniLavagna() {
    var s = [];
    function g(x, y, giro, corpo) { s.push('<g transform="translate(' + x + ' ' + y + ') rotate(' + giro + ')">' + corpo + '</g>'); }
    function l(a, b, c, d) { return '<path d="M' + a + ' ' + b + 'L' + c + ' ' + d + '"/>'; }
    function o(x, y, r, pieno) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + (pieno ? ' fill="' + GESSO + '" fill-opacity=".45"' : '') + '/>'; }
    function q(x, y, lato, alto) { return '<rect x="' + x + '" y="' + y + '" width="' + lato + '" height="' + (alto || lato) + '" rx="2"/>'; }
    var i, j, c = '';
    /* tris */
    g(80, 90, -8, l(22, 0, 22, 66) + l(44, 0, 44, 66) + l(0, 22, 66, 22) + l(0, 44, 66, 44) + l(5, 5, 17, 17) + l(17, 5, 5, 17) + o(33, 33, 7) + l(49, 49, 61, 61) + l(61, 49, 49, 61) + o(55, 11, 7));
    /* mulino */
    g(430, 50, 6, q(0, 0, 90) + q(15, 15, 60) + q(30, 30, 30) + l(45, 0, 45, 30) + l(45, 60, 45, 90) + l(0, 45, 30, 45) + l(60, 45, 90, 45) + o(0, 0, 3, 1) + o(45, 15, 3, 1) + o(90, 90, 3, 1) + o(60, 45, 3, 1));
    /* semina: due file di sei buche e i due granai */
    for (i = 0; i < 6; i++) c += o(26 + i * 20, 12, 7) + o(26 + i * 20, 34, 7);
    g(720, 250, -4, c + '<ellipse cx="6" cy="23" rx="7" ry="16"/><ellipse cx="146" cy="23" rx="7" ry="16"/>' + o(26, 12, 2, 1) + o(66, 34, 2, 1) + o(106, 12, 2, 1) + o(86, 34, 2, 1));
    /* dadi */
    g(230, 330, 14, q(0, 0, 46) + o(12, 12, 3.2, 1) + o(34, 12, 3.2, 1) + o(23, 23, 3.2, 1) + o(12, 34, 3.2, 1) + o(34, 34, 3.2, 1));
    g(285, 365, -20, q(0, 0, 34) + o(10, 10, 2.8, 1) + o(24, 24, 2.8, 1));
    /* campana, il gioco di strada */
    g(600, 380, 9, q(20, 132, 30) + q(20, 102, 30) + q(5, 72, 30) + q(35, 72, 30) + q(20, 42, 30) + q(5, 12, 30) + q(35, 12, 30) + '<path d="M5 12A30 26 0 0 1 65 12"/>');
    /* la spirale dei giochi di percorso */
    c = 'M0 0';
    for (i = 1; i <= 46; i++) { j = i * 0.42; c += 'L' + (Math.cos(j) * (3 + i * 0.95)).toFixed(1) + ' ' + (Math.sin(j) * (3 + i * 0.95)).toFixed(1); }
    g(960, 520, 0, '<path d="' + c + '"/>' + o(0, 0, 3.5, 1));
    /* scacchiera */
    c = q(0, 0, 80);
    for (i = 1; i < 4; i++) c += l(i * 20, 0, i * 20, 80) + l(0, i * 20, 80, i * 20);
    for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) if ((i + j) % 2) c += '<rect x="' + (i * 20 + 3) + '" y="' + (j * 20 + 3) + '" width="14" height="14" fill="' + GESSO + '" fill-opacity=".3" stroke="none"/>';
    g(70, 600, 5, c);
    /* alquerque: il quadrato con le diagonali */
    g(380, 660, -12, q(0, 0, 72) + l(36, 0, 36, 72) + l(0, 36, 72, 36) + l(0, 0, 72, 72) + l(72, 0, 0, 72) + l(36, 0, 0, 36) + l(36, 0, 72, 36) + l(0, 36, 36, 72) + l(72, 36, 36, 72) + o(36, 36, 3.2, 1) + o(0, 72, 3.2, 1) + o(72, 0, 3.2, 1));
    /* pietre sulle croci di una griglia */
    c = '';
    for (i = 0; i < 5; i++) c += l(i * 17, 0, i * 17, 68) + l(0, i * 17, 68, i * 17);
    g(740, 800, 7, c + o(17, 17, 6, 1) + o(34, 34, 6) + o(51, 17, 6) + o(34, 51, 6, 1) + o(17, 51, 6));
    /* biglie nel cerchio */
    g(980, 900, 0, o(0, 0, 34) + o(-10, -6, 5, 1) + o(8, 4, 5) + o(-2, 14, 5, 1) + o(14, -14, 5) + o(52, 30, 5, 1));
    /* una pila di pedine */
    g(170, 900, 0, '<ellipse cx="0" cy="0" rx="20" ry="8"/><path d="M-20 0v9a20 8 0 0 0 40 0v-9"/><path d="M-20 9v9a20 8 0 0 0 40 0v-9"/>');
    /* la fila di tre che vince */
    g(500, 960, -6, o(0, 0, 8) + o(28, 0, 8) + o(56, 0, 8) + l(-14, 6, 70, -6));
    /* l'aquilone */
    g(960, 40, 18, '<path d="M0 0L24 34L0 78L-24 34Z"/>' + l(0, 0, 0, 78) + l(-24, 34, 24, 34) + '<path d="M0 78q14 14 2 28t6 30"/>');
    /* la trottola */
    g(560, 230, -14, '<path d="M-22 0h44l-22 40z"/>' + l(0, -14, 0, 0) + l(-14, 12, 14, 12) + '<path d="M-34 44q34 14 68 0"/>');
    /* il bersaglio */
    g(100, 400, 0, o(0, 0, 32) + o(0, 0, 21) + o(0, 0, 10) + o(0, 0, 2.5, 1) + l(22, -22, 4, -4));
    /* una tessera del domino */
    g(820, 660, 24, q(0, 0, 36, 72) + l(0, 36, 36, 36) + o(10, 10, 3, 1) + o(26, 26, 3, 1) + o(10, 46, 3, 1) + o(26, 46, 3, 1) + o(18, 54, 3, 1) + o(10, 62, 3, 1) + o(26, 62, 3, 1));
    /* la corda per saltare */
    g(300, 150, 0, '<path d="M0 0q50 90 100 0"/>' + q(-8, -6, 8, 14) + q(100, -6, 8, 14));
    /* la palla */
    g(660, 620, 0, o(0, 0, 20) + '<path d="M-20 0q20 12 40 0M-14 -14q14 30 28 28"/>');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">' +
      '<filter id="m" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<g fill="none" stroke="' + GESSO + '" stroke-opacity=".12" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" filter="url(#m)">' + s.join('') + '</g></svg>';
  }
  function tela(lato) { var c = document.createElement('canvas'); c.width = c.height = lato * 3; var x = c.getContext('2d'); x.scale(3, 3); return x; }
  /* q > 0 verso il bianco, q < 0 verso il nero */
  function tinta(hex, q) {
    var n = parseInt(hex.slice(1), 16), rgb = [n >> 16, (n >> 8) & 255, n & 255], a = q < 0 ? 0 : 255, k = Math.abs(q);
    return 'rgb(' + rgb.map(function (v) { return Math.round(v + (a - v) * k); }).join(',') + ')';
  }
  function tondo(x, cx, cy, r) { x.beginPath(); x.arc(cx, cy, r, 0, GIRO); x.fill(); }
  function tratto(x, p) { x.beginPath(); x.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); }
  /* il segno di ogni famiglia: la famiglia non si riconosce solo dal colore */
  var SEGNI = {
    semina: function (x) { [-3.5, 0, 3.5].forEach(function (dx) { tondo(x, dx, -2.1, 1.05); tondo(x, dx, 2.1, 1.05); }); },   // due file di buche
    corsa: function (x) { tratto(x, [-4, -3.2, -0.8, 0, -4, 3.2]); tratto(x, [0.6, -3.2, 3.8, 0, 0.6, 3.2]); },   // avanti sul percorso
    cattura: function (x) { tratto(x, [-3.3, -3.3, 3.3, 3.3]); tratto(x, [3.3, -3.3, -3.3, 3.3]); },   // la presa
    caccia: function (x) { tondo(x, 0, -2.6, 2.1); tondo(x, -3.5, 2.8, 1.1); tondo(x, 0, 3.4, 1.1); tondo(x, 3.5, 2.8, 1.1); },   // uno contro molti
    posizione: function (x) { tratto(x, [-4.2, 3.2, 4.2, -3.2]); tondo(x, -4, 3, 1.4); tondo(x, 0, 0, 1.4); tondo(x, 4, -3, 1.4); },   // tre in fila
    rompicapo: function (x) { x.font = 'bold 10px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 0, 0.6); },
    abilita: function (x) { x.beginPath(); x.arc(0, 0, 3.9, 0, GIRO); x.stroke(); tondo(x, 0, 0, 1.3); },   // il bersaglio
    movimento: function (x) { x.beginPath(); x.arc(-2.3, 1.6, 2.3, Math.PI, 0); x.stroke(); x.beginPath(); x.arc(2.3, 1.6, 2.3, Math.PI, 0); x.stroke(); },   // i salti
    altro: function (x) { tondo(x, 0, 0, 1.7); }
  };
  function pedina(colore, fam, conSegno) {
    var x = tela(26), cx = 13, cy = 12, r = 9.5, s = x.createRadialGradient(cx - 3, cy - 3.5, 1, cx, cy, r);
    s.addColorStop(0, tinta(colore, 0.6)); s.addColorStop(0.55, colore); s.addColorStop(1, tinta(colore, -0.3));
    x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 7; x.shadowOffsetY = 4;
    x.fillStyle = s; tondo(x, cx, cy, r);
    x.shadowColor = 'transparent'; x.lineWidth = 1.3; x.strokeStyle = SCURO; x.beginPath(); x.arc(cx, cy, r, 0, GIRO); x.stroke();
    if (conSegno && SEGNI[fam]) { x.translate(cx, cy); x.fillStyle = x.strokeStyle = SCURO; x.lineWidth = 1.5; x.lineCap = x.lineJoin = 'round'; SEGNI[fam](x); }
    else { x.lineWidth = 0.9; x.strokeStyle = 'rgba(27,34,39,.3)'; x.beginPath(); x.arc(cx, cy, r - 3, 0, GIRO); x.stroke(); }
    return x.getImageData(0, 0, 78, 78);
  }
  function anello(q, tinte) {
    var x = tela(40), tot = 0, a = -Math.PI / 2;
    q.forEach(function (v) { tot += v; });
    x.lineWidth = 4.6; x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 8; x.shadowOffsetY = 3;
    x.strokeStyle = tot ? SCURO : ORO; x.beginPath(); x.arc(20, 20, 13.8, 0, GIRO); x.stroke(); x.shadowColor = 'transparent';
    q.forEach(function (v, i) {
      if (!v) return;
      var b = a + GIRO * v / tot, spazio = v === tot ? 0 : 0.045;
      x.strokeStyle = tinte[i]; x.beginPath(); x.arc(20, 20, 13.8, a + spazio, b - spazio); x.stroke(); a = b;
    });
    x.lineWidth = 0.8; x.strokeStyle = 'rgba(27,34,39,.85)'; x.beginPath(); x.arc(20, 20, 16.4, 0, GIRO); x.stroke();
    return x.getImageData(0, 0, 120, 120);
  }
  /* la stessa pedina come figura per la pagina: la legenda delle famiglie nei filtri */
  var figure = {};
  function figura(fam, tinte) {
    if (figure[fam] == null) {
      try { var d = pedina(tinte[fam] || tinte.altro, fam, true), c = document.createElement('canvas'); c.width = d.width; c.height = d.height; c.getContext('2d').putImageData(d, 0, 0); figure[fam] = c.toDataURL(); }
      catch (e) { figure[fam] = ''; }
    }
    return figure[fam];
  }
  /* l'immagine che la mappa chiede per nome: «pedina-semina», «segno-corsa», «anello-3-0-5-…» */
  function immagine(id, tinte, famiglie) {
    var m = /^(pedina|segno)-(\w+)$/.exec(id), q;
    if (m) return pedina(tinte[m[2]] || tinte.altro, m[2], m[1] === 'segno');
    q = leggiAnello(id, famiglie.length);
    return q ? anello(q, famiglie.map(function (f) { return tinte[f]; })) : null;
  }

  /* ---------- nella pagina ---------- */
  function collega(o) {
    var m = o.mappa, doc = document, box = m.getContainer(), tr = o.tr || function (s) { return s; };
    var fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    m.on('styleimagemissing', function (e) {
      var im = null; try { im = immagine(e.id, o.colori, o.famiglie); } catch (er) {}
      if (im && !m.hasImage(e.id)) m.addImage(e.id, im, { pixelRatio: 3 });
    });

    /* la lavagna attorno al globo (si sposta appena quando il globo gira), l'alone di gesso e l'ombra che lo fa tondo */
    var alone = doc.createElement('div'), ombra = doc.createElement('div');
    alone.className = 'mondo-alone'; ombra.className = 'mondo-ombra'; alone.setAttribute('aria-hidden', 'true'); ombra.setAttribute('aria-hidden', 'true');
    box.insertBefore(alone, box.firstChild);
    var tele = box.querySelector('.maplibregl-canvas-container'); if (tele && tele.nextSibling) box.insertBefore(ombra, tele.nextSibling); else box.appendChild(ombra);
    try { box.style.backgroundImage = 'url("data:image/svg+xml,' + encodeURIComponent(disegniLavagna()) + '")'; } catch (e) {}
    function attorno() {
      var c = m.getCenter(), tela0 = m.getCanvas(), h = tela0.clientHeight, q = m.getProjection && m.getProjection();
      if (!fermo) box.style.backgroundPosition = Math.round(-c.lng * 3) + 'px ' + Math.round(c.lat * 3) + 'px';   // 3 px a grado: un giro intero sposta di 1080 px, la misura del disegno, e non si vede lo stacco
      var r = bordoGlobo(m.getZoom(), c.lat, (m.transform && m.transform.cameraToCenterDistance) || 1.5 * h);
      if (!q || q.type !== 'globe' || m.getPitch() > 1 || !(r < Math.max(h, tela0.clientWidth))) { alone.style.opacity = ombra.style.opacity = '0'; return; }
      var p = m.project(c), dove = 'translate(' + (p.x - 500).toFixed(1) + 'px,' + (p.y - 500).toFixed(1) + 'px) scale(' + (r / 400).toFixed(4) + ')';
      alone.style.opacity = ombra.style.opacity = '1'; alone.style.transform = ombra.style.transform = dove;
    }
    m.on('move', attorno); m.on('resize', attorno); m.on('load', attorno); m.on('style.load', attorno); attorno();   // prima che lo stile sia letto la mappa non sa ancora di essere un globo

    /* il cartellino al passaggio del mouse: solo dove c'è un vero puntatore */
    var cart = doc.createElement('div'); cart.className = 'mondo-cartellino'; cart.hidden = true; cart.setAttribute('aria-hidden', 'true'); box.appendChild(cart);
    function riga(cl, testo, colore) {
      var p = doc.createElement('p'); p.className = cl;
      if (colore) { var s = doc.createElement('span'); s.className = 'pallino'; s.style.background = colore; p.appendChild(s); }
      p.appendChild(doc.createTextNode(testo)); cart.appendChild(p);
    }
    function mostra(e, riempi) {
      if (o.muto && o.muto()) { cart.hidden = true; return; }
      cart.textContent = ''; riempi(); if (!cart.firstChild) { cart.hidden = true; return; }
      cart.hidden = false;
      /* resta nella parte di mappa che si vede: mai sotto la scheda o il pannello */
      var s = m.getPadding(), l = cart.offsetWidth, a = cart.offsetHeight, x = e.point.x + 16, y = e.point.y + 16;
      if (x + l > box.clientWidth - (s.right || 0) - 8) x = e.point.x - l - 12; if (y + a > box.clientHeight - (s.bottom || 0) - 8) y = e.point.y - a - 12;
      cart.style.left = Math.max((s.left || 0) + 8, x) + 'px'; cart.style.top = Math.max(8, y) + 'px';
    }
    function via() { cart.hidden = true; }
    if (matchMedia('(hover: hover)').matches) {
      m.on('mousemove', 'punti', function (e) {
        mostra(e, function () {
          var visti = {}, qui = [];
          (e.features || []).forEach(function (f) { var id = f.properties.id; if (!visti[id]) { visti[id] = 1; qui.push(id); } });
          var c = qui.length && o.cartellino(qui[0]); if (!c) return;
          riga('mc-nome', c.nome); riga('mc-riga', c.fam, c.colore); if (c.sotto) riga('mc-riga', c.sotto);
          if (qui.length > 1) riga('mc-nota', qui.length === 2 ? tr('e un altro qui') : tr('e altri {n} qui').replace('{n}', qui.length - 1));
        });
      });
      m.on('mousemove', 'gruppi', function (e) {
        mostra(e, function () {
          var p = e.features && e.features[0] && e.features[0].properties; if (!p) return;
          riga('mc-nome', tr('{n} punti in questa zona').replace('{n}', p.point_count));
          famiglieDi(p, o.famiglie).slice(0, 4).forEach(function (x) { riga('mc-riga', o.famNome(x[0]) + ' ' + x[1], o.colori[x[0]]); });
          riga('mc-nota', tr('Clic per avvicinarti'));
        });
      });
      m.on('mouseleave', 'punti', via); m.on('mouseleave', 'gruppi', via); m.on('dragstart', via); m.on('zoomstart', via);
    }

    /* il gioco scelto: tre onde che partono dalle sue prove, poi ferme */
    var onda = 0;
    function pulsa() {
      if (fermo || !m.getLayer('scelto-onda')) return;
      var da = performance.now(), mia = ++onda;
      (function passo() {
        if (mia !== onda || !m.getLayer('scelto-onda')) return;
        var t = (performance.now() - da) / 1100, k = t % 1;
        if (t >= 3) { m.setPaintProperty('scelto-onda', 'circle-stroke-opacity', 0); return; }
        m.setPaintProperty('scelto-onda', 'circle-radius', 13 + 24 * k); m.setPaintProperty('scelto-onda', 'circle-stroke-opacity', 0.85 * (1 - k));
        requestAnimationFrame(passo);
      })();
    }

    /* il giro lento all'apertura: uno solo, e si ferma per sempre al primo tocco o appena la mappa va altrove.
       Ogni passo porta il segno «giro»: un movimento senza quel segno è di qualcun altro (un volo, un gesto) e ha la precedenza */
    var giro = { vivo: false, finito: fermo, sospeso: false, ultimo: null, quando: 0, fatto: 0 };
    function qui() { var c = m.getCenter(); return [c.lng, c.lat, m.getZoom()]; }
    function basta() { giro.finito = true; giro.vivo = false; }
    function spostata() { var a = qui(), u = giro.ultimo; return !u || Math.abs(a[0] - u[0]) > 1e-6 || Math.abs(a[1] - u[1]) > 1e-6 || Math.abs(a[2] - u[2]) > 1e-6; }
    giro.ultimo = qui();
    ['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach(function (n) { doc.addEventListener(n, basta, { capture: true, passive: true }); });
    m.on('movestart', function (e) { if (!e.giro) giro.sospeso = true; });
    m.on('moveend', function (e) { if (e.giro || !giro.sospeso) return; giro.sospeso = false; if (spostata()) basta(); });   // un cambio di spazio lascia il centro dov'è: il giro continua
    function avanti(ora) {
      if (!giro.vivo || giro.finito) return;
      var dt = Math.min(100, ora - giro.quando); giro.quando = ora;
      if (o.libero && !o.libero()) { basta(); return; }
      if (!doc.hidden && !giro.sospeso && dt > 0) {
        giro.fatto += dt * GRADI_AL_SECONDO / 1000;
        if (giro.fatto >= 360) { basta(); return; }
        var c = m.getCenter(), lng = c.lng + dt * GRADI_AL_SECONDO / 1000;
        m.jumpTo({ center: [lng > 180 ? lng - 360 : lng, c.lat] }, { giro: true }); giro.ultimo = qui();
      }
      requestAnimationFrame(avanti);
    }
    function parti() {
      if (giro.finito || giro.vivo) return;
      setTimeout(function () {
        if (giro.finito || giro.vivo) return;
        if (giro.sospeso || m.isMoving() || spostata() || (o.libero && !o.libero())) { basta(); return; }
        giro.vivo = true; giro.quando = performance.now(); requestAnimationFrame(avanti);
      }, 1800);
    }
    return { parti: parti, pulsa: pulsa, sfondo: function (s, conTesto) { colori(m, s, conTesto); }, gira: function () { return giro.vivo; }, ferma: basta };
  }
  var TESTI = ['Lavagna', 'Sorprendimi', '{n} punti in questa zona', 'e altri {n} qui', 'e un altro qui', 'Clic per avvicinarti'];
  return { collega: collega, CIELO: CIELO, SFONDI: SFONDI, STRATI: STRATI, PARTI: PARTI, sfondoGiusto: sfondoGiusto, spicchi: spicchi, idAnello: idAnello, leggiAnello: leggiAnello,
    espressioneAnello: espressioneAnello, contiGruppo: contiGruppo, famiglieDi: famiglieDi, bordoGlobo: bordoGlobo, scelti: scelti, aCaso: aCaso, reticolo: reticolo,
    stratiSfondo: stratiSfondo, stratiPunti: stratiPunti, colori: colori, disegniLavagna: disegniLavagna, figura: figura, TESTI: TESTI };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Mappamondo;
