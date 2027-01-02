// Il meteo degli anni passati: solo conti su una serie di giorni (minima, massima, pioggia, raffiche).
// Nessun dato personale e nessuna chiamata in rete: i dati arrivano da meteo.js.

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const MESI_CORTI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];

// Soglie usate nei conti (gradi, millimetri, km/h)
export const SOGLIE = { gelata: 0, brina: 2, notteFredda: 10, notteFresca: 12, caldo: 30, moltoCaldo: 33, pioggiaForte: 20, diluvio: 30, vento: 50 };

// Taratura delle minime. Il modello dell'archivio, confrontato giorno per giorno con le misure della stazione dell'Aeronautica
// a Pratica di Mare (2017–2025, 2.079 giorni con la minima misurata), dà minime più alte: in media di 1,2 gradi, di 1,6 nelle notti fredde.
// Con 1,5 gradi in meno i conti tornano con la stazione: 51 notti a 2 gradi o meno contro 52 misurate, 9 gelate contro 9,
// e l'ultima notte sotto i 10 gradi cade in media a 3 giorni da quella vera (senza taratura: 17 giorni prima).
// `notti` vale per soglie, date e punte; `medie` (gennaio…dicembre) per la minima media del mese.
export const TARATURA = { notti: 1.5, medie: [0.8, 1.1, 1.4, 1.3, 1.6, 1.6, 1.6, 1.5, 1.0, 0.9, 0.6, 0.5], fonte: 'Pratica di Mare 2017–2025' };

const uno = (x) => (x == null ? null : Math.round(x * 10) / 10);
// 'MM-GG' -> numero del giorno nell'anno (anno non bisestile) e ritorno
const nGiorno = (mg) => { const [m, g] = mg.split('-').map(Number); return Math.round((Date.UTC(2001, m - 1, g) - Date.UTC(2001, 0, 1)) / 86400000); };
const daGiorno = (n) => new Date(Date.UTC(2001, 0, 1 + n)).toISOString().slice(5, 10);
/** '05-21' -> '21 maggio' */
export const giornoMese = (mg) => { const [m, g] = mg.split('-').map(Number); return `${g === 1 ? '1°' : g} ${MESI[m - 1]}`; };
const vocale = (mg) => { const g = Number(mg.split('-')[1]); return g === 8 || g === 11; };
/** 'il 21 maggio', "l'8 maggio" */
export const il = (mg) => (vocale(mg) ? "l'" : 'il ') + giornoMese(mg);
/** 'al 21 maggio', "all'8 maggio" */
export const al = (mg) => (vocale(mg) ? "all'" : 'al ') + giornoMese(mg);
/** Di una lista di date 'MM-GG': quella entro cui cade la quota q degli anni (0.5 = di solito, 0.8 = 8 anni su 10, 1 = la più tarda). */
export function quotaDate(lista, q) {
  const o = lista.filter(Boolean).map(nGiorno).sort((a, b) => a - b); if (!o.length) return null;
  return daGiorno(o[Math.min(o.length - 1, Math.max(0, Math.ceil(q * o.length) - 1))]);
}

/**
 * Riassume una serie di giorni dell'archivio (campi come li dà Open-Meteo: time, temperature_2m_min, temperature_2m_max, precipitation_sum, wind_gusts_10m_max).
 * Conta solo gli anni completi. Con `taratura` le minime vengono abbassate come misurato sulla stazione vicina (vedi TARATURA).
 */
export function riassumiStorico(d, taratura = null) {
  const T = d.time || []; const tmin = d.temperature_2m_min || []; const tmax = d.temperature_2m_max || []; const pio = d.precipitation_sum || []; const raf = d.wind_gusts_10m_max || null;
  const conta = {}; T.forEach((t, i) => { if (tmin[i] != null) conta[t.slice(0, 4)] = (conta[t.slice(0, 4)] || 0) + 1; });
  const anni = Object.keys(conta).filter((a) => conta[a] >= 350).map(Number).sort((a, b) => a - b); const n = anni.length;
  if (!n) return null;
  const Y = Object.fromEntries(anni.map((a) => [a, { anno: a, gelate: 0, brina: 0, ultimaBrina: null, primaBrina: null, ultima10: null, ultima12: null,
    caldi30: 0, caldi33: 0, primo30: null, pioggia: 0, piuPiovoso: null, forti: 0, vento50: raf ? 0 : null, min: null, max: null }]));
  const M = Array.from({ length: 12 }, () => ({ smin: 0, nmin: 0, smax: 0, nmax: 0, pio: 0, gp: 0, g30: 0, v50: 0, recMin: null, recMax: null }));
  const D = Array.from({ length: 36 }, () => ({ smin: 0, n: 0, sotto10: 0, sopra30: 0, pio: 0, forti: 0, anniForti: new Set() }));
  for (let i = 0; i < T.length; i++) {
    const t = T[i]; const a = Number(t.slice(0, 4)); const y = Y[a]; if (!y) continue;
    const m = Number(t.slice(5, 7)); const g = Number(t.slice(8, 10)); const mg = t.slice(5); const mm = M[m - 1]; const dd = D[(m - 1) * 3 + Math.min(2, Math.floor((g - 1) / 10))];
    const grezza = tmin[i]; const hi = tmax[i]; const p = pio[i]; const r = raf ? raf[i] : null;
    const lo = grezza == null ? null : grezza - (taratura ? taratura.notti : 0);              // per soglie, date e punte
    const loMedia = grezza == null ? null : grezza - (taratura ? taratura.medie[m - 1] : 0);   // per le medie
    if (lo != null) {
      if (lo <= SOGLIE.gelata) y.gelate++;
      if (lo <= SOGLIE.brina) { y.brina++; if (m <= 6) y.ultimaBrina = mg; else if (!y.primaBrina) y.primaBrina = mg; }
      if (m <= 7) { if (lo < SOGLIE.notteFredda) y.ultima10 = mg; if (lo < SOGLIE.notteFresca) y.ultima12 = mg; }
      if (!y.min || lo < y.min[0]) y.min = [lo, mg];
      mm.smin += loMedia; mm.nmin++; if (!mm.recMin || lo < mm.recMin[0]) mm.recMin = [lo, a];
      dd.smin += loMedia; dd.n++; if (lo < SOGLIE.notteFredda) dd.sotto10++;
    }
    if (hi != null) {
      if (hi >= SOGLIE.caldo) { y.caldi30++; if (!y.primo30) y.primo30 = mg; mm.g30++; dd.sopra30++; }
      if (hi >= SOGLIE.moltoCaldo) y.caldi33++;
      if (!y.max || hi > y.max[0]) y.max = [hi, mg];
      mm.smax += hi; mm.nmax++; if (!mm.recMax || hi > mm.recMax[0]) mm.recMax = [hi, a];
    }
    if (p != null) {
      y.pioggia += p; if (!y.piuPiovoso || p > y.piuPiovoso[0]) y.piuPiovoso = [p, mg]; if (p >= SOGLIE.diluvio) y.forti++;
      mm.pio += p; if (p >= 1) mm.gp++;
      dd.pio += p; if (p >= SOGLIE.pioggiaForte) { dd.forti++; dd.anniForti.add(a); }
    }
    if (r != null && r >= SOGLIE.vento) { y.vento50++; mm.v50++; }
  }
  return {
    da: anni[0], a: anni[n - 1], n, vento: Boolean(raf), tarato: taratura ? taratura.notti : 0,
    perAnno: anni.map((a) => { const y = Y[a]; return { ...y, pioggia: Math.round(y.pioggia), piuPiovoso: y.piuPiovoso && [Math.round(y.piuPiovoso[0]), y.piuPiovoso[1]], min: y.min && [uno(y.min[0]), y.min[1]], max: y.max && [uno(y.max[0]), y.max[1]] }; }),
    mesi: M.map((x) => ({ tmin: uno(x.nmin ? x.smin / x.nmin : null), tmax: uno(x.nmax ? x.smax / x.nmax : null), pioggia: Math.round(x.pio / n), gPioggia: uno(x.gp / n), g30: uno(x.g30 / n), v50: uno(x.v50 / n),
      recMin: x.recMin && [uno(x.recMin[0]), x.recMin[1]], recMax: x.recMax && [uno(x.recMax[0]), x.recMax[1]] })),
    decadi: D.map((x) => ({ tmin: uno(x.n ? x.smin / x.n : null), sotto10: uno(x.sotto10 / n), sopra30: uno(x.sopra30 / n), pioggia: Math.round(x.pio / n), forti: x.forti, anniForti: x.anniForti.size })),
  };
}

/** Nome di una decade: indice 0..35 -> '1–10 gennaio', '21–31 maggio' */
export function nomeDecade(i) {
  const m = Math.floor(i / 3); const k = i % 3; const fine = k < 2 ? (k + 1) * 10 : new Date(Date.UTC(2001, m + 1, 0)).getUTCDate();
  return `${k * 10 + 1}–${fine} ${MESI[m]}`;
}

const volte = (k, n) => (k === 0 ? 'mai' : k === n ? 'tutti gli anni' : `${k} ${k === 1 ? 'anno' : 'anni'} su ${n}`);
const notti = (x) => (x < 0.05 ? 'nessuna notte' : x < 1.5 && x >= 0.95 ? 'circa 1 notte' : `${String(x).replace('.', ',')} notti`);

/** Le conclusioni in parole, da mettere in cima alla pagina. @returns {Array<[string, string, string]>} [icona, titolo, testo] */
export function frasiStorico(s) {
  const f = []; const n = s.n; const P = s.perAnno;
  // gelate e brina
  const gel = P.reduce((t, y) => t + y.gelate, 0); const anniGel = P.filter((y) => y.gelate > 0).length;
  const bri = P.reduce((t, y) => t + y.brina, 0); const ultime = P.map((y) => y.ultimaBrina).filter(Boolean);
  let tx = gel === 0 ? `In ${n} anni la minima non è mai scesa a zero gradi.` : `In ${n} anni la minima è scesa a zero gradi o sotto ${gel === 1 ? 'una volta sola' : gel + ' volte'}, ${anniGel === 1 ? 'in un anno solo' : 'in ' + volte(anniGel, n)}.`;
  if (!bri) tx += ' Non è mai scesa nemmeno a 2 gradi.';
  else {
    const piuTardi = quotaDate(ultime, 1); const annoTardi = P.find((y) => y.ultimaBrina === piuTardi);
    tx += ` A 2 gradi o meno, quando sulle foglie può fare la brina, ci è arrivata ${bri === 1 ? 'una volta' : bri + ' volte'}`
      + (ultime.length ? `: l'ultima prima dell'estate è caduta di solito verso ${il(quotaDate(ultime, 0.5))} e al più tardi ${il(piuTardi)}${annoTardi ? ' (' + annoTardi.anno + ')' : ''}.` : ', sempre in autunno o a dicembre.');
    const senza = n - new Set(P.filter((y) => y.brina > 0).map((y) => y.anno)).size; if (senza > 0) tx += ` In ${volte(senza, n)} non è successo.`;
  }
  f.push(['❄️', 'Gelate e brina', tx]);
  // notti miti: quando finiscono le notti fredde per le estive
  const u10 = P.map((y) => y.ultima10).filter(Boolean); const u12 = P.map((y) => y.ultima12).filter(Boolean);
  if (u10.length) {
    const tardi = quotaDate(u10, 1); const annoT = P.find((y) => y.ultima10 === tardi);
    f.push(['🌙', 'Quando finiscono le notti fredde', `Pomodori, peperoni e melanzane si fermano se la notte scende sotto i 10 gradi. L'ultima notte così è arrivata di solito verso ${il(quotaDate(u10, 0.5))}; in 8 anni su 10 entro ${il(quotaDate(u10, 0.8))}; nell'anno peggiore ${il(tardi)}${annoT ? ' (' + annoT.anno + ')' : ''}.`
      + (u12.length ? ` Sotto i 12 gradi si scende di solito fino ${al(quotaDate(u12, 0.5))}.` : '')]);
  }
  // fine maggio contro inizio giugno
  const mag = s.decadi[14]; const giu = s.decadi[15];
  const meglio = (giu.pioggia < mag.pioggia * 0.8 ? 1 : 0) + (giu.sotto10 < mag.sotto10 - 0.2 ? 1 : 0) + (giu.anniForti < mag.anniForti ? 1 : 0);
  const peggio = (mag.pioggia < giu.pioggia * 0.8 ? 1 : 0) + (mag.sotto10 < giu.sotto10 - 0.2 ? 1 : 0) + (mag.anniForti < giu.anniForti ? 1 : 0);
  const riga = (d) => `in media ${d.pioggia} mm di pioggia, ${notti(d.sotto10)} sotto i 10 gradi, ${d.anniForti === 0 ? 'mai pioggia forte' : 'pioggia forte in ' + volte(d.anniForti, n)}`;
  f.push(['🍅', 'Fine maggio o inizio giugno?', `Dal 21 al 31 maggio: ${riga(mag)}. Dal 1° al 10 giugno: ${riga(giu)}. `
    + (meglio >= 2 && !peggio ? 'I primi dieci giorni di giugno sono stati più tranquilli.' : peggio >= 2 && !meglio ? 'Gli ultimi dieci giorni di maggio sono stati più tranquilli.' : meglio > peggio ? 'Giugno parte un po\' più tranquillo, ma la differenza è piccola.' : 'Tra i due periodi non c\'è una differenza netta: decide il meteo della settimana.')]);
  // caldo
  const m33 = P.reduce((t, y) => t + y.caldi33, 0) / n; const p30 = P.map((y) => y.primo30).filter(Boolean);
  const piuCaldo = s.mesi.reduce((b, x, i) => (x.tmax > s.mesi[b].tmax ? i : b), 0);
  f.push(['🔥', 'Il caldo', `Il mese più caldo è ${MESI[piuCaldo]}, con massime medie di ${Math.round(s.mesi[piuCaldo].tmax)} gradi. I giorni a 33 gradi o più sono stati in media ${Math.round(m33)} l'anno (numero indicativo: vedi in fondo).`
    + (p30.length ? ` Il primo giorno a 30 gradi arriva di solito verso ${il(quotaDate(p30, 0.5))}.` : '')]);
  // pioggia
  const piuP = s.mesi.reduce((b, x, i) => (x.pioggia > s.mesi[b].pioggia ? i : b), 0); const menoP = s.mesi.reduce((b, x, i) => (x.pioggia < s.mesi[b].pioggia ? i : b), 0);
  const tot = Math.round(P.reduce((t, y) => t + y.pioggia, 0) / n); const forti = P.reduce((t, y) => t + y.forti, 0);
  f.push(['🌧️', 'La pioggia', `In un anno cadono in media ${tot} mm. Il mese più piovoso è ${MESI[piuP]} (${s.mesi[piuP].pioggia} mm), il più asciutto ${MESI[menoP]} (${s.mesi[menoP].pioggia} mm). I giorni con 30 mm o più sono stati ${forti} in ${n} anni, cioè ${String(uno(forti / n)).replace('.', ',')} l'anno.`]);
  // vento
  if (s.vento) {
    const piuV = s.mesi.reduce((b, x, i) => (x.v50 > s.mesi[b].v50 ? i : b), 0); const totV = Math.round(P.reduce((t, y) => t + (y.vento50 || 0), 0) / n);
    f.push(['💨', 'Il vento', `I giorni con raffiche a 50 km/h o più sono in media ${totV} l'anno. Il mese più ventoso è ${MESI[piuV]}, con ${String(s.mesi[piuV].v50).replace('.', ',')} giorni così.`]);
  }
  return f;
}

// ---------------------------------------------------------------------
// Che cosa dicono gli anni passati per un ortaggio o per il periodo dell'anno
// ---------------------------------------------------------------------
const ESTIVE_FREDDO = new Set(['pomodoro', 'peperone', 'peperoncino', 'melanzana', 'zucchina', 'cetriolo', 'melone', 'anguria', 'zucca', 'fagiolino', 'fagiolo', 'mais', 'basilico']);
const FINE_ESTATE = new Set(['cavolo', 'cavolfiore', 'broccolo', 'finocchio', 'cime_di_rapa', 'radicchio', 'catalogna', 'lattuga', 'bietola', 'sedano', 'porro']);
const INVERNO = new Set(['fava', 'pisello', 'aglio', 'cipolla', 'scalogno', 'spinacio']);
/** In quale discorso rientra l'ortaggio: 'estiva' (teme le notti fredde), 'fineEstate' (si trapianta col caldo), 'inverno' (passa l'inverno in campo), oppure null. */
export const gruppoStorico = (specie) => (ESTIVE_FREDDO.has(specie) ? 'estiva' : FINE_ESTATE.has(specie) ? 'fineEstate' : INVERNO.has(specie) ? 'inverno' : null);
/** Il discorso che serve in quel mese (1–12). */
export const gruppoDelMese = (m) => (m >= 3 && m <= 6 ? 'estiva' : m >= 7 && m <= 10 ? 'fineEstate' : 'inverno');
const inizioDecade = (i) => `${String(Math.floor(i / 3) + 1).padStart(2, '0')}-${String((i % 3) * 10 + 1).padStart(2, '0')}`;
/** 'dal 21 maggio', "dall'11 settembre" */
export const dal = (mg) => (vocale(mg) ? "dall'" : 'dal ') + giornoMese(mg);
/** La prima decade, tra aprile e metà giugno, da cui in poi le notti fredde sono finite e la pioggia forte è rara (al massimo un anno su dieci). Indice 0..35 oppure null. */
export function finestraEstive(s) {
  const buona = (d) => d.sotto10 <= 0.3 && d.anniForti <= Math.max(1, Math.round(s.n / 10));
  for (let i = 9; i <= 15; i++) { let ok = true; for (let j = i; j <= 16; j++) if (!buona(s.decadi[j])) { ok = false; break; } if (ok) return i; }
  return null;
}
/** La prima decade, tra agosto e inizio ottobre, da cui in poi i giorni a 30 gradi sono meno di uno ogni dieci. */
export function fineCaldo(s) {
  for (let i = 21; i <= 27; i++) { let ok = true; for (let j = i; j <= 27; j++) if (s.decadi[j].sopra30 >= 1) { ok = false; break; } if (ok) return i; }
  return null;
}
const su10 = (x) => String(x).replace('.', ',');
const forte = (d, n) => (d.anniForti === 0 ? 'mai pioggia forte' : `pioggia forte in ${volte(d.anniForti, n)}`);
/** Le righe da mostrare per quel discorso. @returns {{titolo:string, righe:string[]}|null} */
export function noteStorico(s, gruppo) {
  if (!s || !gruppo) return null; const n = s.n; const P = s.perAnno; const D = s.decadi;
  if (gruppo === 'estiva') {
    const u10 = P.map((y) => y.ultima10).filter(Boolean); const righe = [];
    if (u10.length) righe.push(`Notti fredde: l'ultima sotto i 10 gradi è arrivata di solito verso ${il(quotaDate(u10, 0.5))}, in 8 anni su 10 entro ${il(quotaDate(u10, 0.8))}, nell'anno peggiore ${il(quotaDate(u10, 1))}.`);
    righe.push(`Pioggia di maggio: ${D[12].pioggia} mm dal 1° al 10 (${forte(D[12], n)}), ${D[13].pioggia} mm dall'11 al 20 (${forte(D[13], n)}), ${D[14].pioggia} mm dal 21 al 31 (${forte(D[14], n)}).`);
    const primi = D[12].sotto10 + D[13].sotto10;
    if (primi >= 0.5) righe.push(`Se trapianti ai primi di maggio: in media ${notti(D[12].sotto10)} sotto i 10 gradi dal 1° al 10 e ${notti(D[13].sotto10)} dall'11 al 20. Le piantine non muoiono ma si fermano qualche giorno: un telo di tessuto non tessuto sopra, nelle prime due settimane, le ripara anche dalla pioggia battente.`);
    const f = finestraEstive(s);
    righe.push(f == null ? 'Non c\'è un periodo nettamente più tranquillo degli altri: decide il meteo della settimana.'
      : `Il periodo più tranquillo per trapiantare comincia ${dal(inizioDecade(f))}: da lì niente più notti fredde e pioggia forte rara. Guarda comunque le previsioni della settimana.`);
    return { titolo: 'Notti fredde e piogge di primavera', righe };
  }
  if (gruppo === 'fineEstate') {
    const righe = [`Giorni a 30 gradi o più, ogni dieci: ${su10(D[21].sopra30)} a inizio agosto, ${su10(D[23].sopra30)} a fine agosto, ${su10(D[24].sopra30)} a inizio settembre.`];
    const f = fineCaldo(s);
    if (f != null) righe.push(`${dal(inizioDecade(f)).replace(/^d/, 'D')} il caldo a 30 gradi è raro: è il momento comodo per trapiantare. Prima servono ombra e acqua tutti i giorni finché le piantine non attecchiscono.`);
    righe.push(`A settembre torna la pioggia: ${D[24].pioggia}, ${D[25].pioggia} e ${D[26].pioggia} mm nelle tre decine di giorni.`);
    return { titolo: 'Il caldo di fine estate', righe };
  }
  const gel = P.reduce((t, y) => t + y.gelate, 0); const anniGel = P.filter((y) => y.gelate > 0).length; const ultime = P.map((y) => y.ultimaBrina).filter(Boolean);
  const piuP = s.mesi.reduce((b, x, i) => (x.pioggia > s.mesi[b].pioggia ? i : b), 0);
  const righe = [gel === 0 ? `In ${n} anni la minima non è mai scesa a zero gradi.` : `Notti a zero gradi o sotto: ${gel} in ${n} anni, ${anniGel === 1 ? 'in un anno solo' : 'in ' + volte(anniGel, n)}.`];
  if (ultime.length) righe.push(`Brina possibile (2 gradi o meno) al più tardi fino ${al(quotaDate(ultime, 1))}.`);
  righe.push(`Il mese più piovoso è ${MESI[piuP]}, con ${s.mesi[piuP].pioggia} mm: dove l'acqua ristagna semi e bulbi marciscono.`);
  return { titolo: 'Gelate e piogge d\'inverno', righe };
}
