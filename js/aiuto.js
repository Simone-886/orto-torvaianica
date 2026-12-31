// "Serve aiuto?": il procedimento per piantare ogni coltura, passo per passo, per chi non l'ha mai fatto.
import * as R from './regole.js';
import { acquaDelTipo, ETICHETTA_ACQUA } from './varieta.js';

// ---------- Disegni dei metodi (sezione del terreno vista di lato) ----------
const SUOLO = '<rect x="0" y="40" width="160" height="52" fill="#c9a877"/><rect x="0" y="40" width="160" height="4" fill="#a8845a"/>';
const dis = (dentro, alto = 92) => `<svg viewBox="0 0 160 ${alto}" class="disegno" role="img" aria-hidden="true">${dentro}</svg>`;
const quota = (x, y1, y2, testo) => `<path d="M${x} ${y1} L${x} ${y2} M${x - 3} ${y1} L${x + 3} ${y1} M${x - 3} ${y2} L${x + 3} ${y2}" stroke="#333" stroke-width="1"/><text x="${x + 5}" y="${(y1 + y2) / 2 + 3}" font-size="8" fill="#333">${testo}</text>`;
const larga = (x1, x2, y, testo) => `<path d="M${x1} ${y} L${x2} ${y} M${x1} ${y - 3} L${x1} ${y + 3} M${x2} ${y - 3} L${x2} ${y + 3}" stroke="#333" stroke-width="1"/><text x="${(x1 + x2) / 2}" y="${y - 3}" font-size="8" fill="#333" text-anchor="middle">${testo}</text>`;
const pianta = (x, h = 22) => `<path d="M${x} 40 L${x} ${40 - h}" stroke="#2f7d32" stroke-width="2.6"/><ellipse cx="${x - 6}" cy="${44 - h}" rx="6" ry="3.4" fill="#4caf50" transform="rotate(-25 ${x - 6} ${44 - h})"/><ellipse cx="${x + 6}" cy="${44 - h}" rx="6" ry="3.4" fill="#4caf50" transform="rotate(25 ${x + 6} ${44 - h})"/>`;
export const DISEGNI_M = {
  tubero: (t) => dis(SUOLO + [36, 80, 124].map((x) => `<ellipse cx="${x}" cy="68" rx="11" ry="8" fill="#e0c08a" stroke="#9a7a4a"/><path d="M${x - 4} 61 L${x - 4} 55 M${x + 3} 61 L${x + 3} 54" stroke="#7fae5a" stroke-width="2.4" stroke-linecap="round"/>`).join('')
    + quota(148, 40, 68, '') + `<text x="100" y="56" font-size="8" fill="#333">${t.prof}</text>` + larga(36, 80, 86, t.dist) + '<text x="6" y="14" font-size="8" fill="#555">germogli verso l\'alto</text>'),
  bulbo: (t) => dis(SUOLO + [30, 63, 96, 129].map((x) => `<path d="M${x} 44 C${x + 8} 52 ${x + 7} 62 ${x} 62 C${x - 7} 62 ${x - 8} 52 ${x} 44 Z" fill="#f4efe6" stroke="#b8a98f"/>`).join('')
    + larga(30, 63, 76, t.dist) + '<text x="6" y="14" font-size="8" fill="#555">punta in alto, appena coperti</text>'),
  file: (t) => dis(SUOLO + '<path d="M0 40 L160 40" stroke="#a8845a" stroke-width="4"/><path d="M10 46 L150 46" stroke="#8a6a44" stroke-width="5" stroke-linecap="round"/>'
    + Array.from({ length: 17 }, (_, i) => `<circle cx="${14 + i * 8.2}" cy="46" r="1.8" fill="#3a2a16"/>`).join('')
    + '<path d="M10 40 L10 18 M150 40 L150 18" stroke="#8a5a2b" stroke-width="2.4"/><path d="M10 22 L150 22" stroke="#d9342b" stroke-width="1" stroke-dasharray="4 2"/>'
    + '<text x="50" y="16" font-size="8" fill="#d9342b">spago: la fila viene dritta</text>' + `<text x="6" y="72" font-size="8" fill="#333">solchetto profondo ${t.prof}, semi radi</text>`),
  postarelle: (t) => dis(SUOLO + [34, 80, 126].map((x) => `<path d="M${x - 12} 42 C${x - 8} 58 ${x + 8} 58 ${x + 12} 42 Z" fill="#8a6a44"/><circle cx="${x - 5}" cy="50" r="2.4" fill="#f1e2b8"/><circle cx="${x + 5}" cy="50" r="2.4" fill="#f1e2b8"/><circle cx="${x}" cy="53" r="2.4" fill="#f1e2b8"/>`).join('')
    + larga(34, 80, 76, t.dist) + '<text x="6" y="14" font-size="8" fill="#555">2–3 semi per buchetta, poi ne resta una</text>'),
  trapianto: () => dis(SUOLO + '<rect x="66" y="42" width="28" height="26" rx="4" fill="#5e4326"/>' + pianta(80, 26)
    + '<path d="M56 40 L66 44 M104 40 L94 44" stroke="#333" stroke-width="1.2"/><text x="100" y="58" font-size="8" fill="#333">pane di terra</text><text x="100" y="67" font-size="8" fill="#333">intero</text>'
    + '<path d="M124 12 C120 20 128 20 124 12 Z M134 20 C130 28 138 28 134 20 Z M118 24 C114 32 122 32 118 24 Z" fill="#3b8fd9"/><text x="4" y="84" font-size="8" fill="#333">premi la terra, poi bagna al piede</text>'),
  spaglio: () => dis(SUOLO + [[14, 46], [30, 49], [44, 45], [58, 50], [72, 46], [86, 49], [100, 45], [114, 50], [128, 46], [144, 49], [22, 52], [66, 53], [108, 53], [136, 52], [50, 47], [94, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#f1e2b8"/>`).join('')
    + '<path d="M30 30 C50 12 110 12 130 30" stroke="#333" stroke-width="1.2" fill="none" stroke-dasharray="4 3"/><text x="38" y="12" font-size="8" fill="#555">a mano, con un gesto largo</text>'),
  carducci: () => dis(SUOLO + '<path d="M56 42 C60 78 100 78 104 42 Z" fill="#8a6a44"/><path d="M80 66 C74 72 70 76 66 80 M80 66 C80 74 80 78 80 84 M80 66 C86 72 90 76 94 80" stroke="#e8dcc0" stroke-width="1.8" fill="none"/>'
    + '<path d="M80 68 L80 20" stroke="#6f9a4b" stroke-width="4"/><path d="M80 34 C70 28 64 22 60 14 M80 30 C90 24 96 20 100 12" stroke="#6f9a4b" stroke-width="3" fill="none" stroke-linecap="round"/>'
    + '<text x="4" y="88" font-size="8" fill="#333">buca larga, radici distese</text>'),
  zampe: (t) => dis(SUOLO + '<path d="M40 42 L48 82 L112 82 L120 42 Z" fill="#8a6a44"/><rect x="50" y="76" width="60" height="6" fill="#4a3a26"/>'
    + '<circle cx="80" cy="70" r="5" fill="#d8c8a0"/><path d="M80 70 L58 76 M80 70 L64 78 M80 70 L96 78 M80 70 L102 76 M80 70 L72 78 M80 70 L88 78" stroke="#d8c8a0" stroke-width="2"/><path d="M78 66 L78 60 M82 66 L82 58" stroke="#6aa84f" stroke-width="2.2"/>'
    + `<text x="6" y="14" font-size="8" fill="#555">radici a raggiera, gemme in alto</text><text x="4" y="64" font-size="8" fill="#333">${t.prof}</text><text x="80" y="90" font-size="7" fill="#333" text-anchor="middle">compost sul fondo</text>`),
};
// Schema delle distanze: piante sulla fila viste di lato
function disegnoDistanze(dist, tra) {
  const xs = [28, 80, 132];
  return dis(SUOLO + xs.map((x) => pianta(x, 20)).join('') + larga(28, 80, 60, dist) + `<text x="80" y="82" font-size="8" fill="#333" text-anchor="middle">tra le file: ${tra}</text>`);
}

// Come si mette in terra, secondo il metodo. {prof} = profondità, {dist} = distanza sulla fila
const METODI = {
  tubero: { nome: 'Si piantano i tuberi', passi: [
    'Tira uno spago per avere la fila dritta e apri un solco profondo {prof}.',
    'Appoggia i tuberi sul fondo, uno ogni {dist}, con i germogli rivolti in alto. Non spezzarli.',
    'Richiudi il solco con la terra, senza pressare. Non serve bagnare se il terreno è umido.'] },
  bulbo: { nome: 'Si piantano spicchi o bulbilli', passi: [
    'Tira uno spago e segna la fila.',
    'Infila ogni spicchio o bulbillo nel terreno con le dita, punta in alto, a {prof}, uno ogni {dist}.',
    'Chiudi la terra attorno e premi appena. Bagna solo se il terreno è asciutto.'] },
  file: { nome: 'Si semina in fila', passi: [
    'Tira uno spago e, seguendolo, apri un solchetto profondo {prof} con il manico della zappa.',
    'Lascia cadere i semi nel solchetto, radi e regolari. Per i semi piccoli aiutati mescolandoli con sabbia asciutta.',
    'Copri con terra fine e premi leggermente con il palmo della mano.',
    'Bagna a pioggia fine, con l\'annaffiatoio a doccetta, per non scoprire i semi.'] },
  postarelle: { nome: 'Si semina a postarelle (buchette)', passi: [
    'Segna i punti lungo la fila, uno ogni {dist}.',
    'In ogni punto fai una buchetta profonda {prof} e metti 2–3 semi, a un paio di centimetri l\'uno dall\'altro.',
    'Copri, premi appena e bagna.',
    'Quando le piantine hanno due foglie vere, tieni la più robusta e taglia le altre con le forbici.'] },
  trapianto: { nome: 'Si trapiantano le piantine', passi: [
    'Bagna le piantine nel loro vasetto un\'ora prima. Lavora la sera o con il cielo coperto.',
    'Fai una buca poco più grande del pane di terra, una ogni {dist}. Sul telo (l\'ala gocciolante sta sotto): taglia una croce nel telo sopra il gocciolatore.',
    'Sfila la piantina dal vasetto premendo dal fondo, senza tirarla per il fusto.',
    'Mettila nella buca {prof}. Riempi e premi la terra attorno con le dita.',
    'Bagna subito al piede con mezzo litro d\'acqua, anche se il terreno è umido: fa aderire la terra alle radici.'] },
  spaglio: { nome: 'Si semina a spaglio', passi: [
    'Rastrella la superficie per renderla fine e piana.',
    'Spargi i semi a mano con un movimento largo, prima in un senso e poi nell\'altro.',
    'Passa il rastrello leggero per interrarli appena e bagna a pioggia.'] },
  carducci: { nome: 'Si piantano i carducci', passi: [
    'Scava una buca larga e profonda 30 cm, una ogni {dist}, e mescola alla terra una palata di compost maturo.',
    'Metti il carduccio dritto, con le radici ben distese, interrato fino a dove partono le foglie.',
    'Premi bene la terra e bagna abbondantemente. Accorcia le foglie di un terzo: la pianta soffre meno.'] },
  zampe: { nome: 'Si piantano le "zampe"', passi: [
    'Scava un solco largo 30 cm e profondo {prof}. Sul fondo metti compost maturo coperto da un dito di terra.',
    'Appoggia le zampe una ogni {dist}, con le radici allargate a raggiera e le gemme in alto.',
    'Copri con 5–6 cm di terra. Il resto del solco si riempie poco per volta, man mano che i germogli crescono.'] },
};

// m: metodo; prof: profondità o come interrare; file: distanza tra le file (cm);
// serve: cosa procurarsi; terra: preparazione; dopo: cure delle prime settimane; pronto: come capire che è ora di raccogliere
const T = {
  pomodoro: { m: 'trapianto', prof: 'più in basso del normale, interrando il fusto fino alle prime foglie vere (non farlo se è innestata)', file: 100,
    serve: 'Piantine alte 15–20 cm, con fusto robusto e senza fiori già aperti. Tutori o canne, da mettere subito.', terra: 'Una palata di compost maturo per buca, mescolata alla terra.',
    dopo: ['Metti il tutore lo stesso giorno, a 5–8 cm dal fusto.', 'Prima legatura dopo una settimana.', 'Dopo 10–15 giorni comincia a togliere le femminelle.', 'Acqua regolare al piede, mai sulle foglie.'],
    pronto: 'Frutto colorato in modo uniforme, che si stacca con una leggera torsione.' },
  peperone: { m: 'trapianto', prof: 'con il colletto a filo terra, senza interrare il fusto', file: 80,
    serve: 'Piantine con 6–8 foglie. Canne da 1 m.', terra: 'Compost maturo nella buca. Aspetta il caldo stabile: sotto i 12–13 °C si blocca.',
    dopo: ['Tutore o recinto di canne entro le prime due settimane.', 'Togli il primo fiore e i germogli sotto la biforcazione.', 'Acqua frequente: non deve mai soffrire la sete.'],
    pronto: 'Verde: quando è sodo e lucido. Rosso o giallo: aspetta altre 2–3 settimane.' },
  melanzana: { m: 'trapianto', prof: 'con il colletto a filo terra', file: 100,
    serve: 'Piantine con 5–6 foglie (meglio innestate se il terreno è stanco). Una canna robusta da 1 m per pianta.', terra: 'Compost abbondante: è una pianta che mangia molto.',
    dopo: ['Tutore subito.', 'Controlla la dorifora ogni settimana.', 'Togli germogli e foglie sotto la prima biforcazione.'],
    pronto: 'Buccia lucida e tesa. Se diventa opaca è troppo matura e piena di semi.' },
  patata: { m: 'tubero', prof: '10 cm', file: 70,
    serve: 'Patate da seme (si comprano a sacchetti, sono controllate: quelle del supermercato spesso non germogliano). Tre settimane prima mettile in una cassetta alla luce, non al sole: fanno germogli corti e robusti.',
    terra: 'Terreno vangato e sciolto. Niente letame fresco e niente calce: favoriscono la scabbia.',
    dopo: ['Spuntano dopo 2–4 settimane.', 'Quando le piante sono alte 15–20 cm, rincalza: porta terra dai lati a formare un cumulo. Ripeti dopo due o tre settimane.', 'Controlla la dorifora e, con tempo umido, la peronospora.'],
    pronto: 'Novelle: a fine fioritura. Da conservare: quando la pianta è secca. Scava con il forcone partendo da lontano, per non infilzarle.' },
  zucchina: { m: 'postarelle', prof: '2–3 cm', file: 120,
    serve: 'Semi oppure piantine giovani con 2–3 foglie vere (se sono vecchie stentano).', terra: 'Una bella palata di compost per ogni postarella.',
    dopo: ['Se trapianti: non rompere il pane di terra, le radici sono delicate.', 'Acqua abbondante al piede.', 'Da quando produce, raccogli ogni 1–2 giorni.'],
    pronto: 'Lunga 15–20 cm, con il fiore ancora attaccato. Taglia il picciolo con il coltello.' },
  cetriolo: { m: 'postarelle', prof: '2 cm', file: 100,
    serve: 'Semi o piantine giovani. Una rete o delle canne alte 1,5–2 m.', terra: 'Compost nella postarella. Monta il sostegno prima di seminare.',
    dopo: ['Indirizza i primi tralci verso la rete.', 'Togli germogli e fiori nei primi 40–50 cm.', 'Acqua regolare: con la sete il frutto diventa amaro.'],
    pronto: 'Frutto verde uniforme, sodo, prima che ingiallisca.' },
  melone: { m: 'postarelle', prof: '2–3 cm', file: 150,
    serve: 'Semi o piantine giovani (anche innestate).', terra: 'Compost abbondante. Terreno caldo: meglio sul telo pacciamante.',
    dopo: ['Fai i tre tagli di cimatura (vedi la scheda nei tagli).', 'Lascia 3–4 frutti per pianta.', 'Riduci l\'acqua nelle ultime due settimane.'],
    pronto: 'Profuma, la buccia cambia colore e attorno al picciolo compare una piccola crepa.' },
  anguria: { m: 'postarelle', prof: '3 cm', file: 200,
    serve: 'Semi o piantine giovani (anche innestate). Molto spazio.', terra: 'Compost abbondante, pieno sole, terreno caldo.',
    dopo: ['Non si pota.', 'Lascia 2–3 frutti per pianta.', 'Non spostare i frutti.'],
    pronto: 'Il viticcio più vicino al frutto è secco e la macchia a contatto con la terra è gialla.' },
  zucca: { m: 'postarelle', prof: '3 cm', file: 200,
    serve: 'Semi grossi e pieni.', terra: 'Due palate di compost per postarella: è la pianta più affamata dell\'orto.',
    dopo: ['Cima il fusto dopo 4–5 foglie.', 'Lascia 2–3 frutti per pianta.'],
    pronto: 'Buccia dura che non si incide con l\'unghia e picciolo secco. Taglia lasciando il picciolo lungo.' },
  fagiolino: { m: 'postarelle', prof: '3 cm', file: 50,
    serve: 'Semi. Per le varietà rampicanti: canne o rete alte 2 m, montate prima.', terra: 'Niente concime: è una leguminosa, l\'azoto se lo procura da sola.',
    dopo: ['Nasce in 7–10 giorni.', 'Rincalza leggermente quando è alto 15 cm.', 'Semina di nuovo ogni tre settimane per raccogliere a lungo.'],
    pronto: 'Baccello tenero che si spezza di netto, prima che si vedano i semi gonfi.' },
  fagiolo: { m: 'postarelle', prof: '3–4 cm', file: 60,
    serve: 'Semi. Canne alte 2 m per le varietà rampicanti.', terra: 'Niente concime azotato.',
    dopo: ['Rincalza quando è alto 15–20 cm.', 'Accompagna i fusti attorno alle canne.'],
    pronto: 'Da sgranare freschi: baccello gonfio e colorato. Secchi: baccello secco che fruscia.' },
  fava: { m: 'postarelle', prof: '5 cm', file: 60,
    serve: 'Semi di fava (meglio se tenuti a bagno una notte).', terra: 'Niente concime. Terreno lavorato, anche pesante: le fave lo sopportano.',
    dopo: ['Nasce in 2–3 settimane e passa l\'inverno bassa.', 'A fine inverno rincalza e metti paletti e spago ai lati della fila contro il vento.', 'In piena fioritura taglia le punte.'],
    pronto: 'Baccello gonfio e ancora verde lucido; il seme ha l\'occhio chiaro.' },
  pisello: { m: 'file', prof: '3–4 cm', file: 60,
    serve: 'Semi. Rete o rami secchi come sostegno.', terra: 'Niente concime. Semina in fila doppia, con la rete in mezzo.',
    dopo: ['Un seme ogni 4–5 cm.', 'Rincalza quando è alto 10 cm.', 'Guidalo verso la rete: poi si attacca da solo.'],
    pronto: 'Baccello pieno ma ancora liscio e verde brillante.' },
  aglio: { m: 'bulbo', prof: '3–4 cm', file: 30,
    serve: 'Teste d\'aglio da seme. Dividile in spicchi il giorno stesso, tenendo solo quelli esterni e più grossi, con la loro pellicina.', terra: 'Terreno sciolto e senza ristagni. Nessun concime fresco.',
    dopo: ['Spunta in 2–3 settimane.', 'Tieni pulito dalle erbe: non sopporta la concorrenza.', 'Niente acqua nell\'ultimo mese.'],
    pronto: 'Metà delle foglie è secca. Estrai con la vanga e fai asciugare all\'ombra una settimana.' },
  cipolla: { m: 'bulbo', prof: 'appena coperti, con la punta a filo terra', file: 30,
    serve: 'Bulbilli (cipolline da piantare) oppure piantine in mazzetti.', terra: 'Terreno fine e sciolto. Nessun concime fresco.',
    dopo: ['Se usi le piantine: interrale solo 2–3 cm, accorciando un po\' radici e foglie.', 'Sarchia spesso.', 'Sospendi l\'acqua quando le foglie si piegano.'],
    pronto: 'Foglie piegate e ingiallite da sole. Lascia asciugare i bulbi qualche giorno prima di riporli.' },
  porro: { m: 'trapianto', prof: '10–15 cm, in un buco fatto con un bastone', file: 40,
    serve: 'Piantine grosse come una matita, in mazzetti.', terra: 'Terreno profondo e lavorato, concimato per la coltura precedente o con compost ben maturo.',
    dopo: ['Bagna nel buco senza riempirlo di terra: si chiude da solo.', 'Rincalza due o tre volte.', 'Acqua regolare d\'estate.'],
    pronto: 'Quando il fusto è grosso almeno due dita. Resta in campo tutto l\'inverno: si raccoglie quando serve.' },
  scalogno: { m: 'bulbo', prof: 'appena coperti, con la punta a filo terra', file: 30,
    serve: 'Bulbilli di scalogno da piantare.', terra: 'Terreno sciolto e senza ristagni. Nessun concime fresco.',
    dopo: ['Sarchia spesso.', 'Poca acqua, e niente negli ultimi 15 giorni.'],
    pronto: 'Foglie ingiallite e piegate. Fai asciugare i mazzetti all\'ombra prima di riporli.' },
  lattuga: { m: 'trapianto', prof: 'con il colletto a filo terra: se lo interri marcisce', file: 35,
    serve: 'Piantine in vaschetta, con 4–5 foglie.', terra: 'Terreno fine con un po\' di compost.',
    dopo: ['Proteggi dalle lumache i primi giorni.', 'Acqua poca e spesso.', 'Trapianta ogni 2–3 settimane per averne sempre.'],
    pronto: 'Cespo pieno e sodo, prima che il centro si allunghi.' },
  catalogna: { m: 'trapianto', prof: 'con il colletto a filo terra', file: 40,
    serve: 'Piantine, a fine estate.', terra: 'Compost maturo.',
    dopo: ['Acqua regolare finché arrivano le piogge.', 'Sarchia.'],
    pronto: 'Cespo alto e, per le puntarelle, germogli centrali gonfi.' },
  radicchio: { m: 'trapianto', prof: 'con il colletto a filo terra', file: 35,
    serve: 'Piantine, a fine estate.', terra: 'Terreno fine, poco concime.',
    dopo: ['Acqua regolare fino all\'autunno.', 'Il freddo colora e chiude il cespo.'],
    pronto: 'Cespo chiuso e sodo.' },
  bietola: { m: 'file', prof: '2–3 cm', file: 40,
    serve: 'Semi (ogni "seme" è un grappolino da cui nascono 2–3 piantine) o piantine.', terra: 'Compost maturo.',
    dopo: ['Dirada a una pianta ogni 20–25 cm.', 'Acqua regolare.'],
    pronto: 'Foglie esterne alte 25–30 cm: staccale alla base e lascia il cuore.' },
  spinacio: { m: 'file', prof: '2 cm', file: 25,
    serve: 'Semi.', terra: 'Terreno fresco e ricco. Va seminato con il fresco: in estate va subito a seme.',
    dopo: ['Dirada a 5–8 cm.', 'Tieni umido.'],
    pronto: 'Foglie grandi come una mano: raccogli le esterne o taglia sopra il colletto.' },
  rucola: { m: 'file', prof: '1 cm', file: 20,
    serve: 'Semi.', terra: 'Terreno fine. Nessun concime.',
    dopo: ['Nasce in pochi giorni.', 'Copri con un velo se compaiono i forellini dell\'altica.'],
    pronto: 'Foglie di 8–10 cm, dopo 30–40 giorni. Taglia a 2–3 cm da terra: ricaccia.' },
  ravanello: { m: 'file', prof: '1 cm', file: 15,
    serve: 'Semi.', terra: 'Terreno fine e fresco.',
    dopo: ['Dirada a 3–4 cm.', 'Acqua regolare: con la sete diventa piccante e spugnoso.', 'Semina ogni 15 giorni.'],
    pronto: 'Dopo 25–35 giorni, quando la radice spunta dal terreno grossa come una noce.' },
  carota: { m: 'file', prof: '1 cm', file: 25,
    serve: 'Semi (sono piccolissimi: mescolali con sabbia).', terra: 'Terreno vangato in profondità, fine e senza sassi. Niente letame.',
    dopo: ['Nasce lenta, in 2–3 settimane: tieni sempre umido, anche coprendo con un telo leggero.', 'Dirada a 4–5 cm quando ha 3–4 foglie.', 'Copri di terra le spalle che spuntano.'],
    pronto: 'Dopo 3–4 mesi: scosta la terra e guarda il diametro della radice.' },
  finocchio: { m: 'trapianto', prof: 'con il colletto a filo terra', file: 50,
    serve: 'Piantine, in piena estate per il raccolto autunnale.', terra: 'Compost maturo. Terreno fresco.',
    dopo: ['Acqua costante: con gli sbalzi va a seme.', 'Rincalza quando il grumolo è grande come un uovo.'],
    pronto: 'Grumolo bianco e sodo, grande come un pugno.' },
  cavolfiore: { m: 'trapianto', prof: 'interrando il fusto fino alle prime foglie', file: 70,
    serve: 'Piantine con 4–5 foglie, in estate.', terra: 'Compost abbondante: è molto esigente.',
    dopo: ['Acqua abbondante in agosto.', 'Rincalza dopo tre settimane.', 'Controlla i bruchi sotto le foglie.', 'Copri la testa con le foglie quando si forma.'],
    pronto: 'Testa compatta e bianca, prima che i fiori si aprano.' },
  broccolo: { m: 'trapianto', prof: 'interrando il fusto fino alle prime foglie', file: 70,
    serve: 'Piantine con 4–5 foglie, in estate.', terra: 'Compost abbondante.',
    dopo: ['Acqua abbondante in agosto.', 'Rincalza dopo tre settimane.', 'Controlla i bruchi.'],
    pronto: 'Testa compatta con le punte ben chiuse. Taglia con 10 cm di gambo.' },
  cavolo: { m: 'trapianto', prof: 'interrando il fusto fino alle prime foglie', file: 60,
    serve: 'Piantine con 4–5 foglie, in estate.', terra: 'Compost abbondante.',
    dopo: ['Acqua abbondante finché arrivano le piogge.', 'Rincalza: resiste meglio al vento.', 'Controlla i bruchi della cavolaia.'],
    pronto: 'Verza e cappuccio: testa dura al tatto. Cavolo nero: foglie dal basso, meglio dopo i primi freddi.' },
  cime_di_rapa: { m: 'file', prof: '1 cm', file: 40,
    serve: 'Semi (scegli la varietà: quarantina, sessantina, novantina sono i giorni che impiega).', terra: 'Terreno fine, poco concime.',
    dopo: ['Dirada a 20–25 cm.', 'Acqua regolare a fine estate.'],
    pronto: 'Germoglio centrale formato, con i fiori ancora chiusi.' },
  sedano: { m: 'trapianto', prof: 'con il colletto a filo terra', file: 40,
    serve: 'Piantine.', terra: 'Compost abbondante e terreno sempre fresco.',
    dopo: ['Molta acqua, spesso.', 'Per averlo bianco: lega e fascia le coste due settimane prima della raccolta.'],
    pronto: 'Coste lunghe 30–40 cm. Si possono staccare anche una alla volta.' },
  mais: { m: 'postarelle', prof: '4 cm', file: 70,
    serve: 'Semi di mais dolce.', terra: 'Compost. Semina in blocco di almeno 3–4 file corte, non in una fila sola: si impollina con il vento.',
    dopo: ['Rincalza quando è alto 30–40 cm.', 'Acqua abbondante quando escono le barbe.'],
    pronto: 'Barbe secche e marroni; schiacciando un chicco esce un succo lattiginoso.' },
  basilico: { m: 'trapianto', prof: 'con il colletto a filo terra', file: 30,
    serve: 'Piantine. Le vaschette piene vanno divise in ciuffi di 3–4 piantine.', terra: 'Compost maturo, caldo stabile.',
    dopo: ['Bagna al piede, la mattina.', 'Cima sopra una coppia di foglie e togli i fiori.'],
    pronto: 'Quando ha 5–6 coppie di foglie: raccogli le cime, non le singole foglie.' },
  prezzemolo: { m: 'file', prof: '1 cm', file: 25,
    serve: 'Semi (tenuti a bagno una notte nascono prima).', terra: 'Terreno fine e fresco, anche a mezz\'ombra.',
    dopo: ['Nasce molto lento: anche 3–4 settimane, tieni umido.', 'Dirada a 10–15 cm.'],
    pronto: 'Gambi di 15–20 cm: taglia quelli esterni alla base.' },
  carciofo: { m: 'carducci', prof: '', file: 120,
    serve: 'Carducci con un po\' di radici, presi da una carciofaia sana o comprati.', terra: 'È una coltura che resta 5–7 anni: scegli un posto fisso, al sole.',
    dopo: ['Acqua regolare il primo anno.', 'Ogni anno lascia 2–3 germogli per pianta e togli gli altri.'],
    pronto: 'Capolino chiuso e sodo, con il gambo ancora tenero. Prima quello centrale, poi i laterali.' },
  fragola: { m: 'trapianto', prof: 'con il colletto esattamente a filo terra, né sopra né sotto', file: 40,
    serve: 'Piantine, in autunno o a fine inverno.', terra: 'Compost maturo. Meglio sul telo pacciamante o con paglia sotto.',
    dopo: ['Acqua regolare.', 'Taglia gli stoloni durante la produzione.'],
    pronto: 'Frutto rosso fino al picciolo. Raccogli con il picciolo, la mattina.' },
  asparago: { m: 'zampe', prof: '20–25 cm', file: 150,
    serve: 'Zampe di asparago di 1–2 anni, a fine inverno.', terra: 'Posto fisso al sole: l\'asparagiaia dura 10–15 anni.',
    dopo: ['Riempi il solco poco per volta durante la prima estate.', 'Nessuna raccolta per i primi due anni.', 'In autunno taglia la vegetazione secca.'],
    pronto: 'Dal terzo anno: turioni alti 15–20 cm, per 6–8 settimane in primavera.' },
  olivo: { m: 'trapianto', prof: 'come nel vaso: il colletto a filo terra', file: 600,
    serve: 'Una pianta di 2–3 anni in vaso, un tutore robusto e un legaccio morbido.', terra: 'Posto fisso in pieno sole, terreno che non trattiene acqua. Buca larga, senza concime fresco a contatto con le radici.',
    dopo: ['Bagna abbondante subito, poi ogni 7–10 giorni nella prima estate.', 'Tieni pulito dalle erbe un cerchio di mezzo metro attorno al tronco.', 'Controlla il legaccio ogni tanto: non deve strozzare il fusto.'],
    pronto: 'Le prime olive dopo 3–5 anni. Si raccolgono tra ottobre e novembre, quando cambiano colore da verde a violaceo.' },
  sovescio: { m: 'spaglio', prof: '', file: 0,
    serve: 'Miscuglio di semi (favino, veccia e avena), circa 15–20 g per metro quadrato.', terra: 'Basta una passata leggera sulle parti libere, da ottobre a fine gennaio.',
    dopo: ['Non serve altro fino a primavera.'],
    pronto: 'Non si raccoglie: ai primi boccioli ancora chiusi si falcia e si interra. Poi un mese di riposo.' },
};

const cm = (n) => (n >= 100 ? `${String(n / 100).replace('.', ',')} m` : `${n} cm`);

// Restituisce i passi: [{ icona, titolo, testo?, lista? }]
T.peperoncino = { ...T.peperone, serve: 'Piantine con 6–8 foglie. Un tutore corto. Guanti per i più piccanti.' };
export function passiImpianto(specie, passoCm = 50, tipoV = null) {
  const c = R.COLTURE[specie]; const t = T[specie];
  if (!c || !t) return null;
  const metodo = METODI[t.m];
  const dist = (tipoV && tipoV.dist) || R.DISTANZE[specie] || 30;
  const quando = [];
  if (c.semina.length) quando.push(`${t.m === 'tubero' ? 'Si piantano i tuberi' : t.m === 'bulbo' ? 'Si piantano' : 'Si semina'} ${R.periodo(c.semina)}.`);
  if (c.trapianto.length) quando.push(`${t.m === 'carducci' || t.m === 'zampe' ? 'Si mette a dimora' : 'Le piantine si trapiantano'} ${R.periodo(c.trapianto)}.`);
  const ogni = Math.max(1, Math.round(dist / passoCm)); const per = dist < passoCm ? Math.max(1, Math.round(passoCm / dist)) : 1;
  const suiFori = t.file === 0 ? null
    : per > 1 ? `Con i fori del gocciolatore ogni ${passoCm} cm: circa ${per} piante vicino a ogni foro.`
      : ogni > 1 ? `Con i fori del gocciolatore ogni ${passoCm} cm: una pianta ogni ${ogni} fori.`
        : `Con i fori del gocciolatore ogni ${passoCm} cm: una pianta a ogni foro.`;
  const riempi = (x) => x.replace('{prof}', t.prof || '').replace('{dist}', cm(dist));
  return [
    { icona: '📅', titolo: 'Quando', lista: [...quando, 'Controlla le previsioni: niente gelate in arrivo e terreno non fradicio. Dopo una pioggia aspetta un paio di giorni.'] },
    { icona: '🧺', titolo: 'Cosa ti serve', lista: [t.serve, 'Attrezzi: zappa o vanga, rastrello, uno spago con due picchetti, annaffiatoio.'] },
    tipoV ? { icona: '🏷️', titolo: `Il tuo tipo: ${tipoV.nome.toLowerCase()}`, lista: tipoV.cambia, nota: `Per esempio: ${tipoV.esempi.join(', ')}.` } : null,
    { icona: '⛏️', titolo: 'Prepara il terreno', lista: ['Togli erbe e sassi e lavora la terra per una ventina di centimetri, finché è sciolta.', t.terra, 'Pareggia con il rastrello.'] },
    t.file === 0 ? null : { icona: '📏', titolo: 'Le distanze', disegno: dist >= 15 ? disegnoDistanze(cm(dist), cm(t.file)) : '', lista: [`Sulla fila: ${dist < 15 ? 'una pianta ogni ' + cm(dist) + ' (dopo il diradamento)' : 'una pianta ogni ' + cm(dist)}.`, `Tra una fila e l'altra: ${cm(t.file)}.`, suiFori] },
    { icona: '🌱', titolo: metodo.nome, lista: metodo.passi.map(riempi), disegno: DISEGNI_M[t.m]({ prof: t.prof && t.prof.length < 12 ? t.prof : '', dist: cm(dist) }),
      video: `come ${t.m === 'trapianto' ? 'trapiantare' : t.m === 'file' || t.m === 'postarelle' || t.m === 'spaglio' ? 'seminare' : 'piantare'} ${c.nome.split(' (')[0].split(' /')[0].toLowerCase()} orto` },
    { icona: '💧', titolo: 'Nelle prime settimane', lista: [...t.dopo.filter((r) => !(tipoV?.togli || []).some((w) => r.includes(w))), ...(tipoV ? tipoV.cambia.slice(0, 2).filter((r) => (tipoV.togli || []).length) : []),
      `Acqua: ${ETICHETTA_ACQUA[acquaDelTipo(specie, tipoV).livello]}. ${acquaDelTipo(specie, tipoV).nota}`] },
    { icona: '🧑‍🌾', titolo: 'Quando si raccoglie', lista: [c.raccolta.length ? `Periodo: ${R.periodo(c.raccolta)}${c.giorni ? `, dopo circa ${c.giorni[0]}–${c.giorni[1]} giorni` : ''}.` : null, t.pronto].filter(Boolean) },
  ].filter(Boolean);
}
export const haAiuto = (specie) => !!T[specie];

export const linkVideo = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
