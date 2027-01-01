// =====================================================================
//  REGOLE DELL'ORTO — calendario per coltura, promemoria, consigli
//  Questo file si può modificare senza toccare il resto del sito:
//  mesi = 1 (gennaio) … 12 (dicembre); giorni = giorni dall'impianto.
//  Calendario per la costa a sud di Roma, tutto all'aperto, senza serra.
// =====================================================================

import { riconosci, bisognoAcqua } from './varieta.js';

export const TIPI_ATTIVITA = {
  irrigazione:  { label: 'Acqua (irrigazione)', icona: '💧', cosa: 'Hai dato acqua alle piante, con la goccia o a mano.', video: 'come irrigare l orto quando e quanto' },
  rame:         { label: 'Acqua ramata',  icona: '🛡️', cosa: 'Hai spruzzato sulle foglie un prodotto a base di rame, per prevenire le malattie.', video: 'trattamento rame orto quando e come' },
  trattamento:  { label: 'Trattamento',   icona: '🧴', cosa: 'Hai usato un prodotto contro insetti o malattie (sapone molle, zolfo o altro).', video: 'trattamenti naturali orto insetti malattie' },
  potatura:     { label: 'Tagli e potatura', icona: '✂️', cosa: 'Hai tagliato parti della pianta: germogli in più, punte, foglie vecchie.', video: 'potatura verde ortaggi come si fa' },
  concimazione: { label: 'Concime',       icona: '🌾', cosa: 'Hai dato nutrimento alle piante: compost o concime, liquido o in granuli.', video: 'come concimare l orto' },
  legatura:     { label: 'Legare le piante', icona: '🪢', cosa: 'Hai legato le piante a canne, fili o rete perché stiano dritte.', video: 'come legare le piante dell orto' },
  sarchiatura:  { label: 'Zappare e togliere le erbacce', icona: '⛏️', cosa: 'Hai passato la zappa tra le piante per togliere le erbacce e smuovere la terra in superficie. Si chiama "sarchiatura".', video: 'sarchiatura orto come si fa' },
  manutenzione: { label: 'Manutenzione',  icona: '🔧', cosa: 'Lavori su impianto, teli, sostegni o attrezzi.', video: '' },
  nota:         { label: 'Nota',          icona: '📝', cosa: 'Un appunto libero: qualcosa che hai visto o che vuoi ricordare.', video: '' },
};

export const FAMIGLIE = {
  solanacee:     { nome: 'Solanacee',          anniRotazione: 1 },
  cucurbitacee:  { nome: 'Cucurbitacee',       anniRotazione: 1 },
  legumi:        { nome: 'Legumi',             anniRotazione: 1 },
  foglie_radici: { nome: 'Foglie e radici',    anniRotazione: 1 },
  alliacee:      { nome: 'Aglio, cipolle e porri',    anniRotazione: 3 },
  perenni:       { nome: 'Perenni',            anniRotazione: 0 },
  aromatiche:    { nome: 'Aromatiche',         anniRotazione: 0 },
  sovescio:      { nome: 'Sovescio',           anniRotazione: 0 },
};

// ---- Regole riutilizzabili -------------------------------------------
const SARCHIATURA = { tipo: 'sarchiatura', da: 15, a: 75, ogni: 15, salvoPacciamatura: true,
  testo: 'Zappare leggero tra le file per togliere le erbacce (sarchiatura).' };
const ATTECCHIMENTO = { tipo: 'irrigazione', da: 0, a: 10, ogni: 3, soloPiantina: true,
  testo: 'Piantine appena trapiantate: controllare che i gocciolatori bagnino il colletto.' };
const CONCIME_ESTIVE = { tipo: 'concimazione', da: 25, a: 110, ogni: 20,
  testo: 'Concimazione in copertura: compost maturo o concime organico; in fioritura meglio ricco di potassio.' };
const CONCIME_FOGLIA = { tipo: 'concimazione', da: 20, a: 90, ogni: 25,
  testo: 'Concimazione leggera in copertura (compost maturo o concime organico azotato).' };

// ---- Catalogo colture ------------------------------------------------
// semina = semina diretta o in semenzaio; trapianto = messa a dimora delle piantine
// giorni = [inizio, fine] raccolta dopo l'impianto; rame = sensibile a peronospora
export const COLTURE = {
  pomodoro: {
    nome: 'Pomodoro', icona: '🍅', famiglia: 'solanacee',
    semina: [2, 3], trapianto: [4, 5], raccolta: [7, 8, 9, 10], giorni: [65, 110], rame: true,
    regole: [
      ATTECCHIMENTO, SARCHIATURA, CONCIME_ESTIVE,
      { tipo: 'legatura', da: 10, a: 100, ogni: 10, testo: 'Legare al tutore ogni 30 cm: il libeccio piega le piante.' },
      { tipo: 'potatura', da: 20, a: 110, ogni: 7, testo: 'Sfemminellare: togliere con le dita i germogli che nascono tra il fusto e le foglie, quando sono piccoli e con le foglie asciutte.' },
      { tipo: 'potatura', da: 60, a: 120, ogni: 20, testo: 'Togliere le foglie basse ingiallite e quelle che toccano il terreno.' },
    ],
    consigli: [
      'Sul lato ovest dell\'orto (fila verso il muro): d\'estate fa ombra pomeridiana a peperoni, melanzane e insalate.',
      'Trapianto da fine aprile ai primi di giugno, in 2–3 turni a una settimana di distanza. Guarda il meteo: servono notti sopra i 10 °C e niente piogge forti in arrivo. Sopra 32–35 °C perde i fiori: chi trapianta a giugno ombreggia i primi giorni.',
      'Vicino al mare convengono le piantine innestate: più vigorose e resistenti a malattie e nematodi.',
      'Peronospora: goccia sotto il telo (foglie asciutte), file distanziate e rame preventivo dopo le piogge.',
      'Prima pianta di ogni fila, verso il cancello, con un tutore in più contro il vento.',
    ],
  },
  peperone: {
    nome: 'Peperone', icona: '🫑', famiglia: 'solanacee',
    semina: [2, 3], trapianto: [4, 5], raccolta: [7, 8, 9, 10], giorni: [75, 120], rame: false,
    regole: [ATTECCHIMENTO, SARCHIATURA, CONCIME_ESTIVE,
      { tipo: 'legatura', da: 30, a: 100, ogni: 20, testo: 'Legare a un tutore: con i frutti i rami si spezzano col vento.' }],
    consigli: [
      'A circa 1 m dai pomodori, ad est: ombra solo nel tardo pomeriggio, ma 6–8 ore di sole.',
      'Irrigazione regolare: gli sbalzi d\'acqua causano il marciume apicale.',
    ],
  },
  peperoncino: {
    nome: 'Peperoncino piccante', icona: '🌶️', famiglia: 'solanacee',
    semina: [2, 3], trapianto: [4, 5], raccolta: [7, 8, 9, 10, 11], giorni: [80, 150], rame: false,
    regole: [ATTECCHIMENTO, SARCHIATURA,
      { tipo: 'legatura', da: 35, a: 100, ogni: 30, testo: 'Legare a un tutore quando supera i 35 cm.' }],
    consigli: [
      'Pieno sole, almeno 6 ore al giorno: sta bene anche in vaso (20–40 cm di diametro).',
      'Poca acqua: solo quando la terra in superficie è asciutta. Un po\' di sete aumenta il piccante; le foglie gialle di solito vogliono dire troppa acqua.',
      'Con i più piccanti usa i guanti: semi e filamenti interni sono le parti che bruciano di più.',
    ],
  },
  melanzana: {
    nome: 'Melanzana', icona: '🍆', famiglia: 'solanacee',
    semina: [2, 3], trapianto: [4, 5], raccolta: [7, 8, 9, 10], giorni: [55, 110], rame: false,
    regole: [ATTECCHIMENTO, SARCHIATURA, CONCIME_ESTIVE,
      { tipo: 'legatura', da: 30, a: 100, ogni: 20, testo: 'Legare a un tutore robusto.' },
      { tipo: 'potatura', da: 40, a: 120, ogni: 20, testo: 'Togliere i getti sotto la prima biforcazione e le foglie basse.' }],
    consigli: [
      'Le piantine innestate resistono meglio a nematodi e malattie del suolo.',
      'Teme il freddo: trapianto solo con terreno caldo, entro metà maggio.',
    ],
  },
  patata: {
    nome: 'Patata', icona: '🥔', famiglia: 'solanacee',
    semina: [2, 3], trapianto: [], raccolta: [6, 7], giorni: [90, 120], rame: true,
    regole: [
      { tipo: 'sarchiatura', da: 20, a: 55, ogni: 15, testo: 'Rincalzare: portare terra a cumulo lungo la fila, evita ristagni e tuberi verdi.' },
    ],
    consigli: [
      'Terreno calcareo: rischio scabbia. Varietà resistenti, mai calce o cenere, niente letame fresco prima della semina.',
      'Nei punti argillosi, con primavera piovosa, i tuberi possono marcire: file rincalzate.',
      'Non dopo i pomodori dell\'anno prima (stessa famiglia).',
      'Su terreno a lungo incolto possono esserci gli elateridi: controllare i tuberi alla raccolta.',
    ],
  },
  zucchina: {
    nome: 'Zucchina', icona: '🥒', famiglia: 'cucurbitacee',
    semina: [4, 5, 6], trapianto: [4, 5], raccolta: [6, 7, 8, 9, 10], giorni: [40, 110], rame: false,
    regole: [ATTECCHIMENTO, SARCHIATURA,
      { tipo: 'concimazione', da: 25, a: 100, ogni: 20, testo: 'Concimazione in copertura con compost o concime organico.' },
      { tipo: 'potatura', da: 45, a: 120, ogni: 14, testo: 'Togliere le foglie basse vecchie o con oidio (mal bianco): più aria alla pianta.' }],
    consigli: [
      'Raccogliere spesso, ogni 2–3 giorni: se si lasciano crescere la pianta produce meno.',
      'A giugno si può fare un secondo giro seminando direttamente.',
    ],
  },
  cetriolo: {
    nome: 'Cetriolo', icona: '🥒', famiglia: 'cucurbitacee',
    semina: [4, 5, 6], trapianto: [4, 5, 6, 7, 8], raccolta: [6, 7, 8, 9], giorni: [45, 90], rame: true,
    regole: [ATTECCHIMENTO, SARCHIATURA,
      { tipo: 'legatura', da: 15, a: 70, ogni: 10, testo: 'Guidare i tralci sulla rete o sul tutore.' }],
    consigli: ['Su rete verticale prende meno malattie e occupa meno spazio.'],
  },
  melone: {
    nome: 'Melone', icona: '🍈', famiglia: 'cucurbitacee',
    semina: [], trapianto: [5], raccolta: [7, 8, 9], giorni: [80, 110], rame: true,
    regole: [ATTECCHIMENTO,
      { tipo: 'potatura', da: 20, a: 50, ogni: 10, testo: 'Cimatura: spuntare il fusto sopra la 4ª–5ª foglia e poi i tralci laterali.' },
      { tipo: 'concimazione', da: 25, a: 60, ogni: 20, testo: 'Concimazione con potassio in fioritura e allegagione.' }],
    consigli: [
      'Tra le colture migliori per questo terreno: si scalda presto e drena bene.',
      'Trapianto a maggio su telo nero con il goccia sotto; circa 1 m² per pianta.',
      'Poca acqua quando i frutti maturano: vengono più dolci.',
    ],
  },
  anguria: {
    nome: 'Anguria', icona: '🍉', famiglia: 'cucurbitacee',
    semina: [], trapianto: [5], raccolta: [7, 8, 9], giorni: [70, 115], rame: true,
    regole: [ATTECCHIMENTO, { tipo: 'concimazione', da: 25, a: 60, ogni: 20, testo: 'Concimazione con potassio in fioritura.' }],
    consigli: ['Trapianto a maggio su telo pacciamante; serve molto spazio (1,5–2 m² per pianta).', 'Ridurre l\'acqua a maturazione.'],
  },
  zucca: {
    nome: 'Zucca', icona: '🎃', famiglia: 'cucurbitacee',
    semina: [4, 5], trapianto: [5], raccolta: [9, 10], giorni: [100, 140], rame: false,
    regole: [SARCHIATURA, { tipo: 'concimazione', da: 30, a: 90, ogni: 30, testo: 'Concimazione in copertura con compost.' }],
    consigli: ['Raccogliere quando il picciolo è secco; conservare in luogo asciutto.'],
  },
  fagiolino: {
    nome: 'Fagiolino', icona: '🫛', famiglia: 'legumi',
    semina: [4, 5, 6, 7], trapianto: [], raccolta: [6, 7, 8, 9, 10], giorni: [50, 90], rame: false,
    regole: [SARCHIATURA, { tipo: 'legatura', da: 20, a: 60, ogni: 15, soloSe: 'rampicante',
      testo: 'Rampicanti: guidare le piante sui tutori o sulla rete.' }],
    consigli: ['Semina diretta da metà aprile, col terreno caldo.', 'I legumi lasciano azoto: preparano il terreno per le colture dell\'anno dopo.'],
  },
  fagiolo: {
    nome: 'Fagiolo da sgranare', icona: '🫘', famiglia: 'legumi',
    semina: [4, 5, 6, 7], trapianto: [], raccolta: [7, 8, 9, 10], giorni: [80, 110], rame: false,
    regole: [SARCHIATURA],
    consigli: ['Semina diretta da metà aprile.'],
  },
  fava: {
    nome: 'Fava', icona: '🫛', famiglia: 'legumi',
    semina: [10, 11, 12, 1, 2], trapianto: [], raccolta: [3, 4, 5, 6], giorni: [125, 200], rame: false,
    regole: [{ tipo: 'sarchiatura', da: 30, a: 120, ogni: 30, salvoPacciamatura: true, testo: 'Sarchiare e rincalzare leggermente.' },
      { tipo: 'potatura', da: 110, a: 160, ogni: 40, mesi: [2, 3, 4], testo: 'Cimare le punte a fioritura avanzata: limita gli afidi neri.' }],
    consigli: ['Semina da novembre a gennaio, direttamente in campo: un seme ogni 20 cm, a 4–5 cm di profondità.'],
  },
  pisello: {
    nome: 'Pisello', icona: '🫛', famiglia: 'legumi',
    semina: [10, 11, 12, 1, 2, 3], trapianto: [], raccolta: [3, 4, 5, 6], giorni: [100, 160], rame: false,
    regole: [{ tipo: 'sarchiatura', da: 30, a: 100, ogni: 30, salvoPacciamatura: true, testo: 'Sarchiare tra le file.' },
      { tipo: 'legatura', da: 40, a: 120, ogni: 20, testo: 'Sostenere con rete o rami secchi.' }],
    consigli: ['Seme liscio: da novembre a febbraio. Seme rugoso (grinzoso, come il Rainier): meglio a febbraio–marzo, perché nel terreno freddo e bagnato marcisce più facilmente.'],
  },
  aglio: {
    nome: 'Aglio', icona: '🧄', famiglia: 'alliacee',
    semina: [10, 11, 12], trapianto: [], raccolta: [5, 6], giorni: [190, 240], rame: false,
    regole: [{ tipo: 'sarchiatura', da: 40, a: 160, ogni: 30, salvoPacciamatura: true, testo: 'Sarchiare: l\'aglio soffre la concorrenza delle erbe.' }],
    consigli: ['Non torna nello stesso punto per almeno 3 anni.', 'Raccogliere quando le foglie ingialliscono per due terzi.'],
  },
  cipolla: {
    nome: 'Cipolla', icona: '🧅', famiglia: 'alliacee',
    semina: [10, 11, 12], trapianto: [10, 11, 12, 2, 3, 4, 5], raccolta: [5, 6, 7], giorni: [110, 220], rame: false,
    regole: [{ tipo: 'sarchiatura', da: 30, a: 150, ogni: 25, salvoPacciamatura: true, testo: 'Sarchiare leggermente, senza ferire i bulbi.' }],
    consigli: ['Bulbilli in autunno, piantine a fine inverno.', 'Non torna nello stesso punto per almeno 3 anni.'],
  },
  porro: {
    nome: 'Porro', icona: '🥬', famiglia: 'alliacee',
    semina: [2, 3, 4], trapianto: [4, 5, 6, 7, 8, 9], raccolta: [9, 10, 11, 12, 1, 2, 3], giorni: [120, 180], rame: false,
    regole: [{ tipo: 'sarchiatura', da: 40, a: 150, ogni: 30, salvoPacciamatura: true, testo: 'Rincalzare: porta terra contro il fusto, così resta bianco e tenero.' }],
    consigli: ['Piantine grosse come una matita, in un buco profondo 10–15 cm: più è interrato, più bianco viene.', 'Regge il freddo: si raccoglie tutto l\'inverno, via via che serve.', 'Non torna nello stesso punto per almeno 3 anni.'],
  },
  scalogno: {
    nome: 'Scalogno', icona: '🧅', famiglia: 'alliacee',
    semina: [11, 12, 1, 2, 3], trapianto: [], raccolta: [6, 7], giorni: [120, 210], rame: false,
    regole: [{ tipo: 'sarchiatura', da: 30, a: 150, ogni: 25, salvoPacciamatura: true, testo: 'Sarchiare leggermente, senza ferire i bulbi.' }],
    consigli: ['Si pianta il bulbillo, come l\'aglio: ogni bulbo ne fa un mazzetto di 5–8.', 'Niente concime fresco e poca acqua: marcisce facilmente.', 'Non torna nello stesso punto per almeno 3 anni.'],
  },
  lattuga: {
    nome: 'Lattuga / insalate', icona: '🥬', famiglia: 'foglie_radici',
    semina: [2, 3, 8, 9], trapianto: [3, 4, 5, 9, 10, 11, 12], raccolta: [1, 2, 3, 4, 5, 6, 10, 11, 12], giorni: [30, 75], rame: false,
    regole: [ATTECCHIMENTO, { ...SARCHIATURA, a: 40 }],
    consigli: ['D\'estate solo a mezz\'ombra, vicino ai pomodori: con il caldo va a seme.', 'Trapianti scalari ogni 2–3 settimane per avere sempre insalata.'],
  },
  catalogna: {
    nome: 'Cicoria catalogna (puntarelle)', icona: '🥬', famiglia: 'foglie_radici',
    semina: [7, 8], trapianto: [8, 9], raccolta: [11, 12, 1, 2, 3], giorni: [90, 140], rame: false,
    regole: [ATTECCHIMENTO, SARCHIATURA, CONCIME_FOGLIA],
    consigli: ['Coltura tipica della zona: trapianto a fine estate, raccolta in inverno.'],
  },
  radicchio: {
    nome: 'Radicchio', icona: '🥬', famiglia: 'foglie_radici',
    semina: [7, 8, 9], trapianto: [8, 9, 10], raccolta: [11, 12, 1, 2], giorni: [80, 130], rame: false,
    regole: [ATTECCHIMENTO, SARCHIATURA],
    consigli: [],
  },
  bietola: {
    nome: 'Bietola', icona: '🥬', famiglia: 'foglie_radici',
    semina: [3, 4, 5, 6, 7, 8, 9], trapianto: [3, 4, 9, 10], raccolta: [1, 2, 3, 4, 5, 6, 10, 11, 12], giorni: [50, 200], rame: false,
    regole: [SARCHIATURA, CONCIME_FOGLIA],
    consigli: ['Sopporta un po\' di salsedine. Raccogliere le foglie esterne: la pianta continua a produrre.'],
  },
  spinacio: {
    nome: 'Spinacio', icona: '🥬', famiglia: 'foglie_radici',
    semina: [2, 3, 9, 10, 11], trapianto: [], raccolta: [11, 12, 1, 2, 3, 4], giorni: [45, 90], rame: false,
    regole: [{ ...SARCHIATURA, a: 45 }],
    consigli: ['Ama i terreni calcarei. Con il caldo va a seme.'],
  },
  rucola: {
    nome: 'Rucola', icona: '🌿', famiglia: 'foglie_radici',
    semina: [3, 4, 5, 9, 10], trapianto: [], raccolta: [4, 5, 6, 10, 11, 12], giorni: [30, 60], rame: false,
    regole: [], consigli: ['Semine scalari ogni 3 settimane.'],
  },
  ravanello: {
    nome: 'Ravanello', icona: '🔴', famiglia: 'foglie_radici',
    semina: [2, 3, 4, 5, 9, 10], trapianto: [], raccolta: [4, 5, 6, 10, 11], giorni: [25, 40], rame: false,
    regole: [], consigli: ['Meglio nelle aiuole più sabbiose: nei punti argillosi vengono storti.'],
  },
  carota: {
    nome: 'Carota', icona: '🥕', famiglia: 'foglie_radici',
    semina: [2, 3, 4, 5, 8, 9], trapianto: [], raccolta: [6, 7, 8, 11, 12, 1], giorni: [80, 120], rame: false,
    regole: [{ tipo: 'sarchiatura', da: 20, a: 60, ogni: 20, testo: 'Diradare e sarchiare: le carote soffrono le erbe.' }],
    consigli: ['Nelle aiuole sabbiose: nei punti argillosi vengono biforcute.', 'Niente letame fresco.'],
  },
  finocchio: {
    nome: 'Finocchio', icona: '🌿', famiglia: 'foglie_radici',
    semina: [7, 8], trapianto: [9, 10], raccolta: [11, 12, 1, 2, 3], giorni: [80, 120], rame: false,
    regole: [ATTECCHIMENTO, SARCHIATURA, { tipo: 'sarchiatura', da: 50, a: 80, ogni: 30, testo: 'Rincalzare il grumolo: viene più bianco e tenero.' }],
    consigli: ['Semenzaio a luglio–agosto, trapianto a settembre–ottobre.'],
  },
  cavolfiore: {
    nome: 'Cavolfiore', icona: '🥦', famiglia: 'foglie_radici',
    semina: [6, 7, 8], trapianto: [9, 10, 11], raccolta: [12, 1, 2, 3, 4], giorni: [70, 160], rame: false,
    regole: [ATTECCHIMENTO, SARCHIATURA, CONCIME_FOGLIA],
    consigli: ['Ama i terreni calcarei. Controllare le uova di cavolaia sotto le foglie.'],
  },
  broccolo: {
    nome: 'Broccolo romanesco', icona: '🥦', famiglia: 'foglie_radici',
    semina: [6, 7, 8], trapianto: [9, 10, 11], raccolta: [12, 1, 2, 3], giorni: [90, 150], rame: false,
    regole: [ATTECCHIMENTO, SARCHIATURA, CONCIME_FOGLIA],
    consigli: ['Coltura tipica della zona: trapianto a fine estate, raccolta in inverno.'],
  },
  cavolo: {
    nome: 'Cavolo (verza, cappuccio, nero)', icona: '🥬', famiglia: 'foglie_radici',
    semina: [6, 7, 8], trapianto: [9, 10, 11, 12], raccolta: [12, 1, 2, 3, 4], giorni: [90, 160], rame: false,
    regole: [ATTECCHIMENTO, SARCHIATURA, CONCIME_FOGLIA],
    consigli: ['Ama i terreni calcarei.'],
  },
  cime_di_rapa: {
    nome: 'Cime di rapa', icona: '🥦', famiglia: 'foglie_radici',
    semina: [8, 9, 10], trapianto: [], raccolta: [11, 12, 1, 2], giorni: [60, 100], rame: false,
    regole: [SARCHIATURA], consigli: [],
  },
  sedano: {
    nome: 'Sedano', icona: '🥬', famiglia: 'foglie_radici',
    semina: [2, 3], trapianto: [4, 5, 9], raccolta: [7, 8, 9, 11, 12], giorni: [90, 130], rame: false,
    regole: [ATTECCHIMENTO, SARCHIATURA, CONCIME_FOGLIA],
    consigli: ['Vuole terreno sempre umido.'],
  },
  mais: {
    nome: 'Mais', icona: '🌽', famiglia: 'foglie_radici',
    semina: [4, 5], trapianto: [], raccolta: [7, 8], giorni: [80, 110], rame: false,
    regole: [SARCHIATURA, { tipo: 'concimazione', da: 30, a: 60, ogni: 30, testo: 'Concimazione azotata in copertura.' }],
    consigli: ['Seminare a blocchi di più file, non in una fila sola: si impollina meglio.'],
  },
  basilico: {
    nome: 'Basilico', icona: '🌿', famiglia: 'aromatiche',
    semina: [4, 5], trapianto: [5], raccolta: [6, 7, 8, 9], giorni: [30, 120], rame: false,
    regole: [{ tipo: 'potatura', da: 30, a: 120, ogni: 15, testo: 'Cimare le punte e togliere i fiori: la pianta resta folta.' }],
    consigli: ['Accanto ai pomodori.'],
  },
  prezzemolo: {
    nome: 'Prezzemolo', icona: '🌿', famiglia: 'aromatiche',
    semina: [3, 4, 5, 6, 9], trapianto: [], raccolta: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], giorni: [60, 300], rame: false,
    regole: [], consigli: ['Germina lentamente: tenere umido il terreno.'],
  },
  carciofo: {
    nome: 'Carciofo romanesco', icona: '🌱', famiglia: 'perenni',
    semina: [], trapianto: [8, 9], raccolta: [2, 3, 4, 5], giorni: [180, 1200], rame: false,
    regole: [{ tipo: 'concimazione', da: 30, a: 1200, ogni: 90, mesi: [9, 10, 2], testo: 'Concimazione organica attorno alle piante.' }],
    consigli: ['Resta nel terreno 3–4 anni e blocca la rotazione: meglio in un angolo fisso.'],
  },
  fragola: {
    nome: 'Fragola', icona: '🍓', famiglia: 'perenni',
    semina: [], trapianto: [10, 11], raccolta: [4, 5, 6], giorni: [160, 1000], rame: false,
    regole: [{ tipo: 'potatura', da: 200, a: 1000, ogni: 30, mesi: [6, 7, 8], testo: 'Togliere gli stoloni che non servono e le foglie secche.' }],
    consigli: ['Preferisce terreno leggermente acido: qui rende meno. Su telo pacciamante.'],
  },
  asparago: {
    nome: 'Asparago', icona: '🌱', famiglia: 'perenni',
    semina: [], trapianto: [2, 3, 4, 5], raccolta: [3, 4, 5], giorni: [700, 4000], rame: false,
    regole: [], consigli: ['Si raccoglie dal terzo anno. Sopporta un po\' di salsedine.'],
  },
  olivo: {
    nome: 'Olivo', icona: '🫒', famiglia: 'perenni',
    semina: [], trapianto: [10, 11, 2, 3], raccolta: [10, 11], giorni: [1100, 30000], rame: false,
    regole: [{ tipo: 'potatura', da: 1400, a: 30000, ogni: 330, mesi: [2, 3], testo: 'Potare l\'olivo a fine inverno, dopo le gelate: aprire il centro della chioma alla luce e togliere i succhioni dritti.' },
      // i primi anni: si fa crescere la pianta, non si pensa alle olive
      { tipo: 'potatura', da: 100, a: 1400, ogni: 330, mesi: [2, 3], testo: 'Olivi giovani: dopo le gelate fai un giro e togli solo i rametti secchi o bruciati dal freddo, i polloni alla base e i getti sotto l\'impalcatura. Niente tagli grossi: potare tanto ritarda le prime olive.' },
      { tipo: 'manutenzione', da: 0, a: 400, ogni: 5000, testo: 'Proteggi il tronco delle piante appena messe con un manicotto a rete o a spirale: lepri e caprioli d\'inverno rosicchiano la corteccia. Nelle notti sotto i −5 °C aggiungi una fascia di tessuto non tessuto e un po\' di paglia al piede.' },
      { tipo: 'irrigazione', da: 150, a: 1100, ogni: 14, mesi: [6, 7, 8, 9], testo: 'Olivi giovani: se non piove, 10–20 litri a pianta ogni 10–15 giorni. Le radici sono ancora corte, e la prima estate è quella che decide se la pianta attecchisce.' },
      { tipo: 'sarchiatura', da: 150, a: 1500, ogni: 90, mesi: [5, 6, 9], testo: 'Erba e rovi: tieni pulito un metro intorno al piede di ogni olivo e ripassa col decespugliatore i ricacci dei rovi finché sono teneri. Due passaggi l\'anno, a fine primavera e a fine estate: dopo due o tre anni il rovo si esaurisce.' },
      { tipo: 'legatura', da: 150, a: 1500, ogni: 170, mesi: [4, 10], testo: 'Controlla tutori e legacci degli olivi giovani: il fusto cresce e il laccio stretto lo segna. Allentali e rifalli larghi, a otto.' },
      { tipo: 'concimazione', da: 150, a: 30000, ogni: 330, mesi: [3], testo: 'Concime di fine inverno: letame maturo o compost sotto la chioma, lontano dal tronco.' },
      { tipo: 'rame', da: 200, a: 30000, ogni: 150, mesi: [3, 11], testo: 'Rame contro occhio di pavone e rogna: dopo la raccolta e a fine inverno, con le dosi dell\'etichetta.' },
      { tipo: 'trattamento', da: 1100, a: 30000, ogni: 15, mesi: [7, 8, 9], testo: 'Controllare la mosca dell\'olivo: trappole gialle sulla chioma e un\'occhiata alle olive. Se le punture sono tante, conviene raccogliere prima.' }],
    consigli: ['È un albero: va in un posto fisso al sole, non in un filare dell\'orto. Tra una pianta e l\'altra servono 5–6 metri.', 'Si pianta in autunno o a fine inverno, una pianta di 2–3 anni in vaso, con il tutore.', 'Il primo anno d\'estate va bagnato; poi se la cava quasi da solo. Sopporta vento e salsedine.', 'Le prime olive vere arrivano dopo 3–5 anni.'],
  },
  aromatiche: {
    nome: 'Erbe aromatiche', icona: '🌿', famiglia: 'perenni',
    semina: [], trapianto: [3, 4, 5, 9, 10], raccolta: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], giorni: [40, 2000], rame: false,
    regole: [{ tipo: 'potatura', da: 120, a: 2000, ogni: 180, mesi: [3, 9], testo: 'Spuntare le aromatiche dopo la fioritura, senza tagliare nel legno vecchio: restano compatte e ricacciano.' }],
    consigli: ['Vogliono l\'angolo più asciutto e soleggiato dell\'orto, fuori dai filari irrigati: con troppa acqua profumano meno e marciscono.',
      'Sono quasi tutte perenni: mettile in un punto fisso, dove non devi passare con la motozappa.',
      'La menta si allarga dappertutto: tienila in un vaso interrato o in un angolo tutto suo.'],
  },
  sovescio: {
    nome: 'Sovescio (favino, veccia e avena)', icona: '🌾', famiglia: 'sovescio',
    semina: [10, 11, 12, 1], trapianto: [], raccolta: [], giorni: [150, 200], rame: false,
    regole: [{ tipo: 'sarchiatura', da: 90, a: 220, ogni: 365, mesi: [3, 4, 5],
      testo: 'Tagliare il sovescio ai primi boccioli ancora chiusi, lasciarlo due giorni a terra e interrarlo a 10–15 cm. Poi un mese di riposo prima di piantare.' }],
    consigli: ['Sulle metà estive lasciate vuote d\'inverno: migliora il terreno e lascia azoto gratis per pomodori e meloni.',
      'Il miscuglio classico: favino e veccia portano azoto, avena (o orzo) dà una sostanza che dura. In agraria si trova già mescolato.',
      'Sulla costa laziale si può seminare fino a fine gennaio. Dosi, date e promemoria sono in "Compost, concimi e semi", alla voce Sovescio.'],
  },
};

export const ALTRA_COLTURA = { nome: 'Altra coltura', icona: '🌱', famiglia: 'foglie_radici',
  semina: [], trapianto: [], raccolta: [], giorni: [60, 120], rame: false, regole: [SARCHIATURA], consigli: [] };

export function infoColtura(specie) {
  return COLTURE[specie] || { ...ALTRA_COLTURA, nome: specie || 'Altra coltura' };
}
// Messe in primavera crescono molto più in fretta che in autunno-inverno: giorni fino alla raccolta per chi le mette tra febbraio e maggio
// I minimi di pomodoro (65), melanzana (55), fagiolino (50) e cetriolo (45) sono tarati sul vecchio orto di Simone a Pomezia (stessa zona, terreno argilloso), estate 2024:
// messi tra il 5 e il 12 maggio, primi raccolti 25 giugno (zucchine, cetrioli, fagiolini), 3 luglio (melanzane), 11 luglio (datterini).
const GIORNI_PRIMAVERA = { pisello: [60, 90], broccolo: [60, 100], spinacio: [30, 50] };
/** Giorni dalla messa in campo alla raccolta, secondo quando è stata messa. @returns {[number, number]} */
export function giorniPer(specie, dataImpianto) {
  const base = infoColtura(specie).giorni || [60, 120];
  const m = dataImpianto ? Number(String(dataImpianto).slice(5, 7)) : 0;
  return GIORNI_PRIMAVERA[specie] && m >= 2 && m <= 5 ? GIORNI_PRIMAVERA[specie] : base;
}
export const giorniPrimavera = (specie) => GIORNI_PRIMAVERA[specie] || null;

// =====================================================================
//  Configurazione del lotto: scelte possibili
// =====================================================================
export const OPZIONI = {
  irrigazione: {
    goccia_centralina: '💧 Goccia con centralina',
    goccia_manuale: '🚰 Goccia con rubinetto a mano',
    tubo: '🪣 A mano, con la canna dell\'acqua o l\'annaffiatoio',
  },
  telo: {
    nessuno: 'Nessun telo',
    film_nero: 'Film plastico nero',
    tessuto: 'Tessuto in polipropilene',
    biodegradabile: 'Telo biodegradabile',
  },
  pacciamatura: {
    nessuna: 'Nessuna',
    paglia: 'Paglia',
    erba: 'Erba triturata',
    compost: 'Compost',
    cippato: 'Potature triturate',
  },
};
export function haCopertura(filare) {
  return !!filare && ((filare.telo && filare.telo !== 'nessuno') || (filare.pacciamatura && filare.pacciamatura !== 'nessuna'));
}

// Distanza consigliata tra le piante sulla fila, in cm
export const DISTANZE = {
  pomodoro: 50, peperone: 50, peperoncino: 50, melanzana: 50, patata: 30, zucchina: 80, cetriolo: 50, melone: 100, anguria: 100, zucca: 100,
  fagiolino: 10, fagiolo: 10, fava: 20, pisello: 10, aglio: 15, cipolla: 15, porro: 15, scalogno: 15, lattuga: 25, catalogna: 30, radicchio: 30,
  bietola: 25, spinacio: 10, rucola: 5, ravanello: 5, carota: 5, finocchio: 25, cavolfiore: 50, broccolo: 50, cavolo: 50,
  cime_di_rapa: 20, sedano: 25, mais: 25, basilico: 25, prezzemolo: 15, carciofo: 100, fragola: 30, asparago: 30, olivo: 500, aromatiche: 40, sovescio: 5,
};
// Ogni quanti fori mettere una pianta (1 = in ogni foro); più piante per foro se la coltura è fitta
export function foriOgni(specie, passoCm) {
  const d = DISTANZE[specie] || 30;
  return Math.max(1, Math.round(d / (passoCm || 50)));
}
export function piantePerForo(specie, passoCm) {
  const d = DISTANZE[specie] || 30;
  return Math.max(1, Math.round((passoCm || 50) / d));
}

// Colture della metà estiva (verso la rete, al sole pieno)
export const ESTIVE = new Set(['pomodoro', 'peperone', 'peperoncino', 'melanzana', 'zucchina', 'cetriolo', 'melone', 'anguria', 'zucca',
  'fagiolino', 'fagiolo', 'mais', 'basilico']);
// Il trapianto delle estive si può fare anche a giugno: se maggio è piovoso o con notti fredde conviene aspettare (lo decide il meteo)
for (const k of ['pomodoro', 'peperone', 'peperoncino', 'melanzana', 'zucchina', 'cetriolo', 'melone', 'anguria', 'zucca', 'basilico']) {
  if (COLTURE[k] && COLTURE[k].trapianto.length && !COLTURE[k].trapianto.includes(6)) COLTURE[k].trapianto.push(6);
}

// ---- Periodi di trapianto allineati alle piantine Orto Mio (schede e calendario dei trapianti 2026, zone miti del centro) ----
const TRAPIANTO_ORTOMIO = {
  pomodoro: [4, 5, 6, 7, 8], peperone: [4, 5, 6], peperoncino: [4, 5, 6], melanzana: [4, 5, 6], zucchina: [4, 5, 6, 7, 8], cetriolo: [5, 6, 7, 8],
  melone: [4, 5, 6], anguria: [4, 5, 6], zucca: [4, 5, 6],
  lattuga: [1, 2, 3, 4, 5, 8, 9, 10], cavolfiore: [3, 4, 8, 9], broccolo: [3, 4, 8, 9], cavolo: [2, 3, 4, 8, 9, 10],
  finocchio: [3, 4, 8, 9, 10], sedano: [3, 4, 5, 6, 9], cipolla: [10, 11, 2, 3, 4, 5], porro: [4, 5, 6, 7, 8, 9], scalogno: [11, 12, 1, 2, 3], aglio: [11, 12, 1, 2, 3],
  bietola: [2, 3, 4, 5, 6, 7, 8, 9, 10], radicchio: [8, 9], catalogna: [8, 9], fragola: [3, 4, 9, 10], basilico: [5, 6, 7],
  prezzemolo: [3, 4, 5, 6, 7, 8, 9, 10], carciofo: [3, 4, 8, 9, 10], asparago: [4, 5, 6], olivo: [10, 11, 2, 3], cime_di_rapa: [8, 9, 10],
  spinacio: [2, 3, 9, 10], rucola: [3, 4, 5, 9, 10], mais: [4, 5, 6], carota: [3, 4, 5, 9],
  fagiolino: [4, 5, 6, 7, 8], fagiolo: [4, 5, 6], pisello: [11, 12, 1, 2, 3, 4],
};
for (const k of Object.keys(TRAPIANTO_ORTOMIO)) if (COLTURE[k]) COLTURE[k].trapianto = TRAPIANTO_ORTOMIO[k];
// si trovano anche come piantine, ma di solito si seminano direttamente in campo: il seme resta la scelta proposta
const SEMINA_DIRETTA = new Set(['aglio', 'scalogno', 'spinacio', 'rucola', 'carota', 'cime_di_rapa', 'mais', 'prezzemolo', 'fagiolino', 'fagiolo', 'pisello']);
const NON_SUGGERITE = new Set(['carciofo', 'asparago', 'fragola', 'aromatiche', 'olivo']); // perenni: angolo fisso, si scelgono a mano

/**
 * Suggerimenti pre-impostati per un filare: cosa conviene mettere adesso.
 * Tiene conto di: mese, metà invernale/estiva, posizione del filare (pomodori verso il muro), rotazione.
 * @returns {Array} [{specie, motivo}]
 */
export function suggerimentiFilare({ filare, filari = [], colture = [], oggi = isoOggi(), max = 6 }) {
  const mese = meseDi(oggi);
  const prossimo = (mese % 12) + 1;
  const stessaMeta = filari.filter((f) => f.lotto_id === filare.lotto_id && (f.meta || '') === (filare.meta || ''))
    .sort((a, b) => (a.ordine - b.ordine) || (a.id - b.id));
  const pos = stessaMeta.length > 1 ? stessaMeta.findIndex((f) => f.id === filare.id) / (stessaMeta.length - 1) : 0.5; // 0 = muro, 1 = rete
  const out = [];
  for (const [k, c] of Object.entries(COLTURE)) {
    if (NON_SUGGERITE.has(k)) continue;
    const ora = c.semina.includes(mese) || c.trapianto.includes(mese);
    const presto = c.semina.includes(prossimo) || c.trapianto.includes(prossimo);
    if (!ora && !presto) continue;
    const estiva = ESTIVE.has(k);
    if (filare.meta === 'estiva' && !estiva && k !== 'sovescio') continue;
    if (filare.meta === 'invernale' && (estiva || k === 'sovescio')) continue;
    // rotazione
    if (avvisiNuovaColtura({ specie: k, data: oggi, tipoImpianto: 'piantina', filareId: filare.id, colture })
      .some((a) => a.startsWith('Rotazione'))) continue;
    let punti = ora ? 10 : 5; let motivo = ora ? `Periodo giusto (${MESI[mese - 1]})` : `Da ${MESI[prossimo - 1]}`;
    if (filare.meta === 'estiva') {
      if (k === 'pomodoro' && pos <= 0.3) { punti += 6; motivo = 'Verso il muro: fa ombra pomeridiana alle altre'; }
      else if (k === 'pomodoro' && pos > 0.6) punti -= 6;
      if ((k === 'peperone' || k === 'peperoncino' || k === 'melanzana') && pos > 0.2 && pos < 0.8) { punti += 4; motivo = 'Al centro: sole al mattino, ombra dei pomodori nel tardo pomeriggio'; }
      if ((k === 'basilico' || k === 'fagiolino') && pos >= 0.6) { punti += 3; motivo = 'Verso la rete: piante basse'; }
      if ((k === 'melone' || k === 'anguria' || k === 'zucchina' || k === 'zucca') && pos >= 0.5) { punti += 3; motivo = 'Verso la rete: ha spazio per allargarsi'; }
      if (k === 'sovescio') { punti += 8; motivo = 'Metà estiva vuota d\'inverno: azoto gratis per pomodori e meloni'; }
    } else {
      if (['broccolo', 'catalogna', 'cavolfiore', 'cavolo', 'fava', 'aglio', 'cipolla', 'porro', 'scalogno', 'finocchio'].includes(k)) punti += 2;
      if (k === 'broccolo' || k === 'catalogna') motivo = ora ? 'Tipica della zona, periodo giusto' : motivo;
    }
    out.push({ specie: k, motivo, punti });
  }
  return out.sort((a, b) => b.punti - a.punti).slice(0, max);
}

// =====================================================================
//  Pianificazione: date previste, colture consigliate per metà, schema pronto
// =====================================================================
const GIORNO_INIZIO = { pomodoro: 15, peperone: 15, peperoncino: 15, melanzana: 15, melone: 15, anguria: 15, zucca: 15 }; // trapianto in campo aperto da metà aprile (Orto Mio), non prima
const GIORNO_SEME = { pomodoro: 15, peperone: 15, peperoncino: 15, melanzana: 15 }; // semenzaio da metà febbraio
// Fagiolini, fagioli e piselli si possono seminare, ma il sito propone per prima la piantina, come fa Orto Mio
const PIANTINA_PRIMA = new Set(['fagiolino', 'fagiolo', 'pisello']);
export const tipoPredefinito = (specie) => { const c = COLTURE[specie]; return c && !PIANTINA_PRIMA.has(specie) && (!c.trapianto.length || SEMINA_DIRETTA.has(specie)) ? 'seme' : 'piantina'; };

// ---- Tre modi di mettere una coltura: seme, piantina, piantina innestata ----
export const TIPI_IMPIANTO = {
  seme: { label: 'Seme', icona: '🌰' },
  piantina: { label: 'Piantina', icona: '🌱' },
  innestata: { label: 'Piantina innestata', icona: '🌿' },
};
export const INNESTABILI = new Set(['pomodoro', 'melanzana', 'peperone', 'melone', 'anguria', 'cetriolo']);
// colture che hanno anche la piantina ma si possono seminare direttamente nel foro
const SEMINA_NEL_FORO = new Set(['zucchina', 'cetriolo', 'zucca', 'mais', 'basilico', 'bietola', 'lattuga', 'cime_di_rapa', 'prezzemolo']);
const NOME_SEME = { patata: 'Tubero', aglio: 'Spicchio', cipolla: 'Bulbillo o seme', scalogno: 'Bulbillo', sovescio: 'Seme a spaglio' };

export function tipiPer(specie) {
  const c = COLTURE[specie]; if (!c) return ['seme', 'piantina'];
  const out = [];
  if (c.semina.length) out.push('seme');
  if (c.trapianto.length) out.push('piantina');
  if (INNESTABILI.has(specie)) out.push('innestata');
  return out.length ? out : ['piantina'];
}
export const etichettaTipo = (specie, tipo) => (tipo === 'seme' && NOME_SEME[specie]) || TIPI_IMPIANTO[tipo]?.label || tipo;

// "da ottobre a gennaio", "in aprile e maggio, e in settembre"
export function periodo(mesi) {
  if (!mesi || !mesi.length) return '';
  const ha = (m) => mesi.includes(((m - 1 + 12) % 12) + 1);
  const tratti = [];
  for (let m = 1; m <= 12; m++) if (ha(m) && !ha(m - 1)) { let f = m; while (ha(f + 1) && f - m < 11) f++; tratti.push([m, ((f - 1) % 12) + 1]); }
  if (!tratti.length) return 'tutto l\'anno';
  const a_ = (m) => (/^[aeiou]/.test(MESI[m - 1]) ? 'ad ' : 'a ') + MESI[m - 1];
  return tratti.map(([a, b]) => (a === b ? `in ${MESI[a - 1]}` : `da ${MESI[a - 1]} ${a_(b)}`)).join(' e ');
}

/** Quando e come si mette una coltura, secondo il tipo. @returns {{quando:string, note:string[]}} */
export function infoImpianto(specie, tipo) {
  const c = COLTURE[specie]; if (!c) return { quando: '', note: [] };
  const fitta = (DISTANZE[specie] || 30) < 15;
  if (tipo === 'seme') {
    if (specie === 'cipolla' || specie === 'scalogno') return { quando: `I bulbilli si mettono direttamente in campo ${periodo(c.semina)}.`,
      note: ['Punta in alto, appena coperti di terra.', ...(specie === 'cipolla' ? [`In alternativa le piantine, ${periodo(c.trapianto)}.`] : [])] };
    if (!c.trapianto.length || SEMINA_DIRETTA.has(specie)) return { quando: `Si semina direttamente in campo ${periodo(c.semina)}.`,
      note: [...(c.trapianto.length ? [`In alternativa le piantine, ${periodo(c.trapianto)}.`] : []), specie === 'patata' ? 'Tuberi con le gemme verso l\'alto, a 10 cm di profondità.' : specie === 'aglio' ? 'Spicchi con la punta in alto, a 3–4 cm di profondità.' : specie === 'fava' ? 'Un seme ogni 20 cm lungo il solco, a 4–5 cm di profondità (la scatola dei semi indica 15–20 cm e 3–4 cm). Col tubo forato: 2–3 semi per foro.'
        : fitta ? 'A fila continua lungo il gocciolatore, poi si dirada.' : '2–3 semi per foro; quando spuntano si lascia la piantina più forte.'] };
    if (SEMINA_NEL_FORO.has(specie)) return { quando: `Si semina ${periodo(c.semina)}: in semenzaio oppure direttamente nel foro.`,
      note: ['Nel foro: 2–3 semi, poi si tiene la piantina più forte.', `Chi parte dal semenzaio trapianta ${periodo(c.trapianto)}.`] };
    return { quando: `Il seme va in semenzaio, al riparo, ${periodo(c.semina)}: non direttamente in campo.`,
      note: [`In campo ci va poi la piantina, ${periodo(c.trapianto)}.`, 'Dalla semina al trapianto servono circa 6–8 settimane.'] };
  }
  const base = { quando: `Si trapianta in campo ${periodo(c.trapianto)}.`,
    note: ['Bagnare il foro prima e dopo; trapiantare la sera o con cielo coperto.'] };
  if (ESTIVE.has(specie)) base.note.push('Solo con terreno caldo e notti sopra i 10 °C. Se a fine maggio piove molto o le notti sono ancora fresche, meglio aspettare la prima settimana di giugno.');
  if (tipo === 'innestata') base.note.unshift(
    'Costa di più ma è più vigorosa e resiste a nematodi e malattie del suolo: vicino al mare conviene.',
    'Il punto d\'innesto deve restare 2–3 cm sopra il terreno: mai interrarlo.',
    'Togliere i getti che nascono sotto l\'innesto.',
    specie === 'pomodoro' ? 'Si può allevare a due fusti e piantare più larga (60–70 cm).' : 'Si può piantare un po\' più larga della piantina normale.');
  return base;
}

// ---- Posizione consigliata nel lotto: sole e vento ----
// 0 = filare più vicino al muro (ovest), 1 = filare più vicino alla rete
const Z_MURO_E = 'Verso il muro (lato ovest): è alta e d\'estate fa ombra pomeridiana alle colture più basse.';
const Z_CENTRO_E = 'Subito dopo i pomodori: sole pieno al mattino, un po\' d\'ombra nel tardo pomeriggio (servono comunque 6–8 ore di sole).';
const Z_RETE_E = 'Verso la rete: sole pieno tutto il giorno e spazio per allargarsi.';
const Z_MEZZO_E = 'In mezzo: sole pieno, vicino al vialetto per raccogliere spesso.';
const Z_OMBRA_E = 'Vicino ai pomodori, dal lato della rete: d\'estate vuole mezz\'ombra nel pomeriggio.';
const Z_MURO_I = 'Verso il muro: è alta, e d\'inverno il sole basso arriva da sud, così non fa ombra alle altre; il muro la ripara dalla tramontana.';
const Z_CENTRO_I = 'Al centro della metà invernale: riparata dal muro, con buon sole.';
const Z_RETE_I = 'Più lontano dal muro: è bassa e d\'inverno ha bisogno di tutto il sole che c\'è.';
const ZONE = {
  estiva: { pomodoro: [0, 0.3, Z_MURO_E], mais: [0, 0.3, Z_MURO_E], peperone: [0.3, 0.6, Z_CENTRO_E], peperoncino: [0.3, 0.6, Z_CENTRO_E], melanzana: [0.3, 0.6, Z_CENTRO_E],
    basilico: [0.25, 0.6, Z_OMBRA_E], lattuga: [0.25, 0.6, Z_OMBRA_E], sedano: [0.25, 0.6, Z_OMBRA_E],
    zucchina: [0.5, 0.85, Z_MEZZO_E], cetriolo: [0.5, 0.85, Z_MEZZO_E], fagiolino: [0.55, 0.9, Z_MEZZO_E], fagiolo: [0.55, 0.9, Z_MEZZO_E],
    melone: [0.7, 1, Z_RETE_E], anguria: [0.7, 1, Z_RETE_E], zucca: [0.7, 1, Z_RETE_E] },
  invernale: { fava: [0, 0.35, Z_MURO_I], pisello: [0, 0.35, Z_MURO_I], broccolo: [0.1, 0.5, Z_MURO_I], cavolfiore: [0.1, 0.5, Z_MURO_I], cavolo: [0.1, 0.5, Z_MURO_I],
    cime_di_rapa: [0.3, 0.7, Z_CENTRO_I], catalogna: [0.3, 0.7, Z_CENTRO_I], radicchio: [0.3, 0.7, Z_CENTRO_I], finocchio: [0.3, 0.7, Z_CENTRO_I],
    bietola: [0.3, 0.8, Z_CENTRO_I], sedano: [0.3, 0.8, Z_CENTRO_I], patata: [0.3, 0.8, Z_CENTRO_I],
    aglio: [0.5, 1, Z_RETE_I], cipolla: [0.5, 1, Z_RETE_I], porro: [0.5, 1, Z_RETE_I], scalogno: [0.5, 1, Z_RETE_I], lattuga: [0.5, 1, Z_RETE_I], spinacio: [0.5, 1, Z_RETE_I], carota: [0.5, 1, Z_RETE_I],
    rucola: [0.6, 1, Z_RETE_I], ravanello: [0.6, 1, Z_RETE_I], prezzemolo: [0.5, 1, Z_RETE_I] },
};
const ALTE = new Set(['pomodoro', 'mais', 'fagiolo', 'fagiolino', 'fava', 'pisello', 'melanzana', 'peperone', 'peperoncino', 'cetriolo']);
export function zonaConsigliata(specie, meta) {
  const metaGiusta = meta || (ESTIVE.has(specie) ? 'estiva' : 'invernale');
  const z = (ZONE[metaGiusta] || {})[specie];
  const vento = ALTE.has(specie)
    ? 'Vento: il libeccio corre lungo la fila. Tutori robusti legati ai due capi, legature ogni 30 cm e un tutore in più sulla prima pianta verso il cancello.'
    : 'Vento: è bassa e lo soffre poco; il telo va comunque picchettato bene.';
  const parte = ESTIVE.has(specie) ? 'estiva' : (specie === 'sovescio' ? 'estiva' : 'invernale');
  return { meta: metaGiusta, parte, da: z ? z[0] : 0, a: z ? z[1] : 1, motivo: z ? z[2] : 'Va bene in qualsiasi filare di questa metà.', vento, ovunque: !z };
}
// Il filare è nella zona consigliata? pos = 0 (muro) … 1 (rete)
export function inZona(specie, meta, pos) { const z = zonaConsigliata(specie, meta); return pos >= z.da - 0.06 && pos <= z.a + 0.06; }

// ---- Il meteo di questi giorni va bene per metterla? ----
/** @returns {null|{livello:0|1|2, sintesi:string, motivi:string[]}} 0 = bene, 1 = attenzione, 2 = meglio aspettare */
export function meteoPerImpianto(specie, tipo, meteo, oggi = isoOggi()) {
  if (!meteo || !meteo.giorni || !meteo.giorni.length) return null;
  const tra = (n) => aggiungiGiorni(oggi, n);
  const pross = meteo.giorni.filter((g) => g.data >= oggi && g.data <= tra(4));
  if (!pross.length) return null;
  const tmin = Math.min(...pross.map((g) => g.tmin ?? 99)); const tmax = Math.max(...pross.map((g) => g.tmax ?? -99));
  const raff = Math.max(...pross.map((g) => g.raffiche || 0));
  const inArrivo = somma(meteo, 'pioggia', oggi, tra(1)); const caduta = somma(meteo, 'pioggia', tra(-3), tra(-1));
  const calda = ESTIVE.has(specie); const seme = tipo === 'seme';
  const motivi = []; let livello = 0; const su = (n, t) => { livello = Math.max(livello, n); motivi.push(t); };
  if (calda && tmin < (seme ? 12 : 10)) su(2, `Notti ancora fredde (minima ${tmin.toFixed(0)} °C): le colture estive vogliono almeno ${seme ? 12 : 10} °C.`);
  if (!calda && tmin <= 0) su(1, `Rischio gelata (minima ${tmin.toFixed(0)} °C): coprire con tessuto non tessuto.`);
  if (tmax >= 32) su(seme ? 1 : 2, `Caldo forte (fino a ${tmax.toFixed(0)} °C): ${seme ? 'tenere umido il terreno finché spunta' : 'una piantina messa ora soffre; aspettare o ombreggiare'}.`);
  if (!seme && raff >= 50) su(1, `Vento forte (raffiche a ${raff.toFixed(0)} km/h): le piantine appena messe si spezzano, meglio aspettare che cali.`);
  if (caduta >= 10) su(1, `Terreno bagnato (${caduta.toFixed(0)} mm negli ultimi 3 giorni): aspettare che si asciughi prima di lavorarlo.`);
  if (inArrivo >= 15) su(1, seme ? `Pioggia forte in arrivo (${inArrivo.toFixed(0)} mm): può dilavare i semi appena messi.` : `Pioggia forte in arrivo (${inArrivo.toFixed(0)} mm): bene per l'attecchimento, ma non lavorare il terreno fradicio.`);
  if (!motivi.length) motivi.push(`Minime ${tmin.toFixed(0)} °C, massime ${tmax.toFixed(0)} °C, niente vento forte né piogge pesanti nei prossimi giorni.`);
  return { livello, sintesi: ['Tempo adatto in questi giorni', 'Si può, con qualche attenzione', 'Meglio aspettare qualche giorno'][livello], motivi };
}

// Prima data utile per mettere in campo una coltura (oggi, se siamo già nel periodo giusto)
// Prima data utile guardando il periodo e anche la luna: se quel giorno la fase non è quella del calendario lunare,
// si passa al primo giorno della fase giusta, purché si resti nei mesi adatti. Meteo e temperature si controllano a parte, giorno per giorno.
export function prossimaData(specie, tipo = tipoPredefinito(specie), oggi = isoOggi()) {
  const d = prossimaDataPeriodo(specie, tipo, oggi); const vuole = lunaGiusta(specie, tipo);
  if (vuole !== 'crescente' && vuole !== 'calante') return d;
  const l = luna(d); if ((vuole === 'crescente') === l.crescente) return d;
  const d2 = aggiungiGiorni(l.finoA, 1); const c = COLTURE[specie];
  let lista = tipo === 'seme' ? c.semina : c.trapianto; if (!lista.length) lista = c.trapianto.length ? c.trapianto : c.semina;
  return lista.includes(meseDi(d2)) ? d2 : d;
}
export function prossimaDataPeriodo(specie, tipo = tipoPredefinito(specie), oggi = isoOggi()) {
  const c = COLTURE[specie]; if (!c) return oggi;
  let lista = tipo === 'seme' ? c.semina : c.trapianto;
  if (!lista.length) lista = c.trapianto.length ? c.trapianto : c.semina;
  if (!lista.length) return oggi;
  const m0 = meseDi(oggi); const y0 = Number(oggi.slice(0, 4));
  for (let k = 0; k < 12; k++) {
    const m = ((m0 - 1 + k) % 12) + 1;
    if (!lista.includes(m)) continue;
    const inizio = `${y0 + (m0 - 1 + k >= 12 ? 1 : 0)}-${String(m).padStart(2, '0')}-${String(!lista.includes(m === 1 ? 12 : m - 1) ? ((tipo === 'seme' ? GIORNO_SEME[specie] : GIORNO_INIZIO[specie]) || 1) : 1).padStart(2, '0')}`;
    if (k === 0 && inizio <= oggi) return oggi;
    if (inizio > oggi) return inizio;
  }
  return oggi;
}

// Colture adatte a una metà del lotto, prima quelle che si possono mettere prima
export function consigliateMeta(meta, oggi = isoOggi(), max = 8) {
  return Object.keys(COLTURE).filter((k) => !NON_SUGGERITE.has(k) && (meta === 'estiva' ? (ESTIVE.has(k) || k === 'sovescio') : (!ESTIVE.has(k) && k !== 'sovescio')))
    .map((k) => ({ specie: k, data: prossimaData(k, tipoPredefinito(k), oggi) }))
    .sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0)).slice(0, max);
}

// Schema pronto per una metà, dal muro verso la rete (pomodori verso il muro: fanno ombra pomeridiana alle altre)
export const SCHEMI = {
  estiva: ['pomodoro', 'pomodoro', 'pomodoro', 'peperone', 'peperone', 'melanzana', 'zucchina', 'melone', 'fagiolino', 'basilico'],
  invernale: ['fava', 'fava', 'pisello', 'aglio', 'cipolla', 'broccolo', 'cavolfiore', 'cavolo', 'lattuga', 'spinacio'],
};
export function proponiSchema({ filari = [], meta, colture = [], oggi = isoOggi() }) {
  const T = SCHEMI[meta] || []; const out = [];
  if (!T.length) return out;
  filari.forEach((f, i) => {
    const k = Math.floor((i * T.length) / filari.length);
    for (let t = 0; t < T.length; t++) {
      const sp = T[(k + t) % T.length]; const tipo = tipoPredefinito(sp); const data = prossimaData(sp, tipo, oggi);
      if (avvisiNuovaColtura({ specie: sp, data, tipoImpianto: tipo, filareId: f.id, colture }).some((a) => a.startsWith('Rotazione'))) continue;
      out.push({ filareId: f.id, specie: sp, data, tipo }); break;
    }
  });
  return out;
}

// Consigli generali del terreno (pagina Consigli)
export const CONSIGLI_GENERALI = [
  { titolo: 'Terreno calcareo', testo: 'Terreno sabbioso-argilloso e calcareo, probabilmente alcalino (pH sopra 7). Mai calce né cenere. Letame maturo o compost, 3–4 kg/m², prima dei trapianti di primavera.' },
  { titolo: 'Quando lavorarlo', testo: 'Dopo la pioggia servono 3–5 giorni asciutti prima della motozappa: se un pugno di terra stretto si sbriciola si può lavorare, se resta una palla appiccicosa è presto.' },
  { titolo: 'Vento', testo: 'Il libeccio arriva dal mare e corre lungo il muro, dal cancello verso il fondo. File parallele al muro, tutori robusti ancorati ai capi della fila, legature ogni 30 cm, un tutore in più sulla prima pianta verso il cancello.' },
  { titolo: 'Sole e ombra', testo: 'Pomodori sul lato ovest (fila verso il muro): d\'estate fanno ombra pomeridiana a peperoni, melanzane e insalate, che hanno sole pieno al mattino.' },
  { titolo: 'Metà invernale ed estiva', testo: 'Ogni lotto ha la metà verso il muro per l\'orto invernale (riparata dalla tramontana) e la metà verso la rete per l\'estivo, al sole pieno.' },
  { titolo: 'Rotazione', testo: 'Una famiglia per settore che ruota ogni anno: solanacee → foglie e radici → legumi → cucurbitacee. Aglio e cipolle non tornano nello stesso punto per almeno 3 anni.' },
  { titolo: 'Irrigazione', testo: 'Goccia sotto il telo, filtro 120 mesh, 1–1,5 bar. D\'estate irrigare all\'alba con turni brevi: il terreno sabbioso non trattiene acqua a lungo, le zone argillose non vanno bagnate troppo.' },
  { titolo: 'Acqua ramata', testo: 'Il rame è preventivo: va dato a foglie asciutte prima delle piogge e ripetuto quando una pioggia forte lo ha dilavato. Rispettare sempre dosi e intervalli scritti sull\'etichetta del prodotto e non superare i limiti annui di rame.' },
  { titolo: 'Compost comune', testo: 'Dietro la casetta col pozzo. Ci vanno erba, foglie, piante a fine stagione e scarti di verdura, triturati. Niente piante malate, erbacce con i semi o radici di gramigna.' },
  { titolo: 'Quando trapiantare le estive', testo: 'Non conta solo il calendario: servono notti sopra i 10 °C e niente piogge forti nei giorni dopo. Se fine maggio è piovoso o fresco, la prima settimana di giugno va benissimo. Con il caldo forte ombreggia e bagna nei primi giorni.' },
];

// =====================================================================
//  Date
// =====================================================================
export function isoOggi(d = new Date()) {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
export function giorniTra(a, b) { // b - a, in giorni, date ISO
  return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);
}
export function aggiungiGiorni(iso, n) {
  const d = new Date(Date.parse(iso + 'T12:00:00Z') + n * 86400000);
  return d.toISOString().slice(0, 10);
}
const meseDi = (iso) => Number(iso.slice(5, 7));

// =====================================================================
//  Attività ricorrenti impostate a mano
// =====================================================================
export const CADENZE = [[7, 'Ogni settimana'], [10, 'Ogni 10 giorni'], [15, 'Ogni 15 giorni'], [30, 'Ogni mese']];
export const cadenza = (g) => (CADENZE.find((x) => x[0] === g) || [])[1] || (g === 1 ? 'Ogni giorno' : `Ogni ${g} giorni`);
// Un lavoro "da fare una volta sola": la finestra tra inizio e fine è più corta della cadenza (es. i passi del sovescio)
export const unaVolta = (ric) => !!ric.al && giorniTra(ric.dal, ric.al) < ric.ogni_giorni;
// Le date scritte nelle note in forma 2027-01-10 si leggono come "10 gen"
export const notaLeggibile = (nota) => String(nota || '').replace(/\b\d{4}-\d{2}-\d{2}\b/g, (d) => formatoData(d));
const testoRicorrenza = (ric) => [unaVolta(ric) ? '' : cadenza(ric.ogni_giorni), notaLeggibile(ric.note)].filter(Boolean).join(' · ');
export const PRESET_RICORRENZE = [
  { titolo: 'Concime liquido', tipo: 'concimazione', ogni: 15, segnaposto: 'es. concime liquido per orto, 1 tappo ogni 10 litri' },
  { titolo: 'Concime granulare', tipo: 'concimazione', ogni: 30, segnaposto: 'es. pellettato organico, una manciata per pianta' },
  { titolo: 'Trattamento', tipo: 'trattamento', ogni: 10, segnaposto: 'prodotto e dose: seguire sempre l\'etichetta' },
  { titolo: 'Acqua ramata', tipo: 'rame', ogni: 10, segnaposto: 'dose e intervallo scritti sull\'etichetta' },
  { titolo: 'Irrigazione a mano', tipo: 'irrigazione', ogni: 3, segnaposto: 'es. 20 minuti, la sera' },
  { titolo: 'Sarchiatura', tipo: 'sarchiatura', ogni: 15, segnaposto: '' },
  { titolo: 'Controllo impianto', tipo: 'manutenzione', ogni: 30, segnaposto: 'batteria, filtro, gocciolatori' },
];
// La ricorrenza riguarda questa coltura? (tutto il lotto, una metà, un filare o la coltura stessa)
function riguarda(ric, c, metaDi) {
  if (ric.coltura_id) return ric.coltura_id === c.id;
  if (ric.filare_id) return ric.filare_id === c.filare_id;
  if (ric.lotto_id !== c.lotto_id) return false;
  return !ric.meta || metaDi(c.filare_id) === ric.meta;
}
const inVigore = (ric, data) => ric.attiva !== false && ric.dal <= data && (!ric.al || ric.al >= data);
// Un promemoria automatico è sostituito da una ricorrenza manuale dello stesso tipo?
function sostituita(c, tipo, ricorrenze, metaDi, data) {
  return ricorrenze.some((x) => x.sostituisce !== false && x.tipo === tipo && inVigore(x, data) && riguarda(x, c, metaDi));
}
const metaDa = (filari) => { const m = new Map(filari.map((f) => [f.id, f.meta])); return (id) => m.get(id); };
/** Prossima volta in cui va fatta una ricorrenza. @returns {null|{data, ultima, ritardo}} */
export function scadenzaRicorrenza(ric, attivita, oggi = isoOggi()) {
  if (ric.attiva === false) return null;
  let ultima = null;
  for (const a of attivita) if (a.ricorrenza_id === ric.id && (!ultima || a.data > ultima)) ultima = a.data;
  let data = ultima ? aggiungiGiorni(ultima, ric.ogni_giorni) : ric.dal;
  if (data < ric.dal) data = ric.dal;
  if (ric.al && data > ric.al) return null;
  return { data, ultima, ritardo: giorniTra(data, oggi) };
}

// =====================================================================
//  Motore dei promemoria
// =====================================================================

// Un'attività vale per la coltura se è sulla coltura, sul suo filare o su tutto il lotto
function vale(att, c) {
  if (att.coltura_id) return att.coltura_id === c.id;
  if (att.filare_id) return att.filare_id === c.filare_id;
  return att.lotto_id === c.lotto_id;
}

export function ultimaAttivita(attivita, c, tipo, dopo) {
  let ultima = null;
  for (const a of attivita) {
    if (a.tipo !== tipo || !vale(a, c)) continue;
    if (dopo && a.data < dopo) continue;
    if (!ultima || a.data > ultima) ultima = a.data;
  }
  return ultima;
}

function regolaApplicabile(r, c) {
  if (r.salvoPacciamatura && c.pacciamatura) return false;
  if (r.soloPiantina && c.tipo_impianto === 'seme') return false;
  if (r.soloSe && !(c.varieta || '').toLowerCase().includes(r.soloSe) && !(c.note || '').toLowerCase().includes(r.soloSe)) return false;
  const tv = riconosci(c.specie, c.varieta); // il tipo di varietà può escludere un lavoro (es. pomodoro a cespuglio: niente femminelle)
  if (tv && (tv.senza || []).some((x) => r.tipo === x || (r.testo || '').includes(x))) return false;
  return true;
}

// ---- Tempi dell'oliveto secondo il posto: ogni oliveto può avere i suoi mesi (dal clima del luogo, o scritti da chi lo coltiva) ----
const TEMPI_LOCALI = new Map();   // lotto → { potatura:[mesi], concimazione:[mesi], rame:[mesi], trattamento:[mesi], raccolta:'MM-GG' }
export function impostaTempiLocali(obj) { TEMPI_LOCALI.clear(); for (const [k, v] of Object.entries(obj || {})) if (v) TEMPI_LOCALI.set(Number(k), v); }
export const TEMPI_OLIVO_BASE = { potatura: [2, 3], concimazione: [3], rame: [3, 11], trattamento: [7, 8, 9], raccolta: '10-15' };
const mesiDi = (r, c) => { const t = c && c.specie === 'olivo' ? TEMPI_LOCALI.get(c.lotto_id) : null; return (t && Array.isArray(t[r.tipo]) && t[r.tipo].length ? t[r.tipo] : r.mesi) || null; };
/** Dai dati di più anni (un valore al giorno) ricava le date che contano per un olivo. @param d {time:[iso], temperature_2m_min:[], temperature_2m_max:[]} */
export function climaDaStorico(d, altitudine = null) {
  const perAnno = {}; const somme = Array.from({ length: 12 }, () => [0, 0]);
  (d.time || []).forEach((iso, i) => { const tmin = d.temperature_2m_min[i]; const tmax = d.temperature_2m_max[i]; if (tmin == null || tmax == null) return;
    const a = iso.slice(0, 4); const m = Number(iso.slice(5, 7)); const gg = iso.slice(5); const A = perAnno[a] = perAnno[a] || { ultima: null, prima: null };
    somme[m - 1][0] += (tmin + tmax) / 2; somme[m - 1][1]++;
    if (tmin <= -2 && m <= 6) A.ultima = gg;                       // ultima gelata forte di fine inverno
    if (tmin <= -1 && m >= 9 && !A.prima) A.prima = gg; });         // prima gelata d'autunno
  const mediana = (xs) => { const v = xs.filter(Boolean).sort(); return v.length ? v[Math.floor(v.length / 2)] : null; };
  const anni = Object.values(perAnno);
  const conUltima = anni.filter((x) => x.ultima).length; const conPrima = anni.filter((x) => x.prima).length;
  return { anni: anni.length, altitudine, medie: somme.map(([s2, n]) => (n ? Math.round((s2 / n) * 10) / 10 : null)),
    ultimaGelata: conUltima * 2 >= anni.length ? mediana(anni.map((x) => x.ultima)) : null,       // null = di solito non gela forte
    primaGelata: conPrima * 2 >= anni.length ? mediana(anni.map((x) => x.prima)) : null };
}
/** I mesi dei lavori dell'olivo per quel clima. Regole pratiche: sono stime, chi coltiva può correggerle. */
export function tempiDaClima(cl) {
  if (!cl || !cl.medie) return { ...TEMPI_OLIVO_BASE };
  const mU = cl.ultimaGelata ? Number(cl.ultimaGelata.slice(0, 2)) : 1; const gU = cl.ultimaGelata ? Number(cl.ultimaGelata.slice(3)) : 1;
  let pot = cl.ultimaGelata ? Math.min(4, Math.max(2, gU > 24 ? mU + 1 : mU)) : 2;      // si pota dopo le ultime gelate forti
  const potatura = [pot, Math.min(5, pot + 1)];
  const concimazione = [Math.max(3, pot)];                                              // alla ripresa: marzo dove è mite, più tardi dove fa freddo
  const mosca = [6, 7, 8, 9, 10].filter((m) => cl.medie[m - 1] != null && cl.medie[m - 1] >= 18 && cl.medie[m - 1] <= 29);
  let racc = '10-15';
  if (cl.primaGelata) { const lim = aggiungiGiorni(`2001-${cl.primaGelata}`, -30).slice(5); racc = lim < '10-01' ? '10-01' : lim < '10-15' ? lim : '10-15'; }
  else if ((cl.medie[9] ?? 0) >= 17) racc = '10-25';                                     // autunno caldo: maturano più tardi
  // lavori delle piante giovani, spostati col clima del posto
  const caldi = [5, 6, 7, 8, 9, 10].filter((m) => cl.medie[m - 1] != null && cl.medie[m - 1] >= 19);            // mesi in cui serve bagnare
  const riparte = [3, 4, 5, 6].find((m) => cl.medie[m - 1] != null && cl.medie[m - 1] >= 13) || 4;               // quando erba e rovi ripartono
  const mP = cl.primaGelata ? Number(cl.primaGelata.slice(0, 2)) : 12;
  return { potatura, concimazione, rame: [concimazione[0], 11], trattamento: mosca.length ? mosca : [7, 8, 9], raccolta: racc,
    irrigazione: caldi.length ? caldi : [6, 7, 8, 9], sarchiatura: [riparte + 1, riparte + 2, 9], legatura: [Math.min(5, concimazione[0] + 1), Math.max(9, Math.min(10, mP - 1))] };
}

// Prossima scadenza di una regola per una coltura (null se non ce ne sono più)
export function prossimaScadenza(r, c, attivita, oggi) {
  if (!regolaApplicabile(r, c)) return null;
  const inizio = aggiungiGiorni(c.data_impianto, r.da);
  const fine = r.a != null ? aggiungiGiorni(c.data_impianto, r.a) : null;
  if (fine && oggi > fine) return null; // periodo della regola già passato
  const ultima = ultimaAttivita(attivita, c, r.tipo, c.data_impianto);
  let scad = ultima ? aggiungiGiorni(ultima, r.ogni) : inizio;
  if (scad < inizio) scad = inizio;
  const mesi = mesiDi(r, c);
  if (mesi) { // sposta al primo giorno utile in un mese consentito
    let tent = 0;
    while (!mesi.includes(meseDi(scad)) && tent < 400) { scad = aggiungiGiorni(scad, 1); tent++; }
    // lavoro di stagione saltato e stagione ormai passata: non resta "in ritardo" per mesi, si passa alla prossima stagione
    if (scad < oggi && !mesi.includes(meseDi(oggi))) { scad = oggi; tent = 0; while (!mesi.includes(meseDi(scad)) && tent < 400) { scad = aggiungiGiorni(scad, 1); tent++; } }
  }
  if (fine && scad > fine) return null;
  return { data: scad, ultima, ritardo: giorniTra(scad, oggi) };
}

function etichettaColtura(c) {
  const info = infoColtura(c.specie);
  return `${info.icona} ${info.nome}${c.varieta ? ' ' + c.varieta : ''}`;
}

/**
 * Calcola i promemoria di oggi.
 * @param {object} p
 * @param {Array} p.lotti     [{id, nome, superficie_m2}]
 * @param {Array} p.colture   colture attive [{id, lotto_id, filare_id, specie, varieta, data_impianto, tipo_impianto, pacciamatura, stato}]
 * @param {Array} p.attivita  [{tipo, data, lotto_id, filare_id, coltura_id}]
 * @param {object|null} p.meteo  risultato di normalizzaMeteo()
 * @param {string} p.oggi     data ISO
 * @returns {Array} [{chiave, livello, tipo, titolo, testo, lottoId, colturaId}]
 */
export function calcolaPromemoria({ lotti = [], colture = [], attivita = [], meteo = null, oggi = isoOggi(), ricorrenze = [], filari = [] }) {
  const out = []; const metaDi = metaDa(filari);
  const attive = colture.filter((c) => c.stato === 'attiva' && c.data_impianto <= oggi);
  const nomeLotto = (id) => (lotti.find((l) => l.id === id) || {}).nome || '';

  // 1) Regole per coltura (potature, concimazioni, legature, sarchiature…)
  for (const c of attive) {
    const info = infoColtura(c.specie);
    const visti = new Set();
    for (const r of info.regole) {
      if (sostituita(c, r.tipo, ricorrenze, metaDi, oggi)) continue; // la gestisce una ricorrenza impostata a mano
      const s = prossimaScadenza(r, c, attivita, oggi);
      if (!s || s.ritardo < 0) continue;
      const chiave = `${c.id}:${r.tipo}:${r.testo.slice(0, 20)}`;
      if (visti.has(chiave)) continue;
      visti.add(chiave);
      out.push({
        chiave, tipo: r.tipo,
        livello: s.ultima && s.ritardo > Math.max(3, r.ogni / 2) ? 'alta' : 'media',
        titolo: `${TIPI_ATTIVITA[r.tipo].label} · ${etichettaColtura(c)}`,
        testo: r.testo + (!s.ultima && s.ritardo > r.ogni ? ' (mai segnato finora)' : s.ritardo > 0 ? ` (da ${s.ritardo} ${s.ritardo === 1 ? 'giorno' : 'giorni'})` : ''),
        lottoId: c.lotto_id, colturaId: c.id, lottoNome: nomeLotto(c.lotto_id),
      });
    }
    // Raccolta
    const eta = giorniTra(c.data_impianto, oggi);
    if (info.raccolta.length && eta >= giorniPer(c.specie, c.data_impianto)[0] && eta <= giorniPer(c.specie, c.data_impianto)[1]) {
      out.push({ chiave: `${c.id}:raccolta`, tipo: 'raccolta', livello: 'info',
        titolo: `In raccolta · ${etichettaColtura(c)}`,
        testo: 'Dovrebbe essere in produzione: ricordati di segnare i kg raccolti.',
        lottoId: c.lotto_id, colturaId: c.id, lottoNome: nomeLotto(c.lotto_id) });
    } else if (info.famiglia !== 'perenni' && eta > giorniPer(c.specie, c.data_impianto)[1] + 30) {
      out.push({ chiave: `${c.id}:fine`, tipo: 'nota', livello: 'info',
        titolo: `Ancora in campo? · ${etichettaColtura(c)}`,
        testo: 'Il ciclo dovrebbe essere finito: se l\'hai tolta, segnala come finita (serve per la rotazione).',
        lottoId: c.lotto_id, colturaId: c.id, lottoNome: nomeLotto(c.lotto_id) });
    }
  }

  // 1b) Colture in programma: è ora di piantarle
  for (const c of colture.filter((x) => x.stato === 'programmata')) {
    const tra = giorniTra(oggi, c.data_impianto);
    if (tra > 10) continue;
    const fin = finestraImpianto(c.specie, c.tipo_impianto || tipoPredefinito(c.specie), meteo, c.data_impianto, oggi);
    const ln = lunaPer(c.specie, c.data_impianto < oggi ? oggi : c.data_impianto, c.tipo_impianto || tipoPredefinito(c.specie));
    const breveMeteo = fin.stato === 'ok' ? 'meteo adatto' : fin.stato === 'sposta' ? `meglio dal ${formatoData(fin.consigliata)} (${fin.motivi[0] || 'meteo'})` : fin.stato === 'aspetta' ? `meglio aspettare (${fin.motivi[0] || 'meteo'})` : '';
    const prepara = tra >= 4 ? ` Preparati: ${c.tipo_impianto === 'seme' ? 'procurati i semi' : 'ordina o compra le piantine'} e sistema il terreno.` : '';
    out.push({ chiave: `${c.id}:impianto`, tipo: 'impianto', livello: tra < 0 ? 'alta' : 'media',
      titolo: `${tra >= 4 ? (tra <= 8 ? 'Tra una settimana circa: da' : `Tra ${tra} giorni: da`) : 'Da'} ${c.tipo_impianto === 'seme' ? 'seminare' : 'piantare'} · ${etichettaColtura(c)}`,
      testo: (tra < 0 ? `Era in programma per il ${formatoData(c.data_impianto)} (${-tra} giorni fa).`
        : tra === 0 ? 'In programma per oggi.' : `In programma per il ${formatoData(c.data_impianto)} (tra ${tra} giorni).`) + prepara + (fin.stato === 'ignoto' ? '' : ' ' + fin.sintesi) + ' ' + ln.testo,
      avviso: `${tra >= 4 ? `Tra ${tra} giorni da` : 'Da'} ${c.tipo_impianto === 'seme' ? 'seminare' : 'piantare'} · ${etichettaColtura(c)}${breveMeteo ? ': ' + breveMeteo : ''} · ${ln.nome.toLowerCase()}${ln.ok ? ' ✓' : ''}`,
      lottoId: c.lotto_id, colturaId: c.id, lottoNome: nomeLotto(c.lotto_id) });
  }

  // 1c) Attività ricorrenti impostate a mano
  for (const ric of ricorrenze) {
    const s = scadenzaRicorrenza(ric, attivita, oggi);
    if (!s || s.ritardo < 0) continue;
    out.push({ chiave: `ric:${ric.id}`, tipo: ric.tipo, livello: s.ritardo > Math.max(2, ric.ogni_giorni / 2) ? 'alta' : 'media',
      titolo: `${ric.titolo}${ric.prodotto ? ' · ' + ric.prodotto : ''}`,
      testo: `${testoRicorrenza(ric)}${s.ritardo > 0 && !unaVolta(ric) ? ` (da ${s.ritardo} ${s.ritardo === 1 ? 'giorno' : 'giorni'})` : ''}`,
      lottoId: ric.lotto_id, filareId: ric.filare_id || null, colturaId: ric.coltura_id || null, ricorrenzaId: ric.id,
      nota: `${ric.titolo}${ric.prodotto ? ' · ' + ric.prodotto : ''}`, lottoNome: nomeLotto(ric.lotto_id) });
  }

  // 2) Manutenzione impianto per lotto (batteria centralina, filtro, gocciolatori)
  const mese = meseDi(oggi);
  const intervallo = mese >= 4 && mese <= 9 ? 30 : 60;
  for (const l of lotti) {
    if (l.tipo === 'oliveto') continue;   // un oliveto non ha centralina né ali gocciolanti
    if (ricorrenze.some((x) => x.tipo === 'manutenzione' && x.lotto_id === l.id && x.sostituisce !== false && inVigore(x, oggi))) continue;
    const ult = attivita.filter((a) => a.lotto_id === l.id && a.tipo === 'manutenzione')
      .reduce((m, a) => (!m || a.data > m ? a.data : m), null);
    if (!ult || giorniTra(ult, oggi) >= intervallo) {
      out.push({ chiave: `${l.id}:manutenzione`, tipo: 'manutenzione', livello: 'media',
        titolo: `Controllo impianto · ${l.nome}`,
        testo: 'Batteria della centralina, pulizia del filtro 120 mesh, gocciolatori intasati o ali bucate.' +
          (ult ? ` Ultimo controllo ${giorniTra(ult, oggi)} giorni fa.` : ''),
        lottoId: l.id, lottoNome: l.nome });
    }
  }

  // 3) Regole meteo
  if (meteo && meteo.giorni && meteo.giorni.length) out.push(...promemoriaMeteo({ lotti, attive, attivita, meteo, oggi, filari }));

  const ordine = { alta: 0, media: 1, info: 2 };
  return out.sort((a, b) => ordine[a.livello] - ordine[b.livello]);
}

// Somma un campo meteo sui giorni nell'intervallo [da, a]
function somma(meteo, campo, da, a) {
  return meteo.giorni.filter((g) => g.data >= da && g.data <= a).reduce((s, g) => s + (g[campo] || 0), 0);
}

// ---------- Quanta acqua serve a un lotto ----------
// Dipende dall'evaporazione dei giorni scorsi (et0, mm al giorno), da telo e pacciamatura
// (meno evaporazione dal terreno) e dal sistema di irrigazione (quanta acqua arriva davvero alle radici).
const RISPARMIO_TELO = { film_nero: 0.30, tessuto: 0.25, biodegradabile: 0.25 };
const RISPARMIO_PACCIAMATURA = { paglia: 0.20, erba: 0.15, compost: 0.15, cippato: 0.20 };
const RESA_IRRIGAZIONE = { goccia_centralina: 0.90, goccia_manuale: 0.85, tubo: 0.65 };
export function acquaLotto(lotto, filari = [], et0 = null) {
  const suoi = filari.filter((f) => f.lotto_id === lotto.id);
  // per ogni filare vale la sua copertura; se il filare non dice niente, vale quella del lotto
  const risparmioFilare = (f) => { const t = f.telo || lotto.telo; const p = f.pacciamatura || lotto.pacciamatura;
    const a = RISPARMIO_TELO[t] || 0; const b = RISPARMIO_PACCIAMATURA[p] || 0; return Math.min(0.4, a && b ? a + b * 0.3 : a || b); };
  const lista = suoi.length ? suoi : [{}];
  const coperti = lista.filter((f) => risparmioFilare(f) > 0).length;
  const risparmio = lista.reduce((t, f) => t + risparmioFilare(f), 0) / lista.length;
  const goccia = (lotto.irrigazione || 'goccia_centralina').startsWith('goccia');
  const sottoTelo = goccia && lista.some((f) => RISPARMIO_TELO[f.telo || lotto.telo]); // l'ala gocciolante sta sotto il telo
  const resa = (RESA_IRRIGAZIONE[lotto.irrigazione] || 0.9) + (sottoTelo ? 0.05 : 0);
  const base = et0 == null ? null : et0 * 0.9; // 0,9 = coltura in piena crescita
  const litri = base == null ? null : (base * (1 - risparmio)) / resa;
  const note = [];
  if (risparmio > 0) note.push(`${coperti === lista.length ? 'Tutti i filari hanno' : coperti + ' filari su ' + lista.length + ' hanno'} telo o pacciamatura: dal terreno evapora meno, serve circa il ${Math.round(risparmio * 100)}% di acqua in meno.`);
  else note.push('Terreno nudo, senza telo né pacciamatura: l\'acqua evapora di più. Con la paglia o il telo ne servirebbe circa il 20–30% in meno.');
  if (lotto.irrigazione === 'tubo') note.push('Bagnando a mano con la canna o l\'annaffiatoio una parte dell\'acqua si perde: ne serve circa un terzo in più che con la goccia. Bagna al piede, la mattina presto.');
  else if (lotto.irrigazione === 'goccia_manuale') note.push('Goccia con rubinetto a mano: ricordati di aprire e chiudere; meglio all\'alba.');
  else note.push('Goccia con centralina: l\'acqua arriva alle radici con poche perdite.');
  if (sottoTelo) note.push('L\'ala gocciolante sta sotto il telo: l\'acqua esce già coperta e non evapora. Controlla ogni tanto con la mano, sotto il telo, che il terreno sia umido.');
  return { litri, risparmio, resa, coperti, totale: lista.length, note,
    litriLotto: litri == null || !lotto.superficie_m2 ? null : Math.round(litri * lotto.superficie_m2 * 0.6 / 10) * 10 }; // circa il 60% del lotto è coltivato
}
export function et0Recente(meteo, oggi) {
  if (!meteo || !meteo.giorni) return null;
  const gg = meteo.giorni.filter((g) => g.data < oggi && g.data >= aggiungiGiorni(oggi, -3) && g.et0 != null);
  return gg.length ? gg.reduce((t, g) => t + g.et0, 0) / gg.length : null;
}

// ---------- Altezza delle colture a pianta cresciuta (metri), per simulare le ombre ----------
const ALTEZZE = { pomodoro: 1.8, peperone: 0.8, peperoncino: 0.8, melanzana: 1.0, patata: 0.6, zucchina: 0.6, cetriolo: 1.6, melone: 0.3, anguria: 0.3, zucca: 0.4,
  fagiolino: 0.45, fagiolo: 0.45, fava: 1.0, pisello: 0.7, aglio: 0.5, cipolla: 0.5, porro: 0.5, scalogno: 0.5, lattuga: 0.25, catalogna: 0.4, radicchio: 0.25, bietola: 0.4,
  spinacio: 0.2, rucola: 0.2, ravanello: 0.15, carota: 0.3, finocchio: 0.5, cavolfiore: 0.6, broccolo: 0.7, cavolo: 0.6, cime_di_rapa: 0.5, sedano: 0.5,
  mais: 2.0, basilico: 0.4, prezzemolo: 0.25, carciofo: 1.2, fragola: 0.2, asparago: 1.4, olivo: 0.8, sovescio: 0.6 };
const ALTEZZE_TIPO = { 'pomodoro:determinato': 0.8, 'pomodoro:ciliegino': 2.0, 'fagiolino:rampicante': 2.0, 'fagiolo:rampicante': 2.0, 'pisello:rampicante': 1.7, 'pisello:taccola': 1.7,
  'zucchina:rampicante': 1.8, 'cetriolo:corto': 0.3, 'cavolo:nero': 0.9, 'peperone:piccante': 0.6, 'fava:favino': 0.7, 'mais:popcorn': 2.0, 'zucca:ornamentale': 1.5 };
export function altezzaColtura(specie, varieta) {
  const t = riconosci(specie, varieta);
  const extra = !t && /rampicant/i.test(varieta || '') && ['fagiolino', 'fagiolo', 'pisello', 'zucchina'].includes(specie) ? 1.9 : null;
  return (t && ALTEZZE_TIPO[`${specie}:${t.id}`]) || extra || ALTEZZE[specie] || 0.4;
}

export function promemoriaMeteo({ lotti, attive, attivita, meteo, oggi, filari = [] }) {
  const out = [];
  const domani = aggiungiGiorni(oggi, 1);
  const pioggiaPrevista = somma(meteo, 'pioggia', oggi, domani);
  const probMax = Math.max(0, ...meteo.giorni.filter((g) => g.data >= oggi && g.data <= domani).map((g) => g.probPioggia || 0));
  const mese = meseDi(oggi);

  // Rame: per lotto, sulle colture sensibili
  if (mese >= 3 && mese <= 11) {
    for (const l of lotti) {
      const sensibili = attive.filter((c) => c.lotto_id === l.id && infoColtura(c.specie).rame &&
        giorniTra(c.data_impianto, oggi) >= (c.tipo_impianto === 'seme' ? 20 : 10));
      if (!sensibili.length) continue;
      const prima = []; const dopo = [];
      for (const c of sensibili) {
        const ult = ultimaAttivita(attivita, c, 'rame', c.data_impianto);
        const daUlt = ult ? giorniTra(ult, oggi) : 999;
        const inizioConto = ult ? aggiungiGiorni(ult, 1) : aggiungiGiorni(oggi, -7);
        const caduta = somma(meteo, 'pioggia', inizioConto, aggiungiGiorni(oggi, -1));
        if (pioggiaPrevista >= 5 && probMax >= 50 && daUlt >= 7) prima.push(c);
        else if (caduta >= 20 && daUlt >= 3) dopo.push({ c, caduta });
      }
      if (prima.length) out.push({ chiave: `${l.id}:rame-prima`, tipo: 'rame', livello: 'alta',
        titolo: `Acqua ramata prima della pioggia · ${l.nome}`,
        testo: `In arrivo circa ${pioggiaPrevista.toFixed(0)} mm. Trattamento preventivo a foglie asciutte su: ${prima.map(etichettaColtura).join(', ')}.`,
        lottoId: l.id, lottoNome: l.nome });
      if (dopo.length) out.push({ chiave: `${l.id}:rame-dopo`, tipo: 'rame', livello: 'alta',
        titolo: `Ripetere l'acqua ramata · ${l.nome}`,
        testo: `Dall'ultimo trattamento sono caduti circa ${Math.max(...dopo.map((d) => d.caduta)).toFixed(0)} mm: il rame è dilavato. Ripetere appena le foglie sono asciutte su: ${dopo.map((d) => etichettaColtura(d.c)).join(', ')}.`,
        lottoId: l.id, lottoNome: l.nome });
    }
  }
  // Acqua: per lotto, secondo telo, pacciamatura e sistema di irrigazione
  const et0 = et0Recente(meteo, oggi);
  const pioggiaInArrivo = somma(meteo, 'pioggia', oggi, domani);
  if (et0 != null && et0 >= 3 && pioggiaInArrivo < 8) {
    for (const l of lotti) {
      if (!attive.some((c) => c.lotto_id === l.id)) continue;
      const a = acquaLotto(l, filari, et0);
      out.push({ chiave: `${l.id}:acqua`, tipo: 'irrigazione', livello: et0 >= 5 ? 'media' : 'info',
        titolo: `Acqua · ${l.nome}: circa ${a.litri.toFixed(1).replace('.', ',')} litri per m² al giorno`,
        testo: `${a.note.join(' ')}${a.litriLotto ? ` Per tutto il lotto sono circa ${a.litriLotto} litri al giorno.` : ''}`,
        lottoId: l.id, lottoNome: l.nome });
    }
  }
  out.push(...avvisiMeteo(meteo, oggi, attive));
  return out;
}

const DIREZIONI = ['tramontana (N)', 'grecale (NE)', 'levante (E)', 'scirocco (SE)', 'ostro (S)', 'libeccio (SO)', 'ponente (O)', 'maestrale (NO)'];
export function nomeVento(gradi) {
  if (gradi == null) return '';
  return DIREZIONI[Math.round(((gradi % 360) + 360) % 360 / 45) % 8];
}

// Avvisi generali (valgono per tutto il terreno)
export function avvisiMeteo(meteo, oggi, attive = []) {
  const out = [];
  const tra = (n) => aggiungiGiorni(oggi, n);
  const prossimi = meteo.giorni.filter((g) => g.data >= oggi && g.data <= tra(2));
  const passati3 = somma(meteo, 'pioggia', tra(-3), tra(-1));
  const pioggia2 = somma(meteo, 'pioggia', oggi, tra(1));

  // quali colture in campo vogliono più acqua e quali meno (dipende anche dal tipo di varietà)
  const perAcqua = { alta: new Set(), bassa: new Set() };
  for (const c of attive) { const b = bisognoAcqua(c.specie, c.varieta); if (perAcqua[b.livello]) perAcqua[b.livello].add(etichettaColtura(c)); }
  const elenco = (set) => [...set].slice(0, 5).join(', ') + (set.size > 5 ? ' e altre' : '');
  const chiAcqua = (perAcqua.alta.size ? ` Più acqua a: ${elenco(perAcqua.alta)}.` : '') + (perAcqua.bassa.size ? ` Meno a: ${elenco(perAcqua.bassa)}.` : '');
  const tmax = Math.max(-99, ...prossimi.map((g) => g.tmax ?? -99));
  if (tmax >= 33) out.push({ chiave: 'meteo:caldo', tipo: 'irrigazione', livello: 'alta',
    titolo: `Caldo forte: fino a ${tmax.toFixed(0)} °C`,
    testo: 'Irrigare all\'alba, eventualmente con due turni brevi (terreno sabbioso). Rete ombreggiante su insalate e piantine giovani. Raccogliere nelle ore fresche.' + chiAcqua });

  const tmin = Math.min(99, ...prossimi.map((g) => g.tmin ?? 99));
  if (tmin <= 2) out.push({ chiave: 'meteo:gelo', tipo: 'nota', livello: 'alta',
    titolo: `Rischio gelata: minime fino a ${tmin.toFixed(0)} °C`,
    testo: 'Coprire le colture delicate con tessuto non tessuto la sera. Non irrigare nel pomeriggio.' });

  const raff = prossimi.reduce((m, g) => ((g.raffiche || 0) > (m?.raffiche || 0) ? g : m), null);
  if (raff && raff.raffiche >= 50) out.push({ chiave: 'meteo:vento', tipo: 'legatura', livello: 'alta',
    titolo: `Vento forte: raffiche fino a ${raff.raffiche.toFixed(0)} km/h${raff.direzione != null ? ' da ' + nomeVento(raff.direzione) : ''}`,
    testo: 'Controllare tutori e legature (soprattutto la prima pianta di ogni fila verso il cancello), picchetti del telo e frangivento.' });

  if (passati3 >= 10) out.push({ chiave: 'meteo:bagnato', tipo: 'sarchiatura', livello: 'info',
    titolo: `Terreno bagnato: ${passati3.toFixed(0)} mm negli ultimi 3 giorni`,
    testo: 'Aspettare 3–5 giorni asciutti prima di lavorare con la motozappa: fare la prova del pugno.' });

  // Bilancio idrico
  const et0 = somma(meteo, 'et0', tra(-3), tra(-1)) / 3;
  if (pioggia2 >= 8) out.push({ chiave: 'meteo:sospendi', tipo: 'irrigazione', livello: 'media',
    titolo: `Pioggia in arrivo: circa ${pioggia2.toFixed(0)} mm`,
    testo: 'Si può sospendere l\'irrigazione dalla centralina per un giorno o due.' });
  else if (et0 >= 4) out.push({ chiave: 'meteo:acqua', tipo: 'irrigazione', livello: 'media',
    titolo: `Evaporazione alta: circa ${et0.toFixed(1)} mm al giorno`,
    testo: `Le colture in piena crescita consumano circa ${et0.toFixed(1)} litri per m² al giorno (circa ${Math.round(et0 * 100)} litri ogni 100 m² coltivati). Controllare che la centralina dia abbastanza acqua, all'alba.${chiAcqua}` });
  return out;
}

// =====================================================================
//  Calendario: scadenze dei prossimi giorni
// =====================================================================
export function prossimeScadenze({ colture = [], attivita = [], oggi = isoOggi(), giorni = 30, ricorrenze = [], filari = [] }) {
  const limite = aggiungiGiorni(oggi, giorni);
  const out = []; const metaDi = metaDa(filari);
  out.push(...eventiRicorrenze(ricorrenze, attivita, oggi, limite));
  for (const c of colture.filter((x) => x.stato === 'programmata')) {
    if (c.data_impianto >= oggi && c.data_impianto <= limite) out.push({ data: c.data_impianto, tipo: 'impianto',
      testo: c.tipo_impianto === 'seme' ? 'Semina in programma' : 'Trapianto in programma', coltura: c, etichetta: etichettaColtura(c) });
  }
  for (const c of colture.filter((x) => x.stato === 'attiva')) {
    const info = infoColtura(c.specie);
    for (const r of info.regole) {
      if (sostituita(c, r.tipo, ricorrenze, metaDi, oggi)) continue;
      const s = prossimaScadenza(r, c, attivita, oggi);
      if (!s) continue;
      let d = s.data < oggi ? oggi : s.data;
      const fine = r.a != null ? aggiungiGiorni(c.data_impianto, r.a) : limite;
      let n = 0;
      while (d <= limite && d <= fine && n < 20) {
        if (!mesiDi(r, c) || mesiDi(r, c).includes(meseDi(d))) out.push({ data: d, tipo: r.tipo, testo: r.testo, coltura: c, etichetta: etichettaColtura(c) });
        d = aggiungiGiorni(d, r.ogni); n++;
      }
    }
    const inizioRacc = aggiungiGiorni(c.data_impianto, giorniPer(c.specie, c.data_impianto)[0]);
    if (info.raccolta.length && inizioRacc > oggi && inizioRacc <= limite) {
      out.push({ data: inizioRacc, tipo: 'raccolta', testo: 'Inizio raccolta previsto', coltura: c, etichetta: etichettaColtura(c) });
    }
  }
  return out.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
}

// =====================================================================
//  Calendario della stagione: tutti i lavori previsti, anche per le colture in programma
// =====================================================================
function eventiRicorrenze(ricorrenze, attivita, oggi, limite) {
  const out = [];
  for (const ric of ricorrenze) {
    const s = scadenzaRicorrenza(ric, attivita, oggi); if (!s) continue;
    let d = s.data < oggi ? oggi : s.data; let n = 0;
    while (d <= limite && (!ric.al || d <= ric.al) && n < 400) {
      out.push({ data: d, tipo: ric.tipo, testo: testoRicorrenza(ric), coltura: null, ricorrenza: ric,
        etichetta: `${ric.titolo}${ric.prodotto ? ' (' + ric.prodotto + ')' : ''}`, previsto: false });
      d = aggiungiGiorni(d, ric.ogni_giorni); n++;
    }
  }
  return out;
}
export function calendario({ colture = [], attivita = [], oggi = isoOggi(), giorni = 365, ricorrenze = [], filari = [] }) {
  const limite = aggiungiGiorni(oggi, giorni); const out = []; const metaDi = metaDa(filari);
  out.push(...eventiRicorrenze(ricorrenze, attivita, oggi, limite));
  const metti = (data, tipo, testo, c, previsto) => out.push({ data, tipo, testo, coltura: c, etichetta: etichettaColtura(c), previsto });
  for (const c of colture) {
    if (c.stato === 'finita') continue;
    const info = infoColtura(c.specie); const prog = c.stato === 'programmata';
    if (prog) {
      if (c.data_impianto > limite) continue;
      metti(c.data_impianto < oggi ? oggi : c.data_impianto, 'impianto', c.tipo_impianto === 'seme' ? 'Semina' : 'Trapianto', c, true);
    }
    for (const r of info.regole) {
      if (!regolaApplicabile(r, c)) continue;
      const fine = r.a != null ? aggiungiGiorni(c.data_impianto, r.a) : limite;
      let d;
      if (prog) d = aggiungiGiorni(c.data_impianto, r.da);
      else { const s = prossimaScadenza(r, c, attivita, oggi); if (!s) continue; d = s.data < oggi ? oggi : s.data; }
      let n = 0;
      while (d <= limite && d <= fine && n < 80) {
        // lavoro di stagione caduto fuori dai suoi mesi: si passa al primo giorno del prossimo mese adatto, invece di saltarlo
        const mesi = mesiDi(r, c);
        if (mesi && !mesi.includes(meseDi(d))) { let t = 0; while (!mesi.includes(meseDi(d)) && t < 370) { d = aggiungiGiorni(d, 1); t++; } n++; continue; }
        if (d >= oggi && !sostituita(c, r.tipo, ricorrenze, metaDi, d)) metti(d, r.tipo, r.testo, c, prog); d = aggiungiGiorni(d, r.ogni); n++; }
    }
    if (info.raccolta.length) {
      const ir = aggiungiGiorni(c.data_impianto, giorniPer(c.specie, c.data_impianto)[0]);
      if (ir > oggi && ir <= limite) metti(ir, 'raccolta', 'Inizio raccolta previsto', c, prog);
      else if (ir <= oggi && info.famiglia === 'perenni' && info.raccolta.length < 12) {   // piante che restano anni: la raccolta torna ogni stagione
        const tl = c.specie === 'olivo' ? (TEMPI_LOCALI.get(c.lotto_id) || TEMPI_OLIVO_BASE) : null;
        if (tl && /^\d\d-\d\d$/.test(tl.raccolta || '')) { let dd = `${oggi.slice(0, 4)}-${tl.raccolta}`; if (dd <= oggi) dd = `${Number(oggi.slice(0, 4)) + 1}-${tl.raccolta}`; if (dd <= limite) metti(dd, 'raccolta', 'Inizio della raccolta di quest\'anno', c, prog); }
        else for (let k = 0; k < 13; k++) { const dd = new Date(Date.UTC(Number(oggi.slice(0, 4)), Number(oggi.slice(5, 7)) - 1 + k, 1)).toISOString().slice(0, 10); const m = meseDi(dd);
          if (dd > oggi && dd <= limite && info.raccolta.includes(m) && !info.raccolta.includes(m === 1 ? 12 : m - 1)) { metti(dd, 'raccolta', 'Inizio della raccolta di quest\'anno', c, prog); break; } }
      }
    }
  }
  return out.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
}
export function lunedi(iso) { const g = (new Date(iso + 'T12:00:00Z').getUTCDay() + 6) % 7; return aggiungiGiorni(iso, -g); }
// Raggruppa per settimana e per tipo di lavoro: [{settimana, voci:[{tipo, prima, colture:[...], testi:[...], volte}]}]
export function perSettimana(eventi) {
  const sett = new Map();
  for (const e of eventi) {
    const l = lunedi(e.data); if (!sett.has(l)) sett.set(l, new Map());
    const m = sett.get(l); if (!m.has(e.tipo)) m.set(e.tipo, { tipo: e.tipo, prima: e.data, colture: new Set(), specie: new Set(), testi: new Set(), volte: 0, giorni: new Map() });
    const v = m.get(e.tipo); v.colture.add(e.etichetta); if (e.coltura && e.coltura.specie) v.specie.add(e.coltura.specie); v.testi.add(e.testo); v.volte++; v.giorni.set(e.data, (v.giorni.get(e.data) || 0) + 1); if (e.data < v.prima) v.prima = e.data;
  }
  const ordine = ['impianto', 'raccolta', 'potatura', 'legatura', 'concimazione', 'sarchiatura', 'irrigazione'];
  return [...sett.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([settimana, m]) => ({ settimana,
    voci: [...m.values()].map((v) => ({ ...v, colture: [...v.colture], specie: [...v.specie], testi: [...v.testi], giorni: [...v.giorni.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)) }))
      .sort((a, b) => (ordine.indexOf(a.tipo) + 99) % 99 - (ordine.indexOf(b.tipo) + 99) % 99) }));
}

// Cosa si semina / trapianta / raccoglie in un mese
export function lavoriDelMese(mese) {
  const res = { semina: [], trapianto: [], raccolta: [] };
  for (const [k, c] of Object.entries(COLTURE)) {
    for (const t of ['semina', 'trapianto', 'raccolta']) if (c[t].includes(mese)) res[t].push({ specie: k, ...c });
  }
  return res;
}

// =====================================================================
//  Controlli quando si aggiunge una coltura
// =====================================================================
export function avvisiNuovaColtura({ specie, data, tipoImpianto, filareId, colture = [] }) {
  const avvisi = [];
  const info = infoColtura(specie);
  const mese = meseDi(data);
  const periodo = tipoImpianto === 'seme' ? info.semina : info.trapianto;
  if (COLTURE[specie] && periodo.length && !periodo.includes(mese)) {
    const nomiMesi = periodo.map((m) => MESI[m - 1]).join(', ');
    avvisi.push(`Fuori periodo: ${tipoImpianto === 'seme' ? 'la semina' : 'il trapianto'} consigliato è in ${nomiMesi}.`);
  }
  if (tipoImpianto !== 'seme' && mese === 6 && ESTIVE.has(specie)) avvisi.push('Trapianto a giugno: va bene, ma ombreggia e bagna bene nei primi giorni se fa molto caldo.');
  const fam = FAMIGLIE[info.famiglia];
  if (fam && fam.anniRotazione > 0 && filareId) {
    const giorni = fam.anniRotazione * 365 + 90; // un anno (o tre) più il margine della stagione
    const precedenti = colture.filter((c) => c.filare_id === filareId && c.specie !== undefined &&
      infoColtura(c.specie).famiglia === info.famiglia && c.data_impianto < data && giorniTra(c.data_impianto, data) <= giorni &&
      giorniTra(c.data_impianto, data) > 120); // stagione precedente, non le piantine della stessa stagione
    if (precedenti.length) {
      const p = precedenti[0];
      avvisi.push(`Rotazione: in questo filare c'era già ${infoColtura(p.specie).nome.toLowerCase()} (${fam.nome.toLowerCase()}) dal ${formatoData(p.data_impianto)}. ` +
        (info.famiglia === 'alliacee' ? 'Aglio e cipolle non tornano nello stesso punto per 3 anni.' : 'Meglio una famiglia diversa.'));
    }
  }
  return avvisi;
}

export const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export function formatoData(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MESI[m - 1].slice(0, 3)} ${y}`;
}

// ---------------------------------------------------------------------
// PIANO AUTOMATICO: l'ortolano sceglie gli ortaggi, il sito li dispone
// ---------------------------------------------------------------------
const LARGHE = new Set(['zucchina', 'melone', 'anguria', 'zucca']); // si allargano: meglio un filare libero accanto
// Distanza tra le file in cm, dalle schede Orto Mio (dove danno un intervallo, il valore di mezzo o il più comune)
export const FILE_CM = { pomodoro: 100, peperone: 100, peperoncino: 100, melanzana: 100, zucchina: 120, cetriolo: 100, melone: 150, anguria: 200, zucca: 200,
  lattuga: 40, cavolfiore: 60, broccolo: 50, cavolo: 60, finocchio: 50, sedano: 45, cipolla: 30, porro: 40, scalogno: 30, aglio: 30, bietola: 40, radicchio: 40, catalogna: 40,
  fragola: 100, basilico: 30, prezzemolo: 25, carciofo: 120, asparago: 100, olivo: 600, cime_di_rapa: 50, spinacio: 25, rucola: 15, mais: 50, carota: 25, fava: 45, aromatiche: 60, fagiolino: 50, fagiolo: 50, pisello: 50 };
export function coltureDiMeta(meta, oggi = isoOggi()) {
  return Object.keys(COLTURE).filter((k) => !NON_SUGGERITE.has(k) && k !== 'sovescio' && (meta === 'estiva' ? ESTIVE.has(k) : !ESTIVE.has(k)))
    .map((k) => ({ specie: k, data: prossimaData(k, tipoPredefinito(k), oggi) })).sort((a, b) => a.data.localeCompare(b.data) || a.specie.localeCompare(b.specie));
}
// "entro fine maggio": l'ultimo mese buono del periodo in cui cade la data
export function entroQuando(specie, tipo, data) {
  const c = COLTURE[specie]; if (!c) return '';
  let lista = tipo === 'seme' ? c.semina : c.trapianto; if (!lista.length) lista = c.trapianto.length ? c.trapianto : c.semina;
  let m = meseDi(data); if (!lista.includes(m)) return '';
  for (let k = 0; k < 11 && lista.includes((m % 12) + 1); k++) m = (m % 12) + 1;
  return `entro fine ${MESI[m - 1]}`;
}
/**
 * Dispone gli ortaggi scelti nei filari vuoti di una metà.
 * Regole: le colture alte verso il muro (zone consigliate per sole e ombra), distanza sulla fila secondo il tipo,
 * un filare libero accanto a quelle che si allargano, prima data utile per ognuna.
 * @param filari [{id, nome, nFori, passo_cm}] dal muro verso la rete, solo quelli vuoti
 * @param scelte [{specie, varieta|null, tipo}]
 * @returns {{righe: Array, liberi: Array, note: string[]}}
 */
export function pianoAutomatico({ filari = [], meta, scelte = [], colture = [], oggi = isoOggi(), interfila = 0, riempi = false }) {
  const n = filari.length; const note = []; const righe = []; const liberi = [];
  if (!n || !scelte.length) return { righe, liberi, note };
  const voci = scelte.map((s, ordine) => { const z = zonaConsigliata(s.specie, meta); const t = riconosci(s.specie, s.varieta);
    const tipo = s.tipo || tipoPredefinito(s.specie);
    return { ...s, tipo, ordine, quanti: Number(s.quanti) > 0 ? Math.floor(Number(s.quanti)) : 0, centro: (z.da + z.a) / 2, motivo: z.motivo, h: altezzaColtura(s.specie, s.varieta), suMisura: Number(s.dist) > 0, dist: (Number(s.dist) > 0 && Math.round(Number(s.dist))) || (t && t.dist) || DISTANZE[s.specie] || 30,
      larga: LARGHE.has(s.specie), file: (Number(s.file) > 0 && Math.round(Number(s.file))) || FILE_CM[s.specie] || 0, data: prossimaData(s.specie, tipo, oggi) }; })
    .sort((a, b) => (a.centro - b.centro) || (b.h - a.h) || (a.ordine - b.ordine));
  const metti = (f, v, da, a) => { const passo = f.passo_cm || 50; const ogni = Math.max(1, Math.round(v.dist / passo)); const fori = [];
    for (let i = da; i <= a; i += ogni) fori.push(i);
    if (!fori.length) return;
    const rot = avvisiNuovaColtura({ specie: v.specie, data: v.data, tipoImpianto: v.tipo, filareId: f.id, colture }).filter((x) => x.startsWith('Rotazione'));
    rot.forEach((x) => note.push(`${f.nome}: ${x}`));
    righe.push({ filareId: f.id, filare: f.nome, specie: v.specie, varieta: v.varieta || null, tipo: v.tipo, data: v.data, fori, ogni, dist: v.dist, suMisura: !!v.suMisura,
      perForo: Math.max(1, Math.round((passo / v.dist) * 2) / 2), motivo: v.motivo, altezza: v.h }); };
  if (voci.length > n) { // più ortaggi che filari: ogni filare si divide a tratti
    note.push(`Hai scelto ${voci.length} ortaggi per ${n} filari liberi: alcuni filari sono divisi a tratti.`);
    voci.filter((v) => v.file && interfila && v.file * 0.8 > interfila).forEach((v) => note.push(`${infoColtura(v.specie).nome}: vorrebbe circa ${v.file} cm tra le file, qui i filari sono a ${interfila} cm e sono tutti occupati.`));
    filari.forEach((f, k) => { const gruppo = voci.filter((_, i) => Math.floor((i * n) / voci.length) === k); const N = f.nFori;
      gruppo.forEach((v, j) => metti(f, v, Math.floor((j * N) / gruppo.length) + 1, Math.floor(((j + 1) * N) / gruppo.length))); });
    return { righe, liberi, note };
  }
  // Distanza tra le file: se i filari sono più vicini di quanto serve alla coltura, accanto a ogni suo filare ne restano liberi uno o più
  const servirebbe = voci.map((v) => (v.file && interfila ? Math.max(0, Math.ceil((v.file * 0.8) / interfila) - 1) : (v.larga ? 1 : 0)));
  const salta = riempi ? voci.map(() => 0) : servirebbe;
  if (riempi) { const detti = new Set(); voci.forEach((v, i) => { if (servirebbe[i] > 0 && !detti.has(v.specie)) { detti.add(v.specie);
    note.push(`${infoColtura(v.specie).nome}: più stretta del consigliato, ${interfila || '?'} cm tra le file invece di circa ${v.file || '150'}. Hai scelto di riempire tutti i filari.`); } }); }
  const perche = (v, quantiLiberi) => (v.file && interfila
    ? `Lasciato libero: ${infoColtura(v.specie).nome.toLowerCase()} vuole circa ${v.file} cm tra le file e qui i filari sono a ${interfila} cm. Così ne ha ${interfila * (quantiLiberi + 2)}.`
    : `Lasciato libero: ${infoColtura(v.specie).nome.toLowerCase()} si allarga e ha bisogno di spazio.`);
  // quanti filari costa mettere una fila in più di quella coltura (l'ultima del piano non ha bisogno del vuoto dopo)
  const quanti = voci.map(() => 1);
  // tra un ortaggio e il successivo conta chi dei due vuole più spazio
  const traDue = voci.map((_, i) => (i === voci.length - 1 ? 0 : Math.max(salta[i], salta[i + 1])));
  const chi = voci.map((v, i) => (i < voci.length - 1 && salta[i + 1] > salta[i] ? voci[i + 1] : v));
  const vuoti = traDue.slice();
  let usati = voci.length + vuoti.reduce((t, x) => t + x, 0);
  // non ci sta tutto: tolgo i vuoti partendo da chi ne ha più bisogno per ultimo, e lo dico
  if (usati > n) {
    const ordine = voci.map((v, i) => i).sort((x, y) => (voci[x].file || 0) - (voci[y].file || 0));
    for (const i of ordine) { while (usati > n && vuoti[i] > 0) { vuoti[i]--; usati--; } }
    const detti = new Set();
    voci.forEach((_, i) => { const v = chi[i]; if (v.file && interfila && vuoti[i] < traDue[i] && !detti.has(v.specie)) { detti.add(v.specie);
      note.push(`${infoColtura(v.specie).nome}: vorrebbe circa ${v.file} cm tra le file, ma con tutti gli ortaggi scelti resta a ${interfila * (vuoti[i] + 1)} cm. Togli un ortaggio o lascia tu un filare libero accanto.`); } });
  }
  // quante piante (o semi) stanno in un filare di quella coltura
  const capienza = (f, v) => { const passo = f.passo_cm || 50; const ogni = Math.max(1, Math.round(v.dist / passo)); const pf = Math.max(1, Math.round((passo / v.dist) * 2) / 2); return { ogni, pf, piante: Math.round(Math.ceil(f.nFori / ogni) * pf) }; };
  // chi ha detto quanti semi o piantine ha: gli servono tanti filari quanti ne riempie, non di più
  const serve = voci.map((v) => (v.quanti ? Math.max(1, Math.ceil(v.quanti / capienza(filari[0], v).piante)) : 0));
  let fermo = 0; const conQuanti = voci.map((v, i) => i).filter((i) => serve[i] > 1);
  for (let j = 0; conQuanti.length && usati < n && fermo < conQuanti.length; j = (j + 1) % conQuanti.length) {
    const i = conQuanti[j]; const costo = 1 + salta[i];
    if (quanti[i] < serve[i] && usati + costo <= n) { quanti[i]++; vuoti[i] += salta[i]; usati += costo; fermo = 0; } else fermo++;
  }
  // filari avanzati: una fila in più a turno, con i suoi vuoti, finché ci sta (solo per chi non ha detto quanti ne ha)
  fermo = 0;
  for (let i = 0; usati < n && fermo < voci.length; i = (i + 1) % voci.length) {
    const costo = 1 + salta[i];
    if (!voci[i].quanti && usati + costo <= n) { quanti[i]++; vuoti[i] += salta[i]; usati += costo; fermo = 0; } else fermo++;
  }
  const conta = [];
  let k = 0;
  voci.forEach((v, i) => {
    const liberiPerFila = quanti[i] > 1 ? salta[i] : 0; let daLasciare = vuoti[i]; let resto = v.quanti || Infinity; let messi = 0; let file = 0;
    const chiudi = () => { if (!v.quanti) return; const nome = infoColtura(v.specie).nome + (v.varieta ? ' ' + v.varieta : ''); const cosa = v.tipo === 'seme' ? 'semi' : 'piantine'; const avanzano = Math.max(0, v.quanti - messi);
      conta.push({ specie: v.specie, varieta: v.varieta || null, tipo: v.tipo, quanti: v.quanti, messi, avanzano, file });
      const tuoi = v.tipo === 'seme' ? 'tuoi' : 'tue';
      note.push(avanzano > 0 ? `${nome}: ${v.tipo === 'seme' ? 'dei tuoi' : 'delle tue'} ${v.quanti} ${cosa} ne ho ${v.tipo === 'seme' ? 'messi' : 'messe'} ${messi} in ${file} ${file === 1 ? 'filare' : 'filari'}; ne avanzano ${avanzano}, non ci sono altri filari liberi.`
        : `${nome}: ho usato ${v.tipo === 'seme' ? 'i' : 'le'} ${tuoi} ${v.quanti} ${cosa}, in ${file} ${file === 1 ? 'filare' : 'filari'}.`); };
    for (let q = 0; q < quanti[i]; q++) {
      const f = filari[k++]; if (!f) { chiudi(); return; }
      if (resto <= 0) { k--; break; }
      const c = capienza(f, v);
      if (resto < c.piante) { const fori = Math.ceil(resto / c.pf); metti(f, v, 1, Math.min(f.nFori, (fori - 1) * c.ogni + 1)); messi += resto; resto = 0; } else { metti(f, v, 1, f.nFori); messi += c.piante; resto -= c.piante; }
      file++;
      const ora = q < quanti[i] - 1 ? Math.min(liberiPerFila, daLasciare) : daLasciare;   // tra le sue file, e in fondo quello che resta
      const proprietario = q < quanti[i] - 1 ? v : chi[i];
      for (let z = 0; z < ora && filari[k]; z++) { const fl = filari[k++]; liberi.push({ filareId: fl.id, filare: fl.nome, perche: perche(proprietario, ora - 1), per: proprietario.specie, data: proprietario.data }); }
      daLasciare -= ora;
    }
    chiudi();
  });
  const finiti = voci.some((v) => v.quanti);
  while (k < n) { const fl = filari[k++]; liberi.push({ filareId: fl.id, filare: fl.nome, perche: finiti ? 'Rimasto libero: i semi e le piantine che hai sono finiti.' : 'Rimasto libero: non c\'era spazio per un\'altra fila con le distanze giuste.' }); }
  if (righe.some((r) => ['crescente', 'calante'].includes(lunaGiusta(r.specie, r.tipo)))) note.push('Le date tengono conto anche della luna: dove serve ho scelto il primo giorno della fase indicata dal calendario lunare. Meteo e temperature li ricontrollo io giorno per giorno.');
  return { righe, liberi, note, conta };
}

/**
 * Cosa dice il meteo per un oliveto nei prossimi giorni. Sono regole pratiche da manuale, da prendere come stime.
 * @returns {Array<{icona, titolo, testo, livello:'alta'|'media'|'bassa'}>}
 */
export function consigliOliveto(meteo, oggi = isoOggi(), tempi = TEMPI_OLIVO_BASE, giovani = false) {
  const T = { ...TEMPI_OLIVO_BASE, ...(tempi || {}) }; const mR = Number(String(T.raccolta).slice(0, 2)) || 10; const mesiRacc = [mR, mR % 12 + 1, (mR + 1) % 12 + 1];
  const out = []; if (!meteo || !meteo.giorni || !meteo.giorni.length) return out;
  const fut = meteo.giorni.filter((g) => g.data >= oggi).slice(0, 6); const pas = meteo.giorni.filter((g) => g.data < oggi).slice(-7);
  if (!fut.length) return out;
  const mese = meseDi(oggi); const tmin = Math.min(...fut.map((g) => g.tmin ?? 99)); const tmax = Math.max(...fut.map((g) => g.tmax ?? -99));
  const pioggia = fut.reduce((t, g) => t + (g.pioggia || 0), 0); const raff = Math.max(...fut.map((g) => g.raffiche || 0)); const caduta = pas.reduce((t, g) => t + (g.pioggia || 0), 0);
  // primo periodo di due giorni asciutti e senza vento forte
  const asciutto = (() => { for (let i = 0; i + 1 < fut.length; i++) if ((fut[i].pioggia || 0) < 1 && (fut[i + 1].pioggia || 0) < 1 && (fut[i].raffiche || 0) < 40) return fut[i].data; return null; })();
  const metti = (icona, titolo, testo, livello = 'media') => out.push({ icona, titolo, testo, livello });
  if (tmin <= -7) metti('🥶', `Gelo forte: minima ${tmin.toFixed(0)} °C`, 'Sotto i −7 °C l\'olivo può avere danni a rami e corteccia. Alle piante giovani conviene fasciare il tronco con tessuto non tessuto.', 'alta');
  else if (giovani && tmin <= -4) metti('🥶', `Gelo sugli olivi giovani: minima ${tmin.toFixed(0)} °C`, 'Le piante appena messe soffrono già a queste temperature. Fascia i tronchi con tessuto non tessuto, cominciando dalle piante più in basso dove l\'aria fredda ristagna, e metti paglia o foglie al piede.', 'alta');
  else if (tmin <= -2) metti('❄️', `Gelate: minima ${tmin.toFixed(0)} °C`, 'Le piante adulte reggono. Per quelle messe da uno o due anni, pacciama il piede e non potare finché gela.', 'media');
  if (raff >= 60) metti('💨', `Vento forte: raffiche a ${raff.toFixed(0)} km/h`, 'Controlla tutori e legacci delle piante giovani. Se ci sono reti di raccolta stese, fissale o toglile.', 'alta');
  if (giovani && T.potatura.includes(mese)) metti('✂️', 'Giro dopo le gelate', 'Olivi giovani: niente potatura vera. Quando non gela più, togli solo rametti secchi o bruciati dal freddo e i polloni alla base.', 'bassa');
  else if (T.potatura.includes(mese)) metti('✂️', 'Potatura', tmin > 0 && asciutto ? `Si può potare: niente gelo in arrivo, e dal ${formatoData(asciutto)} ci sono giorni asciutti.` : `Meglio aspettare a potare: ${tmin <= 0 ? 'è ancora previsto gelo' : 'è prevista pioggia, e i tagli bagnati si ammalano'}.`, 'media');
  if (T.rame.includes(mese)) metti('🛡️', 'Trattamento con il rame', asciutto ? `Giorno adatto dal ${formatoData(asciutto)}: servono almeno due giorni senza pioggia dopo il trattamento. Dosi e intervalli: quelli dell'etichetta.` : 'In questi giorni piove: il rame verrebbe lavato via. Aspetta una finestra asciutta.', 'media');
  if (!giovani && [5, 6].includes(mese)) { const guai = [raff >= 50 ? 'vento forte' : '', pioggia >= 20 ? 'piogge insistenti' : '', tmax >= 32 ? `caldo fino a ${tmax.toFixed(0)} °C` : ''].filter(Boolean);
    metti('🌼', 'Fioritura', guai.length ? `In arrivo ${guai.join(' e ')}: possono far cadere fiori e ridurre le olive che legano. Non c'è molto da fare, ma evita trattamenti e lavori sulla chioma.` : 'Tempo buono per la fioritura: niente vento forte, piogge lunghe o caldo eccessivo.', guai.length ? 'media' : 'bassa'); }
  if ([6, 7, 8].includes(mese) && tmax >= 30 && pioggia < 5 && caduta < 5) metti('💧', 'Caldo e niente pioggia', giovani ? 'Gli olivi giovani vanno bagnati adesso: 10–20 litri a pianta, e ripeti dopo 7–10 giorni se continua così.' : 'Le piante adulte resistono. Quelle messe da meno di tre anni vanno bagnate: 20–30 litri a pianta ogni 7–10 giorni.', 'media');
  if (!giovani && [...T.trattamento, 10].includes(mese)) { const medie = fut.map((g) => ((g.tmin ?? 20) + (g.tmax ?? 30)) / 2); const media = medie.reduce((a, b) => a + b, 0) / medie.length;
    if (tmax >= 34) metti('🪰', 'Mosca dell\'olivo: il caldo la frena', `Con massime sui ${tmax.toFixed(0)} °C la mosca depone poco. Tieni comunque le trappole e guarda le olive una volta a settimana.`, 'bassa');
    else if (media >= 20 && media <= 30) metti('🪰', 'Mosca dell\'olivo: tempo favorevole', `Temperature miti (media sui ${media.toFixed(0)} °C)${pioggia >= 5 || caduta >= 5 ? ' e umidità' : ''}: sono le condizioni che preferisce. Controlla trappole e olive: se trovi molte punture, valuta di anticipare la raccolta.`, 'alta'); }
  if (!giovani && mesiRacc.includes(mese)) metti('🫒', 'Raccolta', asciutto ? `Giorni buoni per raccogliere dal ${formatoData(asciutto)}: asciutto e senza vento forte. Olive bagnate fermentano in fretta: portale al frantoio entro uno o due giorni.` : 'Giorni di pioggia o vento: meglio non raccogliere olive bagnate. Ricontrollo ogni giorno.', 'media');
  if ([3, 4, 10, 11].includes(mese) && pioggia + caduta >= 30 && tmax >= 12 && tmax <= 24) metti('🍂', 'Umido e mite: occhio di pavone', 'Piogge frequenti con temperature miti favoriscono le macchie tonde sulle foglie. Se ne vedi tante, il rame va dato alla prima finestra asciutta.', 'media');
  if (!out.length) metti('✅', 'Nessun lavoro urgente', `Nei prossimi giorni: minime ${tmin.toFixed(0)} °C, massime ${tmax.toFixed(0)} °C, pioggia ${pioggia.toFixed(0)} mm. Per l'oliveto non c'è niente da segnalare.`, 'bassa');
  return out;
}

// Un detto contadino per ogni mese: proverbi della tradizione italiana, da prendere con il sorriso
export const DETTI = [
  'Sotto la neve pane, sotto l\'acqua fame.',
  'Se piove per la Candelora, dell\'inverno siamo fora.',
  'Marzo pazzerello, guarda il sole e prendi l\'ombrello.',
  'Aprile, ogni goccia un barile.',
  'Maggio asciutto, grano per tutto.',
  'Giugno, la falce in pugno.',
  'Luglio dal gran caldo, bevi bene e batti saldo.',
  'Agosto ci matura il grano e il mosto.',
  'Settembre, l\'uva è fatta e il fico pende.',
  'Ottobre piovoso, campo prosperoso.',
  'Per San Martino ogni mosto diventa vino.',
  'Dicembre nevoso, anno fruttuoso.',
];
export const dettoDelMese = (iso) => DETTI[Number(iso.slice(5, 7)) - 1];

// ---------------------------------------------------------------------
// LA LUNA (tradizione contadina: non ci sono prove che cambi il raccolto, ma molti ortolani la seguono)
// ---------------------------------------------------------------------
const MESE_LUNARE = 29.530588853;
const LUNA_NUOVA_RIF = Date.UTC(2000, 0, 6, 18, 14);   // una luna nuova nota
/** Fase della luna a mezzogiorno di quel giorno. @returns {{eta:number, crescente:boolean, nome:string, icona:string, finoA:string}} */
export function luna(dataIso) {
  const eta = (d) => { const g = (Date.parse(d + 'T12:00:00Z') - LUNA_NUOVA_RIF) / 86400000; return ((g % MESE_LUNARE) + MESE_LUNARE) % MESE_LUNARE; };
  const e = eta(dataIso); const crescente = e < MESE_LUNARE / 2;
  const nome = e < 1 || e > MESE_LUNARE - 1 ? 'Luna nuova' : Math.abs(e - MESE_LUNARE / 2) < 1 ? 'Luna piena' : crescente ? 'Luna crescente' : 'Luna calante';
  const icona = e < 1 || e > MESE_LUNARE - 1 ? '🌑' : Math.abs(e - MESE_LUNARE / 2) < 1 ? '🌕' : crescente ? (e < 7.4 ? '🌒' : '🌔') : (e < 22.1 ? '🌖' : '🌘');
  let fine = dataIso; for (let k = 1; k <= 16; k++) { const d = aggiungiGiorni(dataIso, k); if ((eta(d) < MESE_LUNARE / 2) !== crescente) break; fine = d; }
  return { eta: e, crescente, nome, icona, finoA: fine };
}
// Quale luna per semina e trapianto, ortaggio per ortaggio, secondo il calendario lunare di Ortoggi (Vivai Tassinari).
// C = crescente, D = calante (decrescente), E = la fonte le indica entrambe, null = la fonte non dice niente.
export const FONTE_LUNA = { nome: 'Ortoggi – Le fasi lunari nell\'orto', url: 'https://www.ortoggi.it/le_fasi_lunari_orto.php' };
const LUNA_ORTAGGI = {
  pomodoro: ['C', 'C'], peperone: ['C', 'C'], peperoncino: ['C', 'C'], melanzana: ['C', 'C'], zucchina: ['C', 'C'], zucca: ['C', 'C'], cetriolo: ['C', 'C'], anguria: ['C', 'C'], melone: ['C', 'C'],
  fagiolino: ['C', null], fagiolo: ['C', null], pisello: ['C', null], prezzemolo: ['C', null], carciofo: ['C', null], fava: ['C', null], mais: ['C', 'C'],
  // carota e ravanello: i due calendari consultati dicono cose opposte, quindi nessuna fase obbligata
  ravanello: ['E', null], carota: ['E', null], patata: ['D', null], rucola: ['D', 'D'], asparago: [null, 'D'],
  aglio: ['D', 'D'], scalogno: ['D', 'D'], cipolla: ['D', 'D'], porro: [null, 'D'], finocchio: ['D', 'D'], spinacio: ['D', 'D'], catalogna: ['D', 'D'], radicchio: ['D', 'D'],
  lattuga: ['D', 'D'], bietola: ['D', 'D'], cime_di_rapa: ['C', 'D'], cavolo: ['D', 'E'], cavolfiore: ['D', 'E'], broccolo: ['D', 'E'], sedano: ['D', 'E'], basilico: ['C', 'C'], aromatiche: [null, 'C'],
};
// Lavori che la stessa fonte mette in luna calante
export const LAVORI_LUNA_CALANTE = 'cimature, togliere le femminelle, rincalzare, concimare, mettere i tutori, raccogliere patate e cipolle';
/** Che luna indica la fonte per questo ortaggio. tipo: 'seme' = semina, altrimenti trapianto. @returns {'crescente'|'calante'|'entrambe'|null} */
export function lunaGiusta(specie, tipo = 'piantina') {
  const r = LUNA_ORTAGGI[specie]; if (!r) return null;
  const v = tipo === 'seme' ? (r[0] || r[1]) : (r[1] || r[0]);
  return v === 'C' ? 'crescente' : v === 'D' ? 'calante' : v === 'E' ? 'entrambe' : null;
}
/** La luna di quel giorno va d'accordo con il calendario lunare per questo ortaggio? ok: true, false, oppure null se non c'è un'indicazione precisa */
export function lunaPer(specie, dataIso, tipo = 'piantina') {
  const l = luna(dataIso); const vuole = lunaGiusta(specie, tipo); const cosa = tipo === 'seme' ? 'la semina' : 'il trapianto';
  if (!vuole) return { ...l, vuole, ok: null, prossima: null, testo: `${l.icona} ${l.nome}. Per questo ortaggio il calendario lunare non indica una fase.` };
  if (vuole === 'entrambe') return { ...l, vuole, ok: null, prossima: null, testo: `${l.icona} ${l.nome}. Per ${cosa} di questo ortaggio il calendario lunare ammette sia la crescente sia la calante.` };
  const ok = (vuole === 'crescente') === l.crescente; const prossima = ok ? null : aggiungiGiorni(l.finoA, 1);
  return { ...l, vuole, ok, prossima,
    testo: ok ? `${l.icona} ${l.nome}: per ${cosa} è quella indicata dal calendario lunare (fino al ${formatoData(l.finoA)}).`
      : `${l.icona} ${l.nome}: per ${cosa} il calendario lunare indica la ${vuole}, dal ${formatoData(prossima)}. È un'usanza: contano di più meteo e temperature.` };
}

// ---------------------------------------------------------------------
// QUANDO PIANTARE SECONDO IL METEO
// ---------------------------------------------------------------------
// Un giorno è "buono" se lui e i giorni subito dopo non hanno notti fredde, piogge forti, vento forte o caldo eccessivo.
function giudizioGiorno(specie, tipo, meteo, d) {
  const g = (k) => meteo.giorni.find((x) => x.data === aggiungiGiorni(d, k));
  const oggiG = g(0); if (!oggiG) return null;
  const dopo = [0, 1, 2, 3].map(g).filter(Boolean); const prima = [-2, -1].map(g).filter(Boolean);
  const calda = ESTIVE.has(specie); const seme = tipo === 'seme'; const motivi = [];
  const tmin = Math.min(...dopo.map((x) => x.tmin ?? 99)); const tmax = Math.max(...dopo.slice(0, 2).map((x) => x.tmax ?? -99));
  const pioggiaDopo = dopo.slice(0, 3).reduce((t, x) => t + (x.pioggia || 0), 0); const pioggiaPrima = prima.reduce((t, x) => t + (x.pioggia || 0), 0);
  const raff = Math.max(...dopo.slice(0, 2).map((x) => x.raffiche || 0));
  const soglia = calda ? (seme ? 12 : 10) : 1;
  if (tmin < soglia) motivi.push(calda ? `notti ancora fresche (minima ${tmin.toFixed(0)} °C, ne servono almeno ${soglia})` : `rischio di gelo (minima ${tmin.toFixed(0)} °C)`);
  if ((oggiG.pioggia || 0) >= 8 || pioggiaDopo >= 20) motivi.push(`piogge forti (${pioggiaDopo.toFixed(0)} mm in tre giorni)`);
  if (pioggiaPrima >= 25) motivi.push(`terreno fradicio (${pioggiaPrima.toFixed(0)} mm nei due giorni prima)`);
  if (!seme && raff >= 50) motivi.push(`vento forte (raffiche a ${raff.toFixed(0)} km/h)`);
  if (!seme && tmax >= 33) motivi.push(`caldo forte (fino a ${tmax.toFixed(0)} °C)`);
  return { buono: !motivi.length, motivi, tmin, pioggia: pioggiaDopo };
}
/**
 * La data prevista va bene con il meteo che si vede? Se no, qual è il primo giorno adatto?
 * @returns {{stato:'ok'|'sposta'|'aspetta'|'ignoto', consigliata:string|null, sintesi:string, motivi:string[], finoA:string|null}}
 */
export function finestraImpianto(specie, tipo, meteo, dataPrevista, oggi = isoOggi()) {
  const vuoto = { stato: 'ignoto', consigliata: null, sintesi: '', motivi: [], finoA: null };
  if (!meteo || !meteo.giorni || !meteo.giorni.length) return vuoto;
  const futuri = meteo.giorni.filter((g) => g.data >= oggi).map((g) => g.data); if (!futuri.length) return vuoto;
  const finoA = futuri[futuri.length - 1]; const quando = dataPrevista < oggi ? oggi : dataPrevista;
  if (quando > finoA) return { ...vuoto, finoA, sintesi: `Le previsioni arrivano fino al ${formatoData(finoA)}: il meteo di quei giorni lo controllo più avanti.` };
  const g0 = giudizioGiorno(specie, tipo, meteo, quando);
  if (g0 && g0.buono) return { stato: 'ok', consigliata: quando, finoA, motivi: [],
    sintesi: `Meteo adatto: minime sui ${g0.tmin.toFixed(0)} °C e niente piogge forti in arrivo.` };
  const motivi = g0 ? g0.motivi : [];
  const buoni = futuri.filter((d) => d > quando).filter((d) => { const x = giudizioGiorno(specie, tipo, meteo, d); return x && x.buono; });
  const vuole = lunaGiusta(specie, tipo); const conLuna = vuole === 'crescente' || vuole === 'calante' ? buoni.find((d) => luna(d).crescente === (vuole === 'crescente')) : null;
  const buono = conLuna || buoni[0];   // tra i giorni di bel tempo preferisco quello con la luna giusta
  if (buono) return { stato: 'sposta', consigliata: buono, finoA, motivi,
    sintesi: `Meglio aspettare: ${motivi.join(', ')}. Il primo giorno adatto è il ${formatoData(buono)}${conLuna ? `, con la luna ${vuole}` : ''}.` };
  return { stato: 'aspetta', consigliata: null, finoA, motivi,
    sintesi: `Meglio aspettare: ${motivi.join(', ')}. Fino al ${formatoData(finoA)} non vedo giorni adatti: ricontrollo ogni giorno.` };
}
/**
 * Proposta della settimana: cosa si può mettere in campo nei prossimi 7 giorni in questo lotto, e in quale filare libero.
 * Lascia fuori quello che nel lotto c'è già (in campo o in programma) e quello a cui si è già detto di no quest'anno.
 * @returns {Array<{specie, tipo, data, meta, filareId, filare, meteo, luna}>}
 */
export function proposteSettimana({ lottoId, colture = [], filari = [], meteo = null, oggi = isoOggi(), rifiutate = {}, mieiLotti = null }) {
  const anno = oggi.slice(0, 4); const out = [];
  // quello che hai già messo (o in programma) in uno qualsiasi dei tuoi lotti non te lo ripropongo
  const miei = new Set(mieiLotti && mieiLotti.length ? mieiLotti : [lottoId]);
  const presenti = new Set(colture.filter((c) => miei.has(c.lotto_id) && c.stato !== 'finita').map((c) => c.specie));
  const occupati = new Set(colture.filter((c) => c.stato !== 'finita').map((c) => c.filare_id));
  const liberi = (meta) => filari.filter((f) => f.lotto_id === lottoId && f.meta === meta && !occupati.has(f.id));
  const attesa = [];   // ortaggi di stagione che il meteo fa rimandare oltre la settimana
  const cp = cosaPiantare({ meteo, oggi });
  for (const voce of [...cp.adesso, ...cp.aspetta]) {
    const k = voce.specie; if (NON_SUGGERITE.has(k) || k === 'sovescio' || presenti.has(k) || String(rifiutate[k] || '') === anno) continue;
    const tipo = tipoPredefinito(k); const modo = voce.modi.find((m) => m.tipo === tipo) || voce.modi[0];
    if (!modo || modo.dove !== 'campo') continue;
    let data;
    if (['ok', 'periodo'].includes(modo.stato)) data = prossimaData(k, tipo, oggi);
    else if (modo.stato === 'sposta' && modo.consigliata) data = modo.consigliata;   // oggi no, ma tra qualche giorno il meteo torna buono
    else { if (modo.stato === 'aspetta') attesa.push({ specie: k, motivo: modo.sintesi || '' }); continue; }
    if (giorniTra(oggi, data) > 7) { if (modo.stato === 'sposta') attesa.push({ specie: k, motivo: modo.sintesi || '' }); continue; }
    const meta = ESTIVE.has(k) ? 'estiva' : 'invernale'; const f = liberi(meta)[0] || null;
    out.push({ specie: k, tipo, data, meta, filareId: f ? f.id : null, filare: f ? f.nome : null, meteo: modo.sintesi || '', luna: lunaPer(k, data, tipo) });
  }
  const voto = (x) => (x.filareId ? 0 : 2) + (x.luna.ok === false ? 1 : 0);
  out.sort((a, b) => voto(a) - voto(b) || COLTURE[a.specie].nome.localeCompare(COLTURE[b.specie].nome, 'it'));
  out.attesa = attesa;
  return out;
}
/** Le colture in programma nei prossimi giorni, raggruppate, con il giudizio del meteo. */
export function prossimiImpianti({ colture = [], meteo = null, oggi = isoOggi(), giorni = 16 }) {
  const gruppi = new Map();
  for (const c of colture.filter((x) => x.stato === 'programmata' && giorniTra(oggi, x.data_impianto) <= giorni)) {
    const tipo = c.tipo_impianto || tipoPredefinito(c.specie); const k = [c.lotto_id, c.specie, c.varieta || '', tipo, c.data_impianto].join('|');
    if (!gruppi.has(k)) gruppi.set(k, { chiave: k, lottoId: c.lotto_id, specie: c.specie, varieta: c.varieta || null, tipo, data: c.data_impianto, ids: [], filari: 0,
      tra: giorniTra(oggi, c.data_impianto), meteo: finestraImpianto(c.specie, tipo, meteo, c.data_impianto, oggi), luna: lunaPer(c.specie, c.data_impianto < oggi ? oggi : c.data_impianto, tipo) });
    const g = gruppi.get(k); g.ids.push(c.id); g.filari++;
  }
  return [...gruppi.values()].sort((a, b) => a.data.localeCompare(b.data) || a.specie.localeCompare(b.specie));
}


// ---- Cosa si può piantare adesso, senza aver fatto nessun piano: periodo + meteo dei prossimi giorni ----
/** @returns {{adesso:Array, aspetta:Array, traPoco:Array, dopo:Array}} ogni voce: {specie, modi:[{tipo, dove, stato, sintesi, da}], da} */
export function cosaPiantare({ meteo = null, oggi = isoOggi(), mese = null, giorniAvanti = 45 } = {}) {
  const out = { adesso: [], aspetta: [], traPoco: [], dopo: [] };
  const soloCalendario = mese != null;   // un altro mese: guardo solo il periodo, il meteo non si può sapere
  const rif = soloCalendario ? `${Number(oggi.slice(0, 4)) + (mese < meseDi(oggi) ? 1 : 0)}-${String(mese).padStart(2, '0')}-15` : oggi;
  for (const specie of Object.keys(COLTURE)) {
    const c = COLTURE[specie]; const modi = [];
    for (const tipo of tipiPer(specie)) {
      const lista = tipo === 'seme' ? c.semina : c.trapianto; if (!lista.length) continue;
      const da = soloCalendario ? (lista.includes(mese) ? rif : null) : prossimaDataPeriodo(specie, tipo, oggi);
      if (soloCalendario && !da) continue;
      const dove = tipo !== 'seme' ? 'campo' : (!c.trapianto.length || SEMINA_DIRETTA.has(specie)) ? 'campo' : SEMINA_NEL_FORO.has(specie) ? 'foro' : 'semenzaio';
      const m = { tipo, dove, da, stato: 'dopo', sintesi: '' };
      if (soloCalendario) m.stato = 'periodo';
      else if (da === oggi) {
        if (dove === 'semenzaio') { m.stato = 'ok'; m.sintesi = 'In semenzaio, al riparo: il meteo non conta.'; }
        else { const f = finestraImpianto(specie, tipo, meteo, oggi, oggi);
          m.stato = f.stato === 'ignoto' ? 'periodo' : f.stato; m.sintesi = f.sintesi; m.consigliata = f.consigliata; }
      } else if (giorniTra(oggi, da) <= giorniAvanti) m.stato = 'presto';
      modi.push(m);
    }
    if (!modi.length) continue;
    const ha = (st) => modi.some((m) => st.includes(m.stato));
    const primo = modi.map((m) => m.da).sort()[0];
    const voce = { specie, modi, da: primo };
    if (ha(['ok', 'periodo'])) out.adesso.push(voce);
    else if (ha(['sposta', 'aspetta'])) out.aspetta.push(voce);
    else if (ha(['presto'])) out.traPoco.push(voce);
    else out.dopo.push(voce);
  }
  const perNome = (a, b) => COLTURE[a.specie].nome.localeCompare(COLTURE[b.specie].nome, 'it');
  out.adesso.sort(perNome); out.aspetta.sort(perNome);
  const perData = (a, b) => (a.da < b.da ? -1 : a.da > b.da ? 1 : perNome(a, b));
  out.traPoco.sort(perData); out.dopo.sort(perData);
  return out;
}


// ---- Scheda rapida per mettere una coltura: telo nero e acqua (indicazioni generali per terreno sabbioso con la goccia) ----
const TELO_SI = new Set(['pomodoro', 'peperone', 'peperoncino', 'melanzana', 'zucchina', 'cetriolo', 'melone', 'anguria', 'zucca', 'fragola']);
const TELO_UTILE = new Set(['lattuga', 'fagiolino', 'fagiolo', 'pisello', 'patata', 'cavolfiore', 'broccolo', 'cavolo', 'finocchio', 'radicchio', 'catalogna', 'sedano', 'basilico', 'bietola', 'cipolla', 'porro', 'scalogno', 'aglio', 'mais', 'carciofo']);
/** @returns {{livello:'si'|'utile'|'no', titolo:string, testo:string}} */
export function teloPer(specie) {
  if (TELO_SI.has(specie)) return { livello: 'si', titolo: 'Sì, consigliato',
    testo: 'Telo nero steso e picchettato prima di piantare, con l\'ala gocciolante sotto: tiene l\'umido, scalda il terreno e ferma le erbacce. Si pianta in un taglio a croce.' };
  if (TELO_UTILE.has(specie)) return { livello: 'utile', titolo: 'Non serve per forza, ma aiuta',
    testo: specie === 'patata' ? 'Di solito si coltiva su terreno nudo, perché va rincalzata (terra accostata al fusto) man mano che cresce. Chi usa il telo la pianta nei fori e non rincalza.'
      : ['fagiolino', 'fagiolo', 'pisello'].includes(specie) ? 'Nell\'orto si semina di solito in fila sul terreno nudo. Si può anche seminare nei fori del telo, 2–3 semi per foro: meno erbacce e meno acqua.'
      : specie === 'aglio' || specie === 'cipolla' ? 'Va bene anche il terreno nudo, zappettando tra le file. Con il telo forato si risparmia la pulizia dalle erbacce.'
      : 'Si può mettere su telo forato oppure su terreno nudo con un po\' di paglia intorno. Con il telo servono meno acqua e meno pulizia.' };
  return { livello: 'no', titolo: 'No',
    testo: specie === 'sovescio' ? 'Si semina a spaglio su tutto il terreno e poi si interra.'
      : 'Si semina fitta in fila sul terreno nudo: il telo darebbe solo fastidio. Semmai un po\' di paglia tra le file quando le piante sono alte una spanna.' };
}
// Profondità delle radici (metri) e quota di acqua del terreno che la pianta può consumare prima di soffrire (p):
// FAO, Irrigation and Drainage Paper 56, tabella 22. Radici corte e p basso = turni più frequenti.
const RADICI_FAO = { broccolo: [0.4, 0.6, 0.45], cavolo: [0.5, 0.8, 0.45], carota: [0.5, 1.0, 0.35], cavolfiore: [0.4, 0.7, 0.45], sedano: [0.3, 0.5, 0.20], aglio: [0.3, 0.5, 0.30],
  lattuga: [0.3, 0.5, 0.30], cipolla: [0.3, 0.6, 0.30], porro: [0.3, 0.6, 0.30], scalogno: [0.3, 0.6, 0.30], spinacio: [0.3, 0.5, 0.20], ravanello: [0.3, 0.5, 0.30], melanzana: [0.7, 1.2, 0.45], peperone: [0.5, 1.0, 0.30], peperoncino: [0.5, 1.0, 0.30],
  pomodoro: [0.7, 1.5, 0.40], cetriolo: [0.7, 1.2, 0.50], zucca: [1.0, 1.5, 0.35], zucchina: [0.6, 1.0, 0.50], melone: [0.8, 1.5, 0.40], anguria: [0.8, 1.5, 0.40],
  patata: [0.4, 0.6, 0.35], fagiolino: [0.5, 0.7, 0.45], fagiolo: [0.5, 0.7, 0.45], fava: [0.5, 0.7, 0.45], pisello: [0.6, 1.0, 0.35], carciofo: [0.6, 0.9, 0.45],
  asparago: [1.2, 1.8, 0.45], olivo: [1.2, 1.7, 0.65], fragola: [0.2, 0.3, 0.20], mais: [0.8, 1.2, 0.50] };
// non presenti nella tabella FAO: classe data per somiglianza (ortaggi da foglia = molto sensibili alla sete)
const FREQ_SIMILI = { rucola: 'spesso', prezzemolo: 'spesso', basilico: 'spesso', bietola: 'spesso', finocchio: 'spesso', radicchio: 'medio', catalogna: 'medio', cime_di_rapa: 'medio' };
const FREQ_NOME = { spesso: 'Turni frequenti', medio: 'Turni medi', rado: 'Turni più larghi' };
/** Ogni quanto vuole acqua, dalle radici. @returns {{classe, nome, perche, daTabella:boolean}} */
export function frequenzaAcqua(specie) {
  const r = RADICI_FAO[specie]; const cm = (m) => Math.round(m * 100);
  if (!r) { const classe = FREQ_SIMILI[specie] || 'medio';
    return { classe, nome: FREQ_NOME[classe], daTabella: false,
      perche: classe === 'spesso' ? 'Ortaggio da foglia con radici corte: è tra i più sensibili alla sete, quindi poca acqua ma spesso.' : 'Radici di media profondità: turni regolari, senza eccessi.' }; }
  let classe = r[2] <= 0.30 || r[0] <= 0.3 ? 'spesso' : (r[2] >= 0.5 || r[0] >= 0.8 ? 'rado' : 'medio');
  if (specie === 'patata') classe = 'spesso';   // la FAO la mette tra le colture più sensibili alla mancanza d'acqua
  const perche = classe === 'spesso' ? `Radici corte (${cm(r[0])}–${cm(r[1])} cm): pesca acqua solo in superficie e patisce presto la sete. Poca acqua ma spesso.`
    : classe === 'rado' ? `Radici profonde (${cm(r[0])}–${cm(r[1])} cm): trova acqua più in basso e regge turni più larghi, ma più abbondanti.`
    : `Radici di media profondità (${cm(r[0])}–${cm(r[1])} cm): turni regolari.`;
  return { classe, nome: FREQ_NOME[classe], perche, daTabella: true };
}
const OGNI_QUANTO = {   // [inverno, mezze stagioni, maggio e settembre, estate]. Su sabbia, con la goccia, d'estate i turni sono giornalieri o a giorni alterni
  spesso: ['Di solito basta la pioggia; dai acqua se non piove da una settimana.', 'Ogni 2–3 giorni.', 'Ogni giorno, o un giorno sì e uno no.', 'Tutti i giorni all\'alba; con il caldo forte due turni brevi.'],
  medio: ['Di solito basta la pioggia; dai acqua se non piove da 10–15 giorni.', 'Ogni 3–4 giorni.', 'Ogni 2 giorni.', 'Tutti i giorni, o un giorno sì e uno no.'],
  rado: ['Basta la pioggia; acqua solo dopo due settimane senza piogge.', 'Una volta a settimana.', 'Ogni 2–3 giorni.', 'Un giorno sì e uno no, con turni più lunghi.'],
};
export const FONTI_ACQUA = [
  ['FAO, Irrigation and Drainage Paper 56 (tabella 22: profondità delle radici)', 'https://www.fao.org/4/X0490e/x0490e0e.htm'],
  ['FAO, Irrigation Water Management: sensibilità delle colture alla sete', 'https://www.fao.org/4/T7202E/t7202e05.htm'],
];
const STAGIONI_ACQUA = ['Da novembre a febbraio', 'Marzo, aprile e ottobre', 'Maggio e settembre', 'Da giugno ad agosto'];
const stagioneAcqua = (m) => ([11, 12, 1, 2].includes(m) ? 0 : [3, 4, 10].includes(m) ? 1 : [5, 9].includes(m) ? 2 : 3);
/** Acqua per una coltura: quando la metti, in questi giorni (col meteo) e nelle stagioni. */
export function acquaImpianto(specie, meteo = null, oggi = isoOggi()) {
  const c = COLTURE[specie]; const tab = OGNI_QUANTO[frequenzaAcqua(specie).classe];
  const impianto = [];
  if (specie === 'sovescio') return { impianto: ['Non si irriga: si semina prima delle piogge d\'autunno.'], adesso: null, stagioni: [], serveOra: false };
  if (c && c.semina.length) impianto.push('Dopo la semina: bagna a pioggia fine e tieni il terreno umido finché spunta (ogni 1–2 giorni se non piove).');
  if (c && c.trapianto.length) impianto.push('Al trapianto: bagna il foro prima e dopo. Per i primi 7–10 giorni poca acqua ma spesso (ogni giorno d\'estate, ogni 2–3 giorni col fresco), poi si allungano i turni.');
  const st = stagioneAcqua(meseDi(oggi)); let adesso = null; let serveOra = null;
  if (meteo && meteo.giorni && meteo.giorni.length) {
    const inArrivo = somma(meteo, 'pioggia', oggi, aggiungiGiorni(oggi, 2)); const caduta = somma(meteo, 'pioggia', aggiungiGiorni(oggi, -3), aggiungiGiorni(oggi, -1));
    if (inArrivo >= 8 || caduta >= 10) { serveOra = false;
      adesso = `In questi giorni ci pensa la pioggia (${caduta >= 10 ? Math.round(caduta) + ' mm caduti negli ultimi tre giorni' : Math.round(inArrivo) + ' mm previsti in tre giorni'}): basta bagnare il foro quando pianti, poi niente finché il terreno resta umido.`; }
    else { serveOra = true;
      adesso = `Nei prossimi tre giorni non è prevista pioggia utile (${Math.round(inArrivo)} mm): bagna bene quando semini o pianti e tieni umido i primi giorni. Dopo: ${tab[st].charAt(0).toLowerCase() + tab[st].slice(1)} Prova con un dito: se a 3–4 cm il terreno è asciutto, è ora.`; }
  }
  return { impianto, adesso, serveOra, attuale: st, stagioni: STAGIONI_ACQUA.map((n, i) => [n, tab[i]]) };
}
// un colore per ortaggio, per il calendario dell'anno (abbastanza scuri da leggerci sopra in bianco)
export const COLORE_ORTAGGIO = { pomodoro: '#c0392b', peperone: '#d35400', peperoncino: '#b71c1c', melanzana: '#6c3483', patata: '#8d6e3f', zucchina: '#2e7d32', cetriolo: '#1b7a5a', melone: '#c77700', anguria: '#b0305a', zucca: '#8a6f00',
  fagiolino: '#3d8b37', fagiolo: '#7b4b2a', fava: '#4f7a28', pisello: '#5a9216', aglio: '#7a6f9b', cipolla: '#a0522d', porro: '#6f9a5b', scalogno: '#b06a4f', lattuga: '#43a047', catalogna: '#2f6b3a', radicchio: '#8e244d',
  bietola: '#ad1457', spinacio: '#1e6b46', rucola: '#558b2f', ravanello: '#c2185b', carota: '#d2691e', finocchio: '#4a8f7b', cavolfiore: '#7d8a2e', broccolo: '#2d6a4f', cavolo: '#3f6f8f',
  cime_di_rapa: '#6b8e23', sedano: '#5c9e31', mais: '#b8860b', basilico: '#2e8b57', prezzemolo: '#3a7d44', carciofo: '#5b6ea8', aromatiche: '#4f7f6a', fragola: '#c62839', asparago: '#4b7f52', olivo: '#6b7f3a', sovescio: '#6d6d6d' };


// ---- Pacciamatura naturale (paglia, foglie, compost): quale materiale per quale ortaggio ----
const PACC_GRUPPI = [
  [['cavolo', 'cavolfiore', 'broccolo', 'cime_di_rapa'], 'paglia, foglie secche o compost maturo', 'tiene l\'umido, ripara dal freddo e frena le erbacce'],
  [['lattuga', 'radicchio', 'catalogna'], 'paglia, foglie secche o cippato fine', 'tiene il terreno fresco e le foglie pulite dal fango'],
  [['spinacio', 'bietola', 'rucola', 'prezzemolo'], 'foglie secche tritate o paglia leggera', 'tiene l\'umido e fa crescere in modo più regolare'],
  [['aglio', 'cipolla', 'porro', 'scalogno'], 'paglia o cippato di legno', 'tiene il terreno umido, frena le erbacce e dà bulbi più sani'],
  [['carota', 'ravanello'], 'compost maturo o foglie secche sminuzzate', 'tiene il terreno soffice e umido, così le radici non si seccano e non si deformano'],
  [['fava', 'pisello', 'fagiolino', 'fagiolo', 'finocchio', 'sedano', 'basilico', 'patata', 'mais', 'carciofo', 'asparago'], 'paglia', 'tiene l\'umido e frena le erbacce'],
  [['pomodoro', 'peperone', 'peperoncino', 'melanzana', 'zucchina', 'cetriolo', 'melone', 'anguria', 'zucca', 'fragola'], 'paglia', 'in alternativa al telo, o sopra il terreno da giugno: tiene fresco e fa risparmiare acqua'],
];
/** @returns {null|{materiale:string, perche:string}} */
export function pacciamaturaNaturale(specie) {
  const g = PACC_GRUPPI.find((x) => x[0].includes(specie));
  return g ? { materiale: g[1], perche: g[2] } : null;
}
export const REGOLE_PACCIAMATURA = ['Prima togli le erbacce, sgrana la superficie e bagna se il terreno è asciutto.',
  'Stendi uno strato uniforme intorno alle piante, lasciando libero il colletto (il punto dove il fusto esce da terra).',
  'Spessore 5–10 cm: di più favorisce i marciumi.', 'Col tempo si consuma: controllala e aggiungine quando serve.'];


/** La distanza sulla fila detta in fori dell'ala gocciolante (i fori sono fissi, di solito ogni 50 cm). */
export function inFori(specie, passo = 50, distanza = null) {
  const dist = distanza || DISTANZE[specie] || 30; const ogni = Math.max(1, Math.round(dist / passo)); const perForo = ogni > 1 ? 1 : Math.max(1, Math.round((passo / dist) * 2) / 2); const pfT = Number.isInteger(perForo) ? String(perForo) : `${Math.floor(perForo)}–${Math.ceil(perForo)}`;
  if (dist < 15) return { ogni: 1, perForo, testo: `fila continua lungo il tubo, un seme o una piantina ogni ${dist} cm`, breve: 'fila continua' };
  const testo = ogni > 1 ? `${ogni === 2 ? 'un foro sì e uno no' : `un foro sì e ${ogni - 1} no`} (una pianta ogni ${ogni * passo} cm)`
    : perForo > 1 ? `tutti i fori, ${pfT} piante o semi per foro (una ogni ${dist} cm)` : `una pianta per ogni foro (ogni ${passo} cm)`;
  return { ogni, perForo, testo, breve: ogni > 1 ? (ogni === 2 ? 'foro sì, foro no' : `1 foro ogni ${ogni}`) : perForo > 1 ? `ogni foro × ${pfT}` : 'ogni foro' };
}


// ---- Buoni e cattivi vicini (consociazioni). livello: 'studi' = c'è ricerca a sostegno · 'tradizione' = abbinamento classico degli ortolani, senza prove solide ----
const CAVOLI = ['cavolo', 'cavolfiore', 'broccolo', 'cime_di_rapa']; const LEGUMI = ['fagiolino', 'fagiolo', 'pisello', 'fava']; const LARGHE_V = ['zucca', 'zucchina', 'melone', 'anguria'];
export const VICINATO = [
  { a: ['pomodoro'], b: ['basilico'], tipo: 'buona', livello: 'studi', forte: true, testo: 'Il basilico tra i pomodori riduce i tripidi e sembra aiutare la crescita. Un piede ogni 2–3 piante di pomodoro, a circa 30 cm dal fusto.' },
  { a: ['carota'], b: ['cipolla'], tipo: 'buona', livello: 'studi', forte: true, testo: 'In file vicine si disturbano i parassiti a vicenda: meno mosca sulla carota e meno tripidi sulla cipolla. Funziona meglio finché le cipolle sono giovani.' },
  { a: ['carota'], b: ['porro'], tipo: 'buona', livello: 'tradizione', testo: 'Abbinamento classico: si dice che la carota disturbi la tignola del porro e il porro la mosca della carota. Prove solide non ce ne sono.' },
  { a: CAVOLI, b: ['cipolla'], tipo: 'buona', livello: 'studi', forte: true, testo: 'La cipolla accanto ai cavoli riduce i bruchi della cavolaia.' },
  { a: ['lattuga', 'ravanello'], b: [...LARGHE_V, 'pomodoro', 'peperone', 'peperoncino', 'melanzana', ...CAVOLI], tipo: 'buona', livello: 'studi', testo: 'Lattuga e ravanello crescono in fretta: stanno bene tra le colture lente e larghe, e si raccolgono prima che queste occupino lo spazio.' },
  { a: ['pomodoro'], b: ['cipolla', 'aglio'], tipo: 'buona', livello: 'orto', forte: true, testo: 'Abbinamento classico: si dice che aglio e cipolla tengano lontani alcuni insetti e malattie del pomodoro. Studi che lo provino non ce ne sono, ma nel nostro orto la cipolla tra i pomodori si mette da anni senza problemi di crescita: hanno radici corte e occupano poco.' },
  { a: ['fragola'], b: ['aglio', 'cipolla'], tipo: 'buona', livello: 'tradizione', testo: 'Aglio e cipolla tra le fragole: abbinamento classico contro muffe e insetti, senza prove solide.' },
  { a: ['mais'], b: ['fagiolo', 'fagiolino', 'zucca'], tipo: 'buona', livello: 'tradizione', testo: 'Le "tre sorelle": il mais fa da tutore al fagiolo, il fagiolo porta azoto, la zucca copre il terreno.' },
  { a: ['sedano'], b: CAVOLI, tipo: 'buona', livello: 'tradizione', testo: 'Il sedano vicino ai cavoli è un abbinamento classico contro la cavolaia.' },
  { a: ['pomodoro'], b: ['patata'], tipo: 'evita', livello: 'noto', testo: 'Stessa famiglia e stesse malattie: la peronospora passa dall\'una all\'altro. Meglio lontani, e non uno dopo l\'altra nello stesso filare.' },
  { a: LEGUMI, b: ['aglio', 'cipolla', 'porro', 'scalogno'], tipo: 'evita', livello: 'tradizione', testo: 'Per tradizione legumi e aglio o cipolla non si mettono vicini: si dice che i legumi crescano peggio.' },
  { a: ['finocchio'], b: ['pomodoro', ...LEGUMI], tipo: 'evita', livello: 'tradizione', testo: 'Il finocchio per tradizione si tiene in disparte: si dice che freni le piante vicine.' },
  { a: CAVOLI, b: ['fragola'], tipo: 'evita', livello: 'tradizione', testo: 'Cavoli e fragole per tradizione non si mettono vicini.' },
];
// Fiori utili: non sono ortaggi, si mettono in testa ai filari o tra le piante. Stessi livelli di prova dei vicini.
export const FIORI_UTILI = [
  { id: 'tagete', nome: 'Tagete', icona: '🌼', con: ['pomodoro', 'peperone', 'peperoncino', 'melanzana', 'patata', 'fagiolino', 'carota'], livello: 'studi',
    testo: 'Le radici del tagete riducono i nematodi del terreno, ma solo se è piantato fitto e resta almeno due–tre mesi: l\'effetto si vede soprattutto l\'anno dopo, nello stesso punto. Poche piantine in testa al filare non bastano contro i nematodi: servono più che altro ad attirare insetti utili.',
    come: 'Piantine di tagete nano da aprile, una ogni 25–30 cm, in una fila tra gli ortaggi o in testa ai filari.' },
  { id: 'nasturzio', nome: 'Nasturzio', icona: '🌺', con: ['fava', 'fagiolino', 'fagiolo', 'zucchina', 'cetriolo', 'cavolo', 'cavolfiore', 'broccolo'], livello: 'tradizione',
    testo: 'Attira gli afidi neri, che lo preferiscono all\'ortaggio: fa da pianta trappola. Va controllato: quando è pieno di afidi si toglie, altrimenti passano alle piante vicine. Le prove sono poche.',
    come: 'Semi grossi direttamente in terra da marzo a maggio, a 2 cm di profondità, in testa al filare o a un metro dall\'ortaggio.' },
];
export const fioriPer = (specie) => FIORI_UTILI.filter((f) => f.con.includes(specie));
const tocca = (r, x, y) => (r.a.includes(x) && r.b.includes(y)) || (r.a.includes(y) && r.b.includes(x));
/** I vicini di un ortaggio. @returns {{buoni:Array, evita:Array}} ogni voce {con:[specie], livello, testo} */
export function viciniDi(specie) {
  const out = { buoni: [], evita: [] };
  for (const r of VICINATO) { const con = r.a.includes(specie) ? r.b : r.b.includes(specie) ? r.a : null; if (!con) continue;
    (r.tipo === 'buona' ? out.buoni : out.evita).push({ con: con.filter((k) => k !== specie), livello: r.livello, testo: r.testo }); }
  return out;
}
/** Suggerimenti per un piano: scelte = [specie], fileOrdinate = [[specie del filare 1], [specie del filare 2], …] da sinistra a destra (i filari vuoti sono []). */
export function suggerimentiVicinato(scelte, fileOrdinate = []) {
  const S = new Set(scelte); const out = []; const nome = (k) => infoColtura(k).nome.split(/ \(| \//)[0].toLowerCase(); const detti = new Set();
  const piene = fileOrdinate.map((x, i) => ({ sp: x, n: i + 1 })).filter((x) => x.sp.length);
  for (let i = 0; i + 1 < piene.length; i++) { const A = piene[i]; const B = piene[i + 1]; if (B.n - A.n > 1) continue;   // con un filare vuoto in mezzo non sono vicini
    for (const x of A.sp) for (const y of B.sp) { if (x === y) continue; const r = VICINATO.find((q) => tocca(q, x, y)); if (!r || detti.has(r)) continue; detti.add(r);
      out.push({ tipo: r.tipo === 'evita' ? 'attento' : 'bene', livello: r.livello, testo: `${r.tipo === 'evita' ? 'Filari' : 'Bene i filari'} ${A.n} e ${B.n}, ${nome(x)} accanto a ${nome(y)}: ${r.testo}` }); } }
  for (const r of VICINATO.filter((q) => q.tipo === 'buona' && q.forte && !detti.has(q))) {
    const haA = r.a.filter((k) => S.has(k)); const haB = r.b.filter((k) => S.has(k));
    if (haA.length && !haB.length) out.push({ tipo: 'idea', livello: r.livello, testo: `Hai ${haA.map(nome).join(', ')}: aggiungi ${r.b.map(nome).join(' o ')}. ${r.testo}` });
    else if (haB.length && !haA.length && r.a.length === 1) out.push({ tipo: 'idea', livello: r.livello, testo: `Hai ${haB.map(nome).join(', ')}: sta bene con ${r.a.map(nome).join(' o ')}. ${r.testo}` });
    else if (haA.length && haB.length) out.push({ tipo: 'idea', livello: r.livello, testo: `${haA.map(nome).join(', ')} e ${haB.map(nome).join(', ')}: mettili in filari vicini. ${r.testo}` });
  }
  return out;
}
export const ETICHETTA_VICINATO = { studi: 'sostenuto da studi', noto: 'stessa malattia, cosa nota', orto: 'tradizione, provata nel nostro orto', tradizione: 'tradizione, non provato' };
