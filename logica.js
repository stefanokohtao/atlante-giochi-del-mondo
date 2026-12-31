/* Funzioni pure (senza pagina né mappa): provate da prove/prova_logica.mjs con Node. */
var Logica = (function () {
  /* «Città» → «citta»: la ricerca non bada ad accenti e maiuscole */
  function normale(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }

  /* ogni valore che viene dai dati passa da qui prima di entrare nella pagina */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* testo nella lingua scelta; se manca, il primo disponibile nell'ordine dell'atlante */
  var ORDINE = ['it', 'en', 'es', 'fr', 'ca'];
  function nellaLingua(campo, lingua) {
    if (!campo) return '';
    if (typeof campo === 'string') return campo;
    if (campo[lingua]) return campo[lingua];
    for (var i = 0; i < ORDINE.length; i++) if (campo[ORDINE[i]]) return campo[ORDINE[i]];
    return '';
  }

  /* cerca nel nome in tutte le lingue: prima chi comincia con la parola cercata, poi chi la contiene */
  function cerca(luoghi, testo) {
    var q = normale(testo);
    if (!q) return luoghi.slice();
    var inizio = [], dentro = [];
    luoghi.forEach(function (l) {
      var nomi = typeof l.nome === 'string' ? [l.nome] : Object.keys(l.nome || {}).map(function (k) { return l.nome[k]; });
      var migliore = -1;
      nomi.forEach(function (n) { var p = normale(n).indexOf(q); if (p === 0) migliore = 0; else if (p > 0 && migliore < 0) migliore = 1; });
      if (migliore === 0) inizio.push(l); else if (migliore === 1) dentro.push(l);
    });
    return inizio.concat(dentro);
  }

  /* distanza in km fra due punti sulla Terra */
  function distanza(lat1, lon1, lat2, lon2) {
    var r = Math.PI / 180, a = Math.sin((lat2 - lat1) * r / 2), b = Math.sin((lon2 - lon1) * r / 2);
    return 12742 * Math.asin(Math.sqrt(a * a + Math.cos(lat1 * r) * Math.cos(lat2 * r) * b * b));
  }

  /* i luoghi nello stesso identico punto (si aprono come elenco, non uno sopra l'altro) */
  function nelloStessoPunto(luoghi, l) {
    return luoghi.filter(function (x) { return x.lat === l.lat && x.lon === l.lon; });
  }

  /* lingua d'apertura: il link (?lingua=ca) vince, poi la scelta salvata, poi quella dell'icona sulla schermata Home (?avvio=ca,
     scritto in app.ca.webmanifest: su iPhone l'app installata ha una memoria separata da Safari), poi il dispositivo, poi l'italiano */
  function linguaIniziale(domanda, salvata, dispositivo) {
    var m = String(domanda || '').match(/[?&]lingua=([a-z]{2})(?:&|$)/);
    var a = String(domanda || '').match(/[?&]avvio=([a-z]{2})(?:&|$)/);
    return [m && m[1], salvata, a && a[1], String(dispositivo || '').slice(0, 2).toLowerCase(), 'it'].filter(function (l) { return ORDINE.indexOf(l) >= 0; })[0];
  }
  /* ---------- proprie dell'Atlante dei Giochi del Mondo ---------- */
  /* le regioni di Ludii (numeri) raccolte in cinque parti del mondo */
  var PARTI = { africa: [2, 3, 4, 5, 6], americhe: [8, 9, 10, 19], asia: [12, 13, 14, 15, 16, 17], europa: [21, 22, 23, 24], oceania: [18, 25, 26, 27] };
  function parti(g) {
    var fuori = [];
    Object.keys(PARTI).forEach(function (k) { if ((g.reg || []).some(function (r) { return PARTI[k].indexOf(r) >= 0; })) fuori.push(k); });
    return fuori;
  }
  /* un anno scritto come si usa in ogni lingua: «3500 a.C.», «3500 BC», «3500 av. J.-C.», «3500 aC»; dopo il 1000 solo il numero */
  var ERE = { it: [' a.C.', ' d.C.'], en: [' BC', 'AD '], es: [' a. C.', ' d. C.'], fr: [' av. J.-C.', ' apr. J.-C.'], ca: [' aC', ' dC'] };
  function annoTesto(a, lingua) {
    if (a == null || isNaN(a)) return '';
    var e = ERE[lingua] || ERE.it;
    if (a < 0) return (-a) + e[0];
    if (a >= 1000) return String(a);
    return lingua === 'en' ? e[1] + a : a + e[1];
  }
  /* da un anno a un altro: «2970–2930 a.C.», «300 a.C. – 200 d.C.», «1283» */
  /* le prove più antiche di un gioco (tutte quelle che cominciano nell'anno della più antica): quando finisce il loro periodo e in quali paesi sono.
     Serve a non scrivere «3000 a.C., Iran» quando la prova è «fra il 3000 e il 2001 a.C.» e ce n'è una uguale in Iraq. prove: righe di prove.json */
  function piuAntiche(prove, g) {
    var paesi = g && g.paese ? [g.paese] : [], fine = null;
    (prove || []).forEach(function (p) {
      if (!g || g.anno == null || p[4] !== g.anno) return;
      if (typeof p[5] === 'number' && (fine === null || p[5] > fine)) fine = p[5];
      if (typeof p[7] === 'string' && p[7] && paesi.indexOf(p[7]) < 0) paesi.push(p[7]);
    });
    return { fine: fine, paesi: paesi };
  }
  function periodo(da, a, lingua) {
    if (da == null) return '';
    if (a == null || a === da) return annoTesto(da, lingua);
    if (da < 0 && a < 0) return (-da) + '–' + annoTesto(a, lingua);
    if (da >= 1000 && a >= 1000) return da + '–' + a;
    return annoTesto(da, lingua) + ' – ' + annoTesto(a, lingua);
  }
  /* cerca anche negli altri nomi del gioco («awalé», «filetto»): prima chi comincia così, poi chi lo contiene */
  function cercaGiochi(giochi, testo) {
    var q = normale(testo);
    if (!q) return giochi.slice();
    var inizio = [], dentro = [];
    giochi.forEach(function (l) {
      var nomi = (typeof l.nome === 'string' ? [l.nome] : Object.keys(l.nome || {}).map(function (k) { return l.nome[k]; })).concat(l.alias || []), migliore = -1;
      nomi.forEach(function (n) { var p = normale(n).indexOf(q); if (p === 0) migliore = 0; else if (p > 0 && migliore < 0) migliore = 1; });
      if (migliore === 0) inizio.push(l); else if (migliore === 1) dentro.push(l);
    });
    return inizio.concat(dentro);
  }
  /* i filtri dell'elenco: f = { testo, fam, parte, gioca, scheda, entro }.
     entro: un anno; restano i giochi con una prova datata entro quell'anno (quelli senza data si vedono solo senza limite) */
  function filtra(giochi, f) {
    f = f || {};
    return cercaGiochi(giochi, f.testo).filter(function (g) {
      if (f.fam && g.fam !== f.fam) return false;
      if (f.parte && parti(g).indexOf(f.parte) < 0) return false;
      if (f.gioca && !g.gioca) return false;
      if (f.scheda && !g.scheda) return false;
      if (f.entro != null && (g.anno == null || g.anno > f.entro)) return false;
      return true;
    });
  }
  /* «2», «2-4», «1», «2+» → [minimo, massimo] */
  function giocatori(t) {
    var m = String(t || '').match(/^(\d+)(?:-(\d+)|(\+))?$/);
    return m ? [Number(m[1]), m[3] ? 99 : Number(m[2] || m[1])] : [1, 99];
  }
  /* «Con quello che hai»: i giochi con scheda che si possono improvvisare con le cose scelte.
     ho: elenco di parole come nel campo «serve» delle schede; in quanti: quante persone ci sono (0 = non importa) */
  function conQuelloCheHai(giochi, ho, inQuanti) {
    var set = {}; (ho || []).concat(['niente']).forEach(function (x) { set[x] = 1; });
    return giochi.filter(function (g) {
      if (!g.serve || !g.serve.length) return false;
      if (!g.serve.every(function (x) { return set[x]; })) return false;
      var q = giocatori(g.giocatori);
      return !inQuanti || (inQuanti >= q[0] && inQuanti <= q[1]);
    });
  }
  return { linguaIniziale: linguaIniziale, normale: normale, esc: esc, nellaLingua: nellaLingua, cerca: cerca, distanza: distanza, nelloStessoPunto: nelloStessoPunto, ORDINE: ORDINE,
    PARTI: PARTI, parti: parti, annoTesto: annoTesto, periodo: periodo, piuAntiche: piuAntiche, cercaGiochi: cercaGiochi, filtra: filtra, giocatori: giocatori, conQuelloCheHai: conQuelloCheHai };
})();
if (typeof module !== 'undefined') module.exports = Logica;
