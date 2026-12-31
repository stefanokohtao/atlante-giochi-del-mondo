/* Tavolieri disegnati dall'atlante: ogni disegno nasce dalle misure del gioco scritte in motore.js, nessuna immagine presa da altri.
   Tavolieri.disegna(gioco, stato, scelte) → testo SVG.  scelte: { attivi: { indice: 'da' | 'a' | 'togli' }, scelta: indice, ultimo: mossa,
   nome: function (indice) → testo per la voce del telefono, stampa: true (bianco e nero, senza pedine), piccolo: true (figurina per gli elenchi),
   aspetto: { tavola, pedine, colori } (se manca vale quello scelto con Tavolieri.scegli) }
   Colori, trame e pedine vengono da pedine.js. Ogni punto, buca o casella toccabile è un <g class="tv-p" data-i="indice">.
   Per Ur l'indice è la posizione sul percorso di chi deve muovere. */
var Tavolieri = (function () {
  'use strict';
  var P = typeof Pedine !== 'undefined' ? Pedine : require('./pedine.js');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function n(v) { return Math.round(v * 10) / 10; }
  var sparso = P.sparso, SCELTA = { tavola: 'legno', pedine: 'dischi', colori: 'classico' };
  /* l'aspetto scelto da chi gioca: vale per le partite e per le figurine degli elenchi */
  function scegli(x) {
    if (x) ['tavola', 'pedine', 'colori'].forEach(function (k) { if (typeof x[k] === 'string' && Object.prototype.hasOwnProperty.call(k === 'tavola' ? P.TEMI : k === 'pedine' ? P.SERIE : P.COLORI, x[k])) SCELTA[k] = x[k]; });   // un valore salvato male non cambia niente
    return { tavola: SCELTA.tavola, pedine: SCELTA.pedine, colori: SCELTA.colori };
  }

  function tavola(w, h, a, dentro, o) {
    var c = a.tema;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n(w) + ' ' + n(h) + '" class="tv' + (o.piccolo ? ' tv-piccolo' : '') + (o.fitto ? ' tv-fitto' : '') + '"' +
      (o.stampa ? '' : ' style="--tv-anello:' + c.anello + '"') + (o.titolo ? ' role="group" aria-label="' + esc(o.titolo) + '"' : ' aria-hidden="true"') + '>' +
      '<rect x="2" y="2" width="' + n(w - 4) + '" height="' + n(h - 4) + '" rx="' + (o.stampa ? 0 : 14) + '" fill="' + c.fondo + '" stroke="' + c.bordo + '" stroke-width="' + (o.stampa ? 2 : 4) + '"/>' +
      (o.stampa || o.piccolo ? '' : P.trama(a.idTema, w, h, c)) + dentro + '</svg>';
  }
  function tipoPedina(g, v) {
    if (g.famiglia === 'caccia') return v === 1 ? 'predatore' : 'chiaro';
    if (g.famiglia === 'tenaglia') return v === 0 ? 'scuro' : v === 2 ? 're' : 'chiaro';
    return (g.tavola.lati || ['chiaro', 'scuro'])[v % 2] === 'scuro' ? 'scuro' : 'chiaro';
  }
  /* la pedina giusta per quel gioco: un animale nella caccia, una figura negli scacchi, una dama doppia, un segno nel tris */
  function pezzo(g, v, x, y, r, a) {
    if (g.famiglia === 'scacchi') return P.figura(x, y, r * 2.6, v >> 1, v & 1, a);
    var tipo = tipoPedina(g, v), an = P.ANIMALI[g.id], come = {};
    if (g.tavola.segni) return segno(x, y, r, tipo === 'scuro', a);
    if (g.famiglia === 'dama' && v >= 2) come.dama = true;
    if (an) come.animale = an[tipo === 'predatore' ? 1 : 0];
    return P.pedina(x, y, tipo === 'predatore' ? r * 1.2 : r, tipo, a, come);
  }
  /* tris: la croce di chi comincia e il cerchio dell'altro */
  function segno(x, y, r, cerchio, a) {
    var c = a.colori, pieno = cerchio ? c.scuro : c.chiaro, orlo = cerchio ? c.scuroB : c.chiaroB, d, sw = r * 0.34;
    if (a.tema.scura && cerchio && !a.stampa) orlo = '#e9e4d4';
    d = cerchio ? '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r * 0.78) + '" fill="none" ' : '<path d="M' + n(x - r * 0.7) + ' ' + n(y - r * 0.7) + ' L' + n(x + r * 0.7) + ' ' + n(y + r * 0.7) + ' M' + n(x + r * 0.7) + ' ' + n(y - r * 0.7) + ' L' + n(x - r * 0.7) + ' ' + n(y + r * 0.7) + '" fill="none" stroke-linecap="round" ';
    return d + 'stroke="' + orlo + '" stroke-width="' + n(sw + 3) + '"/>' + d + 'stroke="' + pieno + '" stroke-width="' + n(sw) + '"/>';
  }
  /* il gruppo toccabile: un'area larga almeno quanto un dito, l'anello che dice «qui puoi» e il nome per chi non vede */
  function tocco(i, x, y, r, dentro, o, a) {
    var stato = (o.attivi || {})[i], scelto = o.scelta === i, ultimo = o.ultimo && (o.ultimo.a === i || o.ultimo.da === i);
    var s = '<g class="tv-p' + (stato ? ' tv-' + stato : '') + (scelto ? ' tv-scelto' : '') + '" data-i="' + i + '"' +
      (o.stampa || o.piccolo ? '' : (stato ? ' tabindex="0" role="button"' : ' role="img"') + ' aria-label="' + esc(o.nome ? o.nome(i) : i + 1) + '"') + '>';
    s += '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="transparent"/>' + dentro;
    if (ultimo && !o.stampa) s += '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(Math.max(3, r * 0.2)) + '" fill="#fff3b0" stroke="#5e3a18" stroke-width="1" opacity=".95" class="tv-ultimo"/>';
    if (stato && !o.stampa) s += '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r * 0.86) + '" class="tv-anello" fill="none"/>';
    if (scelto) s += '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r * 0.96) + '" class="tv-anello-scelto" fill="none"/>';
    if (o.consiglio === i && !o.stampa) s += '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r * 0.7) + '" class="tv-consiglio" fill="none"/>';
    return s + '</g>';
  }

  /* ---------- tavolieri a punti e linee (file, caccia, salto, solitario, gomoku) ---------- */
  function aPunti(g, s, o, a) {
    var t = g.tavola, c = a.tema, fitto = !!t.fitto, U = fitto ? 40 : 62, M = fitto ? 22 : 40, maxX = 0, maxY = 0, d = '', k;
    t.punti.forEach(function (p) { if (p[0] > maxX) maxX = p[0]; if (p[1] > maxY) maxY = p[1]; });
    t.linee.forEach(function (l) { d += '<line x1="' + n(M + t.punti[l[0]][0] * U) + '" y1="' + n(M + t.punti[l[0]][1] * U) + '" x2="' + n(M + t.punti[l[1]][0] * U) + '" y2="' + n(M + t.punti[l[1]][1] * U) + '" stroke="' + c.linea + '" stroke-width="' + (fitto ? 1.6 : o.stampa ? 2.5 : 3.5) + '" stroke-linecap="round"/>'; });
    for (k = 0; k < t.punti.length; k++) {
      var x = M + t.punti[k][0] * U, y = M + t.punti[k][1] * U, v = s && !o.stampa ? s.c[k] : -1, dentro = '';
      if (!fitto) dentro = '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + (t.buchi ? 12 : o.stampa ? 9 : 7) + '" fill="' + c.incavo + '" stroke="' + c.linea + '" stroke-width="2"/>';
      else if (t.punti[k][0] % 4 === 3 && t.punti[k][1] % 4 === 3) dentro = '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="3.4" fill="' + c.linea + '"/>';   // i punti di riferimento, come sui tavolieri veri
      if (v >= 0) dentro += pezzo(g, v, x, y, fitto ? U * 0.44 : U * 0.3, a);
      d += tocco(k, x, y, fitto ? U * 0.5 : U * 0.46, dentro, o, a);
    }
    if (fitto) o = Object.assign({}, o, { fitto: true });
    return tavola(maxX * U + 2 * M, maxY * U + 2 * M, a, d, o);
  }

  /* ---------- mancala: due file di buche; chi comincia sta in basso ---------- */
  function semi(x, y, quanti, r, base, a, o) {
    var s = '', k, m = Math.min(quanti, 14), tipo = P.semi(a), c = a.tema;
    for (k = 0; k < m; k++) {
      var an = sparso(base * 31 + k) * 6.283, d = r * 0.62 * Math.sqrt(sparso(base * 17 + k * 3 + 1)), sx = x + Math.cos(an) * d, sy = y + Math.sin(an) * d, col = tipo.colori[(k + base) % tipo.colori.length];
      if (tipo.conchiglia) s += '<ellipse cx="' + n(sx) + '" cy="' + n(sy) + '" rx="' + n(r * 0.14) + '" ry="' + n(r * 0.2) + '" fill="' + col + '" stroke="' + tipo.orlo + '" stroke-width="1" transform="rotate(' + Math.round(an * 57) + ' ' + n(sx) + ' ' + n(sy) + ')"/><path d="M' + n(sx) + ' ' + n(sy - r * 0.12) + ' V' + n(sy + r * 0.12) + '" stroke="' + tipo.orlo + '" stroke-width="1" transform="rotate(' + Math.round(an * 57) + ' ' + n(sx) + ' ' + n(sy) + ')"/>';
      else s += '<circle cx="' + n(sx) + '" cy="' + n(sy) + '" r="' + n(r * 0.17) + '" fill="' + col + '" stroke="' + tipo.orlo + '" stroke-width="1"/>' + (tipo.lucido ? '<circle cx="' + n(sx - r * 0.05) + '" cy="' + n(sy - r * 0.06) + '" r="' + n(r * 0.05) + '" fill="#fff" opacity=".8"/>' : '');
    }
    if (!o.stampa && !o.piccolo) s += '<text x="' + n(x) + '" y="' + n(y + r + 15) + '" text-anchor="middle" class="tv-numero" fill="' + c.numero + '" font-size="15">' + n(quanti) + '</text>';
    return s;
  }
  function aBuche(g, s, o, a) {
    var c = a.tema, L = g.tavola.lato, U = L > 6 ? 46 : 62, R = U * 0.4, GR = 54, M = 14, w = 2 * M + 2 * GR + L * U, h = 2 * M + 2 * U + 34, d = '', k;
    function centro(b) { return b < L ? [M + GR + U * (b + 0.5), M + U * 1.5 + 12] : [M + GR + U * (2 * L - 1 - b + 0.5), M + U * 0.5]; }
    for (k = 0; k < 2 * L; k++) {
      var p = centro(k), q = s && !o.stampa ? s.b[k] : (o.stampa ? 0 : g.tavola.semi), tuz = s && (s.tuz[0] === k || s.tuz[1] === k);
      var dentro = '<circle cx="' + n(p[0]) + '" cy="' + n(p[1]) + '" r="' + n(R) + '" fill="' + c.incavo + '" stroke="' + (tuz ? a.colori.forte : c.linea) + '" stroke-width="' + (tuz ? 4 : 2) + '"/>' +
        (tuz ? '<path d="M' + n(p[0] - R * 0.5) + ' ' + n(p[1] - R * 0.5) + ' L' + n(p[0] + R * 0.5) + ' ' + n(p[1] + R * 0.5) + ' M' + n(p[0] + R * 0.5) + ' ' + n(p[1] - R * 0.5) + ' L' + n(p[0] - R * 0.5) + ' ' + n(p[1] + R * 0.5) + '" stroke="' + a.colori.forte + '" stroke-width="3"/>' : '') +
        semi(p[0], p[1], q, R, k + 1, a, o);
      d += tocco(k, p[0], p[1], R * 1.12, dentro, o, a);
    }
    /* granai: quello di chi comincia a destra e quello dell'altro a sinistra; nel sungka, che gira al contrario, ognuno ha il suo a sinistra */
    (g.tavola.orario ? [[M + GR / 2, 0], [w - M - GR / 2, 1]] : [[w - M - GR / 2, 0], [M + GR / 2, 1]]).forEach(function (gr) {
      d += '<rect x="' + n(gr[0] - GR / 2 + 6) + '" y="' + (M + 6) + '" width="' + (GR - 12) + '" height="' + n(2 * U) + '" rx="18" fill="' + c.incavo + '" stroke="' + c.linea + '" stroke-width="2"/>';
      if (s && !o.stampa) d += semi(gr[0], M + U, Math.min(s.g[gr[1]], 14), GR * 0.42, 50 + gr[1], a, { stampa: true }) + '<text x="' + n(gr[0]) + '" y="' + n(M + 2 * U + 26) + '" text-anchor="middle" class="tv-numero tv-granaio" fill="' + c.numero + '" font-size="22">' + n(s.g[gr[1]]) + '</text>';
    });
    return tavola(w, h, a, d, o);
  }

  /* ---------- tavolieri a caselle (tablut, hnefatafl, dama, scacchi, kōnane, yoté, tris) ---------- */
  function aCaselle(g, s, o, a) {
    var t = g.tavola, c = a.tema, U = Math.round(Math.min(110, 460 / t.colonne)), M = 12, d = '', k, w = t.colonne * U + 2 * M, h = t.righe * U + 2 * M;
    if (t.segni) for (k = 1; k < 3; k++) d += '<path d="M' + n(M + k * U) + ' ' + (M + 10) + ' V' + n(h - M - 10) + ' M' + (M + 10) + ' ' + n(M + k * U) + ' H' + n(w - M - 10) + '" stroke="' + c.linea + '" stroke-width="5" stroke-linecap="round"/>';
    for (k = 0; k < t.colonne * t.righe; k++) {
      var col = k % t.colonne, riga = Math.floor(k / t.colonne), cx = M + (col + 0.5) * U, cy = M + (riga + 0.5) * U, v = s && !o.stampa ? s.c[k] : -1, sp = t.speciali[k];
      var pieno = t.scacchi ? ((col + riga) % 2 ? c.casaScura : c.casa) : sp ? c.incavo : 'none';
      var dentro = t.segni ? '' : '<rect x="' + n(cx - U / 2) + '" y="' + n(cy - U / 2) + '" width="' + U + '" height="' + U + '" fill="' + pieno + '" stroke="' + c.linea + '" stroke-width="' + (t.scacchi ? 0.8 : 1.6) + '"/>';
      if (sp) dentro += '<path d="M' + n(cx - U * 0.3) + ' ' + n(cy - U * 0.3) + ' L' + n(cx + U * 0.3) + ' ' + n(cy + U * 0.3) + ' M' + n(cx + U * 0.3) + ' ' + n(cy - U * 0.3) + ' L' + n(cx - U * 0.3) + ' ' + n(cy + U * 0.3) + '" stroke="' + c.linea + '" stroke-width="1.6"/>';
      if (v >= 0) dentro += pezzo(g, v, cx, cy, U * 0.36, a);
      d += tocco(k, cx, cy, U * 0.5, dentro, o, a);
    }
    if (t.scacchi) d += '<rect x="' + M + '" y="' + M + '" width="' + (t.colonne * U) + '" height="' + (t.righe * U) + '" fill="none" stroke="' + c.linea + '" stroke-width="2.4"/>';
    return tavola(w, h, a, d, o);
  }

  /* ---------- il gioco dell'oca: 63 caselle a spirale, dall'angolo in basso a sinistra fino al centro ---------- */
  var SPIRALE = (function () {
    var L = 8, visto = {}, x = 0, y = L - 1, dx = 1, dy = 0, via = [], k, t, nx, ny;
    for (k = 0; k < L * L; k++) {
      via.push([x, y]); visto[x + ',' + y] = 1; nx = x + dx; ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= L || ny >= L || visto[nx + ',' + ny]) { t = dx; dx = dy; dy = -t; nx = x + dx; ny = y + dy; }
      x = nx; y = ny;
    }
    return via;
  })();
  function figurina(cosa, x, y, u, c) {
    var q = c.numero, f = ' fill="none" stroke="' + q + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    function p(dd, altro) { return '<path d="' + dd + '"' + (altro || f) + '/>'; }
    function pt(a, b) { return n(x + a * u) + ' ' + n(y + b * u); }
    if (cosa === 'oca') return '<ellipse cx="' + n(x - u * 0.06) + '" cy="' + n(y + u * 0.16) + '" rx="' + n(u * 0.3) + '" ry="' + n(u * 0.2) + '" fill="#ffffff" stroke="' + q + '" stroke-width="1.6"/>' +
      p('M' + pt(0.14, 0.08) + ' Q' + pt(0.3, -0.1) + ' ' + pt(0.2, -0.28), ' fill="none" stroke="' + q + '" stroke-width="' + n(u * 0.16) + '" stroke-linecap="round"') +
      p('M' + pt(0.14, 0.08) + ' Q' + pt(0.3, -0.1) + ' ' + pt(0.2, -0.28), ' fill="none" stroke="#ffffff" stroke-width="' + n(u * 0.1) + '" stroke-linecap="round"') +
      '<circle cx="' + n(x + u * 0.2) + '" cy="' + n(y - u * 0.3) + '" r="' + n(u * 0.1) + '" fill="#ffffff" stroke="' + q + '" stroke-width="1.6"/>' +
      p('M' + pt(0.28, -0.34) + ' L' + pt(0.44, -0.27) + ' L' + pt(0.28, -0.24) + ' Z', ' fill="#f0902a" stroke="' + q + '" stroke-width="1"') + '<circle cx="' + n(x + u * 0.2) + '" cy="' + n(y - u * 0.32) + '" r="1.3" fill="' + q + '"/>';
    if (cosa === 'ponte') return p('M' + pt(-0.36, 0.22) + ' V' + pt(-0.36, 0).split(' ')[1] + ' Q' + pt(0, -0.42) + ' ' + pt(0.36, 0) + ' V' + pt(0.36, 0.22).split(' ')[1] + ' M' + pt(-0.2, 0.22) + ' Q' + pt(0, -0.14) + ' ' + pt(0.2, 0.22));
    if (cosa === 'locanda') return p('M' + pt(-0.28, 0.26) + ' V' + pt(0, -0.06).split(' ')[1] + ' L' + pt(0, -0.34) + ' L' + pt(0.28, -0.06) + ' V' + pt(0, 0.26).split(' ')[1] + ' Z M' + pt(-0.07, 0.26) + ' V' + pt(0, 0.06).split(' ')[1] + ' H' + pt(0.07, 0).split(' ')[0] + ' V' + pt(0, 0.26).split(' ')[1]);
    if (cosa === 'pozzo') return '<ellipse cx="' + n(x) + '" cy="' + n(y + u * 0.02) + '" rx="' + n(u * 0.3) + '" ry="' + n(u * 0.18) + '"' + f + '/><ellipse cx="' + n(x) + '" cy="' + n(y + u * 0.02) + '" rx="' + n(u * 0.17) + '" ry="' + n(u * 0.09) + '" fill="' + q + '"/>' + p('M' + pt(-0.3, 0.02) + ' V' + pt(0, 0.24).split(' ')[1] + ' M' + pt(0.3, 0.02) + ' V' + pt(0, 0.24).split(' ')[1]);
    if (cosa === 'labirinto') return p('M' + pt(-0.3, -0.3) + ' H' + pt(0.3, 0).split(' ')[0] + ' V' + pt(0, 0.3).split(' ')[1] + ' H' + pt(-0.3, 0).split(' ')[0] + ' V' + pt(0, -0.12).split(' ')[1] + ' H' + pt(0.12, 0).split(' ')[0] + ' V' + pt(0, 0.12).split(' ')[1] + ' H' + pt(-0.1, 0).split(' ')[0]);
    if (cosa === 'prigione') return p('M' + pt(-0.28, -0.3) + ' H' + pt(0.28, 0).split(' ')[0] + ' V' + pt(0, 0.3).split(' ')[1] + ' H' + pt(-0.28, 0).split(' ')[0] + ' Z M' + pt(-0.1, -0.3) + ' V' + pt(0, 0.3).split(' ')[1] + ' M' + pt(0.1, -0.3) + ' V' + pt(0, 0.3).split(' ')[1]);
    if (cosa === 'morte') return p('M' + pt(-0.2, 0.12) + ' A' + n(u * 0.26) + ' ' + n(u * 0.26) + ' 0 1 1 ' + pt(0.2, 0.12) + ' V' + pt(0, 0.3).split(' ')[1] + ' H' + pt(-0.2, 0).split(' ')[0] + ' Z M' + pt(-0.07, 0.2) + ' V' + pt(0, 0.3).split(' ')[1] + ' M' + pt(0.07, 0.2) + ' V' + pt(0, 0.3).split(' ')[1]) +
      '<circle cx="' + n(x - u * 0.1) + '" cy="' + n(y - u * 0.06) + '" r="' + n(u * 0.06) + '" fill="' + q + '"/><circle cx="' + n(x + u * 0.1) + '" cy="' + n(y - u * 0.06) + '" r="' + n(u * 0.06) + '" fill="' + q + '"/>';
    if (cosa === 'dadi') return '<rect x="' + n(x - u * 0.32) + '" y="' + n(y - u * 0.2) + '" width="' + n(u * 0.3) + '" height="' + n(u * 0.3) + '" rx="3"' + f + '/><rect x="' + n(x + u * 0.02) + '" y="' + n(y - u * 0.06) + '" width="' + n(u * 0.3) + '" height="' + n(u * 0.3) + '" rx="3"' + f + '/>' +
      '<circle cx="' + n(x - u * 0.17) + '" cy="' + n(y - u * 0.05) + '" r="1.8" fill="' + q + '"/><circle cx="' + n(x + u * 0.11) + '" cy="' + n(y + u * 0.03) + '" r="1.8" fill="' + q + '"/><circle cx="' + n(x + u * 0.23) + '" cy="' + n(y + u * 0.15) + '" r="1.8" fill="' + q + '"/>';
    return '';
  }
  function aOca(g, s, o, a) {
    var c = a.tema, L = 8, U = 58, M = 12, w = L * U + 2 * M, d = '', k, sep = '', dove = {};
    SPIRALE.forEach(function (p, i) { dove[p[0] + ',' + p[1]] = i; });
    function centro(i) { return [M + (SPIRALE[i][0] + 0.5) * U, M + (SPIRALE[i][1] + 0.5) * U]; }
    for (k = 0; k < L * L; k++) {
      var p = centro(k), sp = g.tavola.speciali[k], x0 = p[0] - U / 2, y0 = p[1] - U / 2, etichetta = o.nome ? o.nome(k) : k;
      d += '<g' + (o.stampa || o.piccolo ? '' : ' role="img" aria-label="' + esc(etichetta) + '"') + '><rect x="' + n(x0) + '" y="' + n(y0) + '" width="' + U + '" height="' + U + '" fill="' + (k === 63 ? c.incavo : sp === 'oca' ? c.casa : k % 2 ? c.fondo : c.trama) + '" stroke="' + c.linea + '" stroke-width=".8" opacity="' + (o.stampa ? 1 : 0.92) + '"/>';
      if (sp) d += figurina(sp, p[0], p[1] + 4, U * 0.9, c);
      if (k === 63) d += figurina('oca', p[0], p[1], U * 1.2, c);
      if (k === 0) d += '<path d="M' + n(p[0] - U * 0.2) + ' ' + n(p[1] + 4) + ' H' + n(p[0] + U * 0.2) + ' M' + n(p[0] + U * 0.06) + ' ' + n(p[1] - U * 0.12 + 4) + ' L' + n(p[0] + U * 0.22) + ' ' + n(p[1] + 4) + ' L' + n(p[0] + U * 0.06) + ' ' + n(p[1] + U * 0.12 + 4) + '" fill="none" stroke="' + c.numero + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
      else if (!o.piccolo) d += '<text x="' + n(x0 + 5) + '" y="' + n(y0 + 14) + '" class="tv-numero" fill="' + c.numero + '" font-size="12">' + k + '</text>';
      d += '</g>';
      /* un muro spesso fra due caselle vicine che non si seguono: così la spirale si legge */
      [[1, 0], [0, 1]].forEach(function (v) {
        var j = dove[(SPIRALE[k][0] + v[0]) + ',' + (SPIRALE[k][1] + v[1])];
        if (j != null && Math.abs(j - k) !== 1) sep += v[0] ? '<path d="M' + n(x0 + U) + ' ' + n(y0) + ' V' + n(y0 + U) + '"/>' : '<path d="M' + n(x0) + ' ' + n(y0 + U) + ' H' + n(x0 + U) + '"/>';
      });
    }
    d += '<g stroke="' + c.linea + '" stroke-width="4" stroke-linecap="round">' + sep + '</g>';
    if (s && !o.stampa) [0, 1].forEach(function (chi) {
      var p = centro(s.p[chi]), insieme = s.p[0] === s.p[1], ultimo = s.fatto && s.fatto.chi === chi;
      d += '<g class="tv-oca' + (ultimo ? ' tv-oca-mossa' : '') + '">' + P.pedina(p[0] + (insieme ? (chi ? 1 : -1) * U * 0.2 : 0), p[1] + 6, U * 0.26, chi ? 'scuro' : 'chiaro', a, {}) + '</g>';
    });
    return tavola(w, w, a, d, o);
  }

  /* ---------- il tavoliere di Ur: un blocco di 4 × 3, un ponte di due caselle, un blocco di 2 × 3 ---------- */
  /* posizione sul percorso → [riga, colonna]; riga 2 = chi comincia (in basso), riga 0 = l'altro, riga 1 = caselle in comune */
  function casellaUr(lato, pos) {
    var mia = lato === 0 ? 2 : 0;
    if (pos >= 1 && pos <= 4) return [mia, 4 - pos];
    if (pos >= 5 && pos <= 12) return [1, pos - 5];
    if (pos === 13) return [mia, 7];
    if (pos === 14) return [mia, 6];
    return pos === 0 ? [mia, 4] : [mia, 5];   // 0 = in attesa, 15 = uscite: stanno nel vuoto fra i due blocchi
  }
  function rosetta(cx, cy, r, c) {
    var s = '', k;
    for (k = 0; k < 8; k++) s += '<path d="M' + n(cx) + ' ' + n(cy) + ' L' + n(cx + r * Math.cos(k * 0.785 - 0.22)) + ' ' + n(cy + r * Math.sin(k * 0.785 - 0.22)) + ' L' + n(cx + r * 1.15 * Math.cos(k * 0.785)) + ' ' + n(cy + r * 1.15 * Math.sin(k * 0.785)) + ' L' + n(cx + r * Math.cos(k * 0.785 + 0.22)) + ' ' + n(cy + r * Math.sin(k * 0.785 + 0.22)) + ' Z" fill="' + c.rosa + '" opacity=".8"/>';
    return s + '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(r * 0.28) + '" fill="' + c.fondo + '" stroke="' + c.rosa + '" stroke-width="1.5"/>';
  }
  function aUr(g, s, o, a) {
    var c = a.tema, U = 56, M = 12, d = '', riga, col, lato, pos, k;
    function centro(rc) { return [M + (rc[1] + 0.5) * U, M + (rc[0] + 0.5) * U]; }
    for (riga = 0; riga < 3; riga++) for (col = 0; col < 8; col++) {
      if (riga !== 1 && (col === 4 || col === 5)) continue;
      var p = centro([riga, col]);
      d += '<rect x="' + n(p[0] - U / 2 + 2) + '" y="' + n(p[1] - U / 2 + 2) + '" width="' + (U - 4) + '" height="' + (U - 4) + '" rx="5" fill="' + c.incavo + '" stroke="' + c.linea + '" stroke-width="2"/>';
      if ((riga !== 1 && (col === 0 || col === 6)) || (riga === 1 && col === 3)) d += rosetta(p[0], p[1], U * 0.3, c);
    }
    if (o.stampa || !s) return tavola(8 * U + 2 * M, 3 * U + 2 * M, a, d, o);
    /* le pedine: quelle di chi non deve muovere si disegnano e basta; le caselle di chi muove sono toccabili */
    var chi = s.t;
    /* il segno dell'ultima mossa: le caselle toccabili sono quelle del percorso di chi muove ADESSO. Se l'ultima mossa l'ha fatta l'altro, fuori dalla
       fila comune le sue caselle sono altre: lì il segno si disegna a parte, sul suo percorso (prima finiva sulla fila sbagliata) */
    var ul = o.ultimo, segni = '';
    if (ul && ul.chi != null && ul.chi !== chi) {
      var oo = {}, nu = { da: null, a: null };
      for (k in o) if (Object.prototype.hasOwnProperty.call(o, k)) oo[k] = o[k];
      ['da', 'a'].forEach(function (q) {
        var x = ul[q]; if (x == null || !(x >= 0 && x <= g.FINE)) return;
        var mia = casellaUr(chi, x), sua = casellaUr(ul.chi, x);
        if (mia[0] === sua[0] && mia[1] === sua[1]) { nu[q] = x; return; }
        var z = centro(sua); segni += '<circle cx="' + n(z[0]) + '" cy="' + n(z[1]) + '" r="' + n(Math.max(3, U * 0.48 * 0.2)) + '" fill="#fff3b0" stroke="#5e3a18" stroke-width="1" opacity=".95" class="tv-ultimo"/>';
      });
      oo.ultimo = nu; o = oo;
    }
    for (lato = 0; lato < 2; lato++) {
      var attesa = 0, uscite = 0, visti = {};
      s.p[lato].forEach(function (x) { if (x === 0) attesa++; else if (x === g.FINE) uscite++; });
      for (k = 0; k < 2; k++) {
        var quante = k ? uscite : attesa, q = centro(casellaUr(lato, k ? g.FINE : 0)), dentro = '';
        dentro += '<text x="' + n(q[0]) + '" y="' + n(q[1] + (lato === 0 ? U * 0.46 : -U * 0.34)) + '" text-anchor="middle" class="tv-numero" fill="' + c.numero + '" font-size="15">' + (k ? '✓ ' : '') + quante + '</text>';
        if (quante) dentro += P.pedina(q[0], q[1] + (lato === 0 ? -4 : 6), U * 0.26, lato ? 'scuro' : 'chiaro', a);
        d += lato === chi ? tocco(k ? g.FINE : 0, q[0], q[1], U * 0.48, dentro, o, a) : '<g>' + dentro + '</g>';
      }
      if (lato !== chi) s.p[lato].forEach(function (x) { if (x > 0 && x < g.FINE) { var z = centro(casellaUr(lato, x)); d += P.pedina(z[0], z[1], U * 0.3, lato ? 'scuro' : 'chiaro', a); } });
    }
    for (pos = 1; pos < g.FINE; pos++) {
      var z = centro(casellaUr(chi, pos)), mia = s.p[chi].indexOf(pos) >= 0;
      d += tocco(pos, z[0], z[1], U * 0.48, mia ? P.pedina(z[0], z[1], U * 0.3, chi ? 'scuro' : 'chiaro', a) : '', o, a);
    }
    return tavola(8 * U + 2 * M, 3 * U + 2 * M, a, d + segni, o);
  }

  function disegna(g, s, o) {
    o = o || {}; var a = P.aspetto(o.aspetto || SCELTA, o.stampa), t = g.tavola.tipo;
    return t === 'punti' ? aPunti(g, s, o, a) : t === 'buche' ? aBuche(g, s, o, a) : t === 'caselle' ? aCaselle(g, s, o, a) : t === 'oca' ? aOca(g, s, o, a) : aUr(g, s, o, a);
  }
  /* i quattro dadi a piramide di Ur: una punta segnata vale 1 */
  function dadi(valore) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 132 34" class="tv-dadi" aria-hidden="true">', k;
    for (k = 0; k < 4; k++) s += '<path d="M' + (6 + k * 32) + ' 30 L' + (20 + k * 32) + ' 4 L' + (34 + k * 32) + ' 30 Z" fill="#f6edd6" stroke="#7a4c22" stroke-width="2" stroke-linejoin="round"/>' +
      (k < valore ? '<circle cx="' + (20 + k * 32) + '" cy="11" r="3.4" fill="#c8452e"/>' : '');
    return s + '</svg>';
  }
  /* i due dadi a cubo del gioco dell'oca */
  var PUNTINI = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  function dadiCubo(valori) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 104 48" class="tv-dadi tv-dadi-cubo" aria-hidden="true">';
    valori.forEach(function (v, k) {
      var x = 26 + k * 52;
      s += '<rect x="' + (x - 20) + '" y="4" width="40" height="40" rx="8" fill="#f6edd6" stroke="#7a4c22" stroke-width="2.4"/>';
      (PUNTINI[v] || []).forEach(function (p) { s += '<circle cx="' + (x + p[0] * 11) + '" cy="' + (24 + p[1] * 11) + '" r="4" fill="#2e2824"/>'; });
    });
    return s + '</svg>';
  }
  /* pedine da ritagliare per «Stampa e gioca» */
  function daRitagliare(quante, tipo) {
    var per = 10, righe = Math.ceil(quante / per), s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (per * 44 + 4) + ' ' + (righe * 44 + 4) + '" class="tv-ritaglia" aria-hidden="true">', k;
    for (k = 0; k < quante; k++) s += '<circle cx="' + (24 + (k % per) * 44) + '" cy="' + (24 + Math.floor(k / per) * 44) + '" r="18" fill="' + (tipo === 'scuro' ? '#666' : '#fff') + '" stroke="#000" stroke-width="1.5" stroke-dasharray="' + (tipo === 'predatore' ? '4 3' : 'none') + '"/>';
    return s + '</svg>';
  }
  /* le figure degli scacchi da ritagliare: una fila per ogni colore */
  function figureDaRitagliare() {
    var ordine = [5, 4, 3, 3, 2, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0], s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 708 96" class="tv-ritaglia" aria-hidden="true">', k, g;
    for (g = 0; g < 2; g++) for (k = 0; k < 16; k++) s += '<rect x="' + (2 + k * 44) + '" y="' + (2 + g * 46) + '" width="44" height="46" fill="#fff" stroke="#000" stroke-width="1" stroke-dasharray="3 3"/>' + P.figura(24 + k * 44, 25 + g * 46, 40, ordine[k], g, P.BN);
    return s + '</svg>';
  }
  /* un assaggio per il riquadro «Aspetto»: un tavoliere, due pedine o due colori */
  function campione(che, id) {
    var sc = scegli(), a, s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 48" class="tv-campione" aria-hidden="true">';
    sc[che] = id; a = P.aspetto(sc);
    s += '<rect x="2" y="2" width="68" height="44" rx="8" fill="' + a.tema.fondo + '" stroke="' + a.tema.bordo + '" stroke-width="3"/>';
    if (che === 'tavola') s += '<g>' + P.trama(id, 72, 48, a.tema) + '</g><path d="M14 16 H58 M14 32 H58 M24 8 V40 M48 8 V40" stroke="' + a.tema.linea + '" stroke-width="2.4" stroke-linecap="round"/>';
    else s += P.pedina(22, 24, 13, 'chiaro', a, {}) + P.pedina(50, 24, 13, 'scuro', a, {});
    return s + '</svg>';
  }
  return { disegna: disegna, dadi: dadi, dadiCubo: dadiCubo, daRitagliare: daRitagliare, figureDaRitagliare: figureDaRitagliare, casellaUr: casellaUr, scegli: scegli, campione: campione, SPIRALE: SPIRALE };
})();
if (typeof module !== 'undefined') module.exports = Tavolieri;
