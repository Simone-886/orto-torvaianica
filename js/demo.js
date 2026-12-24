// MODALITÀ VISITATORE: un orto finto, per far provare il sito senza registrarsi.
// Niente passa da internet: i dati sono inventati, stanno nella memoria del browser e spariscono chiudendo la scheda.
const UID = 'visitatore';
// Prova da amministratore (?demo=admin): terreno finto con più lotti e persone inventate, per mostrare le pagine di chi gestisce.
const ADMIN = (() => { try { return sessionStorage.getItem('orto-demo') === 'admin'; } catch { return false; } })();
const CHIAVE = ADMIN ? 'orto-demo-dati-admin-1' : 'orto-demo-dati-2';
const giorno = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const prossimo = (mese, g) => { const o = new Date(); let a = o.getFullYear(); const d = new Date(Date.UTC(a, mese - 1, g)); if (d < o) a += 1; return new Date(Date.UTC(a, mese - 1, g)).toISOString().slice(0, 10); };
const serie = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

function datiIniziali() {
  const lotti = [1, 2, 3, 4, 5, 6].map((i) => ({ id: i, nome: 'Lotto ' + i, superficie_m2: i < 3 ? 250 : 125, ordine: i,
    descrizione: ['81–91', '71–81', '66–71', '61–66', '56–61', '51–56'][i - 1] + ' m dal cancello lungo il muro · attacco A' + [4, 4, 3, 3, 2, 2][i - 1],
    assegnato_a: i === 2 ? UID : i === 1 || i === 4 ? 'altro' : null,
    configurato: i === 2, irrigazione: i === 2 ? 'goccia_centralina' : null, telo: i === 2 ? 'film_nero' : null, pacciamatura: i === 2 ? 'paglia' : null, passo_cm: i === 2 ? 50 : null }));
  const filari = [];
  for (const meta of ['invernale', 'estiva']) for (let i = 1; i <= 10; i++) filari.push({ id: filari.length + 1, lotto_id: 2, nome: `${meta === 'invernale' ? 'Invernale' : 'Estiva'} ${i}`, meta,
    lunghezza_m: 10, ordine: (meta === 'invernale' ? 0 : 10) + i, passo_cm: 50, fori: 20, telo: meta === 'estiva' ? 'film_nero' : 'nessuno', pacciamatura: meta === 'invernale' ? 'paglia' : 'nessuna' });
  let k = 0;
  const c = (filare, specie, varieta, data, tipo, stato, fori, extra = {}) => ({ id: ++k, filare_id: filare, lotto_id: 2, specie, varieta, data_impianto: data, tipo_impianto: tipo, stato, fori, pacciamatura: filare > 10, ...extra });
  const colture = [
    // metà invernale: in campo adesso
    c(1, 'fava', 'Aguadulce Supersimonia', giorno(-25), 'seme', 'attiva', serie(1, 20)),
    c(2, 'fava', 'Aguadulce Supersimonia', giorno(-25), 'seme', 'attiva', serie(1, 20)),
    c(3, 'pisello', 'Telefono', giorno(-18), 'seme', 'attiva', serie(1, 20)),
    c(4, 'aglio', 'Rosso di Sulmona', giorno(-30), 'seme', 'attiva', serie(1, 20)),
    c(5, 'cipolla', 'Dorata di Parma', giorno(-12), 'seme', 'attiva', serie(1, 20)),
    c(6, 'broccolo', 'Romanesco natalino', giorno(-85), 'piantina', 'attiva', serie(1, 10)),
    c(6, 'cavolfiore', 'Palla di neve', giorno(-85), 'piantina', 'attiva', serie(11, 20)),
    c(7, 'cavolo', 'Nero di Toscana', giorno(-75), 'piantina', 'attiva', serie(1, 20)),
    c(8, 'lattuga', 'Romana', giorno(-35), 'piantina', 'attiva', serie(1, 12)),
    c(8, 'spinacio', 'Gigante d\'inverno', giorno(-40), 'seme', 'attiva', serie(13, 20)),
    c(9, 'finocchio', 'Romanesco', giorno(-70), 'piantina', 'attiva', serie(1, 20)),
    c(10, 'carciofo', 'Romanesco C3', giorno(-400), 'piantina', 'attiva', serie(1, 20)),
    // metà estiva: il piano per la prossima primavera
    c(11, 'pomodoro', 'Cuore di bue', prossimo(4, 20), 'piantina', 'programmata', serie(1, 20)),
    c(12, 'pomodoro', 'San Marzano', prossimo(4, 20), 'piantina', 'programmata', serie(1, 20)),
    c(13, 'pomodoro', 'Ciliegino', prossimo(4, 20), 'piantina', 'programmata', serie(1, 20)),
    c(14, 'peperone', 'Corno di toro', prossimo(4, 25), 'piantina', 'programmata', serie(1, 20)),
    c(15, 'peperone', 'Friggitello', prossimo(4, 25), 'piantina', 'programmata', serie(1, 20)),
    c(16, 'melanzana', 'Violetta lunga', prossimo(4, 25), 'piantina', 'programmata', serie(1, 20)),
    c(17, 'zucchina', 'Romanesco', prossimo(4, 15), 'piantina', 'programmata', serie(1, 20)),
    c(18, 'fagiolino', 'Stortino di Trento', prossimo(4, 15), 'seme', 'programmata', serie(1, 20)),
    c(19, 'melone', 'Retato degli ortolani', prossimo(4, 25), 'piantina', 'programmata', serie(1, 20)),
    c(20, 'basilico', 'Genovese', prossimo(5, 1), 'piantina', 'programmata', serie(1, 20)),
    // l'estate scorsa (serve per la rotazione e per i raccolti)
    c(11, 'zucchina', 'Romanesco', giorno(-210), 'piantina', 'finita', serie(1, 20), { data_fine: giorno(-70) }),
    c(17, 'pomodoro', 'San Marzano', giorno(-205), 'piantina', 'finita', serie(1, 20), { data_fine: giorno(-60) }),
  ];
  const attivita = [
    { id: 1, lotto_id: 2, tipo: 'irrigazione', data: giorno(-2), note: '20 minuti dalla centralina' },
    { id: 2, lotto_id: 2, coltura_id: 6, filare_id: 6, tipo: 'concimazione', data: giorno(-20), note: 'Concime liquido' },
    { id: 3, lotto_id: 2, coltura_id: 7, filare_id: 7, tipo: 'sarchiatura', data: giorno(-9) },
    { id: 4, lotto_id: 2, coltura_id: 6, filare_id: 6, tipo: 'rame', data: giorno(-14) },
  ];
  const raccolti = [
    { id: 1, lotto_id: 2, coltura_id: 9, data: giorno(-3), kg: 1.2 }, { id: 2, lotto_id: 2, coltura_id: 8, data: giorno(-6), kg: 2.4 },
    { id: 3, lotto_id: 2, coltura_id: 24, data: giorno(-90), kg: 14 }, { id: 4, lotto_id: 2, coltura_id: 23, data: giorno(-100), kg: 9 },
    { id: 5, lotto_id: 2, coltura_id: 24, data: giorno(-110), kg: 16 }, { id: 6, lotto_id: 2, coltura_id: 24, data: giorno(-125), kg: 11 }, { id: 7, lotto_id: 2, coltura_id: 23, data: giorno(-130), kg: 12 },
    { id: 8, lotto_id: 2, coltura_id: 23, data: giorno(-150), kg: 8 }, { id: 9, lotto_id: 2, coltura_id: 24, data: giorno(-145), kg: 7 }, { id: 10, lotto_id: 2, coltura_id: 6, data: giorno(-2), kg: 2.1 },
    { id: 11, lotto_id: 2, coltura_id: 7, data: giorno(-1), kg: 1.4 }, { id: 12, lotto_id: 2, coltura_id: 11, data: giorno(-1), kg: 1.8 }, { id: 13, lotto_id: 2, coltura_id: 10, data: giorno(-12), kg: 0.9 },
  ];
  const ricorrenze = [{ id: 1, lotto_id: 2, meta: null, filare_id: null, coltura_id: null, tipo: 'concimazione', titolo: 'Concime liquido', prodotto: 'Concime liquido per orto', note: 'Un tappo ogni 5 litri', ogni_giorni: 15, dal: giorno(-30), al: null, attiva: true, sostituisce: true }];
  const cassette = [{ id: 1, lotto_id: 2, nome: 'Cassetta d\'inverno', data: giorno(2), per_chi: 'Maria', prezzo: 15, stato: 'da_preparare', note: null,
    voci: [{ specie: 'broccolo', nome: 'Broccolo romanesco Romanesco natalino', kg: 1.5, messo: true }, { specie: 'cavolo', nome: 'Cavolo (verza, cappuccio, nero) Nero di Toscana', kg: 1, messo: false }, { specie: 'finocchio', nome: 'Finocchio Romanesco', kg: 1, messo: false }, { specie: 'lattuga', nome: 'Lattuga / insalate Romana', kg: 0.5, messo: false }] }];
  const raccolti_foto = [];
  const vendita = [{ id: 1, lotto_id: 2, specie: 'broccolo', nome: 'Broccolo romanesco', kg: 4, prezzo_kg: 3, note: null, attivo: true }, { id: 2, lotto_id: 2, specie: 'finocchio', nome: 'Finocchio Romanesco', kg: 6, prezzo_kg: 2.5, note: null, attivo: true },
    { id: 3, lotto_id: 2, specie: 'cavolo', nome: 'Cavolo nero di Toscana', kg: 3, prezzo_kg: null, note: 'in mazzi', attivo: true }, { id: 4, lotto_id: 2, specie: 'lattuga', nome: 'Lattuga Romana', kg: 0, prezzo_kg: 2, note: null, attivo: true }];
  const ordini = [{ id: 1, lotto_id: 2, cliente: 'Maria (esempio)', telefono: '3330000000', note: 'Passo sabato mattina', stato: 'nuovo', creato_il: new Date().toISOString(), totale_kg: 2.5,
    voci: [{ vendita_id: 1, nome: 'Broccolo romanesco', kg: 1, prezzo_kg: 3 }, { vendita_id: 2, nome: 'Finocchio Romanesco', kg: 1.5, prezzo_kg: 2.5 }] }];
  // archivio: l'anno scorso (colture che non ci sono più) per far vedere il confronto tra gli anni
  const ap = Number(giorno(0).slice(0, 4)) - 1; let sid = 0;
  const raccolti_storico = [['07-12', 'pomodoro', 'San Marzano', 12], ['07-28', 'pomodoro', 'San Marzano', 15], ['08-14', 'pomodoro', 'Cuore di bue', 9], ['07-20', 'zucchina', 'Romanesca', 14], ['08-05', 'zucchina', 'Romanesca', 8],
    ['08-20', 'melanzana', 'Violetta lunga', 6], ['09-02', 'peperone', 'Corno di toro', 5], ['11-15', 'finocchio', 'Romanesco', 4], ['12-03', 'broccolo', 'Romanesco natalino', 3.5]]
    .map(([d, specie, varieta, kg]) => ({ id: ++sid, lotto_id: 2, raccolto_id: null, data: `${ap}-${d}`, anno: ap, mese: Number(d.slice(0, 2)), specie, varieta, kg }));
  const profili = [{ id: UID, email: 'visitatore@esempio.it', nome: 'Visitatore', ruolo: 'coltivatore', stato: 'attivo', creato_il: giorno(-60) + 'T08:00:00Z', privacy_accettata_il: giorno(-60) + 'T08:00:00Z' }];
  // La prova parte VUOTA: un solo lotto, non ancora configurato, senza altre persone e senza dati di esempio.
  // Chi prova fa tutto da zero (configurazione, piano, raccolti…) e niente viene salvato.
  const prova = [{ id: 2, nome: 'Lotto di prova', superficie_m2: 250, ordine: 1, descrizione: '81–91 m dal cancello lungo il muro', assegnato_a: UID,
    configurato: false, irrigazione: null, telo: null, pacciamatura: null, passo_cm: null, vena: null }];
  if (ADMIN) {
    const anno = giorno(0).slice(0, 4);
    const persone = [{ id: UID, email: 'amministratore@esempio.it', nome: 'Tu (amministratore di prova)', ruolo: 'admin', stato: 'attivo', creato_il: giorno(-200) + 'T08:00:00Z' },
      { id: 'p1', email: 'mario@esempio.it', nome: 'Mario (esempio)', ruolo: 'coltivatore', stato: 'attivo', creato_il: giorno(-120) + 'T08:00:00Z' },
      { id: 'p2', email: 'lucia@esempio.it', nome: 'Lucia (esempio)', ruolo: 'coltivatore', stato: 'attivo', creato_il: giorno(-90) + 'T08:00:00Z' },
      { id: 'p3', email: 'paolo@esempio.it', nome: 'Paolo (esempio)', ruolo: 'coltivatore', stato: 'in_attesa', creato_il: giorno(-2) + 'T08:00:00Z' }];
    const lottiA = lotti.map((l) => ({ ...l, vena: null, intestatario: l.id === 5 ? 'Gianni (esempio, senza account)' : null, assegnato_a: l.id === 2 ? UID : l.id === 1 ? 'p1' : l.id === 4 ? 'p2' : null }));
    const movimenti = [{ id: 1, data: `${anno}-01-10`, verso: 'uscita', categoria: 'Affitto del terreno', importo: 1000, lotto_id: null, chi: null, nota: 'Affitto annuale' },
      { id: 2, data: `${anno}-01-12`, verso: 'entrata', categoria: 'Quota lotto', importo: 400, lotto_id: 2, chi: 'Tu', nota: null }, { id: 3, data: `${anno}-01-15`, verso: 'entrata', categoria: 'Quota lotto', importo: 400, lotto_id: 1, chi: 'Mario (esempio)', nota: null },
      { id: 4, data: `${anno}-01-20`, verso: 'entrata', categoria: 'Anticipo', importo: 100, lotto_id: 4, chi: 'Lucia (esempio)', nota: null }, { id: 5, data: `${anno}-02-03`, verso: 'uscita', categoria: 'Acqua e irrigazione', importo: 85.5, lotto_id: null, chi: 'Ferramenta', nota: 'Tubi e raccordi' }];
    const mappa_oggetti = [{ id: 1, tipo: 'compost', nome: 'Compost', x: 2, m: 30, largo: 2, lungo: 3 }, { id: 2, tipo: 'attrezzi', nome: 'Attrezzi', x: 8, m: 20, largo: 2, lungo: 2 }];
    return { DB: { profili: persone, lotti: lottiA, filari, colture, attivita, raccolti, ricorrenze, cassette, raccolti_foto, raccolti_storico, vendita, ordini, eventi: [], eventi_partecipanti: [],
      richieste_lotto: [{ id: 1, utente_id: 'p3', metri: 100, nota: 'Vorrei un lotto piccolo', stato: 'in_attesa', lotto_id: null, creato_il: new Date().toISOString() }],
      movimenti, mappa_oggetti, diario: [], negozio_lotto: [{ lotto_id: 2, max_kg: 5, avvisi: true, avviso_canale: 'orto-esempio-della-prova' }] }, prossimoId: 1000 };
  }
  return { DB: { profili, lotti: prova, filari: [], colture: [], attivita: [], raccolti: [], ricorrenze: [], cassette: [], raccolti_foto: [], raccolti_storico: [], vendita: [], ordini: [],
    eventi: [], eventi_partecipanti: [], richieste_lotto: [], negozio_lotto: [{ lotto_id: 2, max_kg: 5, avvisi: true, avviso_canale: 'orto-esempio-della-prova' }] }, prossimoId: 1000 };
}

let stato;
try { stato = JSON.parse(sessionStorage.getItem(CHIAVE) || 'null'); } catch { stato = null; }
if (!stato) stato = datiIniziali();
const DB = stato.DB;
const salva = () => { try { sessionStorage.setItem(CHIAVE, JSON.stringify(stato)); } catch { /* pazienza */ } };
const mieiLotti = () => DB.lotti.filter((l) => l.assegnato_a === UID).map((l) => l.id);

class Domanda {
  constructor(t) { this.t = t; this.filtri = []; this.op = 'select'; this.una = false; this.riga = null; }
  select() { return this; }
  eq(k, v) { this.filtri.push((r) => String(r[k]) === String(v)); return this; }
  in(k, vs) { this.filtri.push((r) => vs.map(String).includes(String(r[k]))); return this; }
  gte(k, v) { this.filtri.push((r) => r[k] >= v); return this; }
  order() { return this; } limit() { return this; }
  maybeSingle() { this.una = true; return this; } single() { this.una = true; return this; }
  insert(r) { this.op = 'insert'; this.riga = r; return this; }
  update(r) { this.op = 'update'; this.riga = r; return this; }
  delete() { this.op = 'delete'; return this; }
  then(ok, ko) { return Promise.resolve(this.esegui()).then(ok, ko); }
  esegui() {
    const T = DB[this.t] || (DB[this.t] = []);
    const completa = (x) => { const r = { id: stato.prossimoId++, creato_il: new Date().toISOString(), ...x };
      if (this.t === 'eventi_partecipanti') { r.utente_id = UID; }
      if (this.t === 'colture') { const f = DB.filari.find((y) => y.id === r.filare_id); r.lotto_id = f ? f.lotto_id : r.lotto_id; r.stato = r.stato || 'attiva'; }
      if ((this.t === 'attivita' || this.t === 'raccolti') && r.coltura_id) { const c = DB.colture.find((y) => y.id === r.coltura_id); if (c) { r.filare_id = c.filare_id; r.lotto_id = c.lotto_id; } }
      if (this.t === 'ricorrenze') { if (r.attiva == null) r.attiva = true; if (r.sostituisce == null) r.sostituisce = true; if (!r.dal) r.dal = new Date().toISOString().slice(0, 10);
        const f = r.filare_id && DB.filari.find((y) => y.id === r.filare_id); const c = r.coltura_id && DB.colture.find((y) => y.id === r.coltura_id); if (c) r.lotto_id = c.lotto_id; else if (f) r.lotto_id = f.lotto_id; }
      return r; };
    if (this.op === 'insert') {
      const righe = (Array.isArray(this.riga) ? this.riga : [this.riga]).map(completa);
      T.unshift(...righe); salva();
      return { data: Array.isArray(this.riga) ? righe : righe[0], error: null };
    }
    const miei = mieiLotti();
    let righe = T.filter((r) => this.filtri.every((f) => f(r)))
      .filter((r) => ADMIN || (this.t === 'profili' ? r.id === UID : this.t === 'lotti' ? miei.includes(r.id) : ['eventi', 'eventi_partecipanti'].includes(this.t) ? true : miei.includes(r.lotto_id)));
    if (this.op === 'update') { righe.forEach((r) => Object.assign(r, this.riga)); salva(); return { data: righe[0] ? { ...righe[0] } : null, error: null }; }
    if (this.op === 'delete') { DB[this.t] = T.filter((r) => !righe.includes(r)); salva(); return { data: null, error: null }; }
    if (this.t === 'lotti') righe = righe.map((l) => ({ ...l, assegnatario: DB.profili.find((p) => p.id === l.assegnato_a) || null }));
    if (this.t === 'attivita' || this.t === 'raccolti') righe = [...righe].sort((a, b) => (a.data < b.data ? 1 : -1));
    righe = righe.map((r) => ({ ...r }));
    return { data: this.una ? righe[0] || null : righe, error: null };
  }
}

export function createClient() {
  const sessione = { user: { id: UID, email: 'visitatore@esempio.it' } };
  const errore = (m) => ({ data: null, error: { message: m } });
  return {
    from: (t) => new Domanda(t),
    rpc: async (nome, a = {}) => {
      if (nome === 'mappa_lotti') return { data: DB.lotti.map((l) => ({ id: l.id, nome: l.nome, superficie_m2: l.superficie_m2, descrizione: l.descrizione, ordine: l.ordine, libero: !l.assegnato_a })), error: null };
      if (nome === 'lotti_liberi') return { data: DB.lotti.filter((l) => !l.assegnato_a).map((l) => ({ ...l })), error: null };
      if (nome === 'ping') return { data: 'ok', error: null };
      if (nome === 'negozio') return { data: (DB.vendita || []).filter((v) => v.attivo && Number(v.kg) > 0).map((v) => ({ ...v, max_kg: ((DB.negozio_lotto || []).find((n) => n.lotto_id === v.lotto_id) || { max_kg: 5 }).max_kg, lotto: (DB.lotti.find((l) => l.id === v.lotto_id) || {}).nome })), error: null };
      if (nome === 'ordina') { const voci = [];
        for (const x of a.p_voci) { const v = DB.vendita.find((y) => y.id === x.id); if (!v || x.kg > Number(v.kg)) return errore('Un prodotto non è più disponibile: aggiorna la pagina.'); v.kg = Math.round((Number(v.kg) - x.kg) * 100) / 100; voci.push({ vendita_id: v.id, nome: v.nome, kg: x.kg, prezzo_kg: v.prezzo_kg, lotto_id: v.lotto_id }); }
        const tutti = voci.every((v) => v.prezzo_kg != null);
        DB.ordini.unshift({ id: Date.now(), lotto_id: voci[0].lotto_id, cliente: a.p_cliente, telefono: a.p_telefono, note: a.p_note, stato: 'nuovo', creato_il: new Date().toISOString(), voci,
          totale_kg: voci.reduce((t, v) => t + v.kg, 0), totale_euro: tutti ? Math.round(voci.reduce((t, v) => t + v.kg * v.prezzo_kg, 0) * 100) / 100 : null }); salva(); return { data: 1, error: null }; }
      if (ADMIN) {   // le funzioni dell'amministratore, in piccolo: cambiano solo i dati finti della prova
        if (nome === 'imposta_stato_utente') { const p = DB.profili.find((x) => x.id === a.p_utente); if (p && p.ruolo !== 'admin') p.stato = a.p_stato; salva(); return { data: null, error: null }; }
        if (nome === 'libera_lotto' || nome === 'elimina_utente') { const quali = nome === 'libera_lotto' ? DB.lotti.filter((x) => x.id === a.p_lotto) : DB.lotti.filter((x) => x.assegnato_a === a.p_utente);
          for (const x of quali) { if (nome === 'elimina_utente' || a.p_svuota) { for (const t of ['raccolti', 'attivita', 'ricorrenze', 'colture', 'filari', 'diario']) DB[t] = (DB[t] || []).filter((r) => r.lotto_id !== x.id); x.configurato = false; }
            x.assegnato_a = null; x.intestatario = null; }
          if (nome === 'elimina_utente') DB.profili = DB.profili.filter((p) => p.id !== a.p_utente); salva(); return { data: null, error: null }; }
        if (nome === 'posto_libero') return { data: [{ da: 45, a: 50 }], error: null };
        if (nome === 'rifiuta_richiesta') { const r = DB.richieste_lotto.find((x) => x.id === a.p_id); if (r) r.stato = 'rifiutata'; salva(); return { data: null, error: null }; }
        if (nome === 'approva_richiesta') return errore('Nella prova l\'approvazione non crea davvero il lotto: sul sito vero sì.');
      }
      const l = DB.lotti.find((x) => x.id === a.p_lotto);
      if (!l) return errore('Solo l\'amministratore può farlo.');
      if (nome === 'scegli_lotto') { if (l.assegnato_a) return errore('Questo lotto è già stato preso.'); if (mieiLotti().length) return errore('Hai già un lotto: per averne un altro chiedi all\'amministratore.'); l.assegnato_a = UID; salva(); return { data: null, error: null }; }
      if (nome === 'lascia_lotto') { if (DB.colture.some((c) => c.lotto_id === l.id)) return errore('Nel lotto ci sono già colture: per cambiarlo chiedi all\'amministratore.');
        DB.filari = DB.filari.filter((f) => f.lotto_id !== l.id); Object.assign(l, { assegnato_a: null, configurato: false }); salva(); return { data: null, error: null }; }
      if (nome === 'configura_lotto') { if (l.assegnato_a !== UID) return errore('Non hai il permesso di modificare questo lotto.');
        Object.assign(l, { irrigazione: a.p_irrigazione, telo: a.p_telo, pacciamatura: a.p_pacciamatura, passo_cm: a.p_passo_cm, vena: a.p_vena || l.vena || null, configurato: true }); salva(); return { data: null, error: null }; }
      return errore('Solo l\'amministratore può farlo.');
    },
    auth: {
      getSession: async () => ({ data: { session: sessione } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signInWithPassword: async () => ({ data: { session: sessione }, error: null }),
      signOut: async () => { sessionStorage.removeItem('orto-demo'); sessionStorage.removeItem('orto-demo-dati-2'); sessionStorage.removeItem('orto-demo-dati-admin-1'); location.href = location.pathname; },
      signUp: async () => ({ data: { session: sessione }, error: null }),
      updateUser: async () => ({ data: {}, error: null }),
      resetPasswordForEmail: async () => ({ data: {}, error: null }),
    },
  };
}
