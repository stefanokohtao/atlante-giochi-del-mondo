/* Scacchi: le regole internazionali di oggi (FIDE), scritte per questo atlante. Nessun codice né disegno preso da altri programmi.
   Si aggiunge al motore delle partite (motore.js) come un gioco qualunque: nuova, mosse, applica, esito, valuta. Lo prova prove/prova_scacchi.mjs.
   Caselle: 0…63, da in alto a sinistra; il Bianco (lato 0) comincia, sta in basso e sale. Un pezzo è tipo × 2 + lato:
   tipo 0 pedone, 1 cavallo, 2 alfiere, 3 torre, 4 donna, 5 re.  -1 = casella vuota.
   Stato: c (le caselle), t (a chi tocca), arr (arrocchi ancora possibili: corto e lungo del Bianco, corto e lungo del Nero),
   ep (casella dove si può prendere «al varco», o -1), fermo (mosse senza catture né pedoni: a 100 è patta), n.
   Una scelta di questo atlante, detta nelle regole: il pedone che arriva in fondo diventa sempre donna. */
(function () {
  'use strict';
  var M = typeof Motore !== 'undefined' ? Motore : require('./motore.js');
  var PEDONE = 0, CAVALLO = 1, ALFIERE = 2, TORRE = 3, DONNA = 4, RE = 5;
  var DRITTE = [[1, 0], [-1, 0], [0, 1], [0, -1]], OBLIQUE = [[1, 1], [1, -1], [-1, 1], [-1, -1]], OTTO = DRITTE.concat(OBLIQUE),
    ELLE = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], VALE = [100, 320, 330, 500, 900, 2000];
  function a(x, y) { return x < 0 || y < 0 || x > 7 || y > 7 ? -1 : y * 8 + x; }
  function lato(v) { return v < 0 ? -1 : v & 1; }
  function tipo(v) { return v >> 1; }

  function nuova() {
    var c = [], k, fila = [TORRE, CAVALLO, ALFIERE, DONNA, RE, ALFIERE, CAVALLO, TORRE];
    for (k = 0; k < 64; k++) c.push(-1);
    for (k = 0; k < 8; k++) { c[k] = fila[k] * 2 + 1; c[8 + k] = PEDONE * 2 + 1; c[48 + k] = PEDONE * 2; c[56 + k] = fila[k] * 2; }
    return { c: c, t: 0, arr: [1, 1, 1, 1], ep: -1, fermo: 0, n: 0 };
  }
  /* la casella q è attaccata da un pezzo del lato «da»? */
  function attaccata(c, q, da) {
    var x = q & 7, y = q >> 3, i, d, px, py, p, v, passo;
    py = y + (da === 0 ? 1 : -1);   // i pedoni del Bianco attaccano verso l'alto: stanno una riga sotto
    for (i = -1; i <= 1; i += 2) { p = a(x + i, py); if (p >= 0 && c[p] === PEDONE * 2 + da) return true; }
    for (i = 0; i < 8; i++) { p = a(x + ELLE[i][0], y + ELLE[i][1]); if (p >= 0 && c[p] === CAVALLO * 2 + da) return true; }
    for (i = 0; i < 8; i++) {
      d = OTTO[i]; px = x + d[0]; py = y + d[1]; p = a(px, py); passo = 1;
      while (p >= 0) {
        v = c[p];
        if (v >= 0) {
          if (lato(v) === da) {
            var t = tipo(v);
            if (t === DONNA || (t === TORRE && i < 4) || (t === ALFIERE && i >= 4) || (t === RE && passo === 1)) return true;
          }
          break;
        }
        px += d[0]; py += d[1]; p = a(px, py); passo++;
      }
    }
    return false;
  }
  function reDi(c, chi) { return c.indexOf(RE * 2 + chi); }
  function scacco(s, chi) { if (chi == null) chi = s.t; var r = reDi(s.c, chi); return r >= 0 && attaccata(s.c, r, 1 - chi); }

  /* le mosse senza guardare se il proprio re resta sotto scacco */
  function grezze(s) {
    var c = s.c, chi = s.t, m = [], k, v, t, x, y, i, d, p, px, py;
    function va(da, q) { if (q >= 0 && lato(c[q]) !== chi) m.push(c[q] >= 0 ? { da: da, a: q, p: q } : { da: da, a: q }); }
    for (k = 0; k < 64; k++) {
      v = c[k]; if (v < 0 || (v & 1) !== chi) continue;
      t = v >> 1; x = k & 7; y = k >> 3;
      if (t === PEDONE) {
        var su = chi === 0 ? -1 : 1, casa = chi === 0 ? 6 : 1, fine = chi === 0 ? 0 : 7;
        p = a(x, y + su);
        if (p >= 0 && c[p] < 0) {
          m.push(y + su === fine ? { da: k, a: p, pr: DONNA } : { da: k, a: p });
          if (y === casa && c[a(x, y + 2 * su)] < 0) m.push({ da: k, a: a(x, y + 2 * su), doppio: p });
        }
        for (i = -1; i <= 1; i += 2) {
          p = a(x + i, y + su); if (p < 0) continue;
          if (c[p] >= 0 && lato(c[p]) !== chi) m.push(y + su === fine ? { da: k, a: p, p: p, pr: DONNA } : { da: k, a: p, p: p });
          else if (p === s.ep) m.push({ da: k, a: p, p: a(x + i, y) });   // presa al varco: il pedone catturato sta accanto
        }
      } else if (t === CAVALLO) { for (i = 0; i < 8; i++) va(k, a(x + ELLE[i][0], y + ELLE[i][1])); }
      else if (t === RE) { for (i = 0; i < 8; i++) va(k, a(x + OTTO[i][0], y + OTTO[i][1])); }
      else {
        var dir = t === ALFIERE ? OBLIQUE : t === TORRE ? DRITTE : OTTO;
        for (i = 0; i < dir.length; i++) {
          d = dir[i]; px = x + d[0]; py = y + d[1]; p = a(px, py);
          while (p >= 0) { if (c[p] >= 0) { if (lato(c[p]) !== chi) m.push({ da: k, a: p, p: p }); break; } m.push({ da: k, a: p }); px += d[0]; py += d[1]; p = a(px, py); }
        }
      }
    }
    /* arrocco: re e torre mai mossi, caselle in mezzo vuote, il re non è sotto scacco e non attraversa caselle attaccate */
    var riga = chi === 0 ? 56 : 0, re = riga + 4;
    if (c[re] === RE * 2 + chi && (s.arr[chi * 2] || s.arr[chi * 2 + 1]) && !attaccata(c, re, 1 - chi)) {
      if (s.arr[chi * 2] && c[riga + 7] === TORRE * 2 + chi && c[re + 1] < 0 && c[re + 2] < 0 && !attaccata(c, re + 1, 1 - chi)) m.push({ da: re, a: re + 2, arrocco: 1 });
      if (s.arr[chi * 2 + 1] && c[riga] === TORRE * 2 + chi && c[re - 1] < 0 && c[re - 2] < 0 && c[re - 3] < 0 && !attaccata(c, re - 1, 1 - chi)) m.push({ da: re, a: re - 2, arrocco: -1 });
    }
    return m;
  }
  function sposta(s, m) {
    var c = s.c.slice(), v = c[m.da], chi = s.t, n = { c: c, t: 1 - chi, arr: s.arr.slice(), ep: -1, fermo: s.fermo + 1, n: s.n + 1 };
    if (m.p != null) { c[m.p] = -1; n.fermo = 0; }
    c[m.da] = -1; c[m.a] = m.pr != null ? m.pr * 2 + chi : v;
    if ((v >> 1) === PEDONE) { n.fermo = 0; if (m.doppio != null) n.ep = m.doppio; }
    if (m.arrocco) { var riga = chi === 0 ? 56 : 0; if (m.arrocco > 0) { c[riga + 5] = c[riga + 7]; c[riga + 7] = -1; } else { c[riga + 3] = c[riga]; c[riga] = -1; } }
    if ((v >> 1) === RE) { n.arr[chi * 2] = 0; n.arr[chi * 2 + 1] = 0; }
    [[56, 1], [63, 0], [0, 3], [7, 2]].forEach(function (x) { if (m.da === x[0] || m.a === x[0]) n.arr[x[1]] = 0; });   // una torre mossa o catturata non arrocca più
    return n;
  }
  /* le mosse vere: quelle che non lasciano il proprio re sotto scacco. Uno stato non cambia mai, quindi il conto si fa una volta sola */
  var GIA = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function mosse(s) {
    var chi = s.t, m = GIA && GIA.get(s);
    if (m) return m;
    m = grezze(s).filter(function (x) { var n = sposta(s, x), r = reDi(n.c, chi); return r >= 0 && !attaccata(n.c, r, 1 - chi); });
    if (GIA) GIA.set(s, m);
    return m;
  }
  /* restano troppo pochi pezzi per dare matto: re contro re, o con un solo cavallo o alfiere */
  function pochi(c) {
    var minori = 0, k, t;
    for (k = 0; k < 64; k++) if (c[k] >= 0) { t = c[k] >> 1; if (t === PEDONE || t === TORRE || t === DONNA) return false; if (t !== RE) minori++; }
    return minori <= 1;
  }
  function esito(s) {
    if (!mosse(s).length) return scacco(s) ? { vince: 1 - s.t, perche: 'matto' } : { vince: null, perche: 'stallo' };   // il matto vale anche alla centesima mossa senza catture
    if (pochi(s.c)) return { vince: null, perche: 'materiale' };
    if (s.fermo >= 100) return { vince: null, perche: 'cinquanta' };
    return null;
  }
  /* quanto vale la posizione: i pezzi, e un po' dove stanno (pedoni avanti, cavalli e alfieri al centro, re al riparo finché ci sono le donne) */
  function valuta(s, chi) {
    var v = 0, k, p, t, l, x, y, w, donne = s.c.indexOf(DONNA * 2) >= 0 || s.c.indexOf(DONNA * 2 + 1) >= 0;
    for (k = 0; k < 64; k++) {
      p = s.c[k]; if (p < 0) continue;
      t = p >> 1; l = p & 1; x = k & 7; y = k >> 3; w = t === RE ? 0 : VALE[t];
      var centro = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5)), avanti = l === 0 ? 6 - y : y - 1;
      if (t === PEDONE) w += avanti * 6 + (x > 1 && x < 6 ? centro * 4 : 0);
      else if (t === CAVALLO || t === ALFIERE) w += centro * 8 - (y === (l === 0 ? 7 : 0) ? 10 : 0);   // meglio fuori dalla prima fila
      else if (t === RE) w += donne ? (y === (l === 0 ? 7 : 0) ? 12 : -12) + (x < 3 || x > 5 ? 10 : 0) : centro * 10;
      v += l === chi ? w : -w;
    }
    return v + (s.t === chi ? 8 : -8);
  }
  /* per l'avversario automatico: prima le catture, e fra queste il pezzo più ricco preso con il più povero; poi le promozioni */
  function peso(s, m) { return m.p != null ? 1000 + VALE[s.c[m.p] >> 1] * 10 - VALE[s.c[m.da] >> 1] / 10 + (m.pr != null ? 800 : 0) : m.pr != null ? 900 : m.arrocco ? 50 : 0; }
  M.definisci('scacchi', { famiglia: 'scacchi', nuova: nuova, mosse: function (s) { return esito(s) ? [] : mosse(s); }, applica: sposta, esito: esito, valuta: valuta, scacco: scacco,
    nodi: { 1: 300, 2: 6000, 3: 90000 }, quiete: true, peso: peso, attaccata: attaccata,
    tavola: { tipo: 'caselle', colonne: 8, righe: 8, speciali: {}, scacchi: true, figure: true, lati: ['chiaro', 'scuro'] } });
})();
