// Varietà del catalogo Orto Mio "Piante da orto" (n. 2), lette dalle pagine fotografate da Simone il 12 dicembre 2026.
// Solo dati, scritti con parole nostre: nome, tipo (vedi varieta.js), come si trova e in che mesi. Si completa man mano che arrivano le altre pagine.
// t = id del tipo in VARIETA · inn = si trova innestata · disp = mesi in cui è in vendita · nota = cosa la distingue
const I = 'innestata', P = 'piantina';
export const CATALOGO = {
  pomodoro: [
    { n: 'Marmande Maryposa F1', t: 'grosso', come: [I], disp: 'marzo–giugno', nota: 'Costoluto da circa 200 g, resiste al virus TSWV.' },
    { n: 'Marmande scuro Cappuccino F1', t: 'grosso', come: [P], disp: 'marzo–giugno', nota: 'Novità, costoluto a buccia scura.' },
    { n: 'Costoluto fiorentino Successo F1', t: 'grosso', come: [I], disp: 'marzo–giugno', nota: 'Molto costoluto, circa 200 g. Per frutti più grossi lasciane 5 per grappolo.' },
    { n: 'Tondo Honey Moon F1', t: 'grosso', come: [I], disp: 'marzo–giugno', nota: 'Oltre 300 g, rosso rosato, resiste alla peronospora.' },
    { n: 'Tondo da insalata Fantasio F1', t: 'grosso', come: [I, P], disp: 'febbraio–giugno', nota: 'Novità, oltre 250 g, resiste alla peronospora, poco soggetto a spaccature e culo nero.' },
    { n: 'Tondo a grappolo Horus F1', t: 'grosso', come: [I], disp: 'marzo–giugno', nota: 'Da raccogliere a grappolo, regge bene il caldo.' },
    { n: 'Ligure Cuore del Ponente F1', t: 'grosso', come: [I], disp: 'marzo–giugno', nota: 'Cuore oltre 300 g con pochi semi, resiste al virus TSWV.' },
    { n: 'Cuore ligure rosa Rosamunda F1', t: 'grosso', come: [I], disp: 'marzo–giugno', nota: 'Novità, cuore rosa oltre 300 g, poco acido.' },
    { n: 'Pera abruzzese Deko F1', t: 'grosso', come: [I], disp: 'marzo–giugno', nota: 'A pera, oltre 250 g, buono per conserve; resiste al virus TSWV.' },
    { n: 'Canestrino F1', t: 'grosso', come: [I], disp: 'marzo–giugno', nota: 'Tipo toscano a canestro, oltre 300 g, buccia sottile.' },
    { n: 'Gigante Or Patataro', t: 'grosso', come: [I], disp: 'marzo–giugno', nota: 'Varietà antica, frutti anche oltre 1 kg: vuole molta sostanza organica.' },
    { n: 'Cuore giallo Cuore di Jesi', t: 'grosso', come: [I], disp: 'marzo–maggio', nota: 'Varietà antica gialla, oltre 250 g, poco acida.' },
    { n: 'Cuor di bue Gourmandia F1', t: 'grosso', come: [I], disp: 'marzo–giugno', nota: 'Cuor di bue migliorato, oltre 400 g.' },
    { n: 'Sorrentone Rosalinda F1', t: 'grosso', come: [I], disp: 'marzo–giugno', nota: 'Tipo sorrentino rosa, frutti anche oltre 600 g.' },
    { n: 'Sardo Reginella F1', t: 'grosso', come: [I], disp: 'marzo–giugno', nota: 'Tipo Camone: frutti piccoli (40–60 g), croccanti e aciduli, molto precoce.' },
    { n: 'Lungo San Marzano Oskar F1', t: 'allungato', come: [I], disp: 'marzo–giugno', nota: 'Oltre 150 g, da insalata e da salsa. Acqua costante da quando i frutti ingrossano.' },
    { n: 'Ovale Luana F1', t: 'allungato', come: [I], disp: 'marzo–giugno', nota: 'Ovale da 150 g, poco acquoso, meno soggetto al culo nero del San Marzano; resiste al virus TSWV.' },
    { n: 'Ciliegino dolce Edox F1', t: 'ciliegino', come: [I], disp: 'marzo–giugno', nota: 'Tipo Pachino, precocissimo, frutti da 25–30 g.' },
    { n: 'Ciliegino Bingo F1', t: 'ciliegino', come: [I], disp: 'marzo–giugno', nota: 'Molto produttivo, frutti da 30 g che non si spaccano.' },
    { n: 'Ciliegino Black Cherry F1', t: 'ciliegino', come: [P], disp: 'febbraio–giugno', nota: 'Novità, ciliegino scuro.' },
    { n: 'Piccadilly Trendy F1', t: 'ciliegino', come: [I], disp: 'marzo–giugno', nota: 'Ovale da 20–30 g, resiste a virus TSWV e culo nero.' },
    { n: 'Barry Edioso F1', t: 'ciliegino', come: [I], disp: 'marzo–giugno', nota: 'Tipo "fragolino": grappoli lunghi con oltre 20 frutti, produce anche col gran caldo.' },
    { n: 'Datterino Lobello F1', t: 'ciliegino', come: [I], disp: 'marzo–giugno', nota: 'Pianta compatta, frutti da 20 g che restano a lungo sulla pianta.' },
    { n: 'Datterino Bombardino F1', t: 'ciliegino', come: [P], disp: 'febbraio–giugno', nota: 'Novità.' },
    { n: 'Datterino nano Minuet F1', t: null, come: [P], disp: 'marzo–giugno', nota: 'Novità, pianta nana.' },
    { n: 'Datterino ghiaccio Ivorino F1', t: 'ciliegino', come: [I], disp: 'marzo–giugno', nota: 'Novità, giallo avorio, molto dolce. Da giovane può avere foglie screziate di bianco: poi passa.' },
    { n: 'Datterino giallo Skate F1', t: 'ciliegino', come: [I], disp: 'marzo–giugno', nota: 'Precoce e vigoroso, poco soggetto a spaccature e culo nero.' },
    { n: 'Zebrino Crispino Plum F1', t: 'ciliegino', come: [I], disp: 'marzo–giugno', nota: 'Frutti striati verde e rosso, dolci e aromatici.' },
    { n: 'Mini perino Dunne F1', t: 'ciliegino', come: [I], disp: 'marzo–giugno', nota: 'Grappoli anche oltre 30 frutti, produce pure in piena estate.' },
  ],
  peperone: [
    { n: 'Giallo Mohai F1', t: 'quadrato', come: [I], disp: 'marzo–giugno', nota: 'Mezzo lungo a polpa spessa, resiste al virus TSWV. Stacca i primi frutti quando sono come una noce.' },
    { n: 'Rosso Macio F1', t: 'quadrato', come: [I], disp: 'marzo–giugno', nota: 'Mezzo lungo a polpa spessa. Stacca i primi frutti quando sono come una noce.' },
    { n: 'Corno giallo Iside F1', t: 'corno', come: [I], disp: 'marzo–maggio', nota: 'Precoce, frutti oltre 20 cm, più facile dei quadrati; resiste al virus TSWV.' },
    { n: 'Corno rosso Alceste F1', t: 'corno', come: [I], disp: 'marzo–maggio', nota: 'Precoce, frutti da 20 cm, più facile dei quadrati; resiste al virus TSWV.' },
    { n: 'Papaccella', t: 'friggitello', come: [P], disp: 'marzo–giugno', nota: 'Novità, peperone tondo schiacciato.' },
  ],
  melanzana: [
    { n: 'Striata Leire F1', t: 'bianca', come: [I], disp: 'marzo–maggio', nota: 'Senza spine. Si raccoglie prima che il colore diventi opaco.' },
    { n: 'Ovale Fantastic F1', t: 'tonda', come: [I], disp: 'marzo–giugno', nota: 'Precoce, senza spine, frutti anche oltre 800 g con pochi semi.' },
    { n: 'Lilla Beatrice F1', t: 'tonda', come: [I], disp: 'marzo–giugno', nota: 'Sapore delicato. Si raccoglie prima che la buccia schiarisca.' },
    { n: 'Bianca Clara F1', t: 'bianca', come: [I], disp: 'marzo–maggio', nota: 'La più delicata. Non aspettare: quando ingiallisce è passata.' },
    { n: 'Lunga Nilo F1', t: 'lunga', come: [I], disp: 'marzo–maggio', nota: 'Tipo riminese, frutti da 20–25 cm senza spine.' },
  ],
  melone: [
    { n: 'Retato con fetta Magnificenza F1', t: 'retato', come: [I], disp: 'marzo–giugno', nota: 'Precoce, frutti fino a 2 kg, resiste a mal bianco e afidi.' },
    { n: 'Liscio Iago F1', t: 'retato', come: [I], disp: 'marzo–giugno', nota: 'Tipo Tamaris a buccia liscia, resiste al mal bianco. È maturo quando la buccia ingiallisce.' },
  ],
  anguria: [
    { n: 'Lunga Daytona F1', t: 'grande', come: [I], disp: 'marzo–giugno', nota: 'Frutti oltre 12 kg.' },
    { n: 'Tonda ovale Obla F1', t: 'grande', come: [I], disp: 'marzo–giugno', nota: 'Frutti oltre 10 kg.' },
  ],
  cetriolo: [
    { n: 'Mai amaro Induran F1', t: 'lungo', come: [I, P], disp: 'febbraio–agosto', nota: 'Novità: digeribile, non diventa amaro neanche col gran caldo, resiste a virus e mal bianco.' },
    { n: 'Lungo digeribile Burpless F1', t: 'lungo', come: [I], disp: 'marzo–giugno', nota: 'Frutti oltre 30 cm, poco spinosi. Si raccolgono a 3 cm di diametro, prima che ingialliscano.' },
    { n: 'Carosello Barattiere', t: 'corto', come: [P], disp: 'marzo–giugno', nota: 'Novità.' },
  ],
  aglio: [
    { n: 'Aglione della Val di Chiana', t: null, come: [P], disp: 'ottobre–marzo', nota: 'Bulbi enormi (fino a 800 g) e sapore delicato. Togli lo scapo fiorale a maggio; raccolta tra giugno e luglio.' },
    { n: 'Rosso di Sulmona Sultop', t: 'rosso', come: [P], disp: 'gennaio–aprile', nota: 'Fresco ad aprile–maggio, da conservare a giugno–luglio. Togli lo scapo fiorale a maggio.' },
    { n: 'Bianco piacentino', t: 'bianco', come: [P], disp: 'gennaio–aprile', nota: 'Regge il freddo e si conserva più a lungo degli altri.' },
  ],
  basilico: [{ n: 'Da Vinci', t: null, come: [P], disp: 'gennaio–novembre', nota: 'Novità, varietà resistente.' }],
  carciofo: [{ n: 'Opera F1', t: null, come: [P], disp: 'marzo–novembre', nota: 'Novità, violetto.' }],
  cime_di_rapa: [{ n: 'Maceratese', t: null, come: [P], disp: 'giugno–ottobre', nota: 'Novità.' }],
  cipolla: [{ n: 'Dorata precoce di Parma', t: null, come: [P], disp: 'ottobre–marzo', nota: 'Novità.' }],
  fagiolo: [{ n: 'Nano cannellino', t: null, come: [P], disp: 'marzo–giugno', nota: 'Novità.' }],
  zucca: [{ n: 'Iron Cap F1', t: null, come: [P], disp: 'marzo–giugno', nota: 'Novità.' }],
};
export const catalogoDi = (specie) => CATALOGO[specie] || [];
export const ETICHETTA_COME = { innestata: '🌿 innestata', piantina: '🌱 piantina' };
