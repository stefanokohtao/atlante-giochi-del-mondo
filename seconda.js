/* «Una seconda fonte»: nelle schede dei giochi che l'atlante conosce da una fonte sola (il Ludii Games Database), che cosa dice Wikidata (CC0).
   Pezzo proprio di questo atlante (29/12/2026). I dati li prepara strumenti/seconda_fonte.py e li mette costruisci.py dentro dati/luoghi.json:
     g.wikidata  numero della voce      g.wd = { n: nome su Wikidata, m: { lingua: nome, dove è diverso }, v: { lingua: titolo della voce di Wikipedia },
                                                 p: [sigle dei paesi d'origine], c: 1 se la coppia gioco-voce è stata letta e confermata }
   Solo una coppia confermata conta fra le fonti della scheda (Seconda.confermata); le altre si mostrano dicendo che reggono solo sul nome.
   Il paese d'origine di Wikidata si mostra ACCANTO alla prova più antica dell'atlante, mai al suo posto: dove un gioco è stato trovato
   non è per forza dove è nato. Solo collegamenti: nessuna richiesta in rete, nessun testo copiato.

   Seconda.blocco(g, { tr, metti, esc, lingua, paese: function (sigla) → nome })   → testo HTML per la scheda
   Seconda.fonte(g, collegamento)                                                   → la riga per l'elenco «Fonti» (vuota se la coppia non è confermata)
   Seconda.confermata(g) → true | false
   Seconda.nome(g, lingua) → il nome su Wikidata nella lingua di chi legge, se c'è
   Seconda.wikipedia(g, lingua) → null | { url, lingua }                            (funzione pura: prove/prova_seconda.mjs) */
var Seconda = (function () {
  'use strict';
  /* ogni testo usato qui: prove/prova_lingue.py controlla che sia in lingue.js in tutte le lingue */
  var TESTI = ['Una seconda fonte', 'Wikipedia', 'Anche Wikidata, la banca dati libera sorella di Wikipedia, conosce questo gioco.', 'Anche Wikidata, la banca dati libera sorella di Wikipedia, conosce questo gioco: lo chiama «{nome}».',
    'Wikipedia (in inglese)', 'Wikipedia (in italiano)', 'Wikipedia (in spagnolo)', 'Wikipedia (in francese)', 'Wikipedia (in catalano)',
    'Paese d\'origine secondo Wikidata: {paesi}.', 'La prova più antica dell\'atlante è in un altro paese ({paese}): le due cose possono essere vere insieme, perché dove un gioco è stato trovato non è per forza dove è nato.',
    'L\'atlante ha collegato le due fonti dal nome del gioco e ha controllato le descrizioni con l\'intelligenza artificiale, non con una persona: se il collegamento è sbagliato, segnalalo.',
    'L\'atlante ha collegato le due fonti solo dal nome del gioco e dal tipo di voce: quello che Wikidata dice non basta per controllare che sia lo stesso gioco. Se il collegamento è sbagliato, segnalalo.'];
  var ORDINE = ['en', 'it', 'es', 'fr', 'ca'], IN = { en: 'Wikipedia (in inglese)', it: 'Wikipedia (in italiano)', es: 'Wikipedia (in spagnolo)', fr: 'Wikipedia (in francese)', ca: 'Wikipedia (in catalano)' };
  function qid(q) { return typeof q === 'string' && /^Q[1-9]\d{0,11}$/.test(q); }
  function piano(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  /* la voce di Wikipedia: nella lingua di chi legge se c'è; se no in un'altra, ma dicendo quale (mai un'altra lingua di nascosto) */
  function wikipedia(g, lingua) {
    var v = g && g.wd && g.wd.v, l, k;
    if (!v || typeof v !== 'object') return null;
    for (k = 0, l = [lingua].concat(ORDINE); k < l.length; k++) {
      if (typeof v[l[k]] === 'string' && v[l[k]].trim() && /^[a-z]{2,3}$/.test(l[k])) return { url: 'https://' + l[k] + '.wikipedia.org/wiki/' + encodeURIComponent(v[l[k]].trim().replace(/ /g, '_')), lingua: l[k] };
    }
    return null;
  }
  function confermata(g) { return !!(g && g.wd && g.wd.c === 1 && qid(g.wikidata)); }
  function nome(g, lingua) { var w = (g && g.wd) || {}, m = w.m; return (m && typeof m === 'object' && Object.prototype.hasOwnProperty.call(m, lingua) && typeof m[lingua] === 'string' && m[lingua]) || (typeof w.n === 'string' ? w.n : ''); }
  function a(url, testo, esc) { return '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(testo) + '</a>'; }
  function blocco(g, o) {
    if (!g || !g.wd || !qid(g.wikidata)) return '';
    var tr = o.tr, esc = o.esc, w = wikipedia(g, o.lingua), suo = nome(g, o.lingua), mio = typeof g.nome === 'string' ? g.nome : (g.nome || {}).en, paesi = (g.wd.p || []).filter(function (p) { return /^[a-z]{2}$/.test(p); }), h;
    h = '<section class="sc-seconda"><h3>' + esc(tr('Una seconda fonte')) + '</h3><p>' +
      esc(suo && piano(suo) !== piano(mio) ? o.metti(tr('Anche Wikidata, la banca dati libera sorella di Wikipedia, conosce questo gioco: lo chiama «{nome}».'), { nome: suo }) : tr('Anche Wikidata, la banca dati libera sorella di Wikipedia, conosce questo gioco.')) + '</p>' +
      '<p class="sc-seconda-link">' + a('https://www.wikidata.org/wiki/' + g.wikidata, 'Wikidata', esc) + (w ? ' · ' + a(w.url, tr(w.lingua === o.lingua ? 'Wikipedia' : IN[w.lingua]), esc) : '') + '</p>';
    if (paesi.length) {
      h += '<p>' + esc(o.metti(tr('Paese d\'origine secondo Wikidata: {paesi}.'), { paesi: paesi.map(o.paese).join(', ') }));
      if (g.paese && paesi.indexOf(g.paese) < 0) h += ' ' + esc(o.metti(tr('La prova più antica dell\'atlante è in un altro paese ({paese}): le due cose possono essere vere insieme, perché dove un gioco è stato trovato non è per forza dove è nato.'), { paese: o.paese(g.paese) }));
      h += '</p>';
    }
    return h + '<p class="nota">' + esc(tr(confermata(g) ? 'L\'atlante ha collegato le due fonti dal nome del gioco e ha controllato le descrizioni con l\'intelligenza artificiale, non con una persona: se il collegamento è sbagliato, segnalalo.' :
      'L\'atlante ha collegato le due fonti solo dal nome del gioco e dal tipo di voce: quello che Wikidata dice non basta per controllare che sia lo stesso gioco. Se il collegamento è sbagliato, segnalalo.')) + '</p></section>';
  }
  function fonte(g, collegamento) { return confermata(g) ? collegamento('Wikidata: ' + (g.wd.n || g.wikidata), 'https://www.wikidata.org/wiki/' + g.wikidata) + ' (CC0)' : ''; }
  return { blocco: blocco, fonte: fonte, wikipedia: wikipedia, confermata: confermata, nome: nome, TESTI: TESTI };
})();
if (typeof module !== 'undefined') module.exports = Seconda;
