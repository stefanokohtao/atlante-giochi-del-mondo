/* Partite: la schermata dove si gioca davvero, contro l'atlante o in due sullo stesso schermo. Pezzo proprio di questo atlante.
   Le regole stanno in motore.js (provate da prove/prova_motore.mjs), i disegni in tavolieri.js; qui ci sono solo i turni, i tocchi e le parole.
   Niente premi, punti da comprare o classifiche: si gioca e basta. La partita in corso e le vittorie restano sul dispositivo.

   var p = Partite.collega({ tr, trv, lingua: function () {…}, prefisso: 'giochi-del-mondo', scheda: function (idScheda) {…}, suoni: 'legno' });
   p.scegli()  elenco dei giochi     p.apri('mulino')  una partita     p.stampa('mulino')  «Stampa e gioca»     p.delGiorno()  il gioco di oggi
   L'aspetto (tavoliere, pedine, colori) lo sceglie chi gioca nel riquadro «Aspetto»: resta sul dispositivo e vale anche per le figurine degli elenchi. */
var Partite = (function () {
  'use strict';
  /* ogni testo usato qui: prove/prova_lingue.py controlla che sia in lingue.js in tutte le lingue */
  var TESTI = ['Rompicapo della settimana', 'Lezione: prova tu', 'Scheda per l\'insegnante', 'A distanza', 'Giochi con: {lato}.', 'Gioca subito', 'Tutti i giochi', 'Giochi da giocare qui', 'Contro l\'atlante', 'In due', 'Livello', 'Facile', 'Medio', 'Difficile', 'Gioco con', 'Nuova partita',
    'Annulla la mossa', 'Fermati qui', 'Tira i dadi', 'Come si gioca', 'Stampa e gioca', 'Apri la scheda', 'Suoni', 'Chiudi', 'Tocca a te.', 'L\'atlante pensa…', 'Tocca a: {lato}.',
    'Posa una pedina su un punto libero.', 'Tocca una tua pedina, poi il punto dove vuoi andare.', 'Posa una pedina su una casella libera.', 'Tocca una tua pedina, poi la casella dove vuoi andare.', 'Tre in fila! Togli una pedina all\'altro.', 'Scegli una delle tue buche.',
    'È uscito {n}: scegli la pedina da muovere.', 'È uscito {n}: nessuna mossa possibile, si passa.', 'Puoi saltare ancora, o fermarti qui.', 'Scegli il punto da cui partire.',
    'Hai vinto!', 'Ha vinto l\'atlante.', 'Patta: nessuno vince.', 'Vince: {lato}.', 'Tre in fila.', 'Chi perde è rimasto con due pedine.', 'Chi perde non può più muovere.',
    'Semi: {a} a {b}.', 'Pedine: {a} a {b}.', 'Catturate abbastanza pedine.', 'Il re ha raggiunto il bordo.', 'Il re è stato catturato.', 'Tutte le pedine sono arrivate.',
    'Troppe mosse senza catture.', 'Vinte {v} su {n}', 'Partita ripresa da dove l\'avevi lasciata.', 'Punto {n}', 'Buca {n}: {k} semi', 'Casella {n}', 'vuoto',
    'Chiare', 'Scure', 'Fila in basso', 'Fila in alto', 'Oche', 'Volpe', 'Capre', 'Tigri', 'Cani', 'Giaguaro', 'Attaccanti', 'Difensori e re',
    'Ritaglia le pedine, oppure usa sassolini, tappi o bottoni di due colori.', 'Servono {n} semi: vanno bene fagioli, sassolini o bottoni.',
    'Al posto dei dadi lancia quattro monete e conta le teste.', 'Tavoliere disegnato da questo atlante: si può copiare e stampare liberamente.',
    'Si gioca in due.', 'Scopo', 'Le regole', 'Battuto al livello {l}', 'Gioco del giorno',
    'Tapatan', 'Shisima', 'Mulino', 'Morabaraba', 'Oware', 'Toguz kumalak', 'Kalah', 'Volpe e oche', 'Bagh-chal', 'Adugo', 'Alquerque', 'Tablut', 'Gioco reale di Ur',
    'Filippine', 'Kenya', 'Europa', 'Africa del sud', 'Africa occidentale', 'Asia centrale', 'Stati Uniti, 1940', 'Nepal', 'Brasile', 'Spagna', 'Lapponia', 'Mesopotamia',
    'Metti in fila le tue tre pedine prima dell\'altro.',
    'A turno, ognuno posa una delle sue tre pedine su un punto libero.',
    'Posate tutte, a turno se ne sposta una lungo una linea, fino al punto vicino libero.',
    'Vince chi mette le sue tre pedine in fila: in orizzontale, in verticale o in diagonale.',
    'Regole descritte nelle Filippine da Stewart Culin (1900).',
    'Metti le tue tre pedine in fila passando per il centro.',
    'Ognuno comincia con tre pedine vicine sul bordo.',
    'A turno si sposta una pedina lungo una linea, fino al punto vicino libero: sul bordo o al centro.',
    'Vince chi mette tre pedine in fila attraverso il centro.',
    'Regole descritte in Kenya da L. Crane (1982).',
    'Lascia l\'altro con due pedine sole, o senza mosse.',
    'A turno, ognuno posa una delle sue nove pedine su un punto libero.',
    'Chi mette tre pedine in fila lungo una linea fa un «mulino» e toglie una pedina all\'altro. Le pedine dentro un mulino sono protette, finché ce ne sono altre.',
    'Posate tutte, a turno se ne sposta una fino al punto vicino libero.',
    'Chi resta con tre pedine può «volare»: le sposta su qualunque punto libero.',
    'Perde chi resta con due pedine o non può più muovere.',
    'Regole tradizionali europee, descritte da H. J. R. Murray (1951).',
    'Si gioca come il mulino, ma con dodici pedine a testa: qui le pedine sono «mucche».',
    'Il tavoliere ha quattro linee in diagonale in più, e anche lì tre in fila fanno mulino.',
    'Regole dei sotho del Lesotho descritte da R. Coertze (2002). Il tavoliere è quello a 24 punti, il più diffuso: quello dei sotho ha in più un punto al centro.',
    'Cattura più semi dell\'altro: ne servono 25 su 48.',
    'Le sei buche in basso sono le tue. Scegline una: i suoi semi si distribuiscono uno per buca, in senso antiorario.',
    'Se l\'ultimo seme cade in una buca dell\'altro e la porta a due o tre semi, li catturi; e così per le buche prima, finché hanno due o tre semi.',
    'Se l\'altro non ha più semi, devi fare una mossa che gliene dà.',
    'Non è permessa la mossa che porterebbe via tutti i semi dell\'altro.',
    'Regole osservate in Ghana da G. Bennett (1927).',
    'Cattura più semi dell\'altro: ne servono 82 su 162.',
    'Le nove buche in basso sono le tue. Scegline una: il primo seme torna nella stessa buca, gli altri uno per buca in senso antiorario.',
    'Se l\'ultimo seme cade in una buca dell\'altro e la rende pari, catturi tutti i suoi semi.',
    'Se invece la porta a tre semi, quella buca diventa tua (un «tuzdyk»): ogni seme che ci cade è tuo. Ognuno ne può avere una sola.',
    'Regole descritte da N. Pantusov (1906), con una regola dei tornei di oggi: niente tuzdyk nell\'ultima buca.',
    'Metti nel tuo granaio più semi dell\'altro.',
    'Le sei buche in basso e il granaio a destra sono tuoi. Scegli una buca: i semi si distribuiscono uno per buca in senso antiorario, anche nel tuo granaio.',
    'Se l\'ultimo seme cade nel tuo granaio, giochi ancora.',
    'Se cade in una tua buca vuota, catturi quel seme e quelli della buca di fronte.',
    'Quando una fila resta vuota la partita finisce: l\'altro prende i semi rimasti nella sua.',
    'Gioco moderno, non antico: nato negli Stati Uniti nel 1940, ispirato ai mancala.',
    'Le oche vincono se chiudono la volpe. La volpe vince se cattura tante oche che non possono più chiuderla.',
    'La volpe sceglie da quale punto partire. Poi si muove a turno, di un punto lungo le linee.',
    'Solo la volpe cattura: salta un\'oca vicina, se il punto dietro è libero. Può fare più salti di seguito.',
    'Le oche non catturano: devono stringersi attorno alla volpe finché non può più muovere.',
    'Regole descritte da H. J. R. Murray (1951), che vuole tutte le oche catturate. Qui la partita finisce quando ne restano tre: troppo poche per chiudere la volpe.',
    'Le capre vincono se bloccano le tigri. Le tigri vincono se catturano cinque capre.',
    'Le quattro tigri partono dagli angoli. Le capre entrano una per turno, su un punto libero: sono venti.',
    'Le tigri si muovono di un punto lungo le linee, o saltano una capra vicina se il punto dietro è libero: la capra è catturata.',
    'Quando tutte le capre sono entrate, anche loro si muovono di un punto. Le capre non catturano.',
    'Regole descritte da Hora (1933, valle del Teesta) e da Parlett (1976, Nepal); la vittoria con cinque capre è di Averbakh (Nepal, 1986).',
    'I cani vincono se chiudono il giaguaro. Il giaguaro vince se cattura cinque cani.',
    'Il giaguaro parte dal centro e muove per primo. Tutti si muovono di un punto lungo le linee.',
    'Solo il giaguaro cattura: salta un cane vicino, se il punto dietro è libero. Può fare più salti di seguito.',
    'Il triangolo in fondo è la tana: ci si entra dal punto di mezzo.',
    'Gioco del popolo bororo (Mato Grosso, Brasile). Regole riportate da Lima (2004), che vuole tutti i cani catturati; le cinque catture sono l\'uso di oggi.',
    'Cattura tutte le pedine dell\'altro.',
    'Ognuno ha dodici pedine. A turno se ne sposta una fino al punto vicino libero, lungo le linee.',
    'Si cattura saltando una pedina dell\'altro, se il punto dietro è libero. Si possono fare più salti di seguito.',
    'Vince chi cattura tutte le pedine dell\'altro, o lo lascia senza mosse.',
    'Dal «Libro de los juegos» di Alfonso X (Spagna, 1283), che non dice tutto: qui catturare non è obbligatorio.',
    'Il re deve arrivare al bordo. Gli attaccanti devono catturarlo.',
    'Tutte le pedine si muovono in linea retta, di quante caselle vogliono, senza saltare.',
    'Una pedina chiusa fra due nemiche, in riga o in colonna, è catturata. Chi si mette da solo fra due nemiche non lo è.',
    'Il castello al centro è solo del re: una volta uscito non ci rientra nessuno, e vale come una pedina nemica per chi gli sta accanto.',
    'Il re si cattura come gli altri; ma nel castello servono quattro attaccanti, e accanto al castello tre.',
    'Regole annotate da Linneo in Lapponia nel 1732: alcuni punti sono discussi.',
    'Porta fuori tutte le tue sette pedine prima dell\'altro.',
    'Tira i quattro dadi: ogni punta segnata vale uno. Poi muovi una pedina di quei passi lungo il tuo percorso.',
    'La fila di mezzo è in comune: se arrivi su una pedina dell\'altro, la rimandi all\'inizio.',
    'Sulle rosette d\'angolo tiri ancora. Sulla rosetta al centro nessuno ti può catturare.',
    'Per uscire serve il numero esatto.',
    'Le regole antiche non si conoscono per intero: questa è la ricostruzione di Irving Finkel (2007), da una tavoletta del 177 a.C.',
    'Tocca un tuo pezzo, poi la casella dove vuoi andare.', 'Si gioca da soli.',
    'Scegli un gioco: contro l\'atlante, o in due sullo stesso schermo.',
    'Aspetto',
    'Tavoliere',
    'Pedine',
    'Colori',
    'Legno',
    'Sabbia',
    'Pietra',
    'Stoffa',
    'Carta e inchiostro',
    'Notte',
    'Dischi',
    'Sassi',
    'Vetro',
    'Conchiglie e semi',
    'Bottoni',
    'Tappi',
    'Sole e luna',
    'Animali',
    'Avorio ed ebano',
    'Giallo e blu',
    'Corallo e verde',
    'Azzurro e bordeaux',
    'Bianco e rosso',
    'Un consiglio',
    'In fila',
    'Blocco',
    'Semina',
    'Assedio',
    'Da soli',
    'Scrivi il tuo segno in una casella vuota.',
    'Posa una pedina, oppure muovine una già posata.',
    'Cattura fatta! Togli un\'altra pedina all\'altro.',
    'Togli un tuo sasso: al centro o in un angolo.',
    'Togli un tuo sasso accanto al posto vuoto.',
    'Devi catturare.',
    'Continua a catturare con la stessa pedina.',
    'Scacco!',
    'Salta un piolo sopra un altro, verso una buca vuota. Pioli rimasti: {n}.',
    'Dadi {a} e {b}: dalla casella {da} alla {fine}.',
    'Oca: si avanza ancora.',
    'Ponte: si va alla 12.',
    'Locanda: un turno fermi.',
    'Pozzo: si aspetta un\'altra pedina.',
    'Prigione: si aspetta un\'altra pedina.',
    'Labirinto: si torna alla 39.',
    'Morte: si ricomincia da capo.',
    'Casella occupata: le pedine si scambiano il posto.',
    'Primo tiro fortunato: si vola avanti.',
    'Punti in più: si torna indietro dalla 63.',
    'Chi aspettava riparte.',
    'Il tavoliere è pieno.',
    'Cinque in fila.',
    'Troppe mosse senza che nessuno vinca.',
    'Scacco matto.',
    'Stallo: chi deve muovere non ha mosse.',
    'Cinquanta mosse a testa senza catture né pedoni mossi.',
    'Restano troppo pochi pezzi per dare scacco matto.',
    'Arrivata alla casella 63.',
    'Il re ha raggiunto un angolo.',
    'Risolto: un piolo solo, e proprio al centro!',
    'Quasi: un piolo solo, ma non al centro.',
    'Nessun salto possibile: sono rimasti {n} pioli.',
    'Croci',
    'Cerchi',
    'Nere',
    'Bianche',
    'Lepre',
    'Coyote',
    'Tigre',
    'Kaooa',
    'Le dodici pedine',
    'Bianco',
    'Nero',
    'pedone',
    'cavallo',
    'alfiere',
    'torre',
    'regina',
    're',
    'dama',
    'piolo',
    'oca',
    'ponte',
    'locanda',
    'pozzo',
    'labirinto',
    'prigione',
    'morte',
    'Per i segni basta una matita.',
    'Servono due dadi e una pedina a testa.',
    'Ritaglia le figure, oppure usa i pezzi di una scacchiera.',
    'Servono {n} pedine tutte uguali: vanno bene sassolini, fagioli o bottoni.',
    'Servono tante pedine di due colori: vanno bene sassolini chiari e scuri.',
    'Tris',
    'Molti paesi',
    'Si disegna una griglia di tre caselle per tre: due linee verticali e due orizzontali.',
    'Un giocatore usa la X, l\'altro la O. Mettetevi d\'accordo su chi comincia.',
    'A turno, ognuno scrive il proprio segno in una casella vuota. Un segno già scritto non si sposta e non si cancella.',
    'Vince chi per primo mette tre dei suoi segni in fila: in riga, in colonna o in diagonale.',
    'Se la griglia si riempie e nessuno ha fatto tre in fila, la partita è pari.',
    'Metti tre dei tuoi segni in fila prima dell\'altro.',
    'Regole tradizionali, descritte da H. J. R. Murray (1951).',
    'Picaria',
    'Nuovo Messico',
    'Il tavoliere è un quadrato con nove punti, tre per lato, uniti da linee diritte e diagonali. Ogni giocatore ha tre pedine.',
    'Si comincia a tavoliere vuoto. A turno, ognuno posa una pedina su un punto libero.',
    'Quando tutte e sei le pedine sono sul tavoliere, a turno se ne sposta una fino a un punto vicino libero, lungo una linea.',
    'Non si salta e non si cattura.',
    'Vince chi per primo mette le sue tre pedine in fila.',
    'Nella seconda proposta di Zaslavsky sono punti anche i quattro incroci delle diagonali piccole (tredici in tutto), e al centro non si posa finché tutte le pedine sono in gioco.',
    'Qui si gioca la seconda proposta: tredici punti, e il centro libero finché si posa.',
    'C. Zaslavsky, 1998.',
    'Achi',
    'Ghana',
    'Disegna due quadrati uno dentro l\'altro e collega con quattro linee i punti di mezzo dei loro lati: si gioca sui 16 punti dove le linee si incontrano.',
    'Ognuno ha sei pedine. A turno se ne posa una su un punto libero.',
    'Chi mette tre sue pedine in fila lungo una linea toglie dal tavoliere una pedina dell\'altro.',
    'Posate tutte le pedine, a turno se ne sposta una lungo una linea, fino al punto vicino libero.',
    'Anche muovendo, ogni volta che fai tre in fila togli una pedina all\'altro.',
    'Perde chi resta con due pedine sole.',
    'Qui, come nel mulino, non si toglie una pedina che sta in una fila di tre finché ce ne sono altre, e perde anche chi non può più muovere.',
    'K. C. Murray, 1928-1929 (pubblicate da H. J. R. Murray, 1951).',
    'Gomoku',
    'Giappone',
    'Serve una griglia di 15 linee per 15 (una volta si usava quella del go, 19 per 19) e pedine nere e bianche. Si gioca sugli incroci.',
    'Comincia il Nero. A turno ognuno posa una pedina su un incrocio libero. Le pedine posate non si muovono e non si catturano.',
    'Vince chi per primo mette cinque pedine sue in fila senza buchi: in orizzontale, in verticale o in diagonale.',
    'Qui vale anche una fila più lunga di cinque.',
    'Se la griglia si riempie e nessuno ha fatto cinque, la partita è pari.',
    'Metti cinque pedine in fila prima dell\'altro.',
    'Regole d\'oggi (Wikipedia); Ludii segue H. J. R. Murray, 1951, che parte da Cho-Yo, 1905.',
    'Pong Hau K\'i',
    'Cina e Corea',
    'Il tavoliere è un quadrato con le due diagonali e senza uno dei lati: cinque punti (i quattro angoli e il centro) uniti da sette linee.',
    'Ognuno ha due pedine. All\'inizio le pedine di un giocatore stanno sui due angoli di un lato, quelle dell\'altro sugli angoli del lato di fronte; il centro è vuoto.',
    'A turno si sposta una propria pedina lungo una linea fino al punto vicino, che deve essere vuoto. Non si salta e non si cattura.',
    'Dove manca il lato non si può passare: fra quei due angoli non c\'è linea.',
    'Perde chi, al proprio turno, non può muovere nessuna delle sue due pedine: l\'altro lo ha bloccato.',
    'Blocca l\'altro: perde chi non può più muovere.',
    'S. Culin, 1895 (Cina e Corea).',
    'Mū tōrere',
    'Aotearoa Nuova Zelanda',
    'Il tavoliere è una stella a otto punte attorno a un centro. Le punte si chiamano kewai (o kawai), il centro pūtahi. Ogni giocatore ha quattro pedine, le perepere.',
    'All\'inizio le tue quattro pedine stanno su quattro punte vicine, quelle dell\'altro sulle altre quattro. Il centro è vuoto.',
    'A turno si sposta una propria pedina su un punto vuoto vicino: da una punta alla punta accanto, da una punta al centro o dal centro a una punta.',
    'Al centro può andare solo una pedina che ha accanto, su una punta vicina, almeno una pedina dell\'altro.',
    'Non si salta mai un punto occupato e non si cattura.',
    'Vince chi blocca l\'altro: quando tocca a lui, nessuna sua pedina può muoversi.',
    'Tuta Nihoniho, in E. Best, 1925 (East Cape).',
    'Sungka',
    'Il tavoliere ha due file di sette buche e un granaio a ogni estremità. Il tuo granaio è quello alla tua sinistra. All\'inizio ci sono sette semi in ogni buca.',
    'A turno si prendono tutti i semi di una propria buca e si seminano uno per buca in senso orario, anche nel proprio granaio, mai in quello dell\'altro.',
    'Se l\'ultimo seme cade nel tuo granaio, semini ancora partendo da un\'altra tua buca.',
    'Se l\'ultimo seme cade in una buca dove ce ne sono già, prendi tutti i semi di quella buca e continui a seminare.',
    'Se l\'ultimo seme cade in una buca vuota, il turno finisce. Se la buca è dalla tua parte, prendi i semi della buca di fronte per il tuo granaio.',
    'Qui si gioca una ripresa sola: chi non ha semi nelle sue buche salta il turno, e quando tutti i semi sono nei granai vince chi ne ha di più.',
    'G. Bernardo, 1937 (Filippine).',
    'Cercar la liebre',
    'Si gioca sul tavoliere dell\'alquerque: 25 punti uniti da linee. Un giocatore ha una sola pedina, la lepre; l\'altro ne ha dodici.',
    'La lepre parte dal centro. Le dodici pedine riempiono le due file di un lato e i due punti alle estremità della fila di mezzo.',
    'Comincia la lepre. Poi, a turno, ognuno muove una pedina fino al punto vicino libero, lungo una linea.',
    'La lepre cattura saltando una pedina vicina, se il punto dietro è libero. Le dodici pedine non catturano mai.',
    'Più salti di seguito? Il libro non lo dice; lo storico H. J. R. Murray (1951) propone di sì.',
    'Le dodici pedine vincono se chiudono la lepre in modo che non possa più muoversi.',
    'La lepre vince se le pedine restano in nove: il libro dice che così poche non riescono più a chiuderla.',
    'Qui la lepre può fare più salti di seguito, e si comincia sempre con dodici pedine.',
    'Le dodici pedine vincono se chiudono la lepre. La lepre vince se ne cattura tre.',
    '«Libro de los juegos» di Alfonso X, 1283 (Spagna).',
    'Messico',
    'Il tavoliere è una griglia di cinque linee per cinque. Delle diagonali ci sono solo le due lunghe, da angolo ad angolo. Si gioca sugli incroci.',
    'Un giocatore ha una pedina sola, probabilmente il coyote. L\'altro ne ha dodici: le fonti lette non dicono che nome avessero.',
    'Per cominciare, come nel gioco spagnolo: il coyote al centro, le dodici pedine sulle prime due file di un lato e ai due estremi della fila di mezzo.',
    'A turno si muove una pedina fino all\'incrocio vicino, lungo una linea.',
    'Il coyote cattura saltando una pedina vicina, se l\'incrocio dietro è libero. Può fare più salti di seguito. Se può catturare, deve farlo.',
    'Il coyote vince se cattura tutte le pedine dell\'altro. Le dodici vincono se lo chiudono e non può più muovere.',
    'Qui la partita finisce prima: quando le pedine rimaste sono meno di cinque, troppo poche per chiudere il coyote, ha vinto lui.',
    'Le dodici pedine vincono se chiudono il coyote. Il coyote vince se ne lascia troppo poche per chiuderlo.',
    'H. J. R. Murray, 1951.',
    'India',
    'Il tavoliere è una stella a cinque punte. Si gioca su dieci punti: le cinque punte e i cinque incroci delle linee.',
    'Un giocatore ha una sola pedina, la tigre. L\'altro ne ha sette, i kaooa.',
    'I kaooa si spostano lungo le linee, verso un punto libero, e cercano di chiudere la tigre perché non possa più muoversi.',
    'La tigre cattura un kaooa vicino saltandolo, se il punto subito dietro è libero. Il kaooa saltato esce.',
    'I kaooa vincono se bloccano la tigre. La tigre vince se cattura tutti i kaooa.',
    'Gupta non dice come si comincia. Secondo Wikipedia il tavoliere parte vuoto: i kaooa entrano uno per turno, e la tigre entra dopo il primo.',
    'Qui si comincia come dice Wikipedia, e la partita finisce quando restano meno di quattro kaooa: troppo pochi per chiudere la tigre.',
    'I kaooa vincono se chiudono la tigre. La tigre vince se ne lascia troppo pochi per chiuderla.',
    'H. Gupta, 1924 (India centrale).',
    'Lau Kata Kati',
    'Il tavoliere è fatto di due triangoli uniti per la punta. In ogni triangolo, due linee di traverso e una per il lungo: in tutto 19 punti.',
    'Ognuno mette le sue nove pedine sui nove punti del suo triangolo. Resta vuoto solo il punto al centro, dove i triangoli si toccano.',
    'A turno si sposta una pedina lungo una linea, fino al punto vicino libero. La prima mossa porta per forza una pedina al centro.',
    'Si cattura come a dama: si salta una pedina avversaria vicina e si atterra sul punto libero subito dietro, in linea retta. La pedina saltata esce.',
    'Secondo Datta si cattura una sola pedina per volta.',
    'Vince chi cattura tutte e nove le pedine dell\'altro.',
    'J. Datta, 1933 (Basso Bengala, India).',
    'Yoté',
    'Senegal',
    'Il tavoliere ha 5 × 5 caselle ed è vuoto all\'inizio. Ognuno ha dodici pedine in mano.',
    'Al tuo turno fai una sola cosa: posi una pedina su una casella libera, oppure muovi una pedina già posata.',
    'Una pedina si muove di una casella: avanti, indietro o di lato, mai in diagonale.',
    'Catturi saltando una pedina dell\'altro che ti sta accanto, se la casella subito dietro è libera.',
    'Dopo ogni cattura togli dal tavoliere un\'altra pedina dell\'altro, a tua scelta.',
    'Non devi posare subito tutte le pedine: puoi tenerne qualcuna di riserva. Béart dice che spesso se ne tengono due.',
    'Vince chi cattura tutte le pedine dell\'altro.',
    'Charles Béart, 1955 (Senegal).',
    'Kōnane',
    'Hawaii',
    'Il tavoliere ha dieci file di dieci posti. Si riempie tutto di sassolini, neri e bianchi alternati come in una scacchiera: cinquanta per colore.',
    'Il nero toglie un suo sassolino: uno di quelli nei quattro posti al centro, oppure uno d\'angolo.',
    'Il bianco toglie un suo sassolino accanto al posto vuoto, nella stessa riga o colonna.',
    'Poi si gioca a turno. Ogni mossa è un salto: un tuo sassolino scavalca un sassolino avversario vicino e atterra nel posto vuoto subito dietro. Il sassolino saltato è catturato.',
    'Si salta solo in riga o in colonna, mai in diagonale.',
    'Con lo stesso sassolino puoi fare più salti di seguito, ma sempre nella stessa direzione.',
    'Non esistono mosse senza cattura. Chi al suo turno non può saltare ha perso.',
    'Fai l\'ultimo salto: perde chi non può più saltare.',
    'Kaahaaina Naihe, in K. Emory, 1924 (Hawaii).',
    'Dama inglese',
    'Gran Bretagna e Stati Uniti',
    'Il tavoliere ha 64 caselle chiare e scure. Ognuno ha dodici pedine sulle caselle scure delle tre file più vicine a sé. Comincia chi ha le pedine scure.',
    'A turno si muove una pedina di una casella in diagonale in avanti, su una casella libera. Si gioca solo sulle caselle scure.',
    'Si cattura saltando in diagonale in avanti una pedina avversaria vicina, se la casella subito dietro è libera. La pedina saltata esce dal gioco.',
    'Catturare è obbligatorio. Se dalla casella di arrivo si può saltare ancora, si deve continuare. Se ci sono più catture possibili, si sceglie quella che si vuole.',
    'La pedina che arriva sull\'ultima fila diventa dama: le si mette sopra un\'altra pedina. La mossa finisce lì, anche se ci sarebbe un altro salto.',
    'La dama muove e cattura come la pedina, di una casella in diagonale, ma sia in avanti sia indietro.',
    'Una pedina può catturare una dama. Vince chi cattura tutte le pedine dell\'altro o lo lascia senza mosse.',
    'Queste regole bastano per cominciare. Nei tornei ce ne sono altre, per esempio sulle prime mosse e sulla patta.',
    'Regole di oggi, riportate da H. J. R. Murray (1951); qui solo quelle per cominciare.',
    'Dama turca',
    'Turchia',
    'Il tavoliere ha 64 caselle, otto per otto: non serve che siano di due colori. Ognuno ha sedici pedine sulla seconda e sulla terza fila; la prima resta vuota.',
    'A turno si muove una pedina di una casella, in avanti o di lato. Mai indietro e mai in diagonale.',
    'Si cattura saltando una pedina avversaria vicina, in avanti o di lato, se la casella subito dietro è libera. La pedina saltata esce subito.',
    'Catturare è obbligatorio. Si possono fare più salti di seguito, e fra le catture possibili va scelta quella che prende più pedine.',
    'La pedina che arriva sull\'ultima fila diventa dama. La dama va dritta in avanti, indietro o di lato, di quante caselle libere vuole.',
    'La dama cattura anche da lontano: salta una pedina sulla sua linea e si ferma in una casella libera dietro. Fra due catture non può invertire la marcia.',
    'Vince chi cattura tutte le pedine dell\'altro o lo blocca, così che non possa più muovere.',
    'Queste regole bastano per cominciare. Il gioco completo ne ha altre, per esempio per il finale con una dama contro una sola pedina.',
    'Scacchi',
    'In tutto il mondo',
    'La scacchiera ha 64 caselle chiare e scure, otto per otto, con una casella chiara nell\'angolo a destra di ciascuno. Ognuno ha sedici pezzi. Comincia il Bianco.',
    'In prima fila il Bianco mette, da sinistra: torre, cavallo, alfiere, regina, re, alfiere, cavallo, torre; davanti, gli otto pedoni. Il Nero fa lo stesso di fronte, allo specchio.',
    'Il re muove di una casella in ogni direzione. La torre va dritta, l\'alfiere in diagonale, la regina in tutti e due i modi: di quante caselle libere vogliono.',
    'Il cavallo muove a «L»: due caselle in una direzione e una di lato. È l\'unico pezzo che può saltare gli altri.',
    'Il pedone avanza di una casella (anche di due alla prima mossa) e cattura solo in diagonale in avanti. Arrivato in fondo diventa regina, torre, alfiere o cavallo.',
    'Si cattura andando sulla casella di un pezzo avversario, che esce dal gioco. A ogni turno si muove un solo pezzo, e non si può passare.',
    'Se il tuo re è attaccato è «scacco»: devi pararlo subito, e non puoi mai lasciare il tuo re sotto scacco. Se non c\'è rimedio è scacco matto: hai perso.',
    'Se chi deve muovere non ha mosse ma non è sotto scacco, è stallo: patta.',
    'Qui ci sono anche l\'arrocco (si sposta il re di due caselle verso la torre) e la presa al varco; il pedone che arriva in fondo diventa sempre regina.',
    'Dai scacco matto al re dell\'altro.',
    'Regole internazionali di oggi, pubblicate dalla FIDE; qui solo quelle per cominciare.',
    'Hnefatafl',
    'Europa del nord',
    'Queste sono le regole ricostruite nel 2007 a Fetlar, nelle isole Shetland: quelle antiche non sono arrivate fino a noi.',
    'Il tavoliere ha 11 caselle per 11. Al centro stanno il re e i suoi dodici difensori; i ventiquattro attaccanti stanno sui bordi, in quattro gruppi da sei.',
    'Cominciano gli attaccanti. A turno si muove una pedina in linea retta, di quante caselle si vuole: mai in diagonale e senza saltare.',
    'La casella al centro e le quattro negli angoli sono solo del re: nessun\'altra pedina ci si può fermare.',
    'Una pedina chiusa fra due nemiche, in riga o in colonna, è catturata e si toglie dal tavoliere.',
    'Per catturare il re bisogna chiuderlo da tutti e quattro i lati.',
    'Il re vince se raggiunge una delle quattro caselle d\'angolo. Gli attaccanti vincono se catturano il re.',
    'Qui gli angoli e la casella al centro, quando è vuota, valgono come una pedina nemica per chi sta loro accanto, e sopra il centro vuoto si può passare: sono scelte di questo atlante.',
    'Il re deve arrivare in un angolo. Gli attaccanti devono catturarlo.',
    'Fetlar Hnefatafl Panel, 2007 (isole Shetland, Scozia), a partire dal tablut annotato da Linneo nel 1732.',
    'Gioco dell\'oca',
    'Italia',
    'Qui giocano due pedine, che partono fuori dal percorso: comincia chi ha le chiare.',
    'A turno si tirano i due dadi e si avanza di tante caselle quanti sono i punti.',
    'Chi arriva su un\'oca avanza ancora dello stesso numero. Al primo tiro, chi fa 6 e 3 va alla casella 26; chi fa 5 e 4 va alla 53.',
    'Casella 6, il ponte: si va alla 12. Casella 19, la locanda: si salta un turno. Casella 42, il labirinto: si torna alla 39.',
    'Caselle 31, il pozzo, e 52, la prigione: si aspetta finché arriva un\'altra pedina. Lei resta lì, e tu vai alla casella da cui era partita.',
    'Casella 58, la morte: si torna alla partenza e si ricomincia.',
    'Se arrivi su una casella occupata, ti fermi lì, e l\'altra pedina va alla casella da cui sei partito tu.',
    'Vince chi arriva alla 63 con il tiro esatto. I punti in più si fanno all\'indietro; se così si finisce su un\'oca, si torna indietro ancora dello stesso numero.',
    'Qui, se tutte e due le pedine restano ferme ad aspettare, riparte quella che aspettava da prima.',
    'Arriva per primo alla casella 63, con il tiro esatto.',
    'A. Seville, 2019 (regole tradizionali del gioco stampato); qui senza posta.',
    'Solitario della Bastiglia',
    'Francia',
    'Il tavoliere a croce ha 33 buche, in file da 3, 3, 7, 7, 7, 3 e 3. All\'inizio c\'è un piolo in ogni buca, tranne quella al centro.',
    'Una mossa è un salto: un piolo scavalca un piolo vicino e si posa nella buca vuota subito dietro.',
    'Il piolo scavalcato si toglie dal tavoliere.',
    'Si salta solo in linea retta, in orizzontale o in verticale. Mai in diagonale.',
    'Si continua finché non c\'è più nessun salto possibile.',
    'Il rompicapo è risolto se resta un solo piolo, e proprio nella buca al centro.',
    'Resta con un piolo solo, proprio al centro.',
    'Regole di oggi per il tavoliere a croce da 33 buche, riportate da H. J. R. Murray (1951).',
    'Lavagna',
    'Caccia',
    'Corsa',
    'Cattura'];

  /* io: il lato che di solito tiene la persona (0 comincia). scheda: la voce dell'atlante. paese: sigla per la bandiera */
  var MULINO = ['Chi mette tre pedine in fila lungo una linea fa un «mulino» e toglie una pedina all\'altro. Le pedine dentro un mulino sono protette, finché ce ne sono altre.',
    'Posate tutte, a turno se ne sposta una fino al punto vicino libero.', 'Chi resta con tre pedine può «volare»: le sposta su qualunque punto libero.', 'Perde chi resta con due pedine o non può più muovere.'];
  var INFO = {
    tapatan: { nome: 'Tapatan', dove: 'Filippine', scheda: 'l798', lati: ['Chiare', 'Scure'], scopo: 'Metti in fila le tue tre pedine prima dell\'altro.',
      come: ['A turno, ognuno posa una delle sue tre pedine su un punto libero.', 'Posate tutte, a turno se ne sposta una lungo una linea, fino al punto vicino libero.', 'Vince chi mette le sue tre pedine in fila: in orizzontale, in verticale o in diagonale.'],
      regole: 'Regole descritte nelle Filippine da Stewart Culin (1900).' },
    shisima: { nome: 'Shisima', dove: 'Kenya', scheda: 'l69', lati: ['Chiare', 'Scure'], scopo: 'Metti le tue tre pedine in fila passando per il centro.',
      come: ['Ognuno comincia con tre pedine vicine sul bordo.', 'A turno si sposta una pedina lungo una linea, fino al punto vicino libero: sul bordo o al centro.', 'Vince chi mette tre pedine in fila attraverso il centro.'],
      regole: 'Regole descritte in Kenya da L. Crane (1982).' },
    mulino: { nome: 'Mulino', dove: 'Europa', scheda: 'l66', lati: ['Chiare', 'Scure'], scopo: 'Lascia l\'altro con due pedine sole, o senza mosse.',
      come: ['A turno, ognuno posa una delle sue nove pedine su un punto libero.'].concat(MULINO), regole: 'Regole tradizionali europee, descritte da H. J. R. Murray (1951).' },
    morabaraba: { nome: 'Morabaraba', dove: 'Africa del sud', scheda: 'l167', lati: ['Chiare', 'Scure'], scopo: 'Lascia l\'altro con due pedine sole, o senza mosse.',
      come: ['Si gioca come il mulino, ma con dodici pedine a testa: qui le pedine sono «mucche».', 'Il tavoliere ha quattro linee in diagonale in più, e anche lì tre in fila fanno mulino.'].concat(MULINO),
      regole: 'Regole dei sotho del Lesotho descritte da R. Coertze (2002). Il tavoliere è quello a 24 punti, il più diffuso: quello dei sotho ha in più un punto al centro.' },
    oware: { nome: 'Oware', dove: 'Africa occidentale', scheda: 'l42', lati: ['Fila in basso', 'Fila in alto'], scopo: 'Cattura più semi dell\'altro: ne servono 25 su 48.',
      come: ['Le sei buche in basso sono le tue. Scegline una: i suoi semi si distribuiscono uno per buca, in senso antiorario.',
        'Se l\'ultimo seme cade in una buca dell\'altro e la porta a due o tre semi, li catturi; e così per le buche prima, finché hanno due o tre semi.',
        'Se l\'altro non ha più semi, devi fare una mossa che gliene dà.', 'Non è permessa la mossa che porterebbe via tutti i semi dell\'altro.'],
      regole: 'Regole osservate in Ghana da G. Bennett (1927).' },
    toguz: { nome: 'Toguz kumalak', dove: 'Asia centrale', scheda: 'l261', lati: ['Fila in basso', 'Fila in alto'], scopo: 'Cattura più semi dell\'altro: ne servono 82 su 162.',
      come: ['Le nove buche in basso sono le tue. Scegline una: il primo seme torna nella stessa buca, gli altri uno per buca in senso antiorario.',
        'Se l\'ultimo seme cade in una buca dell\'altro e la rende pari, catturi tutti i suoi semi.',
        'Se invece la porta a tre semi, quella buca diventa tua (un «tuzdyk»): ogni seme che ci cade è tuo. Ognuno ne può avere una sola.'],
      regole: 'Regole descritte da N. Pantusov (1906), con una regola dei tornei di oggi: niente tuzdyk nell\'ultima buca.' },
    kalah: { nome: 'Kalah', dove: 'Stati Uniti, 1940', scheda: 'kalah', lati: ['Fila in basso', 'Fila in alto'], scopo: 'Metti nel tuo granaio più semi dell\'altro.',
      come: ['Le sei buche in basso e il granaio a destra sono tuoi. Scegli una buca: i semi si distribuiscono uno per buca in senso antiorario, anche nel tuo granaio.',
        'Se l\'ultimo seme cade nel tuo granaio, giochi ancora.', 'Se cade in una tua buca vuota, catturi quel seme e quelli della buca di fronte.',
        'Quando una fila resta vuota la partita finisce: l\'altro prende i semi rimasti nella sua.'],
      regole: 'Gioco moderno, non antico: nato negli Stati Uniti nel 1940, ispirato ai mancala.' },
    volpe: { nome: 'Volpe e oche', dove: 'Europa', scheda: 'l394', lati: ['Oche', 'Volpe'], io: 1, scopo: 'Le oche vincono se chiudono la volpe. La volpe vince se cattura tante oche che non possono più chiuderla.',
      come: ['La volpe sceglie da quale punto partire. Poi si muove a turno, di un punto lungo le linee.', 'Solo la volpe cattura: salta un\'oca vicina, se il punto dietro è libero. Può fare più salti di seguito.',
        'Le oche non catturano: devono stringersi attorno alla volpe finché non può più muovere.'],
      regole: 'Regole descritte da H. J. R. Murray (1951), che vuole tutte le oche catturate. Qui la partita finisce quando ne restano tre: troppo poche per chiudere la volpe.' },
    baghchal: { nome: 'Bagh-chal', dove: 'Nepal', scheda: 'l10', lati: ['Capre', 'Tigri'], io: 1, scopo: 'Le capre vincono se bloccano le tigri. Le tigri vincono se catturano cinque capre.',
      come: ['Le quattro tigri partono dagli angoli. Le capre entrano una per turno, su un punto libero: sono venti.',
        'Le tigri si muovono di un punto lungo le linee, o saltano una capra vicina se il punto dietro è libero: la capra è catturata.',
        'Quando tutte le capre sono entrate, anche loro si muovono di un punto. Le capre non catturano.'],
      regole: 'Regole descritte da Hora (1933, valle del Teesta) e da Parlett (1976, Nepal); la vittoria con cinque capre è di Averbakh (Nepal, 1986).' },
    adugo: { nome: 'Adugo', dove: 'Brasile', scheda: 'l9', lati: ['Cani', 'Giaguaro'], io: 1, scopo: 'I cani vincono se chiudono il giaguaro. Il giaguaro vince se cattura cinque cani.',
      come: ['Il giaguaro parte dal centro e muove per primo. Tutti si muovono di un punto lungo le linee.', 'Solo il giaguaro cattura: salta un cane vicino, se il punto dietro è libero. Può fare più salti di seguito.',
        'Il triangolo in fondo è la tana: ci si entra dal punto di mezzo.'],
      regole: 'Gioco del popolo bororo (Mato Grosso, Brasile). Regole riportate da Lima (2004), che vuole tutti i cani catturati; le cinque catture sono l\'uso di oggi.' },
    alquerque: { nome: 'Alquerque', dove: 'Spagna', scheda: 'l24', lati: ['Chiare', 'Scure'], scopo: 'Cattura tutte le pedine dell\'altro.',
      come: ['Ognuno ha dodici pedine. A turno se ne sposta una fino al punto vicino libero, lungo le linee.', 'Si cattura saltando una pedina dell\'altro, se il punto dietro è libero. Si possono fare più salti di seguito.',
        'Vince chi cattura tutte le pedine dell\'altro, o lo lascia senza mosse.'],
      regole: 'Dal «Libro de los juegos» di Alfonso X (Spagna, 1283), che non dice tutto: qui catturare non è obbligatorio.' },
    tablut: { nome: 'Tablut', dove: 'Lapponia', scheda: 'l354', lati: ['Attaccanti', 'Difensori e re'], io: 1, scopo: 'Il re deve arrivare al bordo. Gli attaccanti devono catturarlo.',
      come: ['Tutte le pedine si muovono in linea retta, di quante caselle vogliono, senza saltare.', 'Una pedina chiusa fra due nemiche, in riga o in colonna, è catturata. Chi si mette da solo fra due nemiche non lo è.',
        'Il castello al centro è solo del re: una volta uscito non ci rientra nessuno, e vale come una pedina nemica per chi gli sta accanto.',
        'Il re si cattura come gli altri; ma nel castello servono quattro attaccanti, e accanto al castello tre.'],
      regole: 'Regole annotate da Linneo in Lapponia nel 1732: alcuni punti sono discussi.' },
    ur: { nome: 'Gioco reale di Ur', dove: 'Mesopotamia', scheda: 'l50', lati: ['Chiare', 'Scure'], scopo: 'Porta fuori tutte le tue sette pedine prima dell\'altro.',
      come: ['Tira i quattro dadi: ogni punta segnata vale uno. Poi muovi una pedina di quei passi lungo il tuo percorso.', 'La fila di mezzo è in comune: se arrivi su una pedina dell\'altro, la rimandi all\'inizio.',
        'Sulle rosette d\'angolo tiri ancora. Sulla rosetta al centro nessuno ti può catturare.', 'Per uscire serve il numero esatto.'],
      regole: 'Le regole antiche non si conoscono per intero: questa è la ricostruzione di Irving Finkel (2007), da una tavoletta del 177 a.C.' },
    tris: { nome: 'Tris', dove: 'Molti paesi', scheda: 'l74', lati: ['Croci', 'Cerchi'], scopo: 'Metti tre dei tuoi segni in fila prima dell\'altro.',
      come: ['Si disegna una griglia di tre caselle per tre: due linee verticali e due orizzontali.',
        'Un giocatore usa la X, l\'altro la O. Mettetevi d\'accordo su chi comincia.',
        'A turno, ognuno scrive il proprio segno in una casella vuota. Un segno già scritto non si sposta e non si cancella.',
        'Vince chi per primo mette tre dei suoi segni in fila: in riga, in colonna o in diagonale.',
        'Se la griglia si riempie e nessuno ha fatto tre in fila, la partita è pari.'],
      regole: 'Regole tradizionali, descritte da H. J. R. Murray (1951).' },
    picaria: { nome: 'Picaria', dove: 'Nuovo Messico', scheda: 'l392', lati: ['Chiare', 'Scure'], scopo: 'Metti in fila le tue tre pedine prima dell\'altro.',
      come: ['Il tavoliere è un quadrato con nove punti, tre per lato, uniti da linee diritte e diagonali. Ogni giocatore ha tre pedine.',
        'Si comincia a tavoliere vuoto. A turno, ognuno posa una pedina su un punto libero.',
        'Quando tutte e sei le pedine sono sul tavoliere, a turno se ne sposta una fino a un punto vicino libero, lungo una linea.',
        'Non si salta e non si cattura.',
        'Vince chi per primo mette le sue tre pedine in fila.',
        'Nella seconda proposta di Zaslavsky sono punti anche i quattro incroci delle diagonali piccole (tredici in tutto), e al centro non si posa finché tutte le pedine sono in gioco.',
        'Qui si gioca la seconda proposta: tredici punti, e il centro libero finché si posa.'],
      regole: 'C. Zaslavsky, 1998.' },
    achi: { nome: 'Achi', dove: 'Ghana', scheda: 'l57', lati: ['Chiare', 'Scure'], scopo: 'Lascia l\'altro con due pedine sole, o senza mosse.',
      come: ['Disegna due quadrati uno dentro l\'altro e collega con quattro linee i punti di mezzo dei loro lati: si gioca sui 16 punti dove le linee si incontrano.',
        'Ognuno ha sei pedine. A turno se ne posa una su un punto libero.',
        'Chi mette tre sue pedine in fila lungo una linea toglie dal tavoliere una pedina dell\'altro.',
        'Posate tutte le pedine, a turno se ne sposta una lungo una linea, fino al punto vicino libero.',
        'Anche muovendo, ogni volta che fai tre in fila togli una pedina all\'altro.',
        'Perde chi resta con due pedine sole.',
        'Qui, come nel mulino, non si toglie una pedina che sta in una fila di tre finché ce ne sono altre, e perde anche chi non può più muovere.'],
      regole: 'K. C. Murray, 1928-1929 (pubblicate da H. J. R. Murray, 1951).' },
    gomoku: { nome: 'Gomoku', dove: 'Giappone', scheda: 'l64', lati: ['Nere', 'Bianche'], scopo: 'Metti cinque pedine in fila prima dell\'altro.',
      come: ['Serve una griglia di 15 linee per 15 (una volta si usava quella del go, 19 per 19) e pedine nere e bianche. Si gioca sugli incroci.',
        'Comincia il Nero. A turno ognuno posa una pedina su un incrocio libero. Le pedine posate non si muovono e non si catturano.',
        'Vince chi per primo mette cinque pedine sue in fila senza buchi: in orizzontale, in verticale o in diagonale.',
        'Qui vale anche una fila più lunga di cinque.',
        'Se la griglia si riempie e nessuno ha fatto cinque, la partita è pari.'],
      regole: 'Regole d\'oggi (Wikipedia); Ludii segue H. J. R. Murray, 1951, che parte da Cho-Yo, 1905.' },
    ponghauki: { nome: 'Pong Hau K\'i', dove: 'Cina e Corea', scheda: 'l386', lati: ['Chiare', 'Scure'], scopo: 'Blocca l\'altro: perde chi non può più muovere.',
      come: ['Il tavoliere è un quadrato con le due diagonali e senza uno dei lati: cinque punti (i quattro angoli e il centro) uniti da sette linee.',
        'Ognuno ha due pedine. All\'inizio le pedine di un giocatore stanno sui due angoli di un lato, quelle dell\'altro sugli angoli del lato di fronte; il centro è vuoto.',
        'A turno si sposta una propria pedina lungo una linea fino al punto vicino, che deve essere vuoto. Non si salta e non si cattura.',
        'Dove manca il lato non si può passare: fra quei due angoli non c\'è linea.',
        'Perde chi, al proprio turno, non può muovere nessuna delle sue due pedine: l\'altro lo ha bloccato.'],
      regole: 'S. Culin, 1895 (Cina e Corea).' },
    mutorere: { nome: 'Mū tōrere', dove: 'Aotearoa Nuova Zelanda', scheda: 'l54', lati: ['Chiare', 'Scure'], scopo: 'Blocca l\'altro: perde chi non può più muovere.',
      come: ['Il tavoliere è una stella a otto punte attorno a un centro. Le punte si chiamano kewai (o kawai), il centro pūtahi. Ogni giocatore ha quattro pedine, le perepere.',
        'All\'inizio le tue quattro pedine stanno su quattro punte vicine, quelle dell\'altro sulle altre quattro. Il centro è vuoto.',
        'A turno si sposta una propria pedina su un punto vuoto vicino: da una punta alla punta accanto, da una punta al centro o dal centro a una punta.',
        'Al centro può andare solo una pedina che ha accanto, su una punta vicina, almeno una pedina dell\'altro.',
        'Non si salta mai un punto occupato e non si cattura.',
        'Vince chi blocca l\'altro: quando tocca a lui, nessuna sua pedina può muoversi.'],
      regole: 'Tuta Nihoniho, in E. Best, 1925 (East Cape).' },
    sungka: { nome: 'Sungka', dove: 'Filippine', scheda: 'l121', lati: ['Fila in basso', 'Fila in alto'], scopo: 'Metti nel tuo granaio più semi dell\'altro.',
      come: ['Il tavoliere ha due file di sette buche e un granaio a ogni estremità. Il tuo granaio è quello alla tua sinistra. All\'inizio ci sono sette semi in ogni buca.',
        'A turno si prendono tutti i semi di una propria buca e si seminano uno per buca in senso orario, anche nel proprio granaio, mai in quello dell\'altro.',
        'Se l\'ultimo seme cade nel tuo granaio, semini ancora partendo da un\'altra tua buca.',
        'Se l\'ultimo seme cade in una buca dove ce ne sono già, prendi tutti i semi di quella buca e continui a seminare.',
        'Se l\'ultimo seme cade in una buca vuota, il turno finisce. Se la buca è dalla tua parte, prendi i semi della buca di fronte per il tuo granaio.',
        'Qui si gioca una ripresa sola: chi non ha semi nelle sue buche salta il turno, e quando tutti i semi sono nei granai vince chi ne ha di più.'],
      regole: 'G. Bernardo, 1937 (Filippine).' },
    lepre: { nome: 'Cercar la liebre', dove: 'Spagna', scheda: 'l364', lati: ['Le dodici pedine', 'Lepre'], io: 1, scopo: 'Le dodici pedine vincono se chiudono la lepre. La lepre vince se ne cattura tre.',
      come: ['Si gioca sul tavoliere dell\'alquerque: 25 punti uniti da linee. Un giocatore ha una sola pedina, la lepre; l\'altro ne ha dodici.',
        'La lepre parte dal centro. Le dodici pedine riempiono le due file di un lato e i due punti alle estremità della fila di mezzo.',
        'Comincia la lepre. Poi, a turno, ognuno muove una pedina fino al punto vicino libero, lungo una linea.',
        'La lepre cattura saltando una pedina vicina, se il punto dietro è libero. Le dodici pedine non catturano mai.',
        'Più salti di seguito? Il libro non lo dice; lo storico H. J. R. Murray (1951) propone di sì.',
        'Le dodici pedine vincono se chiudono la lepre in modo che non possa più muoversi.',
        'La lepre vince se le pedine restano in nove: il libro dice che così poche non riescono più a chiuderla.',
        'Qui la lepre può fare più salti di seguito, e si comincia sempre con dodici pedine.'],
      regole: '«Libro de los juegos» di Alfonso X, 1283 (Spagna).' },
    coyote: { nome: 'Coyote', dove: 'Messico', scheda: 'l381', lati: ['Le dodici pedine', 'Coyote'], io: 1, scopo: 'Le dodici pedine vincono se chiudono il coyote. Il coyote vince se ne lascia troppo poche per chiuderlo.',
      come: ['Il tavoliere è una griglia di cinque linee per cinque. Delle diagonali ci sono solo le due lunghe, da angolo ad angolo. Si gioca sugli incroci.',
        'Un giocatore ha una pedina sola, probabilmente il coyote. L\'altro ne ha dodici: le fonti lette non dicono che nome avessero.',
        'Per cominciare, come nel gioco spagnolo: il coyote al centro, le dodici pedine sulle prime due file di un lato e ai due estremi della fila di mezzo.',
        'A turno si muove una pedina fino all\'incrocio vicino, lungo una linea.',
        'Il coyote cattura saltando una pedina vicina, se l\'incrocio dietro è libero. Può fare più salti di seguito. Se può catturare, deve farlo.',
        'Il coyote vince se cattura tutte le pedine dell\'altro. Le dodici vincono se lo chiudono e non può più muovere.',
        'Qui la partita finisce prima: quando le pedine rimaste sono meno di cinque, troppo poche per chiudere il coyote, ha vinto lui.'],
      regole: 'H. J. R. Murray, 1951.' },
    kaooa: { nome: 'Kaooa', dove: 'India', scheda: 'l453', lati: ['Kaooa', 'Tigre'], io: 1, scopo: 'I kaooa vincono se chiudono la tigre. La tigre vince se ne lascia troppo pochi per chiuderla.',
      come: ['Il tavoliere è una stella a cinque punte. Si gioca su dieci punti: le cinque punte e i cinque incroci delle linee.',
        'Un giocatore ha una sola pedina, la tigre. L\'altro ne ha sette, i kaooa.',
        'I kaooa si spostano lungo le linee, verso un punto libero, e cercano di chiudere la tigre perché non possa più muoversi.',
        'La tigre cattura un kaooa vicino saltandolo, se il punto subito dietro è libero. Il kaooa saltato esce.',
        'I kaooa vincono se bloccano la tigre. La tigre vince se cattura tutti i kaooa.',
        'Gupta non dice come si comincia. Secondo Wikipedia il tavoliere parte vuoto: i kaooa entrano uno per turno, e la tigre entra dopo il primo.',
        'Qui si comincia come dice Wikipedia, e la partita finisce quando restano meno di quattro kaooa: troppo pochi per chiudere la tigre.'],
      regole: 'H. Gupta, 1924 (India centrale).' },
    laukatakati: { nome: 'Lau Kata Kati', dove: 'India', scheda: 'l138', lati: ['Chiare', 'Scure'], scopo: 'Cattura tutte le pedine dell\'altro.',
      come: ['Il tavoliere è fatto di due triangoli uniti per la punta. In ogni triangolo, due linee di traverso e una per il lungo: in tutto 19 punti.',
        'Ognuno mette le sue nove pedine sui nove punti del suo triangolo. Resta vuoto solo il punto al centro, dove i triangoli si toccano.',
        'A turno si sposta una pedina lungo una linea, fino al punto vicino libero. La prima mossa porta per forza una pedina al centro.',
        'Si cattura come a dama: si salta una pedina avversaria vicina e si atterra sul punto libero subito dietro, in linea retta. La pedina saltata esce.',
        'Secondo Datta si cattura una sola pedina per volta.',
        'Vince chi cattura tutte e nove le pedine dell\'altro.'],
      regole: 'J. Datta, 1933 (Basso Bengala, India).' },
    yote: { nome: 'Yoté', dove: 'Senegal', scheda: 'l666', lati: ['Chiare', 'Scure'], scopo: 'Cattura tutte le pedine dell\'altro.',
      come: ['Il tavoliere ha 5 × 5 caselle ed è vuoto all\'inizio. Ognuno ha dodici pedine in mano.',
        'Al tuo turno fai una sola cosa: posi una pedina su una casella libera, oppure muovi una pedina già posata.',
        'Una pedina si muove di una casella: avanti, indietro o di lato, mai in diagonale.',
        'Catturi saltando una pedina dell\'altro che ti sta accanto, se la casella subito dietro è libera.',
        'Dopo ogni cattura togli dal tavoliere un\'altra pedina dell\'altro, a tua scelta.',
        'Non devi posare subito tutte le pedine: puoi tenerne qualcuna di riserva. Béart dice che spesso se ne tengono due.',
        'Vince chi cattura tutte le pedine dell\'altro.'],
      regole: 'Charles Béart, 1955 (Senegal).' },
    konane: { nome: 'Kōnane', dove: 'Hawaii', scheda: 'l31', lati: ['Nere', 'Bianche'], scopo: 'Fai l\'ultimo salto: perde chi non può più saltare.',
      come: ['Il tavoliere ha dieci file di dieci posti. Si riempie tutto di sassolini, neri e bianchi alternati come in una scacchiera: cinquanta per colore.',
        'Il nero toglie un suo sassolino: uno di quelli nei quattro posti al centro, oppure uno d\'angolo.',
        'Il bianco toglie un suo sassolino accanto al posto vuoto, nella stessa riga o colonna.',
        'Poi si gioca a turno. Ogni mossa è un salto: un tuo sassolino scavalca un sassolino avversario vicino e atterra nel posto vuoto subito dietro. Il sassolino saltato è catturato.',
        'Si salta solo in riga o in colonna, mai in diagonale.',
        'Con lo stesso sassolino puoi fare più salti di seguito, ma sempre nella stessa direzione.',
        'Non esistono mosse senza cattura. Chi al suo turno non può saltare ha perso.'],
      regole: 'Kaahaaina Naihe, in K. Emory, 1924 (Hawaii).' },
    damainglese: { nome: 'Dama inglese', dove: 'Gran Bretagna e Stati Uniti', scheda: 'l28', lati: ['Scure', 'Chiare'], scopo: 'Cattura tutte le pedine dell\'altro.',
      come: ['Il tavoliere ha 64 caselle chiare e scure. Ognuno ha dodici pedine sulle caselle scure delle tre file più vicine a sé. Comincia chi ha le pedine scure.',
        'A turno si muove una pedina di una casella in diagonale in avanti, su una casella libera. Si gioca solo sulle caselle scure.',
        'Si cattura saltando in diagonale in avanti una pedina avversaria vicina, se la casella subito dietro è libera. La pedina saltata esce dal gioco.',
        'Catturare è obbligatorio. Se dalla casella di arrivo si può saltare ancora, si deve continuare. Se ci sono più catture possibili, si sceglie quella che si vuole.',
        'La pedina che arriva sull\'ultima fila diventa dama: le si mette sopra un\'altra pedina. La mossa finisce lì, anche se ci sarebbe un altro salto.',
        'La dama muove e cattura come la pedina, di una casella in diagonale, ma sia in avanti sia indietro.',
        'Una pedina può catturare una dama. Vince chi cattura tutte le pedine dell\'altro o lo lascia senza mosse.',
        'Queste regole bastano per cominciare. Nei tornei ce ne sono altre, per esempio sulle prime mosse e sulla patta.'],
      regole: 'Regole di oggi, riportate da H. J. R. Murray (1951); qui solo quelle per cominciare.' },
    damaturca: { nome: 'Dama turca', dove: 'Turchia', scheda: 'l27', lati: ['Chiare', 'Scure'], scopo: 'Cattura tutte le pedine dell\'altro.',
      come: ['Il tavoliere ha 64 caselle, otto per otto: non serve che siano di due colori. Ognuno ha sedici pedine sulla seconda e sulla terza fila; la prima resta vuota.',
        'A turno si muove una pedina di una casella, in avanti o di lato. Mai indietro e mai in diagonale.',
        'Si cattura saltando una pedina avversaria vicina, in avanti o di lato, se la casella subito dietro è libera. La pedina saltata esce subito.',
        'Catturare è obbligatorio. Si possono fare più salti di seguito, e fra le catture possibili va scelta quella che prende più pedine.',
        'La pedina che arriva sull\'ultima fila diventa dama. La dama va dritta in avanti, indietro o di lato, di quante caselle libere vuole.',
        'La dama cattura anche da lontano: salta una pedina sulla sua linea e si ferma in una casella libera dietro. Fra due catture non può invertire la marcia.',
        'Vince chi cattura tutte le pedine dell\'altro o lo blocca, così che non possa più muovere.',
        'Queste regole bastano per cominciare. Il gioco completo ne ha altre, per esempio per il finale con una dama contro una sola pedina.'],
      regole: 'Regole di oggi, riportate da H. J. R. Murray (1951); qui solo quelle per cominciare.' },
    scacchi: { nome: 'Scacchi', dove: 'In tutto il mondo', scheda: 'l16', lati: ['Bianco', 'Nero'], scopo: 'Dai scacco matto al re dell\'altro.',
      come: ['La scacchiera ha 64 caselle chiare e scure, otto per otto, con una casella chiara nell\'angolo a destra di ciascuno. Ognuno ha sedici pezzi. Comincia il Bianco.',
        'In prima fila il Bianco mette, da sinistra: torre, cavallo, alfiere, regina, re, alfiere, cavallo, torre; davanti, gli otto pedoni. Il Nero fa lo stesso di fronte, allo specchio.',
        'Il re muove di una casella in ogni direzione. La torre va dritta, l\'alfiere in diagonale, la regina in tutti e due i modi: di quante caselle libere vogliono.',
        'Il cavallo muove a «L»: due caselle in una direzione e una di lato. È l\'unico pezzo che può saltare gli altri.',
        'Il pedone avanza di una casella (anche di due alla prima mossa) e cattura solo in diagonale in avanti. Arrivato in fondo diventa regina, torre, alfiere o cavallo.',
        'Si cattura andando sulla casella di un pezzo avversario, che esce dal gioco. A ogni turno si muove un solo pezzo, e non si può passare.',
        'Se il tuo re è attaccato è «scacco»: devi pararlo subito, e non puoi mai lasciare il tuo re sotto scacco. Se non c\'è rimedio è scacco matto: hai perso.',
        'Se chi deve muovere non ha mosse ma non è sotto scacco, è stallo: patta.',
        'Qui ci sono anche l\'arrocco (si sposta il re di due caselle verso la torre) e la presa al varco; il pedone che arriva in fondo diventa sempre regina.'],
      regole: 'Regole internazionali di oggi, pubblicate dalla FIDE; qui solo quelle per cominciare.' },
    hnefatafl: { nome: 'Hnefatafl', dove: 'Europa del nord', scheda: 'l14', lati: ['Attaccanti', 'Difensori e re'], io: 1, scopo: 'Il re deve arrivare in un angolo. Gli attaccanti devono catturarlo.',
      come: ['Queste sono le regole ricostruite nel 2007 a Fetlar, nelle isole Shetland: quelle antiche non sono arrivate fino a noi.',
        'Il tavoliere ha 11 caselle per 11. Al centro stanno il re e i suoi dodici difensori; i ventiquattro attaccanti stanno sui bordi, in quattro gruppi da sei.',
        'Cominciano gli attaccanti. A turno si muove una pedina in linea retta, di quante caselle si vuole: mai in diagonale e senza saltare.',
        'La casella al centro e le quattro negli angoli sono solo del re: nessun\'altra pedina ci si può fermare.',
        'Una pedina chiusa fra due nemiche, in riga o in colonna, è catturata e si toglie dal tavoliere.',
        'Per catturare il re bisogna chiuderlo da tutti e quattro i lati.',
        'Il re vince se raggiunge una delle quattro caselle d\'angolo. Gli attaccanti vincono se catturano il re.',
        'Qui gli angoli e la casella al centro, quando è vuota, valgono come una pedina nemica per chi sta loro accanto, e sopra il centro vuoto si può passare: sono scelte di questo atlante.'],
      regole: 'Fetlar Hnefatafl Panel, 2007 (isole Shetland, Scozia), a partire dal tablut annotato da Linneo nel 1732.' },
    oca: { nome: 'Gioco dell\'oca', dove: 'Italia', scheda: 'l126', lati: ['Chiare', 'Scure'], scopo: 'Arriva per primo alla casella 63, con il tiro esatto.',
      come: ['Qui giocano due pedine, che partono fuori dal percorso: comincia chi ha le chiare.',
        'A turno si tirano i due dadi e si avanza di tante caselle quanti sono i punti.',
        'Chi arriva su un\'oca avanza ancora dello stesso numero. Al primo tiro, chi fa 6 e 3 va alla casella 26; chi fa 5 e 4 va alla 53.',
        'Casella 6, il ponte: si va alla 12. Casella 19, la locanda: si salta un turno. Casella 42, il labirinto: si torna alla 39.',
        'Caselle 31, il pozzo, e 52, la prigione: si aspetta finché arriva un\'altra pedina. Lei resta lì, e tu vai alla casella da cui era partita.',
        'Casella 58, la morte: si torna alla partenza e si ricomincia.',
        'Se arrivi su una casella occupata, ti fermi lì, e l\'altra pedina va alla casella da cui sei partito tu.',
        'Vince chi arriva alla 63 con il tiro esatto. I punti in più si fanno all\'indietro; se così si finisce su un\'oca, si torna indietro ancora dello stesso numero.',
        'Qui, se tutte e due le pedine restano ferme ad aspettare, riparte quella che aspettava da prima.'],
      regole: 'A. Seville, 2019 (regole tradizionali del gioco stampato); qui senza posta.' },
    solitario: { nome: 'Solitario della Bastiglia', dove: 'Francia', scheda: 'l100', lati: ['Chiare', 'Scure'], scopo: 'Resta con un piolo solo, proprio al centro.',
      come: ['Il tavoliere a croce ha 33 buche, in file da 3, 3, 7, 7, 7, 3 e 3. All\'inizio c\'è un piolo in ogni buca, tranne quella al centro.',
        'Una mossa è un salto: un piolo scavalca un piolo vicino e si posa nella buca vuota subito dietro.',
        'Il piolo scavalcato si toglie dal tavoliere.',
        'Si salta solo in linea retta, in orizzontale o in verticale. Mai in diagonale.',
        'Si continua finché non c\'è più nessun salto possibile.',
        'Il rompicapo è risolto se resta un solo piolo, e proprio nella buca al centro.'],
      regole: 'Regole di oggi per il tavoliere a croce da 33 buche, riportate da H. J. R. Murray (1951).' }
  };
  var PERCHE = { fila: 'Tre in fila.', pochi: 'Chi perde è rimasto con due pedine.', bloccato: 'Chi perde non può più muovere.', chiuso: 'Chi perde non può più muovere.', prese: 'Catturate abbastanza pedine.',
    bordo: 'Il re ha raggiunto il bordo.', re: 'Il re è stato catturato.', arrivo: 'Tutte le pedine sono arrivate.', patta: 'Troppe mosse senza catture.',
    piena: 'Il tavoliere è pieno.', cinque: 'Cinque in fila.', giri: 'Troppe mosse senza che nessuno vinca.', matto: 'Scacco matto.', stallo: 'Stallo: chi deve muovere non ha mosse.',
    cinquanta: 'Cinquanta mosse a testa senza catture né pedoni mossi.', materiale: 'Restano troppo pochi pezzi per dare scacco matto.', oca: 'Arrivata alla casella 63.', angolo: 'Il re ha raggiunto un angolo.',
    perfetto: 'Risolto: un piolo solo, e proprio al centro!', risolto: 'Quasi: un piolo solo, ma non al centro.' };
  /* l'elenco dei giochi, per famiglie */
  var GRUPPI = [['In fila', ['tris', 'tapatan', 'shisima', 'picaria', 'achi', 'mulino', 'morabaraba', 'gomoku']], ['Blocco', ['ponghauki', 'mutorere']], ['Semina', ['oware', 'toguz', 'kalah', 'sungka']],
    ['Caccia', ['volpe', 'baghchal', 'adugo', 'lepre', 'coyote', 'kaooa']], ['Cattura', ['alquerque', 'laukatakati', 'yote', 'konane', 'damainglese', 'damaturca', 'scacchi']],
    ['Assedio', ['tablut', 'hnefatafl']], ['Corsa', ['ur', 'oca']], ['Da soli', ['solitario']]];
  var PEZZI = ['pedone', 'cavallo', 'alfiere', 'torre', 'regina', 're'], NOMI_OCA = { oca: 'oca', ponte: 'ponte', locanda: 'locanda', pozzo: 'pozzo', labirinto: 'labirinto', prigione: 'prigione', morte: 'morte' };
  var EVENTI_OCA = { oca: 'Oca: si avanza ancora.', ponte: 'Ponte: si va alla 12.', locanda: 'Locanda: un turno fermi.', pozzo: 'Pozzo: si aspetta un\'altra pedina.', prigione: 'Prigione: si aspetta un\'altra pedina.',
    labirinto: 'Labirinto: si torna alla 39.', morte: 'Morte: si ricomincia da capo.', scambio: 'Casella occupata: le pedine si scambiano il posto.', libera: 'Casella occupata: le pedine si scambiano il posto.',
    dadi: 'Primo tiro fortunato: si vola avanti.', indietro: 'Punti in più: si torna indietro dalla 63.', riparte: 'Chi aspettava riparte.' };

  function collega(o) {
    var tr = o.tr, trv = o.trv, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    var K = o.prefisso + '-partita', KV = o.prefisso + '-vittorie', KA = o.prefisso + '-aspetto';
    var el = null, id = null, g = null, stato = null, scelta = null, storia = [], io = 0, modo = 'atlante', livello = 2, pensa = null, ultimo = null, ripresa = false, primaDi = null, consiglio = null, aspettoAperto = false, dist = null, lez = null, detto = '', dettoLontano = '';
    var suoni = typeof Suoni !== 'undefined' ? Suoni.crea({ tema: o.suoni || 'legno', prefisso: o.prefisso }) : null;
    function suona(f) { try { if (suoni) suoni.suona(f); } catch (e) {} }
    function leggi(k, vuoto) { try { return JSON.parse(localStorage.getItem(k)) || vuoto; } catch (e) { return vuoto; } }
    function scrivi(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function vittorie() { return leggi(KV, {}); }
    Tavolieri.scegli(leggi(KA, {}));   // l'aspetto scelto l'ultima volta
    /* mandare un collegamento: il foglio «Condividi» del telefono se c'è, altrimenti negli appunti. Dice com'è andata: 'condiviso', 'copiato', 'annullato', 'no' */
    function copiaTesto(t) { try { return navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t).then(function () { return 'copiato'; }, function () { return 'no'; }) : Promise.resolve('no'); } catch (e) { return Promise.resolve('no'); } }
    function condividi(url, testo) {
      try { if (navigator.share) return navigator.share({ title: document.title, text: testo, url: url }).then(function () { return 'condiviso'; }, function (e) { return e && e.name === 'AbortError' ? 'annullato' : copiaTesto(url); }); } catch (e) {}
      return copiaTesto(url);
    }
    /* ---------- «A distanza»: la partita sta in un collegamento (distanza.js); qui si ricorda solo da che parte gioco in ognuna ---------- */
    var KD = o.prefisso + '-distanza';
    function salvaDist() {
      var t = leggi(KD, {}), k; if (!t || typeof t !== 'object' || Array.isArray(t)) t = {};
      Object.keys(t).forEach(function (x) { if (!t[x] || typeof t[x] !== 'object') delete t[x]; });   // una voce rovinata non deve far cadere la pagina
      t[dist.nome] = { id: id, io: io, m: dist.mosse.join(''), u: dist.mia ? 1 : 0, s: dist.mandata ? 1 : 0, q: Date.now() };   // u: l'ultima mossa l'ho fatta io; s: l'ho già mandata
      k = Object.keys(t).sort(function (a, b) { return (Number(t[b].q) || 0) - (Number(t[a].q) || 0); }); k.slice(12).forEach(function (x) { delete t[x]; });   // restano le ultime dodici
      scrivi(KD, t);
    }
    function nuovaDist() { return { nome: Distanza.nome(), mosse: [], storia: [], mandata: false, mia: false }; }
    /* la barra dell'indirizzo porta sempre la partita com'è adesso: se la pagina si ricarica la partita torna, e chi copia da lì manda la mossa giusta.
       Uscendo dalla partita a distanza torna l'indirizzo di prima */
    var hashPrima = null;
    function barra(via) {
      try {
        if (dist && id && !via) { if (hashPrima === null) hashPrima = /^#distanza=/.test(location.hash) ? '' : location.hash; history.replaceState(null, '', '#distanza=' + Distanza.codice(id, dist.nome, dist.mosse)); }
        else if (/^#distanza=/.test(location.hash)) { history.replaceState(null, '', location.pathname + location.search + (hashPrima || '')); hashPrima = null; }
      } catch (e) {}
    }
    var nonValido = false;
    function mostraNonValido() {
      nonValido = true; id = null; dist = null;
      mostra('<p class="nota">' + esc(tr('Questo collegamento non è una partita valida: chiedi a chi te l\'ha mandato di mandarlo di nuovo.')) + '</p><p class="partita-altro"><button type="button" data-fa="elenco">' + esc(tr('Tutti i giochi')) + '</button></p>', tr('Gioco a distanza'));
    }
    function indirizzoDist() { return (o.indirizzo || location.origin + location.pathname) + '#distanza=' + Distanza.codice(id, dist.nome, dist.mosse); }
    function apriDistanza(cod) {
      var d = typeof Distanza !== 'undefined' ? Distanza.leggi(cod) : null, mia, fin, scritte;
      clearTimeout(pensa); pensa = null;
      if (!d || !Object.prototype.hasOwnProperty.call(INFO, d.id)) return mostraNonValido();
      nonValido = false;
      mia = leggi(KD, {}); mia = mia && typeof mia === 'object' && Object.prototype.hasOwnProperty.call(mia, d.nome) ? mia[d.nome] : null;
      mia = mia && typeof mia === 'object' && mia.id === d.id ? mia : null; scritte = d.mosse.join('');
      detto = d.mosse.length ? 'Ti hanno mandato una mossa.' : 'Ti hanno invitato a una partita.';
      if (mia && typeof mia.m === 'string' && mia.m.length > scritte.length && mia.m.indexOf(scritte) === 0) {   // un collegamento vecchio: su questo dispositivo la partita è già più avanti
        var avanti = Distanza.leggi(Distanza.codice(d.id, d.nome, [mia.m])); if (avanti) { d = avanti; detto = 'Questo collegamento è vecchio: qui la partita è già più avanti.'; }
      } else if (mia && typeof mia.m === 'string' && scritte.indexOf(mia.m) !== 0) detto = 'Attenzione: questo collegamento non continua la partita che hai su questo dispositivo. Chiedi a chi gioca con te di mandarlo di nuovo.';   // mosse permesse, ma non è la nostra partita
      id = d.id; g = Motore.giochi[id]; stato = d.stato; scelta = null; storia = []; ripresa = false; consiglio = null; modo = 'distanza'; dettoLontano = '';
      ultimo = d.ultimo && g.tavola.tipo === 'ur' ? { da: d.ultimo.da, a: d.ultimo.a, chi: d.di } : d.ultimo;
      var pref = leggi(o.prefisso + '-gioco', {}) || {}; livello = [1, 2, 3].indexOf(pref.livello) >= 0 ? pref.livello : 2;   // serve se poi si torna a giocare contro l'atlante
      fin = g.esito(stato);
      io = mia ? (mia.io ? 1 : 0) : fin && d.chi != null ? 1 - d.chi : stato.t;   // chi riceve un collegamento è quello che deve muovere (o, a partita finita, chi non ha scritto l'ultima mossa)
      if (mia && stato.t !== io && !fin && detto.indexOf('vecchio') < 0 && detto.indexOf('Attenzione') < 0) detto = '';   // è il mio stesso collegamento: niente «ti hanno mandato»
      var uguale = !!(mia && mia.m === d.mosse.join(''));
      dist = { nome: d.nome, mosse: d.mosse, storia: [], mandata: uguale && !!mia.s, mia: uguale && !!mia.u, ricevuta: true };
      barra(); cornice(); poi();   // il lato si ricorda solo quando muovo o mando: aprire il proprio collegamento in un altro browser non deve decidere niente
    }
    /* la mossa è partita (dal foglio «Condividi», dagli appunti, o copiata a mano dal riquadro): non si annulla più */
    function mandataOra() { if (!dist) return; dist.mandata = true; storia = []; dist.storia = []; salvaDist(); }
    function manda() {
      if (!dist) return;
      var questa = dist, e = g.esito(stato);
      salvaDist();   // chi manda un invito o una mossa è da questa parte: si ricorda subito
      condividi(indirizzoDist(), tr(INFO[id].nome) + ' · ' + tr(e ? 'Partita finita.' : dist.mosse.length ? 'Tocca a te.' : 'Ti invito a una partita.')).then(function (come) {
        if (dist !== questa) return;   // nel frattempo è cominciata un'altra partita
        if (come === 'condiviso' || come === 'copiato') mandataOra();
        dettoLontano = come === 'copiato' ? 'Collegamento copiato: incollalo in un messaggio.' : come === 'no' ? 'Non riesco a copiare: copia tu l\'indirizzo qui sotto.' : '';
        disegna();
      });
    }
    /* un collegamento arrivato alla pagina: #gioca=oware, #lezione=mulino, #rompicapo, #rompicapo=12, #distanza=… Dice se l'ha riconosciuto */
    function daLink(h, primo) {
      h = String(h || '');
      var d = /distanza=([A-Za-z0-9-]{6,12100})/.exec(h), r = /rompicapo(?:=(\d{1,4}))?/.exec(h), l = /lezione=([a-z]+)/.exec(h), p = /gioca=([a-z]+)/.exec(h);
      if (d && typeof Distanza !== 'undefined') { if (lez && lez.aperta()) lez.chiudi(); if (primo || !dist || !apertaQui() || Distanza.codice(id, dist.nome, dist.mosse) !== d[1]) apriDistanza(d[1]); return true; }
      if (r && lez && lez.quanti()) { lez.rompicapo(r[1]); return true; }
      if (l && lez && lez.ha(l[1])) { if (!apertaQui() || id !== l[1]) apri(l[1]); lez.lezione(l[1]); return true; }
      if (p && Object.prototype.hasOwnProperty.call(INFO, p[1]) && Object.prototype.hasOwnProperty.call(Motore.giochi, p[1])) { if (primo || !apertaQui() || id !== p[1]) { if (lez && lez.aperta()) lez.chiudi(); apri(p[1]); } return true; }
      return false;
    }

    /* ---------- «Aspetto»: tavoliere, pedine e colori a scelta ---------- */
    function aspettoHtml() {
      var ora = Tavolieri.scegli();
      function fila(che, titolo, voci, nome) {
        return '<div class="aspetto-fila"><span class="aspetto-titolo">' + esc(tr(titolo)) + ' <small class="aspetto-nome">' + esc(tr(nome(voci[ora[che]]))) + '</small></span> <span class="aspetto-voci" role="group" aria-label="' + esc(tr(titolo)) + '">' +
          Object.keys(voci).map(function (k) {
            return '<button type="button" data-fa="aspetto" data-v="' + che + ':' + k + '" aria-pressed="' + (ora[che] === k) + '"' + (ora[che] === k ? ' class="attivo"' : '') + ' title="' + esc(tr(nome(voci[k]))) + '" aria-label="' + esc(tr(nome(voci[k]))) + '">' + Tavolieri.campione(che, k) + '</button>';
          }).join('') + '</span></div>';
      }
      return '<details class="partita-aspetto"' + (aspettoAperto ? ' open' : '') + '><summary>' + esc(tr('Aspetto')) + ' <span class="aspetto-ora" aria-hidden="true">' + Tavolieri.campione('tavola', ora.tavola) + Tavolieri.campione('pedine', ora.pedine) + '</span></summary>' +
        fila('tavola', 'Tavoliere', Pedine.TEMI, function (x) { return x.nome; }) + fila('pedine', 'Pedine', Pedine.SERIE, function (x) { return x; }) + fila('colori', 'Colori', Pedine.COLORI, function (x) { return x.nome; }) + '</details>';
    }

    function crea() {
      if (el) return;
      el = document.createElement('section'); el.id = 'partita'; el.className = 'partita'; el.hidden = true;
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'partita-titolo'); el.tabIndex = -1;
      document.body.appendChild(el);
      el.addEventListener('click', function (e) {
        var p = e.target.closest('.tv-p'), b = e.target.closest('[data-fa]');
        if (p && el.querySelector('.partita-tavola') && el.querySelector('.partita-tavola').contains(p)) return tocca(Number(p.dataset.i));
        if (e.target.classList && e.target.classList.contains('lontano-indirizzo')) try { e.target.select(); } catch (er) {}
        if (b) fa(b.dataset.fa, b.dataset.v);
      });
      el.addEventListener('change', function (e) { var s = e.target.closest('select[data-fa]'); if (s) fa(s.dataset.fa, s.value); });
      /* chi copia a mano il collegamento dal riquadro l'ha mandato: da lì la mossa non si annulla più (dopo la copia, per non disturbarla) */
      el.addEventListener('copy', function (e) { if (dist && e.target && e.target.classList && e.target.classList.contains('lontano-indirizzo')) setTimeout(function () { if (dist && !dist.mandata) { mandataOra(); disegna(); } }, 0); });
      el.addEventListener('toggle', function (e) { if (e.target.classList && e.target.classList.contains('partita-aspetto')) aspettoAperto = e.target.open; }, true);
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.stopPropagation(); return chiudi(); }
        var p = e.target.closest && e.target.closest('.tv-p');
        if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tocca(Number(p.dataset.i)); }
      });
    }
    function mostra(html, titolo) {
      crea();
      if (el.hidden) primaDi = document.activeElement;
      el.innerHTML = '<div class="partita-testa">' + (id ? '<button type="button" class="partita-indietro" data-fa="elenco">‹ ' + esc(tr('Tutti i giochi')) + '</button>' : '<span></span>') +
        '<h2 id="partita-titolo">' + esc(titolo) + '</h2><button type="button" class="partita-chiudi" data-fa="chiudi" aria-label="' + esc(tr('Chiudi')) + '">×</button></div><div class="partita-corpo">' + html + '</div>';
      el.hidden = false; document.documentElement.classList.add('in-partita'); el.focus();
    }
    function chiudi() {
      if (!el || el.hidden) return;
      clearTimeout(pensa); pensa = null; el.hidden = true; document.documentElement.classList.remove('in-partita');
      barra(true);   // l'indirizzo non resta quello della partita: riaprendo lo stesso collegamento la partita torna
      if (primaDi && primaDi.focus) try { primaDi.focus(); } catch (e) {}
    }
    function apertaQui() { return !!el && !el.hidden; }
    function aperta() { return apertaQui() || !!(lez && lez.aperta()); }

    /* ---------- elenco dei giochi ---------- */
    function timbro(k) {
      var v = vittorie()[k], l = v ? Math.max(0, Math.min(3, Math.floor(Number(v.l) || 0))) : 0, gg = Motore.giochi[k];
      if (!l) return '';
      return '<span class="partita-timbro" title="' + esc(gg && gg.solo ? tr(PERCHE[l === 3 ? 'perfetto' : 'risolto']) : trv('Battuto al livello {l}', { l: tr(['', 'Facile', 'Medio', 'Difficile'][l]) })) + '">' + '★'.repeat(l) + '</span>';
    }
    /* una partita salvata si riprende solo se è fatta di numeri e parole semplici e il gioco la sa leggere: mai testo arrivato da fuori nella pagina */
    function sana(v, fondo) {
      if (v === null || typeof v === 'boolean') return true;
      if (typeof v === 'number') return isFinite(v);
      if (typeof v === 'string') return /^[a-z]{0,12}$/.test(v);
      if (typeof v !== 'object' || (fondo || 0) > 6) return false;
      return (Array.isArray(v) ? v : Object.keys(v).map(function (k) { return /^[a-zA-Z]\w{0,11}$/.test(k) ? v[k] : undefined; })).every(function (x) { return x !== undefined && sana(x, (fondo || 0) + 1); });
    }
    function ripresa_buona(gg, st) { try { return sana(st) && !gg.esito(st) && gg.mosse(st).length > 0 && Tavolieri.disegna(gg, st, {}).length > 0; } catch (e) { return false; } }
    function scegli() {
      clearTimeout(pensa); pensa = null; id = null; dist = null; nonValido = false; barra();
      var oggi = delGiorno();
      function voce(k) {
        var x = INFO[k], gg = Motore.giochi[k];
        if (!x || !gg) return '';
        return '<li><button type="button" data-fa="apri" data-v="' + k + '">' + Tavolieri.disegna(gg, gg.nuova(), { piccolo: true }) + '<strong>' + esc(tr(x.nome)) + '</strong><span>' + esc(tr(x.dove)) +
          (k === oggi ? ' · ' + esc(tr('Gioco del giorno')) : '') + '</span>' + timbro(k) + '</button></li>';
      }
      mostra('<p class="nota">' + esc(tr('Scegli un gioco: contro l\'atlante, o in due sullo stesso schermo.')) + '</p>' + (lez && lez.quanti() ? '<p class="partita-altro partita-rompicapo"><button type="button" data-fa="rompicapo">' + esc(tr('Rompicapo della settimana')) + '</button></p>' : '') + aspettoHtml() + GRUPPI.map(function (gr) {
        return '<h3 class="partita-gruppo">' + esc(tr(gr[0])) + '</h3><ul class="partita-elenco">' + gr[1].map(voce).join('') + '</ul>';
      }).join(''), tr('Giochi da giocare qui'));
    }
    /* ogni giorno un gioco diverso, uguale per tutti: il primo che si apre con «Gioca subito» */
    function delGiorno(d) { d = d || new Date(); var n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); return Motore.ordine[n % Motore.ordine.length]; }

    /* ---------- una partita ---------- */
    function apri(k, nuova, lato) {
      if (!Motore.giochi[k]) return scegli();
      clearTimeout(pensa); pensa = null;
      id = k; g = Motore.giochi[k]; scelta = null; storia = []; ultimo = null; ripresa = false; consiglio = null; dist = null; detto = ''; dettoLontano = ''; nonValido = false; barra();
      var x = leggi(K, null), pref = leggi(o.prefisso + '-gioco', {});
      livello = [1, 2, 3].indexOf(pref.livello) >= 0 ? pref.livello : 2; modo = pref.modo === 'due' ? 'due' : 'atlante'; io = INFO[k].io || 0;
      if (nuova && lato != null) io = lato ? 1 : 0;   // «Nuova partita» tiene il lato scelto
      if (!nuova && x && x.id === k && x.stato && ripresa_buona(g, x.stato)) { stato = x.stato; io = x.io ? 1 : 0; modo = x.modo === 'due' ? 'due' : 'atlante'; livello = [1, 2, 3].indexOf(x.livello) >= 0 ? x.livello : 2; ripresa = x.stato.n > 0; }
      else stato = g.nuova();
      if (g.famiglia === 'semina' || g.solo) io = 0;   // nei mancala chi gioca sta sempre nella fila in basso
      if (g.solo) modo = 'atlante';   // da soli non c'è «In due»: il risultato si conta sempre
      cornice(); poi();
    }
    function cornice() {
      var x = INFO[id], v = vittorie()[id], solo = !!g.solo;
      mostra('<p class="partita-dove">' + esc(tr(x.dove)) + ' · ' + esc(tr(solo ? 'Si gioca da soli.' : 'Si gioca in due.')) + (v && v.n ? ' <span class="partita-conto">' + esc(trv('Vinte {v} su {n}', v)) + '</span>' : '') + '</p>' +
        '<div class="partita-scelte">' + (solo ? '' : '<span class="gruppo" role="group">' +
        ['atlante', 'due'].concat(typeof Distanza !== 'undefined' ? ['distanza'] : []).map(function (m) { return '<button type="button" data-fa="modo" data-v="' + m + '" aria-pressed="' + (modo === m) + '"' + (modo === m ? ' class="attivo"' : '') + '>' + esc(tr(m === 'due' ? 'In due' : m === 'distanza' ? 'A distanza' : 'Contro l\'atlante')) + '</button>'; }).join('') + '</span>') +
        (modo !== 'due' && !solo ? (g.sorte || modo === 'distanza' ? '' : '<label>' + esc(tr('Livello')) + ' <select data-fa="livello">' + [1, 2, 3].map(function (l) { return '<option value="' + l + '"' + (l === livello ? ' selected' : '') + '>' + esc(tr(['', 'Facile', 'Medio', 'Difficile'][l])) + '</option>'; }).join('') + '</select></label>') +
          (g.famiglia === 'semina' || (dist && (dist.mosse.length || dist.ricevuta)) ? '' : '<label>' + esc(tr('Gioco con')) + ' <select data-fa="lato">' + [0, 1].map(function (l) { return '<option value="' + l + '"' + (l === io ? ' selected' : '') + '>' + esc(tr(x.lati[l])) + '</option>'; }).join('') + '</select></label>') : '') +
        (suoni ? '<button type="button" data-fa="suoni" aria-pressed="' + suoni.acceso() + '" aria-label="' + esc(tr('Suoni')) + '" class="partita-suoni' + (suoni.acceso() ? ' attivo' : '') + '">♪</button>' : '') + '</div>' +
        '<p class="partita-stato" role="status" aria-live="polite"></p><div class="partita-tavola"></div><div class="partita-azioni"></div><div class="partita-lontano"></div>' + aspettoHtml() +
        '<details class="partita-come"' + (stato.n ? '' : ' open') + '><summary>' + esc(tr('Come si gioca')) + '</summary>' + regole(id) +
        '<p class="partita-altro"><button type="button" data-fa="stampa">' + esc(tr('Stampa e gioca')) + '</button>' + (x.scheda && o.scheda ? ' <button type="button" data-fa="scheda">' + esc(tr('Apri la scheda')) + '</button>' : '') +
        (lez && lez.ha(id) ? ' <button type="button" data-fa="lezione">' + esc(tr('Lezione: prova tu')) + '</button>' : '') +
        (typeof Insegnante !== 'undefined' && Insegnante.ha(id) ? ' <button type="button" data-fa="insegnante">' + esc(tr('Scheda per l\'insegnante')) + '</button>' : '') + '</p></details>', tr(x.nome));
    }
    function regole(k) {
      var x = INFO[k];
      return '<p><strong>' + esc(tr('Scopo')) + '.</strong> ' + esc(tr(x.scopo)) + '</p><ol>' + x.come.map(function (c) { return '<li>' + esc(tr(c)) + '</li>'; }).join('') + '</ol><p class="nota"><strong>' + esc(tr('Le regole')) + '.</strong> ' + esc(tr(x.regole)) + '</p>';
    }
    function umano() { return modo === 'due' || stato.t === io || !!g.solo; }
    function nomeCasella(i) {
      var t = g.tavola.tipo, fam = g.famiglia;
      if (t === 'buche') return trv('Buca {n}: {k} semi', { n: i % g.lato + 1, k: stato.b[i] });
      if (t === 'ur') return trv('Casella {n}', { n: i });
      if (t === 'oca') {
        var sp = g.tavola.speciali[i], chi = [];
        [0, 1].forEach(function (l) { if (stato.p[l] === i) chi.push(tr(INFO[id].lati[l])); });
        return trv('Casella {n}', { n: i }) + (NOMI_OCA[sp] ? ': ' + tr(NOMI_OCA[sp]) : '') + (chi.length ? ' (' + chi.join(', ') + ')' : '');
      }
      var v = stato.c[i], lato = v < 0 ? tr('vuoto') : g.solo ? tr('piolo') : tr(INFO[id].lati[fam === 'tenaglia' ? (v === 0 ? 0 : 1) : fam === 'scacchi' ? v & 1 : v % 2]);
      if (v >= 0 && fam === 'scacchi') lato = tr(PEZZI[v >> 1]) + ', ' + lato;
      if (v >= 2 && fam === 'dama') lato += ', ' + tr('dama');
      if (v === 2 && fam === 'tenaglia') lato = tr('re');
      return trv(t === 'caselle' ? 'Casella {n}' : 'Punto {n}', { n: i + 1 }) + ': ' + lato;
    }
    /* il gioco dell'oca: che cosa è successo all'ultimo tiro, a parole */
    function fraseOca() {
      var f = stato.fatto, visti = {}, s;
      if (!f) return '';
      s = tr(INFO[id].lati[f.chi]) + ' · ' + trv('Dadi {a} e {b}: dalla casella {da} alla {fine}.', { a: f.dadi[0], b: f.dadi[1], da: f.da, fine: f.a });
      f.passi.forEach(function (p) { var q = EVENTI_OCA[p.e]; if (q && !visti[q]) { visti[q] = 1; s += ' ' + tr(q); } });
      return s;
    }
    function disegna() {
      if (!apertaQui() || !id) return;
      var e = g.esito(stato), mosse = e ? [] : g.mosse(stato), attivi = {}, tira = false, passa = false, mio = umano() && !pensa && !e, da = {}, quanti = 0, pose = false, frase;
      mosse.forEach(function (m) { if (m.da != null && !da[m.da]) { da[m.da] = 1; quanti++; } if (m.da == null && !m.passa && !m.tira) pose = true; });
      if (mio) {
        if (scelta != null && !da[scelta]) scelta = null;
        if (scelta == null && quanti === 1 && !pose) scelta = Number(Object.keys(da)[0]);   // una pedina sola può muovere: è già scelta
        mosse.forEach(function (m) {
          if (m.tira) tira = true; else if (m.passa) passa = true;
          else if (m.da == null) { if (scelta == null) attivi[m.a] = m.togli ? 'togli' : 'a'; }   // con una pedina scelta si mostrano solo i suoi arrivi (yoté: non si posa per sbaglio)
          else { if (m.da === scelta) attivi[m.a] = 'a'; else if (!attivi[m.da]) attivi[m.da] = 'da'; }
        });
      }
      var tavola = el.querySelector('.partita-tavola'), fuoco = document.activeElement && tavola.contains(document.activeElement) ? document.activeElement.closest('.tv-p') : null, qualeFuoco = fuoco ? fuoco.dataset.i : null;
      /* i dadi e «Tira i dadi» stanno sopra il tavoliere: si vedono senza scorrere la pagina */
      var rigaDadi = !g.dadi ? '' : '<div class="partita-dadi">' +
        (g.famiglia === 'corsa' ? Tavolieri.dadi(stato.dado < 0 ? 0 : stato.dado) + (stato.dado >= 0 ? '<strong>' + Number(stato.dado) + '</strong>' : '') :
          stato.fatto ? Tavolieri.dadiCubo(stato.fatto.dadi) + '<strong>' + (Number(stato.fatto.dadi[0]) + Number(stato.fatto.dadi[1])) + '</strong>' : '') +
        (mio && tira ? '<button type="button" class="primo" data-fa="tira">' + esc(tr('Tira i dadi')) + '</button>' : '') + '</div>';
      tavola.innerHTML = rigaDadi + Tavolieri.disegna(g, stato, { attivi: attivi, scelta: mio ? scelta : null, ultimo: ultimo, nome: nomeCasella, titolo: tr(INFO[id].nome), consiglio: mio && consiglio ? consiglio.a : null });
      if (qualeFuoco != null) { var di = tavola.querySelector('.tv-p[data-i="' + qualeFuoco + '"]'); if (di && di.focus) try { di.focus(); } catch (er) {} }
      /* che cosa fare adesso, a parole */
      if (e) frase = fraseFine(e);
      else {
        var chi = g.solo ? '' : modo === 'due' ? trv('Tocca a: {lato}.', { lato: tr(INFO[id].lati[stato.t]) }) : stato.t === io ? tr('Tocca a te.') + (dist ? ' ' + trv('Giochi con: {lato}.', { lato: tr(INFO[id].lati[io]) }) : '') :
          dist ? tr(dist.mandata ? (dist.mosse.length ? 'Mossa mandata. Aspetti la risposta: quando ti arriva il collegamento dell\'altro, aprilo.' : 'Invito mandato. Aspetti la risposta: quando ti arriva il collegamento dell\'altro, aprilo.') : !dist.mosse.length ? 'Comincia l\'altro: mandagli l\'invito.' : dist.mia ? 'Hai mosso. Manda la mossa a chi gioca con te.' : 'Aspetti la mossa dell\'altro: quando ti arriva il suo collegamento, aprilo.') : tr('L\'atlante pensa…');
        if (dist && detto) chi = tr(detto) + ' ' + chi;
        var che = '';
        if (g.famiglia === 'oca') chi = (fraseOca() + ' ' + chi).trim();
        else if (umano()) {
          if (g.dadi && stato.dado >= 0) che = trv(passa || (mosse.length === 1 && mosse[0].passa) ? 'È uscito {n}: nessuna mossa possibile, si passa.' : 'È uscito {n}: scegli la pedina da muovere.', { n: stato.dado });
          else if (tira) che = '';
          else if (stato.fase === 'togli') che = tr(g.famiglia === 'fila' ? 'Tre in fila! Togli una pedina all\'altro.' : 'Cattura fatta! Togli un\'altra pedina all\'altro.');
          else if (stato.fase === 'apri') che = tr(stato.t === 0 ? 'Togli un tuo sasso: al centro o in un angolo.' : 'Togli un tuo sasso accanto al posto vuoto.');
          else if (g.solo) che = trv('Salta un piolo sopra un altro, verso una buca vuota. Pioli rimasti: {n}.', { n: Motore.conta(stato.c, 0) });
          else if (g.famiglia === 'semina') che = tr('Scegli una delle tue buche.') + (dist && io === 1 ? ' ' + tr('In questa partita le tue buche sono quelle in alto.') : '');
          else if (stato.entra && stato.t === 1) che = tr('Scegli il punto da cui partire.');
          else if (passa) che = tr('Puoi saltare ancora, o fermarti qui.');
          else if (g.famiglia === 'dama' && stato.salto >= 0) che = tr('Continua a catturare con la stessa pedina.');
          else if (g.tavola.segni) che = tr('Scrivi il tuo segno in una casella vuota.');
          else if (pose && quanti) che = tr('Posa una pedina, oppure muovine una già posata.');
          else if (pose) che = tr(g.tavola.tipo === 'caselle' ? 'Posa una pedina su una casella libera.' : 'Posa una pedina su un punto libero.');
          else if ((g.famiglia === 'dama' || id === 'coyote') && mosse.length && mosse.every(function (m) { return m.p != null; })) che = tr('Devi catturare.');
          else che = tr(g.famiglia === 'scacchi' ? 'Tocca un tuo pezzo, poi la casella dove vuoi andare.' : g.tavola.tipo === 'caselle' ? 'Tocca una tua pedina, poi la casella dove vuoi andare.' : 'Tocca una tua pedina, poi il punto dove vuoi andare.');
        }
        if (g.scacco && g.scacco(stato)) che = tr('Scacco!') + (che ? ' ' + che : '');
        frase = (chi + (che ? ' ' + che : '')).trim() + (ripresa ? ' ' + tr('Partita ripresa da dove l\'avevi lasciata.') : '');
      }
      el.querySelector('.partita-stato').textContent = frase;
      el.querySelector('.partita-stato').classList.toggle('finita', !!e);
      el.querySelector('.partita-azioni').innerHTML =
        (mio && passa && !g.dadi ? '<button type="button" class="primo' + (consiglio && consiglio.passa ? ' consigliato' : '') + '" data-fa="passa">' + esc(tr('Fermati qui')) + '</button>' : '') +
        (lez && lez.ha(id) && !stato.n && !dist && !e ? '<button type="button" data-fa="lezione">' + esc(tr('Lezione: prova tu')) + '</button>' : '') +
        (mio && !g.dadi && !g.solo && !dist && mosse.length > 1 ? '<button type="button" data-fa="consiglio">' + esc(tr('Un consiglio')) + '</button>' : '') +
        (storia.length && !e ? '<button type="button" data-fa="annulla">' + esc(tr('Annulla la mossa')) + '</button>' : '') +
        '<button type="button"' + (e && !dist ? ' class="primo"' : '') + ' data-fa="nuova">' + esc(tr('Nuova partita')) + '</button>';
      /* a distanza: quando non tocca a me (o la partita è finita) c'è il collegamento da mandare */
      var lontano = el.querySelector('.partita-lontano');
      if (lontano) lontano.innerHTML = !dist ? '' : ((dist.mia || !dist.mosse.length) && (stato.t !== io || e) ?
        (e ? '<p class="nota">' + esc(tr('Partita finita: manda l\'ultima mossa.')) + '</p>' : '') + '<p><button type="button" class="primo" data-fa="manda">' + esc(tr(dist.mosse.length ? 'Manda la mossa' : 'Manda l\'invito')) + '</button></p>' +
        (dettoLontano ? '<p class="nota lontano-detto" role="status">' + esc(tr(dettoLontano)) + '</p>' : '') +
        '<p><label>' + esc(tr('Il collegamento della partita')) + ' <input type="text" readonly class="lontano-indirizzo" value="' + esc(indirizzoDist()) + '"></label></p>' : '') +
        '<p class="nota">' + esc(tr('Partita a distanza: tu muovi, mandi il collegamento, e aspetti quello dell\'altro. Niente account: la partita sta tutta nel collegamento.')) + '</p>';
    }
    function fraseFine(e) {
      if (g.solo) return e.perche === 'pioli' ? trv('Nessun salto possibile: sono rimasti {n} pioli.', { n: e.resto }) : tr(PERCHE[e.perche]);
      var chi = e.vince === null ? tr('Patta: nessuno vince.') : modo === 'due' ? trv('Vince: {lato}.', { lato: tr(INFO[id].lati[e.vince]) }) : e.vince === io ? tr('Hai vinto!') : tr(dist ? 'Ha vinto l\'altro.' : 'Ha vinto l\'atlante.');
      var perche = e.perche === 'bordo' && id === 'hnefatafl' ? 'angolo' : e.perche;
      var p = e.punti ? trv(g.famiglia === 'semina' ? 'Semi: {a} a {b}.' : 'Pedine: {a} a {b}.', { a: e.punti[0], b: e.punti[1] }) : PERCHE[perche] ? tr(PERCHE[perche]) : '';
      return chi + (p ? ' ' + p : '');
    }
    function tocca(i) {
      if (pensa || !umano() || g.esito(stato)) return;
      var mosse = g.mosse(stato), m = null;
      if (scelta != null) mosse.forEach(function (x) { if (x.da === scelta && x.a === i) m = x; });
      if (m) return gioca(m);
      if (mosse.some(function (x) { return x.da === i; })) { scelta = scelta === i ? null : i; suona('tocco'); return disegna(); }
      if (scelta != null) return;   // con una pedina scelta un tocco altrove non posa niente
      mosse.forEach(function (x) { if (x.da == null && x.a === i && !x.passa && !x.tira) m = x; });
      if (m) return gioca(m);
    }
    function gioca(m) {
      if (!g.dadi) { storia.push(JSON.stringify(stato)); if (dist) dist.storia.push(dist.mosse.length); }
      applica(m, true); poi();
    }
    function applica(m, mia) {
      var prima = stato;
      stato = g.applica(stato, m); ultimo = m.tira || m.passa ? ultimo : g.tavola.tipo === 'ur' ? { da: m.da, a: m.a, chi: prima.t } : m; scelta = null; ripresa = false; consiglio = null;
      suona(m.p != null || m.togli ? (mia ? 'giusta' : 'riprova') : 'tocco');
      if (dist) { dist.mosse.push(Distanza.gettone(g, prima, m, stato)); dist.mia = true; dist.mandata = false; detto = ''; dettoLontano = ''; salvaDist(); barra(); }   // a distanza la partita lasciata a metà contro l'atlante resta dov'è
      else scrivi(K, { id: id, stato: stato, io: io, modo: modo, livello: livello });
    }
    /* dopo ogni mossa: partita finita? passo obbligato? tocca all'atlante? */
    function poi() {
      var e = g.esito(stato);
      if (e) return fine(e);
      var mosse = g.mosse(stato);
      if (g.dadi && mosse.length === 1 && mosse[0].passa && (!dist || stato.t === io)) { pensa = setTimeout(function () { pensa = null; applica(mosse[0], false); poi(); }, 1500); return disegna(); }
      if (!umano() && !dist) {
        pensa = setTimeout(function () {
          pensa = null;
          var m = Motore.scegli(g, stato, livello, Math.random, !g.nodi && livello === 3 ? 25000 : 0);   // i giochi più grandi dicono da sé quanto pensare (g.nodi)
          if (m) { applica(m, false); poi(); }
        }, g.famiglia === 'oca' ? 1400 : mosse[0].tira ? 500 : 700);
      }
      disegna();
    }
    function fine(e) {
      if (modo === 'atlante') {
        var v = vittorie(), x = v[id] || { n: 0, v: 0, l: 0 };
        var stelle = g.solo ? (e.perche === 'perfetto' ? 3 : 1) : g.sorte ? 0 : livello;   // nel gioco dell'oca decide la fortuna: niente stelle
        x.n++; if (e.vince === io) { if (!g.solo || e.perche === 'perfetto') x.v++; if (stelle > x.l) x.l = stelle; }   // nel solitario è «vinta» solo con il piolo al centro; un piolo solo altrove vale una stella
        v[id] = x; scrivi(KV, v); if (o.cambiato) o.cambiato();
        suona(e.vince === io ? 'fine' : e.vince === null ? 'riprova' : 'sbagliata');
      } else suona('fine');
      storia = []; if (!dist) scrivi(K, null); disegna();
    }
    function fa(che, v) {
      if (che === 'chiudi') return chiudi();
      if (che === 'elenco') return scegli();
      if (che === 'apri') return apri(v);
      if (che === 'nuova') { if (!dist) return apri(id, true, io); clearTimeout(pensa); pensa = null; stato = g.nuova(); storia = []; ultimo = null; scelta = null; ripresa = false; detto = ''; dettoLontano = ''; dist = nuovaDist(); barra(); cornice(); return poi(); }
      if (che === 'rompicapo') return lez && lez.rompicapo();
      if (che === 'lezione') return lez && lez.lezione(id);
      if (che === 'insegnante') return insegnante(id);
      if (che === 'manda') return manda();
      if (che === 'stampa') return stampa(id);
      if (che === 'scheda') { chiudi(); return o.scheda(INFO[id].scheda); }
      if (che === 'suoni') { suoni.imposta(!suoni.acceso()); return cornice(), disegna(); }
      if (che === 'aspetto') {
        var parti = String(v).split(':'), nuovo = {}; nuovo[parti[0]] = parti[1];
        scrivi(KA, Tavolieri.scegli(nuovo)); aspettoAperto = true;
        if (id) { cornice(); disegna(); } else scegli();
        var b = el.querySelector('[data-fa="aspetto"][data-v="' + parti[0] + ':' + parti[1] + '"]'); if (b) try { b.focus(); } catch (er) {}
        return;
      }
      if (che === 'consiglio') {
        if (pensa || !umano() || g.esito(stato)) return;
        var c = Motore.scegli(g, stato, 3, Math.random, g.nodi ? 0 : 25000);
        if (c && c.passa) { consiglio = c; suona('tocco'); disegna(); }   // il consiglio è «Fermati qui»: si accende il bottone
        else if (c && c.a != null) { consiglio = c; scelta = c.da != null ? c.da : null; suona('tocco'); disegna(); }
        return;
      }
      if (che === 'tira' || che === 'passa') { var m = null; g.mosse(stato).forEach(function (x) { if (x[che]) m = x; }); if (m && umano() && !pensa) { applica(m, true); poi(); } return; }
      if (che === 'annulla') { if (!storia.length) return; clearTimeout(pensa); pensa = null; stato = JSON.parse(storia.pop()); scelta = null; ultimo = null; consiglio = null;
        if (dist) { dist.mosse.length = dist.storia.length ? dist.storia.pop() : dist.mosse.length; dist.mia = dist.storia.length > 0; dist.mandata = false; dettoLontano = ''; salvaDist(); barra(); } else scrivi(K, { id: id, stato: stato, io: io, modo: modo, livello: livello });
        return poi(); }   // poi(): se dopo l'annullo tocca all'atlante, gioca lui
      /* cambiare modo, livello o lato a partita cominciata la fa ripartire, tranne il livello */
      var eraLontano = !!dist;
      if (che === 'modo' && v === 'distanza' && dist) return;                                              // il bottone è già acceso: la partita a distanza resta quella
      if (che === 'lato' && dist && (dist.mosse.length || dist.ricevuta)) { cornice(); return disegna(); }   // a partita cominciata il lato non si cambia
      if (che === 'modo') { modo = v === 'due' ? 'due' : v === 'distanza' && typeof Distanza !== 'undefined' ? 'distanza' : 'atlante'; }
      if (che === 'livello') { livello = Number(v) || 2; }
      if (che === 'lato') { io = Number(v) ? 1 : 0; }
      if (modo !== 'distanza') scrivi(o.prefisso + '-gioco', { livello: livello, modo: modo });
      if (che === 'livello') { if (!dist) scrivi(K, { id: id, stato: stato, io: io, modo: modo, livello: livello }); return; }
      clearTimeout(pensa); pensa = null;
      if (eraLontano && modo !== 'distanza') {   // si esce da «A distanza»: torna la partita lasciata a metà contro l'atlante (o in due), se c'è; se no una nuova
        var voluto = modo; apri(id);
        if (modo !== voluto && !g.solo) { clearTimeout(pensa); pensa = null; modo = voluto; cornice(); poi(); }
        return;
      }
      if (che === 'lato' || modo === 'distanza' || stato.n === 0 || g.esito(stato)) {   // entrare in «A distanza» comincia sempre una partita nuova (quella contro l'atlante resta salvata)
        stato = g.nuova(); storia = []; ultimo = null; scelta = null; ripresa = false; detto = ''; dettoLontano = ''; dist = modo === 'distanza' ? nuovaDist() : null; barra();
      }
      cornice(); poi();
    }

    /* ---------- «Stampa e gioca»: tavoliere in bianco e nero, pedine da ritagliare e regole su un foglio ---------- */
    function foglio(k) {
      var gg = Motore.giochi[k], x = INFO[k], t = gg.tavola, pedine = '';
      if (gg.famiglia === 'semina') pedine = '<p>' + esc(trv('Servono {n} semi: vanno bene fagioli, sassolini o bottoni.', { n: 2 * gg.lato * t.semi })) + '</p>';
      else if (t.segni) pedine = '<p>' + esc(tr('Per i segni basta una matita.')) + '</p>';
      else if (gg.famiglia === 'scacchi') pedine = '<p>' + esc(tr('Ritaglia le figure, oppure usa i pezzi di una scacchiera.')) + '</p>' + Tavolieri.figureDaRitagliare();
      else if (gg.famiglia === 'oca') pedine = '<p>' + esc(tr('Servono due dadi e una pedina a testa.')) + '</p>';   // niente pedine da ritagliare: il foglio resta in una pagina
      else if (gg.famiglia === 'cinque') pedine = '<p>' + esc(tr('Servono tante pedine di due colori: vanno bene sassolini chiari e scuri.')) + '</p>';
      else if (gg.solo) pedine = '<p>' + esc(trv('Servono {n} pedine tutte uguali: vanno bene sassolini, fagioli o bottoni.', { n: gg.pezzi })) + '</p>';
      else {
        var s0 = gg.nuova(), chiare = 0, scure = 0, mano = s0.mano == null ? [0, 0] : typeof s0.mano === 'number' ? [s0.mano, 0] : s0.mano, quante;
        if (gg.famiglia === 'fila' || gg.famiglia === 'corsa') chiare = scure = gg.pezzi;
        else if (gg.famiglia === 'tenaglia') { scure = Motore.conta(s0.c, 0); chiare = Motore.conta(s0.c, 1) + 1; }
        else {   // quante pedine ha ognuno all'inizio, sul tavoliere e in mano; nel disegno il lato 0 è chiaro, salvo dove il gioco dice il contrario
          quante = [Motore.conta(s0.c, 0) + mano[0], Motore.conta(s0.c, 1) + mano[1] + (s0.entra || 0)];
          if ((t.lati || [])[0] === 'scuro') quante.reverse();
          chiare = quante[0]; scure = quante[1];
        }
        pedine = '<p>' + esc(tr('Ritaglia le pedine, oppure usa sassolini, tappi o bottoni di due colori.')) + '</p>' + Tavolieri.daRitagliare(chiare, 'chiaro') + Tavolieri.daRitagliare(scure, 'scuro') +
          (gg.famiglia === 'corsa' ? '<p>' + esc(tr('Al posto dei dadi lancia quattro monete e conta le teste.')) + '</p>' : '');
      }
      return '<h1>' + esc(tr(x.nome)) + ' <small>' + esc(tr(x.dove)) + '</small></h1><div class="foglio-tavola">' + Tavolieri.disegna(gg, null, { stampa: true }) + '</div>' + regole(k) + pedine +
        '<p class="foglio-firma">' + esc(tr('Tavoliere disegnato da questo atlante: si può copiare e stampare liberamente.')) + ' ' + esc(o.indirizzo || location.origin + location.pathname) + '</p>';
    }
    function stampa(k) { stampaHtml(foglio(k)); }
    /* la scheda per l'insegnante (insegnante.js) e, sulla pagina dopo, il foglio da fotocopiare per la classe */
    function insegnante(k) {
      if (typeof Insegnante === 'undefined' || !Insegnante.ha(k)) return;
      stampaHtml(Insegnante.foglio(k, { tr: tr, trv: trv, esc: esc, info: INFO[k], gioco: Motore.giochi[k], dati: o.dati ? o.dati(INFO[k].scheda) : null, regole: regole(k), indirizzo: o.indirizzo || location.origin + location.pathname }) +
        '<div class="foglio-pagina">' + foglio(k) + '</div>');
    }
    function stampaHtml(html) {
      var f = document.getElementById('foglio');
      if (!f) { f = document.createElement('div'); f.id = 'foglio'; f.className = 'foglio'; document.body.appendChild(f); }
      f.innerHTML = html;
      document.documentElement.classList.add('stampa-foglio');
      var dopo = function () { document.documentElement.classList.remove('stampa-foglio'); window.removeEventListener('afterprint', dopo); };
      window.addEventListener('afterprint', dopo);
      setTimeout(function () { try { window.print(); } catch (e) { dopo(); } }, 60);
    }
    function nomeDi(k, st) {
      return function (i) { var g0 = g, s0 = stato, i0 = id, r; g = Motore.giochi[k]; stato = st; id = k; try { r = nomeCasella(i); } finally { g = g0; stato = s0; id = i0; } return r; };
    }
    if (typeof Lezione !== 'undefined') lez = Lezione.collega({ tr: tr, trv: trv, esc: esc, info: INFO, prefisso: o.prefisso, nome: nomeDi, regole: regole, gioca: function (k) { if (apertaQui() && id === k && (dist || !g.esito(stato))) return; apri(k); }, suona: suona, condividi: condividi,
      leggi: leggi, scrivi: scrivi, indirizzo: o.indirizzo });
    function miniatura(k) { var gg = Motore.giochi[k]; return gg ? Tavolieri.disegna(gg, gg.nuova(), { piccolo: true }) : ''; }
    return { scegli: scegli, apri: apri, chiudi: chiudi, aperta: aperta, stampa: stampa, foglio: foglio, ripresaBuona: ripresa_buona, delGiorno: delGiorno, miniatura: miniatura, regole: regole, vittorie: vittorie,
      daLink: daLink, distanza: apriDistanza, lezione: function (k) { if (lez) lez.lezione(k); }, rompicapo: function (n) { if (lez) lez.rompicapo(n); }, haLezione: function (k) { return !!(lez && lez.ha(k)); },
      insegnante: insegnante, chiaveRompicapi: lez ? lez.chiave : null, condividi: condividi,
      aggiorna: function () { if (lez) lez.aggiorna(); if (!apertaQui()) return; if (id) { cornice(); disegna(); } else if (nonValido) mostraNonValido(); else if (dist === null && !el.querySelector('.partita-tavola')) scegli(); } };
  }
  return { collega: collega, INFO: INFO, TESTI: TESTI, GRUPPI: GRUPPI };
})();
if (typeof module !== 'undefined') module.exports = Partite;
