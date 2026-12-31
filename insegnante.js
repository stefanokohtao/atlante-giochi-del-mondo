/* «Scheda per l'insegnante»: una pagina da stampare per portare un gioco in classe, e dietro il foglio «Stampa e gioca» da fotocopiare.
   Pezzo proprio di questo atlante (29/12/2026). Si comincia da cinque giochi: uno per parte del mondo, tutti con pochi pezzi e regole brevi.
   I FATTI (età, durata, anno e paese della prova più antica, da chi vengono le regole) non sono scritti qui: arrivano dalla scheda dell'atlante
   e dalle regole di partite.js, così restano uguali a quello che l'atlante dice altrove. Qui ci sono solo le proposte per la classe,
   scritte per l'atlante con l'intelligenza artificiale: non sono state provate in una classe né rilette da un insegnante, e la scheda lo dice.

   Insegnante.ha('oware')        Insegnante.giochi → ['tapatan', …]
   Insegnante.foglio('oware', { tr, trv, esc, info, gioco, dati: { eta, minuti, anno, paese }, regole, indirizzo }) → testo HTML da stampare */
var Insegnante = (function () {
  'use strict';
  /* ogni testo usato qui: prove/prova_lingue.py controlla che sia in lingue.js in tutte le lingue */
  var TESTI = ['Scheda per l\'insegnante', 'Per la scuola', 'Cinque giochi con la scheda per l\'insegnante: una pagina per preparare l\'ora in classe, e il foglio da fotocopiare.',
    'Età: dai {n} anni.', 'Una partita: circa {n} minuti.', 'In classe: a coppie, un\'ora circa per tutta l\'attività.',
    'Scheda per l\'insegnante: {nome}', 'Che cosa serve', 'Per ogni coppia, una copia del foglio della pagina seguente: il tavoliere e le regole.', 'Forbici, oppure sassolini, tappi o bottoni di due colori al posto delle pedine.',
    'Quattro monete per coppia, al posto dei dadi: si contano le teste.', 'Che cosa si impara', 'Come fare, in cinque passi',
    'Racconta: fai vedere sulla mappa dell\'atlante dove è stato trovato il gioco e quanto è antica la prova.',
    'Mostra: gioca qualche mossa davanti a tutti. La lezione «Prova tu» dell\'atlante le fa vedere una per una.',
    'Prova: a coppie, una partita senza contare chi vince, solo per capire le regole.',
    'Gioca: una o due partite vere. Chi finisce prima cambia compagno.',
    'Parlane: le domande qui sotto. Non c\'è una risposta sola.',
    'Domande per parlarne insieme', 'Da dove viene', 'La prova più antica che l\'atlante conosce: {anno}, {paese}. Dove un gioco è stato trovato non è per forza dove è nato.',
    'Proposta di questo atlante, scritta con l\'intelligenza artificiale: non è stata ancora provata in una classe né riletta da un insegnante. Se la usi, raccontaci com\'è andata con «Segnala un errore».',
    'Guardare avanti di una mossa: dove andrà l\'altro?', 'Riconoscere righe, colonne e diagonali su una griglia di nove punti.',
    'Che giochi di tre in fila sono stati trovati in molte parti del mondo: nell\'atlante ce ne sono dalle Filippine, dal Kenya e dal Ghana.',
    'Conviene occupare il centro? Perché?', 'Chi comincia è avvantaggiato?', 'Che cosa cambia rispetto al tris, dove i segni non si muovono?',
    'Fare un piano in più mosse: preparare un mulino e intanto impedire quello dell\'altro.', 'Contare: nove pedine a testa, ventiquattro punti sul tavoliere.',
    'Che un gioco può avere tre momenti diversi: posare, muovere e, con tre pedine, volare.',
    'Meglio fare subito un mulino o prepararne due insieme?', 'Che cosa succede se tutte le pedine dell\'altro sono dentro un mulino?', 'Perché con tre pedine non si può più essere bloccati?',
    'Contare e distribuire: i semi di una buca vanno uno per buca.', 'Che i semi in gioco sono sempre 48: quelli nelle buche più quelli catturati.', 'Prevedere dove cadrà l\'ultimo seme.',
    'Una regola che tiene viva la partita: non si lascia l\'altro senza semi.',
    'Quanti semi servono per essere sicuri di vincere? Perché 25?', 'Conviene tenere tanti semi in una buca sola?', 'Perché, secondo voi, c\'è la regola che obbliga a dare semi a chi non ne ha?',
    'Che una partita può essere giusta anche se i due giocatori hanno pezzi e scopi diversi.', 'Lavorare insieme: le capre si difendono coprendosi a vicenda.', 'Contare: quattro tigri, venti capre, venticinque punti sul tavoliere.',
    'È più facile vincere con le tigri o con le capre? Provate a scambiarvi.', 'Dove conviene posare le prime capre?', 'Che cosa cambia quando una capra ha un\'altra capra dietro di sé?',
    'La probabilità: con quattro monete, quante volte escono 2 teste? E quante volte 0 o 4?', 'Decidere con il caso di mezzo: quale pedina muovere con il numero uscito.',
    'Che di un gioco antico si possono ritrovare i tavolieri ma non sempre le regole: quelle di oggi sono ricostruite.',
    'Qual è il numero che esce più spesso? Provate a tirare venti volte e contate.', 'Conviene far entrare tante pedine o portarne avanti una sola?', 'Perché la rosetta al centro è una casella importante?'];
  var PASSI = ['Racconta: fai vedere sulla mappa dell\'atlante dove è stato trovato il gioco e quanto è antica la prova.', 'Mostra: gioca qualche mossa davanti a tutti. La lezione «Prova tu» dell\'atlante le fa vedere una per una.',
    'Prova: a coppie, una partita senza contare chi vince, solo per capire le regole.', 'Gioca: una o due partite vere. Chi finisce prima cambia compagno.', 'Parlane: le domande qui sotto. Non c\'è una risposta sola.'];
  /* per ogni gioco: che cosa si impara e le domande. Solo proposte: nessun fatto che non stia già nelle regole o nei dati dell'atlante */
  var SCHEDE = {
    tapatan: { impara: ['Guardare avanti di una mossa: dove andrà l\'altro?', 'Riconoscere righe, colonne e diagonali su una griglia di nove punti.',
      'Che giochi di tre in fila sono stati trovati in molte parti del mondo: nell\'atlante ce ne sono dalle Filippine, dal Kenya e dal Ghana.'],
      domande: ['Conviene occupare il centro? Perché?', 'Chi comincia è avvantaggiato?', 'Che cosa cambia rispetto al tris, dove i segni non si muovono?'] },
    mulino: { impara: ['Fare un piano in più mosse: preparare un mulino e intanto impedire quello dell\'altro.', 'Contare: nove pedine a testa, ventiquattro punti sul tavoliere.',
      'Che un gioco può avere tre momenti diversi: posare, muovere e, con tre pedine, volare.'],
      domande: ['Meglio fare subito un mulino o prepararne due insieme?', 'Che cosa succede se tutte le pedine dell\'altro sono dentro un mulino?', 'Perché con tre pedine non si può più essere bloccati?'] },
    oware: { impara: ['Contare e distribuire: i semi di una buca vanno uno per buca.', 'Che i semi in gioco sono sempre 48: quelli nelle buche più quelli catturati.', 'Prevedere dove cadrà l\'ultimo seme.',
      'Una regola che tiene viva la partita: non si lascia l\'altro senza semi.'],
      domande: ['Quanti semi servono per essere sicuri di vincere? Perché 25?', 'Conviene tenere tanti semi in una buca sola?', 'Perché, secondo voi, c\'è la regola che obbliga a dare semi a chi non ne ha?'] },
    baghchal: { impara: ['Che una partita può essere giusta anche se i due giocatori hanno pezzi e scopi diversi.', 'Lavorare insieme: le capre si difendono coprendosi a vicenda.', 'Contare: quattro tigri, venti capre, venticinque punti sul tavoliere.'],
      domande: ['È più facile vincere con le tigri o con le capre? Provate a scambiarvi.', 'Dove conviene posare le prime capre?', 'Che cosa cambia quando una capra ha un\'altra capra dietro di sé?'] },
    ur: { impara: ['La probabilità: con quattro monete, quante volte escono 2 teste? E quante volte 0 o 4?', 'Decidere con il caso di mezzo: quale pedina muovere con il numero uscito.',
      'Che di un gioco antico si possono ritrovare i tavolieri ma non sempre le regole: quelle di oggi sono ricostruite.'],
      domande: ['Qual è il numero che esce più spesso? Provate a tirare venti volte e contate.', 'Conviene far entrare tante pedine o portarne avanti una sola?', 'Perché la rosetta al centro è una casella importante?'] }
  };
  var GIOCHI = Object.keys(SCHEDE);
  function ha(k) { return Object.prototype.hasOwnProperty.call(SCHEDE, k); }
  function foglio(k, o) {
    if (!ha(k)) return '';
    var tr = o.tr, trv = o.trv, esc = o.esc, x = SCHEDE[k], d = o.dati || {}, g = o.gioco || {}, t = g.tavola || {}, riga = [], serve;
    function elenco(voci, numeri) { return '<' + (numeri ? 'ol' : 'ul') + '>' + voci.map(function (v) { return '<li>' + esc(tr(v)) + '</li>'; }).join('') + '</' + (numeri ? 'ol' : 'ul') + '>'; }
    if (Number(d.eta) > 0) riga.push(trv('Età: dai {n} anni.', { n: Number(d.eta) }));
    if (Number(d.minuti) > 0) riga.push(trv('Una partita: circa {n} minuti.', { n: Number(d.minuti) }));
    riga.push(tr('In classe: a coppie, un\'ora circa per tutta l\'attività.'));
    serve = '<li>' + esc(tr('Per ogni coppia, una copia del foglio della pagina seguente: il tavoliere e le regole.')) + '</li>' +
      (g.famiglia === 'semina' ? '<li>' + esc(trv('Servono {n} semi: vanno bene fagioli, sassolini o bottoni.', { n: 2 * g.lato * t.semi })) + '</li>' :
        '<li>' + esc(tr('Forbici, oppure sassolini, tappi o bottoni di due colori al posto delle pedine.')) + '</li>') +
      (g.famiglia === 'corsa' ? '<li>' + esc(tr('Quattro monete per coppia, al posto dei dadi: si contano le teste.')) + '</li>' : '');
    return '<div class="foglio-insegnante"><h1>' + esc(trv('Scheda per l\'insegnante: {nome}', { nome: tr(o.info.nome) })) + ' <small>' + esc(tr(o.info.dove)) + '</small></h1>' +
      '<p class="ins-riga">' + esc(riga.join(' ')) + '</p>' +
      '<h2>' + esc(tr('Che cosa serve')) + '</h2><ul>' + serve + '</ul>' +
      '<h2>' + esc(tr('Che cosa si impara')) + '</h2>' + elenco(x.impara) +
      '<h2>' + esc(tr('Come fare, in cinque passi')) + '</h2>' + elenco(PASSI, true) +
      '<h2>' + esc(tr('Domande per parlarne insieme')) + '</h2>' + elenco(x.domande) +
      '<h2>' + esc(tr('Da dove viene')) + '</h2><p>' + (d.anno && d.paese ? esc(trv('La prova più antica che l\'atlante conosce: {anno}, {paese}. Dove un gioco è stato trovato non è per forza dove è nato.', { anno: d.anno, paese: d.paese })) + ' ' : '') +
      esc(tr(o.info.regole)) + '</p>' +
      '<p class="nota">' + esc(tr('Proposta di questo atlante, scritta con l\'intelligenza artificiale: non è stata ancora provata in una classe né riletta da un insegnante. Se la usi, raccontaci com\'è andata con «Segnala un errore».')) + '</p>' +
      '<p class="foglio-firma">' + esc(o.indirizzo || '') + '</p></div>';
  }
  return { ha: ha, giochi: GIOCHI, foglio: foglio, SCHEDE: SCHEDE, TESTI: TESTI };
})();
if (typeof module !== 'undefined') module.exports = Insegnante;
