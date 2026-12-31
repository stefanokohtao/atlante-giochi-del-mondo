/* «A distanza»: una partita fra due persone lontane, senza account e senza nessun server. Pezzo proprio di questo atlante (29/12/2026).
   Tutta la partita sta DENTRO un collegamento: il gioco, un nome a caso della partita e l'elenco delle mosse. Chi muove manda il collegamento
   all'altro con il programma che vuole (messaggi, posta); l'altro lo apre, vede la mossa, risponde e lo rimanda. Niente passa da questo atlante.
   Chi apre un collegamento non può ricevere una posizione inventata: le mosse si rigiocano una per una con le regole del motore, e una mossa
   non permessa rende il collegamento non valido. Nei giochi con i dadi il tiro lo fa il dispositivo di chi tira e viaggia nel collegamento:
   ci si fida, come a un tavolo vero.

   Il codice:  1-<gioco>-<nome della partita>-<mosse>      una mossa: «P» passo · «T2» tiro (Ur) · «T43» tiro (oca) · «Xa» posa o togli in a · «da» + «a»
   le caselle sono scritte in base 36, con una lettera sola se il tavoliere ha fino a 36 posti, con due se ne ha di più.

   Parte pura (provata da prove/prova_distanza.mjs):
     Distanza.gettone(gioco, prima, mossa, dopo) → testo della mossa      Distanza.codice(id, nome, [gettoni]) → codice
     Distanza.leggi(codice) → null | { id, nome, mosse: [gettoni], stato, ultimo }     Distanza.nome(caso) → nome a caso di una partita */
var Distanza = (function () {
  'use strict';
  /* ogni testo usato qui: prove/prova_lingue.py controlla che sia in lingue.js in tutte le lingue */
  var TESTI = ['A distanza', 'Partita a distanza: tu muovi, mandi il collegamento, e aspetti quello dell\'altro. Niente account: la partita sta tutta nel collegamento.',
    'Hai mosso. Manda la mossa a chi gioca con te.', 'Manda la mossa', 'Manda l\'invito', 'Comincia l\'altro: mandagli l\'invito.', 'Aspetti la mossa dell\'altro: quando ti arriva il suo collegamento, aprilo.',
    'Mossa mandata. Aspetti la risposta: quando ti arriva il collegamento dell\'altro, aprilo.', 'Ti hanno mandato una mossa.', 'Ti hanno invitato a una partita.', 'Ha vinto l\'altro.', 'Partita finita: manda l\'ultima mossa.',
    'Questo collegamento non è una partita valida: chiedi a chi te l\'ha mandato di mandarlo di nuovo.', 'Collegamento copiato: incollalo in un messaggio.', 'Non riesco a copiare: copia tu l\'indirizzo qui sotto.',
    'Gioco a distanza', 'Il collegamento della partita', 'Questo collegamento è vecchio: qui la partita è già più avanti.',
    'Attenzione: questo collegamento non continua la partita che hai su questo dispositivo. Chiedi a chi gioca con te di mandarlo di nuovo.', 'Partita finita.', 'Ti invito a una partita.',
    'Invito mandato. Aspetti la risposta: quando ti arriva il collegamento dell\'altro, aprilo.', 'In questa partita le tue buche sono quelle in alto.'];
  var M = typeof Motore !== 'undefined' ? Motore : (typeof require !== 'undefined' ? require('./motore.js') : null);
  var LIMITE = 3000;   // mosse al massimo in un collegamento: nessuna partita vera ci arriva
  function largo(g) { var s = g.nuova(), n = s.c ? s.c.length : s.b ? s.b.length : 36; return n <= 36 ? 1 : 2; }
  function posto(n, w) { var t = Number(n).toString(36); return w === 2 && t.length < 2 ? '0' + t : t; }
  function gettone(g, prima, m, dopo) {
    var w = largo(g);
    if (m.passa) return 'P';
    if (m.tira) return 'T' + (g.famiglia === 'oca' ? String(dopo.fatto.dadi[0]) + String(dopo.fatto.dadi[1]) : String(dopo.dado));
    if (m.da == null) return 'X' + posto(m.a, w);
    return posto(m.da, w) + posto(m.a, w);
  }
  function codice(id, nome, gettoni) { return '1-' + id + '-' + nome + (gettoni && gettoni.length ? '-' + gettoni.join('') : ''); }
  function nome(caso) { var s = '', i, r = caso || Math.random; for (i = 0; i < 6; i++) s += 'abcdefghijkmnpqrstuvwxyz23456789'.charAt(Math.floor(r() * 32)); return s; }
  /* rigioca il codice dall'inizio: ogni mossa deve essere una di quelle che il motore permette in quel momento */
  function leggi(testo) {
    var p = /^1-([a-z]{2,14})-([a-z0-9]{4,10})(?:-([A-Za-z0-9]{0,12000}))?$/.exec(String(testo || '')), g, s, w, t, i = 0, mosse = [], ultimo = null, di = null, chi = null, m, da, a, quale, e;
    if (!p || !M || !Object.prototype.hasOwnProperty.call(M.giochi, p[1])) return null;   // «constructor» non è un gioco
    g = M.giochi[p[1]]; if (g.solo) return null;
    s = g.nuova(); w = largo(g); t = p[3] || '';
    while (i < t.length) {
      if (mosse.length >= LIMITE || g.esito(s)) return null;
      quale = null; e = g.mosse(s);
      if (t[i] === 'P') { e.forEach(function (x) { if (x.passa) quale = x; }); m = quale; a = 'P'; i += 1; }
      else if (t[i] === 'T') {
        if (g.famiglia === 'oca') { da = t.substr(i + 1, 2); if (!/^[1-6]{2}$/.test(da)) return null; m = { tira: true, dadi: [Number(da[0]), Number(da[1])] }; a = 'T' + da; i += 3; }
        else { da = t.substr(i + 1, 1); if (!/^[0-4]$/.test(da) || g.famiglia !== 'corsa') return null; m = { tira: true, dado: Number(da) }; a = 'T' + da; i += 2; }
        if (!e.some(function (x) { return x.tira; })) return null;
      }
      else if (t[i] === 'X') { da = t.substr(i + 1, w); if (da.length !== w || !/^[0-9a-z]+$/.test(da)) return null; e.forEach(function (x) { if (!quale && x.da == null && !x.passa && !x.tira && x.a === parseInt(da, 36)) quale = x; }); m = quale; a = 'X' + da; i += 1 + w; }
      else {
        da = t.substr(i, w); a = t.substr(i + w, w); if (a.length !== w || !/^[0-9a-z]+$/.test(da + a)) return null;
        e.forEach(function (x) { if (!quale && x.da === parseInt(da, 36) && x.a === parseInt(a, 36)) quale = x; }); m = quale; a = da + a; i += 2 * w;
      }
      if (!m) return null;
      chi = s.t; if (!m.tira && !m.passa) { ultimo = m; di = s.t; }
      s = g.applica(s, m); mosse.push(a);
    }
    return { id: p[1], nome: p[2], mosse: mosse, stato: s, ultimo: ultimo, di: di, chi: chi };   // di: chi ha fatto l'ultima mossa sul tavoliere; chi: chi ha scritto l'ultimo gettone (anche un tiro o un passo)
  }
  return { gettone: gettone, codice: codice, leggi: leggi, nome: nome, TESTI: TESTI };
})();
if (typeof module !== 'undefined') module.exports = Distanza;
