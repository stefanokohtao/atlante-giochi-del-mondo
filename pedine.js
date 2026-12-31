/* Pedine, colori e tavolieri a scelta: tutto disegnato dal codice di questo atlante, nessuna immagine presa da altri.
   Pedine.TEMI      i tavolieri (legno, lavagna, sabbia, pietra, stoffa, carta, notte): colori e trama
   Pedine.SERIE     le pedine (dischi, sassi, vetro, conchiglie e semi, bottoni, tappi, sole e luna, animali)
   Pedine.COLORI    le coppie di colori dei due giocatori
   Pedine.pedina(x, y, r, tipo, aspetto, come)   tipo: 'chiaro' | 'scuro' | 'predatore' | 're';  come: { dama, animale }
   Pedine.figura(x, y, lato, pezzo, giocatore, aspetto)   i sei pezzi degli scacchi (0 pedone … 5 re)
   I nomi (TEMI[x].nome, SERIE[x], COLORI[x].nome) sono in italiano e passano dalla traduzione di partite.js. */
var Pedine = (function () {
  'use strict';
  function n(v) { return Math.round(v * 10) / 10; }
  /* numeri «a caso» sempre uguali: semi, granelli e stelle cadono ogni volta nello stesso modo */
  function sparso(k) { var x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  var TEMI = {
    legno: { nome: 'Legno', fondo: '#c99a5d', trama: '#b78548', bordo: '#7a4c22', linea: '#5e3a18', incavo: '#a37238', casa: '#e6c692', casaScura: '#9c6c3c', numero: '#3a2410', anello: '#fff7c9', rosa: '#8a3d2a' },
    lavagna: { nome: 'Lavagna', fondo: '#27312f', trama: '#3a4743', bordo: '#8a6a3c', linea: '#ece8da', incavo: '#19211f', casa: '#55645f', casaScura: '#1d2624', numero: '#f3f0e8', anello: '#ffe85a', rosa: '#ffe85a', scura: true },
    sabbia: { nome: 'Sabbia', fondo: '#e6cf9f', trama: '#cfb47c', bordo: '#b4925a', linea: '#8b6b3c', incavo: '#cdb07a', casa: '#f3e4bf', casaScura: '#c2a266', numero: '#5a4322', anello: '#6b3a12', rosa: '#a0522d' },
    pietra: { nome: 'Pietra', fondo: '#a9aaa4', trama: '#8f918a', bordo: '#5f615c', linea: '#3d3f3b', incavo: '#8b8d86', casa: '#cdcec8', casaScura: '#787a74', numero: '#262725', anello: '#fff7c9', rosa: '#6b4a3a' },
    stoffa: { nome: 'Stoffa', fondo: '#8f2f3a', trama: '#a8424d', bordo: '#e3c16a', linea: '#f0dca0', incavo: '#6f1f2a', casa: '#b9505b', casaScura: '#671a25', numero: '#f6e7b8', anello: '#ffffff', rosa: '#f0dca0', scura: true },
    carta: { nome: 'Carta e inchiostro', fondo: '#f7f1df', trama: '#e2d6b6', bordo: '#3c3a36', linea: '#2f2d2a', incavo: '#e6dcc0', casa: '#fcf9ee', casaScura: '#cdc09d', numero: '#2f2d2a', anello: '#b3261e', rosa: '#b3261e' },
    notte: { nome: 'Notte', fondo: '#1c2647', trama: '#2b3a70', bordo: '#d9b44a', linea: '#e8cd7a', incavo: '#131a33', casa: '#40528e', casaScura: '#131b37', numero: '#f4e3a6', anello: '#ffffff', rosa: '#e8cd7a', scura: true }
  };
  var SERIE = { dischi: 'Dischi', sassi: 'Sassi', vetro: 'Vetro', conchiglie: 'Conchiglie e semi', bottoni: 'Bottoni', tappi: 'Tappi', cielo: 'Sole e luna', animali: 'Animali' };
  var COLORI = {
    classico: { nome: 'Avorio ed ebano', chiaro: '#f6edd6', chiaroB: '#8f7c58', scuro: '#2e2824', scuroB: '#0d0b0a', forte: '#c8452e', forteB: '#6e1f12' },
    mare: { nome: 'Giallo e blu', chiaro: '#ffd84d', chiaroB: '#8f7010', scuro: '#27518f', scuroB: '#0f2548', forte: '#d9482b', forteB: '#6e1f12' },
    bosco: { nome: 'Corallo e verde', chiaro: '#f8a08a', chiaroB: '#9c4a36', scuro: '#1f5b43', scuroB: '#0b2a1e', forte: '#6b3fa0', forteB: '#33195a' },
    cielo: { nome: 'Azzurro e bordeaux', chiaro: '#a6dcf0', chiaroB: '#3f7f99', scuro: '#7d1f39', scuroB: '#3a0b18', forte: '#e8a020', forteB: '#7a4f08' },
    neve: { nome: 'Bianco e rosso', chiaro: '#fdfdf8', chiaroB: '#8a8a80', scuro: '#b9321f', scuroB: '#57140a', forte: '#253a66', forteB: '#0e1830' }
  };
  /* stampa in bianco e nero: sempre dischi semplici */
  var BN = { tema: { fondo: '#ffffff', trama: '#ffffff', bordo: '#000000', linea: '#000000', incavo: '#ffffff', casa: '#ffffff', casaScura: '#bbbbbb', numero: '#000000', anello: '#000000', rosa: '#000000' },
    colori: { chiaro: '#ffffff', chiaroB: '#000000', scuro: '#555555', scuroB: '#000000', forte: '#999999', forteB: '#000000' }, serie: 'dischi', stampa: true };
  var ORO = '#f2c94c', ORO_B = '#7a4c22';
  /* nei giochi di caccia gli animali sono quelli che dicono le fonti: [prede, predatore]. Dove le fonti non danno un nome alle prede, restano pedine semplici */
  var ANIMALI = { volpe: ['oca', 'volpe'], baghchal: ['capra', 'tigre'], adugo: ['cane', 'giaguaro'], lepre: [null, 'lepre'], coyote: [null, 'coyote'], kaooa: [null, 'tigre'] };

  function ell(x, y, rx, ry, pieno, altro) { return '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(rx) + '" ry="' + n(ry) + '" fill="' + pieno + '"' + (altro || '') + '/>'; }
  function orlato(orlo, sw) { return ' stroke="' + orlo + '" stroke-width="' + (sw || 1.6) + '"'; }
  function ombra(x, y, r) { return ell(x, y + r * 0.13, r, r * 0.97, '#000', ' opacity=".28"'); }

  /* ---------- il corpo della pedina, serie per serie ---------- */
  function corpo(x, y, r, pieno, orlo, scura, serie) {
    var s = '', k, a;
    if (serie === 'sassi') {
      return ombra(x, y, r) + ell(x, y, r, r * 0.9, pieno, orlato(orlo, 1.2)) +
        ell(x - r * 0.3, y - r * 0.36, r * 0.36, r * 0.17, '#fff', ' opacity="' + (scura ? '.3' : '.7') + '" transform="rotate(-28 ' + n(x - r * 0.3) + ' ' + n(y - r * 0.36) + ')"') +
        ell(x + r * 0.28, y + r * 0.42, r * 0.3, r * 0.1, '#fff', ' opacity="' + (scura ? '.1' : '.3') + '" transform="rotate(-24 ' + n(x + r * 0.28) + ' ' + n(y + r * 0.42) + ')"');
    }
    if (serie === 'vetro') {
      return ell(x, y + r * 0.13, r, r * 0.97, '#000', ' opacity=".18"') + ell(x, y, r, r, pieno, orlato(orlo, 1.2) + ' fill-opacity=".86"') +
        ell(x, y + r * 0.06, r * 0.72, r * 0.72, '#fff', ' opacity=".16"') +
        '<path d="M' + n(x - r * 0.62) + ' ' + n(y + r * 0.42) + ' A' + n(r * 0.76) + ' ' + n(r * 0.76) + ' 0 0 0 ' + n(x + r * 0.62) + ' ' + n(y + r * 0.42) + '" fill="none" stroke="#fff" stroke-width="' + n(r * 0.1) + '" stroke-linecap="round" opacity=".38"/>' +
        ell(x - r * 0.34, y - r * 0.38, r * 0.2, r * 0.2, '#fff', ' opacity=".85"');
    }
    if (serie === 'conchiglie') {
      if (!scura) {   // conchiglia: la fessura con i dentini
        s = ombra(x, y, r * 0.9) + ell(x, y, r * 0.76, r, pieno, orlato(orlo, 1.4)) +
          '<path d="M' + n(x) + ' ' + n(y - r * 0.72) + ' Q' + n(x + r * 0.16) + ' ' + n(y) + ' ' + n(x) + ' ' + n(y + r * 0.72) + '" fill="none" stroke="' + orlo + '" stroke-width="' + n(r * 0.11) + '" stroke-linecap="round"/>';
        for (k = -2; k <= 2; k++) s += '<path d="M' + n(x - r * 0.2) + ' ' + n(y + k * r * 0.24) + ' H' + n(x + r * 0.26) + '" stroke="' + orlo + '" stroke-width="1" opacity=".7"/>';
        return s + ell(x - r * 0.36, y - r * 0.4, r * 0.14, r * 0.26, '#fff', ' opacity=".6"');
      }
      return ombra(x, y, r * 0.92) + ell(x, y, r * 0.8, r, pieno, orlato(orlo, 1.4) + ' transform="rotate(18 ' + n(x) + ' ' + n(y) + ')"') +   // seme
        ell(x + r * 0.1, y - r * 0.6, r * 0.16, r * 0.1, '#e9dfc4', ' opacity=".9"') + ell(x - r * 0.3, y - r * 0.2, r * 0.12, r * 0.4, '#fff', ' opacity=".2" transform="rotate(18 ' + n(x) + ' ' + n(y) + ')"');
    }
    if (serie === 'bottoni') {
      s = ombra(x, y, r) + ell(x, y, r, r, pieno, orlato(orlo)) + ell(x, y, r * 0.72, r * 0.72, 'none', orlato(orlo, 1.3) + ' opacity=".7"');
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { s += ell(x + p[0] * r * 0.22, y + p[1] * r * 0.22, r * 0.1, r * 0.1, orlo); });
      return s + ell(x - r * 0.34, y - r * 0.5, r * 0.3, r * 0.1, '#fff', ' opacity="' + (scura ? '.18' : '.5') + '"');
    }
    if (serie === 'tappi') {
      s = 'M';
      for (k = 0; k < 36; k++) { a = k * Math.PI / 18; s += (k ? ' L' : '') + n(x + (k % 2 ? r * 0.9 : r) * Math.cos(a)) + ' ' + n(y + (k % 2 ? r * 0.9 : r) * Math.sin(a)); }
      return ombra(x, y, r) + '<path d="' + s + ' Z" fill="' + pieno + '"' + orlato(orlo, 1.3) + ' stroke-linejoin="round"/>' + ell(x, y, r * 0.68, r * 0.68, '#fff', ' opacity="' + (scura ? '.1' : '.35') + '"') +
        ell(x, y, r * 0.68, r * 0.68, 'none', orlato(orlo, 1) + ' opacity=".6"');
    }
    if (serie === 'cielo') {
      if (!scura) {   // sole
        s = ombra(x, y, r);
        for (k = 0; k < 8; k++) { a = k * Math.PI / 4; s += '<path d="M' + n(x + r * 0.62 * Math.cos(a - 0.3)) + ' ' + n(y + r * 0.62 * Math.sin(a - 0.3)) + ' L' + n(x + r * 1.02 * Math.cos(a)) + ' ' + n(y + r * 1.02 * Math.sin(a)) + ' L' + n(x + r * 0.62 * Math.cos(a + 0.3)) + ' ' + n(y + r * 0.62 * Math.sin(a + 0.3)) + ' Z" fill="' + pieno + '"' + orlato(orlo, 1.2) + ' stroke-linejoin="round"/>'; }
        return s + ell(x, y, r * 0.68, r * 0.68, pieno, orlato(orlo, 1.4)) + ell(x - r * 0.22, y - r * 0.1, r * 0.07, r * 0.09, orlo) + ell(x + r * 0.22, y - r * 0.1, r * 0.07, r * 0.09, orlo) +
          '<path d="M' + n(x - r * 0.26) + ' ' + n(y + r * 0.16) + ' Q' + n(x) + ' ' + n(y + r * 0.44) + ' ' + n(x + r * 0.26) + ' ' + n(y + r * 0.16) + '" fill="none" stroke="' + orlo + '" stroke-width="' + n(r * 0.08) + '" stroke-linecap="round"/>';
      }
      return ombra(x, y, r) + ell(x, y, r, r, pieno, orlato(orlo)) +   // luna
        '<path d="M' + n(x + r * 0.16) + ' ' + n(y - r * 0.62) + ' A' + n(r * 0.64) + ' ' + n(r * 0.64) + ' 0 1 0 ' + n(x + r * 0.16) + ' ' + n(y + r * 0.62) + ' A' + n(r * 0.86) + ' ' + n(r * 0.86) + ' 0 0 1 ' + n(x + r * 0.16) + ' ' + n(y - r * 0.62) + ' Z" fill="#f7efc9" stroke="#b9a55c" stroke-width="1"/>' +
        ell(x + r * 0.46, y - r * 0.22, r * 0.07, r * 0.07, '#f7efc9') + ell(x + r * 0.56, y + r * 0.26, r * 0.05, r * 0.05, '#f7efc9');
    }
    /* dischi di legno dipinto */
    return ombra(x, y, r) + ell(x, y, r, r, pieno, orlato(orlo)) + ell(x, y, r * 0.66, r * 0.66, 'none', orlato(orlo, 1.2) + ' opacity=".45"') +
      ell(x - r * 0.3, y - r * 0.32, r * 0.28, r * 0.28, '#fff', ' opacity="' + (scura ? '.18' : '.5') + '"');
  }

  /* ---------- i musi degli animali: una testa, le orecchie, gli occhi, il naso ---------- */
  var MUSI = {
    volpe: { pelo: '#e2752b', orecchie: 'punta', muso: '#fff6e6', dentro: '#3a2418' },
    coyote: { pelo: '#a38e72', orecchie: 'punta', muso: '#ece2cf', dentro: '#5a4632' },
    gatto: { pelo: '#8d8f99', orecchie: 'punta', muso: '#e7e7ea', dentro: '#f2a7a7', baffi: true },
    tigre: { pelo: '#f29a2e', orecchie: 'tonde', muso: '#fff6e6', dentro: '#3a2418', strisce: true },
    giaguaro: { pelo: '#e9b83f', orecchie: 'tonde', muso: '#fff6e6', dentro: '#3a2418', macchie: true },
    lepre: { pelo: '#b89f80', orecchie: 'lunghe', muso: '#f3ead9', dentro: '#f2b8b0' },
    cane: { pelo: '#a8713f', orecchie: 'pendenti', muso: '#ecd9bd', dentro: '#5e3b1c' },
    capra: { pelo: '#ebe5d6', orecchie: 'pendenti', muso: '#fbf8ef', dentro: '#b9ad94', corna: true },
    oca: { pelo: '#ffffff', orecchie: '', muso: '', dentro: '', becco: true }
  };
  function muso(x, y, r, quale) {
    var m = MUSI[quale], s = '', nero = '#231a14', orlo = ' stroke="' + nero + '" stroke-width="1.1" stroke-linejoin="round"', k;
    function due(f) { return f(-1) + f(1); }
    if (m.orecchie === 'punta') s += due(function (v) { return '<path d="M' + n(x + v * r * 0.74) + ' ' + n(y - r * 0.12) + ' L' + n(x + v * r * 0.66) + ' ' + n(y - r * 0.98) + ' L' + n(x + v * r * 0.16) + ' ' + n(y - r * 0.58) + ' Z" fill="' + m.pelo + '"' + orlo + '/>' +
      '<path d="M' + n(x + v * r * 0.62) + ' ' + n(y - r * 0.3) + ' L' + n(x + v * r * 0.6) + ' ' + n(y - r * 0.76) + ' L' + n(x + v * r * 0.34) + ' ' + n(y - r * 0.52) + ' Z" fill="' + m.dentro + '"/>'; });
    if (m.orecchie === 'tonde') s += due(function (v) { return ell(x + v * r * 0.56, y - r * 0.56, r * 0.27, r * 0.27, m.pelo, orlo) + ell(x + v * r * 0.56, y - r * 0.54, r * 0.13, r * 0.13, m.dentro); });
    if (m.orecchie === 'lunghe') s += due(function (v) { return ell(x + v * r * 0.3, y - r * 0.82, r * 0.17, r * 0.46, m.pelo, orlo + ' transform="rotate(' + (v * 10) + ' ' + n(x + v * r * 0.3) + ' ' + n(y - r * 0.4) + ')"') +
      ell(x + v * r * 0.3, y - r * 0.82, r * 0.07, r * 0.32, m.dentro, ' transform="rotate(' + (v * 10) + ' ' + n(x + v * r * 0.3) + ' ' + n(y - r * 0.4) + ')"'); });
    if (m.corna) s += due(function (v) { return '<path d="M' + n(x + v * r * 0.22) + ' ' + n(y - r * 0.5) + ' Q' + n(x + v * r * 0.3) + ' ' + n(y - r * 1.02) + ' ' + n(x + v * r * 0.66) + ' ' + n(y - r * 0.9) + '" fill="none" stroke="#8a7a5c" stroke-width="' + n(r * 0.14) + '" stroke-linecap="round"/>'; });
    s += ell(x, y + r * 0.08, r * 0.76, r * 0.72, m.pelo, orlo);
    if (m.orecchie === 'pendenti') s += due(function (v) { return ell(x + v * r * 0.74, y + r * 0.02, r * 0.19, r * 0.4, m.dentro, orlo + ' transform="rotate(' + (v * -14) + ' ' + n(x + v * r * 0.74) + ' ' + n(y - r * 0.3) + ')"'); });
    if (m.strisce) for (k = -1; k <= 1; k++) s += '<path d="M' + n(x + k * r * 0.2) + ' ' + n(y - r * 0.6) + ' L' + n(x + k * r * 0.14) + ' ' + n(y - r * 0.3) + '" stroke="' + nero + '" stroke-width="' + n(r * 0.09) + '" stroke-linecap="round"/>' +
      (k ? '<path d="M' + n(x + k * r * 0.74) + ' ' + n(y + r * 0.02) + ' L' + n(x + k * r * 0.5) + ' ' + n(y + r * 0.1) + ' M' + n(x + k * r * 0.7) + ' ' + n(y + r * 0.3) + ' L' + n(x + k * r * 0.5) + ' ' + n(y + r * 0.32) + '" stroke="' + nero + '" stroke-width="' + n(r * 0.08) + '" stroke-linecap="round"/>' : '');
    if (m.macchie) [[-0.44, -0.3], [0.44, -0.3], [0, -0.48], [-0.6, 0.12], [0.6, 0.12]].forEach(function (p) { s += ell(x + p[0] * r, y + p[1] * r, r * 0.1, r * 0.08, 'none', ' stroke="' + nero + '" stroke-width="' + n(r * 0.06) + '"'); });
    if (m.becco) return s + ell(x - r * 0.26, y - r * 0.08, r * 0.08, r * 0.1, nero) + ell(x + r * 0.26, y - r * 0.08, r * 0.08, r * 0.1, nero) +
      '<path d="M' + n(x - r * 0.3) + ' ' + n(y + r * 0.2) + ' Q' + n(x) + ' ' + n(y + r * 0.04) + ' ' + n(x + r * 0.3) + ' ' + n(y + r * 0.2) + ' Q' + n(x) + ' ' + n(y + r * 0.74) + ' ' + n(x - r * 0.3) + ' ' + n(y + r * 0.2) + ' Z" fill="#f0902a"' + orlo + '/>';
    s += ell(x, y + r * 0.4, r * 0.4, r * 0.3, m.muso) + ell(x - r * 0.3, y - r * 0.04, r * 0.08, r * 0.1, nero) + ell(x + r * 0.3, y - r * 0.04, r * 0.08, r * 0.1, nero) +
      '<path d="M' + n(x - r * 0.12) + ' ' + n(y + r * 0.24) + ' H' + n(x + r * 0.12) + ' L' + n(x) + ' ' + n(y + r * 0.38) + ' Z" fill="' + nero + '"/>' +
      '<path d="M' + n(x) + ' ' + n(y + r * 0.38) + ' V' + n(y + r * 0.5) + ' M' + n(x - r * 0.16) + ' ' + n(y + r * 0.56) + ' Q' + n(x) + ' ' + n(y + r * 0.64) + ' ' + n(x + r * 0.16) + ' ' + n(y + r * 0.56) + '" fill="none" stroke="' + nero + '" stroke-width="' + n(r * 0.05) + '" stroke-linecap="round"/>';
    if (m.baffi) s += due(function (v) { return '<path d="M' + n(x + v * r * 0.26) + ' ' + n(y + r * 0.4) + ' L' + n(x + v * r * 0.7) + ' ' + n(y + r * 0.32) + ' M' + n(x + v * r * 0.26) + ' ' + n(y + r * 0.47) + ' L' + n(x + v * r * 0.7) + ' ' + n(y + r * 0.52) + '" stroke="' + nero + '" stroke-width=".8"/>'; });
    if (m.corna) s += '<path d="M' + n(x - r * 0.12) + ' ' + n(y + r * 0.7) + ' L' + n(x) + ' ' + n(y + r * 1.0) + ' L' + n(x + r * 0.12) + ' ' + n(y + r * 0.7) + ' Z" fill="' + m.pelo + '"' + orlo + '/>';
    return s;
  }
  function corona(x, y, r) {
    return '<path d="M' + n(x - r * 0.46) + ' ' + n(y + r * 0.26) + ' L' + n(x - r * 0.54) + ' ' + n(y - r * 0.3) + ' L' + n(x - r * 0.24) + ' ' + n(y - r * 0.04) + ' L' + n(x) + ' ' + n(y - r * 0.46) + ' L' + n(x + r * 0.24) + ' ' + n(y - r * 0.04) + ' L' + n(x + r * 0.54) + ' ' + n(y - r * 0.3) + ' L' + n(x + r * 0.46) + ' ' + n(y + r * 0.26) + ' Z" fill="' + ORO + '" stroke="' + ORO_B + '" stroke-width="1.3" stroke-linejoin="round"/>';
  }

  /* ---------- una pedina ---------- */
  function pedina(x, y, r, tipo, a, come) {
    a = a || BN; come = come || {};
    var c = a.colori, scura = tipo === 'scuro', pieno = scura ? c.scuro : tipo === 'predatore' ? c.forte : c.chiaro, orlo = scura ? c.scuroB : tipo === 'predatore' ? c.forteB : c.chiaroB;
    var serie = a.serie, s = '', quale = serie === 'animali' ? (come.animale !== undefined ? come.animale : scura ? 'cane' : 'gatto') : null;
    if (a.tema && a.tema.scura && !a.stampa) s += ell(x, y, r + 1.4, r + 1.4, 'none', ' stroke="#f3f0e8" stroke-width="1" opacity=".5"');   // sul tavoliere scuro un filo chiaro attorno
    if (serie === 'animali') serie = 'dischi';
    if (come.dama) s += corpo(x, y + r * 0.2, r, pieno, orlo, scura || tipo === 'predatore', serie);   // la dama: due pedine una sull'altra
    s += corpo(x, come.dama ? y - r * 0.08 : y, r, pieno, orlo, scura || tipo === 'predatore', serie);
    if (come.dama) y -= r * 0.08;
    if (quale) s += muso(x, y, r * 0.78, quale);
    else if (tipo === 'predatore') s += '<path d="M' + n(x - r * 0.45) + ' ' + n(y + r * 0.25) + ' L' + n(x) + ' ' + n(y - r * 0.5) + ' L' + n(x + r * 0.45) + ' ' + n(y + r * 0.25) + ' Z" fill="none" stroke="#fff3b0" stroke-width="2" stroke-linejoin="round"/>';
    if (tipo === 're' || come.dama) s += a.stampa ? ell(x, y, r * 0.5, r * 0.5, 'none', ' stroke="#000" stroke-width="2"') + '<path d="M' + n(x) + ' ' + n(y - r * 0.34) + ' V' + n(y + r * 0.34) + ' M' + n(x - r * 0.34) + ' ' + n(y) + ' H' + n(x + r * 0.34) + '" stroke="#000" stroke-width="2"/>'
      : corona(x, quale ? y - r * 0.86 : y, quale ? r * 0.6 : r * (come.dama ? 0.8 : 0.9));
    return s;
  }

  /* ---------- gli scacchi: sei figure disegnate in un quadrato di 100 ---------- */
  var BASE = 'M22 90 V84 Q22 78 30 78 H70 Q78 78 78 84 V90 Z';
  var FIGURE = [
    'M38 78 Q48 62 43 47 H36 V41 H44 A14 14 0 1 1 56 41 H64 V47 H57 Q52 62 62 78 Z',                                             // pedone
    'M30 78 Q33 60 46 50 Q36 53 29 60 L21 51 Q29 34 44 23 L45 11 L55 20 Q73 30 72 78 Z',                                        // cavallo
    'M38 78 Q48 64 42 52 H36 V46 H42 Q32 32 50 14 Q68 32 58 46 H64 V52 H58 Q52 64 62 78 Z M50 6 A4 4 0 1 1 50 14 A4 4 0 1 1 50 6 Z',   // alfiere
    'M30 78 L34 44 H27 V20 H37 V28 H45 V20 H55 V28 H63 V20 H73 V44 H66 L70 78 Z',                                               // torre
    'M32 78 L24 34 L35 52 L38 24 L46 50 L50 20 L54 50 L62 24 L65 52 L76 34 L68 78 Z',                                           // donna
    'M32 78 L27 46 Q27 34 40 36 Q47 37 50 44 Q53 37 60 36 Q73 34 73 46 L68 78 Z M46 8 H54 V15 H61 V23 H54 V34 H46 V23 H39 V15 H46 Z'    // re
  ];
  function figura(x, y, lato, pezzo, giocatore, a) {
    a = a || BN;
    var c = a.colori, pieno = giocatore ? c.scuro : c.chiaro, orlo = giocatore ? c.scuroB : c.chiaroB, k = lato / 100, s;
    if (a.tema && a.tema.scura && giocatore && !a.stampa) orlo = '#e9e4d4';
    s = '<g transform="translate(' + n(x - lato / 2) + ' ' + n(y - lato / 2) + ') scale(' + Math.round(k * 1000) / 1000 + ')">' +
      '<ellipse cx="50" cy="90" rx="30" ry="5" fill="#000" opacity=".25"/>' +
      '<path d="' + FIGURE[pezzo] + '" fill="' + pieno + '" stroke="' + orlo + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="' + BASE + '" fill="' + pieno + '" stroke="' + orlo + '" stroke-width="3" stroke-linejoin="round"/>';
    if (pezzo === 1) s += '<circle cx="42" cy="36" r="3" fill="' + orlo + '"/>';
    if (pezzo === 2) s += '<path d="M54 24 L46 37" stroke="' + orlo + '" stroke-width="3" stroke-linecap="round"/>';
    if (pezzo === 4) [[24, 31], [38, 21], [50, 17], [62, 21], [76, 31]].forEach(function (p) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.5" fill="' + pieno + '" stroke="' + orlo + '" stroke-width="2.5"/>'; });
    if (pezzo >= 3) s += '<path d="M' + (pezzo === 3 ? '33 52 H67' : '31 68 H69') + '" stroke="' + orlo + '" stroke-width="2.5" opacity=".8"/>';
    return s + '</g>';
  }

  /* ---------- i semi dei mancala seguono la serie scelta ---------- */
  function semi(a) {
    var s = a && a.serie;
    if (a && a.stampa) return { colori: ['#ffffff'], orlo: '#000000' };
    if (s === 'sassi') return { colori: ['#8d8f8b', '#b7b8b2', '#6f716d'], orlo: '#3d3f3b' };
    if (s === 'vetro') return { colori: ['#4aa3c7', '#57b88a', '#e2a23b', '#c85a7c'], orlo: '#20323a', lucido: true };
    if (s === 'conchiglie') return { colori: ['#f6edd6', '#efe2c2'], orlo: '#8f7c58', conchiglia: true };
    if (s === 'bottoni' || s === 'tappi') return { colori: ['#d9482b', '#27518f', '#f2c94c', '#1f5b43'], orlo: '#2a2420' };
    return { colori: ['#f6edd6', '#f6edd6', '#d9c9a3'], orlo: '#8f7c58' };
  }

  /* ---------- la trama del tavoliere ---------- */
  function trama(id, w, h, c) {
    var s = '', k, x, y;
    if (id === 'legno') for (k = 0; k < 9; k++) { y = 10 + (h - 20) * sparso(k + 3); s += '<path d="M8 ' + n(y) + ' C ' + n(w * 0.3) + ' ' + n(y + 6 * (sparso(k) - 0.5)) + ', ' + n(w * 0.7) + ' ' + n(y + 9 * (sparso(k + 9) - 0.5)) + ', ' + n(w - 8) + ' ' + n(y + 4 * (sparso(k + 5) - 0.5)) + '" fill="none" stroke="' + c.trama + '" stroke-width="1.2" opacity=".55"/>'; }
    if (id === 'lavagna') {   // passate di cancellino e polvere di gesso
      for (k = 0; k < 4; k++) { y = h * (0.15 + 0.23 * k); s += '<path d="M' + n(w * 0.05) + ' ' + n(y) + ' Q' + n(w * 0.5) + ' ' + n(y + 30 * (sparso(k) - 0.5)) + ' ' + n(w * 0.95) + ' ' + n(y + 14 * (sparso(k + 4) - 0.5)) + '" fill="none" stroke="#fff" stroke-width="' + n(18 + 16 * sparso(k + 2)) + '" stroke-linecap="round" opacity=".035"/>'; }
      for (k = 0; k < 40; k++) s += ell(8 + (w - 16) * sparso(k * 3 + 1), 8 + (h - 16) * sparso(k * 3 + 2), 0.9, 0.9, '#fff', ' opacity=".16"');
    }
    if (id === 'sabbia') {
      for (k = 0; k < 4; k++) { y = h * (0.12 + 0.25 * k); s += '<path d="M10 ' + n(y) + ' C ' + n(w * 0.25) + ' ' + n(y - 9) + ', ' + n(w * 0.45) + ' ' + n(y + 9) + ', ' + n(w * 0.65) + ' ' + n(y) + ' S ' + n(w * 0.9) + ' ' + n(y - 8) + ', ' + n(w - 10) + ' ' + n(y + 2) + '" fill="none" stroke="' + c.trama + '" stroke-width="2" opacity=".45"/>'; }
      for (k = 0; k < 70; k++) s += ell(8 + (w - 16) * sparso(k * 5 + 1), 8 + (h - 16) * sparso(k * 5 + 2), 0.7 + sparso(k), 0.7 + sparso(k), k % 3 ? c.trama : '#fff', ' opacity=".55"');
    }
    if (id === 'pietra') {
      for (k = 0; k < 60; k++) s += ell(8 + (w - 16) * sparso(k * 7 + 1), 8 + (h - 16) * sparso(k * 7 + 2), 0.8 + 1.4 * sparso(k), 0.6 + sparso(k + 1), k % 2 ? c.trama : '#fff', ' opacity=".4"');
      for (k = 0; k < 2; k++) { x = w * (0.2 + 0.5 * k); s += '<path d="M' + n(x) + ' ' + (k ? n(h - 4) : 4) + ' l' + n(14 * (k ? -1 : 1)) + ' ' + n(h * 0.1 * (k ? -1 : 1)) + ' l-9 ' + n(h * 0.08 * (k ? -1 : 1)) + ' l12 ' + n(h * 0.07 * (k ? -1 : 1)) + '" fill="none" stroke="' + c.bordo + '" stroke-width="1" opacity=".45"/>'; }
    }
    if (id === 'stoffa') {
      for (y = 9; y < h - 6; y += 7) s += '<path d="M6 ' + n(y) + ' H' + n(w - 6) + '" stroke="' + c.trama + '" stroke-width="1" opacity=".5"/>';
      s += '<rect x="9" y="9" width="' + n(w - 18) + '" height="' + n(h - 18) + '" rx="9" fill="none" stroke="' + c.bordo + '" stroke-width="1.4" stroke-dasharray="7 5" opacity=".8"/>';
    }
    if (id === 'carta') {
      s += '<path d="M' + n(w / 2) + ' 4 V' + n(h - 4) + ' M4 ' + n(h / 2) + ' H' + n(w - 4) + '" stroke="' + c.trama + '" stroke-width="1.5" opacity=".7"/>';
      for (k = 0; k < 26; k++) { x = 8 + (w - 20) * sparso(k * 3 + 1); y = 8 + (h - 16) * sparso(k * 3 + 2); s += '<path d="M' + n(x) + ' ' + n(y) + ' l' + n(4 + 6 * sparso(k)) + ' ' + n(3 * (sparso(k + 1) - 0.5)) + '" stroke="' + c.trama + '" stroke-width=".8"/>'; }
    }
    if (id === 'notte') for (k = 0; k < 46; k++) s += ell(8 + (w - 16) * sparso(k * 3 + 1), 8 + (h - 16) * sparso(k * 3 + 2), 0.6 + 1.1 * sparso(k), 0.6 + 1.1 * sparso(k), k % 5 ? '#fff' : c.linea, ' opacity="' + n(0.25 + 0.55 * sparso(k + 7)) + '"');
    return s;
  }

  /* l'aspetto scelto → colori e serie pronti per il disegno */
  function aspetto(scelta, stampa) {
    if (stampa) return BN;
    scelta = scelta || {};
    var ha = function (o, k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); }, t = ha(TEMI, scelta.tavola) ? scelta.tavola : 'legno';
    return { idTema: t, tema: TEMI[t], colori: ha(COLORI, scelta.colori) ? COLORI[scelta.colori] : COLORI.classico, serie: ha(SERIE, scelta.pedine) ? scelta.pedine : 'dischi' };
  }
  return { TEMI: TEMI, SERIE: SERIE, COLORI: COLORI, ANIMALI: ANIMALI, BN: BN, pedina: pedina, figura: figura, semi: semi, trama: trama, aspetto: aspetto, sparso: sparso, muso: muso };
})();
if (typeof module !== 'undefined') module.exports = Pedine;
