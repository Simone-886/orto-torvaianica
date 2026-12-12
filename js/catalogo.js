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

// ---- Seconda serie di pagine (12 dicembre 2026): anguria, basilico, bietola, cavolfiore, cetriolo, cipolla, legumi, lattuga, peperone, pomodoro ----
const agg = (specie, righe) => { const l = (CATALOGO[specie] = CATALOGO[specie] || []);
  for (const r of righe) { const i = l.findIndex((x) => x.n === r.n); if (i >= 0) l[i] = { ...l[i], ...r, come: [...new Set([...(l[i].come || []), ...(r.come || [])])] }; else l.push(r); } };
agg('anguria', [
  { n: 'Tonda ovale Obla F1', t: 'grande', come: [I, P], disp: 'marzo–giugno', nota: 'Tipo Crimson, frutti oltre 10 kg, polpa molto dolce. Matura a circa 85 giorni dal trapianto.' },
  { n: 'Allungata Emblema F1', t: 'grande', come: [P, I], disp: 'marzo–giugno', nota: 'Frutti anche oltre 15 kg, si conserva bene. Matura a circa 85 giorni dal trapianto.' },
  { n: 'Lunga chiara Charleston Gray', t: 'grande', come: [P], disp: 'marzo–giugno', nota: 'Varietà antica a buccia chiara, molto dolce ma un po\' meno produttiva. Circa 85 giorni.' },
  { n: 'Precoce Asahi Miyako F1', t: null, come: [P], disp: 'marzo–giugno', nota: 'Tonda da 5–7 kg, tra le più precoci: circa 70 giorni. Si mangia subito dopo la raccolta e vuole molto concime.' },
  { n: 'Sugar Baby Romantic F1', t: 'mini', come: [P], disp: 'marzo–giugno', nota: 'Tonda a buccia scura da 4–6 kg, non si spacca. Circa 75 giorni.' },
  { n: 'Gialla Yellowin F1', t: 'mini', come: [P], disp: 'aprile–giugno', nota: 'Polpa gialla, frutti da 3–4 kg. Circa 75 giorni.' },
  { n: 'Mini anguria Modellino F1', t: 'mini', come: [P], disp: 'aprile–giugno', nota: 'Frutti da 2–3 kg con pochi semi, precocissima: circa 70 giorni.' },
]);
agg('basilico', [
  { n: 'Da Vinci', t: 'genovese', come: [P], disp: 'gennaio–novembre', nota: 'Novità: resiste alla peronospora, fiorisce più tardi e ricaccia in fretta dopo il taglio.' },
  { n: 'Italiano classico Gemma', t: 'genovese', come: [P], disp: 'gennaio–novembre', nota: 'Quello da pesto, pianta compatta. Va sostituito quando è esaurito o preso dalla peronospora.' },
  { n: 'Artico o di montagna', t: null, come: [P], disp: 'marzo–settembre', nota: 'Vigoroso, a colonna, aroma più intenso. Resiste alla peronospora e al fresco: va avanti fino all\'autunno.' },
]);
agg('bietola', [
  { n: 'Multicolore Bright Lights', t: 'costa', come: [P], disp: 'marzo–novembre', nota: 'Coste di tanti colori. Fitta si raccoglie come bietolina, larga come cespo.' },
  { n: 'Verde a costa bianca Lusiana', t: 'costa', come: [P], disp: 'gennaio–novembre', nota: 'La classica, coste larghe e pianta compatta. Si raccoglie dopo 30–60 giorni, a cespo intero o sfogliando da fuori.' },
]);
agg('cavolfiore', [
  { n: 'Precoce Chambord F1', t: 'bianco', come: [P], disp: 'gennaio–giugno', nota: 'Circa 70 giorni in primavera, 80 in autunno. Testa oltre 2 kg ben coperta dalle foglie.' },
  { n: 'Estivo Concept F1', t: 'bianco', come: [P], disp: 'maggio–agosto', nota: 'Tra i più resistenti al caldo. Circa 80 giorni, testa oltre 1,5 kg.' },
  { n: 'Resistente all\'ernia Clarify F1', t: 'bianco', come: [P], disp: 'luglio–settembre', nota: 'Resiste all\'ernia del cavolo, la malattia che gonfia le radici. Circa 85 giorni, testa oltre 2 kg.' },
  { n: 'Per zone montane Magister F1', t: 'bianco', come: [P], disp: 'maggio–ottobre', nota: 'Pensato per la montagna, molto rustico. Circa 90 giorni.' },
  { n: 'Autunnale Kastor F1', t: 'bianco', come: [P], disp: 'maggio–ottobre', nota: 'Facile, si trapianta da giugno a settembre. Circa 90 giorni, testa da 2 kg.' },
]);
agg('cetriolo', [
  { n: 'Carosello Barattiere', t: 'corto', come: [P], disp: 'marzo–giugno', nota: 'Novità. Non è un vero cetriolo ma si usa allo stesso modo: mai amaro. Si raccoglie grande come una palla da tennis. Zolfo contro il mal bianco.' },
  { n: 'Cetriolo di Polignano', t: 'corto', come: [P], disp: 'marzo–giugno', nota: 'Varietà pugliese antica dal sapore intenso. Più delicata delle altre: prevenzione contro mal bianco e parassiti.' },
  { n: 'Bianco White Wonder F1', t: 'lungo', come: [P], disp: 'marzo–maggio', nota: 'Frutti bianchi, precoce. Sensibile al mal bianco: zolfo in prevenzione.' },
  { n: 'Piccolo verde di Parigi Regina F1', t: 'corto', come: [P], disp: 'marzo–giugno', nota: 'Da sottaceto, matura tutto insieme. Tiene bene le malattie delle foglie.' },
  { n: 'Tortarello abruzzese chiaro', t: 'corto', come: [P], disp: 'marzo–giugno', nota: 'Parente del melone, molto digeribile: si mangia giovane. Zolfo contro il mal bianco.' },
]);
CATALOGO.cipolla = CATALOGO.cipolla.filter((x) => x.n !== 'Dorata precoce di Parma');
agg('cipolla', [
  { n: 'Dorata precoce di Parma Fokker F1', t: 'serbo', come: [P], disp: 'ottobre–marzo', nota: 'Novità. Si trapianta d\'inverno e si raccoglie a fine primavera. Meno piccante delle dorate classiche.' },
  { n: 'Dorata di Bologna Elenka F1', t: 'serbo', come: [P], disp: 'gennaio–novembre', nota: 'La dorata classica, pungente: la migliore da tenere tutto l\'inverno.' },
  { n: 'Ramata dolce Montorese', t: 'serbo', come: [P], disp: 'marzo–giugno', nota: 'Campana, dolce e aromatica, tiene la cottura e si conserva a lungo.' },
  { n: 'Ramata di Milano', t: 'serbo', come: [P], disp: 'marzo–giugno', nota: 'Per l\'inverno: polpa bianca, appena pungente, si conserva bene.' },
  { n: 'Rossa da inverno di Certaldo', t: 'serbo', come: [P], disp: 'gennaio–giugno', nota: 'Toscana, piatta, gusto deciso. Pianta sana, si conserva molto bene. Niente ristagni.' },
  { n: 'Gialla piatta piemontese Piatlina', t: 'serbo', come: [P], disp: 'gennaio–giugno', nota: 'Dolce, da forno, cuoce in fretta. Si conserva molto bene.' },
  { n: 'Borrettana da sottaceto', t: 'serbo', come: [P], disp: 'marzo–giugno', nota: 'La cipollina piatta da sottaceto e sottolio. Si conserva per mesi.' },
  { n: 'Rossa di Firenze o Toscana', t: 'serbo', come: [P], disp: 'gennaio–novembre', nota: 'Precoce, a trottola, dolce e appena piccante. Si conserva bene.' },
  { n: 'Rossa di Breme', t: 'fresca', come: [P], disp: 'ottobre–aprile', nota: 'Novità. Dolce e digeribile: messa in autunno fa bulbi oltre 500 g, oppure cipollotti da inverno a primavera.' },
  { n: 'Tropea rossa tonda', t: 'fresca', come: [P], disp: 'gennaio–novembre', nota: 'Precocissima e dolce. Si conserva poco.' },
  { n: 'Rossa tropeana lunga', t: 'fresca', come: [P], disp: 'gennaio–novembre', nota: 'Precocissima, dolce, buona anche da cipollotto.' },
  { n: 'Rossa lunga di Firenze o Fiascona', t: 'fresca', come: [P], disp: 'gennaio–giugno e settembre–novembre', nota: 'Precocissima, allungata, dolce. Si conserva poco.' },
  { n: 'Rossa savonese', t: 'fresca', come: [P], disp: 'gennaio–giugno', nota: 'Precoce e dolcissima, bulbi tondi. Si conserva poco.' },
  { n: 'Gigante di Giarratana', t: 'fresca', come: [P], disp: 'marzo–maggio', nota: 'Siciliana piatta e dolcissima, bulbi da 500 g a 1,5 kg. Si conserva poco.' },
  { n: 'Bianca di maggio', t: 'fresca', come: [P], disp: 'gennaio–aprile', nota: 'Piatta, precoce, delicata: da forno. Si conserva poco.' },
  { n: 'Bianca tonda Musona', t: 'fresca', come: [P], disp: 'gennaio–novembre', nota: 'Bulbo grosso, poco pungente.' },
  { n: 'Cipollotto', t: 'fresca', come: [P], disp: 'gennaio–novembre', nota: 'Da mangiare fresco: si mette fitto, a 3–5 cm. Acqua regolare vicino alla raccolta, viene più dolce.' },
]);
agg('fagiolino', [
  { n: 'Nano verde Pongo F1', t: 'nano', come: [P], disp: 'febbraio–settembre', nota: 'Baccelli lunghi sempre senza filo, produce bene ovunque. Buono da surgelare.' },
  { n: 'Nano giallo Major', t: 'nano', come: [P], disp: 'marzo–giugno', nota: 'Baccelli gialli teneri, senza filo.' },
  { n: 'Nano viola Purple Queen', t: 'nano', come: [P], disp: 'marzo–giugno', nota: 'Baccelli viola scuro, facile.' },
]);
CATALOGO.fagiolo = CATALOGO.fagiolo.filter((x) => x.n !== 'Nano cannellino');
agg('fagiolo', [
  { n: 'Nano cannellino Montalbano', t: 'nano', come: [P], disp: 'marzo–giugno', nota: 'Novità, il bianco classico, morbido e delicato.' },
  { n: 'Nano borlotto Lingua di fuoco', t: 'nano', come: [P], disp: 'febbraio–luglio', nota: 'Rustico, 6–7 grani per baccello, raccolta a scalare. Non bagnare le foglie.' },
  { n: 'Nano Supermarconi Minosse', t: 'nano', come: [P], disp: 'marzo–giugno', nota: 'Mangiatutto piatto lungo 19 cm, senza filo. Pianta alta fino a 50 cm.' },
]);
agg('fava', [{ n: 'Superaguadulce', t: 'lunga', come: [P], disp: 'marzo–agosto', nota: 'Precoce, baccelli lunghissimi con 8–9 grani, raccolta a scalare. Acqua solo se c\'è siccità.' }]);
agg('lattuga', [
  { n: 'Canasta Manade', t: 'cespo', come: [P], disp: 'gennaio–novembre', nota: 'Foglia larga bordata di rosso, dolce e croccante. Per tutto l\'anno, pronta in 30–60 giorni.' },
  { n: 'Supercanasta Magenta', t: 'cespo', come: [P], disp: 'gennaio–novembre', nota: 'Bordo rosso intenso, foglia spessa. Regge il caldo e va a seme tardi. 30–60 giorni.' },
  { n: 'Gentilina bionda Impulsion', t: 'cespo', come: [P], disp: 'gennaio–novembre', nota: 'Da cespo e da taglio. Non si scotta e non va a seme nemmeno d\'estate. 30–60 giorni.' },
  { n: 'Gentilina rossa Redial', t: 'cespo', come: [P], disp: 'gennaio–novembre', nota: 'Da cespo e da taglio, molto rustica; resiste a bremia e afide rosso. 30–60 giorni.' },
  { n: 'Mini romana da pinzimonio Novelda e Rosaine', t: 'cespo', come: [P], disp: 'febbraio–ottobre', nota: 'Piantine compatte, verdi e rosate, col cuore dolce e croccante. 45–65 giorni.' },
  { n: 'Mortarella', t: 'cespo', come: [P], disp: 'gennaio–ottobre', nota: 'Piccola romana dal cuore pieno. Niente trapianti a luglio e agosto; acqua al mattino senza bagnare le foglie.' },
  { n: 'Salanova mix a foglia riccia', t: 'cespo', come: [P], disp: 'febbraio–novembre', nota: 'Con un taglio solo si staccano tutte le foglie. Resiste a bremia e afide rosso.' },
  { n: 'Salanova mix a foglia liscia', t: 'cespo', come: [P], disp: 'gennaio–novembre', nota: 'Con un taglio solo si staccano tutte le foglie. Si mette a circa 15 cm. Resiste a bremia e afide rosso.' },
]);
agg('peperone', [
  { n: 'Papaccella', t: 'friggitello', come: [P], disp: 'marzo–giugno', nota: 'Novità, della tradizione napoletana: tondo schiacciato a polpa spessa, da ripieno e da conserva.' },
  { n: 'Topepo da riempire Indus/Twister F1', t: 'friggitello', come: [P], disp: 'marzo–giugno', nota: 'Tondo schiacciato calabrese, resiste ai virus. Raccogli presto i primi frutti e concima bene all\'inizio.' },
  { n: 'Nostrano Goccia d\'oro piacentino', t: 'corno', come: [P], disp: 'marzo–maggio', nota: 'Verde chiaro a buccia sottile, dolce e digeribile. Pianta forte e facile.' },
  { n: 'Nostrano Goccia d\'oro mantovano', t: 'corno', come: [P], disp: 'marzo–giugno', nota: 'Allungato verde chiaro a buccia sottile, sapore delicato.' },
  { n: 'Di Capriglio', t: null, come: [P], disp: 'marzo–maggio', nota: 'Varietà antica piemontese, medio-piccolo a trottola, polpa molto spessa: ottimo sottaceto. Non si scotta.' },
  { n: 'Dolce snack in 3 colori', t: 'friggitello', come: [P], disp: 'marzo–giugno', nota: 'Mini peperoni dolcissimi con pochi semi, molto produttivi, anche in vaso.' },
  { n: 'Digeribile citrino Salana F1', t: null, come: [P], disp: 'marzo–giugno', nota: 'Si raccoglie giallo limone: buccia sottile, molto digeribile, resiste ai virus. Togli i primi frutti quando sono piccoli.' },
  { n: 'Sigaretta biondo da sottaceto', t: 'friggitello', come: [P], disp: 'marzo–giugno', nota: 'Dolce, frutti lunghi 10–12 cm, produce anche in condizioni difficili.' },
  { n: 'Friggitello Torricello F1', t: 'friggitello', come: [P], disp: 'marzo–giugno', nota: 'Campano, conico da 10 cm: si usa verde o rosso.' },
]);
agg('pomodoro', [
  { n: 'Marmande scuro Cappuccino F1', t: 'grosso', come: [P], disp: 'marzo–giugno', nota: 'Novità: costoluto scuro oltre 250 g, tra i più dolci. Resiste a virus e a molte malattie delle radici.' },
  { n: 'Marmande Maryposa F1', t: 'grosso', come: [P] },
  { n: 'Marmande Degheio F1', t: 'grosso', come: [P], disp: 'febbraio–giugno', nota: 'Costoluto precoce da 200 g, resiste a molte malattie delle radici.' },
  { n: 'Costoluto fiorentino Successo F1', t: 'grosso', come: [P] },
  { n: 'Costoluto fiorentino Novoli', t: 'grosso', come: [P], disp: 'febbraio–giugno', nota: 'La selezione classica: medio-tardivo, frutti piatti molto costoluti fino a 200 g.' },
  { n: 'Super costoluto Marmito F1', t: 'grosso', come: [P], disp: 'febbraio–giugno', nota: 'Precoce, polpa croccante e poco acquosa, frutti medio-piccoli: dirada se li vuoi più grossi.' },
  { n: 'Pantano romanesco Monnalisa F1', t: 'grosso', come: [P], disp: 'marzo–giugno', nota: 'Il pomodoro romano: appena costoluto, oltre 250 g. Resiste a virus e a molte malattie.' },
  { n: 'Tondo Honey Moon F1', t: 'grosso', come: [P] },
  { n: 'Tondo a grappolo Horus F1', t: 'grosso', come: [P] },
  { n: 'Sardo Reginella F1', t: 'grosso', come: [P] },
  { n: 'Tondo da insalata Melody F1', t: 'grosso', come: [P], disp: 'febbraio–giugno', nota: 'Oltre 250 g, poco soggetto al culo nero, resiste a virus e malattie delle radici.' },
  { n: 'Tondo da insalata Web F1', t: 'grosso', come: [P], disp: 'marzo–maggio', nota: 'Molto rustico, oltre 250 g, non si spacca. Ha una delle gamme di resistenze più ampie.' },
  { n: 'Tondo da insalata Pintino F1', t: 'grosso', come: [P], disp: 'giugno–agosto', nota: 'Si trova d\'estate: è quello per i trapianti tardivi. Frutti sodi oltre 200 g.' },
  { n: 'Tondo da insalata Saraceno F1', t: 'grosso', come: [P, I], disp: 'febbraio–giugno', nota: 'Vigoroso anche in terreni difficili, frutti oltre 250 g che non si spaccano.' },
  { n: 'Tondo da insalata Eva F1', t: 'grosso', come: [P], disp: 'febbraio–giugno', nota: 'Rustico, frutti oltre 300 g con pochi semi e poca acqua: da insalata e da sugo.' },
  { n: 'Tondo da insalata Optima F1', t: 'grosso', come: [P], disp: 'febbraio–giugno', nota: 'Facile e produttivo, 250 g, poco acido: buono anche verde.' },
  { n: 'Cuore ligure rosa Rosamunda F1', t: 'grosso', come: [P] },
  { n: 'Cuore ligure Cuoresisto F1', t: 'grosso', come: [P, I], disp: 'marzo–agosto', nota: 'Medio-tardivo, frutti da 300 g che non si spaccano, pochi semi. Resiste a virus.' },
  { n: 'Cuore ligure Cicerone F1', t: 'grosso', come: [P], disp: 'marzo–giugno', nota: 'Vigoroso e molto produttivo, frutti da 250 g. Resiste a virus.' },
  { n: 'Mini San Marzano Scaltro F1', t: 'ciliegino', come: [P], disp: 'febbraio–giugno', nota: 'Frutti da 20 g a buccia sottile, da crudo e da cotto. Resiste a virus.' },
  { n: 'Ciliegino Black Cherry F1', t: 'ciliegino', come: [P], disp: 'febbraio–giugno', nota: 'Novità, ciliegino molto scuro e dolce, resiste a molte malattie delle radici.' },
  { n: 'Ciliegino giallo Star Gold F1', t: 'ciliegino', come: [P], disp: 'febbraio–giugno', nota: 'Giallo oro da 25 g, dolce e poco acido, non si spacca.' },
  { n: 'Ciliegino arancio Orangino F1', t: 'ciliegino', come: [P], disp: 'marzo–maggio', nota: 'Arancione, frutti da 15–20 g dolcissimi.' },
]);
