/* Atlante dei Giochi del Mondo: le regole come le riporta la fonte (29/12/2026). Proprio di questo atlante.
   Per i giochi che non hanno una scheda scritta dall'atlante, la scheda mostra le regole del Ludii Games Database (licenza MIT):
   in inglese è il testo della fonte, nelle altre lingue una traduzione fatta con l'intelligenza artificiale e dichiarata così.
   I testi stanno in dati/regole-<lingua>-<n>.json (otto file per lingua, scelti dal numero del gioco) e si leggono
   solo quando si apre una scheda: all'apertura dell'atlante non pesano. Li scrive strumenti/costruisci.py.
   Uso: Regole.collega({ tr, esc, metti, leggi, lingua }); Regole.blocco(g) dà il riquadro vuoto; Regole.riempi(radice, g) lo riempie. */
var Regole = (function () {
  'use strict';
  var PEZZI = 8, o = null;
  /* in quale file sta un gioco: il numero dopo la «l» diviso per otto, il resto */
  function pezzo(id) { var n = parseInt(String(id).replace(/^\D+/, ''), 10); return isNaN(n) ? 0 : n % PEZZI; }
  function file(id, lingua) { return 'regole-' + lingua + '-' + pezzo(id) + '.json'; }
  /* Un testo lungo si legge male tutto attaccato: va a capo alla fine di una frase quando il capoverso ha già una quarantina di parole.
     Non spezza dopo le sigle («e.g.», «No.», «St.») né davanti a una minuscola. */
  function capoversi(testo) {
    var parole = String(testo == null ? '' : testo).replace(/\s+/g, ' ').replace(/^ | $/g, '').split(' '), fuori = [], ora = [], i, p, dopo;
    if (parole.length === 1 && !parole[0]) return [];
    for (i = 0; i < parole.length; i++) {
      p = parole[i]; ora.push(p); dopo = parole[i + 1];
      if (ora.length >= 40 && dopo && /[.!?]["»”)]*$/.test(p) && p.replace(/[^A-Za-zÀ-ÿ]/g, '').length > 3 && /^[«“"(¿¡]*[A-ZÀ-ÖØ-Þ0-9]/.test(dopo) && parole.length - i - 1 >= 12) { fuori.push(ora.join(' ')); ora = []; }
    }
    if (ora.length) fuori.push(ora.join(' '));
    return fuori;
  }
  function collega(x) { o = x; return api; }
  function titolo(g) { return g.regole === 'i' ? o.tr('Che cosa si sa delle regole') : o.tr('Come si gioca, secondo la fonte'); }
  /* il riquadro, ancora vuoto: lo riempie riempi() quando il file è arrivato */
  function blocco(g) {
    if (!o || !g || !g.rf) return '';
    return '<section class="sc-parte sc-letta sc-rf" data-rf="' + o.esc(g.id) + '"><h3>' + o.esc(titolo(g)) + '</h3><p class="nota">' + o.esc(o.tr('Sto caricando le regole…')) + '</p></section>';
  }
  function html(g, v, lingua) {
    var e = o.esc, tr = o.tr, h = '<h3 class="da-leggere">' + e(titolo(g)) + '</h3>';
    if (g.regole === 'i') h += '<p class="nota">' + e(tr('Le regole non sono arrivate intere: questo è ciò che la fonte ha potuto ricavare dalle prove.')) + '</p>';
    h += capoversi(v.r).map(function (c) { return '<p class="da-leggere"' + (lingua === 'en' ? ' lang="en"' : '') + '>' + e(c) + '</p>'; }).join('');
    if (v.d) h += '<p class="sc-rf-da da-leggere"><strong>' + e(v.nota ? tr('La fonte aggiunge') : tr('Da dove vengono')) + o.duePunti() + '</strong>' + e(v.d) + '</p>';
    if (v.ref) h += '<p class="nota sc-rf-ref">' + e(tr('Riferimento dato dalla fonte')) + o.duePunti() + '<span lang="en">' + e(v.ref) + '</span></p>';
    if (v.altri) h += '<p class="nota">' + e(v.altri === 1 ? tr('La fonte riporta anche un altro regolamento di questo gioco: qui c\'è il principale.') : o.metti(tr('La fonte riporta anche altri {n} regolamenti di questo gioco: qui c\'è il principale.'), { n: v.altri })) + '</p>';
    if (v.poste) h += '<p class="nota">' + e(tr('La fonte descrive anche una posta in denaro: qui è lasciata fuori e si gioca senza.')) + '</p>';
    return h + '<p class="nota">' + e(tr('Regole del Ludii Games Database.')) + (lingua !== 'en' ? ' ' + e(tr('Tradotte dall\'inglese con l\'intelligenza artificiale, non ancora rilette da una persona.')) : '') + '</p>';
  }
  /* Riempie il riquadro del gioco g dentro radice. Se nel frattempo la scheda o la lingua sono cambiate, la risposta vecchia si butta. */
  function riempi(radice, g) {
    if (!o || !radice || !g || !g.rf) return Promise.resolve(false);
    var lingua = o.lingua(), s = radice.querySelector('.sc-rf');
    if (!s) return Promise.resolve(false);
    s.setAttribute('data-l', lingua);
    return o.leggi(file(g.id, lingua)).then(function (d) {
      var ora = radice.querySelector('.sc-rf');
      if (!ora || ora.getAttribute('data-rf') !== g.id || ora.getAttribute('data-l') !== lingua || o.lingua() !== lingua) return false;
      var v = d && d.regole && d.regole[g.id];
      if (!v || !v.r) {   /* file non arrivato ≠ regole che non esistono: si dice che serve la rete */
        ora.innerHTML = '<h3>' + o.esc(titolo(g)) + '</h3><p class="nota">' + o.esc(o.tr('Per leggere le regole serve la rete, oppure salva l\'atlante per l\'uso senza rete.')) + '</p>';
        return false;
      }
      ora.innerHTML = html(g, v, lingua);
      return true;
    });
  }
  /* i file da mettere da parte per l'uso senza rete: tutte le lingue, così si cambia lingua anche senza rete */
  function daSalvare(lingue) {
    var f = [];
    lingue.forEach(function (l) { for (var k = 0; k < PEZZI; k++) f.push('dati/regole-' + l + '-' + k + '.json'); });
    return f;
  }
  var api = { collega: collega, blocco: blocco, riempi: riempi, daSalvare: daSalvare, pezzo: pezzo, file: file, capoversi: capoversi, PEZZI: PEZZI };
  return api;
})();
if (typeof module !== 'undefined') module.exports = Regole;
