// Indicazioni di coltivazione riassunte dalle schede pubbliche di Orto Mio (ortomio.it), le piantine usate nell'orto.
// Per ogni ortaggio: periodo di trapianto, distanze, acqua (volte a settimana), pacciamatura. Dove la scheda non dice niente il campo manca.
const U = 'https://www.ortomio.it/piante-da-orto/';
const TELO_NYLON = 'Telo scuro steso prima di piantare, soprattutto per i trapianti presto in stagione: scalda il terreno e tiene l\'umido. Col telo si bagna meno nei periodi freschi. Da giugno va bene anche la paglia.';
export const ORTOMIO = {
  pomodoro: { pagina: 'pomodoro', trapianto: 'Da marzo (protetto) ad agosto; in pianura il momento migliore è da metà aprile a maggio.',
    distanze: '40–50 cm sulla fila, 100 cm tra le file (30 cm sulla fila per quelli da salsa).',
    acqua: ['Primavera: 2–3 volte a settimana, la mattina.', 'Attecchito, col fresco e senza pioggia: 1–2 volte a settimana.', 'Estate: 2–4 volte a settimana, fino a 4–6 litri al giorno per pianta carica di frutti; con la goccia anche tutti i giorni.',
      'Da quando fiorisce non deve mancare: la sete porta il marciume apicale (il fondo nero del frutto).', 'Un po\' meno acqua quando i frutti finiscono di maturare.'], telo: 'si', teloNota: TELO_NYLON },
  peperone: { pagina: 'peperone', trapianto: 'Da marzo (protetto) a giugno; meglio da metà aprile a maggio. Sotto i 10 °C si ferma.',
    distanze: '40–50 cm sulla fila, 100 cm tra le file.',
    acqua: ['Primavera: 1–3 volte a settimana.', 'Estate: fino a 4–5 volte a settimana, circa 3–5 litri al giorno per pianta.', 'D\'estate non deve mai patire la sete (marciume apicale, fiori che cadono), ma teme anche i ristagni.', 'Consigliata la goccia.'], telo: 'si', teloNota: TELO_NYLON },
  melanzana: { pagina: 'melanzana', trapianto: 'Da marzo (protetta) a giugno; meglio da metà aprile a maggio. Sotto i 10 °C si ferma.',
    distanze: '40–50 cm sulla fila, 100–120 cm tra le file; più larghe le innestate.',
    acqua: ['Primavera: 1–3 volte a settimana.', 'Estate, quando ingrossano i frutti: fino a 4–5 volte a settimana.', 'Consigliata la goccia; niente ristagni.'], telo: 'si', teloNota: TELO_NYLON },
  zucchina: { pagina: 'zucchino', trapianto: 'Da fine febbraio (protetto) ad agosto. Sotto i 10 °C rallenta.',
    distanze: '80 cm sulla fila, 120 cm tra le file (da palo: 80 × 100 cm).',
    acqua: ['1–3 volte a settimana, secondo terreno e clima.', 'Nelle prime 2–3 settimane poca: troppa acqua blocca la pianta.', 'Quando produce ne vuole molta di più: la sete fa abortire i frutti.', 'Lasciare asciugare la superficie tra un turno e l\'altro.'], telo: 'si', teloNota: 'Telo scuro per i trapianti presto in stagione, perché scalda il terreno; nei mesi più caldi meglio la paglia. Col telo si bagna meno nei periodi freschi.' },
  cetriolo: { pagina: 'cetriolo', trapianto: 'Da marzo (protetto) ad agosto; in campo aperto da aprile-maggio. Sotto i 12 °C si ferma.',
    distanze: '40–50 cm sulla fila, 100 cm tra le file.',
    acqua: ['Prime settimane: 2–3 volte a settimana col caldo, poca per volta.', 'Periodi freschi: 1–2 volte a settimana.', 'Estate: 3–5 volte a settimana.', 'Da quando fiorisce più abbondante, con umidità costante e senza ristagni.'], telo: 'si', teloNota: 'Telo scuro nei trapianti presto in stagione; d\'estate paglia o telo bianco.' },
  melone: { pagina: 'melone', trapianto: 'Da metà marzo (protetto) a giugno; meglio da metà aprile a maggio. Sotto i 15 °C rallenta.',
    distanze: '80–100 cm sulla fila, 150 cm tra le file.',
    acqua: ['Di norma 1–3 volte a settimana; nei terreni leggeri come il nostro 3.', 'Fino alla fioritura poca e di rado.', 'Dalla fioritura all\'ingrossamento non deve mancare: fino a 8–10 litri per pianta a turno.', 'Ridurre molto o sospendere 7 giorni prima di raccogliere: frutti più dolci e che non si spaccano.'], telo: 'si', teloNota: TELO_NYLON },
  anguria: { pagina: 'anguria', trapianto: 'Da fine marzo (protetta) a giugno; meglio da metà aprile a maggio. Sotto gli 8 °C soffre.',
    distanze: '80–100 cm sulla fila, 150–200 cm tra le file (le mini: 50 × 150 cm).',
    acqua: ['In generale 2–3 volte a settimana.', 'Fino alla fioritura poca e di rado.', 'Dalla fioritura all\'ingrossamento abbondante: fino a 10 litri per pianta a turno.', 'Ridurre o sospendere 7 giorni prima di raccogliere.'], telo: 'si', teloNota: TELO_NYLON },
  zucca: { pagina: 'zucca', trapianto: 'Da metà marzo (protetta) a giugno; meglio da metà aprile a maggio.',
    distanze: '100 cm sulla fila, 200 cm tra le file (le più grandi 100 × 300 cm).',
    acqua: ['Nei terreni leggeri come il nostro: 2–3 volte a settimana, 3–5 litri per pianta.', 'Fino alla fioritura ne serve meno.', 'Dalla fioritura all\'ingrossamento non deve mancare, sennò cadono i fiori.', 'Sospendere 10 giorni prima di raccogliere.'], telo: 'si', teloNota: TELO_NYLON },
  lattuga: { pagina: 'lattuga', trapianto: 'Quasi tutto l\'anno; in pianura da giugno a metà agosto è il periodo più difficile perché sale a fiore.',
    distanze: '20–25 cm sulla fila, 40 cm tra le file.',
    acqua: ['Terreno sempre fresco, ma la superficie deve asciugare tra un turno e l\'altro.', 'Primavera e autunno: 2–4 volte a settimana, la mattina, secondo le piogge.', 'Piena estate senza pioggia: tutti i giorni, non nelle ore calde.', 'Vicino alla raccolta bagnare solo intorno, non sul cespo.'] },
  cavolfiore: { pagina: 'cavolfiore', trapianto: 'Agosto-settembre al centro-sud per l\'inverno; marzo-aprile per la primavera. In pianura evitare maggio e giugno.',
    distanze: '40–50 cm sulla fila, 50–70 cm tra le file.',
    acqua: ['Prime settimane, col caldo: 2–3 volte a settimana, poca per volta.', 'Poi: 1–2 volte a settimana col fresco, 1–3 d\'estate, più abbondante.', 'Non deve mancare quando ingrossa il fiore. Niente ristagni.'] },
  broccolo: { pagina: 'cavolo-broccolo', trapianto: 'Agosto-settembre al centro-sud per l\'inverno; marzo-aprile per la primavera.',
    distanze: '40–50 cm sulla fila, 50–60 cm tra le file.',
    acqua: ['Prime settimane, col caldo: 2–3 volte a settimana, poca per volta.', 'Poi: 1–2 volte a settimana col fresco, 1–3 d\'estate.', 'Non deve mancare quando si forma la testa.'] },
  cavolo: { pagina: 'cavolo-cappuccio', trapianto: 'Fine inverno e primavera, oppure da fine luglio a settembre per l\'autunno-inverno.',
    distanze: '35–50 cm sulla fila, 50–70 cm tra le file.',
    acqua: ['Prime settimane, col caldo: 2–3 volte a settimana.', 'Poi: 1–2 volte a settimana col fresco, 1–3 d\'estate.', 'Abbondante quando ingrossa la testa.'] },
  finocchio: { pagina: 'finocchio', trapianto: 'Marzo-aprile per la primavera; al centro-sud da metà agosto a metà ottobre per l\'autunno-inverno. Da maggio a luglio rischia di andare a fiore.',
    distanze: '25 cm sulla fila, 40–60 cm tra le file.',
    acqua: ['In piena estate molto spesso.', 'In autunno più di rado ma più abbondante.', 'Da quando ingrossa il grumolo il terreno va tenuto fresco: la sete lo manda a fiore.'] },
  sedano: { pagina: 'sedano', trapianto: 'Marzo-aprile protetto; da maggio a metà giugno in campo aperto.',
    distanze: '25 cm sulla fila, 40–50 cm tra le file.',
    acqua: ['Molto spesso, soprattutto in piena estate, senza ristagni.', 'In autunno più di rado ma più abbondante.'], telo: 'utile', teloNota: 'Consigliata la paglia intorno alle piante da fine giugno.' },
  cipolla: { pagina: 'cipolla', trapianto: 'Ottobre-novembre (varietà a giorno corto) oppure da marzo a maggio (a giorno lungo).',
    distanze: '10–15 cm sulla fila, 30 cm tra le file (cipollotti: 5 cm sulla fila).',
    acqua: ['All\'inizio solo se serve, ogni 7–14 giorni.', 'Nelle estati asciutte una volta a settimana.', 'Ne vuole di più quando ingrossa il bulbo.', 'Sospendere 15 giorni prima di raccogliere. Niente ristagni.'] },
  aglio: { pagina: 'aglio', trapianto: 'Da metà novembre a marzo.',
    distanze: '15 cm sulla fila, 30 cm tra le file.',
    acqua: ['Una volta a settimana solo nelle primavere asciutte.', 'Il momento che conta è l\'ingrossamento del bulbo, tra aprile e giugno.', 'Sospendere 15 giorni prima di raccogliere. Niente ristagni.'] },
  bietola: { pagina: 'bietola', trapianto: 'Da fine gennaio a novembre nelle zone miti.',
    distanze: 'Da costa: 20–25 cm sulla fila, 35–40 cm tra le file. Erbette: 10 × 30 cm.',
    acqua: ['Periodi freschi: 1–2 volte a settimana.', 'Estate: 3–5 volte a settimana.'] },
  radicchio: { pagina: 'cicoria-e-radicchio', trapianto: 'D\'estate per l\'autunno-inverno: da fine luglio a settembre.',
    distanze: '25–35 cm sulla fila, 40 cm tra le file.',
    acqua: ['In piena estate spesso, ma meno della lattuga.', 'Aspettare che la superficie sia asciutta: teme i ristagni.', 'In autunno di solito non serve, salvo siccità.'] },
  catalogna: { pagina: 'cicoria-e-radicchio', trapianto: 'Puntarelle: da metà agosto a inizio settembre.',
    distanze: '25–35 cm sulla fila, 40 cm tra le file.',
    acqua: ['In piena estate spesso, ma meno della lattuga.', 'Aspettare che la superficie sia asciutta: teme i ristagni.', 'In autunno di solito non serve, salvo siccità.'] },
  fragola: { pagina: 'fragola', trapianto: 'Quasi tutto l\'anno: in primavera le rifiorenti, a fine estate le altre.',
    distanze: '30 cm sulla fila, 100 cm tra le file.',
    acqua: ['Dai primi fiori: una volta a settimana.', 'Dalla prima raccolta: due volte a settimana, aumentando ad aprile e maggio.', 'Non deve mancare in fioritura.', 'Dopo un trapianto estivo: spesso e poca, finché attecchisce.'], telo: 'si', teloNota: 'Telo scuro sul terreno rialzato, steso prima di piantare; paglia sopra il telo prima della raccolta.' },
  basilico: { pagina: 'basilico', trapianto: 'Da fine aprile (protetto) a luglio.',
    distanze: '20–25 cm sulla fila, 25–35 cm tra le file.',
    acqua: ['Spesso, ma poca per volta.', 'Non bagnare le foglie: favorisce la peronospora.'] },
  prezzemolo: { pagina: 'prezzemolo', trapianto: 'Da febbraio a ottobre.',
    distanze: '5 cm sulla fila, 15–30 cm tra le file.',
    acqua: ['Prime settimane: spesso, terreno umido senza ristagni.', 'Poi lasciare asciugare il terreno tra un turno e l\'altro; poca nei periodi freschi.'] },
  carciofo: { pagina: 'carciofo', trapianto: 'Da fine inverno all\'autunno.',
    distanze: '100 cm sulla fila, 100–150 cm tra le file.',
    acqua: ['In primavera, in piena produzione: abbondante e regolare.', 'D\'estate è a riposo: non si bagna fino a fine agosto, poi una bagnatura lo fa ripartire.', 'Niente ristagni.'] },
  asparago: { pagina: 'asparago', trapianto: 'Da aprile a giugno.',
    distanze: '30 cm sulla fila, 100 cm tra le file.',
    acqua: ['La prima estate: ogni 2–4 giorni.', 'In raccolta: terreno sempre umido.', 'Dopo la raccolta, se piove poco: ogni 3–4 giorni nei terreni sabbiosi.', 'Teme i ristagni.'] },
  cime_di_rapa: { pagina: 'cima-di-rapa', trapianto: 'Tra agosto e ottobre.',
    distanze: '15–20 cm sulla fila, 50 cm tra le file.',
    acqua: ['Prime settimane, col caldo: 2–3 volte a settimana, poca per volta.', 'Poi: 1–2 volte a settimana col fresco, 2–4 d\'estate.', 'Soffre sia la sete sia i ristagni.'] },
  spinacio: { pagina: 'spinacio', trapianto: 'Da febbraio a ottobre nelle zone miti.',
    distanze: '5 cm sulla fila, 25 cm tra le file.',
    acqua: ['Periodi freschi senza pioggia: 1–2 volte a settimana.', 'Estate: 3–4 volte a settimana.', 'Terreno sempre umido ma senza eccessi: troppa acqua lo ingiallisce, poca lo manda a fiore.'] },
  rucola: { pagina: 'rucola-selvatica', trapianto: 'Da febbraio (protetta) a ottobre.',
    distanze: '5 cm sulla fila, 15 cm tra le file.',
    acqua: ['Regolare, circa una volta a settimana.', 'Regge la siccità: con poca acqua diventa più piccante. Niente ristagni.'] },
  mais: { pagina: 'mais', trapianto: 'Tra marzo (protetto) e giugno.',
    distanze: '25 cm sulla fila, 50 cm tra le file.',
    acqua: ['2–3 volte a settimana.', 'Da quando esce il pennacchio, per circa 3 settimane, ne vuole di più: la sete in fioritura rovina il raccolto.'] },
  carota: { pagina: 'carota', trapianto: 'Da febbraio a settembre nelle zone miti.',
    distanze: '5 cm sulla fila, 25 cm tra le file.',
    acqua: ['Prime settimane: spesso e poca.', 'Poi lasciare asciugare tra un turno e l\'altro; poca nei periodi freschi.', 'Quando ingrossa la radice: 1–2 volte a settimana.'] },
};
// Ortaggi senza scheda Orto Mio letta: indicazioni riassunte da altre guide (il campo "fonte" dice quale)
// Legumi: Orto Mio li vende anche come piantine (schede lette l'11 dicembre 2026). La patata non c'è: non la vendono come piantina.
const PAGLIA_LEGUMI = 'Orto Mio qui consiglia la paglia, non il telo: uno strato che tiene l\'umido e ferma le erbacce, senza coprire la base delle piantine. Nylon o tessuto non tessuto servono solo a riparare dal freddo i trapianti di inizio primavera.';
ORTOMIO.fagiolino = { pagina: 'legumi/fagiolino', trapianto: 'Da marzo (protetto) ad agosto; conviene metterne un po\' ogni mese, così la raccolta continua. Sotto i 10 °C si ferma, sopra i 35 °C perde i fiori.',
  distanze: 'Nano: 10 cm sulla fila, 50 cm tra le file. Rampicante: 20 cm sulla fila, 70 cm tra le file.',
  acqua: ['Appena trapiantato: poca acqua ma spesso.', 'Mentre cresce: moderata, lasciando asciugare un poco il terreno tra un turno e l\'altro.', 'In fioritura e quando si formano i baccelli è il momento delicato: niente sete e niente sbalzi.', 'In produzione: regolare; col caldo secco un po\' più spesso. Mai ristagni.'],
  cure: ['Piantina nana: primi baccelli dopo circa 50 giorni dal trapianto, per circa un mese. Rampicante: dopo circa 70 giorni, e va avanti più di due mesi.', 'Il nano non vuole sostegni. Il rampicante vuole rete o canne alte 180–200 cm.', 'Paglia: strato di 6–8 cm, lasciando libera la base delle piantine.', 'Pieno sole, almeno 6–8 ore al giorno.', PAGLIA_LEGUMI] };
ORTOMIO.fagiolo = { pagina: 'legumi/fagiolo', trapianto: 'Da marzo (protetto) a giugno. Sotto i 10 °C si ferma.',
  distanze: '10 cm sulla fila, 50 cm tra le file (varietà nane).',
  acqua: ['Col caldo: spesso ma poca per volta.', 'Non deve mancare in fioritura e quando si formano i baccelli.', 'Mai ristagni, e non bagnare le foglie a pioggia.'],
  cure: ['Da piantina: baccello fresco dopo circa 60 giorni dal trapianto, fagiolo secco dopo circa 80.', 'Paglia da metà giugno, per tenere l\'umido e fermare le erbacce.', 'Pieno sole.', PAGLIA_LEGUMI] };
ORTOMIO.pisello = { pagina: 'legumi/pisello', trapianto: 'Da fine ottobre ad aprile.',
  distanze: '10 cm sulla fila, 50 cm tra le file.',
  acqua: ['Nei periodi caldi: spesso ma poca per volta.', 'Non deve mancare in fioritura e quando si formano i baccelli.', 'Mai ristagni.'],
  cure: ['Vuole un sostegno alto almeno 1 metro: rete di plastica o rametti piantati vicino.', 'I trapianti di inizio primavera si riparano con nylon o tessuto non tessuto: raccolto più precoce e meno danni dai ritorni di freddo.', 'Si raccoglie quando i semi sono gonfi ma non ancora duri.'] };
// Dalla pagina "Come fare l'orto" di Orto Mio (letta il 12 dicembre 2026) e dal catalogo cartaceo
const piu = (k, righe) => { if (ORTOMIO[k]) ORTOMIO[k].cure = [...(ORTOMIO[k].cure || []), ...righe]; };
piu('lattuga', ['Le piantine in cubetto non si interrano del tutto: circa un terzo del cubetto resta fuori dalla terra, così il colletto respira e marcisce meno.', 'Sopporta la mezz\'ombra; acqua frequente ma lasciando asciugare appena la superficie.']);
piu('radicchio', ['Le piantine in cubetto non si interrano del tutto: circa un terzo del cubetto resta fuori dalla terra.', 'Al trapianto si possono accorciare le foglie più lunghe, anche a metà.']);
piu('pomodoro', ['Si può mettere già ad aprile, anche un mese prima di peperoni e melanzane (col tessuto non tessuto se fa ancora fresco).', 'Le foglie si sfoltiscono solo sui lati nord ed est: a sud qualcuna resta, per riparare i frutti dal sole.', 'Contro le spaccature: acqua moderata e raccolta anticipata prima delle piogge.', 'Le varietà antiche d\'estate si raccolgono presto, prima che diventino molli.', 'Piantine innestate: non interrarle e non rincalzarle in profondità.']);
piu('peperone', ['Stacca i primi frutticini nelle prime settimane dopo il trapianto: la pianta si irrobustisce.', 'D\'estate gradisce una rete ombreggiante sul lato sud nelle ore tra le 12 e le 17.', 'I più facili da coltivare sono i tipi a corno.']);
piu('zucchina', ['Stacca i primi frutticini nelle prime settimane dopo il trapianto.']);
piu('melone', ['Aiuola rialzata di 15–20 cm, trapianto tra aprile e maggio; tessuto non tessuto per le prime 3 settimane.', 'Riduci l\'acqua prima della maturazione.']);
piu('anguria', ['Aiuola rialzata di 15–20 cm, trapianto tra aprile e maggio; tessuto non tessuto per le prime 3 settimane.', 'Riduci l\'acqua prima della maturazione.']);
piu('finocchio', ['Trapianti scalari ogni 15 giorni: così non va a seme tutto insieme.']);
piu('basilico', ['Da tarda primavera a fine estate sta meglio a mezz\'ombra.']);
piu('cipolla', ['Acqua solo se c\'è siccità. Al trapianto si possono accorciare le foglie, anche a metà.']);
piu('aglio', ['Acqua solo in caso di siccità, e niente negli ultimi 15 giorni prima della raccolta.', 'Per mangiarlo fresco si raccoglie a bulbo formato; per conservarlo, quando le foglie ingialliscono, e si fa asciugare all\'aria al riparo dalla pioggia.']);
// Dai riquadri "consigli di coltivazione" del catalogo cartaceo
piu('pomodoro', ['Per raccogliere fino all\'autunno conviene fare più trapianti, da aprile ai primi di luglio.', 'Concime nella buca al trapianto, poi una volta al mese.', 'Da metà agosto, su ciliegini e datterini, si possono lasciare crescere 3–4 getti.']);
piu('anguria', ['Il catalogo indica 1 metro sulla fila e 2 metri tra le file.', 'È matura quando il ricciolo più vicino al frutto è secco, la buccia diventa opaca e battendola suona sordo.', 'Poca acqua nelle prime settimane, mai sete in fioritura, abbondante quando i frutti ingrossano.']);
piu('lattuga', ['Acqua possibilmente al mattino, terreno sempre fresco.']);
piu('cavolfiore', ['In pianura il periodo migliore per il trapianto è tra luglio e agosto.', 'Quando la testa bianca si vede bene, raccoglila senza aspettare.']);
piu('cipolla', ['È matura quando il fusto si piega a terra; poi va lasciata asciugare 15 giorni all\'aria, al riparo dalla pioggia.']);
piu('bietola', ['Da costa: le foglie esterne si tagliano dopo circa 60 giorni. Da taglio: più raccolte, tagliando a 3–5 cm da terra.']);
piu('zucchina', ['Per raccogliere fino ad autunno inoltrato conviene un secondo trapianto a luglio.', 'Poca acqua nelle prime settimane; troppa fa tante foglie e pochi frutti.', 'Le foglie vecchie prese dal mal bianco si tagliano e si buttano nei rifiuti, non nel compost.', 'Dove si può, scegli varietà resistenti ai virus: li portano gli afidi e rovinano la pianta in pochi giorni.']);
piu('sedano', ['25 cm sulla fila e 40 tra le file; concime nella buca e poi una volta al mese.', 'Terreno sempre fresco. Per gli odori, le coste esterne si raccolgono da 60 giorni dopo il trapianto.']);
piu('pomodoro', ['Vicino al mare e nel Lazio conviene scegliere varietà che resistono al virus TSWV: lo portano i tripidi e non si cura.', 'Contro la peronospora, che in campo aperto nei periodi piovosi è difficile da fermare, esistono varietà resistenti (per esempio Honey Moon, Fantasio, Super Roma, Rio Grande Heinz).']);
piu('cavolfiore', ['L\'ernia del cavolo gonfia le radici e fa appassire le piante nelle ore calde: dove c\'è stata, servono varietà resistenti oppure più di 6 anni senza cavoli nello stesso punto.']);
ORTOMIO.peperoncino = { fonte: 'il catalogo Orto Mio', trapianto: 'Come il peperone: da metà aprile a maggio, col caldo stabile.', distanze: '40 cm tra le piante; in vaso serve un diametro di 20–40 cm.',
  acqua: ['Dopo il trapianto: bagnare bene una volta.', 'Poi solo quando la terra in superficie è ben asciutta; a marzo e aprile ancora meno.', 'Mai ristagni: sono la prima causa di foglie gialle e piante che collassano.'],
  cure: ['Almeno 6 ore di sole diretto al giorno.', 'Tutore quando la pianta supera i 35 cm.', 'Concime povero di azoto: con troppo azoto fa foglie grandi e scure e pochi frutti.', 'Foglie accartocciate: guarda sotto le foglie (afidi, tripidi, acari); può essere anche terra troppo asciutta o gran caldo.', 'Con i più piccanti usa sempre i guanti: semi e filamenti interni bruciano di più.'] };
ORTOMIO.aromatiche = { fonte: 'il catalogo Orto Mio', distanze: '30–50 cm tra una pianta e l\'altra, secondo quanto si allarga.',
  acqua: ['Messe quest\'anno: un po\' più d\'acqua, ma sempre aspettando che la terra asciughi.', 'In terra da qualche anno: solo se non piove a lungo.', 'In vaso d\'inverno: pochissima, al mattino, nelle giornate non fredde.'],
  cure: ['Il segreto del profumo: tanto sole e poca acqua.', 'D\'inverno in piena terra non serve niente, salvo un tessuto non tessuto o un po\' di paglia al piede se gela forte.', 'In vaso al sole d\'estate: mezz\'ombra nelle ore più calde ed evitare i vasi scuri, che scaldano le radici.'] };
ORTOMIO.fava = { fonte: 'la guida di SeminaLab',
  distanze: 'Un seme ogni 20 cm (la scatola dei semi indica 15–20), 40–60 cm tra le file.',
  acqua: ['Dopo la semina: una bagnata leggera per farla germinare.', 'Poi solo quando il terreno è asciutto: non ama i ristagni.'],
  cure: ['Semina a 4–5 cm di profondità (la scatola dei semi indica 3–4 cm), poi si copre e si preme leggermente con le mani. C\'è chi consiglia di mettere il seme con il "segno" scuro verso il basso.',
    'Terreno lavorato a 20–30 cm, soffice e ben drenato, con compost maturo qualche settimana prima. Posto al sole e riparato dal vento forte.',
    'Non seminarla dove c\'erano altri legumi (fagioli, piselli, fave).',
    'Tenere pulito dalle erbacce, soprattutto nei primi mesi.',
    'Quando è alta 30–40 cm, nelle zone ventose come la nostra servono canne o una rete di sostegno perché non si pieghi.',
    'Regge bene il freddo, anche qualche grado sotto zero se è già radicata: il tessuto non tessuto serve solo con gelate forti.',
    'Da tenere d\'occhio: afidi sulle punte tenere, lumache sui germogli, oidio se c\'è troppa umidità. Piante non troppo fitte, così circola l\'aria.',
    'Tempi: spunta in 7–14 giorni, fiorisce dopo 2–3 mesi, i baccelli si formano a 3–4 mesi e si raccoglie dopo 4–6 mesi, di solito da marzo a maggio.',
    'Raccogliere i baccelli verdi, sodi e pieni, e farlo spesso: la pianta ne produce di nuovi.',
    'Varietà: Aguadulce e Superaguadulce (baccelli lunghi, molto produttive, semi grandi e dolci), Windsor (rustica, baccelli medi), Superprecoce (ciclo più breve), a seme piccolo (più rustiche).'] };
export const urlOrtoMio = (specie) => (ORTOMIO[specie] && ORTOMIO[specie].pagina ? U + ORTOMIO[specie].pagina : null);
// scala dell'acqua usata da Orto Mio nelle sue legende
export const SCALA_ORTOMIO = 'Scala Orto Mio: irrigazioni moderate = ogni 4–10 giorni in primavera e autunno e ogni 2–4 d\'estate; abbastanza frequenti = ogni 3–7 giorni in primavera e autunno e ogni 1–2 d\'estate.';

// Un video preciso per ortaggio, dove ne ho trovato uno: [id YouTube, titolo, autore]. Chi non è qui non ha link.
const MTF = 'Matt The Farmer'; const AGOSTO = ['w-sfTJMDWlc', '20 ortaggi che puoi coltivare ad agosto', MTF];
export const VIDEO_ORTAGGIO = {
  pomodoro: ['xkxkXVTpp6M', 'Come coltivare i pomodori in modo professionale', MTF],
  peperone: ['zn9qs0m6HgQ', 'Coltivare il peperone: concimazione, distanze, trapianto', MTF],
  zucchina: ['JcZWut5Ve7U', 'Come coltivare le zucchine in modo professionale', MTF],
  melone: ['C2Lx8A4v6Ug', 'Coltivare angurie e meloni in modo professionale', MTF],
  anguria: ['C2Lx8A4v6Ug', 'Coltivare angurie e meloni in modo professionale', MTF],
  zucca: ['P6G9YKXhs7A', 'Coltivo la zucca con tecnica mantovana', MTF],
  lattuga: ['ya4mZuWGzv4', 'Coltivare insalate gigantesche, i trucchi dei professionisti', MTF],
  cipolla: ['flYEZu0yPPE', 'Ho trapiantato tutte le cipolle nell\'orto', MTF],
  patata: ['5Du20E_Jh44', 'Coltivare le patate: alcune accortezze', MTF],
  cavolfiore: AGOSTO, broccolo: AGOSTO, cavolo: AGOSTO, finocchio: AGOSTO, radicchio: AGOSTO, catalogna: AGOSTO, bietola: AGOSTO,
  melanzana: ['AhngRlPB6oA', 'Come trapianto le melanzane e i peperoni nell\'orto', ''],
  fava: ['9GSlubJQBfE', 'Semina delle fave: semplici da coltivare', ''],
};
