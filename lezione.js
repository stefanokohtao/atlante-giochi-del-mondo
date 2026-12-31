/* «Prova tu» e «Rompicapo della settimana»: pezzo proprio di questo atlante (29/12/2026).
   Una lezione è una fila di passi: una posizione vera del gioco, una cosa da fare («fai tre in fila», «cattura», «ferma l'altro») e la prova,
   fatta dal motore, che la mossa toccata è quella giusta. Chi sbaglia riprova; «Mostra la mossa» la accende sul tavoliere.
   Il rompicapo è un passo solo, più difficile, con una soluzione sola: ogni settimana uno diverso, uguale per tutti.
   Le posizioni NON sono scritte a mano né copiate da libri o siti: le trova strumenti/lezioni.mjs facendo giocare il motore contro se stesso,
   e le scrive in lezioni_dati.js; prove/prova_lezione.mjs controlla che ogni passo abbia una mossa giusta e una sbagliata.
   Niente punti né premi: resta sul dispositivo solo quali rompicapi sono stati risolti.

   Parte pura (anche per Node):  Lezione.giusta(gioco, tipo, stato, mossa)   Lezione.giuste(gioco, tipo, stato)   Lezione.PIANI   Lezione.settimana(data)
   Sulla pagina:  var l = Lezione.collega({ tr, trv, esc, info, nome, regole, gioca, suona, condividi, leggi, scrivi, indirizzo });
                  l.lezione('mulino')   l.rompicapo()   l.rompicapo(12)   l.ha('mulino')   l.aperta()   l.chiudi() */
var Lezione = (function () {
  'use strict';
  /* ogni testo usato qui: prove/prova_lingue.py controlla che sia in lingue.js in tutte le lingue */
  var TESTI = ['Prova tu: {nome}', 'Lezione: prova tu', 'Passo {n} di {t}', 'Giochi con: {lato}.', 'Mostra la mossa', 'Avanti', 'Ricomincia la lezione', 'Gioca una partita', 'Torna al gioco',
    'Mossa permessa, ma qui ne serve un\'altra. Riprova.', 'Ecco la mossa: toccala.', 'Lezione finita. Ora conosci le prime mosse: prova una partita.',
    'Rompicapo della settimana', 'Rompicapo', 'Un rompicapo diverso ogni lunedì, uguale per tutti.', 'Risolto al primo colpo!', 'Risolto!', 'Mostra la soluzione', 'Ecco la soluzione.',
    'Manda il rompicapo a un amico', 'Rompicapi risolti su questo dispositivo: {n}.', 'Non è questa. Riprova.', 'Il rompicapo di questa settimana l\'hai già risolto: puoi rifarlo.',
    'Guarda questo rompicapo: {nome}', 'Collegamento copiato: incollalo in un messaggio.', 'Non riesco a copiare: copia tu questo indirizzo.', 'Gioco: {nome}', 'Tira i dadi',
    'Posa una pedina: tocca uno dei punti segnati.', 'Fatto. Si posa una pedina a testa, a turno.', 'Fatto. Le capre entrano una per turno; le tigri sono già sul tavoliere e si muovono.',
    'Fatto. I kaooa entrano uno per turno; la tigre entra dopo il primo, poi si muove.', 'Posa una pedina: tocca una delle caselle segnate.', 'Fatto. A ogni turno si posa una pedina oppure si muove una pedina già posata.',
    'Muovi una pedina: tocca la pedina, poi la casella dove vuoi andare.', 'Scrivi il tuo segno: tocca una casella vuota.', 'Fatto. Un segno a testa, a turno.',
    'Muovi una pedina: tocca la pedina, poi il punto dove vuoi andare.', 'Fatto. Si muove una pedina per turno.', 'Muovi un pezzo: tocca il pezzo, poi la casella dove vuoi andare.', 'Fatto. Si muove un pezzo per turno.',
    'Semina: tocca una delle tue buche, quelle in basso.', 'Fatto: i semi vanno uno per buca, in senso antiorario.',
    'Fatto: i semi vanno uno per buca, in senso orario. Se l\'ultimo cade in una buca dove ce ne sono già, li riprendi tutti e continui.', 'Fatto: il primo seme resta nella buca di partenza, gli altri vanno uno per buca, in senso antiorario.',
    'Per cominciare si toglie un sasso: tocca uno di quelli segnati.', 'Fatto. Poi l\'altro ne toglie uno accanto, e si comincia a saltare.', 'Scegli il punto da cui partire.', 'Fatto. Da lì si comincia a muovere.',
    'Salta un piolo sopra un altro, verso una buca vuota.', 'Fatto: il piolo saltato si toglie.',
    'Fai tre in fila con una mossa sola.', 'Tre in fila: così si vince.', 'Muovi in modo che l\'altro non possa più muovere.', 'Chiuso: l\'altro non ha più mosse. Così si vince.',
    'Fai cinque in fila con una mossa sola.', 'Cinque in fila: così si vince.', 'Scacco matto in una mossa: trovala.', 'Scacco matto: il re è attaccato e non può salvarsi.',
    'Porta il re al bordo.', 'Il re è al bordo: i difensori vincono.', 'Porta il re in un angolo.', 'Il re è in un angolo: i difensori vincono.',
    'Chiudi l\'altro: fai in modo che non possa più muovere né saltare.', 'Ultimo salto: lascia un piolo solo, proprio al centro.', 'Un piolo solo, al centro: risolto!', 'Vinci con una mossa sola.', 'Vinto!',
    'Fai un mulino: metti tre pedine in fila lungo una linea.', 'Mulino! Chi fa un mulino toglie una pedina all\'altro.', 'Ora togli una pedina all\'altro: tocca una di quelle segnate.', 'Tolta. Chi resta con due pedine ha perso.',
    'Nello yoté chi cattura toglie anche un\'altra pedina, a scelta: toccala.', 'Tolta: due pedine con una cattura sola.',
    'L\'altro sta per fare tre in fila: fermalo.', 'Fermato. Prima di muovere, guarda sempre che cosa può fare l\'altro.', 'L\'altro sta per fare un mulino: fermalo.', 'L\'altro sta per fare cinque in fila: fermalo.',
    'Fai tre in fila: metti tre pedine lungo una linea.', 'Tre in fila! Chi fa tre in fila toglie una pedina all\'altro.', 'Tre in fila!',
    'Cattura: salta sopra una pedina dell\'altro e atterra sul punto libero subito dopo.', 'Presa! La pedina saltata esce dal gioco.', 'Cattura: salta sopra una pedina dell\'altro e atterra sulla casella libera subito dopo.', 'Salta sopra un sasso dell\'altro, in riga o in colonna.', 'Preso! Nel kōnane si muove solo saltando.',
    'Cattura: chiudi una pedina dell\'altro fra due delle tue.', 'Presa! Si cattura chiudendo una pedina fra due, in riga o in colonna.', 'Cattura un pezzo dell\'altro: vai sulla sua casella.', 'Preso! Il pezzo catturato esce dal gioco.',
    'Cattura: fai finire l\'ultimo seme in una buca dell\'altro che arrivi a 2 o 3 semi.', 'Presi! I semi catturati sono tuoi.', 'Cattura: fai finire l\'ultimo seme in una buca dell\'altro che arrivi a un numero pari.',
    'Cattura: fai finire l\'ultimo seme in una tua buca vuota, con dei semi di fronte.', 'Presi! Vanno nel tuo granaio, insieme al tuo ultimo seme.',
    'È uscito {n}. Cattura: finisci su una casella dove c\'è una pedina dell\'altro.', 'Presa! La pedina dell\'altro torna all\'inizio.',
    'Fai finire l\'ultimo seme nel tuo granaio: così giochi ancora.', 'Ultimo seme nel granaio: tocca di nuovo a te.', 'È uscito {n}. Finisci su una rosetta d\'angolo: così tiri ancora.', 'Rosetta: tocca di nuovo a te.',
    'Porta una pedina sull\'ultima fila: diventa dama.', 'Dama! Da ora muove anche all\'indietro.', 'Dama! Da ora corre in avanti, indietro e di lato, di quante caselle libere vuole.',
    'Tira i dadi: tocca «Tira i dadi».', 'È uscito {n}: una pedina avanza di tanti passi.', 'Ora muovi la pedina: tocca la casella segnata, dove arriva.', 'Fatto. Ogni pedina entra, segue il suo percorso ed esce: vince chi le porta fuori tutte per primo.',
    'La pedina avanza della somma dei due dadi.', 'Tira i dadi un\'altra volta.', 'Sei arrivato su un\'oca: da lì sei avanzato ancora degli stessi punti.',
    'Trova la semina che cattura più semi.', 'È la cattura più ricca.', 'Fai un mulino con una mossa sola.', 'Mulino!',
    'Qui catturare è obbligatorio: salta sopra la pedina dell\'altro.', 'Presa! In questo gioco chi può catturare deve farlo.'];

  /* ---------- parte pura: che cosa vuol dire «mossa giusta» ---------- */
  function pezzi(s) {   // pedine in tutto: sul tavoliere e ancora in mano
    var n = 0, i;
    if (s.c) for (i = 0; i < s.c.length; i++) if (s.c[i] >= 0) n++;
    if (typeof s.mano === 'number') n += s.mano; else if (s.mano) n += s.mano[0] + s.mano[1];
    return n;
  }
  /* quanto cattura questa mossa (pedine o semi) */
  function presi(g, prima, m, dopo) {
    var chi = prima.t, L, k, a = 0, b = 0;
    if (m.togli || m.tira || m.passa || g.famiglia === 'oca') return 0;
    if (g.famiglia === 'semina') {
      if (g.id !== 'kalah' && g.id !== 'sungka') return dopo.g[chi] - prima.g[chi];
      L = g.lato;
      if (g.id === 'kalah') {   // il granaio è sul giro: dal suo aumento si tolgono i semi che la semina ci ha lasciato passando (uno ogni giro intero)
        k = m.a - chi * L; a = prima.b[m.a]; b = a >= L - k ? 1 + Math.floor((a - (L - k)) / (2 * L + 1)) : 0;
        return Math.max(0, dopo.g[chi] - prima.g[chi] - b);
      }
      for (k = 0; k < L; k++) { a += prima.b[(1 - chi) * L + k]; b += dopo.b[(1 - chi) * L + k]; }   // sungka: conto alla buona (la semina riparte più volte); nessuna lezione e nessun rompicapo lo usa
      return Math.max(0, a - b);
    }
    if (g.famiglia === 'corsa') return m.p != null ? 1 : 0;
    return Math.max(0, pezzi(prima) - pezzi(dopo));
  }
  function dame(s, chi) { var n = 0, i; for (i = 0; i < s.c.length; i++) if (s.c[i] >= 2 && s.c[i] % 2 === chi) n++; return n; }
  /* la mossa riesce in quello che il gioco chiede: vince, oppure fa un mulino */
  function riesce(g, prima, m) {
    if (m.passa || m.tira) return false;
    var dopo = g.applica(prima, m), e = g.esito(dopo);
    return e ? e.vince === prima.t : (g.famiglia === 'fila' && dopo.fase === 'togli' && dopo.t === prima.t);
  }
  function minaccia(g, s) { return g.mosse(s).some(function (x) { return riesce(g, s, x); }); }
  function giusta(g, tipo, prima, m) {
    if (!m || m.passa) return false;
    if (tipo === 'tira') return !!m.tira;
    if (m.tira) return false;
    if (tipo === 'primo' || tipo === 'muovi' || tipo === 'togli') return true;
    var chi = prima.t, dopo = g.applica(prima, m), e = g.esito(dopo), quanto, meglio = 0;
    if (tipo === 'vinci') return !!e && e.vince === chi && !(g.solo && e.perche !== 'perfetto');   // nel solitario «risolto» vuol dire al centro, come nella partita
    if (tipo === 'fila') return !e && dopo.fase === 'togli' && dopo.t === chi;
    if (tipo === 'cattura') return presi(g, prima, m, dopo) > 0;
    if (tipo === 'ancora') return !e && dopo.t === chi && !(g.famiglia === 'fila' && dopo.fase === 'togli') && !(dopo.salto >= 0);
    if (tipo === 'promuovi') return g.famiglia === 'dama' && dame(dopo, chi) > dame(prima, chi);
    if (tipo === 'blocca') return e ? e.vince === chi : dopo.t !== chi && !minaccia(g, dopo);
    if (tipo === 'piu') {
      quanto = presi(g, prima, m, dopo);
      g.mosse(prima).forEach(function (x) { if (!x.passa && !x.tira) meglio = Math.max(meglio, presi(g, prima, x, g.applica(prima, x))); });
      return quanto > 0 && quanto === meglio;
    }
    return false;
  }
  function giuste(g, tipo, s) { return g.mosse(s).filter(function (m) { return giusta(g, tipo, s, m); }); }

  /* che cosa si impara in ogni gioco, in ordine. «+» davanti: il passo continua dalla posizione lasciata dal passo prima.
     Ur e oca hanno i dadi: i loro passi sono scritti in strumenti/lezioni.mjs, con i tiri già decisi. */
  var FILA = ['primo', 'vinci', 'blocca'], MULINI = ['primo', 'fila', '+togli', 'blocca'], CACCIA = ['primo', 'cattura', 'vinci'], SALTO = ['primo', 'cattura'], DAMA = ['primo', 'cattura', 'promuovi'];
  var PIANI = { tris: FILA, tapatan: FILA, shisima: FILA, picaria: FILA, achi: MULINI, mulino: MULINI, morabaraba: MULINI, ponghauki: ['primo', 'vinci'], mutorere: ['primo', 'vinci'], gomoku: FILA,
    oware: SALTO, toguz: SALTO, kalah: ['primo', 'ancora', 'cattura'], sungka: ['primo', 'ancora'],
    volpe: CACCIA, baghchal: CACCIA, adugo: CACCIA, lepre: CACCIA, coyote: CACCIA, kaooa: CACCIA,
    alquerque: SALTO, laukatakati: SALTO, yote: ['primo', 'cattura', '+togli'], konane: SALTO, damainglese: DAMA, damaturca: DAMA, scacchi: CACCIA, tablut: CACCIA, hnefatafl: CACCIA,
    ur: [], oca: [], solitario: ['primo', 'vinci'] };

  /* le parole di ogni passo: [che cosa fare, che cosa si dice dopo]. Si cerca «tipo:gioco», poi «tipo:famiglia», poi «tipo» */
  var ANTI = 'Fatto: i semi vanno uno per buca, in senso antiorario.', VISTO = 'Fermato. Prima di muovere, guarda sempre che cosa può fare l\'altro.', CHIUSO = 'Chiuso: l\'altro non ha più mosse. Così si vince.';
  var FRASI = {
    posa: ['Posa una pedina: tocca uno dei punti segnati.', 'Fatto. Si posa una pedina a testa, a turno.'],
    'posa:baghchal': ['Posa una pedina: tocca uno dei punti segnati.', 'Fatto. Le capre entrano una per turno; le tigri sono già sul tavoliere e si muovono.'],
    'posa:kaooa': ['Posa una pedina: tocca uno dei punti segnati.', 'Fatto. I kaooa entrano uno per turno; la tigre entra dopo il primo, poi si muove.'],
    'posa:yote': ['Posa una pedina: tocca una delle caselle segnate.', 'Fatto. A ogni turno si posa una pedina oppure si muove una pedina già posata.'], segno: ['Scrivi il tuo segno: tocca una casella vuota.', 'Fatto. Un segno a testa, a turno.'],
    muovi: ['Muovi una pedina: tocca la pedina, poi il punto dove vuoi andare.', 'Fatto. Si muove una pedina per turno.'], 'muovi:caselle': ['Muovi una pedina: tocca la pedina, poi la casella dove vuoi andare.', 'Fatto. Si muove una pedina per turno.'], pezzo: ['Muovi un pezzo: tocca il pezzo, poi la casella dove vuoi andare.', 'Fatto. Si muove un pezzo per turno.'],
    semina: ['Semina: tocca una delle tue buche, quelle in basso.', ANTI], 'semina:sungka': ['Semina: tocca una delle tue buche, quelle in basso.', 'Fatto: i semi vanno uno per buca, in senso orario. Se l\'ultimo cade in una buca dove ce ne sono già, li riprendi tutti e continui.'],
    'semina:toguz': ['Semina: tocca una delle tue buche, quelle in basso.', 'Fatto: il primo seme resta nella buca di partenza, gli altri vanno uno per buca, in senso antiorario.'],
    apri: ['Per cominciare si toglie un sasso: tocca uno di quelli segnati.', 'Fatto. Poi l\'altro ne toglie uno accanto, e si comincia a saltare.'], entra: ['Scegli il punto da cui partire.', 'Fatto. Da lì si comincia a muovere.'],
    salta: ['Salta un piolo sopra un altro, verso una buca vuota.', 'Fatto: il piolo saltato si toglie.'],
    'vinci:fila': ['Fai tre in fila con una mossa sola.', 'Tre in fila: così si vince.'], 'vinci:ponghauki': ['Muovi in modo che l\'altro non possa più muovere.', CHIUSO], 'vinci:mutorere': ['Muovi in modo che l\'altro non possa più muovere.', CHIUSO],
    'vinci:cinque': ['Fai cinque in fila con una mossa sola.', 'Cinque in fila: così si vince.'], 'vinci:scacchi': ['Scacco matto in una mossa: trovala.', 'Scacco matto: il re è attaccato e non può salvarsi.'],
    'vinci:tablut': ['Porta il re al bordo.', 'Il re è al bordo: i difensori vincono.'], 'vinci:hnefatafl': ['Porta il re in un angolo.', 'Il re è in un angolo: i difensori vincono.'],
    'vinci:caccia': ['Chiudi l\'altro: fai in modo che non possa più muovere né saltare.', CHIUSO], 'vinci:solitario': ['Ultimo salto: lascia un piolo solo, proprio al centro.', 'Un piolo solo, al centro: risolto!'], vinci: ['Vinci con una mossa sola.', 'Vinto!'],
    fila: ['Fai un mulino: metti tre pedine in fila lungo una linea.', 'Mulino! Chi fa un mulino toglie una pedina all\'altro.'], 'fila:rompicapo': ['Fai un mulino con una mossa sola.', 'Mulino!'],
    'fila:achi': ['Fai tre in fila: metti tre pedine lungo una linea.', 'Tre in fila! Chi fa tre in fila toglie una pedina all\'altro.'], 'fila:rompicapo:achi': ['Fai tre in fila con una mossa sola.', 'Tre in fila!'],
    'togli:fila': ['Ora togli una pedina all\'altro: tocca una di quelle segnate.', 'Tolta. Chi resta con due pedine ha perso.'], 'togli:salto': ['Nello yoté chi cattura toglie anche un\'altra pedina, a scelta: toccala.', 'Tolta: due pedine con una cattura sola.'],
    'blocca:fila': ['L\'altro sta per fare tre in fila: fermalo.', VISTO], 'blocca:mulini': ['L\'altro sta per fare un mulino: fermalo.', VISTO], 'blocca:cinque': ['L\'altro sta per fare cinque in fila: fermalo.', VISTO],
    cattura: ['Cattura: salta sopra una pedina dell\'altro e atterra sul punto libero subito dopo.', 'Presa! La pedina saltata esce dal gioco.'],
    'cattura:caselle': ['Cattura: salta sopra una pedina dell\'altro e atterra sulla casella libera subito dopo.', 'Presa! La pedina saltata esce dal gioco.'],
    'cattura:obbligo': ['Qui catturare è obbligatorio: salta sopra la pedina dell\'altro.', 'Presa! In questo gioco chi può catturare deve farlo.'], 'cattura:konane': ['Salta sopra un sasso dell\'altro, in riga o in colonna.', 'Preso! Nel kōnane si muove solo saltando.'],
    'cattura:tenaglia': ['Cattura: chiudi una pedina dell\'altro fra due delle tue.', 'Presa! Si cattura chiudendo una pedina fra due, in riga o in colonna.'], 'cattura:scacchi': ['Cattura un pezzo dell\'altro: vai sulla sua casella.', 'Preso! Il pezzo catturato esce dal gioco.'],
    'cattura:oware': ['Cattura: fai finire l\'ultimo seme in una buca dell\'altro che arrivi a 2 o 3 semi.', 'Presi! I semi catturati sono tuoi.'], 'cattura:toguz': ['Cattura: fai finire l\'ultimo seme in una buca dell\'altro che arrivi a un numero pari.', 'Presi! I semi catturati sono tuoi.'],
    'cattura:kalah': ['Cattura: fai finire l\'ultimo seme in una tua buca vuota, con dei semi di fronte.', 'Presi! Vanno nel tuo granaio, insieme al tuo ultimo seme.'], 'cattura:corsa': ['È uscito {n}. Cattura: finisci su una casella dove c\'è una pedina dell\'altro.', 'Presa! La pedina dell\'altro torna all\'inizio.'],
    'ancora:semina': ['Fai finire l\'ultimo seme nel tuo granaio: così giochi ancora.', 'Ultimo seme nel granaio: tocca di nuovo a te.'], 'ancora:corsa': ['È uscito {n}. Finisci su una rosetta d\'angolo: così tiri ancora.', 'Rosetta: tocca di nuovo a te.'],
    promuovi: ['Porta una pedina sull\'ultima fila: diventa dama.', 'Dama! Da ora muove anche all\'indietro.'],
    'promuovi:damaturca': ['Porta una pedina sull\'ultima fila: diventa dama.', 'Dama! Da ora corre in avanti, indietro e di lato, di quante caselle libere vuole.'],
    'tira:corsa': ['Tira i dadi: tocca «Tira i dadi».', 'È uscito {n}: una pedina avanza di tanti passi.'], 'muovi:corsa': ['Ora muovi la pedina: tocca la casella segnata, dove arriva.', 'Fatto. Ogni pedina entra, segue il suo percorso ed esce: vince chi le porta fuori tutte per primo.'],
    'tira:oca': ['Tira i dadi: tocca «Tira i dadi».', 'La pedina avanza della somma dei due dadi.'], oca: ['Tira i dadi un\'altra volta.', 'Sei arrivato su un\'oca: da lì sei avanzato ancora degli stessi punti.'],
    piu: ['Trova la semina che cattura più semi.', 'È la cattura più ricca.'] };
  var CON_MULINI = { mulino: 1, morabaraba: 1 };   // l'achi fa «tre in fila»: le sue regole non parlano di mulino
  /* quale coppia di frasi vale per questo passo */
  function frasi(g, passo, stato, rompicapo) {
    var t = passo.t, k, caselle = g.tavola.tipo === 'caselle';   // dove si gioca dentro le caselle non si parla di «punti»
    if (passo.f && FRASI[passo.f]) return FRASI[passo.f];
    if (t === 'primo') {
      var m = g.mosse(stato);
      k = g.tavola.segni ? 'segno' : g.famiglia === 'semina' ? 'semina' : g.famiglia === 'konane' ? 'apri' : g.famiglia === 'scacchi' ? 'pezzo' : g.solo ? 'salta' :
        m.length && m.every(function (x) { return x.da == null; }) ? (stato.entra && stato.t === 1 ? 'entra' : 'posa') : 'muovi';
      return FRASI[k + ':' + g.id] || (caselle && FRASI[k + ':caselle']) || FRASI[k];
    }
    if (t === 'blocca' && CON_MULINI[g.id]) return FRASI['blocca:mulini'];
    if (t === 'fila' && rompicapo) return FRASI['fila:rompicapo:' + g.id] || FRASI['fila:rompicapo'];
    return FRASI[t + ':' + g.id] || FRASI[t + ':' + g.famiglia] || (caselle && FRASI[t + ':caselle']) || FRASI[t] || FRASI.muovi;
  }
  /* il numero della settimana, uguale per tutti: cambia il lunedì (il primo gennaio 1970 era un giovedì) */
  function settimana(d) { d = d || new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000 + 3) / 7); }

  /* ---------- sulla pagina ---------- */
  function collega(o) {
    var tr = o.tr, trv = o.trv, esc = o.esc, INFO = o.info, DATI = o.dati || (typeof LezioniDati !== 'undefined' ? LezioniDati : { passi: {}, rompicapi: [] });
    var KR = o.prefisso + '-rompicapi', el = null, primaDi = null, x = null;   // x: la lezione o il rompicapo aperti
    function suo(o1, k) { return Object.prototype.hasOwnProperty.call(o1, k); }   // un nome arrivato da un collegamento può essere «constructor»
    function ha(id) { return typeof Motore !== 'undefined' && suo(DATI.passi, id) && DATI.passi[id].length > 0 && suo(Motore.giochi, id) && suo(INFO, id); }
    function quanti() { return DATI.rompicapi.length; }
    /* i rompicapi risolti: { numero nella fila: 1 | 2, serie }. Se la fila è stata rifatta (un'altra serie) i numeri non dicono più niente: si riparte da zero */
    function risolti() { var r = o.leggi(KR, {}); return r && typeof r === 'object' && !Array.isArray(r) && (r.serie || '') === (DATI.serie || '') ? r : {}; }
    function contati() { var r = risolti(), n = 0, k; for (k = 0; k < quanti(); k++) if (r[k] === 1 || r[k] === 2) n++; return n; }
    function crea() {
      if (el) return;
      el = document.createElement('section'); el.id = 'prova'; el.className = 'partita partita-prova'; el.hidden = true;
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'prova-titolo'); el.tabIndex = -1;
      document.body.appendChild(el);
      el.addEventListener('click', function (e) {
        var p = e.target.closest('.tv-p'), b = e.target.closest('[data-fa]');
        if (p && el.querySelector('.partita-tavola') && el.querySelector('.partita-tavola').contains(p)) return tocca(Number(p.dataset.i));
        if (b) fa(b.dataset.fa, b);
      });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.stopPropagation(); return chiudi(); }
        var p = e.target.closest && e.target.closest('.tv-p');
        if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tocca(Number(p.dataset.i)); }
      });
    }
    function aperta() { return !!el && !el.hidden; }
    function chiudi() {
      if (!aperta()) return;
      el.hidden = true; x = null;
      if (!document.querySelector('#partita:not([hidden])')) document.documentElement.classList.remove('in-partita');
      if (primaDi && primaDi.focus) try { primaDi.focus(); } catch (e) {}
    }
    function copia(s) { return JSON.parse(JSON.stringify(s)); }
    function passo() { return x.passi[x.k]; }
    function comincia() {
      var p = passo();
      if (!p.segue) { x.stato = p.s ? copia(p.s) : x.g.nuova(); x.ultimo = null; }
      x.fatto = false; x.errori = 0; x.aiuto = null; x.scelta = null; x.detto = ''; x.daCopiare = '';
    }
    function apri(che) {
      crea(); x = che; x.g = Motore.giochi[x.id]; x.k = 0; x.visto = false;
      if (el.hidden) primaDi = document.activeElement;
      comincia(); cornice();
      el.hidden = false; document.documentElement.classList.add('in-partita'); el.focus();
      disegna();
    }
    function lezione(id) { if (ha(id)) apri({ modo: 'lezione', id: id, passi: DATI.passi[id] }); }
    /* senza numero: quello di questa settimana. Con un numero (da un collegamento): proprio quello */
    function rompicapo(n) {
      if (!quanti()) return;
      var questa = settimana() % quanti(), k = n == null || !(Number(n) >= 0) || !(Number(n) < quanti()) ? questa : Math.floor(Number(n)), r = DATI.rompicapi[k];   // un numero fuori dalla fila: quello della settimana
      if (!r || !suo(Motore.giochi, r.id) || !suo(INFO, r.id)) return;
      apri({ modo: 'rompicapo', id: r.id, passi: [r], numero: k, diOggi: k === questa });
    }
    function cornice() {
      var info = INFO[x.id], rc = x.modo === 'rompicapo';
      el.innerHTML = '<div class="partita-testa"><span></span><h2 id="prova-titolo">' + esc(rc ? tr(x.diOggi ? 'Rompicapo della settimana' : 'Rompicapo') : trv('Prova tu: {nome}', { nome: tr(info.nome) })) + '</h2>' +
        '<button type="button" class="partita-chiudi" data-fa="chiudi" aria-label="' + esc(tr('Chiudi')) + '">×</button></div><div class="partita-corpo">' +
        '<p class="partita-dove prova-dove"></p><p class="partita-stato prova-compito" role="status" aria-live="polite"></p><div class="partita-tavola"></div><div class="partita-azioni"></div>' +
        '<p class="nota prova-nota" role="status"></p>' +
        '<details class="partita-come"' + (rc ? '' : ' hidden') + '><summary>' + esc(tr('Come si gioca')) + '</summary>' + o.regole(x.id) + '</details></div>';
    }
    function nomeLato() { var l = (INFO[x.id].lati || [])[x.stato.t]; return x.g.solo || !l ? '' : trv('Giochi con: {lato}.', { lato: tr(l) }); }
    function disegna() {
      if (!aperta() || !x) return;
      var g = x.g, p = passo(), rc = x.modo === 'rompicapo', ff = frasi(g, p, x.inizio || x.stato, rc), e = g.esito(x.stato), mosse = x.fatto || e ? [] : g.mosse(x.stato), attivi = {}, da = {}, quanti1 = 0, pose = false, tira = false;
      mosse.forEach(function (m) { if (m.da != null && !da[m.da]) { da[m.da] = 1; quanti1++; } if (m.da == null && !m.passa && !m.tira) pose = true; if (m.tira) tira = true; });
      if (x.scelta != null && !da[x.scelta]) x.scelta = null;
      if (x.scelta == null && quanti1 === 1 && !pose) x.scelta = Number(Object.keys(da)[0]);
      mosse.forEach(function (m) {
        if (m.tira || m.passa) return;
        if (m.da == null) { if (x.scelta == null) attivi[m.a] = m.togli ? 'togli' : 'a'; }
        else { if (m.da === x.scelta) attivi[m.a] = 'a'; else if (!attivi[m.da]) attivi[m.da] = 'da'; }
      });
      var tavola = el.querySelector('.partita-tavola'), attivo = document.activeElement, fuoco = attivo && tavola.contains(attivo) ? attivo.closest('.tv-p') : null, quale = fuoco ? fuoco.dataset.i : null;
      var bottone = attivo && attivo.closest && attivo.closest('.partita-azioni [data-fa]') ? attivo.getAttribute('data-fa') : null;
      var dadi = !g.dadi ? '' : '<div class="partita-dadi">' + (g.famiglia === 'corsa' ? Tavolieri.dadi(x.stato.dado < 0 ? 0 : x.stato.dado) + (x.stato.dado >= 0 ? '<strong>' + Number(x.stato.dado) + '</strong>' : '') :
        x.stato.fatto ? Tavolieri.dadiCubo(x.stato.fatto.dadi) + '<strong>' + (Number(x.stato.fatto.dadi[0]) + Number(x.stato.fatto.dadi[1])) + '</strong>' : '') +
        (tira ? '<button type="button" class="primo" data-fa="tira">' + esc(tr('Tira i dadi')) + '</button>' : '') + '</div>';
      tavola.innerHTML = dadi + Tavolieri.disegna(g, x.stato, { attivi: attivi, scelta: x.scelta, ultimo: x.ultimo, nome: o.nome(x.id, x.stato), titolo: tr(INFO[x.id].nome), consiglio: x.aiuto && !x.fatto ? x.aiuto.a : null });
      if (quale != null) { var di = tavola.querySelector('.tv-p[data-i="' + quale + '"]'); if (di && di.focus) try { di.focus(); } catch (er) {} }
      var n = x.numeri || {}, ultimoPasso = x.k === x.passi.length - 1;
      el.querySelector('.prova-dove').textContent = (rc ? trv('Gioco: {nome}', { nome: tr(INFO[x.id].nome) }) : trv('Passo {n} di {t}', { n: x.k + 1, t: x.passi.length })) + (x.fatto ? '' : ' · ' + (x.latoDetto || nomeLato())).replace(/ · $/, '');
      var compito = el.querySelector('.prova-compito');
      compito.textContent = x.fatto ? (rc ? tr(x.visto ? 'Ecco la soluzione.' : x.errori ? 'Risolto!' : 'Risolto al primo colpo!') + ' ' : '') + trv(ff[1], n) + (!rc && ultimoPasso ? ' ' + tr('Lezione finita. Ora conosci le prime mosse: prova una partita.') : '') : trv(ff[0], { n: x.stato.dado });
      compito.classList.toggle('finita', !!x.fatto);
      var nota = el.querySelector('.prova-nota');
      nota.textContent = x.detto ? tr(x.detto) + (x.daCopiare ? ' ' + x.daCopiare : '') : rc && !x.fatto ? (x.diOggi && risolti()[x.numero] ? tr('Il rompicapo di questa settimana l\'hai già risolto: puoi rifarlo.') + ' ' : '') + tr('Un rompicapo diverso ogni lunedì, uguale per tutti.') :
        rc ? trv('Rompicapi risolti su questo dispositivo: {n}.', { n: contati() }) : '';
      nota.classList.toggle('prova-detto', !!x.detto);
      el.querySelector('.partita-azioni').innerHTML = x.fatto ?
        (rc ? '<button type="button" class="primo" data-fa="manda">' + esc(tr('Manda il rompicapo a un amico')) + '</button><button type="button" data-fa="gioca">' + esc(tr('Gioca una partita')) + '</button>' :
          ultimoPasso ? '<button type="button" class="primo" data-fa="gioca">' + esc(tr('Gioca una partita')) + '</button><button type="button" data-fa="daCapo">' + esc(tr('Ricomincia la lezione')) + '</button>' :
            '<button type="button" class="primo" data-fa="avanti">' + esc(tr('Avanti')) + '</button>') :
        (p.t === 'tira' || p.t === 'primo' || p.t === 'togli' || p.t === 'muovi' ? '' : '<button type="button" data-fa="mostra">' + esc(tr(rc ? 'Mostra la soluzione' : 'Mostra la mossa')) + '</button>') +
        (rc ? '' : '<button type="button" data-fa="chiudi">' + esc(tr('Torna al gioco')) + '</button>');
      /* chi usa la tastiera non deve perdere il posto: a passo fatto il fuoco va sul bottone per andare avanti; se il bottone o la casella che lo avevano
         non ci sono più, resta dentro il riquadro (così Esc continua a chiudere) */
      var b = x.fatto ? el.querySelector('.partita-azioni .primo') : bottone ? el.querySelector('.partita-azioni [data-fa="' + bottone + '"]') : null;
      try { if (b) b.focus(); else if (!el.contains(document.activeElement)) el.focus(); } catch (er) {}
    }
    function tocca(i) {
      if (!x || x.fatto) return;
      var mosse = x.g.mosse(x.stato), m = null;
      if (x.scelta != null) mosse.forEach(function (y) { if (y.da === x.scelta && y.a === i) m = y; });
      if (m) return prova(m);
      if (mosse.some(function (y) { return y.da === i; })) { x.scelta = x.scelta === i ? null : i; o.suona('tocco'); return disegna(); }
      if (x.scelta != null) return;
      mosse.forEach(function (y) { if (y.da == null && y.a === i && !y.passa && !y.tira) m = y; });
      if (m) prova(m);
    }
    function prova(m) {
      var p = passo(), g = x.g;
      if (!giusta(g, p.t, x.stato, m)) { x.errori++; x.scelta = null; x.detto = x.modo === 'rompicapo' ? 'Non è questa. Riprova.' : 'Mossa permessa, ma qui ne serve un\'altra. Riprova.'; o.suona('riprova'); return disegna(); }
      x.inizio = x.stato; x.latoDetto = nomeLato();
      x.stato = g.applica(x.stato, m.tira ? { tira: true, dado: p.dado, dadi: p.dadi } : m);
      x.numeri = { n: g.famiglia === 'corsa' ? x.stato.dado : 0 }; if (p.t !== 'tira' && x.inizio.dado >= 0) x.numeri.n = x.inizio.dado;
      x.ultimo = m.tira ? null : g.tavola.tipo === 'ur' ? { da: m.da, a: m.a, chi: x.inizio.t } : m; x.fatto = true; x.scelta = null; x.detto = ''; x.daCopiare = ''; o.suona(x.k === x.passi.length - 1 ? 'fine' : 'giusta');
      if (x.modo === 'rompicapo' && !x.visto) { var r = risolti(); if (!r[x.numero]) { r[x.numero] = x.errori ? 1 : 2; if (DATI.serie) r.serie = DATI.serie; o.scrivi(KR, r); if (o.cambiato) o.cambiato(); } }
      disegna();
    }
    function indirizzo() { return (o.indirizzo || location.origin + location.pathname) + '#rompicapo=' + x.numero; }
    function fa(che, da) {
      if (da && x && x.fermo > Date.now() && da.closest('.partita-azioni')) return;   // il secondo tocco di un doppio tocco su «Avanti» non deve cadere sul bottone comparso al suo posto
      if (che === 'chiudi') return chiudi();
      if (!x) return;
      if (che === 'tira') { var t = null; x.g.mosse(x.stato).forEach(function (m) { if (m.tira) t = m; }); if (t && !x.fatto) prova(t); return; }
      if (che === 'mostra') {
        var buone = giuste(x.g, passo().t, x.stato);
        if (buone.length) { x.aiuto = buone[0]; x.scelta = buone[0].da != null ? buone[0].da : null; x.visto = true; x.detto = x.modo === 'rompicapo' ? 'Ecco la soluzione.' : 'Ecco la mossa: toccala.'; o.suona('tocco'); disegna(); }
        return;
      }
      if (che === 'avanti') { if (!x.fatto || x.k >= x.passi.length - 1) return; x.fermo = Date.now() + 400; x.k++; x.inizio = null; x.latoDetto = ''; x.numeri = null; comincia(); return disegna(); }
      if (che === 'daCapo') { x.k = 0; x.inizio = null; x.latoDetto = ''; x.numeri = null; comincia(); return disegna(); }
      if (che === 'gioca') { var id = x.id; chiudi(); return o.gioca(id); }
      if (che === 'manda') {
        var questo = x;
        return o.condividi(indirizzo(), trv('Guarda questo rompicapo: {nome}', { nome: tr(INFO[x.id].nome) })).then(function (come) {
          if (x !== questo) return;
          x.detto = come === 'copiato' ? 'Collegamento copiato: incollalo in un messaggio.' : come === 'no' ? 'Non riesco a copiare: copia tu questo indirizzo.' : '';
          x.daCopiare = come === 'no' ? indirizzo() : '';      // resta scritto anche se la pagina si ridisegna (cambio di lingua)
          disegna();
        });
      }
    }
    return { lezione: lezione, rompicapo: rompicapo, ha: ha, quanti: quanti, aperta: aperta, chiudi: chiudi, risolti: risolti, chiave: KR,
      aggiorna: function () { if (aperta() && x) { cornice(); disegna(); } } };
  }
  return { collega: collega, giusta: giusta, giuste: giuste, riesce: riesce, minaccia: minaccia, presi: presi, frasi: frasi, settimana: settimana, PIANI: PIANI, FRASI: FRASI, TESTI: TESTI };
})();
if (typeof module !== 'undefined') module.exports = Lezione;
