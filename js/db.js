// Accesso ai dati (Supabase) + coda per quando in campo non c'è rete
import { CONFIG } from './config.js';

// Modalità visitatore: indirizzo con ?demo=1 → orto finto, nessun collegamento al database vero.
// ?demo=admin apre la stessa prova vista dall'amministratore: terreno finto con persone inventate.
if (new URLSearchParams(location.search).has('demo')) { try { sessionStorage.setItem('orto-demo', new URLSearchParams(location.search).get('demo') === 'admin' ? 'admin' : '1'); } catch { /* pazienza */ } }
const modoDemo = (() => { try { return sessionStorage.getItem('orto-demo'); } catch { return null; } })();
export const demo = modoDemo === '1' || modoDemo === 'admin';
export const demoAdmin = modoDemo === 'admin';
const { createClient } = await import(demo ? './demo.js' : 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');

export const configurato = demo || (!CONFIG.supabaseUrl.includes('INCOLLA') && !CONFIG.supabaseKey.includes('INCOLLA'));
export const sb = configurato ? createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey) : null;

function ok({ data, error }) {
  if (error) throw traduciErrore(error);
  return data;
}

export function traduciErrore(e) {
  if (e && e.rete) return e; // già tradotto
  const m = (e && (e.message || e.error_description)) || String(e);
  const mappa = [
    [/Invalid login credentials/i, 'Email o password non corrette.'],
    [/User already registered/i, 'Questa email è già registrata: usa "Accedi".'],
    [/Password should be at least/i, 'La password deve avere almeno 6 caratteri.'],
    [/Email not confirmed/i, 'Email non ancora confermata: controlla la posta.'],
    [/email rate limit|over_email_send_rate_limit/i, 'Troppe email inviate: riprova tra un\'ora.'],
    [/Email address not authorized|email_address_not_authorized/i, 'Il sito non può ancora inviare email a questo indirizzo (vedi guida: posta SMTP).'],
    [/Could not find the function|imposta_stato_utente|libera_lotto.*does not exist/i, 'Manca l\'aggiornamento del database per le autorizzazioni: va eseguito una volta su Supabase.'],
    [/relation .*(cassette|raccolti_foto).* does not exist|Could not find the table .*(cassette|raccolti_foto)/i, 'Manca l\'aggiornamento del database per cassette e foto: va eseguito una volta su Supabase.'],
    [/row-level security/i, 'Non hai il permesso di modificare questo lotto.'],
    [/Failed to fetch|NetworkError|Load failed/i, 'Nessuna connessione.'],
  ];
  for (const [re, testo] of mappa) if (re.test(m)) { const err = new Error(testo); err.rete = /connessione/.test(testo); return err; }
  return new Error(m);
}

// ---- Accesso --------------------------------------------------------
export const auth = {
  sessione: async () => (await sb.auth.getSession()).data.session,
  accedi: async (email, password) => ok(await sb.auth.signInWithPassword({ email, password })),
  registrati: async (email, password, nome) => ok(await sb.auth.signUp({
    email, password, options: { data: { nome, privacy: 'si' }, emailRedirectTo: location.origin + location.pathname },
  })),
  recupera: async (email) => ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })),
  nuovaPassword: async (password) => ok(await sb.auth.updateUser({ password })),
  esci: async () => { await sb.auth.signOut(); },
};

// ---- Letture ----------------------------------------------------------
export async function mioProfilo(uid) {
  return ok(await sb.from('profili').select('*').eq('id', uid).maybeSingle());
}
export async function aggiornaNome(uid, nome) {
  return ok(await sb.from('profili').update({ nome }).eq('id', uid));
}
export async function profili() {
  return ok(await sb.from('profili').select('*').order('creato_il'));
}
export async function lotti() {
  return ok(await sb.from('lotti').select('*, assegnatario:profili(id, nome, email)').order('ordine').order('id'));
}
export async function filari(lottoIds) {
  if (!lottoIds.length) return [];
  return ok(await sb.from('filari').select('*').in('lotto_id', lottoIds).order('ordine').order('id'));
}
export async function colture(lottoIds, { soloAttive = false } = {}) {
  if (!lottoIds.length) return [];
  let q = sb.from('colture').select('*').in('lotto_id', lottoIds).order('data_impianto', { ascending: false });
  if (soloAttive) q = q.eq('stato', 'attiva');
  return ok(await q);
}
export async function attivita(lottoIds, { daData } = {}) {
  if (!lottoIds.length) return [];
  let q = sb.from('attivita').select('*').in('lotto_id', lottoIds).order('data', { ascending: false }).order('id', { ascending: false }).limit(2000);
  if (daData) q = q.gte('data', daData);
  return ok(await q);
}
export async function raccolti(lottoIds, { daData } = {}) {
  if (!lottoIds.length) return [];
  let q = sb.from('raccolti').select('*').in('lotto_id', lottoIds).order('data', { ascending: false }).limit(5000);
  if (daData) q = q.gte('data', daData);
  return ok(await q);
}

export async function ricorrenze(lottoIds) {
  if (!lottoIds.length) return [];
  const { data, error } = await sb.from('ricorrenze').select('*').in('lotto_id', lottoIds).order('id');
  if (error) { if (/ricorrenze|schema cache|does not exist/i.test(error.message || '')) return []; throw traduciErrore(error); }
  return data;
}

// Cassette e foto della bilancia: se il database non è ancora aggiornato, semplicemente non ce ne sono
const manca = (e) => /cassette|raccolti_foto|schema cache|does not exist/i.test((e && e.message) || '');
export async function cassette(lottoIds) {
  if (!lottoIds.length) return [];
  const { data, error } = await sb.from('cassette').select('*').in('lotto_id', lottoIds).order('data', { ascending: false }).limit(500);
  if (error) { if (manca(error)) return null; throw traduciErrore(error); }
  return data;
}
// Storico dei raccolti (tutti gli anni): null se il database non è ancora aggiornato
export async function storico(lottoIds) {
  if (!lottoIds.length) return [];
  const { data, error } = await sb.from('raccolti_storico').select('*').in('lotto_id', lottoIds).order('data', { ascending: false }).limit(20000);
  if (error) { if (/raccolti_storico|schema cache|does not exist/i.test(error.message || '')) return null; throw traduciErrore(error); }
  return data;
}
// Le novità già viste si ricordano nell'account, così compaiono una volta sola anche cambiando telefono o computer
// Le proposte di semina a cui si è detto "no": si ricordano nell'account, così non tornano nemmeno cambiando telefono
export async function segnaProposteNo(mappa) { try { await sb.auth.updateUser({ data: { proposte_no: mappa } }); } catch { /* pazienza */ } }
export async function segnaNovita(versione) { try { await sb.auth.updateUser({ data: { novita_vista: versione } }); } catch { /* pazienza */ } }

// ---- Richieste di lotto ----
export async function richiesteLotto() {   // le mie; per l'amministratore tutte. null se il database non è aggiornato
  const { data, error } = await sb.from('richieste_lotto').select('*').order('creato_il', { ascending: false }).limit(300);
  if (error) { if (/richieste_lotto|schema cache|does not exist/i.test(error.message || '')) return null; throw traduciErrore(error); }
  return data;
}
export async function creaRichiesta(metri, nota) { return ok(await sb.from('richieste_lotto').insert({ metri, nota }).select().single()); }
export async function ritiraRichiesta(id) { return ok(await sb.from('richieste_lotto').delete().eq('id', id)); }
export async function postoLibero(metri) { const r = ok(await sb.rpc('posto_libero', { p_metri: metri })); return r && r.length ? r[0] : null; }
export async function approvaRichiesta(id) { return ok(await sb.rpc('approva_richiesta', { p_id: id })); }
export async function rifiutaRichiesta(id) { return ok(await sb.rpc('rifiuta_richiesta', { p_id: id })); }

// ---- Eventi ----
const mancaEventi = (e) => /eventi|schema cache|does not exist/i.test((e && e.message) || '');
export async function eventi() {   // senza la locandina, che è pesante: si scarica solo quando serve
  const { data, error } = await sb.from('eventi').select('id,titolo,data,ora,luogo,descrizione,link,creato_il').order('data', { ascending: true }).limit(300);
  if (error) { if (mancaEventi(error)) return null; throw traduciErrore(error); }
  return data;
}
export async function locandina(id) { const r = ok(await sb.from('eventi').select('locandina').eq('id', id).maybeSingle()); return r ? r.locandina : null; }
export async function creaEvento(riga) { return ok(await sb.from('eventi').insert(riga).select('id,titolo,data,ora,luogo,descrizione,link,creato_il').single()); }
export async function partecipanti() {
  const { data, error } = await sb.from('eventi_partecipanti').select('evento_id,utente_id').limit(5000);
  if (error) { if (mancaEventi(error)) return null; throw traduciErrore(error); }
  return data;
}
export async function partecipa(eventoId) { return ok(await sb.from('eventi_partecipanti').insert({ evento_id: eventoId }).select('evento_id').single()); }
export async function lasciaEvento(eventoId, utenteId) { return ok(await sb.from('eventi_partecipanti').delete().eq('evento_id', eventoId).eq('utente_id', utenteId)); }

// ---- Negozio: prodotti in vendita e prenotazioni ----
const mancaNegozio = (e) => /vendita|ordini|negozio|ordina|schema cache|does not exist/i.test((e && e.message) || '');
export async function negozio() { return ok(await sb.rpc('negozio')) || []; }             // lo vede chiunque, anche senza accesso
export async function ordina(cliente, telefono, note, voci) {
  return ok(await sb.rpc('ordina', { p_cliente: cliente, p_telefono: telefono, p_note: note, p_voci: voci }));
}
export async function vendita(lottoIds) {
  if (!lottoIds.length) return [];
  const { data, error } = await sb.from('vendita').select('*').in('lotto_id', lottoIds).order('nome', { ascending: true }).limit(1000);
  if (error) { if (mancaNegozio(error)) return null; throw traduciErrore(error); }
  return data;
}
export async function impostazioniNegozio(lottoIds) {
  if (!lottoIds.length) return [];
  const { data, error } = await sb.from('negozio_lotto').select('*').in('lotto_id', lottoIds);
  if (error) { if (/negozio_lotto|schema cache|does not exist/i.test(error.message || '')) return null; throw traduciErrore(error); }
  return data;
}
export async function salvaImpostazioniNegozio(lottoId, campi) {
  return ok(await sb.from('negozio_lotto').update(campi).eq('lotto_id', lottoId).select().single());
}
export async function ordini(lottoIds) {
  if (!lottoIds.length) return [];
  const { data, error } = await sb.from('ordini').select('*').in('lotto_id', lottoIds).order('creato_il', { ascending: false }).limit(500);
  if (error) { if (mancaNegozio(error)) return null; throw traduciErrore(error); }
  return data;
}
export async function raccoltiConFoto(lottoIds) {
  if (!lottoIds.length) return [];
  const { data, error } = await sb.from('raccolti_foto').select('raccolto_id').in('lotto_id', lottoIds).limit(5000);
  if (error) { if (manca(error)) return null; throw traduciErrore(error); }
  return data.map((x) => x.raccolto_id);
}
export async function fotoRaccolto(id) {
  const r = ok(await sb.from('raccolti_foto').select('foto').eq('raccolto_id', id).maybeSingle());
  return r ? r.foto : null;
}
export async function salvaFotoRaccolto(raccoltoId, lottoId, foto) {
  return ok(await sb.from('raccolti_foto').insert({ raccolto_id: raccoltoId, lotto_id: lottoId, foto }).select('raccolto_id').single());
}

// ---- Scritture ----------------------------------------------------------
export async function inserisci(tabella, riga) {
  return ok(await sb.from(tabella).insert(riga).select().single());
}
export async function aggiorna(tabella, id, campi) {
  return ok(await sb.from(tabella).update(campi).eq('id', id).select().single());
}
export async function elimina(tabella, id) {
  return ok(await sb.from(tabella).delete().eq('id', id));
}

// ---- Coda offline (solo attività e raccolti, le cose che si segnano in campo) ----
const CODA = 'orto-coda-v1';
export function coda() { try { return JSON.parse(localStorage.getItem(CODA) || '[]'); } catch { return []; } }
function salvaCoda(c) { localStorage.setItem(CODA, JSON.stringify(c)); }

// Prova a salvare; se manca la rete mette in coda e restituisce { inCoda: true }
export async function inserisciOCoda(tabella, riga) {
  if (!navigator.onLine) { salvaCoda([...coda(), { tabella, riga, t: Date.now() }]); return { inCoda: true }; }
  try {
    return await inserisci(tabella, riga);
  } catch (e) {
    if (e.rete) { salvaCoda([...coda(), { tabella, riga, t: Date.now() }]); return { inCoda: true }; }
    throw e;
  }
}

export async function svuotaCoda() {
  const c = coda();
  if (!c.length || !navigator.onLine || !sb) return 0;
  const restano = []; let inviati = 0;
  for (const el of c) {
    try { await inserisci(el.tabella, el.riga); inviati++; } catch (e) { if (e.rete) restano.push(el); /* altri errori: scartata */ }
  }
  salvaCoda(restano);
  return inviati;
}

// ---- Scelta e configurazione del lotto ----
export async function lottiLiberi() { return ok(await sb.rpc('lotti_liberi')) || []; }
export async function mappaLotti() { return ok(await sb.rpc('mappa_lotti')) || []; }
export async function lasciaLotto(id) { return ok(await sb.rpc('lascia_lotto', { p_lotto: id })); }
export async function scegliLotto(id) { return ok(await sb.rpc('scegli_lotto', { p_lotto: id })); }
export async function configuraLotto(id, c) {
  const base = { p_lotto: id, p_irrigazione: c.irrigazione, p_telo: c.telo, p_pacciamatura: c.pacciamatura, p_passo_cm: c.passo_cm };
  if (c.vena) {   // se il database non conosce ancora la vena, salvo il resto come prima
    const r = await sb.rpc('configura_lotto', { ...base, p_vena: c.vena });
    if (!r.error) return { venaSalvata: true };
    // se il database non conosce ancora la vena, o non conosce questa scelta, salvo il resto come prima
    if (!/Could not find the function|p_vena|schema cache|vena_check|check constraint/i.test(r.error.message || '')) throw traduciErrore(r.error);
  }
  ok(await sb.rpc('configura_lotto', base));
  return { venaSalvata: false };
}
// ---- Amministratore: autorizzazioni e associazione dei lotti ----
export async function impostaStato(utente, stato) { return ok(await sb.rpc('imposta_stato_utente', { p_utente: utente, p_stato: stato })); }
export async function creaLottoAdmin(riga) {   // lotto creato a mano dall'amministratore, con la sua riga per prenotazioni e notifiche
  const l = ok(await sb.from('lotti').insert(riga).select().single());
  try { await sb.from('negozio_lotto').insert({ lotto_id: l.id }); } catch { /* tabella assente o riga già presente */ }
  return l;
}
// Cancella l'account di una persona (serve la funzione elimina_utente nel database). Se la funzione non c'è ancora risponde { manca: true }.
export async function eliminaUtente(id) { const r = await sb.rpc('elimina_utente', { p_utente: id });
  if (r.error && /Could not find the function|elimina_utente.*does not exist|PGRST202/i.test((r.error.message || '') + (r.error.code || ''))) return { manca: true };
  ok(r); return { manca: false }; }
export async function liberaLotto(id, svuota) { return ok(await sb.rpc('libera_lotto', { p_lotto: id, p_svuota: !!svuota })); }
export async function inserisciMolti(tabella, righe) {
  return ok(await sb.from(tabella).insert(righe).select());
}

// ---- Diario con le foto, bilancio, avvisi preparati: null se il database non è ancora aggiornato ----
const mancaNuovo = (e) => /diario|movimenti|avvisi_programmati|schema cache|does not exist/i.test((e && e.message) || '');
export async function diario(lottoIds) {   // senza le foto, che pesano: si scaricano a gruppi
  if (!lottoIds.length) return [];
  const { data, error } = await sb.from('diario').select('id,lotto_id,filare_id,coltura_id,data,nota,creato_da,creato_il').in('lotto_id', lottoIds).order('data', { ascending: false }).order('id', { ascending: false }).limit(1000);
  if (error) { if (mancaNuovo(error)) return null; throw traduciErrore(error); }
  return data;
}
export async function fotoDiario(ids) { if (!ids.length) return []; return ok(await sb.from('diario').select('id,foto').in('id', ids)); }
export async function movimenti() {
  const { data, error } = await sb.from('movimenti').select('*').order('data', { ascending: false }).order('id', { ascending: false }).limit(5000);
  if (error) { if (mancaNuovo(error)) return null; throw traduciErrore(error); }
  return data;
}
// Riscrive gli avvisi del mattino non ancora partiti per questi lotti. false = il database non è aggiornato.
export async function salvaAvvisi(lottoIds, righe) {
  if (!lottoIds.length) return true;
  const c = await sb.from('avvisi_programmati').delete().in('lotto_id', lottoIds).eq('inviato', false);
  if (c.error) { if (mancaNuovo(c.error)) return false; throw traduciErrore(c.error); }
  if (righe.length) ok(await sb.from('avvisi_programmati').upsert(righe, { onConflict: 'lotto_id,giorno' }));
  return true;
}
// Oggetti disegnati a mano sulla piantina (compost, attrezzi…): null se il database non è aggiornato
export async function oggettiMappa() {
  const { data, error } = await sb.from('mappa_oggetti').select('*').order('id');
  if (error) { if (/mappa_oggetti|schema cache|does not exist/i.test(error.message || '')) return null; throw traduciErrore(error); }
  return data;
}

// Oliveto in un altro posto: lo crea chi chiama, per sé. { manca: true } se il database non è ancora aggiornato.
export async function creaOliveto(o) {
  const r = await sb.rpc('crea_oliveto', { p_nome: o.nome, p_luogo: o.luogo, p_lat: o.lat, p_lon: o.lon, p_piante: o.piante, p_varieta: o.varieta, p_anno: o.anno });
  if (r.error && /Could not find the function|crea_oliveto.*does not exist|PGRST202/i.test((r.error.message || '') + (r.error.code || ''))) return { manca: true };
  return { id: ok(r) };
}

// Correzioni e suggerimenti: le proprie; per l'amministratore tutte. null se il database non è aggiornato
export async function suggerimenti() {
  const { data, error } = await sb.from('suggerimenti').select('*').order('creato_il', { ascending: false }).limit(500);
  if (error) { if (/suggerimenti|schema cache|does not exist/i.test(error.message || '')) return null; throw traduciErrore(error); }
  return data;
}

// ---- Registro degli accessi ------------------------------------------
// Visitatore senza account: aumenta solo un contatore del giorno (nessun dato che lo identifichi).
// Va con una chiamata diretta, perché nella prova da visitatore il collegamento vero al database non è caricato.
// Telefono (o tablet) oppure computer: serve solo a contare separati i due modi di entrare
const dispositivo = () => { try { return (matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) ? 'telefono' : 'pc'; } catch { return 'telefono'; } };
export async function segnaVisita(tipo) {
  if (CONFIG.supabaseUrl.includes('INCOLLA')) return false;
  try { const r = await fetch(`${CONFIG.supabaseUrl}/rest/v1/rpc/segna_visita`, { method: 'POST',
    headers: { apikey: CONFIG.supabaseKey, Authorization: `Bearer ${CONFIG.supabaseKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_tipo: tipo, p_dispositivo: dispositivo() }) });
    return r.ok; } catch { return false; }
}
export async function segnaAccesso() { if (demo || !sb) return false; try { const { error } = await sb.rpc('segna_accesso', { p_dispositivo: dispositivo() }); return !error; } catch { return false; } }
/** @returns {{visite:Array, accessi:Array}|null} null se manca l'aggiornamento del database */
export async function registroAccessi() {
  const da = new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10);
  const [v, a] = await Promise.all([sb.from('visite').select('*').gte('giorno', da).order('giorno', { ascending: false }),
    sb.from('accessi_utenti').select('*').gte('giorno', da).order('giorno', { ascending: false }).limit(5000)]);
  const manca = (e) => e && !/permission denied/i.test(e.message || '') && /schema cache|does not exist|Could not find the table/i.test(e.message || '');
  if (manca(v.error) || manca(a.error)) return null;
  if (v.error) throw traduciErrore(v.error); if (a.error) throw traduciErrore(a.error);
  return { visite: v.data || [], accessi: a.data || [] };
}

// ---- Dove siamo: l'indirizzo sta nel database (non nei file del sito, che sono pubblici) ----
/** @returns {object|null|undefined} la riga, {} se non ancora compilata, null se manca l'aggiornamento del database */
export async function doveSiamo() {
  const { data, error } = await sb.from('dove_siamo').select('*').eq('id', 1).maybeSingle();
  if (error) { if (!/permission denied/i.test(error.message || '') && /schema cache|does not exist|Could not find the table/i.test(error.message || '')) return null; throw traduciErrore(error); }
  return data || {};
}
export async function salvaDoveSiamo(riga) {
  const { data, error } = await sb.from('dove_siamo').upsert({ id: 1, ...riga, aggiornato: new Date().toISOString() }).select().maybeSingle();
  if (error) throw traduciErrore(error);
  return data;
}

// ---------- Notifiche dal sito (Web Push) ----------
// Se il database non è ancora aggiornato le funzioni non esistono: in quel caso si torna null e il sito resta com'era.
const mancaPush = (e) => /push_|schema cache|does not exist|Could not find the function/i.test((e && e.message) || '');
export async function pushChiave() { if (demo || !sb) return null; const { data, error } = await sb.rpc('push_chiave_pubblica'); if (error) { if (mancaPush(error)) return null; throw traduciErrore(error); } return data || null; }
export async function pushIscrivi(endpoint, p256dh, auth) { return ok(await sb.rpc('push_iscrivi', { p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth })); }
export async function pushDisiscrivi(endpoint) { return ok(await sb.rpc('push_disiscrivi', { p_endpoint: endpoint })); }
/** Mette in coda una notifica per me. quando = Date (o niente per subito). Torna il numero del messaggio. */
export async function pushAccoda(titolo, testo, dove = '#/', quando = null) { return ok(await sb.rpc('push_accoda', { p_titolo: titolo, p_testo: testo, p_dove: dove, ...(quando ? { p_quando: quando.toISOString() } : {}) })); }
export async function pushEsito(id) { const { data, error } = await sb.from('push_coda').select('inviata,esito').eq('id', id).maybeSingle(); if (error) return null; return data; }
/** Gli avvisi che mi sono stati spediti negli ultimi giorni (il programma li tiene 15 giorni). Ognuno legge solo i suoi. */
export async function pushRicevute() {
  if (demo) { const stamattina = new Date(); stamattina.setHours(7, 0, 0, 0); const fa = (min) => new Date(stamattina.getTime() - min * 60000).toISOString();   // orari fermi: il pallino "nuovo" si spegne dopo la lettura
    return [{ id: 3, tipo: 'meteo', titolo: 'Meteo a Torvaianica', testo: '• Vento forte: domani raffiche fino a 68 km/h, domenica raffiche fino a 79 km/h. Controlla tutori, legature e picchetti del telo.\n• Pioggia in arrivo: domani circa 9 mm. Puoi sospendere l\'irrigazione per un giorno o due.', dove: '#/meteo?avvisi=v0102,v0103,p0102', inviata: fa(0) },
      { id: 2, tipo: 'mattino', titolo: 'Orto: 2 cose da fare oggi', testo: 'Zappare e togliere le erbacce (4 colture)\nControllo impianto', dove: '#/', inviata: fa(60 * 26) },
      { id: 1, tipo: 'tutti', titolo: 'Sabato si taglia l\'erba lungo il muro', testo: 'Chi può dia una mano dalle 9.', dove: '#/', inviata: fa(60 * 24 * 5) }]; }
  if (!sb) return [];
  const { data, error } = await sb.from('push_coda').select('id,tipo,titolo,testo,dove,inviata').not('inviata', 'is', null).order('inviata', { ascending: false }).limit(40);
  return error ? [] : data || [];
}
// Sveglia il programma che spedisce: sia passando dal database, sia chiamandolo direttamente con il mio accesso.
export async function pushSveglia() {
  try { await sb.rpc('push_spedisci'); } catch { /* ci pensa il timer */ }
  try { await sb.functions.invoke('push', { body: { azione: 'spedisci' } }); } catch { /* ci pensa il timer */ }
}
export async function pushATutti(titolo, testo) { return ok(await sb.rpc('push_a_tutti', { p_titolo: titolo, p_testo: testo })); }
/** Per l'amministratore: chi ha attivato le notifiche. null se il database non è aggiornato. */
export async function pushChi() { if (demo || !sb) return null; const { data, error } = await sb.rpc('push_chi'); if (error) return null; return data; }
