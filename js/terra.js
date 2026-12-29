// Compost, pacciamatura, concimi e semenzaio: dosi e tempi.
// Sono valori indicativi da manuale di orticoltura, adattati al litorale laziale: sul sito sono presentati come stime.
import { aggiungiGiorni, giorniTra } from './regole.js';

// ---- Compost ----
// Mesi indicativi perché un cumulo sia pronto, secondo il mese di avvio (d'inverno lavora piano)
const MESI_COMPOST = [8, 7, 6, 5, 5, 5, 5, 6, 7, 8, 8, 8];
export const OGNI_GIRO = 25;   // giorni tra un rivoltamento e l'altro
export const PREFISSO_COMPOST = 'Compost';
export const eCompost = (ric) => ric.tipo === 'manutenzione' && String(ric.titolo || '').startsWith(PREFISSO_COMPOST);
export const avvioCompost = (ric) => (String(ric.note || '').match(/(\d{4}-\d{2}-\d{2})/) || [])[1] || ric.dal;
export function statoCompost(ric, attivita, oggi) {
  const avvio = avvioCompost(ric);
  const mesi = MESI_COMPOST[Number(avvio.slice(5, 7)) - 1];
  const pronto = aggiungiGiorni(avvio, mesi * 30);
  const giri = attivita.filter((a) => a.ricorrenza_id === ric.id).map((a) => a.data).sort();
  const eta = Math.max(0, giorniTra(avvio, oggi));
  const fase = eta < 30 ? 'Sta scaldando: nei primi giorni dentro deve essere caldo al tatto.'
    : eta < mesi * 15 ? 'A metà strada: si abbassa e scurisce.'
      : eta < mesi * 30 ? 'Sta maturando: ormai va rivoltato poco.' : 'Dovrebbe essere pronto: scuro, sbriciolato, con odore di bosco.';
  return { avvio, mesi, pronto, giri, eta, fase, percento: Math.min(100, Math.round((eta / (mesi * 30)) * 100)) };
}
export const RICETTA_COMPOST = {
  secco: ['foglie secche', 'paglia', 'cartone senza stampa a pezzi', 'rametti tritati', 'segatura non trattata (poca)'],
  verde: ['erba tagliata', 'scarti crudi di frutta e verdura', 'piante dell\'orto a fine ciclo', 'fondi di caffè', 'letame'],
  no: ['piante malate ed erbacce con il seme, se il cumulo non scalda (vedi sotto)', 'carne, pesce, cibi cotti', 'bucce di agrumi in quantità', 'cenere di carbonella'],
};
// Quanto compost dà un cumulo: perde circa metà del volume; 1 m³ maturo ≈ 500 kg
export function resaCumulo(l, p, h) { const m3 = l * p * h; return { m3, kg: Math.round(m3 * 0.5 * 500 / 10) * 10 }; }

// ---- Concimi di fondo: dose per metro quadro ----
export const FONDO = {
  compost:   { nome: 'Compost maturo', icona: '🍂', kg: [3, 4], come: 'Uno strato di 2–3 cm sparso su tutto, poi una passata leggera di motozappa.', quando: 'Fine gennaio – febbraio per la metà estiva, settembre per quella invernale.' },
  letame:    { nome: 'Letame maturo', icona: '🐄', kg: [3, 4], come: 'Deve essere vecchio di almeno 8–10 mesi, scuro e senza odore forte. Si interra con la motozappa.', quando: 'Almeno un mese prima di piantare. Mai fresco, e mai prima di aglio, cipolle e carote.' },
  pellettato: { nome: 'Stallatico pellettato', icona: '🟤', kg: [0.2, 0.3], come: 'Si sparge a mano e si interra nei primi 10 cm. È letame essiccato: comodo, ma dà meno sostanza al terreno del compost.', quando: 'Due–tre settimane prima di piantare.' },
  cenere:    { nome: 'Cenere di legna', icona: '🔥', kg: [0.05, 0.1], come: 'Solo legna non trattata. Porta potassio e alza il pH: poca e non tutti gli anni. Mai insieme al letame.', quando: 'In inverno, a terreno nudo.' },
};
// Quanto chiede ogni ortaggio: 1 = dose piena, 0.5 = mezza, 0 = niente
const FAME = {
  pomodoro: 1, peperone: 1, peperoncino: 1, melanzana: 1, zucchina: 1, cetriolo: 1, melone: 1, anguria: 1, zucca: 1, patata: 1, mais: 1, cavolfiore: 1, broccolo: 1, cavolo: 1, sedano: 1, carciofo: 1,
  lattuga: 0.5, catalogna: 0.5, radicchio: 0.5, bietola: 0.5, spinacio: 0.5, rucola: 0.5, finocchio: 0.5, cime_di_rapa: 0.5, basilico: 0.5, prezzemolo: 0.5, fragola: 0.5, asparago: 0.5, olivo: 0.5,
  aglio: 0.3, cipolla: 0.3, scalogno: 0.3, porro: 0.5, carota: 0.3, ravanello: 0.3, aromatiche: 0.3,
  fava: 0, pisello: 0, fagiolino: 0, fagiolo: 0, sovescio: 0,
};
export const fameDi = (specie) => (specie in FAME ? FAME[specie] : 0.5);
export const etichettaFame = (f) => (f >= 1 ? 'dose piena' : f >= 0.5 ? 'mezza dose' : f > 0 ? 'poco, e solo compost ben maturo' : 'niente: l\'azoto lo prende da sola');
export const COPERTURA = {
  1: 'Dai primi frutti, un concime ricco di potassio ogni 2–3 settimane, anche sciolto nell\'acqua della goccia.',
  0.5: 'Di solito non serve altro. Se le foglie ingialliscono, un concime liquido leggero una volta.',
  0.3: 'Niente durante la crescita.',
  0: 'Niente. Troppo azoto fa solo foglie e pochi baccelli.',
};
export function doseFondo(prodotto, m2, fame = 1) {
  const p = FONDO[prodotto]; if (!p || !m2) return null;
  const k = prodotto === 'cenere' ? 1 : fame;
  const giro = (x) => (x >= 20 ? Math.round(x / 5) * 5 : Math.round(x * 2) / 2);
  return { min: giro(p.kg[0] * m2 * k), max: giro(p.kg[1] * m2 * k) };
}

// ---- Pacciamatura con paglia ----
// Una balla piccola (15–20 kg) copre circa 10 m² con 5–8 cm
export function paglia(m2) { return { balle: Math.max(1, Math.ceil(m2 / 10)), kg: Math.round(m2 * 1.7) }; }

// ---- Semenzaio: dal seme alla piantina ----
// germ = giorni per spuntare, temp = °C per germinare, sett = settimane dal seme al trapianto,
// prof = profondità in cm, quando = quando seminare in semenzaio sul litorale laziale
export const SEMENZAIO = {
  pomodoro:    { germ: [6, 10], temp: [20, 25], sett: [6, 8], prof: 0.5, quando: 'da metà febbraio a fine marzo, al caldo', nota: 'Quando ha due foglie vere si sposta in un vasetto più grande, interrando il fusto fino alle prime foglie.' },
  peperone:    { germ: [10, 20], temp: [25, 28], sett: [8, 10], prof: 0.5, quando: 'da fine gennaio a fine febbraio, al caldo', nota: 'Lento e freddoloso: senza 25 °C costanti spunta male. Qui il tappetino riscaldante serve davvero.' },
  peperoncino: { germ: [10, 25], temp: [26, 30], sett: [9, 12], prof: 0.5, quando: 'da metà gennaio a febbraio, al caldo', nota: 'I più piccanti sono i più lenti: possono metterci anche tre–quattro settimane a spuntare.' },
  melanzana:   { germ: [8, 14], temp: [24, 28], sett: [8, 10], prof: 0.5, quando: 'febbraio, al caldo', nota: 'Come il peperone: vuole caldo costante.' },
  zucchina:    { germ: [4, 7], temp: [20, 25], sett: [3, 4], prof: 2, quando: 'da metà marzo ad aprile', nota: 'Seme grande: uno per vasetto, messo di taglio. Cresce in fretta, non seminarla troppo presto.' },
  cetriolo:    { germ: [4, 7], temp: [22, 26], sett: [3, 4], prof: 1.5, quando: 'da fine marzo ad aprile', nota: 'Uno per vasetto: non ama che gli si tocchino le radici.' },
  melone:      { germ: [5, 8], temp: [24, 28], sett: [4, 5], prof: 1.5, quando: 'da fine marzo ad aprile, al caldo', nota: 'Vasetto singolo, radici delicate.' },
  anguria:     { germ: [5, 10], temp: [24, 28], sett: [4, 5], prof: 2, quando: 'da fine marzo ad aprile, al caldo', nota: 'Vasetto singolo, radici delicate.' },
  zucca:       { germ: [5, 8], temp: [20, 25], sett: [3, 4], prof: 2, quando: 'aprile', nota: 'Seme di taglio, uno per vasetto.' },
  lattuga:     { germ: [3, 6], temp: [15, 20], sett: [4, 5], prof: 0.3, quando: 'da febbraio a maggio e da fine agosto a ottobre', nota: 'Sopra i 25 °C non spunta: d\'estate tienila all\'ombra e al fresco.' },
  bietola:     { germ: [6, 10], temp: [15, 22], sett: [4, 5], prof: 1.5, quando: 'da febbraio ad aprile e da agosto a settembre', nota: 'Ogni "seme" è un grumo: ne escono due o tre piantine, tieni la più forte.' },
  basilico:    { germ: [6, 10], temp: [20, 25], sett: [5, 6], prof: 0.3, quando: 'da marzo a maggio, al caldo', nota: 'Seme appena coperto. Tre–quattro semi per vasetto: si trapianta a ciuffo.' },
  prezzemolo:  { germ: [15, 25], temp: [15, 22], sett: [8, 10], prof: 0.5, quando: 'da febbraio ad aprile', nota: 'Lentissimo a spuntare: tieni umido e abbi pazienza.' },
  sedano:      { germ: [15, 20], temp: [18, 22], sett: [10, 12], prof: 0.1, quando: 'febbraio – marzo', nota: 'Seme minuscolo che vuole luce: si appoggia sulla terra senza coprirlo.' },
  cavolfiore:  { germ: [4, 7], temp: [18, 24], sett: [5, 6], prof: 1, quando: 'da metà giugno a luglio, all\'ombra', nota: 'Si semina d\'estate per raccogliere d\'inverno: tienilo al fresco e bagnato.' },
  broccolo:    { germ: [4, 7], temp: [18, 24], sett: [5, 6], prof: 1, quando: 'da metà giugno a luglio, all\'ombra', nota: 'Come il cavolfiore.' },
  cavolo:      { germ: [4, 7], temp: [18, 24], sett: [5, 6], prof: 1, quando: 'da giugno ad agosto, all\'ombra', nota: 'Come il cavolfiore.' },
  finocchio:   { germ: [7, 12], temp: [18, 22], sett: [4, 5], prof: 1, quando: 'da fine giugno ad agosto', nota: 'Trapiantalo giovane, con il pane di terra intero.' },
  cipolla:     { germ: [8, 12], temp: [15, 20], sett: [8, 10], prof: 1, quando: 'agosto – settembre (invernali) o gennaio – febbraio', nota: 'Si semina fitta e si trapianta quando è grossa come una matita.' },
  porro:       { germ: [10, 14], temp: [15, 20], sett: [10, 12], prof: 1, quando: 'da febbraio ad aprile', nota: 'Si semina fitto e si trapianta quando è grosso come una matita.' },
  radicchio:   { germ: [4, 7], temp: [18, 22], sett: [4, 5], prof: 0.5, quando: 'da giugno ad agosto', nota: '' },
  catalogna:   { germ: [4, 7], temp: [18, 22], sett: [4, 5], prof: 0.5, quando: 'da giugno ad agosto', nota: '' },
};
// Questi si seminano direttamente nel terreno: il semenzaio non conviene
export const SEMINA_IN_CAMPO = ['fava', 'pisello', 'fagiolino', 'fagiolo', 'carota', 'ravanello', 'rucola', 'spinacio', 'aglio', 'scalogno', 'patata', 'cime_di_rapa', 'mais'];
export const haSemenzaio = (specie) => specie in SEMENZAIO;

export const PREFISSO_SEMINA = '🌱 Semenzaio';
// Una semina in semenzaio è salvata come nota nel registro: "🌱 Semenzaio · pomodoro · 40 · San Marzano"
export const notaSemina = (specie, quanti, varieta) => [PREFISSO_SEMINA, specie, quanti || '', (varieta || '').replace(/·/g, ' ')].join(' · ').replace(/( · )+$/, '');
export function leggiSemina(a) {
  if (a.tipo !== 'nota' || !String(a.note || '').startsWith(PREFISSO_SEMINA)) return null;
  const [, specie, quanti, varieta] = a.note.split(' · ').map((x) => x.trim());
  if (!haSemenzaio(specie)) return null;
  return { id: a.id, lotto_id: a.lotto_id, data: a.data, specie, quanti: Number(quanti) || null, varieta: varieta || '' };
}
export function statoSemina(s, oggi) {
  const d = SEMENZAIO[s.specie]; const eta = giorniTra(s.data, oggi);
  const spuntaDa = aggiungiGiorni(s.data, d.germ[0]), spuntaA = aggiungiGiorni(s.data, d.germ[1]);
  const prontaDa = aggiungiGiorni(s.data, d.sett[0] * 7), prontaA = aggiungiGiorni(s.data, d.sett[1] * 7);
  const fase = eta < d.germ[0] ? 'Sotto terra: tieni umido e al caldo.'
    : eta <= d.germ[1] ? 'Dovrebbe spuntare in questi giorni.'
      : eta < d.sett[0] * 7 - 10 ? 'Sta crescendo: tanta luce, acqua da sotto, e una per vasetto.'
        : eta < d.sett[0] * 7 ? 'Quasi pronta: comincia ad abituarla all\'aperto, qualche ora al giorno per una settimana.'
          : eta <= d.sett[1] * 7 ? 'Pronta da trapiantare.' : 'È ora di metterla nell\'orto: in vasetto non può più crescere.';
  return { eta, spuntaDa, spuntaA, prontaDa, prontaA, fase, pronta: eta >= d.sett[0] * 7 };
}

// ---- Tenere i semi dalle proprie piante ----
export const SEMI_PROPRI = [
  ['🫘', 'Fave, piselli, fagioli, fagiolini', 'I più facili. Lascia qualche pianta bella senza raccogliere: i baccelli devono seccare sulla pianta finché diventano scuri e scricchiolano. Sgrana, fai asciugare ancora una settimana all\'ombra. Durano 3–4 anni.'],
  ['🍅', 'Pomodoro', 'Scegli un frutto ben maturo di una pianta sana. Spremi i semi con il loro gel in un bicchiere, aggiungi un dito d\'acqua e lascia 2–3 giorni finché fa una patina. Sciacqua in un colino, asciuga su un piatto (non sulla carta, si attaccano). Durano 4–5 anni.'],
  ['🌶️', 'Peperone e peperoncino', 'Frutto completamente maturo, del suo colore finale. Apri, stacca i semi e falli asciugare una settimana all\'ombra. Con i piccanti usa i guanti. Durano 3 anni.'],
  ['🥬', 'Lattuga', 'Lascia andare a fiore una pianta: fa un fusto alto con pennacchi bianchi. Quando sono secchi, scuotili in un sacchetto di carta. Durano 3 anni.'],
  ['🌿', 'Basilico e prezzemolo', 'Lascia seccare le spighe dei fiori sulla pianta, poi sbriciolale tra le mani sopra un foglio.'],
];
export const SEMI_NO = [
  ['Piantine comprate "F1" o innestate', 'Quasi tutte le piantine da vivaio sono ibridi F1: i semi dei loro frutti danno piante diverse dalla madre, spesso peggiori. Vale la pena solo con varietà non ibride.'],
  ['Zucchine, zucche, meloni, cetrioli', 'Si incrociano tra loro con le api: dai semi può uscire qualsiasi cosa, a volte frutti amari da non mangiare.'],
];
export const SEMI_CONSERVA = 'Semi ben asciutti, in bustine di carta con scritto nome e anno, dentro un barattolo chiuso in un posto fresco e buio. Caldo e umidità li rovinano in fretta.';

// ---------- Scorte di semi ----------
// Una bustina di semi che hai in casa è salvata come nota nel registro:
// "🌰 Scorta semi · fava · 480 · semi · 2026 · Aguadulce"
export const PREFISSO_SCORTA = '🌰 Scorta semi';
export const UNITA_SEMI = { semi: 'semi', bustine: 'bustine', grammi: 'grammi' };
export const notaScorta = (specie, quanti, unita, anno, varieta) => [PREFISSO_SCORTA, specie, quanti || '', unita in UNITA_SEMI ? unita : 'semi', anno || '', (varieta || '').replace(/·/g, ' ').trim()].join(' · ').replace(/( · )+$/, '');
export const eScorta = (a) => a.tipo === 'nota' && String(a.note || '').startsWith(PREFISSO_SCORTA);
export function leggiScorta(a) {
  if (!eScorta(a)) return null;
  const [, specie, quanti, unita, anno, varieta] = a.note.split(' · ').map((x) => x.trim());
  if (!specie) return null;
  return { id: a.id, lotto_id: a.lotto_id, data: a.data, specie, quanti: Number(String(quanti || '').replace(',', '.')) || 0, unita: unita in UNITA_SEMI ? unita : 'semi', anno: Number(anno) || null, varieta: varieta || '' };
}
// Per quanti anni un seme ben conservato nasce ancora bene. Valori indicativi, di uso comune tra gli orticoltori:
// dipendono molto da come sono stati tenuti (asciutto, fresco, buio).
export const DURATA_SEMI = {
  cipolla: 2, porro: 2, prezzemolo: 2, mais: 2, scalogno: 2,
  peperone: 3, peperoncino: 3, carota: 3, pisello: 3, fagiolo: 3, fagiolino: 3, spinacio: 3, lattuga: 3, finocchio: 3,
  pomodoro: 4, melanzana: 4, fava: 4, cavolo: 4, cavolfiore: 4, broccolo: 4, cime_di_rapa: 4, rucola: 4, ravanello: 4, bietola: 4, basilico: 4,
  zucchina: 5, zucca: 5, cetriolo: 5, melone: 5, anguria: 5, sedano: 5,
};
export const durataSemi = (specie) => DURATA_SEMI[specie] || 3;
export function statoScorta(s, annoOggi) {
  const durata = durataSemi(s.specie);
  if (!s.anno) return { livello: 'ignoto', durata, testo: `Durano circa ${durata} anni: scrivi l'anno della bustina per sapere se sono ancora buoni.` };
  const eta = annoOggi - s.anno;
  if (eta < durata) return { livello: 'ok', durata, testo: `Del ${s.anno}: buoni, durano circa ${durata} anni.` };
  if (eta === durata) return { livello: 'ultimo', durata, testo: `Del ${s.anno}: sono all'ultimo anno buono (durano circa ${durata} anni). Usali in questa stagione.` };
  return { livello: 'vecchi', durata, testo: `Del ${s.anno}: sono vecchi (durano circa ${durata} anni). Ne nascono pochi: seminane il doppio, oppure fai prima la prova.` };
}
export const PROVA_SEMI = 'Prova se nascono: 10 semi tra due fogli di carta da cucina bagnata, in un piatto coperto, al caldo. Dopo 7–10 giorni conta quelli spuntati: se sono 7 o più vanno bene, se sono meno di 5 conviene ricomprarli.';
