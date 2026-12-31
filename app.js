/* Atlante dei Giochi del Mondo: interfaccia. Nato dal modello del Metodo Atlanti (~/Documents/Metodo Atlanti), poi rifatto per il tema:
   qui le voci sono GIOCHI, e sulla mappa stanno le PROVE (dove e quando un gioco è attestato: un oggetto, un'immagine, un testo, un racconto).
   Dove una prova è stata trovata non è dove il gioco è nato: l'atlante lo dice ogni volta.
   Pezzi propri: motore.js, tavolieri.js, partite.js (le partite), questa pagina. Gli altri pezzi sono comuni a tutti gli atlanti. */
(function () {
  'use strict';
  /* con un index.html vecchio rimasto in memoria e questo file nuovo, mappamondo.js non c'è e la mappa non potrebbe nascere: la pagina si ricarica, una volta sola, e arriva l'index.html nuovo (lezione dell'Archeologico) */
  if (typeof Mappamondo === 'undefined') { try { if (!sessionStorage.getItem('giochi-del-mondo-ricarica')) { sessionStorage.setItem('giochi-del-mondo-ricarica', '1'); location.reload(); } } catch (e) {} return; }
  var $ = function (id) { return document.getElementById(id); };
  var esc = Logica.esc;
  /* ogni fonte usata va qui (nome, indirizzo, licenza) e in LICENZE.md; l'ultima parola dice se si può riusare (per_scuola.js): libero, file, condizioni, collegamento */
  var CREDITI = [
    ['Ludii Games Database (Digital Ludeme Project)', 'https://github.com/Ludeme/GameDatabase', 'MIT', 'libero'],
    ['Natural Earth', 'https://www.naturalearthdata.com', 'public domain', 'libero'],
    ['MapLibre GL JS', 'https://maplibre.org', 'BSD-3-Clause', 'libero'], ['mapbox-gl-rtl-text', 'https://github.com/mapbox/mapbox-gl-rtl-text', 'BSD-2-Clause', 'libero'],
    ['OpenStreetMap (OpenFreeMap, Nominatim)', 'https://www.openstreetmap.org/copyright', 'ODbL', 'libero'],   // Nominatim: il servizio che cerca città e paesi (ricerca.js)
    ['Sentinel-2 cloudless (EOX)', 'https://s2maps.eu', 'CC BY 4.0', 'libero'],
    ['Patrick Hand (Patrick Wagesreiter)', 'https://fonts.google.com/specimen/Patrick+Hand', 'SIL OFL 1.1', 'libero'],
    ['Wikidata', 'https://www.wikidata.org', 'CC0', 'libero']
  ];
  /* un colore per famiglia: lo stesso sul globo, nell'elenco e nei filtri */
  var COLORI = { semina: '#f2b84b', corsa: '#5fd3a6', cattura: '#ff7a6b', caccia: '#c9a0ff', posizione: '#6bc5ff', rompicapo: '#f08fd0', abilita: '#bfe35a', movimento: '#ff9d4d', altro: '#cfd6da' };
  var FAMIGLIE = ['semina', 'corsa', 'cattura', 'caccia', 'posizione', 'rompicapo', 'abilita', 'movimento', 'altro'];
  var PARTI = ['africa', 'americhe', 'asia', 'europa', 'oceania'];
  var COSE = ['disegno', 'pedine', 'semi', 'dadi', 'monete', 'bastoncini', 'corda', 'palla', 'sassi'];
  var ANNO_MIN = -3500, ANNO_MAX = 2000, INDIRIZZO = 'https://stefanokohtao.github.io/atlante-giochi-del-mondo/';   // l'indirizzo pubblico, per le citazioni e il foglio per la scuola

  var sfide = null, globo = null, testo = null, adesso = null, percorsi = null, ricordi = null, partite = null, miei = null;
  var lingua = 'it', giochi = [], PER_ID = Object.create(null), risultati = [], aperto = null, vista = null, conti = {};
  var prove = [], PROVE_DI = {}, ZONE = [], pronti = {}, provato = {}, fontiDati = null, fontiChieste = false, attese = {};
  var filtro = { fam: '', parte: '', gioca: false, scheda: false, entro: null }, selezione = null, distanze = null;

  /* ---------- lingue ---------- */
  /* frasi con un valore: metti(frase tradotta, { anno: … }); in catalano e francese «de» diventa «d'» quando serve */
  function metti(s, v) { return Elisione.prima(s, v, lingua).replace(/\{(\w+)\}/g, function (m, k) { return v[k] == null ? m : v[k]; }); }
  function trv(s, v) { return metti(tr(s), v); }
  function tr(s) { var r = TESTI[s]; if (!r) return s; var i = Logica.ORDINE.indexOf(lingua); return r[i] || r[0]; }
  function duePunti() { return lingua === 'fr' ? '\u00a0: ' : ': '; }
  function leggiSalvato(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function salva(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function traduciPagina() {
    document.documentElement.lang = lingua;
    document.querySelectorAll('[data-tr]').forEach(function (n) { n.textContent = tr(n.dataset.tr); });
    document.title = tr('Atlante dei Giochi del Mondo');   // il nome segue la lingua scelta (MARCA B.2)
    document.querySelectorAll('[data-tr-ph]').forEach(function (n) { n.placeholder = tr(n.dataset.trPh); });
    document.querySelectorAll('[data-tr-aria]').forEach(function (n) { n.setAttribute('aria-label', tr(n.dataset.trAria)); });
    /* chi installa l'atlante mentre legge in catalano ha nome e avvio in catalano (stesso id: è la stessa app) */
    var m = document.querySelector('link[rel="manifest"]'); if (m) m.setAttribute('href', lingua === 'ca' ? 'app.ca.webmanifest' : 'app.webmanifest');
  }
  function cambiaLingua(l) {
    lingua = l; salva('giochi-del-mondo-lingua', l); $('lingua').value = l; ordinatore = null;
    traduciPagina(); disegnaFamiglie(); disegnaParti(); disegnaTempo(); disegnaDelGiorno();
    if (selezione || distanze) disegnaElenco(); else filtra();
    aggiornaNomiMappa();
    if (aperto) { var y = $('scheda').scrollTop; disegnaScheda(aperto); $('scheda').scrollTop = y; segna(aperto); } else if (vista) VISTE[vista]();   // chi legge non perde il segno
    if (ricordi) ricordi.disegna(); if (miei) miei.disegna();
    if (testo) testo.disegna(); if (adesso) adesso.aggiorna(); if (percorsi) percorsi.disegna();
    if (partite) partite.aggiorna();
  }

  /* ---------- le parole del tema (ogni frase sta in lingue.js nelle cinque lingue) ---------- */
  function famNome(f) {
    return { semina: tr('Semina (mancala)'), corsa: tr('Corsa'), cattura: tr('Cattura'), caccia: tr('Caccia'), posizione: tr('Posizione'), rompicapo: tr('Rompicapo'),
      abilita: tr('Abilità'), movimento: tr('Movimento'), altro: tr('Giochi di altro tipo') }[f] || tr('Giochi di altro tipo');
  }
  function parteNome(p) { return { africa: tr('Africa'), americhe: tr('Americhe'), asia: tr('Asia'), europa: tr('Europa'), oceania: tr('Oceania') }[p] || ''; }
  function tipoNome(t) {
    return { '2file': tr('due file di buche'), '3file': tr('tre file di buche'), '4file': tr('quattro file di buche'), salto: tr('cattura con il salto'), tenaglia: tr('cattura a tenaglia'),
      scacco: tr('scacco al re'), fila: tr('pedine in fila'), blocco: tr('blocco'), territorio: tr('territorio'), uscita: tr('portare fuori le pedine'), arrivo: tr('arrivare dall\'altra parte') }[t] || '';
  }
  /* che cos'è la prova (i nove tipi del Ludii Games Database) */
  function provaNome(t) {
    return { 1: tr('testo con le regole'), 2: tr('regole descritte al tempo'), 3: tr('regole descritte più tardi'), 4: tr('immagine'), 5: tr('oggetto'),
      6: tr('testo del tempo'), 7: tr('testo più tardo'), 8: tr('scavo'), 9: tr('racconto di chi ha visto giocare') }[t] || tr('prova');
  }
  function regoleNome(r) {
    return { d: tr('descritte da una fonte storica'), r: tr('ricostruite dagli studiosi'), i: tr('incomplete: non sono arrivate intere'), m: tr('moderne') }[r] || '';
  }
  /* chi giocava, secondo le prove: età, genere, ceto, luogo */
  function chiNome(gruppo, n) {
    var t = { e: { 1: tr('tutte le età'), 2: tr('bambini'), 3: tr('anziani'), 4: tr('ragazzi'), 5: tr('adulti') },
      g: { 1: tr('donne e uomini'), 2: tr('donne'), 3: tr('uomini') },
      c: { 1: tr('tutti i ceti'), 2: tr('gente comune'), 3: tr('persone potenti'), 4: tr('re e regine'), 5: tr('nobili'), 6: tr('religiosi'), 7: tr('mercanti'), 8: tr('artigiani'), 9: tr('soldati') },
      s: { 2: tr('al chiuso'), 3: tr('all\'aperto'), 4: tr('in luoghi pubblici'), 5: tr('in luoghi privati'), 6: tr('in luoghi di culto'), 7: tr('in grandi monumenti'), 8: tr('in casa'),
        9: tr('in spazi comuni'), 10: tr('in edifici del governo'), 11: tr('in luoghi militari'), 12: tr('in luoghi di passaggio') } };
    return (t[gruppo] || {})[n] || '';
  }
  function cosaNome(c) {
    return { disegno: tr('Carta e matita, o un gesso'), pedine: tr('Pedine: tappi, bottoni o sassolini'), semi: tr('Semi o fagioli'), dadi: tr('Dadi'), monete: tr('Monete'),
      bastoncini: tr('Bastoncini'), corda: tr('Una corda'), palla: tr('Una palla'), sassi: tr('Qualche sasso'), niente: tr('Niente'), speciale: tr('Un tavoliere o pezzi fatti apposta') }[c] || '';
  }
  function doveNome(d) { return { tavolo: tr('su un tavolo'), terra: tr('per terra'), cortile: tr('in cortile o all\'aperto') }[d] || ''; }

  /* ---------- dati ---------- */
  function nome(g) { return Logica.nellaLingua(g.nome, lingua); }
  function paeseNome(s) { return s ? Ricerca.nomePaese(s, lingua) : ''; }
  function nomi(g) { return (typeof g.nome === 'string' ? [g.nome] : Object.keys(g.nome || {}).map(function (k) { return g.nome[k]; })).concat(g.alias || []); }
  /* un file di dati si chiede una volta sola; se la rete manca si potrà richiedere */
  function leggiFile(f) {
    if (!attese[f]) attese[f] = fetch('dati/' + f).then(function (r) { if (!r.ok) throw new Error(f); return r.json(); }).catch(function () { delete attese[f]; return null; });
    return attese[f];
  }
  /* i testi lunghi stanno in un file per lingua, letto alla prima scheda aperta */
  function testiLingua(l) {
    return Promise.all([leggiFile('schede-' + l + '.json'), leggiFile('testi-' + l + '.json')]).then(function (x) {
      return { schede: (x[0] || {}).schede || {}, testi: (x[1] || {}).testi || {}, zone: (x[1] || {}).zone || [], mancano: !x[0] || !x[1] };
    });
  }
  function carica() {
    return Promise.all([leggiFile('luoghi.json'), leggiFile('prove.json')]).then(function (x) {
      var d = x[0], p = x[1] || {};
      if (!d) {   // i dati non sono arrivati ≠ i dati non ci sono (LINEE-GUIDA §5): si dice, e si può riprovare
        $('conto').textContent = tr('Non riesco a scaricare i dati: controlla la connessione.');
        $('elenco').innerHTML = '<li><button type="button" id="riprova">' + esc(tr('Riprova')) + '</button></li>';
        $('riprova').onclick = function (ev) { ev.stopPropagation(); location.reload(); };
        return;
      }
      giochi = d.luoghi || []; conti = d.conti || {};
      giochi.forEach(function (g) { PER_ID[g.id] = g; });
      prove = p.prove || []; ZONE = p.zone || [];
      prove.forEach(function (r) { (PROVE_DI[r[0]] = PROVE_DI[r[0]] || []).push(r); });
      disegnaFamiglie(); if (miei) miei.disegna(); filtra();
    });
  }
  var ordinatore = null;
  function perNome(a, b) {
    if (!ordinatore) { try { ordinatore = new Intl.Collator(lingua, { sensitivity: 'base' }); } catch (e) { ordinatore = { compare: function (x, y) { return x < y ? -1 : x > y ? 1 : 0; } }; } }
    return ordinatore.compare(nome(a), nome(b));
  }
  /* senza ricerca: prima i giochi che si giocano qui, poi quelli con la scheda, poi gli altri per nome; con la linea del tempo: dal più antico */
  function ordine(a, b) {
    if (filtro.entro != null) return (a.anno - b.anno) || perNome(a, b);
    return (b.gioca ? 1 : 0) - (a.gioca ? 1 : 0) || (b.scheda ? 1 : 0) - (a.scheda ? 1 : 0) || perNome(a, b);
  }
  function filtra() {
    distanze = null; selezione = null;
    risultati = Logica.filtra(giochi, { testo: $('cerca').value, fam: filtro.fam, parte: filtro.parte, gioca: filtro.gioca, scheda: filtro.scheda, entro: filtro.entro });
    if (miei) risultati = risultati.filter(function (g) { return miei.passa(g); });   // «I miei giochi»: preferiti, giocati, con una nota
    if (!Logica.normale($('cerca').value)) risultati.sort(ordine);
    disegnaElenco(); aggiornaPunti();
  }
  function voceElenco(g) {
    var meta = [g.anno != null ? Logica.annoTesto(g.anno, lingua) : '', paeseNome(g.paese)].filter(Boolean).join(' · ');
    return '<li><button type="button" data-id="' + esc(g.id) + '"><span class="pallino" style="background:' + esc(COLORI[g.fam] || COLORI.altro) + '" aria-hidden="true"></span>' +
      '<span class="el-nome" translate="no">' + esc(nome(g)) + '</span>' +
      (g.gioca ? '<span class="el-segno el-gioca" title="' + esc(tr('Si gioca qui')) + '"><span aria-hidden="true">▶</span><span class="nascosto"> ' + esc(tr('Si gioca qui')) + '</span></span>' :
        g.scheda ? '<span class="el-segno" title="' + esc(tr('Con la scheda')) + '"><span aria-hidden="true">✎</span><span class="nascosto"> ' + esc(tr('Con la scheda')) + '</span></span>' : '') +
      (distanze && distanze[g.id] != null ? '<span class="distanza">' + esc(Vicino.scriviKm(distanze[g.id], lingua)) + '</span>' : meta ? '<span class="el-meta">' + esc(meta) + '</span>' : '') + '</button></li>';
  }
  function disegnaElenco() {
    var n = risultati.length;
    $('conto').innerHTML = esc(!n ? tr('Nessun risultato') : n === 1 ? tr('1 gioco') : metti(tr('{n} giochi'), { n: n })) +
      (selezione ? ' · ' + esc(selezione) + ' <button type="button" id="togli-selezione" class="testo">' + esc(tr('Mostra tutti')) + '</button>' : '');
    $('elenco').innerHTML = risultati.slice(0, 150).map(voceElenco).join('') +
      (n > 150 ? '<li class="nota">' + esc(metti(tr('…e altri {n}. Scrivi un nome o usa i filtri.'), { n: n - 150 })) + '</li>' : '');
  }
  /* un gruppo scelto a mano (i giochi di un punto della mappa, i più vicini a me) al posto dei filtri */
  function soloQuesti(lista, titolo) { risultati = lista; selezione = titolo; disegnaElenco(); $('elenco').scrollTop = 0; }

  /* ---------- filtri: famiglie, parti del mondo, linea del tempo ---------- */
  function disegnaFamiglie() {
    var quante = conti.famiglie || {};
    $('f-fam').innerHTML = '<button type="button" data-fam="" aria-pressed="' + (!filtro.fam) + '"' + (!filtro.fam ? ' class="attivo"' : '') + '>' + esc(tr('Tutte')) + '</button>' +
      FAMIGLIE.filter(function (f) { return quante[f]; }).map(function (f) {
        return '<button type="button" data-fam="' + f + '" aria-pressed="' + (filtro.fam === f) + '"' + (filtro.fam === f ? ' class="attivo"' : '') + '><img class="pedina" src="' + Mappamondo.figura(f, COLORI) + '" alt="" width="22" height="22">' +
          esc(famNome(f)) + ' <small>' + quante[f] + '</small></button>';
      }).join('');
  }
  function disegnaParti() {
    $('f-parte').innerHTML = '<option value="">' + esc(tr('Tutto il mondo')) + '</option>' + PARTI.map(function (p) { return '<option value="' + p + '"' + (filtro.parte === p ? ' selected' : '') + '>' + esc(parteNome(p)) + '</option>'; }).join('');
  }
  function disegnaTempo() {
    var v = Number($('tempo').value), tutto = v >= ANNO_MAX;
    $('tempo-testo').textContent = tutto ? tr('Tutti i tempi') : metti(tr('Prove fino all\'anno {anno}'), { anno: Logica.annoTesto(v, lingua) });
    $('tempo').setAttribute('aria-valuetext', $('tempo-testo').textContent);
  }
  var scorre = null;
  function fermaTempo() { clearInterval(scorre); scorre = null; $('tempo-via').textContent = '▶'; $('tempo-via').setAttribute('aria-pressed', 'false'); }
  function scorriTempo() {
    if (scorre) return fermaTempo();
    if (Number($('tempo').value) >= ANNO_MAX) $('tempo').value = ANNO_MIN;
    $('tempo-via').textContent = '❚❚'; $('tempo-via').setAttribute('aria-pressed', 'true');
    scorre = setInterval(function () {
      var v = Number($('tempo').value) + 100;
      $('tempo').value = Math.min(v, ANNO_MAX); tempoCambiato();
      if (v >= ANNO_MAX) fermaTempo();
    }, 450);
  }
  function tempoCambiato() { var v = Number($('tempo').value); filtro.entro = v >= ANNO_MAX ? null : v; disegnaTempo(); filtra(); }

  /* ---------- mappa ---------- */
  var mappa = null, pronta = false, mondo = null, sfondo = Mappamondo.sfondoGiusto(leggiSalvato('giochi-del-mondo-sfondo'));   // l'aspetto della mappa è in mappamondo.js
  var STRATI_CON_TESTO = ['ov-nomi-mari', 'ov-nomi-stati', 'ov-nomi-regioni', 'ov-nomi-citta'];
  function vuoto() { return { type: 'FeatureCollection', features: [] }; }
  function punto(lat, lon, p) { return { type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties: p || {} }; }
  function preparaMappa() {
    if (!window.maplibregl) { $('mappa-errore').hidden = false; $('mappa-errore').textContent = tr('La mappa non si carica. L\'elenco e le schede funzionano lo stesso.'); return; }
    /* unisce e ordina da destra a sinistra le lettere arabe ed ebraiche dei nomi originali */
    try { if (maplibregl.getRTLTextPluginStatus() === 'unavailable') maplibregl.setRTLTextPlugin(new URL('lib/mapbox-gl-rtl-text.js', location.href).href, true); } catch (e) {}
    try {
      mappa = new maplibregl.Map({
        container: 'mappa',
        style: {
          version: 8, projection: { type: 'globe' }, sky: Mappamondo.CIELO,
          glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
          sources: {
            sat: { type: 'raster', tileSize: 256, maxzoom: 14, tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],
              attribution: 'Satellite: <a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless</a> EOX (Copernicus, CC BY 4.0)' },
            nomi: { type: 'vector', url: 'https://tiles.openfreemap.org/planet',
              attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> (OpenFreeMap)' },
            luoghi: { type: 'geojson', data: vuoto(), cluster: true, clusterRadius: 38, clusterMaxZoom: 7, clusterProperties: Mappamondo.contiGruppo(FAMIGLIE),
              attribution: '<a href="https://github.com/Ludeme/GameDatabase" target="_blank" rel="noopener">Ludii Games Database</a> (MIT)' },
            zona: { type: 'geojson', data: vuoto() }, scelto: { type: 'geojson', data: vuoto() }, reticolo: { type: 'geojson', data: Mappamondo.reticolo() }
          },
          layers: stratiCarta().concat(stratiConfiniENomi()).concat([
            { id: 'zona-fondo', type: 'fill', source: 'zona', paint: { 'fill-color': '#ffe85a', 'fill-opacity': 0.22 } },
            { id: 'zona-bordo', type: 'line', source: 'zona', paint: { 'line-color': '#fff6b0', 'line-width': 1.6, 'line-dasharray': [3, 2] } }
          ]).concat(Mappamondo.stratiPunti(FAMIGLIE))
        },
        center: [25, 25], zoom: window.innerWidth > 760 ? 1.6 : 0.6, attributionControl: { compact: true }
      });
      mappa.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
      if (typeof Globo !== 'undefined') { globo = Globo.collega({ mappa: mappa, tr: tr }); if (Globo.pannelli) Globo.pannelli(function () { spazioPannello(true); }); }   // da lontano sempre dritto; con sfide, percorsi o novità aperti a destra il globo si sposta nello spazio libero
      /* pedine, anelli dei gruppi, cartellino, onda sul gioco scelto, giro lento all'apertura: mappamondo.js */
      mondo = Mappamondo.collega({ mappa: mappa, tr: tr, colori: COLORI, famiglie: FAMIGLIE, famNome: famNome,
        libero: function () { return !aperto && !vista && !selezione && !(partite && partite.aperta()) && !(sfide && sfide.inCaccia()); }, muto: function () { return !!(sfide && sfide.inCaccia()); },
        cartellino: function (id) { var g = PER_ID[id]; return g && { nome: nome(g), fam: famNome(g.fam), colore: COLORI[g.fam] || COLORI.altro, sotto: [g.anno != null ? Logica.annoTesto(g.anno, lingua) : '', paeseNome(g.paese)].filter(Boolean).join(' · ') }; } });
      spazioPannello(); window.addEventListener('resize', function () { spazioPannello(); });
      if (window.ResizeObserver) { var occhio = new ResizeObserver(function () { spazioPannello(true); }); occhio.observe($('pannello')); occhio.observe($('scheda')); }
      /* i punti si disegnano appena lo stile è letto: non si aspettano tutte le tessere del satellite */
      var allaPartenza = function () {
        if (pronta || !mappa.getSource('luoghi')) return;
        STRATI_CON_TESTO.forEach(function (id) { if (mappa.getLayer(id) && mappa.getLayer('zona-fondo')) mappa.moveLayer(id, 'zona-fondo'); });
        pronta = true; aggiornaPunti(); cambiaSfondo(sfondo); aggiornaNomiMappa();
        var meta = aperto || daVolare; daVolare = null; if (meta) segna(meta, true); else mondo.parti();
        /* sul telefono il globo a volte restava nero finché non si toccava la mappa: si chiede un disegno in più, che non costa niente */
        [600, 2500].forEach(function (ms) { setTimeout(function () { try { mappa.triggerRepaint(); } catch (e) {} }, ms); });
      };
      mappa.on('style.load', allaPartenza); mappa.on('styledata', allaPartenza); mappa.on('load', allaPartenza);
      mappa.on('error', function (e) { if (e && e.error) console.warn('mappa:', e.error.message || e.error); });
      mappa.on('click', 'punti', function (e) {
        if (sfide && sfide.inCaccia()) return;   // nella caccia sul globo il tocco è del gioco
        /* nello stesso punto possono esserci le prove di molti giochi (per esempio il centro di una zona): si aprono come elenco */
        var visti = {}, qui = [];
        mappa.queryRenderedFeatures(e.point, { layers: ['punti'] }).forEach(function (f) { var g = PER_ID[f.properties.id]; if (g && !visti[g.id]) { visti[g.id] = 1; qui.push(g); } });
        if (qui.length > 1) soloQuesti(qui.sort(ordine), tr('prove nello stesso punto'));
        else if (qui.length) apri(qui[0].id, false);
      });
      mappa.on('click', 'gruppi', function (e) {
        if (sfide && sfide.inCaccia()) return;
        var f = e.features[0];
        mappa.getSource('luoghi').getClusterExpansionZoom(f.properties.cluster_id).then(function (z) { mappa.easeTo({ center: f.geometry.coordinates, zoom: z + 0.5 }); });
      });
      ['punti', 'gruppi'].forEach(function (s) {
        mappa.on('mouseenter', s, function () { mappa.getCanvas().style.cursor = 'pointer'; });
        mappa.on('mouseleave', s, function () { mappa.getCanvas().style.cursor = ''; });
      });
    } catch (e) {
      mappa = null; $('mappa-errore').hidden = false; $('mappa-errore').textContent = tr('La mappa non si carica. L\'elenco e le schede funzionano lo stesso.');
    }
  }
  /* la parte di mappa coperta dal pannello e dalla scheda non conta: il centro della vista resta nello spazio libero */
  function spazioPannello(aspetta) {
    var largo = !matchMedia('(max-width: 900px), (max-height: 500px)').matches, apertaS = !$('scheda').hidden;
    /* sul telefono le attribuzioni (dovute per licenza) e i comandi della mappa stanno sopra il pannello, non dietro */
    document.documentElement.style.setProperty('--sotto', largo ? '0px' : Math.round((apertaS ? $('scheda') : $('pannello')).getBoundingClientRect().height) + 'px');
    document.documentElement.style.setProperty('--destra', largo && apertaS ? Math.round($('scheda').getBoundingClientRect().width) + 12 + 'px' : '0px');
    document.documentElement.style.setProperty('--sinistra', largo ? Math.round($('pannello').getBoundingClientRect().width) + 24 + 'px' : '0px');
    if (!mappa) return;
    var p = largo
      ? { left: Math.round($('pannello').getBoundingClientRect().width + 24), right: Math.max(apertaS ? Math.round($('scheda').getBoundingClientRect().width + 24) : 0, typeof Globo !== 'undefined' && Globo.destra ? Globo.destra() : 0), top: 0, bottom: 0 }
      : { left: 0, right: 0, top: 0, bottom: Math.round((apertaS ? $('scheda') : $('pannello')).getBoundingClientRect().height) };
    /* setPadding ferma ogni movimento: si chiama solo se lo spazio è cambiato davvero, e mentre la mappa vola verso un gioco o viene
       trascinata si aspetta la fine (la scheda cambia altezza quando arrivano i testi; modello del Metodo, Immersioni 27/12/2026) */
    var ora = mappa.getPadding();
    if (['left', 'right', 'top', 'bottom'].every(function (k) { return Math.abs((ora[k] || 0) - p[k]) < 1; })) return;
    if (inVolo || (aspetta === true && mappa.isMoving())) { if (!inAttesa) { inAttesa = true; mappa.once('moveend', function () { inAttesa = false; spazioPannello(true); }); } return; }
    mappa.setPadding(p);
  }
  var inVolo = false, inAttesa = false;
  function vola(o) {
    var fine = function () { inVolo = false; };
    inVolo = true; mappa.once('moveend', fine); setTimeout(fine, 4000);   // il tempo limite: se «moveend» non arriva la mappa non resta bloccata
    mappa.flyTo(o);
  }
  /* sulla mappa: le prove dei giochi dell'elenco (una per gioco e per punto), entro l'anno scelto sulla linea del tempo */
  function aggiornaPunti() {
    if (!mappa || !pronta) return;
    var buoni = {}, visti = {}, ff = [];
    risultati.forEach(function (g) { buoni[g.id] = g; });
    prove.forEach(function (p) {
      var g = buoni[p[0]]; if (!g || p[1] == null) return;
      if (filtro.entro != null && (p[4] == null || p[4] > filtro.entro)) return;
      var k = p[0] + '|' + p[1] + '|' + p[2]; if (visti[k]) return; visti[k] = 1;
      ff.push(punto(p[1], p[2], { id: g.id, n: nome(g), c: COLORI[g.fam] || COLORI.altro, f: COLORI[g.fam] ? g.fam : 'altro' }));
    });
    mappa.getSource('luoghi').setData({ type: 'FeatureCollection', features: ff });
  }
  /* nome nella lingua dell'atlante e, se diverso, l'originale piccolo sotto: pezzo comune nomi_mappa.js */
  function nomeDoppio() { return NomiMappa.doppio(lingua, { colore: sfondo === 'carta' ? '#5a5040' : '#e9dfc8' }); }
  function stratiConfiniENomi() {
    function z(a) { return ['interpolate', ['linear'], ['zoom']].concat(a); }
    function classe(v) { return ['in', ['get', 'class'], ['literal', v]]; }
    function confine(livelli) { return ['all', ['in', ['get', 'admin_level'], ['literal', livelli]], ['!=', ['get', 'maritime'], 1]]; }
    function scritta(id, strato, min, filtroS, layout, paint, max) {
      var l = { id: id, type: 'symbol', source: 'nomi', 'source-layer': strato, minzoom: min, filter: filtroS,
        layout: Object.assign({ 'text-field': nomeDoppio(), 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-max-width': 9, 'text-line-height': 1.15 }, layout),
        paint: Object.assign({ 'text-color': '#ffffff', 'text-halo-color': 'rgba(20,16,10,.85)', 'text-halo-width': 1.4 }, paint) };
      if (max) l.maxzoom = max;
      return l;
    }
    return [
      { id: 'ov-confini-regioni', type: 'line', source: 'nomi', 'source-layer': 'boundary', minzoom: 4, filter: confine([3, 4]),
        paint: { 'line-color': '#fff6b0', 'line-opacity': 0.45, 'line-width': z([4, 0.4, 10, 1.4]), 'line-dasharray': [4, 2] } },
      { id: 'ov-confini-stati', type: 'line', source: 'nomi', 'source-layer': 'boundary', filter: confine([2]),
        paint: { 'line-color': '#ffffff', 'line-opacity': 0.8, 'line-width': z([1, 0.6, 6, 1.6, 10, 2.4]) } },
      scritta('ov-nomi-mari', 'water_name', 0, ['all', ['==', ['geometry-type'], 'Point'], classe(['ocean', 'sea'])],
        { 'text-font': ['Noto Sans Italic'], 'text-size': z([0, 10.5, 4, 14]), 'text-letter-spacing': 0.12 }, { 'text-color': '#bfe3ff' }),
      scritta('ov-nomi-regioni', 'place', 4.5, classe(['state', 'province']), { 'text-size': 11, 'text-transform': 'uppercase' }, { 'text-color': '#fff6b0' }, 9),
      scritta('ov-nomi-citta', 'place', 3.5, classe(['city', 'town']), { 'text-font': ['Noto Sans Bold'], 'text-size': z([3.5, 10.5, 10, 15]), 'symbol-sort-key': ['get', 'rank'] }, {}),
      scritta('ov-nomi-stati', 'place', 1.2, classe(['country']), { 'text-font': ['Noto Sans Bold'], 'text-size': z([1.2, 10, 5, 16]), 'symbol-sort-key': ['get', 'rank'] }, {}, 8)
    ];
  }
  /* «Carta», «Lavagna» e satellite, e i colori delle scritte secondo lo sfondo, sono disegnati in mappamondo.js: qui restano i due nomi con cui il programma li chiama */
  function stratiCarta() { return Mappamondo.stratiSfondo(sfondo); }
  function coloriNomi(s) { mondo.sfondo(s, STRATI_CON_TESTO); }
  function aggiornaNomiMappa() {
    if (!mappa || !pronta) return;
    if (typeof Testo !== 'undefined') Testo.comandiMappa($('mappa'), tr);
    if (globo) globo.disegna();
    STRATI_CON_TESTO.forEach(function (id) { if (mappa.getLayer(id)) mappa.setLayoutProperty(id, 'text-field', nomeDoppio()); });
  }
  function cambiaSfondo(s) {
    sfondo = s;
    document.querySelectorAll('[data-sfondo]').forEach(function (b) { b.classList.toggle('attivo', b.dataset.sfondo === s); b.setAttribute('aria-pressed', String(b.dataset.sfondo === s)); });
    if (!mappa || !pronta) return;
    mappa.setLayoutProperty('sat', 'visibility', s === 'sat' ? 'visible' : 'none');
    ['carta', 'lavagna'].forEach(function (k) { Mappamondo.STRATI[k].forEach(function (id) { mappa.setLayoutProperty(id, 'visibility', s === k ? 'visible' : 'none'); }); });
    coloriNomi(s); aggiornaNomiMappa();
  }

  /* ---------- un gioco sulla mappa: tutte le sue prove, e le zone dove la prova è «in questa regione» ---------- */
  function puntiDi(g) {
    var visti = {}, pp = [];
    (PROVE_DI[g.id] || []).forEach(function (p) { if (p[1] == null) return; var k = p[1] + '|' + p[2]; if (!visti[k]) { visti[k] = 1; pp.push([p[1], p[2]]); } });
    if (!pp.length && g.lat != null) pp.push([g.lat, g.lon]);
    return pp;
  }
  var daVolare = null;   // gioco scelto (da un percorso, da un link) prima che la mappa fosse pronta: il volo si fa appena si può
  function segna(g, conVolo) {
    if (!mappa || !pronta) { if (conVolo) daVolare = g; return; }
    var pp = puntiDi(g), zz = {}, ss = Mappamondo.scelti(PROVE_DI[g.id], function (a) { return Logica.annoTesto(a, lingua); });   // ogni prova con il suo anno, ★ sulla più antica
    if (!ss.features.length) ss.features = pp.map(function (p) { return punto(p[0], p[1]); });
    mappa.getSource('scelto').setData(ss); mondo.pulsa();
    mappa.getSource('zona').setData(vuoto());
    (PROVE_DI[g.id] || []).forEach(function (p) { if (p[3] >= 0) zz[p[3]] = 1; });
    if (Object.keys(zz).length) leggiFile('zone.json').then(function (d) {
      if (!d || aperto !== g || !mappa.getSource('zona')) return;
      mappa.getSource('zona').setData({ type: 'FeatureCollection', features: Object.keys(zz).filter(function (i) { return d.zone[i] && d.zone[i].length; }).map(function (i) {
        return { type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: d.zone[i].map(function (a) {
          var u = a[a.length - 1]; return [u && (u[0] !== a[0][0] || u[1] !== a[0][1]) ? a.concat([a[0]]) : a];
        }) } };
      }) });
    });
    if (!conVolo || !pp.length) return;
    var fermo = matchMedia('(prefers-reduced-motion: reduce)').matches, s = 90, n = -90, o = 180, e = -180;
    pp.forEach(function (p) { s = Math.min(s, p[0]); n = Math.max(n, p[0]); o = Math.min(o, p[1]); e = Math.max(e, p[1]); });
    if (pp.length === 1 || (n - s < 0.5 && e - o < 0.5)) vola({ center: [pp[0][1], pp[0][0]], zoom: Math.max(mappa.getZoom(), 4.5), duration: fermo ? 0 : 1500 });
    else if (e - o > 170) vola({ center: [g.lon, g.lat], zoom: 1.4, duration: fermo ? 0 : 1500 });   // prove in tutto il mondo: si guarda il globo
    else {
      /* se lo spazio libero fra pannello e scheda è poco, fitBounds non si muove: allora si va al centro delle prove */
      var vista0 = null; try { vista0 = mappa.cameraForBounds([[o, s], [e, n]], { padding: 40, maxZoom: 6 }); } catch (er) {}
      vola({ center: vista0 ? vista0.center : [(o + e) / 2, (s + n) / 2], zoom: vista0 ? Math.min(vista0.zoom, 6) : 2.5, duration: fermo ? 0 : 1500 });
    }
  }
  /* sposta la mappa senza aprire la scheda: per le tappe dei percorsi guidati */
  function volaA(id) { var g = PER_ID[id]; if (!g) return; if (aperto || vista) chiudi(); aperto = null; segna(g, true); }

  /* ---------- scheda di un gioco ---------- */
  function apri(id, conVolo) {
    var g = PER_ID[id]; if (!g) return;
    aperto = g; vista = null; provato = {};
    try { history.replaceState(null, '', '#luogo=' + encodeURIComponent(id)); } catch (e) {}
    $('scheda').hidden = false; disegnaScheda(g); $('scheda').scrollTop = 0; spazioPannello(); segna(g, conVolo); $('scheda').focus();
  }
  function collegamento(t, u) { return /^https?:\/\//.test(u || '') ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(t) + '</a>' : esc(t); }
  function sezione(titolo, corpo, classe) { return corpo ? '<section class="sc-parte' + (classe ? ' ' + classe : '') + '"><h3>' + esc(titolo) + '</h3>' + corpo + '</section>' : ''; }
  /* le prove del gioco, raccolte per luogo e per tipo: «Antico Egitto · oggetto · 2970–301 a.C. · 120 prove» */
  function proveHTML(g, T, sc) {
    var gruppi = {}, lista = [], senzaData = 0;
    (PROVE_DI[g.id] || []).forEach(function (p) {
      var mia = sc && sc.prove && p[8] != null ? sc.prove[p[8]] : null;
      var luogo = mia && mia.luogo ? mia.luogo : p[3] >= 0 ? ((T && T.zone[p[3]]) || (ZONE[p[3]] || [])[0] || '') : '';
      var paese = paeseNome(p[7]);
      if (luogo && paese && luogo.indexOf(paese) < 0 && p[3] < 0) luogo += ', ' + paese;
      if (!luogo) luogo = paese || tr('luogo non indicato');
      var k = mia ? 'm' + p[8] : luogo + '|' + p[6], x = gruppi[k];
      if (!x) { x = gruppi[k] = { luogo: luogo, tipo: p[6], da: null, a: null, n: 0, nota: mia && mia.nota, fonte: mia && mia.fonte, zona: p[3] >= 0 || p[3] === -2 }; lista.push(x); }
      x.n++;
      if (p[4] == null) senzaData++;
      else { x.da = x.da == null ? p[4] : Math.min(x.da, p[4]); x.a = x.a == null ? p[5] : Math.max(x.a, p[5] == null ? p[4] : p[5]); }
    });
    if (!lista.length) return '';
    lista.sort(function (a, b) { return (a.da == null) - (b.da == null) || (a.da - b.da) || (a.luogo < b.luogo ? -1 : 1); });
    function riga(x) {
      return '<li><strong>' + esc(x.luogo) + '</strong>' + (x.zona ? ' <span class="nota">(' + esc(tr('in questa zona')) + ')</span>' : '') + ' · ' + esc(provaNome(x.tipo)) +
        (x.da != null ? ' · ' + esc(Logica.periodo(x.da, x.a, lingua)) : ' · ' + esc(tr('senza data'))) + (x.n > 1 ? ' · ' + esc(metti(tr('{n} prove'), { n: x.n })) : '') +
        (x.nota ? '<br><span class="sc-nota-prova">' + esc(x.nota) + '</span>' : '') +
        (x.fonte && x.fonte.t ? '<br><span class="nota">' + esc(tr('Fonte')) + duePunti() + collegamento(x.fonte.t, x.fonte.url) + '</span>' : '') + '</li>';
    }
    var prime = lista.slice(0, 8), altre = lista.slice(8);
    return '<ul class="sc-prove">' + prime.map(riga).join('') + '</ul>' +
      (altre.length ? '<details><summary>' + esc(metti(tr('Altri {n} luoghi'), { n: altre.length })) + '</summary><ul class="sc-prove">' + altre.map(riga).join('') + '</ul></details>' : '') +
      '<p class="nota">' + esc(tr('Dove una prova è stata trovata non è per forza dove il gioco è nato.')) + '</p>';
  }
  function chiHTML(g) {
    var c = g.chi; if (!c) return '';
    var righe = [['e', tr('Età')], ['g', tr('Chi')], ['c', tr('Ceto')], ['s', tr('Dove')]].map(function (x) {
      var v = (c[x[0]] || []).map(function (n) { return chiNome(x[0], n); }).filter(Boolean);
      return v.length ? '<li><strong>' + esc(x[1]) + duePunti() + '</strong>' + esc(v.join(', ')) + '</li>' : '';
    }).join('');
    return righe ? '<ul class="sc-chi">' + righe + '</ul><p class="nota">' + esc(tr('Così dicono le prove raccolte: chi non compare può aver giocato lo stesso.')) + '</p>' : '';
  }
  function datiHTML(g) {
    var d = [];
    if (g.giocatori) d.push([tr('Giocatori'), String(g.giocatori).replace('-', '–')]);
    if (g.eta) d.push([tr('Età'), metti(tr('da {n} anni'), { n: g.eta })]);
    if (g.minuti) d.push([tr('Durata'), metti(tr('circa {n} minuti'), { n: g.minuti })]);
    if (g.dove && g.dove.length) d.push([tr('Dove si gioca'), [].concat(g.dove).map(doveNome).filter(Boolean).join(', ')]);
    if (g.serve && g.serve.length) d.push([tr('Che cosa serve'), g.serve.map(cosaNome).filter(Boolean).join('; ')]);
    return d.length ? '<dl class="sc-dati">' + d.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' : '';
  }
  /* «Ascolta la scheda»: pezzo comune (voce.js), solo con le voci del dispositivo. Legge il nome e i testi con la classe «da-leggere»;
     un testo rimasto in inglese non si legge con la voce di un'altra lingua. */
  function localeVoce() { return { it: 'it-IT', en: 'en-GB', es: 'es-ES', fr: 'fr-FR', ca: 'ca-ES' }[lingua] || lingua; }
  /* le regole come le riporta la fonte, per i giochi senza scheda: regole.js (proprio di questo atlante) */
  var regoleFonte = typeof Regole !== 'undefined' ? Regole.collega({ tr: tr, esc: esc, metti: metti, leggi: leggiFile, duePunti: duePunti, lingua: function () { return lingua; } }) : null;
  var voceDi = '', voceScheda = typeof Voce !== 'undefined' ? Voce.collega({ radice: $('scheda-corpo'), selettore: 'h2, .da-leggere', tr: tr, locale: localeVoce,
    salta: function (el) { return !!el.lang && el.lang !== lingua; } }) : null;
  function disegnaScheda(g) {
    var l = lingua, T = pronti[l], sc = T && T.schede[g.id], h = '';
    if (voceScheda && voceDi !== g.id + ' ' + l) voceScheda.ferma();   // la scheda si ridisegna anche quando arrivano testi e fonti: la lettura si ferma solo se cambia gioco o lingua
    voceDi = g.id + ' ' + l;
    if (!T && !provato[l]) {
      provato[l] = 1;
      testiLingua(l).then(function (x) { if (!x.mancano) pronti[l] = x; else provato[l] = x; if (aperto === g && lingua === l) disegnaScheda(g); });
    }
    if (!T && provato[l] && provato[l] !== 1) T = provato[l];   // rete assente: si mostra quello che c'è
    if (T && !sc) sc = T.schede[g.id];
    if (!fontiDati && !fontiChieste) { fontiChieste = true; leggiFile('fonti.json').then(function (d) { fontiChieste = false; if (d) { fontiDati = d; if (aperto) disegnaScheda(aperto); } }); }
    var doveQuando = (g.anno != null ? tr('Prova più antica') + duePunti() + Logica.annoTesto(g.anno, l) : tr('Prove senza data')) + (g.paese ? ', ' + paeseNome(g.paese) : '');
    var sotto = (g.tipi || []).map(tipoNome).filter(Boolean);
    h += '<h2 translate="no">' + esc(nome(g)) + '</h2>' +
      '<p class="sc-sotto"><span class="pallino" style="background:' + esc(COLORI[g.fam] || COLORI.altro) + '" aria-hidden="true"></span>' + esc(famNome(g.fam)) + (sotto.length ? ' (' + esc(sotto.join(', ')) + ')' : '') + ' · ' + esc(doveQuando) + '</p>' +
      /* «Affidabilità visibile»: pezzo comune (affidabilita.js); qui si dice quali campi contano e quanto */
      Affidabilita.blocco(g.scheda || g.rf ? Object.assign({ comeSiGioca: 1 }, g) : g, { campi: [['scheda', 3], 'anno', 'paese', 'regole', 'chi', 'comeSiGioca'], fonti: (g.nf || 0) + (sc && sc.fonti ? sc.fonti.length : 0) + (Seconda.confermata(g) ? 1 : 0), controllata: g.controllata, manoDiPersona: g.scheda && g.ia === false }, tr, l);
    if (g.gioca && partite) h += '<div class="sc-gioca">' + partite.miniatura(g.gioca) + '<p><button type="button" class="gioca-subito" data-fa="gioca">' + esc(tr('Gioca adesso')) + '</button> ' +
      '<button type="button" data-fa="stampa">' + esc(tr('Stampa e gioca')) + '</button></p></div>';
    if (sc) {
      h += (voceScheda ? voceScheda.bottone() : '') + (sc.breve ? '<p class="sc-breve da-leggere">' + esc(sc.breve) + '</p>' : '') + datiHTML(g) +
        sezione(tr('La storia'), sc.storia ? '<p>' + esc(sc.storia) + '</p>' : '', 'sc-letta') +
        sezione(tr('Come si gioca'), (g.gioca && partite ? partite.regole(g.gioca) : (sc.regole && sc.regole.length ? '<ol>' + sc.regole.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ol>' : '')) +
          (g.regole ? '<p class="sc-regole"><strong>' + esc(tr('Le regole')) + duePunti() + '</strong>' + esc(regoleNome(g.regole)) + (sc.regole_di ? (/[()]/.test(sc.regole_di) ? ' – ' + esc(sc.regole_di) : ' (' + esc(sc.regole_di) + ')') : '') + '</p>' : ''), 'sc-letta') +
        sezione(tr('Con quello che hai'), sc.improvvisa ? '<p>' + esc(sc.improvvisa) + '</p>' : '', 'sc-letta') +
        sezione(tr('Lo sapevi?'), sc.curiosita ? '<p>' + esc(sc.curiosita) + '</p>' : '', 'sc-letta') +
        sezione(tr('Da sapere'), sc.attenzione ? '<p>' + esc(sc.attenzione) + '</p>' : '', 'sc-attenzione sc-letta') +
        sezione(tr('Le fonti non sono d\'accordo'), sc.disaccordo ? '<p>' + esc(sc.disaccordo) + '</p>' : '', 'sc-disaccordo sc-letta');
    } else {
      var mio = T && T.testi[g.id], en = !mio && pronti.en && pronti.en.testi[g.id];
      if (T && !mio && l !== 'en' && !pronti.en && !provato.en) { provato.en = 1; testiLingua('en').then(function (x) { if (!x.mancano) pronti.en = x; if (aperto === g) disegnaScheda(g); }); }
      if (mio) h += (voceScheda ? voceScheda.bottone() : '') + '<p class="sc-breve da-leggere">' + esc(mio) + '</p><p class="nota">' + esc(tr('Descrizione del Ludii Games Database.')) + (l !== 'en' ? ' ' + esc(tr('Tradotta dall\'inglese con l\'intelligenza artificiale, non ancora riletta da una persona.')) : '') + '</p>';
      else if (en) h += '<p class="sc-breve" lang="en">' + esc(en) + '</p><p class="nota">' + esc(tr('Descrizione del Ludii Games Database, in inglese: la traduzione non è ancora pronta.')) + '</p>';
      else if (!T) h += '<p class="nota">' + esc(tr('Sto caricando i testi…')) + '</p>';
      else if (T.mancano) h += '<p class="nota">' + esc(tr('Per leggere i testi serve la rete, oppure salva l\'atlante per l\'uso senza rete.')) + '</p>';
      if (g.regole) h += '<p class="sc-regole"><strong>' + esc(tr('Le regole')) + duePunti() + '</strong>' + esc(regoleNome(g.regole)) + '</p>';
      h += (g.rf && regoleFonte ? regoleFonte.blocco(g) : '') + '<p class="nota">' + esc(g.rf && regoleFonte ? tr('Questo gioco non ha ancora una scheda scritta dall\'atlante: qui trovi le regole come le riporta la fonte, le prove e le fonti.') : tr('Questo gioco non ha ancora una scheda scritta dall\'atlante: qui trovi le prove e le fonti.')) + '</p>';
    }
    h += sezione(tr('Dove e quando: le prove'), proveHTML(g, T, sc)) +
      sezione(tr('Chi giocava'), chiHTML(g)) +
      (g.alias && g.alias.length ? sezione(tr('Altri nomi'), '<p>' + esc(g.alias.join(', ')) + '</p>') : '') + (g.wd && typeof Seconda !== 'undefined' ? Seconda.blocco(g, { tr: tr, metti: metti, esc: esc, lingua: l, paese: paeseNome }) : '');
    /* fonti: quelle della scheda, poi la bibliografia raccolta da Ludii per questo gioco */
    var ff = [];
    if (sc && sc.fonti) sc.fonti.forEach(function (f) { if (f && f.t) ff.push(collegamento(f.t, f.url)); });
    if (fontiDati) ((fontiDati.giochi || {})[g.id] || []).forEach(function (i) { var f = (fontiDati.fonti || {})[i]; if (f) ff.push(collegamento(f[0], f[1])); }); if (g.wd && typeof Seconda !== 'undefined') ff.push(Seconda.fonte(g, collegamento));
    h += '<details class="sc-fonti"><summary>' + esc(metti(tr('Fonti ({n})'), { n: ff.length + (g.nostra ? 0 : 1) })) + '</summary><ul>' +
      (g.nostra ? '' : '<li>' + collegamento('Ludii Games Database: ' + (typeof g.nome === 'string' ? g.nome : g.nome.en || nome(g)), (g.fonte || {}).url) + ' (MIT)</li>') +
      ff.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></details>' +
      (sc && g.ia !== false ? '<p class="nota">' + esc(tr('Testo scritto con l\'intelligenza artificiale, non ancora riletto da un esperto.')) + '</p>' : '') +
      /* «Nei dintorni, dagli altri atlanti»: pezzo comune del Metodo Atlanti (ponte.js); si riempie dopo */
      '<div id="ponte" class="ponte"></div>' +
      /* link alle app migliori e «Correggi alla fonte»: pezzo comune (collegamenti.js) */
      Collegamenti.app({ qid: g.wd ? null : g.wikidata, lingueWiki: g.lw, temi: [] }, tr, l) + Collegamenti.correggi({ qid: g.wd ? null : g.wikidata, ritorna: false }, tr) +   // con una seconda fonte i collegamenti stanno già nel suo riquadro; ritorna: false perché il giro mensile rilegge da Wikidata solo le lingue delle voci, non i fatti della scheda
      /* «I miei giochi»: pezzo comune (miei.js); si riempie dopo */
      (miei ? miei.blocco() : '') +
      '<p class="sc-fine"><button type="button" data-fa="condividi">' + esc(tr('Condividi')) + '</button> ' + (typeof PerScuola !== 'undefined' ? PerScuola.bottoneCita(tr) : '') + '</p>' +   // «Cita questa scheda»: pezzo comune (per_scuola.js); la riga della citazione è uno <span>, sta bene in un paragrafo
      /* «Segnala un errore»: pezzo comune (segnala.js), mail già pronta all'indirizzo comune degli atlanti */
      (typeof Segnala !== 'undefined' ? Segnala.bottone({ atlante: 'Atlante dei Giochi del Mondo', nome: nome(g), id: g.id, url: location.origin + location.pathname + '#luogo=' + encodeURIComponent(g.id), lingua: l }, tr) : '');
    $('scheda-corpo').innerHTML = h; if (g.rf && regoleFonte) regoleFonte.riempi($('scheda-corpo'), g);
    if (typeof PerScuola !== 'undefined') PerScuola.cita($('scheda-corpo'), { nome: nome(g), atlante: tr('Atlante dei Giochi del Mondo'), indirizzo: INDIRIZZO + '#luogo=' + encodeURIComponent(g.id), lingua: l }, tr);
    $('scheda-corpo').querySelectorAll('.sc-letta > h3, .sc-letta p:not(.nota), .sc-letta li').forEach(function (n) { n.classList.add('da-leggere'); });
    if (voceScheda) voceScheda.disegna();
    if (miei) miei.scheda($('scheda-corpo'), g);
    /* atlante: la sigla della serie in ponte.js ATLANTI; i dintorni sono quelli della prova più antica, solo se è un punto preciso */
    if (typeof Ponte !== 'undefined' && g.lat != null && !g.approssimato) Ponte.collega({ contenitore: $('ponte'), tr: tr, lingua: l, atlante: 'giochi-del-mondo', raggio: 30, lat: g.lat, lon: g.lon });
  }
  function condividi(b) {
    var url = location.href, t = aperto ? nome(aperto) : document.title;
    if (navigator.share) navigator.share({ title: t, url: url }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { b.textContent = tr('Collegamento copiato'); });
  }

  /* ---------- le altre viste del riquadro: «Con quello che hai», «Stampa e gioca», conti onesti, fonti ---------- */
  function mostraVista(v, html) {
    aperto = null; vista = v; if (voceScheda) voceScheda.ferma();
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    if (mappa && pronta) { mappa.getSource('scelto').setData(vuoto()); mappa.getSource('zona').setData(vuoto()); }
    var era = $('scheda').hidden;
    $('scheda').hidden = false; $('scheda-corpo').innerHTML = html; spazioPannello();
    if (era) { $('scheda').scrollTop = 0; $('scheda').focus(); }
  }
  function leggiHo() { try { var x = JSON.parse(localStorage.getItem('giochi-del-mondo-ho')); if (x && Array.isArray(x.ho)) return { ho: x.ho.filter(function (c) { return COSE.indexOf(c) >= 0; }), q: Number(x.q) || 0 }; } catch (e) {} return { ho: [], q: 0 }; }
  function vistaHo() {
    var s = leggiHo(), trovati = Logica.conQuelloCheHai(giochi, s.ho, s.q).sort(perNome);
    mostraVista('ho', '<h2>' + esc(tr('Con quello che hai')) + '</h2><p>' + esc(tr('Dimmi che cosa hai sotto mano: ti dico a quali giochi puoi giocare subito, senza comprare niente.')) + '</p>' +
      '<fieldset class="ho-cose"><legend>' + esc(tr('Che cosa hai?')) + '</legend>' + COSE.map(function (c) {
        return '<label class="spunta"><input type="checkbox" data-ho="' + c + '"' + (s.ho.indexOf(c) >= 0 ? ' checked' : '') + '> <span>' + esc(cosaNome(c)) + '</span></label>';
      }).join('') + '</fieldset>' +
      '<p><label>' + esc(tr('Quanti siete?')) + ' <select id="ho-quanti">' + [[0, tr('Non importa')], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [6, tr('5 o più')]].map(function (x) {
        return '<option value="' + x[0] + '"' + (s.q === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label></p>' +
      '<p class="conto" role="status">' + esc(!s.ho.length && !trovati.length ? tr('Scegli almeno una cosa.') : !trovati.length ? tr('Con queste cose non ho trovato giochi: prova ad aggiungerne una.') : trovati.length === 1 ? tr('1 gioco') : metti(tr('{n} giochi'), { n: trovati.length })) + '</p>' +
      '<ul class="elenco ho-elenco">' + trovati.map(voceElenco).join('') + '</ul>' +
      '<p class="nota">' + esc(metti(tr('Cerco solo fra i {n} giochi che hanno una scheda scritta dall\'atlante.'), { n: conti.schede || 0 })) + '</p>');
  }
  function vistaStampa() {
    mostraVista('stampa', '<h2>' + esc(tr('Stampa e gioca')) + '</h2><p>' + esc(tr('Un foglio per gioco: il tavoliere, le pedine da ritagliare e le regole. I tavolieri li ha disegnati questo atlante: si possono copiare e stampare liberamente.')) + '</p>' + (typeof Insegnante !== 'undefined' ? '<p class="nota"><strong>' + esc(tr('Per la scuola')) + '.</strong> ' + esc(tr('Cinque giochi con la scheda per l\'insegnante: una pagina per preparare l\'ora in classe, e il foglio da fotocopiare.')) + '</p>' : '') +
      '<ul class="stampa-elenco">' + Motore.ordine.map(function (k) {
        return '<li>' + partite.miniatura(k) + '<strong>' + esc(tr(Partite.INFO[k].nome)) + '</strong><span class="nota">' + esc(tr(Partite.INFO[k].dove)) + '</span>' +
          '<button type="button" data-stampa="' + k + '">' + esc(tr('Stampa')) + '</button>' + (giochi.length && typeof Insegnante !== 'undefined' && Insegnante.ha(k) ? '<button type="button" data-insegnante="' + k + '">' + esc(tr('Scheda per l\'insegnante')) + '</button>' : '') + '</li>';
      }).join('') + '</ul>');
  }
  function numero(n) { try { return Number(n).toLocaleString(lingua); } catch (e) { return String(n); } }
  function vistaConti() {
    var c = conti, perParte = {}, senzaScheda = (c.giochi || 0) - (c.schede || 0), tradotte = 0;
    giochi.forEach(function (g) { Logica.parti(g).forEach(function (p) { perParte[p] = (perParte[p] || 0) + 1; }); });
    function r(t, n) { return '<li><strong>' + esc(numero(n)) + '</strong> ' + esc(t) + '</li>'; }
    mostraVista('conti', '<h2>' + esc(tr('Quanti giochi ci sono, e che cosa manca')) + '</h2>' +
      '<p>' + esc(tr('Un atlante «completo» dei giochi non esiste: questo dice con i numeri che cosa contiene e che cosa no.')) + '</p>' +
      '<h3>' + esc(tr('Che cosa c\'è')) + '</h3><ul class="conti">' +
      r(tr('giochi'), c.giochi || 0) + r(tr('prove storiche: dove e quando un gioco è attestato'), c.prove || 0) +
      r(tr('schede scritte dall\'atlante, nelle cinque lingue'), c.schede || 0) + r(tr('giochi con le regole come le riporta la fonte'), c.regoleFonte || 0) + r(tr('giochi che si giocano qui, contro l\'atlante o in due'), Motore.ordine.length) + '</ul>' +
      '<h3>' + esc(tr('Per parte del mondo')) + '</h3><ul class="conti">' + PARTI.map(function (p) { return r(parteNome(p), perParte[p] || 0); }).join('') + '</ul>' +
      '<h3>' + esc(tr('Che cosa manca')) + '</h3><ul class="conti-manca">' +
      '<li>' + esc(metti(tr('{n} giochi non hanno ancora una scheda scritta dall\'atlante: hanno la descrizione breve della fonte, le prove e le fonti; {m} hanno anche le regole come le riporta la fonte.'), { n: numero(senzaScheda), m: numero(c.regoleFonte || 0) })) + '</li>' +
      '<li>' + esc(metti(tr('{n} prove non hanno una data, {m} indicano solo una zona e non un punto preciso, {k} non dicono il luogo.'), { n: numero(c.senzaData || 0), m: numero(c.conZona || 0), k: numero(c.senzaLuogo || 0) })) + '</li>' +
      '<li>' + esc(metti(tr('La fonte principale, il Ludii Games Database, non è più aggiornata dal giorno {d}: ciò che è stato scoperto dopo qui non c\'è.'), { d: dataBreve(c.ludiiFermoAl) })) + '</li>' +
      '<li>' + esc(metti(tr('{n} giochi di Ludii sono rimasti fuori perché non hanno né una prova né un luogo.'), { n: numero(c.ludiiSenzaProve || 0) })) + '</li>' +
      '<li>' + esc(tr('Quasi tutti i giochi sono da tavolo. I giochi di strada, di cortile e di abilità sono pochi; mancano del tutto i giochi di carte, i domino e gli sport.')) + '</li>' +
      '<li>' + esc(tr('Molti giochi dell\'Africa, dell\'Asia, delle Americhe e dell\'Oceania sono noti solo dal racconto di viaggiatori, missionari e funzionari delle colonie: la data è quella del racconto, non l\'età del gioco.')) + '</li>' +
      '<li>' + esc(tr('I testi sono scritti con l\'intelligenza artificiale a partire dalle fonti e non sono ancora stati riletti da studiosi né da persone di madrelingua.')) + '</li></ul>');
  }
  function dataBreve(d) { try { return new Date(d + 'T12:00:00').toLocaleDateString(lingua, { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d || ''; } }
  function vistaFonti() {
    mostraVista('fonti', '<h2>' + esc(tr('Fonti e licenze')) + '</h2><ul class="crediti">' + CREDITI.map(function (c) {
      return '<li><a href="' + esc(c[1]) + '" target="_blank" rel="noopener noreferrer">' + esc(c[0]) + '</a> — ' + esc(c[2] === 'public domain' ? tr('pubblico dominio') : c[2]) + (typeof PerScuola !== 'undefined' ? PerScuola.riuso(c[3], tr) : '') + '</li>';
    }).join('') + '</ul><p>' + esc(tr('I giochi, le prove e le loro fonti vengono dal Ludii Games Database. Le schede sono scritte per questo atlante a partire da quelle fonti e da altre, elencate in fondo a ogni scheda.')) + '</p>' +
      '<p>' + esc(tr('I tavolieri, le pedine e il motore delle partite sono fatti da questo atlante: nessun disegno è copiato.')) + '</p>' +
      '<p>' + esc(tr('Qui non si gioca d\'azzardo: niente soldi, niente premi, nemmeno finti.')) + '</p>');
  }
  function vistaFoglio() { if (typeof PerScuola === 'undefined') return; mostraVista('foglio', PerScuola.foglio({ atlante: tr('Atlante dei Giochi del Mondo'), indirizzo: INDIRIZZO, dice: ['posizione', 'ricerca', 'ia'], altre: ['Qui non si gioca d\'azzardo: niente soldi, niente premi, nemmeno finti.'] }, tr)); try { history.replaceState(null, '', '#famiglie'); } catch (e) {} $('scheda-corpo').querySelector('.foglio-stampa').onclick = function () { PerScuola.stampa(); }; }   // pezzo comune (per_scuola.js); in «dice» solo ciò che è vero qui: la posizione non esce dal dispositivo (vicino.js), i testi sono scritti con l'IA; niente traduttore al volo. «ricerca»: con nelMondo le parole vanno a Nominatim, solo con Invio o toccando la riga (ricerca.js). L'indirizzo tiene #famiglie finché il foglio è aperto
  var VISTE = { ho: vistaHo, stampa: vistaStampa, conti: vistaConti, fonti: vistaFonti, foglio: vistaFoglio };

  /* città o paese fuori dall'atlante: la mappa ci vola e mette la puntina */
  var puntina = null;
  function volaSu(m) {
    $('cerca').value = ''; filtra();   // il nome di una città non filtra l'elenco
    if (!mappa) return;
    if (m.limiti) mappa.fitBounds(m.limiti, { padding: 60, maxZoom: 8 }); else mappa.flyTo({ center: [m.lon, m.lat], zoom: 6 });
    if (!puntina) { var el = document.createElement('div'); el.className = 'puntina'; puntina = new maplibregl.Marker({ element: el }); }
    puntina.setLngLat([m.lon, m.lat]).addTo(mappa);
  }
  function chiudi() {
    if (voceScheda) voceScheda.ferma();
    $('scheda').hidden = true; aperto = null; vista = null; spazioPannello();
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    if (mappa && pronta) { mappa.getSource('scelto').setData(vuoto()); mappa.getSource('zona').setData(vuoto()); }
    if (typeof Omonimi !== 'undefined') Omonimi.togli(mappa);
  }
  function disegnaDelGiorno() {
    if (!partite) return;
    var k = partite.delGiorno(), x = Partite.INFO[k];
    $('del-giorno').textContent = tr('Gioco del giorno') + duePunti() + tr(x.nome) + ' (' + tr(x.dove) + ')';
  }

  /* ---------- le sfide (i quiz comuni a tutti gli atlanti, con le parole e i giochi propri di questo) ---------- */
  var QUANTE = { piccoli: 3, ragazzi: 4, grandi: 4 };
  /* «Di che famiglia è?»: un gioco con la scheda, e le famiglie come risposte */
  function sfidaFamiglia(voci, fascia, rng) {
    var buone = voci.filter(function (g) { return g.scheda && g.fam !== 'altro'; });
    var fam = FAMIGLIE.filter(function (f) { return f !== 'altro' && (conti.famiglie || {})[f]; });
    if (buone.length < 8 || fam.length < QUANTE[fascia]) return null;
    var g = buone[Math.floor(rng() * buone.length)], altre = fam.filter(function (f) { return f !== g.fam; }), scelte = [g.fam], i, j, x;
    while (scelte.length < QUANTE[fascia]) scelte.push(altre.splice(Math.floor(rng() * altre.length), 1)[0]);
    for (i = scelte.length - 1; i > 0; i--) { j = Math.floor(rng() * (i + 1)); x = scelte[i]; scelte[i] = scelte[j]; scelte[j] = x; }
    return { tipo: 'famiglia', testo: 'Di che famiglia è {nome}?', dati: { nome: nome(g) }, soggetto: g.id,
      spiega: Logica.nellaLingua(g.testo, lingua) || '', scelte: scelte.map(function (f) { return { testo: famNome(f), giusta: f === g.fam }; }) };
  }
  /* tre indizi per il mistero del giorno, tutti dai dati: famiglia, tempo, paese di oggi della prova più antica */
  function indizi(g) {
    if (!g.scheda || g.anno == null || !g.paese || g.fam === 'altro') return null;
    return [metti(tr('Sono un gioco di questa famiglia: {f}.'), { f: famNome(g.fam) }),
      metti(tr('La mia prova più antica è di questo tempo: {a}.'), { a: Logica.annoTesto(g.anno, lingua) }),
      metti(tr('Quella prova è stata trovata in questo paese di oggi: {p}.'), { p: paeseNome(g.paese) })];
  }

  /* ---------- avvio ---------- */
  function avvia() {
    LINGUE.forEach(function (x) { var o = document.createElement('option'); o.value = x[0]; o.textContent = x[1]; $('lingua').appendChild(o); });
    var salvata = leggiSalvato('giochi-del-mondo-lingua'), nelLink = /[?&]lingua=/.test(location.search);
    lingua = Logica.linguaIniziale(location.search, salvata, navigator.language);
    if (nelLink) salva('giochi-del-mondo-lingua', lingua);   // chi apre un link in catalano ritrova il catalano anche dall'icona
    $('lingua').value = lingua; traduciPagina(); disegnaParti(); disegnaTempo();
    $('lingua').onchange = function () { cambiaLingua(this.value); };
    $('cerca').addEventListener('input', filtra);
    $('f-fam').onclick = function (e) { var b = e.target.closest('button[data-fam]'); if (!b) return; filtro.fam = b.dataset.fam; disegnaFamiglie(); filtra(); };
    $('f-parte').onchange = function () { filtro.parte = this.value; filtra(); };
    $('f-gioca').onchange = function () { filtro.gioca = this.checked; filtra(); };
    $('f-scheda').onchange = function () { filtro.scheda = this.checked; filtra(); };
    $('tempo').addEventListener('input', function () { if (scorre) fermaTempo(); tempoCambiato(); });
    $('tempo-via').onclick = scorriTempo;
    $('conto').onclick = function (e) { if (e.target.closest('#togli-selezione')) filtra(); };

    /* le partite: pezzo proprio di questo atlante (motore.js, tavolieri.js, partite.js). Con #gioca=oware il link apre subito la partita */
    partite = Partite.collega({ tr: tr, trv: trv, prefisso: 'giochi-del-mondo', suoni: 'kalimba', scheda: function (id) { apri(id, true); },
      dati: function (id) { var g = PER_ID[id], pp = g ? Logica.piuAntiche(PROVE_DI[g.id], g) : null; return g ? { eta: g.eta, minuti: g.minuti, anno: g.anno != null ? Logica.periodo(g.anno, pp.fine, lingua) : '', paese: pp.paesi.map(paeseNome).join(', ') } : null; } });
    $('gioca-subito').onclick = function () { if (voceScheda) voceScheda.ferma(); partite.apri(partite.delGiorno()); };
    $('scegli-gioco').onclick = function () { partite.scegli(); }; if ($('apri-rompicapo')) $('apri-rompicapo').onclick = function () { if (voceScheda) voceScheda.ferma(); partite.rompicapo(); };
    disegnaDelGiorno();

    /* le sfide: pezzo comune del Metodo Atlanti (giochi.js), qui con il nome «Sfide» perché in questo atlante «giochi» sono le voci.
       Rarità dai dati veri (più antica la prova, più rara la carta), anno per «Il più antico», tre indizi per il mistero del giorno. */
    /* durante la caccia i nomi sul globo svelerebbero la risposta: si nascondono; a fine caccia ogni strato torna com'era (Fauna, Personaggi) */
    var nomiNascosti = false, primaDellaCaccia = {};
    function nomiCaccia() {
      var manca = false;
      ['nomi-luoghi', 'scelto-anni'].forEach(function (id) {
        if (!mappa || !mappa.getLayer(id)) { manca = true; return; }
        if (nomiNascosti) {
          if (!(id in primaDellaCaccia)) primaDellaCaccia[id] = mappa.getLayoutProperty(id, 'visibility') || 'visible';
          mappa.setLayoutProperty(id, 'visibility', 'none');
        } else if (id in primaDellaCaccia) { mappa.setLayoutProperty(id, 'visibility', primaDellaCaccia[id]); delete primaDellaCaccia[id]; }
      });
      if (manca && nomiNascosti && mappa) mappa.once('styledata', nomiCaccia);
    }
    sfide = Giochi.collega({
      bottone: $('apri-giochi'), tr: tr, lingua: function () { return lingua; }, prefisso: 'giochi-del-mondo',
      voci: function () { return giochi.filter(function (g) { return g.lat != null; }); }, mappa: function () { return mappa; }, apri: function (id) { apri(id, true); },
      come: { nome: nome, sigla: function (g) { return g.paese; }, anno: function (g) { return g.anno; }, indizi: indizi, gruppo: function (g) { return g.fam; },
        luogo: function (g) { return paeseNome(g.paese); }, disegno: function (g) { return g.gioca && partite ? partite.miniatura(g.gioca) : ''; } },
      rarita: function (g) { return g.rarita; },
      perPiccoli: function (g) { return !!g.scheda; }, perRagazzi: function (g) { return !!g.scheda; },
      senza: ['nord'], extra: { famiglia: sfidaFamiglia }, titoli: { famiglia: 'Di che famiglia è?' },
      testi: { 'Giochi': 'Sfide', 'In che paese?': 'In che paese è la prova più antica?',
        'In che paese si trova {nome}?': 'In che paese di oggi è stata trovata la prova più antica di {nome}?',
        'Quale di questi è il più antico?': 'Quale di questi giochi ha la prova più antica?',
        'Trova sulla mappa: {nome}': 'Dove è stata trovata la prova più antica di {nome}?',
        'Mistero del giorno: chi sono?': 'Mistero del giorno: che gioco sono?' },
      suoni: 'kalimba',
      evento: function (tipo) {
        if (tipo !== 'caccia-inizio' && tipo !== 'caccia-fine') return;
        nomiNascosti = tipo === 'caccia-inizio'; nomiCaccia();
      }
    });
    /* «Novità del mese»: pezzo comune del Metodo Atlanti (novita.js); il file lo scrive strumenti/novita_mese.py a ogni giro */
    /* typeof: con un index.html vecchio in memoria e app.js nuovo, Novita non c'è e non deve fermare tutta l'app (Archeologico) */
    if (typeof Novita !== 'undefined') Novita.collega({
      bottone: $('apri-novita'), tr: tr, lingua: function () { return lingua; }, prefisso: 'giochi-del-mondo',
      voci: function () { return giochi; }, come: { nome: nome }, apri: function (id) { apri(id, true); },
      giochi: function () { $('apri-giochi').click(); },
      testi: { 'Gioca': 'Vai alle sfide' }
    });
    /* «Aa»: pezzo comune (testo.js); dopo un tocco il pannello cambia misura e la mappa si ricentra */
    if (typeof Testo !== 'undefined') testo = Testo.collega({ bottone: $('aa'), spazi: $('spazi'), tr: tr, cambiato: function () { spazioPannello(); } });
    /* «Qui e adesso»: pezzo comune (adesso.js). Per ora nessun gioco ha i suoi mesi nei dati, e il bottone resta nascosto:
       servirà per i giochi legati a una festa o a una stagione, quando ci sarà una fonte per ognuno */
    if (typeof Adesso !== 'undefined') adesso = Adesso.collega({ bottone: $('apri-adesso'), tr: tr, lingua: function () { return lingua; }, voci: function () { return giochi; }, come: { nome: nome },
      ci: function () { return giochi.some(function (g) { return g.mesi; }); }, apri: function (id) { apri(id, true); },
      quando: function (g, m) { return Adesso.nelMese(g.mesi, m) ? Logica.nellaLingua(g.perche, lingua) : null; } });
    /* «Vicino a me»: pezzo comune del Metodo Atlanti (vicino.js). Qui «vicino» sono le PROVE: un gioco compare con la sua prova più vicina a te */
    Vicino.collega({
      bottone: $('vicino-a-me'), stato: $('luogo-stato'), tr: tr, lingua: function () { return lingua; },
      mappa: function () { return mappa; }, maxZoom: 7,
      voci: function () { var visti = {}, v = []; prove.forEach(function (p) { if (p[1] == null || p[3] !== -1 || !PER_ID[p[0]]) return; var k = p[0] + '|' + p[1] + '|' + p[2]; if (!visti[k]) { visti[k] = 1; v.push({ id: p[0], lat: p[1], lon: p[2] }); } }); return v; },
      mostra: function (lista) {
        var visti = {}, vicini = [];
        distanze = {};
        lista.forEach(function (x) { if (visti[x.voce.id] || vicini.length >= 60) return; visti[x.voce.id] = 1; distanze[x.voce.id] = x.km; vicini.push(PER_ID[x.voce.id]); });
        $('cerca').value = ''; soloQuesti(vicini, tr('le prove più vicine a te'));
      }
    });
    /* ricerca con bandierina: pezzo comune del Metodo Atlanti (ricerca.js); qui si dice solo come sono fatti i giochi */
    Ricerca.collega({
      casella: $('cerca'), tr: tr, lingua: function () { return lingua; }, voci: function () { return giochi; },
      nomi: nomi, altro: function (g) { return [paeseNome(g.paese)]; },
      nome: nome, sigla: function (g) { return g.paese; },
      scegli: function (g) {
        apri(g.id, true);
        /* «Anelli sugli omonimi»: pezzo comune (omonimi.js): gli altri giochi con lo stesso nome hanno un anello */
        if (mappa && pronta && typeof Omonimi !== 'undefined') Omonimi.mostra(mappa, Omonimi.trova(giochi, g, function (v) { return typeof v.nome === 'string' ? [v.nome] : Object.keys(v.nome || {}).map(function (k) { return v.nome[k]; }); }));
      },
      vola: volaSu, nelMondo: true
    });
    $('apri-ho').onclick = vistaHo;
    $('apri-stampa').onclick = vistaStampa;
    $('apri-conti').onclick = function (e) { e.preventDefault(); vistaConti(); };
    $('apri-fonti').onclick = function (e) { e.preventDefault(); vistaFonti(); }; if ($('apri-foglio')) $('apri-foglio').onclick = function (e) { e.preventDefault(); vistaFoglio(); };
    $('elenco').onclick = function (e) { var b = e.target.closest('button[data-id]'); if (b) apri(b.dataset.id, true); };
    $('scheda-corpo').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.id) return apri(b.dataset.id, true);
      if (b.dataset.stampa) return partite.stampa(b.dataset.stampa); if (b.dataset.insegnante) return partite.insegnante(b.dataset.insegnante);
      if (b.dataset.fa === 'gioca' && aperto) { if (voceScheda) voceScheda.ferma(); return partite.apri(aperto.gioca); }
      if (b.dataset.fa === 'stampa' && aperto) return partite.stampa(aperto.gioca);
      if (b.dataset.fa === 'condividi') return condividi(b);
    });
    $('scheda-corpo').addEventListener('change', function (e) {
      if (vista !== 'ho') return;
      var ho = []; $('scheda-corpo').querySelectorAll('input[data-ho]:checked').forEach(function (n) { ho.push(n.dataset.ho); });
      salva('giochi-del-mondo-ho', JSON.stringify({ ho: ho, q: Number($('ho-quanti').value) || 0 }));
      var fuoco = e.target.dataset.ho; vistaHo();
      var di = fuoco ? $('scheda-corpo').querySelector('input[data-ho="' + fuoco + '"]') : $('ho-quanti'); if (di) di.focus();
    });
    $('chiudi-scheda').onclick = chiudi;
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('scheda').hidden && !(partite && partite.aperta())) chiudi(); });
    document.querySelectorAll('[data-sfondo]').forEach(function (b) { b.onclick = function () { cambiaSfondo(b.dataset.sfondo); salva('giochi-del-mondo-sfondo', b.dataset.sfondo); }; });
    $('sorpresa').onclick = function () { var g = Mappamondo.aCaso(risultati, aperto); if (g) apri(g.id, true); };   // un gioco dell'elenco, scelto dal caso: si vola fin lì
    preparaMappa();
    carica().then(function () {
      var daLink = function (primo) {   // anche a pagina già aperta: un collegamento incollato nella stessa scheda cambia gioco (prima si leggeva solo all'avvio)
        var m = location.hash.match(/luogo=([^&]+)/), id = ''; try { id = m ? decodeURIComponent(m[1]) : ''; } catch (e) {}   // un indirizzo scritto male non deve rompere la pagina
        if (id && PER_ID[id] && (primo || !aperto || aperto.id !== id)) apri(id, true); else if (/^#famiglie(?![\w-])/.test(location.hash) && vista !== 'foglio') vistaFoglio();
        try { partite.daLink(location.hash, primo); } catch (e) {}   // #gioca=, #lezione=, #rompicapo, #distanza=: un collegamento strano non deve fermare il resto dell'avvio
      };
      daLink(true); window.addEventListener('hashchange', function () { daLink(false); });
      if (sfide) sfide.sfidaPronta();   // arrivo da un link «Sfida un amico»
      if (adesso) adesso.aggiorna();
      /* i percorsi si leggono dopo i giochi: una tappa che l'atlante non conosce toglie il suo percorso */
      if (typeof Percorsi !== 'undefined') { percorsi = Percorsi.collega({ bottone: $('apri-percorsi'), tr: tr, lingua: function () { return lingua; }, locale: localeVoce, nome: function (id) { return nome(PER_ID[id]); },
        esiste: function (id) { return !!PER_ID[id]; }, vola: volaA, apri: function (id) { apri(id, true); }, percorsi: fetch('dati/percorsi.json').then(function (r) { return r.json(); }).then(function (d) { return d.percorsi; }) });
        percorsi.controllaLink(); }
    });
    /* «I miei giochi»: pezzo comune (miei.js), con le parole del tema: preferiti, «ci ho giocato», note. Tutto resta sul dispositivo */
    if (typeof Miei !== 'undefined') miei = Miei.collega({ prefisso: 'giochi-del-mondo', contenitore: $('miei'), tr: tr, lingua: function () { return lingua; }, voci: function () { return giochi; }, cambiato: filtra,
      testi: { 'I miei luoghi': 'I miei giochi', 'Visitati': 'Giocati', 'Visitato': 'Ci ho giocato' } });
    /* «I miei ricordi»: pezzo comune (ricordi.js); in chiavi TUTTO ciò che la persona ha fatto, comprese le chiavi proprie dell'atlante (le vittorie) */
    if (typeof Ricordi !== 'undefined') ricordi = Ricordi.collega({ contenitore: $('ricordi'), prefisso: 'giochi-del-mondo', tr: tr, lingua: function () { return lingua; },
      chiavi: ['giochi-del-mondo-album', 'giochi-del-mondo-mistero', 'giochi-del-mondo-vittorie', 'giochi-del-mondo-rompicapi'].concat(miei ? miei.chiavi : []), unisci: miei ? miei.unisci : {}, valida: miei ? miei.valida : {} });
    /* «Salva per l'uso senza rete»: i file di dati che NON sono già in BASE di sw.js (testi lunghi, fonti, contorni delle zone: tutte le lingue, così si può cambiare lingua anche senza rete) */
    var salvaRete = Salva.collega({ bottone: $('salva-rete'), stato: $('salva-stato'), prefisso: 'giochi-del-mondo', tr: tr, file: function () {
      var f = ['dati/luoghi.json', 'dati/prove.json', 'dati/zone.json', 'dati/fonti.json', 'dati/ponte.json', 'dati/percorsi.json'];
      Logica.ORDINE.forEach(function (l) { f.push('dati/schede-' + l + '.json', 'dati/testi-' + l + '.json'); }); if (regoleFonte) f = f.concat(regoleFonte.daSalvare(Logica.ORDINE));
      return f;
    } });
    if (salvaRete) setTimeout(salvaRete.rinfresca, 8000);   // dopo un aggiornamento riprende i file che mancano, con calma
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
    if (typeof Versione !== 'undefined') Versione.collega();   // una scheda rimasta aperta per ore si aggiorna quando ci si torna
  }
  window.App = { volaSu: volaSu, apri: apri, cambiaLingua: cambiaLingua, tr: tr, mappa: function () { return mappa; }, partite: function () { return partite; }, vista: function (v) { if (VISTE[v]) VISTE[v](); } };
  avvia();
})();
