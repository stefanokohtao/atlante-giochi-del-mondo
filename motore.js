/* Motore delle partite dell'Atlante dei Giochi del Mondo. Scritto per questo atlante: nessun codice né disegno preso da altri programmi.
   Funzioni pure (senza pagina): le prova prove/prova_motore.mjs con Node. Lavora per FAMIGLIE: un gioco nuovo è quasi solo un tavoliere e poche scelte.
     fila     tre in fila e mulini (Tapatan, Shisima, Mulino, Morabaraba)
     semina   mancala (Oware, Toguz kumalak, Kalah)
     caccia   pochi predatori contro molte prede (Volpe e oche, Bagh-chal, Adugo)
     salto    cattura saltando (Alquerque)
     tenaglia cattura chiudendo fra due pedine (Tablut)
     corsa    percorso con i dadi (Gioco reale di Ur)
   Ogni gioco ha:  nuova() → stato   mosse(stato) → [mossa]   applica(stato, mossa, caso) → stato nuovo   esito(stato) → null | { vince: 0 | 1 | null, perche }
                   valuta(stato, chi) → numero (per l'avversario automatico)   tavola → come disegnarlo (tavolieri.js)
   Uno stato è un oggetto semplice (si può salvare e riprendere); «t» dice a chi tocca (0 o 1). Una mossa ha «a» (dove) e, se si sposta una pedina, «da».
   Le regole seguite e la loro fonte sono scritte accanto a ogni gioco e nella scheda dell'atlante (storiche, ricostruite o moderne). */
var Motore = (function () {
  'use strict';
  var GIOCHI = {}, ORDINE = [];
  function definisci(id, g) { g.id = id; GIOCHI[id] = g; ORDINE.push(id); return g; }

  /* ---------- attrezzi comuni ---------- */
  function vicinanze(n, linee) {
    var v = [], i; for (i = 0; i < n; i++) v.push([]);
    linee.forEach(function (l) { if (v[l[0]].indexOf(l[1]) < 0) v[l[0]].push(l[1]); if (v[l[1]].indexOf(l[0]) < 0) v[l[1]].push(l[0]); });
    return v;
  }
  /* salti possibili: da A sopra B fino a C, se B è vicino ad A, C è vicino a B e i tre punti sono in fila con B nel mezzo */
  function salti(punti, vicini) {
    var per = {}, s = [];
    punti.forEach(function (p, i) { per[p[0] + ',' + p[1]] = i; });
    punti.forEach(function (a, i) {
      s.push([]);
      vicini[i].forEach(function (b) {
        var c = per[(2 * punti[b][0] - a[0]) + ',' + (2 * punti[b][1] - a[1])];
        if (c != null && vicini[b].indexOf(c) >= 0) s[i].push([b, c]);
      });
    });
    return s;
  }
  /* griglia di punti c × r; con «diagonali» le linee oblique dei tavolieri tipo alquerque (un punto sì e uno no) */
  function griglia(c, r, diagonali) {
    var punti = [], linee = [], x, y;
    for (y = 0; y < r; y++) for (x = 0; x < c; x++) punti.push([x, y]);
    for (y = 0; y < r; y++) for (x = 0; x < c; x++) {
      if (x + 1 < c) linee.push([y * c + x, y * c + x + 1]);
      if (y + 1 < r) linee.push([y * c + x, (y + 1) * c + x]);
      if (diagonali && (x + y) % 2 === 0) {
        if (x + 1 < c && y + 1 < r) linee.push([y * c + x, (y + 1) * c + x + 1]);
        if (x - 1 >= 0 && y + 1 < r) linee.push([y * c + x, (y + 1) * c + x - 1]);
      }
    }
    return { punti: punti, linee: linee };
  }
  function conta(c, chi) { var n = 0, i; for (i = 0; i < c.length; i++) if (c[i] === chi) n++; return n; }
  /* tutte le terne di punti in fila lungo le linee: B è vicino ad A e a C, e sta proprio a metà fra i due */
  function terne(punti, vicini) {
    var t = [];
    punti.forEach(function (b, i) {
      vicini[i].forEach(function (a) { vicini[i].forEach(function (c) {
        if (a < c && Math.abs(punti[a][0] + punti[c][0] - 2 * b[0]) < 1e-9 && Math.abs(punti[a][1] + punti[c][1] - 2 * b[1]) < 1e-9) t.push([a, i, c]);
      }); });
    });
    return t;
  }

  /* ================= FILA: tre in fila e mulini ================= */
  function fila(o) {
    var N = o.punti.length, vicini = vicinanze(N, o.linee), filePer = [], LIMITE = o.limite || 80, i;
    for (i = 0; i < N; i++) filePer.push([]);
    o.file.forEach(function (f, k) { f.forEach(function (p) { filePer[p].push(k); }); });
    function inFila(c, p, chi) {
      return filePer[p].some(function (k) { return o.file[k].every(function (q) { return c[q] === chi; }); });
    }
    function nuova() {
      var c = [], k; for (k = 0; k < N; k++) c.push(-1);
      if (o.inizio) { o.inizio[0].forEach(function (p) { c[p] = 0; }); o.inizio[1].forEach(function (p) { c[p] = 1; }); }
      return { c: c, t: 0, mano: o.inizio ? [0, 0] : o.mano ? o.mano.slice() : [o.pezzi, o.pezzi], fase: o.inizio ? 'muovi' : 'metti', n: 0, fermo: 0, vinto: -1 };
    }
    function grezze(s) {
      var chi = s.t, m = [], k, j, libere;
      if (s.fase === 'togli') {
        libere = []; for (k = 0; k < N; k++) if (s.c[k] === 1 - chi && !inFila(s.c, k, 1 - chi)) libere.push(k);
        if (!libere.length) for (k = 0; k < N; k++) if (s.c[k] === 1 - chi) libere.push(k);   // tutte in fila: allora si può togliere anche da una fila
        return libere.map(function (p) { return { a: p, togli: true }; });
      }
      if (s.fase === 'metti') { for (k = 0; k < N; k++) if (s.c[k] < 0 && !(o.dopo && o.dopo.indexOf(k) >= 0)) m.push({ a: k }); return m; }   // «dopo»: punti dove non si posa (picaria: il centro)
      if (o.fermi) return m;   // tris: i segni non si spostano
      var vola = o.volo && conta(s.c, chi) === 3;
      for (k = 0; k < N; k++) if (s.c[k] === chi) {
        if (vola) { for (j = 0; j < N; j++) if (s.c[j] < 0) m.push({ da: k, a: j }); }
        else vicini[k].forEach(function (q) { if (s.c[q] < 0 && (!o.guardia || q !== o.centro || accanto(s.c, k, chi))) m.push({ da: k, a: q }); });
      }
      return m;
    }
    /* mū tōrere: al centro va solo la pedina che ha accanto, su una punta vicina, una pedina dell'altro */
    function accanto(c, k, chi) { return vicini[k].some(function (q) { return q !== o.centro && c[q] === 1 - chi; }); }
    function esito(s) {
      if (s.vinto >= 0) return { vince: s.vinto, perche: 'fila' };
      if (o.fermi && s.fase === 'muovi') return { vince: null, perche: 'piena' };
      if (o.togli) for (var p = 0; p < 2; p++) if (conta(s.c, p) + s.mano[p] < 3) return { vince: 1 - p, perche: 'pochi' };
      if (s.fermo >= LIMITE) return { vince: null, perche: o.togli ? 'patta' : 'giri' };
      if (!grezze(s).length) return { vince: 1 - s.t, perche: 'bloccato' };
      return null;
    }
    function applica(s, m) {
      var n = { c: s.c.slice(), t: s.t, mano: s.mano.slice(), fase: s.fase, n: s.n + 1, fermo: s.fermo + 1, vinto: -1 }, chi = s.t;
      if (s.fase === 'togli') { n.c[m.a] = -1; n.fermo = 0; }
      else {
        if (m.da != null) n.c[m.da] = -1; else { n.mano[chi]--; n.fermo = 0; }
        n.c[m.a] = chi;
        if (inFila(n.c, m.a, chi)) {
          if (!o.togli) { n.vinto = chi; n.t = 1 - chi; return n; }
          if (conta(n.c, 1 - chi) > 0) { n.fase = 'togli'; return n; }   // tocca ancora a chi ha fatto la fila
        }
      }
      n.fase = n.mano[0] + n.mano[1] > 0 ? 'metti' : 'muovi'; n.t = 1 - chi;
      return n;
    }
    /* file a cui manca una pedina sola, con il posto libero */
    function quasi(c, chi) {
      var q = 0; o.file.forEach(function (f) {
        var miei = 0, vuoti = 0; f.forEach(function (p) { if (c[p] === chi) miei++; else if (c[p] < 0) vuoti++; });
        if (miei === f.length - 1 && vuoti === 1) q++;
      }); return q;
    }
    function mobili(s, chi) { var t = s.t, k; s.t = chi; k = s.fase === 'muovi' ? grezze(s).length : 0; s.t = t; return k; }
    function valuta(s, chi) {
      var io = conta(s.c, chi) + s.mano[chi], lui = conta(s.c, 1 - chi) + s.mano[1 - chi];
      var v = (o.togli ? 14 * (io - lui) : 0) + 3 * (quasi(s.c, chi) - quasi(s.c, 1 - chi)) + (mobili(s, chi) - mobili(s, 1 - chi));
      if (s.fase === 'togli') v += s.t === chi ? 10 : -10;
      if (o.centro != null) v += s.c[o.centro] === chi ? 2 : s.c[o.centro] === 1 - chi ? -2 : 0;
      return v;
    }
    return { famiglia: 'fila', nuova: nuova, mosse: function (s) { return esito(s) ? [] : grezze(s); }, applica: applica, esito: esito, valuta: valuta,
      tavola: o.tavola || { tipo: 'punti', punti: o.punti, linee: o.linee, lati: ['chiaro', 'scuro'] }, pezzi: o.pezzi, vicini: vicini };
  }

  /* ================= SEMINA: mancala a due file ================= */
  /* Le buche sono in cerchio: 0…L-1 la fila di chi comincia (da sinistra a destra), L…2L-1 quella dell'altro; si semina in senso antiorario. */
  function semina(o) {
    var L = o.lato, T = 2 * L, TOT = T * o.semi, LIMITE = o.limite || 300;
    function mio(b, chi) { return chi === 0 ? b < L : b >= L; }
    function nuova() { var b = [], k; for (k = 0; k < T; k++) b.push(o.semi); return { b: b, g: [0, 0], t: 0, tuz: [-1, -1], n: 0 }; }
    function semiDi(s, chi) { var n = 0, k; for (k = 0; k < L; k++) n += s.b[chi * L + k]; return n; }
    function gioca(s, buca) {
      var n = { b: s.b.slice(), g: s.g.slice(), t: s.t, tuz: s.tuz.slice(), n: s.n + 1 }, chi = s.t, semi = n.b[buca], p = buca, k, ancora = false;
      n.b[buca] = 0;
      if (o.tipo === 'oware') {
        while (semi > 0) { p = (p + 1) % T; if (p === buca) continue; n.b[p]++; semi--; }
        var prese = 0, prima = n.b.slice(), q = p;
        while (!mio(q, chi) && (n.b[q] === 2 || n.b[q] === 3)) { prese += n.b[q]; n.b[q] = 0; q = (q + T - 1) % T; }
        if (prese && semiDi(n, 1 - chi) === 0) { n.b = prima; prese = 0; }   // non si può lasciare l'altro senza semi: la mossa vale, ma non cattura
        n.g[chi] += prese;
      } else if (o.tipo === 'kalah') {
        /* il granaio di chi gioca sta dopo l'ultima sua buca; quello dell'altro si salta */
        p = buca;
        while (semi > 0) {
          if (p === (chi === 0 ? L - 1 : T - 1)) { n.g[chi]++; semi--; if (semi === 0) { ancora = true; break; } }
          p = (p + 1) % T; n.b[p]++; semi--;
        }
        if (!ancora && mio(p, chi) && n.b[p] === 1) {
          var davanti = T - 1 - p;
          if (n.b[davanti] > 0) { n.g[chi] += n.b[davanti] + 1; n.b[davanti] = 0; n.b[p] = 0; }
        }
      } else if (o.tipo === 'sungka') {
        /* senso orario: gli indici scendono. Il granaio di chi gioca viene dopo la sua buca più a sinistra (0 per chi comincia, L per l'altro); quello dell'altro si salta.
           Ultimo seme in una buca già occupata: si raccolgono tutti e si continua. In una buca vuota: il turno finisce, e se è mia prendo i semi di fronte. */
        var giri = 0;
        p = buca;
        for (;;) {
          while (semi > 0) {
            if (p === chi * L) { n.g[chi]++; semi--; if (semi === 0) { ancora = true; break; } }
            p = (p + T - 1) % T; n.b[p]++; semi--;
          }
          if (ancora) break;
          if (n.b[p] > 1 && ++giri < 400) { semi = n.b[p]; n.b[p] = 0; continue; }
          if (mio(p, chi) && n.b[T - 1 - p] > 0) { n.g[chi] += n.b[T - 1 - p]; n.b[T - 1 - p] = 0; }
          break;
        }
      } else {   /* toguz kumalak */
        if (semi === 1) { p = (buca + 1) % T; n.b[p]++; }
        else { p = buca; n.b[p]++; semi--; while (semi > 0) { p = (p + 1) % T; n.b[p]++; semi--; } }
        if (!mio(p, chi)) {
          var posto = p - (1 - chi) * L;   // 0…8 nella fila dell'altro
          if (n.b[p] === 3 && n.tuz[chi] < 0 && posto !== L - 1 && n.tuz[1 - chi] - chi * L !== posto) n.tuz[chi] = p;
          else if (n.b[p] % 2 === 0) { n.g[chi] += n.b[p]; n.b[p] = 0; }
        }
        for (k = 0; k < 2; k++) if (n.tuz[k] >= 0 && n.b[n.tuz[k]] > 0) { n.g[k] += n.b[n.tuz[k]]; n.b[n.tuz[k]] = 0; }
      }
      if (!ancora) n.t = 1 - chi;
      if (o.tipo === 'sungka' && semiDi(n, n.t) === 0 && semiDi(n, 1 - n.t) > 0) n.t = 1 - n.t;   // chi non ha semi nelle sue buche aspetta: continua l'altro
      return n;
    }
    /* oware: questa semina porterebbe via tutti i semi dell'altro? */
    function prendeTutto(s, buca) {
      var b = s.b.slice(), chi = s.t, semi = b[buca], p = buca, k, resto = 0;
      b[buca] = 0;
      while (semi > 0) { p = (p + 1) % T; if (p === buca) continue; b[p]++; semi--; }
      if (mio(p, chi) || (b[p] !== 2 && b[p] !== 3)) return false;
      while (!mio(p, chi) && (b[p] === 2 || b[p] === 3)) { b[p] = 0; p = (p + T - 1) % T; }
      for (k = 0; k < L; k++) resto += b[(1 - chi) * L + k];
      return resto === 0;
    }
    function grezze(s) {
      var chi = s.t, m = [], k, b;
      for (k = 0; k < L; k++) { b = chi * L + k; if (s.b[b] > 0 && s.tuz[1 - chi] !== b) m.push({ a: b }); }
      if (o.tipo === 'oware') {
        if (semiDi(s, 1 - chi) === 0) m = m.filter(function (x) { return semiDi(gioca(s, x.a), 1 - chi) > 0; });   // bisogna dare semi a chi non ne ha
        var senza = m.filter(function (x) { return !prendeTutto(s, x.a); });   // la mossa che prenderebbe tutti i semi dell'altro non è permessa
        if (senza.length) m = senza;                                          // se non c'è altro si gioca lo stesso, ma senza catturare
      }
      return m;
    }
    function fine(s) { return s.g[0] * 2 > TOT || s.g[1] * 2 > TOT || s.n >= LIMITE || !grezze(s).length || (o.tipo === 'kalah' && (!semiDi(s, 0) || !semiDi(s, 1))); }
    /* a partita finita i semi rimasti vanno a chi li ha nella sua fila */
    function conti(s) { var a = s.g[0], b = s.g[1]; if (s.g[0] * 2 <= TOT && s.g[1] * 2 <= TOT) { a += semiDi(s, 0); b += semiDi(s, 1); } return [a, b]; }
    function esito(s) {
      if (!fine(s)) return null;
      var c = conti(s);
      return { vince: c[0] === c[1] ? null : c[0] > c[1] ? 0 : 1, perche: s.n >= LIMITE ? 'lunga' : 'semi', punti: c };
    }
    function valuta(s, chi) {
      var v = 4 * (s.g[chi] - s.g[1 - chi]) + (o.tipo === 'kalah' ? 0.5 : 0.2) * (semiDi(s, chi) - semiDi(s, 1 - chi));
      if (o.tipo === 'toguz') v += (s.tuz[chi] >= 0 ? 12 : 0) - (s.tuz[1 - chi] >= 0 ? 12 : 0);
      return v;
    }
    return { famiglia: 'semina', nuova: nuova, mosse: function (s) { return fine(s) ? [] : grezze(s); }, applica: function (s, m) { return gioca(s, m.a); }, esito: esito, valuta: valuta,
      conti: conti, tavola: { tipo: 'buche', lato: L, granai: true, semi: o.semi, orario: o.tipo === 'sungka' }, lato: L };
  }

  /* ================= CACCIA: pochi predatori contro molte prede ================= */
  /* lato 0 = prede (oche, capre, cani), lato 1 = predatori (volpe, tigri, giaguaro) */
  function caccia(o) {
    var N = o.punti.length, vicini = vicinanze(N, o.linee), S = o.salti || salti(o.punti, vicini), LIMITE = o.limite || 120;
    /* quante prede servono, come minimo, per chiudere un predatore: tutti i punti vicini e tutti quelli dove atterrerebbe saltando */
    var CHIUSURA = (function () {
      var meno = Infinity, k;
      for (k = 0; k < N; k++) { var posti = {}; vicini[k].forEach(function (q) { posti[q] = 1; }); S[k].forEach(function (x) { posti[x[1]] = 1; }); meno = Math.min(meno, Object.keys(posti).length); }
      return meno;
    })();
    var TOTALE = (o.prede || []).length + (o.daMettere || 0), PRESE = o.prese === 'poche' ? TOTALE - CHIUSURA + 1 : o.prese;   // «poche»: la caccia finisce quando le prede non bastano più a chiudere
    function nuova() {
      var c = [], k; for (k = 0; k < N; k++) c.push(-1);
      (o.prede || []).forEach(function (p) { c[p] = 0; }); o.predatori.forEach(function (p) { c[p] = 1; });
      return { c: c, t: o.primo != null ? o.primo : o.sceglie ? 1 : 0, mano: o.daMettere || 0, prese: 0, salto: -1, n: 0, fermo: 0, entra: o.sceglie ? 1 : 0 };
    }
    function mossePredatore(s, p, soloSalti) {
      var m = [];
      S[p].forEach(function (x) { if (s.c[x[0]] === 0 && s.c[x[1]] < 0) m.push({ da: p, a: x[1], p: x[0] }); });
      if (!soloSalti) vicini[p].forEach(function (q) { if (s.c[q] < 0) m.push({ da: p, a: q }); });
      return m;
    }
    function grezze(s) {
      var m = [], k;
      if (s.t === 1) {
        if (s.entra) { for (k = 0; k < N; k++) if (s.c[k] < 0) m.push({ a: k }); return m; }   // il predatore sceglie da dove partire
        if (s.salto >= 0) return o.obbligo ? mossePredatore(s, s.salto, true) : mossePredatore(s, s.salto, true).concat([{ passa: true }]);
        for (k = 0; k < N; k++) if (s.c[k] === 1) m = m.concat(mossePredatore(s, k, false));
        if (o.obbligo) { var catture = m.filter(function (x) { return x.p != null; }); if (catture.length) m = catture; }   // chi può catturare deve
        return m;
      }
      if (s.mano > 0) { for (k = 0; k < N; k++) if (s.c[k] < 0) m.push({ a: k }); return m; }
      for (k = 0; k < N; k++) if (s.c[k] === 0) vicini[k].forEach(function (q) { if (s.c[q] < 0) m.push({ da: k, a: q }); });
      return m;
    }
    function esito(s) {
      if (s.prese >= PRESE) return { vince: 1, perche: 'prese' };
      if (s.fermo >= LIMITE) return { vince: null, perche: 'patta' };
      if (!grezze(s).length) return { vince: 1 - s.t, perche: s.t === 1 ? 'chiuso' : 'bloccato' };
      return null;
    }
    function applica(s, m) {
      var n = { c: s.c.slice(), t: s.t, mano: s.mano, prese: s.prese, salto: -1, n: s.n + 1, fermo: s.fermo + 1, entra: s.entra };
      if (m.passa) { n.t = 0; return n; }
      if (s.t === 1 && s.entra) { n.entra = 0; n.c[m.a] = 1; n.t = 0; n.fermo = 0; return n; }
      if (m.da != null) n.c[m.da] = -1; else { n.mano--; n.fermo = 0; }
      n.c[m.a] = s.t;
      if (m.p != null) {
        n.c[m.p] = -1; n.prese++; n.fermo = 0;
        if (o.piuSalti && n.prese < PRESE && mossePredatore(n, m.a, true).length) { n.salto = m.a; return n; }   // può saltare ancora
      }
      n.t = 1 - s.t;
      return n;
    }
    function valuta(s, chi) {
      var liberi = 0, minacce = 0, k;
      for (k = 0; k < N; k++) if (s.c[k] === 1) { var mm = mossePredatore(s, k, false); liberi += mm.length; mm.forEach(function (x) { if (x.p != null) minacce++; }); }
      var v = 30 * s.prese + liberi + 4 * minacce;   // dal punto di vista dei predatori
      return chi === 1 ? v : -v;
    }
    return { famiglia: 'caccia', nuova: nuova, mosse: function (s) { return esito(s) ? [] : grezze(s); }, applica: applica, esito: esito, valuta: valuta,
      tavola: { tipo: 'punti', punti: o.punti, linee: o.linee, lati: ['preda', 'predatore'] }, prese: PRESE, chiusura: CHIUSURA, daMettere: o.daMettere || 0 };
  }

  /* ================= SALTO: cattura saltando (alquerque, lau kata kati, yoté) ================= */
  /* o.piuSalti (di solito sì): più salti di seguito. o.mano: pedine da posare, una per turno al posto di una mossa (yoté).
     o.bonus: dopo ogni cattura si toglie un'altra pedina dell'altro, a scelta (yoté). */
  function salto(o) {
    var N = o.punti.length, vicini = vicinanze(N, o.linee), S = salti(o.punti, vicini), LIMITE = o.limite || 60, PIU = o.piuSalti !== false;
    function nuova() { return { c: o.inizio.slice(), t: 0, salto: -1, n: 0, fermo: 0, mano: [o.mano || 0, o.mano || 0], fase: '' }; }
    function inMano(s, chi) { return s.mano ? s.mano[chi] : 0; }   // le partite salvate prima non hanno «mano»
    function mossePedina(s, p, soloSalti) {
      var m = [], chi = s.c[p];
      S[p].forEach(function (x) { if (s.c[x[0]] === 1 - chi && s.c[x[1]] < 0) m.push({ da: p, a: x[1], p: x[0] }); });
      if (!soloSalti) vicini[p].forEach(function (q) { if (s.c[q] < 0) m.push({ da: p, a: q }); });
      return m;
    }
    function grezze(s) {
      var m = [], k;
      if (s.fase === 'togli') { for (k = 0; k < N; k++) if (s.c[k] === 1 - s.t) m.push({ a: k, togli: true }); return m; }
      if (s.salto >= 0) return mossePedina(s, s.salto, true).concat([{ passa: true }]);
      for (k = 0; k < N; k++) if (s.c[k] === s.t) m = m.concat(mossePedina(s, k, false));
      if (inMano(s, s.t) > 0) for (k = 0; k < N; k++) if (s.c[k] < 0) m.push({ a: k });
      return m;
    }
    function vive(s, chi) { return conta(s.c, chi) + inMano(s, chi); }
    function esito(s) {
      var a = vive(s, 0), b = vive(s, 1);
      if (!a || !b) return { vince: a ? 0 : 1, perche: 'prese' };
      if (s.fermo >= LIMITE) return { vince: a === b ? null : a > b ? 0 : 1, perche: 'lunga', punti: [a, b] };
      if (!grezze(s).length) return { vince: 1 - s.t, perche: 'bloccato' };
      return null;
    }
    function applica(s, m) {
      var n = { c: s.c.slice(), t: s.t, salto: -1, n: s.n + 1, fermo: s.fermo + 1, mano: [inMano(s, 0), inMano(s, 1)], fase: '' };
      if (m.passa) { n.t = 1 - s.t; return n; }
      if (s.fase === 'togli') { n.c[m.a] = -1; n.fermo = 0; n.t = 1 - s.t; return n; }
      if (m.da == null) { n.mano[s.t]--; n.c[m.a] = s.t; n.fermo = 0; n.t = 1 - s.t; return n; }
      n.c[m.da] = -1; n.c[m.a] = s.t;
      if (m.p != null) {
        n.c[m.p] = -1; n.fermo = 0;
        if (o.bonus && conta(n.c, 1 - s.t) > 0) { n.fase = 'togli'; return n; }
        if (PIU && conta(n.c, 1 - s.t) && mossePedina(n, m.a, true).length) { n.salto = m.a; return n; }
      }
      n.t = 1 - s.t;
      return n;
    }
    function valuta(s, chi) {
      var v = 10 * (vive(s, chi) - vive(s, 1 - chi)), k;
      if (s.fase === 'togli') v += s.t === chi ? 10 : -10;
      for (k = 0; k < N; k++) if (s.c[k] >= 0) S[k].forEach(function (x) { if (s.c[x[0]] === 1 - s.c[k] && s.c[x[1]] < 0) v += s.c[k] === chi ? (s.t === chi ? 3 : 1) : (s.t === chi ? -1 : -3); });
      return v;
    }
    return { famiglia: 'salto', nuova: nuova, mosse: function (s) { return esito(s) ? [] : grezze(s); }, applica: applica, esito: esito, valuta: valuta,
      tavola: o.tavola || { tipo: 'punti', punti: o.punti, linee: o.linee, lati: ['chiaro', 'scuro'] }, mano: o.mano || 0 };
  }

  /* ================= TENAGLIA: tablut (regole annotate da Linneo in Lapponia nel 1732) e hnefatafl (regole ricostruite a Fetlar nel 2007) ================= */
  /* caselle: -1 vuota, 0 attaccante, 1 difensore, 2 re. lato 0 = attaccanti (cominciano), lato 1 = difensori con il re.
     o.angoli (hnefatafl): il re vince solo negli angoli; centro e angoli sono solo suoi (gli altri passano sopra il centro vuoto ma non ci si fermano); il re si cattura da quattro lati */
  function tenaglia(o) {
    var D = o.lato, N = D * D, C = (N - 1) / 2, LIMITE = o.limite || 100, PASSI = [[1, 0], [-1, 0], [0, 1], [0, -1]], ANG = o.angoli ? [0, D - 1, N - D, N - 1] : [];
    function xy(p) { return [p % D, Math.floor(p / D)]; }
    function a(x, y) { return x < 0 || y < 0 || x >= D || y >= D ? -1 : y * D + x; }
    function nuova() {
      var c = [], k, m = (D - 1) / 2; for (k = 0; k < N; k++) c.push(-1);
      c[C] = 2;
      if (o.inizio) { o.inizio[0].forEach(function (p) { c[a(p[0], p[1])] = 0; }); o.inizio[1].forEach(function (p) { c[a(p[0], p[1])] = 1; }); }
      else PASSI.forEach(function (d) {
        c[a(m + d[0], m + d[1])] = 1; c[a(m + 2 * d[0], m + 2 * d[1])] = 1;
        var bx = m + m * d[0], by = m + m * d[1];   // centro del lato
        c[a(bx, by)] = 0; c[a(bx + d[1], by + d[0])] = 0; c[a(bx - d[1], by - d[0])] = 0; c[a(m + (m - 1) * d[0], m + (m - 1) * d[1])] = 0;
      });
      return { c: c, t: 0, n: 0, fermo: 0, vinto: -1 };
    }
    function mio(v, chi) { return chi === 0 ? v === 0 : v === 1 || v === 2; }
    function grezze(s) {
      var m = [], k, i, x, y, q;
      for (k = 0; k < N; k++) if (mio(s.c[k], s.t)) {
        for (i = 0; i < 4; i++) {
          x = k % D; y = Math.floor(k / D);
          for (;;) {
            x += PASSI[i][0]; y += PASSI[i][1]; q = a(x, y);
            if (q < 0 || s.c[q] >= 0) break;
            if (q === C && !(o.angoli && s.c[k] === 2)) { if (o.angoli) continue; break; }   // tablut: il castello non si attraversa e non ci si rientra; hnefatafl: ci si passa sopra, ci si ferma solo il re
            if (ANG.indexOf(q) >= 0 && s.c[k] !== 2) break;
            m.push({ da: k, a: q });
          }
        }
      }
      return m;
    }
    function reDove(c) { return c.indexOf(2); }
    function esito(s) {
      if (s.vinto >= 0) return { vince: s.vinto, perche: s.vinto === 1 ? 'bordo' : 're' };
      if (s.fermo >= LIMITE) return { vince: null, perche: 'patta' };
      if (!grezze(s).length) return { vince: 1 - s.t, perche: 'bloccato' };
      return null;
    }
    /* un vicino «nemico» per chi sta in q: una pedina dell'altro lato, oppure il castello vuoto */
    function chiude(c, q, vittima) {
      if (q < 0) return false;
      if (q === C && c[q] < 0) return true;
      if (ANG.indexOf(q) >= 0) return true;
      return vittima === 0 ? (c[q] === 1 || c[q] === 2) : c[q] === 0;
    }
    function applica(s, m) {
      var n = { c: s.c.slice(), t: 1 - s.t, n: s.n + 1, fermo: s.fermo + 1, vinto: -1 }, chi = s.t, v = n.c[m.da], p = xy(m.a);
      n.c[m.da] = -1; n.c[m.a] = v;
      if (v === 2 && (o.angoli ? ANG.indexOf(m.a) >= 0 : (p[0] === 0 || p[1] === 0 || p[0] === D - 1 || p[1] === D - 1))) { n.vinto = 1; return n; }
      PASSI.forEach(function (d) {
        var q = a(p[0] + d[0], p[1] + d[1]), oltre = a(p[0] + 2 * d[0], p[1] + 2 * d[1]);
        if (q < 0 || n.c[q] < 0 || mio(n.c[q], chi)) return;
        if (n.c[q] === 2) {   // il re
          var r = xy(q), attorno = PASSI.map(function (e) { return a(r[0] + e[0], r[1] + e[1]); });
          var accanto = attorno.indexOf(C) >= 0;
          if (q === C || accanto || o.angoli) { if (attorno.every(function (z) { return z === C ? true : z >= 0 && n.c[z] === 0; })) { n.c[q] = -1; n.vinto = 0; } }
          else if (oltre >= 0 && n.c[oltre] === 0) { n.c[q] = -1; n.vinto = 0; }
          return;
        }
        if (chiude(n.c, oltre, n.c[q])) { n.c[q] = -1; n.fermo = 0; }
      });
      return n;
    }
    function valuta(s, chi) {
      var att = conta(s.c, 0), dif = conta(s.c, 1), r = reDove(s.c), v = 0, i, x, y, q, libere = 0;
      if (r >= 0) for (i = 0; i < 4; i++) {
        x = r % D; y = Math.floor(r / D);
        for (;;) { x += PASSI[i][0]; y += PASSI[i][1]; q = a(x, y); if (q < 0) { libere++; break; } if (s.c[q] >= 0 || q === C) break; }
      }
      v = 6 * (dif * 2 - att) + (o.angoli ? 12 : 40) * libere;   // dal punto di vista dei difensori: una via libera fino al bordo vale molto
      return chi === 1 ? v : -v;
    }
    return { famiglia: 'tenaglia', nuova: nuova, mosse: function (s) { return esito(s) ? [] : grezze(s); }, applica: applica, esito: esito, valuta: valuta,
      tavola: { tipo: 'caselle', colonne: D, righe: D, speciali: (function () { var x = {}; x[C] = 'castello'; ANG.forEach(function (q) { x[q] = 'castello'; }); return x; })(), lati: ['attaccante', 'difensore'] } };
  }

  /* ================= CORSA: il Gioco reale di Ur, nella ricostruzione semplice di Irving Finkel ================= */
  /* Ogni giocatore ha «pezzi» pedine. Posizione 0 = non ancora entrata, 1…14 = caselle del percorso, 15 = uscita.
     Le caselle 5…12 sono in comune: lì ci si cattura, tranne sulla rosetta centrale (8). Rosette d'angolo (4 e 14): si tira ancora. */
  function corsa(o) {
    var FINE = 15, ROSE = { 4: 1, 14: 1 }, LIMITE = 2000;
    function nuova() { var p = [[], []], k; for (k = 0; k < o.pezzi; k++) { p[0].push(0); p[1].push(0); } return { p: p, t: 0, dado: -1, n: 0 }; }
    function inComune(x) { return x >= 5 && x <= 12; }
    function grezze(s) {
      if (s.dado < 0) return [{ tira: true }];
      var m = [], visti = {}, chi = s.t;
      if (s.dado > 0) s.p[chi].forEach(function (da) {
        if (da === FINE || visti[da]) return; visti[da] = 1;
        var a = da + s.dado;
        if (a > FINE) return;                                            // per uscire serve il numero esatto
        if (a < FINE && s.p[chi].indexOf(a) >= 0) return;                 // casella occupata da una mia pedina
        if (a === 8 && s.p[1 - chi].indexOf(8) >= 0) return;              // sulla rosetta centrale si è al sicuro
        var x = { da: da, a: a };
        if (inComune(a) && s.p[1 - chi].indexOf(a) >= 0) x.p = a;
        m.push(x);
      });
      return m.length ? m : [{ passa: true }];
    }
    function esito(s) {
      for (var k = 0; k < 2; k++) if (s.p[k].every(function (x) { return x === FINE; })) return { vince: k, perche: 'arrivo' };
      if (s.n >= LIMITE) return { vince: null, perche: 'patta' };
      return null;
    }
    function applica(s, m, caso) {
      var n = { p: [s.p[0].slice(), s.p[1].slice()], t: s.t, dado: -1, n: s.n + 1 }, chi = s.t, k;
      if (m.tira) {   // quattro dadi a piramide, ognuno vale 0 o 1
        n.dado = 0; for (k = 0; k < 4; k++) if ((caso || Math.random)() < 0.5) n.dado++;
        if (m.dado != null) n.dado = m.dado;   // per le prove
        return n;
      }
      if (m.passa) { n.t = 1 - chi; return n; }
      n.p[chi][n.p[chi].indexOf(m.da)] = m.a;
      if (m.p != null) n.p[1 - chi][n.p[1 - chi].indexOf(m.p)] = 0;
      if (!ROSE[m.a]) n.t = 1 - chi;
      return n;
    }
    function valuta(s, chi) {
      var v = 0; s.p[chi].forEach(function (x) { v += x + (x === FINE ? 6 : 0) + (x === 8 ? 2 : 0); }); s.p[1 - chi].forEach(function (x) { v -= x + (x === FINE ? 6 : 0) + (x === 8 ? 2 : 0); });
      return v;
    }
    return { famiglia: 'corsa', dadi: true, nuova: nuova, mosse: function (s) { return esito(s) ? [] : grezze(s); }, applica: applica, esito: esito, valuta: valuta,
      tavola: { tipo: 'ur', lati: ['chiaro', 'scuro'] }, pezzi: o.pezzi, FINE: FINE, probabilita: [1 / 16, 4 / 16, 6 / 16, 4 / 16, 1 / 16] };
  }

  /* ================= DAMA: pedine che avanzano, dame, cattura obbligatoria ================= */
  /* caselle 8 × 8: -1 vuota, 0 e 1 le pedine dei due lati, 2 e 3 le loro dame. Il lato 0 comincia, sta in basso e avanza verso l'alto.
     o.passi: le direzioni della pedina del lato 0 (per l'altro si capovolgono). o.diagonale: le dame vanno in diagonale (dama inglese), se no dritte (dama turca).
     o.lunga: la dama corre e cattura da lontano. o.tante: va scelta la cattura che prende di più. o.inCorsa: chi tocca l'ultima fila diventa dama anche a metà di una cattura
     (se no la mossa finisce lì). o.senzaRitorno: fra due catture non si inverte la marcia. */
  function dama(o) {
    var D = 8, N = 64, LIMITE = o.limite || 80, TUTTE = o.diagonale ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    function a(x, y) { return x < 0 || y < 0 || x >= D || y >= D ? -1 : y * D + x; }
    function lato(v) { return v < 0 ? -1 : v % 2; }
    function passi(v) { return v >= 2 ? TUTTE : o.passi.map(function (d) { return [d[0], v === 0 ? d[1] : -d[1]]; }); }
    function nuova() { return { c: o.inizio(a), t: 0, salto: -1, dir: null, n: 0, fermo: 0 }; }
    function ultimaFila(q, chi) { return Math.floor(q / D) === (chi === 0 ? 0 : D - 1); }
    function saltiDi(c, k, vietata) {
      var v = c[k], chi = lato(v), m = [], x0 = k % D, y0 = (k - x0) / D, corre = v >= 2 && o.lunga;
      passi(v).forEach(function (d) {
        if (vietata && d[0] === -vietata[0] && d[1] === -vietata[1]) return;
        var x = x0 + d[0], y = y0 + d[1], q = a(x, y), p;
        if (corre) while (q >= 0 && c[q] < 0) { x += d[0]; y += d[1]; q = a(x, y); }
        if (q < 0 || c[q] < 0 || lato(c[q]) === chi) return;
        p = q; x += d[0]; y += d[1]; q = a(x, y);
        while (q >= 0 && c[q] < 0) { m.push({ da: k, a: q, p: p, d: d }); if (!corre) break; x += d[0]; y += d[1]; q = a(x, y); }
      });
      return m;
    }
    /* quante altre pedine si prendono, al massimo, dopo questo salto */
    function seguito(c, m, fondo) {
      var n = c.slice(), v = n[m.da], meglio = 0;
      n[m.da] = -1; n[m.p] = -1; n[m.a] = v;
      if (v < 2 && ultimaFila(m.a, lato(v))) { if (!o.inCorsa) return 0; n[m.a] = v + 2; }
      if (fondo > 14) return 0;
      saltiDi(n, m.a, o.senzaRitorno ? m.d : null).forEach(function (x) { var q = 1 + seguito(n, x, fondo + 1); if (q > meglio) meglio = q; });
      return meglio;
    }
    function grezze(s) {
      var m = [], chi = s.t, k, catture = [];
      if (s.salto >= 0) catture = saltiDi(s.c, s.salto, o.senzaRitorno ? s.dir : null);
      else for (k = 0; k < N; k++) if (lato(s.c[k]) === chi) catture = catture.concat(saltiDi(s.c, k, null));
      if (catture.length) {
        if (o.tante) {
          var quanto = catture.map(function (x) { return seguito(s.c, x, 0); }), piu = Math.max.apply(null, quanto);
          catture = catture.filter(function (x, i) { return quanto[i] === piu; });
        }
        return catture;
      }
      if (s.salto >= 0) return m;
      for (k = 0; k < N; k++) if (lato(s.c[k]) === chi) (function (k) {
        var v = s.c[k], x0 = k % D, y0 = (k - x0) / D;
        passi(v).forEach(function (d) {
          var x = x0 + d[0], y = y0 + d[1], q = a(x, y);
          while (q >= 0 && s.c[q] < 0) { m.push({ da: k, a: q }); if (!(v >= 2 && o.lunga)) break; x += d[0]; y += d[1]; q = a(x, y); }
        });
      })(k);
      return m;
    }
    function quante(c, chi) { var n = 0, k; for (k = 0; k < N; k++) if (lato(c[k]) === chi) n++; return n; }
    function esito(s) {
      var x = quante(s.c, 0), y = quante(s.c, 1);
      if (!x || !y) return { vince: x ? 0 : 1, perche: 'prese' };
      if (s.fermo >= LIMITE) return { vince: null, perche: 'patta' };
      if (!grezze(s).length) return { vince: 1 - s.t, perche: 'bloccato' };
      return null;
    }
    function applica(s, m) {
      var n = { c: s.c.slice(), t: s.t, salto: -1, dir: null, n: s.n + 1, fermo: s.fermo + 1 }, chi = s.t, v = n.c[m.da], promossa;
      n.c[m.da] = -1; n.c[m.a] = v;
      if (v < 2) n.fermo = 0;
      promossa = v < 2 && ultimaFila(m.a, chi);
      if (promossa) n.c[m.a] = v + 2;
      if (m.p != null) {
        n.c[m.p] = -1; n.fermo = 0;
        if ((!promossa || o.inCorsa) && saltiDi(n.c, m.a, o.senzaRitorno ? m.d : null).length) { n.salto = m.a; n.dir = m.d; return n; }
      }
      n.t = 1 - chi;
      return n;
    }
    function valuta(s, chi) {
      var v = 0, k, w, y;
      for (k = 0; k < N; k++) if (s.c[k] >= 0) {
        y = Math.floor(k / D);
        w = s.c[k] >= 2 ? (o.lunga ? 38 : 17) : 10 + (lato(s.c[k]) === 0 ? D - 1 - y : y) * 0.4;
        v += lato(s.c[k]) === chi ? w : -w;
      }
      return v;
    }
    return { famiglia: 'dama', nuova: nuova, mosse: function (s) { return esito(s) ? [] : grezze(s); }, applica: applica, esito: esito, valuta: valuta,
      tavola: { tipo: 'caselle', colonne: D, righe: D, speciali: {}, scacchi: !!o.diagonale, lati: o.lati || ['chiaro', 'scuro'], dame: true }, pezzi: o.pezzi };
  }

  /* ================= KŌNANE: solo salti, in riga o in colonna (Hawaii, regole dettate da Kaahaaina Naihe a K. Emory, 1924) ================= */
  /* il tavoliere parte pieno, a scacchiera: lato 0 = neri (cominciano), lato 1 = bianchi. Prima il nero toglie un suo sasso (al centro o in un angolo), poi il bianco uno accanto */
  function konane(o) {
    var D = o.lato, N = D * D, PASSI = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    function a(x, y) { return x < 0 || y < 0 || x >= D || y >= D ? -1 : y * D + x; }
    function nuova() { var c = [], k; for (k = 0; k < N; k++) c.push((k % D + Math.floor(k / D)) % 2); return { c: c, t: 0, fase: 'apri', buco: -1, n: 0 }; }
    function grezze(s) {
      var m = [], k, chi = s.t;
      if (s.fase === 'apri') {
        if (chi === 0) [a(0, 0), a(D - 1, D - 1), a(D / 2 - 1, D / 2 - 1), a(D / 2, D / 2)].forEach(function (q) { m.push({ a: q, togli: true }); });
        else PASSI.forEach(function (d) { var q = a(s.buco % D + d[0], Math.floor(s.buco / D) + d[1]); if (q >= 0) m.push({ a: q, togli: true }); });
        return m;
      }
      for (k = 0; k < N; k++) if (s.c[k] === chi) PASSI.forEach(function (d) {
        var x = k % D, y = Math.floor(k / D), presi = [], q, z;
        for (;;) {
          q = a(x + d[0], y + d[1]); z = a(x + 2 * d[0], y + 2 * d[1]);
          if (q < 0 || z < 0 || s.c[q] !== 1 - chi || s.c[z] >= 0) break;
          presi = presi.concat([q]); x += 2 * d[0]; y += 2 * d[1];
          m.push({ da: k, a: z, p: presi });   // con lo stesso sasso più salti, ma sempre nella stessa direzione
        }
      });
      return m;
    }
    function esito(s) { return s.fase !== 'apri' && !grezze(s).length ? { vince: 1 - s.t, perche: 'bloccato' } : null; }
    function applica(s, m) {
      var n = { c: s.c.slice(), t: 1 - s.t, fase: s.fase, buco: s.buco, n: s.n + 1 };
      if (s.fase === 'apri') { n.c[m.a] = -1; if (s.t === 0) n.buco = m.a; else n.fase = 'salta'; return n; }
      n.c[m.da] = -1; n.c[m.a] = s.t; m.p.forEach(function (q) { n.c[q] = -1; });
      return n;
    }
    function valuta(s, chi) {
      if (s.fase === 'apri') return 0;
      var t = s.t, mie, sue; s.t = chi; mie = grezze(s).length; s.t = 1 - chi; sue = grezze(s).length; s.t = t;
      return mie - sue;
    }
    return { famiglia: 'konane', nuova: nuova, mosse: function (s) { return esito(s) ? [] : grezze(s); }, applica: applica, esito: esito, valuta: valuta,
      tavola: { tipo: 'caselle', colonne: D, righe: D, speciali: {}, lati: ['scuro', 'chiaro'], sassi: true }, lato: D };
  }

  /* ================= SOLITARIO: un giocatore solo, si salta e si toglie ================= */
  function solitario(o) {
    var N = o.punti.length, vicini = vicinanze(N, o.linee), S = salti(o.punti, vicini);
    function nuova() { var c = [], k; for (k = 0; k < N; k++) c.push(k === o.vuoto ? -1 : 0); return { c: c, t: 0, n: 0 }; }
    function grezze(s) {
      var m = [], k;
      for (k = 0; k < N; k++) if (s.c[k] === 0) S[k].forEach(function (x) { if (s.c[x[0]] === 0 && s.c[x[1]] < 0) m.push({ da: k, a: x[1], p: x[0] }); });
      return m;
    }
    function esito(s) {
      if (grezze(s).length) return null;
      var r = conta(s.c, 0);
      return { vince: r === 1 ? 0 : null, perche: r === 1 ? (s.c[o.vuoto] === 0 ? 'perfetto' : 'risolto') : 'pioli', resto: r };
    }
    function applica(s, m) { var n = { c: s.c.slice(), t: 0, n: s.n + 1 }; n.c[m.da] = -1; n.c[m.p] = -1; n.c[m.a] = 0; return n; }
    return { famiglia: 'solitario', solo: true, nuova: nuova, mosse: grezze, applica: applica, esito: esito, valuta: function (s) { return -conta(s.c, 0); },
      tavola: { tipo: 'punti', punti: o.punti, linee: o.linee, lati: ['chiaro', 'scuro'], buchi: true }, pezzi: N - 1 };
  }

  /* ================= CINQUE: cinque in fila su una griglia grande (gomoku) ================= */
  function cinque(o) {
    var D = o.lato, N = D * D, Q = 5, finestre = [], finestreDi = [], PESI = [0, 1, 7, 45, 500, 100000], k;
    for (k = 0; k < N; k++) finestreDi.push([]);
    [[1, 0], [0, 1], [1, 1], [1, -1]].forEach(function (d) {
      var x, y, i, f;
      for (y = 0; y < D; y++) for (x = 0; x < D; x++) {
        if (x + (Q - 1) * d[0] >= D || y + (Q - 1) * d[1] >= D || y + (Q - 1) * d[1] < 0) continue;
        f = []; for (i = 0; i < Q; i++) f.push((y + i * d[1]) * D + x + i * d[0]);
        f.forEach(function (p) { finestreDi[p].push(finestre.length); }); finestre.push(f);
      }
    });
    function nuova() { var c = [], i; for (i = 0; i < N; i++) c.push(-1); return { c: c, t: 0, n: 0, vinto: -1 }; }
    function fatta(c, p, chi) { return finestreDi[p].some(function (i) { return finestre[i].every(function (q) { return c[q] === chi; }); }); }
    function grezze(s) { var m = [], i; for (i = 0; i < N; i++) if (s.c[i] < 0) m.push({ a: i }); return m; }
    function esito(s) {
      if (s.vinto >= 0) return { vince: s.vinto, perche: 'cinque' };
      return s.n >= N ? { vince: null, perche: 'piena' } : null;
    }
    function applica(s, m) {
      var n = { c: s.c.slice(), t: 1 - s.t, n: s.n + 1, vinto: -1 };
      n.c[m.a] = s.t; if (fatta(n.c, m.a, s.t)) n.vinto = s.t;
      return n;
    }
    /* per ogni finestra di cinque incroci: quante pedine di un colore solo */
    function peso(c, f, chi) {
      var io = 0, lui = 0, i, v;
      for (i = 0; i < Q; i++) { v = c[f[i]]; if (v === chi) io++; else if (v >= 0) lui++; }
      return io && lui ? 0 : io ? PESI[io] : -PESI[lui] * 1.2;
    }
    function valuta(s, chi) { var v = 0, i; for (i = 0; i < finestre.length; i++) v += peso(s.c, finestre[i], chi); return v + (s.t === chi ? 3 : -3); }
    /* per l'avversario automatico: solo gli incroci vicini alle pedine già posate, i più promettenti per primi */
    function candidate(s) {
      if (!s.n) return [{ a: (N - 1) / 2 }];
      var vicino = {}, i, x, y, dx, dy, q, voti = [];
      for (i = 0; i < N; i++) if (s.c[i] >= 0) {
        x = i % D; y = (i - x) / D;
        for (dy = -2; dy <= 2; dy++) for (dx = -2; dx <= 2; dx++) { if (x + dx < 0 || x + dx >= D || y + dy < 0 || y + dy >= D) continue; q = (y + dy) * D + x + dx; if (s.c[q] < 0) vicino[q] = 1; }
      }
      Object.keys(vicino).forEach(function (p) {
        var v = 0; p = Number(p);
        finestreDi[p].forEach(function (f) { var w = peso(s.c, finestre[f], s.t); v += w > 0 ? w * 1.1 : -w; });
        voti.push([v, p]);
      });
      voti.sort(function (a, b) { return b[0] - a[0]; });
      return voti.slice(0, 12).map(function (x) { return { a: x[1] }; });
    }
    return { famiglia: 'cinque', nuova: nuova, mosse: function (s) { return esito(s) ? [] : grezze(s); }, applica: applica, esito: esito, valuta: valuta, candidate: candidate,
      nodi: { 1: 80, 2: 1500, 3: 24000 }, tavola: { tipo: 'punti', punti: griglia(D, D, false).punti, linee: griglia(D, D, false).linee, lati: ['scuro', 'chiaro'], fitto: true }, lato: D };
  }

  /* ================= OCA: il gioco dell'oca, senza posta (regole tradizionali del gioco stampato, da A. Seville, 2019) ================= */
  /* due pedine, due dadi, 63 caselle. Non ci sono scelte: si tira e la pedina va. «fatto» racconta l'ultimo tiro (per la schermata) */
  function oca() {
    var FINE = 63, OCHE = {}, SPECIALI = { 6: 'ponte', 19: 'locanda', 31: 'pozzo', 42: 'labirinto', 52: 'prigione', 58: 'morte', 26: 'dadi', 53: 'dadi' };
    [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59].forEach(function (x) { OCHE[x] = 1; SPECIALI[x] = 'oca'; });   // un'oca ogni nove caselle, a partire dalla 5 e dalla 9
    function nuova() { return { p: [0, 0], t: 0, salta: [0, 0], fermo: [0, 0], n: 0, fatto: null }; }
    function esito(s) {
      if (s.p[0] === FINE || s.p[1] === FINE) return { vince: s.p[0] === FINE ? 0 : 1, perche: 'oca' };
      return s.n >= 800 ? { vince: null, perche: 'patta' } : null;
    }
    function applica(s, m, caso) {
      var n = { p: s.p.slice(), t: s.t, salta: s.salta.slice(), fermo: s.fermo.slice(), n: s.n + 1, fatto: null }, chi = s.t, altro = 1 - chi, r = caso || Math.random;
      var d1 = m.dadi ? m.dadi[0] : 1 + Math.floor(r() * 6), d2 = m.dadi ? m.dadi[1] : 1 + Math.floor(r() * 6), tiro = d1 + d2, da = n.p[chi], qui, passi = [], avanti = true, giri = 0;
      if (da === 0 && tiro === 9) { qui = d1 === 6 || d1 === 3 ? 26 : 53; passi.push({ c: qui, e: 'dadi' }); }   // al primo tiro 6 e 3 portano alla 26, 5 e 4 alla 53
      else {
        qui = da + tiro;
        for (;;) {
          if (qui > FINE) { qui = 2 * FINE - qui; avanti = false; passi.push({ c: qui, e: 'indietro' }); }   // i punti in più si fanno all'indietro
          if (OCHE[qui] && ++giri < 12) { passi.push({ c: qui, e: 'oca' }); qui += avanti ? tiro : -tiro; continue; }
          break;
        }
      }
      if (qui === 6) { passi.push({ c: 6, e: 'ponte' }); qui = 12; }
      else if (qui === 42) { passi.push({ c: 42, e: 'labirinto' }); qui = 39; }
      else if (qui === 58) { passi.push({ c: 58, e: 'morte' }); qui = 0; }
      if (qui > 0 && qui < FINE && n.p[altro] === qui) {   // casella occupata: l'altra pedina va alla casella da cui sono partito (così esce anche dal pozzo e dalla prigione)
        passi.push({ c: qui, e: n.fermo[altro] ? 'libera' : 'scambio' });
        n.p[altro] = da; n.fermo[altro] = 0; n.salta[altro] = 0;
      }
      n.p[chi] = qui;
      if (qui === 19) { n.salta[chi] = 1; passi.push({ c: 19, e: 'locanda' }); }
      if (qui === 31 || qui === 52) { n.fermo[chi] = 1; passi.push({ c: qui, e: qui === 31 ? 'pozzo' : 'prigione' }); }
      n.fatto = { chi: chi, dadi: [d1, d2], da: da, a: qui, passi: passi };
      if (qui === FINE) return n;
      if (n.fermo[0] && n.fermo[1]) { n.fermo[altro] = 0; passi.push({ c: n.p[altro], e: 'riparte' }); }   // scelta di questo atlante: se aspettano tutti e due, riparte chi aspettava da prima
      var tocca = altro, giro = 0;
      while (giro++ < 6) {
        if (n.fermo[tocca]) { tocca = 1 - tocca; continue; }
        if (n.salta[tocca] > 0) { n.salta[tocca]--; tocca = 1 - tocca; continue; }
        break;
      }
      n.t = tocca;
      return n;
    }
    return { famiglia: 'oca', dadi: true, sorte: true, nuova: nuova, mosse: function (s) { return esito(s) ? [] : [{ tira: true }]; }, applica: applica, esito: esito,
      valuta: function (s, chi) { return s.p[chi] - s.p[1 - chi]; }, tavola: { tipo: 'oca', lati: ['chiaro', 'scuro'], speciali: SPECIALI }, FINE: FINE, pezzi: 1 };
  }

  /* ================= i tavolieri ================= */
  var Q = griglia(3, 3, true);
  /* mulino: tre quadrati uno dentro l'altro; i punti si contano dall'esterno, in senso orario da in alto a sinistra */
  function mulino(diagonali, quadrati) {
    var Qn = quadrati || 3, punti = [], linee = [], file = [], q, k, r;
    for (q = 0; q < Qn; q++) { r = 3 - q; [[-r, -r], [0, -r], [r, -r], [r, 0], [r, r], [0, r], [-r, r], [-r, 0]].forEach(function (p) { punti.push([p[0] + 3, p[1] + 3]); }); }
    for (q = 0; q < Qn; q++) for (k = 0; k < 8; k++) linee.push([q * 8 + k, q * 8 + (k + 1) % 8]);
    for (k = 1; k < 8; k += 2) { for (q = 0; q + 1 < Qn; q++) linee.push([q * 8 + k, (q + 1) * 8 + k]); if (Qn === 3) file.push([k, 8 + k, 16 + k]); }
    for (q = 0; q < Qn; q++) for (k = 0; k < 8; k += 2) file.push([q * 8 + k, q * 8 + k + 1, q * 8 + (k + 2) % 8]);
    if (diagonali) for (k = 0; k < 8; k += 2) { linee.push([k, 8 + k]); linee.push([8 + k, 16 + k]); file.push([k, 8 + k, 16 + k]); }
    return { punti: punti, linee: linee, file: file };
  }
  var M9 = mulino(false), M12 = mulino(true), M6 = mulino(false, 2);
  /* shisima: otto punti in cerchio e il centro (8) */
  var SH = (function () {
    var punti = [], linee = [], file = [], k;
    for (k = 0; k < 8; k++) { punti.push([2 + 2 * Math.sin(k * Math.PI / 4), 2 - 2 * Math.cos(k * Math.PI / 4)]); linee.push([k, (k + 1) % 8]); linee.push([k, 8]); }
    punti.push([2, 2]); for (k = 0; k < 4; k++) file.push([k, 8, k + 4]);
    return { punti: punti, linee: linee, file: file };
  })();
  var A5 = griglia(5, 5, true);
  /* croce di 33 punti (volpe e oche), con le linee oblique dei tavolieri tipo alquerque */
  var CROCE = (function () {
    var punti = [], linee = [], per = {}, x, y;
    for (y = 0; y < 7; y++) for (x = 0; x < 7; x++) if ((x >= 2 && x <= 4) || (y >= 2 && y <= 4)) { per[x + ',' + y] = punti.length; punti.push([x, y]); }
    punti.forEach(function (p, i) {
      [[1, 0], [0, 1]].concat((p[0] + p[1]) % 2 === 0 ? [[1, 1], [-1, 1]] : []).forEach(function (d) { var j = per[(p[0] + d[0]) + ',' + (p[1] + d[1])]; if (j != null) linee.push([i, j]); });
    });
    return { punti: punti, linee: linee, per: per };
  })();
  /* adugo: la griglia 5 × 5 e, sotto, un triangolo con la punta a metà dell'ultimo lato */
  var ADUGO = (function () {
    var g = griglia(5, 5, true), punti = g.punti.slice(), linee = g.linee.slice();
    punti.push([1, 5], [2, 5], [3, 5], [0, 6], [2, 6], [4, 6]);   // 25, 26, 27 e 28, 29, 30
    [[22, 25], [22, 26], [22, 27], [25, 26], [26, 27], [25, 28], [26, 29], [27, 30], [28, 29], [29, 30]].forEach(function (l) { linee.push(l); });
    return { punti: punti, linee: linee };
  })();

  /* picaria (seconda proposta di Zaslavsky): i nove punti del quadrato e i quattro incroci delle diagonali piccole. Misure doppie, così sono tutti numeri interi */
  var PIC = (function () {
    var punti = [], linee = [], x, y;
    for (y = 0; y < 3; y++) for (x = 0; x < 3; x++) punti.push([2 * x, 2 * y]);
    for (y = 0; y < 3; y++) for (x = 0; x < 3; x++) { if (x < 2) linee.push([y * 3 + x, y * 3 + x + 1]); if (y < 2) linee.push([y * 3 + x, (y + 1) * 3 + x]); }
    for (y = 0; y < 2; y++) for (x = 0; x < 2; x++) { var c = punti.length; punti.push([2 * x + 1, 2 * y + 1]); [y * 3 + x, y * 3 + x + 1, (y + 1) * 3 + x, (y + 1) * 3 + x + 1].forEach(function (p) { linee.push([p, c]); }); }
    return { punti: punti, linee: linee, file: terne(punti, vicinanze(punti.length, linee)) };
  })();
  /* pong hau k'i: i quattro angoli (0 e 1 in alto, 2 e 3 in basso) e il centro (4); manca il lato in basso */
  var PHK = { punti: [[0, 0], [2, 0], [0, 2], [2, 2], [1, 1]], linee: [[0, 4], [1, 4], [2, 4], [3, 4], [0, 1], [0, 2], [1, 3]] };
  /* mū tōrere: otto punte in cerchio (0…7, in senso orario da in alto a destra) e il centro (8) */
  var MT = (function () {
    var punti = [], linee = [], k;
    for (k = 0; k < 8; k++) { punti.push([2 + 2 * Math.sin((k + 0.5) * Math.PI / 4), 2 - 2 * Math.cos((k + 0.5) * Math.PI / 4)]); linee.push([k, (k + 1) % 8]); linee.push([k, 8]); }
    punti.push([2, 2]);
    return { punti: punti, linee: linee };
  })();
  /* coyote: griglia 5 × 5 con le sole due diagonali lunghe */
  var CY = (function () {
    var g = griglia(5, 5, false), linee = g.linee.slice(), k;
    for (k = 0; k < 4; k++) { linee.push([k * 6, (k + 1) * 6]); linee.push([k * 4 + 4, k * 4 + 8]); }
    return { punti: g.punti, linee: linee };
  })();
  /* kaooa: stella a cinque punte. 0…4 le punte (in senso orario da quella in alto), 5…9 gli incroci; ogni linea della stella tocca quattro punti */
  var STELLA = (function () {
    var punti = [], linee = [], S = [], k, r = 3 * Math.sin(Math.PI / 10) / Math.sin(3 * Math.PI / 10);
    for (k = 0; k < 5; k++) punti.push([3 + 3 * Math.sin(k * 2 * Math.PI / 5), 3.15 - 3 * Math.cos(k * 2 * Math.PI / 5)]);
    for (k = 0; k < 5; k++) punti.push([3 + r * Math.sin((k + 0.5) * 2 * Math.PI / 5), 3.15 - r * Math.cos((k + 0.5) * 2 * Math.PI / 5)]);
    for (k = 0; k < 10; k++) S.push([]);
    for (k = 0; k < 5; k++) {
      var f = [k, 5 + k, 5 + (k + 1) % 5, (k + 2) % 5];
      linee.push([f[0], f[1]], [f[1], f[2]], [f[2], f[3]]);
      S[f[0]].push([f[1], f[2]]); S[f[1]].push([f[2], f[3]]); S[f[3]].push([f[2], f[1]]); S[f[2]].push([f[1], f[0]]);
    }
    return { punti: punti, linee: linee, salti: S };
  })();
  /* lau kata kati: due triangoli uniti per la punta (il punto 0); in ognuno tre file di tre punti */
  var LKK = (function () {
    var punti = [[3, 3]], linee = [], inizio = [-1], v, k, j;
    for (v = -1; v <= 1; v += 2) for (k = 1; k <= 3; k++) {
      var base = punti.length;
      punti.push([3 - k, 3 + v * k], [3, 3 + v * k], [3 + k, 3 + v * k]); inizio.push(v > 0 ? 0 : 1, v > 0 ? 0 : 1, v > 0 ? 0 : 1);
      linee.push([base, base + 1], [base + 1, base + 2]);
      for (j = 0; j < 3; j++) linee.push([k === 1 ? 0 : base - 3 + j, base + j]);
    }
    return { punti: punti, linee: linee, inizio: inizio };
  })();
  /* croce di 33 buche del solitario: solo linee dritte */
  var CROCE33 = (function () {
    var punti = [], linee = [], per = {}, x, y;
    for (y = 0; y < 7; y++) for (x = 0; x < 7; x++) if ((x >= 2 && x <= 4) || (y >= 2 && y <= 4)) { per[x + ',' + y] = punti.length; punti.push([x, y]); }
    punti.forEach(function (p, i) { [[1, 0], [0, 1]].forEach(function (d) { var j = per[(p[0] + d[0]) + ',' + (p[1] + d[1])]; if (j != null) linee.push([i, j]); }); });
    return { punti: punti, linee: linee, centro: per['3,3'] };
  })();
  var G5 = griglia(5, 5, false), DODICI = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14];   // dodici pedine contro una: due file intere e i due estremi della fila di mezzo

  /* ---------- FILA ---------- */
  definisci('tris', fila({ punti: griglia(3, 3, false).punti, linee: [], mano: [5, 4], pezzi: 5, togli: false, fermi: true, centro: 4,
    file: [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], tavola: { tipo: 'caselle', colonne: 3, righe: 3, speciali: {}, lati: ['chiaro', 'scuro'], segni: true } }));
  definisci('tapatan', fila({ punti: Q.punti, linee: Q.linee, pezzi: 3, togli: false, centro: 4, limite: 60,
    file: [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]] }));
  definisci('shisima', fila({ punti: SH.punti, linee: SH.linee, file: SH.file, pezzi: 3, togli: false, centro: 8, limite: 60, inizio: [[3, 4, 5], [7, 0, 1]] }));   // chi comincia sta in basso
  definisci('picaria', fila({ punti: PIC.punti, linee: PIC.linee, file: PIC.file, pezzi: 3, togli: false, centro: 4, dopo: [4], limite: 60 }));
  definisci('achi', fila({ punti: M6.punti, linee: M6.linee, file: M6.file, pezzi: 6, togli: true, limite: 80 }));
  definisci('mulino', fila({ punti: M9.punti, linee: M9.linee, file: M9.file, pezzi: 9, togli: true, volo: true, limite: 80 }));
  definisci('morabaraba', fila({ punti: M12.punti, linee: M12.linee, file: M12.file, pezzi: 12, togli: true, volo: true, limite: 80 }));
  definisci('ponghauki', fila({ punti: PHK.punti, linee: PHK.linee, file: [], pezzi: 2, togli: false, limite: 40, inizio: [[2, 3], [0, 1]] }));
  definisci('mutorere', fila({ punti: MT.punti, linee: MT.linee, file: [], pezzi: 4, togli: false, centro: 8, guardia: true, limite: 60, inizio: [[2, 3, 4, 5], [6, 7, 0, 1]] }));
  definisci('gomoku', cinque({ lato: 15 }));
  /* ---------- SEMINA ---------- */
  definisci('oware', semina({ tipo: 'oware', lato: 6, semi: 4 }));
  definisci('toguz', semina({ tipo: 'toguz', lato: 9, semi: 9 }));
  definisci('kalah', semina({ tipo: 'kalah', lato: 6, semi: 4 }));
  definisci('sungka', semina({ tipo: 'sungka', lato: 7, semi: 7, limite: 400 }));
  /* ---------- CACCIA ---------- */
  /* 13 oche (Murray 1951): la volpe sceglie da dove partire. Con tre oche sole la volpe non si può più chiudere: lì la partita è decisa */
  definisci('volpe', caccia({ punti: CROCE.punti, linee: CROCE.linee, prese: 10, piuSalti: true, sceglie: true,
    predatori: [], prede: CROCE.punti.map(function (p, i) { return p[1] >= 4 ? i : -1; }).filter(function (i) { return i >= 0; }) }));
  definisci('baghchal', caccia({ punti: A5.punti, linee: A5.linee, prese: 5, piuSalti: false, primo: 0, predatori: [0, 4, 20, 24], daMettere: 20 }));
  definisci('adugo', caccia({ punti: ADUGO.punti, linee: ADUGO.linee, prese: 5, piuSalti: true, primo: 1, predatori: [12], prede: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14] }));
  /* la lepre di Alfonso X: comincia lei; vince quando le pedine restano in nove (lo dice il libro) */
  definisci('lepre', caccia({ punti: A5.punti, linee: A5.linee, prese: 3, piuSalti: true, primo: 1, predatori: [12], prede: DODICI }));
  definisci('coyote', caccia({ punti: CY.punti, linee: CY.linee, prese: 'poche', piuSalti: true, obbligo: true, primo: 1, predatori: [12], prede: DODICI }));
  definisci('kaooa', caccia({ punti: STELLA.punti, linee: STELLA.linee, salti: STELLA.salti, prese: 'poche', piuSalti: false, sceglie: true, primo: 0, predatori: [], prede: [], daMettere: 7 }));
  /* ---------- SALTO ---------- */
  /* chi comincia (0) sta in basso: due file intere e le due caselle a destra della fila di mezzo; il centro resta vuoto */
  definisci('alquerque', salto({ punti: A5.punti, linee: A5.linee, inizio: A5.punti.map(function (p, i) { return i < 10 || i === 10 || i === 11 ? 1 : i === 12 ? -1 : 0; }) }));
  definisci('laukatakati', salto({ punti: LKK.punti, linee: LKK.linee, inizio: LKK.inizio, piuSalti: false }));
  definisci('yote', salto({ punti: G5.punti, linee: G5.linee, inizio: G5.punti.map(function () { return -1; }), mano: 12, bonus: true, piuSalti: false, limite: 80,
    tavola: { tipo: 'caselle', colonne: 5, righe: 5, speciali: {}, lati: ['chiaro', 'scuro'] } }));
  definisci('konane', konane({ lato: 10 }));
  /* ---------- DAMA ---------- */
  definisci('damainglese', dama({ diagonale: true, passi: [[-1, -1], [1, -1]], lati: ['scuro', 'chiaro'], pezzi: 12,
    inizio: function () { var c = [], k, y; for (k = 0; k < 64; k++) { y = k >> 3; c.push((k % 8 + y) % 2 === 1 && y !== 3 && y !== 4 ? (y > 4 ? 0 : 1) : -1); } return c; } }));
  definisci('damaturca', dama({ diagonale: false, passi: [[0, -1], [-1, 0], [1, 0]], lunga: true, tante: true, inCorsa: true, senzaRitorno: true, pezzi: 16,
    inizio: function () { var c = [], k, y; for (k = 0; k < 64; k++) { y = k >> 3; c.push(y === 5 || y === 6 ? 0 : y === 1 || y === 2 ? 1 : -1); } return c; } }));
  /* ---------- TENAGLIA ---------- */
  definisci('tablut', tenaglia({ lato: 9 }));
  /* hnefatafl di Fetlar, 11 × 11: gli attaccanti in quattro gruppi di sei (cinque sul bordo e uno davanti), i dodici difensori a rombo attorno al re */
  definisci('hnefatafl', tenaglia({ lato: 11, angoli: true, limite: 120, inizio: (function () {
    var att = [], dif = [[5, 3], [4, 4], [5, 4], [6, 4], [3, 5], [4, 5], [6, 5], [7, 5], [4, 6], [5, 6], [6, 6], [5, 7]], k;
    for (k = 3; k <= 7; k++) att.push([k, 0], [k, 10], [0, k], [10, k]);
    att.push([5, 1], [5, 9], [1, 5], [9, 5]);
    return [att, dif];
  })() }));
  /* ---------- CORSA ---------- */
  definisci('ur', corsa({ pezzi: 7 }));
  definisci('oca', oca());
  /* ---------- ROMPICAPO ---------- */
  definisci('solitario', solitario({ punti: CROCE33.punti, linee: CROCE33.linee, vuoto: CROCE33.centro }));

  /* ================= l'avversario automatico ================= */
  /* livello 1 facile (sbaglia spesso), 2 medio, 3 difficile. «caso» è una funzione che dà numeri fra 0 e 1 (per partite ripetibili nelle prove). */
  var VITTORIA = 100000;
  /* le catture per prime (e, dove il gioco lo sa dire con «peso», le più ricche): così la ricerca scarta prima i rami inutili */
  function ordina(m, g, s) {
    if (g && g.peso) return m.map(function (x) { return [g.peso(s, x), x]; }).sort(function (a, b) { return b[0] - a[0]; }).map(function (x) { return x[1]; });
    return m.slice().sort(function (a, b) { return (b.p != null || b.togli ? 1 : 0) - (a.p != null || a.togli ? 1 : 0); });
  }
  /* in fondo alla ricerca, nei giochi che lo chiedono («quiete»): si guardano ancora le sole catture, per non fermarsi a metà di uno scambio */
  function calma(g, s, alfa, beta, chi, conto, giri) {
    var e = g.esito(s);
    if (e) return e.vince === null ? 0 : e.vince === chi ? VITTORIA : -VITTORIA;
    var v = g.valuta(s, chi), i, w, m;
    if (giri <= 0 || conto.n <= 0) return v;
    m = ordina(g.mosse(s).filter(function (x) { return x.p != null; }), g, s);
    if (s.t === chi) {
      if (v >= beta) return v; if (v > alfa) alfa = v;
      for (i = 0; i < m.length; i++) { conto.n--; w = calma(g, g.applica(s, m[i]), alfa, beta, chi, conto, giri - 1); if (w > v) v = w; if (v > alfa) alfa = v; if (alfa >= beta) break; }
    } else {
      if (v <= alfa) return v; if (v < beta) beta = v;
      for (i = 0; i < m.length; i++) { conto.n--; w = calma(g, g.applica(s, m[i]), alfa, beta, chi, conto, giri - 1); if (w < v) v = w; if (v < beta) beta = v; if (alfa >= beta) break; }
    }
    return v;
  }
  function cerca(g, s, fondo, alfa, beta, chi, conto) {
    var e = g.esito(s);
    if (e) return e.vince === null ? 0 : e.vince === chi ? VITTORIA + fondo : -VITTORIA - fondo;
    if (fondo <= 0 || conto.n <= 0) return g.quiete && conto.n > 0 ? calma(g, s, alfa, beta, chi, conto, 5) : g.valuta(s, chi);
    var m = ordina(g.candidate ? g.candidate(s) : g.mosse(s), g, s), i, v, meglio;
    if (s.t === chi) {
      meglio = -Infinity;
      for (i = 0; i < m.length; i++) { conto.n--; v = cerca(g, g.applica(s, m[i]), fondo - 1, alfa, beta, chi, conto); if (v > meglio) meglio = v; if (meglio > alfa) alfa = meglio; if (alfa >= beta) break; }
    } else {
      meglio = Infinity;
      for (i = 0; i < m.length; i++) { conto.n--; v = cerca(g, g.applica(s, m[i]), fondo - 1, alfa, beta, chi, conto); if (v < meglio) meglio = v; if (meglio < beta) beta = meglio; if (alfa >= beta) break; }
    }
    return meglio;
  }
  /* giochi con i dadi: si guarda una mossa avanti e la media dei tiri dell'altro */
  function scegliCorsa(g, s, livello, caso) {
    var m = g.mosse(s), chi = s.t;
    if (m.length === 1) return m[0];
    if (livello === 1 && caso() < 0.5) return m[Math.floor(caso() * m.length)];
    var meglio = null, quanto = -Infinity;
    m.forEach(function (x) {
      var dopo = g.applica(s, x), v = g.valuta(dopo, chi) + (x.p != null ? x.p : 0) + (dopo.t === chi ? 3 : 0) + caso() * 0.01;
      if (livello === 3 && dopo.t !== chi && !g.esito(dopo)) {   // quanto rischio di essere catturato al prossimo tiro
        var rischio = 0;
        g.probabilita.forEach(function (pr, d) {
          if (!d) return;
          var peggio = 0; g.mosse(g.applica(dopo, { tira: true, dado: d })).forEach(function (r) { if (r.p != null && r.p > peggio) peggio = r.p; });
          rischio += pr * peggio;
        });
        v -= rischio;
      }
      if (v > quanto) { quanto = v; meglio = x; }
    });
    return meglio;
  }
  function scegli(g, s, livello, caso, nodi) {
    caso = caso || Math.random;
    var m = g.mosse(s), chi = s.t;
    if (!m.length) return null;
    if (m.length === 1) return m[0];
    if (g.dadi) return scegliCorsa(g, s, livello, caso);
    if (livello === 1 && caso() < 0.45) return m[Math.floor(caso() * m.length)];
    if (g.candidate) m = g.candidate(s);
    var conto = { n: nodi || (g.nodi ? g.nodi[livello] : livello === 3 ? 60000 : livello === 2 ? 6000 : 400) }, fondoMax = livello === 3 ? 12 : livello === 2 ? 3 : 1, fondo, migliori = [m[0]];
    m = ordina(m, g, s);
    for (fondo = 1; fondo <= fondoMax && conto.n > 0; fondo++) {
      var quanto = -Infinity, questi = [], i, v, finito = true;
      for (i = 0; i < m.length; i++) {
        if (conto.n <= 0) { finito = false; break; }
        conto.n--;
        v = cerca(g, g.applica(s, m[i]), fondo - 1, -Infinity, Infinity, chi, conto);
        if (v > quanto + 1e-9) { quanto = v; questi = [m[i]]; } else if (Math.abs(v - quanto) <= 1e-9) questi.push(m[i]);
      }
      if (finito || fondo === 1) migliori = questi;   // una ricerca interrotta a metà non vale più di quella finita prima
      if (quanto >= VITTORIA) break;
    }
    return migliori[Math.floor(caso() * migliori.length)];
  }

  /* generatore di numeri a caso ripetibile (stesso seme, stessa partita) */
  function caso(seme) {
    var a = (Number(seme) >>> 0) || 1;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  return { giochi: GIOCHI, ordine: ORDINE, definisci: definisci, scegli: scegli, caso: caso, griglia: griglia, vicinanze: vicinanze, salti: salti, conta: conta, terne: terne };
})();
if (typeof module !== 'undefined') module.exports = Motore;
