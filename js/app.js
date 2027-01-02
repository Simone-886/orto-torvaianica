// =====================================================================
//  ORTO TORVAIANICA — applicazione
// =====================================================================
import * as db from './db.js';
import { vesti, icona } from './icone.js';
import * as NT from './ntfy.js';
import * as PUSH from './push.js';
import { CONFIG } from './config.js';
import { caricaMeteo, caricaMeteoLuogo, caricaClima, climaInMemoria, caricaVentoOrario, descriviCodice, caricaStorico, storicoInMemoria } from './meteo.js';
import * as ST from './storico.js';
import * as R from './regole.js';
import * as Sole from './sole.js';
import * as G from './guida.js';
import * as P from './problemi.js';
import { immagine } from './immagini.js';
import { passiImpianto, haAiuto, linkVideo } from './aiuto.js';
import * as V from './varieta.js';
import { ORTOMIO, urlOrtoMio, VIDEO_ORTAGGIO } from './ortomio.js';
import { catalogoDi, ETICHETTA_COME } from './catalogo.js';
import * as T from './terra.js';
import { creaScena } from './scena3d.js';
import { PAROLE, paroleIn, linkVideoParola } from './parole.js';
import { pianta } from './piante.js';

const $app = document.getElementById('app');
// le icone disegnate prendono il posto delle emoji nei menu, ogni volta che la pagina cambia
new MutationObserver(() => vesti(document.body)).observe(document.body, { childList: true, subtree: true });   // tutta la pagina: anche i riquadri che si aprono sopra
const S = {
  sessione: null, profilo: null, offline: false, lotti: [], mappa: [], lottoSel: localStorage.getItem('orto-lotto') || 'tutti', sezione: localStorage.getItem('orto-sezione') || '',
  dati: null, meteo: null, recupero: false, installa: null,
};
const isAdmin = () => S.profilo?.ruolo === 'admin';

// ---------------------------------------------------------------------
// Utilità
// ---------------------------------------------------------------------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const oggi = () => R.isoOggi();
const fData = R.formatoData;
const kg = (n) => (Math.round(n * 100) / 100).toLocaleString('it-IT', { maximumFractionDigits: 2 });
const vai = (h) => { if (location.hash === h) render(); else location.hash = h; };
const etichetta = (c) => { const i = R.infoColtura(c.specie); return `${i.icona} ${esc(i.nome)}${c.varieta ? ' <span class="muted">' + esc(c.varieta) + '</span>' : ''}`; };

function toast(msg, tipo = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast ' + tipo; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('via'), 2600);
  setTimeout(() => t.remove(), 3200);
}

// Conferma dentro la pagina (i riquadri di conferma del browser non funzionano ovunque)
function chiedi(msg, si = 'Conferma', no = 'Annulla') {
  return new Promise((risolvi) => {
    const d = document.createElement('div');
    d.className = 'velo';
    d.innerHTML = `<div class="card dialogo" role="dialog" aria-modal="true"><p>${esc(msg)}</p>
      <div class="riga-btn"><button type="button" class="btn secondario" data-r="0">${esc(no)}</button>
      <button type="button" class="btn" data-r="1">${esc(si)}</button></div></div>`;
    d.onclick = (e) => { const b = e.target.closest('[data-r]'); if (b || e.target === d) { d.remove(); risolvi(b?.dataset.r === '1'); } };
    document.body.appendChild(d);
  });
}

function parametri() {
  // i link delle email di Supabase tornano con #access_token=… o #error=…: li tratta come la pagina iniziale
  if (/^#(access_token|error|type)=/.test(location.hash) || location.hash.includes('access_token=')) return { parti: [], q: new URLSearchParams() };
  const [percorso, query] = location.hash.replace(/^#/, '').split('?');
  return { parti: (percorso || '/').split('/').filter(Boolean), q: new URLSearchParams(query || '') };
}

// Proposta della settimana: vale per il mio lotto già configurato (il primo, se ne ho più di uno)
// Per quale lotto propongo: quello scelto in alto se è tuo; altrimenti il tuo lotto vero (non l'area di prova)
const lottoProposte = () => { if (sezione() === 'oliveto') return null; const mio = (l) => l.assegnato_a === S.sessione?.user?.id && !eFuori(l) && (l.configurato || (S.dati?.filari || []).some((f) => f.lotto_id === l.id));
  const scelto = S.lottoSel !== 'tutti' ? S.lotti.find((l) => String(l.id) === String(S.lottoSel) && mio(l)) : null;
  return scelto || S.lotti.find((l) => mio(l) && !/area di prova/i.test(l.descrizione || '')) || null; };
function proposteNo() { let loc = {}; try { loc = JSON.parse(localStorage.getItem('orto-proposte-no') || '{}'); } catch { loc = {}; }
  return { ...((S.sessione && S.sessione.user && S.sessione.user.user_metadata && S.sessione.user.user_metadata.proposte_no) || {}), ...loc }; }
function salvaProposteNo(m) { try { localStorage.setItem('orto-proposte-no', JSON.stringify(m)); } catch { /* pazienza */ }
  if (S.sessione && S.sessione.user) { S.sessione.user.user_metadata = { ...(S.sessione.user.user_metadata || {}), proposte_no: m }; if (!db.demo && !S.offline) db.segnaProposteNo(m); } }
const proposteOggi = (lp) => R.proposteSettimana({ lottoId: lp.id, colture: S.dati.colture, filari: S.dati.filari, meteo: S.meteo, oggi: oggi(), rifiutate: proposteNo(),
  mieiLotti: S.lotti.filter((l) => l.assegnato_a === S.sessione?.user?.id).map((l) => l.id) });
// Chi coltiva il lotto: la persona con l'account, oppure il nome scritto a mano dall'amministratore per chi l'account non ce l'ha
const chiDi = (l) => l.assegnatario?.nome || l.assegnatario?.email || (l.intestatario ? `${l.intestatario} (senza account)` : '');
// I lotti che coltivo io. L'amministratore vede anche gli altri, ma solo se sceglie "Tutto il terreno".
// Due sezioni: 🥬 Orto e 🫒 Oliveto. Chi ha tutte e due le cose sceglie cosa guardare; chi ne ha una sola non vede niente di nuovo.
const mieiDiTipo = (oliv) => S.lotti.filter((l) => (l.tipo === 'oliveto') === oliv);
const dueSezioni = () => mieiDiTipo(true).length > 0;          // chi ha un oliveto vede tutte e due le sezioni; chi ha solo l'orto, solo l'orto
const sezione = () => (!mieiDiTipo(true).length ? 'orto' : S.sezione === 'oliveto' || S.sezione === 'orto' ? S.sezione : (mieiDiTipo(false).length ? 'orto' : 'oliveto'));
const inSezione = (l) => (l.tipo === 'oliveto') === (sezione() === 'oliveto');
function cambiaSezione(sz) { S.sezione = sz; S.lottoSel = 'tutti'; try { localStorage.setItem('orto-sezione', sz); localStorage.setItem('orto-lotto', 'tutti'); } catch { /* pazienza */ } }
const lottiMiei = () => { const uid = S.sessione?.user?.id; const tutti = S.lotti.filter(inSezione); const m = tutti.filter((l) => l.assegnato_a === uid);
  if (sezione() === 'oliveto' && isAdmin()) return tutti;            // l'amministratore segue anche gli oliveti non ancora intestati
  return m.length || !isAdmin() ? (isAdmin() ? m : tutti) : tutti; };
function lottiVisibili() {
  if (S.lottoSel === 'terreno' && isAdmin()) return S.lotti.filter(inSezione);
  if (S.lottoSel === 'tutti') return lottiMiei();
  const l = S.lotti.find((x) => String(x.id) === String(S.lottoSel));
  return l && inSezione(l) ? [l] : lottiMiei();
}

async function conErrore(fn) {
  try { return await fn(); } catch (e) { toast(e.message || 'Errore', 'errore'); console.error(e); return undefined; }
}

// ---------------------------------------------------------------------
// Dati
// ---------------------------------------------------------------------
const CACHE_DATI = 'orto-dati-v1';
function leggiCache() { try { return JSON.parse(localStorage.getItem(CACHE_DATI) || 'null'); } catch { return null; } }
const senzaRete = (e) => !!(e && (e.rete || db.traduciErrore(e).rete));

async function caricaDati(forza = false) {
  if (S.dati && !forza && Date.now() - S.dati.t < 60000) return S.dati;
  try {
    await scaricaDati();
    S.offline = false;
    try { localStorage.setItem(CACHE_DATI, JSON.stringify({ uid: S.sessione.user.id, profilo: S.profilo, lotti: S.lotti, mappa: S.mappa, dati: S.dati })); } catch { /* memoria piena: pazienza */ }
  } catch (e) {
    // senza rete: si usano i dati dell'ultima apertura
    const c = leggiCache();
    if (!senzaRete(e) || !c || c.uid !== S.sessione.user.id) throw e;
    S.lotti = c.lotti; S.mappa = c.mappa || []; S.dati = { ricorrenze: [], cassette: [], conFoto: [], storico: [], vendita: [], ordini: [], impNeg: [], eventi: [], partecipanti: [], ...c.dati, t: Date.now() }; S.offline = true; applicaTempiPosti();
  }
  return S.dati;
}

async function scaricaDati() {
  S.lotti = await db.lotti();
  // tutti i lotti per la piantina (di quelli altrui si sa solo se sono liberi)
  S.mappa = isAdmin() ? S.lotti.map((l) => ({ ...l, libero: !l.assegnato_a && !l.intestatario }))
    : await db.mappaLotti().catch(() => S.lotti.map((l) => ({ ...l, libero: false })));
  if (S.lottoSel !== 'tutti' && !(S.lottoSel === 'terreno' && isAdmin()) && !S.lotti.some((l) => String(l.id) === String(S.lottoSel))) S.lottoSel = 'tutti';
  const ids = S.lotti.map((l) => l.id);
  const da = R.aggiungiGiorni(oggi(), -800);
  const [filari, colture, attivita, raccolti, ricorrenze, cassette, conFoto, storico, vendita, ordini, impNeg, eventi, partecipanti] = await Promise.all([
    db.filari(ids), db.colture(ids), db.attivita(ids, { daData: da }), db.raccolti(ids, { daData: da }), db.ricorrenze(ids),
    db.cassette(ids).catch(() => null), db.raccoltiConFoto(ids).catch(() => null), db.storico(ids).catch(() => null),
    db.vendita(ids).catch(() => null), db.ordini(ids).catch(() => null), db.impostazioniNegozio(ids).catch(() => null),
    db.eventi().catch(() => null), db.partecipanti().catch(() => null),
  ]);
  S.oggetti = await db.oggettiMappa().catch(() => null);   // null = non ancora attivi
  // cassette e foto: null = il database non è ancora aggiornato per queste funzioni
  S.dati = { t: Date.now(), filari, colture, attivita, raccolti, ricorrenze, cassette: cassette || [], conFoto: conFoto || [], cassetteAttive: cassette !== null, fotoAttive: conFoto !== null, storico: storico || [],
    vendita: vendita || [], ordini: ordini || [], impNeg: impNeg || [], negozioAttivo: vendita !== null && ordini !== null && impNeg !== null,
    eventi: eventi || [], partecipanti: partecipanti || [], eventiAttivi: eventi !== null && partecipanti !== null };
  applicaTempiPosti();
  return S.dati;
}
const invalida = () => { if (S.dati) S.dati.t = 0; };

// ---------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------
function layout(titolo, corpo, { indietro = null, attivo = '', senzaLotto = false } = {}) {
  if (titolo === 'Oggi') setTimeout(popupIngresso, 400);
  const mieiSel = lottiMiei(); const altroScelto = S.lotti.find((l) => String(l.id) === String(S.lottoSel) && !mieiSel.includes(l));
  const sel = senzaLotto || ['Guida', 'Amministrazione', 'Bilancio', 'Il mio profilo', 'Notifiche', 'Avvisi ricevuti', 'Cerca'].includes(titolo) ? '' : mieiSel.length > 1 || altroScelto || (isAdmin() && S.lottoSel === 'terreno') ? `
    <select id="selLotto" aria-label="Quale lotto vuoi vedere">
      ${mieiSel.length > 1 ? `<option value="tutti" ${S.lottoSel === 'tutti' ? 'selected' : ''}>Tutti i miei lotti</option>` : ''}
      ${mieiSel.map((l) => `<option value="${l.id}" ${String(S.lottoSel) === String(l.id) || (mieiSel.length === 1 && S.lottoSel === 'tutti') ? 'selected' : ''}>${esc(l.nome)}</option>`).join('')}
      ${altroScelto ? `<option value="${altroScelto.id}" selected>${esc(altroScelto.nome)} (di un altro)</option>` : ''}
      ${isAdmin() && S.lottoSel === 'terreno' ? '<option value="terreno" selected>🛠️ Tutto il terreno</option>' : ''}
    </select>` : (mieiSel[0] && !indietro && titolo !== mieiSel[0].nome ? `<span class="pill">${esc(mieiSel[0].nome)}</span>` : ''); // nelle pagine interne il nome del lotto toglierebbe spazio al titolo
  const nCoda = db.coda().length;
  // nelle pagine interne la scelta del lotto va sotto la barra: di fianco al titolo lo tagliava ("Comp…")
  const selSotto = Boolean(indietro) && sel.includes('<select');
  $app.innerHTML = `
    <header class="barra">
      ${indietro ? `<button class="icona-btn" data-go="${indietro}" aria-label="Indietro">←</button>` : attivo && attivo !== 'altro' ? '<button type="button" class="icona-btn cerca-testa" data-cerca-vai aria-label="Cerca nel sito" title="Cerca nel sito">🔍</button>' : '<span class="logo">🌱</span>'}
      <h1 class="${titolo.length > 19 ? 'lungo' : ''}">${esc(titolo)}</h1>
      ${selSotto ? '' : sel}
      <button type="button" class="icona-btn aggiorna-btn" data-aggiorna-sito aria-label="Aggiorna il sito all'ultima versione" title="Aggiorna il sito">🔄</button>
      <button type="button" class="icona-btn campana-btn ${avvisiNuovi() ? 'nuovi' : ''}" data-go="#/avvisi" aria-label="Avvisi ricevuti" title="Avvisi ricevuti">🔔</button>
    </header>
    ${selSotto ? `<div class="sotto-barra"><span>Stai guardando</span>${sel}</div>` : ''}
    ${nCoda ? `<div class="avviso-coda">📶 ${nCoda} registrazion${nCoda === 1 ? 'e' : 'i'} in attesa di rete <button class="link" id="btnCoda">Invia ora</button></div>` : ''}
    ${db.demo ? `<div class="avviso-demo">${db.demoAdmin ? '🛠️ <strong>Prova da amministratore:</strong> un terreno finto con persone inventate. In <strong>Altro → Amministrazione</strong> vedi lotti, utenti, piantina e bilancio. Puoi toccare tutto: niente è vero e niente viene salvato.'
      : '👀 <strong>Prova da visitatore:</strong> l\'orto è vuoto e lo costruisci tu da zero. Puoi provare tutto: niente viene salvato, e chiudendo la pagina si azzera.'}
      <span><a class="link" href="mailto:${esc(CONFIG.emailContatto)}?subject=${encodeURIComponent('Parere sul sito Orto Torvaianica')}">✉️ Dimmi cosa ne pensi</a> · <button class="link" data-giro>🧭 Come funziona</button> · <button class="link" id="esciDemo">Esci dalla prova</button></span></div>` : ''}
    ${S.offline ? '<div class="avviso-coda">📴 Senza rete: vedi i dati dell\'ultima apertura. Puoi registrare attività e raccolti, partono quando torna la connessione.</div>' : ''}
    ${!indietro && dueSezioni() ? `<div class="due-sez" role="tablist" aria-label="Cosa vuoi guardare">
      <button type="button" role="tab" data-sez="orto" class="${sezione() === 'orto' ? 'on' : ''}" aria-selected="${sezione() === 'orto'}">🥬 Orto</button>
      <button type="button" role="tab" data-sez="oliveto" class="${sezione() === 'oliveto' ? 'on' : ''}" aria-selected="${sezione() === 'oliveto'}">🫒 Oliveto</button></div>` : ''}
    <main>${indietro ? linguette() : ''}${corpo}</main>
    <nav class="tab">
      <a href="#/" class="${attivo === 'oggi' ? 'on' : ''}"><span>🏠</span>Oggi</a>
      <a href="#/lotto" class="${attivo === 'lotto' ? 'on' : ''}"><span>🌿</span>Lotto</a>
      <a href="#/registra" class="piu ${attivo === 'registra' ? 'on' : ''}"><span>＋</span>Registra</a>
      <a href="#/calendario" class="${attivo === 'calendario' || attivo === 'adesso' ? 'on' : ''}"><span>📅</span>Calendario</a>
      <a href="#/altro" class="${attivo === 'altro' ? 'on' : ''}"><span>☰</span>Altro</a>
    </nav>`;
  const s = document.getElementById('selLotto');
  if (s) s.onchange = () => { S.lottoSel = s.value; localStorage.setItem('orto-lotto', s.value); render(); };
  document.querySelectorAll('.due-sez [data-sez]').forEach((b) => { b.onclick = () => { if (b.dataset.sez === sezione()) return; cambiaSezione(b.dataset.sez); if (location.hash.startsWith('#/lotto/')) vai('#/lotto'); else render(); }; });
  const bc = document.getElementById('btnCoda');
  if (bc) bc.onclick = async () => { const n = await db.svuotaCoda(); toast(n ? `Inviate ${n} registrazioni` : 'Ancora nessuna rete'); invalida(); render(); };
  window.scrollTo(0, 0);
  caricaAvvisi();   // al massimo ogni minuto e mezzo: accende il pallino sul campanello se è arrivato qualcosa
}

document.addEventListener('click', (e) => { if (e.target.closest('#esciDemo')) db.auth.esci(); if (e.target.closest('[data-giro]')) { e.preventDefault(); mostraGiro(0); } });

// Tasto 🔄 (in alto in ogni pagina e in fondo ad Altro): butta via la copia vecchia del sito rimasta sul telefono e scarica l'ultima
async function aggiornaSito() {
  toast('Scarico l\'ultima versione…');
  try { if ('serviceWorker' in navigator) { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map((r) => r.unregister())); }
    if (window.caches) { const ks = await caches.keys(); await Promise.all(ks.map((k) => caches.delete(k))); }
    await Promise.all(['index.html', 'js/app.js', 'js/regole.js', 'js/db.js', 'css/style.css', 'sw.js'].map((f) => fetch(f, { cache: 'reload' }).catch(() => null)));
  } catch { /* pazienza: ricarico lo stesso */ }
  location.reload();
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-aggiorna-sito]')) { e.preventDefault(); aggiornaSito(); } });
// Il tasto "?": che versione ho su questo apparecchio, e se è l'ultima pubblicata
async function mostraVersione() {
  const mia = NOVITA_ULTIMA; const d = document.createElement('div'); d.className = 'velo';
  const disegna = (stato) => { d.innerHTML = `<div class="card dialogo" role="dialog" aria-modal="true"><h2>Versione del sito</h2>
    <p class="versione-num">Su questo apparecchio: <strong>versione ${mia}</strong></p>${stato}
    <div class="riga-btn"><button type="button" class="btn secondario" data-chiudi>Chiudi</button><button type="button" class="btn" data-aggiorna-sito>🔄 Aggiorna adesso</button></div></div>`; };
  disegna('<p class="muted">Controllo qual è l\'ultima pubblicata…</p>');
  d.onclick = (e) => { if (e.target === d || e.target.closest('[data-chiudi]')) d.remove(); };
  document.body.appendChild(d);
  let ultima = null;
  try { const t = await (await fetch(`sw.js?x=${Date.now()}`, { cache: 'no-store' })).text(); const m = t.match(/orto-v(\d+)/); if (m) ultima = Number(m[1]); } catch { /* senza rete */ }
  if (!d.isConnected) return;
  disegna(ultima === null ? '<p>📶 Senza rete non riesco a controllare se ce n\'è una più nuova.</p>'
    : ultima > mia ? `<p class="evidenza-testo">⬆️ È uscita la <strong>versione ${ultima}</strong>. Premi "Aggiorna adesso" per averla.</p>`
      : '<p>✅ <strong>Sei aggiornato</strong>: è l\'ultima versione pubblicata.</p>');
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-versione]')) { e.preventDefault(); mostraVersione(); } });
// Il sito controlla da solo se è uscita una versione nuova (all'apertura e quando ci torni sopra, al massimo ogni 20 minuti)
// e mostra una riga in alto: chi non conosce il tasto con le frecce non resta indietro.
let ultimoControlloVersione = 0;
async function controllaVersione() {
  if (Date.now() - ultimoControlloVersione < 20 * 60000 || !navigator.onLine) return; ultimoControlloVersione = Date.now();
  let ultima = null;
  try { const t = await (await fetch(`sw.js?x=${Date.now()}`, { cache: 'no-store' })).text(); const m = t.match(/orto-v(\d+)/); if (m) ultima = Number(m[1]); } catch { return; }
  if (!ultima || ultima <= NOVITA_ULTIMA || document.getElementById('nuovaVersione')) return;
  try { if (sessionStorage.getItem('orto-agg-tentato') === String(ultima)) return; } catch { /* pazienza */ }   // già provato in questa visita: niente tormentone
  const d = document.createElement('button'); d.type = 'button'; d.id = 'nuovaVersione'; d.className = 'nuova-versione';
  d.innerHTML = `🆕 È uscita una versione nuova del sito. <strong>Tocca qui per aggiornare</strong>`;
  d.onclick = () => { try { sessionStorage.setItem('orto-agg-tentato', String(ultima)); } catch { /* pazienza */ } aggiornaSito(); };
  document.body.appendChild(d);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) controllaVersione(); });
setTimeout(controllaVersione, 4000);

// ---------- "Dove siamo": indirizzo e strada per arrivare, solo per chi ha un account autorizzato ----------
async function viewDove(q) {
  const opz = { indietro: '#/altro', attivo: 'altro', senzaLotto: true };
  // nella prova da visitatore l'indirizzo vero non esiste proprio: non viene nemmeno chiesto al database
  if (db.demo) return layout('Dove siamo', `<div class="card"><h2>📍 Dove siamo</h2><p>L'orto è a <strong>Torvaianica</strong>, nel comune di Pomezia, a sud di Roma.</p>
    <p class="piccolo muted">L'indirizzo preciso e la strada per arrivare li vede solo chi ha un account. Vuoi venire a trovarci? Scrivici e ci mettiamo d'accordo.</p>
    <a class="btn grande" href="mailto:${esc(CONFIG.emailContatto)}?subject=${encodeURIComponent('Vorrei visitare l\'orto di Torvaianica')}">✉️ Scrivici per venire a trovarci</a></div>`, opz);
  layout('Dove siamo', '<div class="card vuoto">Carico…</div>', opz);
  const d = await db.doveSiamo().catch(() => undefined);
  if (location.hash.split('?')[0] !== '#/dove') return;
  if (d === undefined) return layout('Dove siamo', '<div class="card vuoto">Per vedere dove siamo serve la connessione.</div>', opz);
  if (d === null) return layout('Dove siamo', '<div class="card evidenza">Per questa pagina va eseguito una volta l\'aggiornamento del database (file <code>aggiornamento-dove-siamo.sql</code>).</div>', opz);
  const haPunto = d.lat != null && d.lon != null; const punto = haPunto ? `${Number(d.lat)},${Number(d.lon)}` : '';
  const meta = haPunto ? punto : encodeURIComponent(d.indirizzo || '');
  const modifica = isAdmin() && (q.get('modifica') === '1' || (!d.indirizzo && !haPunto));
  const scheda = d.indirizzo || haPunto ? `<div class="card"><h2>📍 Dove siamo</h2>
      ${d.indirizzo ? `<p class="dove-ind">${esc(d.indirizzo)}</p>` : ''}
      ${d.indicazioni ? `<p>${esc(d.indicazioni).replace(/\n/g, '<br>')}</p>` : ''}
      <a class="btn grande" href="https://www.google.com/maps/dir/?api=1&destination=${meta}" target="_blank" rel="noopener">🧭 Portami lì con Google Maps</a>
      <div class="riga-btn"><a class="btn secondario" href="https://www.google.com/maps/search/?api=1&query=${meta}" target="_blank" rel="noopener">Vedi sulla mappa</a>
        ${haPunto ? `<a class="btn secondario" href="https://maps.apple.com/?daddr=${punto}" target="_blank" rel="noopener">Apri in Mappe (iPhone)</a>` : ''}</div>
      <button class="btn secondario" id="doveCopia">📋 Copia l'indirizzo</button>
      <p class="muted piccolo">Questa pagina la vede solo chi ha un account autorizzato. Per favore non girare l'indirizzo a chi non conosci: se qualcuno vuole venire, fallo scrivere a chi gestisce l'orto.</p>
      ${isAdmin() && !modifica ? '<button class="link" data-go="#/dove?modifica=1">✏️ Cambia indirizzo e indicazioni</button>' : ''}</div>`
    : (isAdmin() ? '' : '<div class="card vuoto">L\'indirizzo non è ancora stato inserito. Chiedilo a chi gestisce l\'orto.</div>');
  const form = modifica ? `<div class="card"><h2>✏️ ${d.indirizzo || haPunto ? 'Cambia' : 'Scrivi'} dove siamo</h2>
      <p class="muted piccolo">Lo scrivi tu qui e resta nel database: lo vede solo chi ha un account autorizzato. Non compare nella pagina di accesso né nella prova da visitatore.</p>
      <form id="fDove">
        <label>Indirizzo<input id="dvInd" maxlength="200" value="${esc(d.indirizzo || '')}" placeholder="Via, numero, Torvaianica (Pomezia)"></label>
        <label>Il punto del cancello su Google Maps<input id="dvPunto" value="${haPunto ? esc(punto) : ''}" placeholder="Incolla le coordinate, es. 41.6123, 12.4567">
          <small class="muted">In Google Maps tieni premuto sul cancello: in alto compaiono due numeri, copiali qui. Così il navigatore porta all'ingresso giusto. I link corti di Maps non si leggono.</small></label>
        <label>Come si arriva, dove si parcheggia (se vuoi)<textarea id="dvNote" rows="4" maxlength="1000" placeholder="es. Dopo la rotonda la seconda a destra. Il cancello è verde, si parcheggia dentro a sinistra.">${esc(d.indicazioni || '')}</textarea></label>
        <button class="btn grande" type="submit">Salva</button>
      </form></div>` : '';
  layout('Dove siamo', scheda + form, opz);
  const cp = document.getElementById('doveCopia'); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(d.indirizzo || punto); toast('Copiato ✓'); } catch { toast('Non riesco a copiare: tieni premuto sull\'indirizzo', 'errore'); } };
  const f = document.getElementById('fDove'); if (f) f.onsubmit = async (e) => { e.preventDefault();
    const ind = document.getElementById('dvInd').value.trim(); const pt = document.getElementById('dvPunto').value.trim(); const pos = pt ? leggiPosizione(pt) : null;
    if (pt && !pos) return toast('Non riesco a leggere il punto: incolla i due numeri delle coordinate', 'errore');
    if (!ind && !pos) return toast('Scrivi almeno l\'indirizzo o il punto', 'errore');
    e.submitter.disabled = true;
    const r = await conErrore(() => db.salvaDoveSiamo({ indirizzo: ind || null, lat: pos ? Math.round(pos.lat * 1e6) / 1e6 : null, lon: pos ? Math.round(pos.lon * 1e6) / 1e6 : null, indicazioni: document.getElementById('dvNote').value.trim() || null }));
    if (r !== undefined) { toast('Salvato ✓'); vai('#/dove'); if (location.hash === '#/dove') render(); } else e.submitter.disabled = false; };
}

// ---------- "Come si usa il sito": tutto quello che c'è, in poche righe, con il tasto per andarci ----------
const USO = [
  ['🏠 Ogni giorno', [
    ['Oggi', 'Il meteo, le cose da fare e cosa puoi piantare questa settimana. Su ogni lavoro: "Fatto oggi", "Come si fa", "Ricordamelo".', '#/', 'Apri Oggi'],
    ['Registra (il tasto verde)', 'Segni in due tocchi un lavoro fatto o un raccolto. Il sito ricalcola da solo le scadenze.', '#/registra', 'Registra un lavoro'],
    ['Cosa piantare adesso', 'Semi e piantine adatti al periodo, al meteo e alla luna, senza dover programmare niente.', '#/adesso', 'Guarda cosa piantare'],
    ['Notifiche', 'Un avviso sul telefono con i lavori del giorno, all\'ora che scegli tu, anche a sito chiuso.', '#/notifiche', 'Imposta le notifiche']]],
  ['🌿 Il tuo lotto', [
    ['Lotto', 'I filari e cosa c\'è in ognuno. La prima volta ti guida passo passo: ti chiede come bagni e prepara i filari.', '#/lotto', 'Apri il lotto'],
    ['Calendario', 'I lavori dei prossimi mesi, settimana per settimana. Puoi portarlo nel calendario del telefono.', '#/calendario', 'Apri il calendario'],
    ['Guida agli ortaggi', 'Per ogni ortaggio: come si pianta, sostegni, legature, tagli, acqua e problemi. Ci arrivi anche dal tasto "Come si fa".', '#/guida', 'Apri la guida']]],
  ['📒 Tenere traccia', [
    ['I miei raccolti', 'Quanto hai raccolto, per mese e per ortaggio, con i grafici.', '#/raccolti', 'Vedi i raccolti'],
    ['Diario con le foto', 'Foto datate del lotto e delle piante, e i tuoi tempi veri dalla semina alla raccolta.', '#/diario', 'Apri il diario'],
    ['Attività ricorrenti', 'Lavori che vuoi ricordarti a cadenza fissa: concime, trattamenti, controlli.', '#/ricorrenze', 'Le mie attività']]],
  ['🍂 Terra e risparmio', [
    ['Compost, concimi e semi', 'Come fare il cumulo a strati, quanta paglia e concime servono per i tuoi metri, le piantine dal seme e i semi da tenere.', '#/terra', 'Apri'],
    ['Risparmiare', 'Dove si spende di più in un orto e come spendere meno, guardando anche quello che hai piantato.', '#/risparmiare', 'Come spendere meno'],
    ['Meteo e sole', 'Gli ultimi sette giorni e i prossimi sette, e come girano luce e ombre sul terreno.', '#/meteo', 'Apri il meteo']]],
  ['🧺 Insieme agli altri', [
    ['Prenotazioni e cassetta', 'Metti a disposizione quello che avanza e chi vuole lo prenota.', '#/vendita', 'Apri le prenotazioni'],
    ['Eventi', 'Giornate di lavoro, cene, appuntamenti all\'orto: chi viene lo segna.', '#/eventi', 'Vedi gli eventi'],
    ['Dove siamo', 'L\'indirizzo e la strada per arrivare, con il tasto che apre Google Maps. Lo vede solo chi ha un account.', '#/dove', 'Come arrivare']]],
  ['🫒 Olive e altri posti', [
    ['Oliveto in un altro posto', 'Segui un oliveto lontano: meteo, gelate e lavori calcolati sul clima di quel posto. I mesi li puoi cambiare tu.', '#/posto/nuovo', 'Aggiungi un oliveto'],
    ['Popola i dati', 'Scrivi quello che sai del terreno (tipo di terra, acqua, varietà, analisi): i consigli si adattano.', '#/popola', 'Popola i dati'],
    ['Ho sbagliato qualcosa? Correggimi', 'Se un consiglio o una data non tornano, scrivilo: arriva a chi gestisce il sito.', '#/correggi', 'Scrivi una correzione']]],
  ['🔝 I tasti in alto', [
    ['🔍 Cerca nel sito', 'La barra in cima a Oggi, Lotto, Registra, Calendario e Altro: scrivi una parola e trovi pagine, ortaggi, lavori della guida, problemi e le tue colture.', '#/cerca', 'Cerca nel sito'],
    ['Il menu dei lotti', 'Se hai più di un lotto, scegli quale guardare. Vedi solo i tuoi.', '', ''],
    ['🔄 Le due frecce', 'Scarica l\'ultima versione del sito. Di solito non serve: quando esce una versione nuova compare una riga in alto da toccare.', '', ''],
    ['? Il punto interrogativo', 'Ti dice che versione hai su quel telefono o computer, e se è l\'ultima.', '', '']]],
];
const USO_ADMIN = ['🛠️ Solo per chi amministra', [
  ['Amministrazione', 'Lotti, utenti da autorizzare, persone senza account, quote, la piantina da disegnare a mano, il registro degli accessi.', '#/admin', 'Apri l\'amministrazione'],
  ['Vedere tutto il terreno', 'Di solito vedi solo i tuoi lotti. Per guardare i lavori di tutti c\'è il tasto in cima alla pagina Amministrazione.', '#/admin', 'Vai al tasto'],
  ['Bilancio', 'Entrate, uscite, quote dei lotti e quanto pesa ogni voce di spesa. Lo vedi solo tu.', '#/bilancio', 'Apri il bilancio']]];
function viewComeSiUsa() {
  const gruppi = isAdmin() ? [...USO, USO_ADMIN] : USO;
  layout('Come si usa il sito', `
    <div class="card evidenza"><strong>🧭 Tutto quello che c'è, in breve</strong><p class="piccolo">Tocca un gruppo per aprirlo. Per cominciare bastano due cose: guardare <strong>Oggi</strong> e usare il tasto verde <strong>Registra</strong>. Il resto viene dopo.</p></div>
    ${gruppi.map(([tit, voci], i) => `<details class="card tendina uso" ${i === 0 ? 'open' : ''}><summary>${tit}</summary>
      ${voci.map(([n, t, link, etich]) => `<div class="uso-voce"><strong>${n}</strong><p class="piccolo">${t}</p>${link ? `<button class="btn secondario piccolo-btn" data-go="${link}">${etich}</button>` : ''}</div>`).join('')}</details>`).join('')}
    <button class="btn secondario grande" data-giro>▶️ Guarda la presentazione in otto passi</button>
    <button class="btn secondario grande" id="usoNovita">🆕 Cosa è cambiato di recente</button>`, { indietro: '#/altro', attivo: 'altro', senzaLotto: true });
  document.getElementById('usoNovita').onclick = () => mostraNovita(true);
}

// ---------- Cerca: una barra per trovare pagine, ortaggi, guide, problemi e le proprie colture ----------
const senzaAccenti = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const idVoce = (pre, s) => pre + '-' + senzaAccenti(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const taglia = (s, n) => { const t = String(s || ''); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; };
const SOLO_ORTO = ['#/terra?apri=compost', '#/terra?apri=sovescio', '#/acqua', '#/terra?apri=scorte', '#/guida/vicini', '#/adesso', '#/risparmiare', '#/terra', '#/vendita', '#/cassette', '#/dove', '#/eventi', '#/consigli', '#/sole', '#/clima', '#/piantato'];
// le pagine e le parole con cui uno le cerca: [icona, titolo, due parole, indirizzo, parole in più]
const CERCA_PAGINE = [
  ['🏠', 'Oggi', 'Il meteo, le cose da fare e cosa puoi piantare questa settimana', '#/', 'home inizio lavori da fare'],
  ['＋', 'Registra un lavoro', 'Segni in due tocchi un lavoro fatto: il sito ricalcola le scadenze', '#/registra', 'attivita fatto segnare annaffiato bagnato acqua concimato trattamento'],
  ['⚖️', 'Registra un raccolto', 'Quanto hai raccolto, anche con la foto della bilancia', '#/raccolto', 'peso bilancia chili kg raccogliere'],
  ['🌱', 'Ho seminato o piantato', 'Segna la data di semina o di trapianto: i promemoria partono da lì', '#/piantato', 'semina trapianto data piantare'],
  ['🌱', 'Cosa piantare adesso', 'Semi, piantine e innesti adatti al periodo, al meteo e alla luna', '#/adesso', 'seminare periodo luna mese quando'],
  ['🌿', 'Erbe aromatiche', 'Basilico, rosmarino, salvia e gli altri', '#/adesso?vista=aromi', 'aromi aromatiche erbe basilico rosmarino salvia prezzemolo menta timo'],
  ['🌶️', 'Peperoncini', 'Quando si piantano, come si tengono e le varietà per piccantezza', '#/adesso?vista=peperoncini', 'peperoncino piccante piccanti habanero quando piantare seminare'],
  ['📅', 'Calendario', 'I lavori dei prossimi mesi, settimana per settimana', '#/calendario', 'mesi date scadenze settimana'],
  ['🌦️', 'Meteo', 'Gli ultimi sette giorni e i prossimi sette', '#/meteo', 'pioggia temperatura vento previsioni tempo gelo caldo'],
  ['📈', 'Il meteo degli anni passati', 'Gelate, notti fredde, caldo e pioggia degli ultimi dieci anni: quando conviene piantare', '#/clima', 'statistica statistiche storico clima gelate gelata gelo brina grandine grandinate temperature stagioni anni passati quando piantare'],
  ['☀️', 'Sole sul terreno', 'Come si muovono luce e ombre, ora per ora', '#/sole', 'ombra ombre luce'],
  ['🔔', 'Notifiche', 'Un avviso sul telefono con i lavori del giorno, all\'ora che scegli', '#/notifiche', 'avvisi promemoria ricordamelo ora telefono attiva allerta meteo avviso a tutti'],
  ['📊', 'I miei raccolti', 'Quanto hai raccolto, per mese e per ortaggio, con i grafici', '#/raccolti', 'grafici chili storico'],
  ['📷', 'Diario con le foto', 'Foto datate del lotto e delle piante', '#/diario', 'foto fotografie immagini'],
  ['🔁', 'Attività ricorrenti', 'Lavori da ricordare a cadenza fissa: concime, trattamenti, controlli', '#/ricorrenze', 'ripetere cadenza concime trattamenti ricorrenze'],
  ['🍂', 'Compost, concimi e semi', 'Il cumulo a strati, quanta paglia e concime servono, le piantine dal seme', '#/terra', 'cumulo letame stallatico paglia pacciamatura semenzaio fertilizzante'],
  ['🍂', 'Area del compost', 'Dov\'è il compost del terreno, quanto misura, come è divisa e cosa portare', '#/terra?apri=compost', 'compost area recinto bancali dove buttare butto erba potature scarti tritato secco verde misure'],
  ['💶', 'Risparmiare', 'Dove si spende di più in un orto e come spendere meno', '#/risparmiare', 'spese soldi costi prezzi listino'],
  ['🧺', 'Prenotazioni', 'Metti a disposizione quello che avanza e chi vuole lo prenota', '#/vendita', 'prenotare vendere richieste negozio'],
  ['📦', 'Cassette', 'Prepara una cassetta con più prodotti e i pesi', '#/cassette', 'cassetta vendere peso'],
  ['🎪', 'Eventi', 'Fiere, mercatini e incontri: guarda la locandina e segnala se partecipi', '#/eventi', 'fiera mercatino locandina partecipo'],
  ['📍', 'Dove siamo', 'L\'indirizzo e la strada per arrivare, con Google Maps', '#/dove', 'indirizzo strada mappa maps arrivare posizione'],
  ['🫒', 'Aggiungi un oliveto', 'Un oliveto in un altro posto: meteo, gelate e lavori calcolati sul clima di lì', '#/posto/nuovo', 'olivi olive altro posto'],
  ['📥', 'Popola i dati', 'Scrivi quello che sai del terreno: i consigli si adattano', '#/popola', 'terreno analisi varieta dati'],
  ['🧭', 'Come si usa il sito', 'Tutto quello che c\'è, in poche righe', '#/uso', 'aiuto istruzioni spiegazione funziona'],
  ['📖', 'Guida agli ortaggi', 'Per ogni ortaggio: come si pianta, sostegni, tagli, acqua e problemi', '#/guida', 'schede coltivare'],
  ['🛠️', 'Guida: come si fa', 'Impianto a goccia, sostegni, legature, tagli, telo', '#/guida/tecniche', 'tecniche irrigazione acqua bagnare annaffiare goccia vena sostegni legature potatura telo pacciamatura'],
  ['🐛', 'Guida: problemi e malattie', 'Come riconoscerli, perché succedono e cosa fare', '#/guida/problemi', 'malattia malattie insetti parassiti foglie gialle macchie marciume'],
  ['🤝', 'Buoni e cattivi vicini', 'Chi sta bene accanto a chi, e chi è meglio tenere lontano', '#/guida/vicini', 'consociazioni consociazione vicino accanto insieme abbinamenti abbinare compagni fiori utili tagete nasturzio'],
  ['🔤', 'Guida: le parole dell\'orto', 'Le parole spiegate semplici', '#/guida/parole', 'significato vuol dire glossario'],
  ['💡', 'Consigli', 'Terreno, colture, rame, irrigazione', '#/consigli', 'consiglio terreno rame'],
  ['💧', 'Acqua e irrigazione', 'Come arriva l\'acqua al lotto, quando c\'è e cosa collegare al rubinetto', '#/acqua', 'acqua irrigazione rubinetto pompa pozzo riduttore pressione filtro centralina orari turni goccia tubo'],
  ['🌾', 'Sovescio', 'Piante seminate per nutrire la terra: cosa seminare, quanti semi, quando tagliare e interrare', '#/terra?apri=sovescio', 'sovescio favino veccia avena orzo senape concime verde azoto interrare sfalcio falciare terreno stanco fertilita miscuglio'],
  ['🌰', 'Scorte di semi', 'I semi che hai in casa: quanti, di che anno, quando seminarli', '#/terra?apri=scorte', 'semi bustine scorta scorte semenza sementi scadenza vecchi germinano'],
  ['✨', 'Novità', 'Cosa è cambiato nel sito con gli ultimi aggiornamenti', '#novita', 'aggiornamenti versione cambiato nuovo'],
  ['👤', 'Il mio profilo', 'Nome, password, uscire dal sito', '#/profilo', 'password nome email esci uscire account cambiare'],
  ['✍️', 'Ho sbagliato qualcosa? Correggimi', 'Se un consiglio o una data non tornano, scrivilo', '#/correggi', 'errore sbagliato segnalare correzione'],
  ['📲', 'Installare il sito sul telefono', 'Come metterlo sulla schermata Home', '#/altro', 'installa app icona schermata home'],
  ['🔒', 'Privacy', 'Come vengono trattati i dati', 'privacy.html', 'dati personali'],
];
const CERCA_ADMIN = [
  ['🛠️', 'Amministrazione', 'Lotti, utenti, quote, piantina, accessi', '#/admin', 'amministratore gestione terreno'],
  ['💶', 'Bilancio', 'Entrate, uscite e quote dei lotti: lo vedi solo tu', '#/bilancio', 'soldi spese quote entrate uscite imu bolletta affitto anticipo'],
  ['📐', 'Quote e misure dei lotti', 'Paletti, distanze e superfici: i lotti si spostano trascinandoli', '#/admin?vista=quote', 'misure paletti picchetti distanze metri superficie'],
  ['👥', 'Utenti', 'Chi autorizzare, chi ha quale lotto, persone senza account', '#/admin?vista=persone', 'persone autorizzare coltivatori account richieste cancella utente'],
  ['🗺️', 'Lotti', 'Crea, modifica e assegna i lotti', '#/admin?vista=lotti', 'assegnare nuovo lotto area di prova'],
  ['✏️', 'Disegna la piantina', 'Pozzo, compost e altro, messi a mano sulla piantina', '#/admin?vista=disegna', 'mappa piantina pozzo compost disegno'],
  ['👣', 'Registro degli accessi', 'Chi ha aperto il sito e quando', '#/admin?vista=accessi', 'accessi entrato visite'],
  ['📤', 'Raccolti di tutti e CSV', 'I raccolti di tutto il terreno, da scaricare', '#/admin?vista=esporta', 'esporta scarica excel csv'],
];
function indiceCerca() {
  const ol = sezione() === 'oliveto'; const voci = [];
  const metti = (g, i, t, d, l, k = '', c = '', peso = 0, serve = '') => voci.push({ g, i, t, d, l, peso, serve: senzaAccenti(serve), nt: senzaAccenti(t), nd: senzaAccenti(d), nk: senzaAccenti(k), nc: senzaAccenti(c) });
  // quello che è tuo: le colture, i lotti, le impostazioni
  const miei = lottiMiei(); const filari = (S.dati?.filari || []).filter((f) => miei.some((l) => l.id === f.lotto_id));
  for (const c of (S.dati?.colture || [])) { const f = filari.find((x) => x.id === c.filare_id); if (!f || c.stato === 'finita') continue;
    const info = R.infoColtura(c.specie); const lotto = miei.find((l) => l.id === f.lotto_id);
    metti('Nel mio orto', info.icona, `${info.nome}${c.varieta ? ' ' + c.varieta : ''}`, `${lotto ? lotto.nome + ' · ' : ''}${f.nome} · ${c.stato === 'programmata' ? 'in programma' : 'in campo'}`, `#/coltura/${c.id}`, '', '', 6); }
  for (const l of miei) {
    if (eOliveto(l)) { metti('Nel mio orto', '🫒', l.nome, 'La pagina del tuo oliveto', `#/lotto/${l.id}`, 'oliveto olivi olive', '', 6); continue; }
    metti('Nel mio orto', '🌿', l.nome, 'I filari e cosa c\'è in ognuno', `#/lotto/${l.id}`, 'filari lotto', '', 6);
    metti('Nel mio orto', '💧', `Impostazioni di ${l.nome}`, 'Irrigazione, vena dell\'acqua, telo e pacciamatura', `#/configura/${l.id}`, 'configura configurazione irrigazione goccia centralina vena rubinetto acqua telo pacciamatura fori impianto', '', 6);
    if (!eFuori(l)) metti('Nel mio orto', '📏', `Piano di ${l.nome}`, 'Cosa va in ogni foro e la distanza degli stacchi dal rubinetto', `#/piano/${l.id}`, 'schema stacchi distanze fori disegno piantare vena', '', 6); }
  // le pagine del sito
  for (const [i, t, d, l, k] of [...(isAdmin() && !ol ? CERCA_ADMIN : []), ...CERCA_PAGINE]) { if (ol && SOLO_ORTO.some((x) => l.startsWith(x))) continue; metti('Pagine del sito', i, t, d, l, k, '', 6); }
  // gli ortaggi
  for (const [k, x] of Object.entries(R.COLTURE)) { if (ol && k !== 'olivo') continue;
    metti('Ortaggi', x.icona, x.nome, G.GUIDA[k] ? 'Come si pianta, sostegni, tagli, acqua e problemi' : 'Quando e come si pianta', G.GUIDA[k] ? `#/guida/${k}` : `#/adesso/${k}`, `${V.esempiDi(k).join(' ')} ${x.famiglia || ''}`, '', 5); }
  if (!ol) {
    // "vicino ai pomodori": la pagina dei vicini già aperta su quell'ortaggio. Esce solo se tra le parole scritte c'è il nome dell'ortaggio.
    for (const k of new Set([...R.VICINATO.flatMap((r) => [...r.a, ...r.b]), ...R.FIORI_UTILI.flatMap((f) => f.con)])) { const x = R.infoColtura(k);
      metti('Ortaggi', '🤝', `${x.nome.split(/ \(| \//)[0]}: buoni e cattivi vicini`, 'Chi gli sta bene accanto e chi è meglio tenere lontano', `#/guida/vicini?coltura=${k}`, 'vicino accanto insieme consociazione abbinare compagni', '', 1, x.nome); }
    for (const sez of G.TECNICHE) for (const v of sez.voci) metti('Guida: come si fa', sez.titolo.split(' ')[0], v.nome, sez.titolo.replace(/^\S+\s/, ''), `#/guida/tecniche?apri=tec-${v.id}`, '', [v.cosa, ...(v.come || []), v.adatto || ''].join(' '));
    for (const p of P.PROBLEMI) metti('Problemi e malattie', '🐛', p.nome, taglia(p.segni, 90), `#/guida/problemi?apri=prob-${p.id}`, p.colture.map((s) => R.infoColtura(s).nome).join(' '), Object.values(p).flat().filter((x) => typeof x === 'string').join(' '));
    for (const p of PAROLE) metti('Parole dell\'orto', '🔤', p.parola, '= ' + p.semplice, `#/guida/parole?apri=${idVoce('par', p.parola)}`, '', p.spiega);
  }
  for (const [, i, t, d, l] of NOVITA) metti('Novità del sito', i, t, taglia(d, 110), l && !(ol && SOLO_ORTO.some((x) => l.startsWith(x))) ? l : '#novita', '', d);
  return voci;
}
const PAROLE_VUOTE = new Set(['cosa', 'come', 'dove', 'quando', 'quale', 'quali', 'chi', 'che', 'il', 'lo', 'la', 'gli', 'le', 'un', 'una', 'uno', 'di', 'da', 'in', 'con', 'su', 'per', 'tra', 'fra', 'ai', 'al', 'alla', 'alle', 'agli', 'allo',
  'del', 'della', 'dei', 'delle', 'degli', 'dello', 'nel', 'nella', 'nei', 'sul', 'sulla', 'sui', 'ed', 'mi', 'si', 'ci', 'devo', 'posso', 'puo', 'fare', 'faccio', 'mettere', 'metto', 'sono', 'ho', 'hai', 'ha', 'non', 'piu',
  'mio', 'mia', 'miei', 'mie', 'serve', 'servono', 'voglio', 'vorrei', 'trovo', 'trovare', 'cerco', 'pianta', 'piantare', 'pianto', 'semina', 'seminare', 'semino', 'coltivare', 'coltiva']);
function cercaIn(indice, testo) {
  // ogni parola va trovata così com'è (anche a metà: "pomo" trova "pomodoro"), oppure come parola intera con un'altra vocale in fondo ("fave" trova "fava")
  let scritte = senzaAccenti(testo).split(/[^a-z0-9]+/).filter((p) => p.length > 1);
  const piene = scritte.filter((p) => !PAROLE_VUOTE.has(p)); if (piene.length) scritte = piene;   // "cosa mettere vicino ai pomodori" → vicino, pomodori
  const parole = scritte.map((p) => ({ p, inizio: new RegExp('(^|[^a-z0-9])' + p),
    simile: p.length > 3 && /[aeio]$/.test(p) ? new RegExp('(^|[^a-z0-9])' + p.slice(0, -1) + '[aeio]?([^a-z0-9]|$)') : null }));
  if (!parole.length) return { tutte: [], parte: [] };
  const dentro = (x, t) => t.includes(x.p) || (x.simile && x.simile.test(t));
  const tutte = []; const parte = [];
  for (const v of indice) { if (v.serve && !parole.some((x) => dentro(x, v.serve))) continue;
    let punti = v.peso; let quante = 0;
    for (const x of parole) {
      if (dentro(x, v.nt)) punti += x.inizio.test(v.nt) || (x.simile && x.simile.test(v.nt)) ? 12 : 8;
      else if (dentro(x, v.nk)) punti += 7; else if (dentro(x, v.nd)) punti += 3; else if (dentro(x, v.nc)) punti += 1; else continue;
      quante++; }
    if (quante === parole.length) tutte.push({ v, punti }); else if (quante && !v.serve) parte.push({ v, punti, quante }); }
  // le novità sempre in fondo: raccontano una cosa, ma la pagina vera viene prima
  const novita = (x) => (x.v.g === 'Novità del sito' ? 1 : 0);
  return { tutte: tutte.sort((x, y) => novita(x) - novita(y) || y.punti - x.punti).map((x) => x.v),
    parte: parte.filter((x) => !novita(x)).sort((x, y) => y.quante - x.quante || y.punti - x.punti).map((x) => x.v) };
}
function esitoCerca(indice, testo) {
  const { tutte, parte } = cercaIn(indice, testo);
  const voce = (v) => `<a class="card voce" href="${esc(v.l)}" ${v.l === '#novita' ? 'data-cerca-novita' : ''}><span>${v.i}</span>${esc(v.t)}<small>${esc(v.d)}</small></a>`;
  if (!tutte.length && !parte.length) return `<div class="card"><p>Non ho trovato niente per <strong>${esc(testo)}</strong>.</p>
    <p class="piccolo muted">Prova con una parola sola, per esempio "acqua" o "pomodoro". Se nel sito quella cosa non c'è, scrivilo: serve a migliorarlo.</p>
    <button type="button" class="btn secondario" data-go="#/correggi">✍️ Scrivi cosa cercavi</button></div>`;
  const gruppi = []; for (const r of tutte) { let g = gruppi.find((x) => x.nome === r.g); if (!g) gruppi.push(g = { nome: r.g, voci: [] }); g.voci.push(r); }
  const pieni = gruppi.map((g) => { const max = g.nome === 'Novità del sito' ? 3 : 8;
    return `<h2 class="sez menu-tit">${esc(g.nome)}</h2>${g.voci.slice(0, max).map(voce).join('')}
      ${g.voci.length > max ? `<p class="muted piccolo">…e altri ${g.voci.length - max}: aggiungi una parola per restringere.</p>` : ''}`; }).join('');
  // se con tutte le parole insieme esce poco, aggiungo le cose che ne contengono solo una parte
  const vicine = tutte.length < 5 && parte.length ? `${tutte.length ? '<h2 class="sez menu-tit">Con una parte delle parole</h2>' : '<p class="muted piccolo">Non ho trovato tutte le parole insieme. Le cose più vicine:</p>'}${parte.slice(0, 6).map(voce).join('')}` : '';
  return pieni + vicine;
}
const barraCerca = (testo = '') => `<form class="cerca-barra" id="cercaForm" role="search"><span aria-hidden="true">🔍</span>
  <input type="search" id="cercaTesto" value="${esc(testo)}" placeholder="Cerca nel sito…" aria-label="Cerca nel sito" autocomplete="off" enterkeyhint="search"></form>`;
// base: l'indirizzo della pagina, così tornando indietro da un risultato ritrovi la ricerca. menu: il blocco da nascondere mentre si cerca.
function attivaCerca({ base, menu = null }) {
  const inp = document.getElementById('cercaTesto'); const box = document.getElementById('cercaEsito'); const indice = indiceCerca();
  const idee = ['acqua', 'pomodoro', 'raccolto', 'notifiche', 'compost', 'malattie', ...(isAdmin() ? ['bilancio', 'misure'] : [])];
  const mostra = () => { const t = inp.value.trim(); const pieno = t.length > 1;
    box.innerHTML = pieno ? esitoCerca(indice, t) : (menu ? '' : `<p class="muted piccolo">Scrivi una parola. Per esempio:</p><div class="cerca-idee">${idee.map((x) => `<button type="button" data-idea="${x}">${x}</button>`).join('')}</div>`);
    if (menu) document.getElementById(menu).classList.toggle('nascosto', pieno);
    try { history.replaceState(null, '', pieno ? `${base}?q=${encodeURIComponent(t)}` : base); } catch { /* pazienza */ } };
  inp.oninput = mostra;
  document.getElementById('cercaForm').onsubmit = (e) => { e.preventDefault(); inp.blur(); };
  box.onclick = (e) => { if (e.target.closest('[data-cerca-novita]')) { e.preventDefault(); mostraNovita(true); }
    const idea = e.target.closest('[data-idea]'); if (idea) { inp.value = idea.dataset.idea; mostra(); } };
  mostra();
}
function viewCerca(q) {
  layout('Cerca', `${barraCerca(q.get('q') || '')}<div class="menu" id="cercaEsito"></div>`, { indietro: '#/', senzaLotto: true });
  attivaCerca({ base: '#/cerca' });
  const inp = document.getElementById('cercaTesto'); inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch { /* pazienza */ }
}
// il tasto con la lente: apre la tastiera subito, anche su iPhone, e poi passa alla pagina Cerca
document.addEventListener('click', (e) => { if (!e.target.closest('[data-cerca-vai]')) return; e.preventDefault();
  const finto = document.createElement('input'); finto.setAttribute('aria-hidden', 'true'); finto.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0;margin:0;min-height:0';
  document.body.appendChild(finto); finto.focus(); setTimeout(() => finto.remove(), 1500); vai('#/cerca'); });
// apre la voce giusta della guida quando ci si arriva dalla ricerca
function apriVoceGuida(q) { const el = q && q.get('apri') && document.getElementById(q.get('apri')); if (el) { el.open = true; setTimeout(() => el.scrollIntoView({ block: 'start' }), 60); } }

// ---------- "Come funziona": la presentazione per chi arriva da visitatore ----------
// Ogni pagina: icona, titolo, due righe e un esempio disegnato come nel sito. Gli esempi sono inventati.
const GIRO = [
  ['🌱', 'Il quaderno del tuo orto', 'Ti dice cosa fare, quando piantare e quanto hai raccolto. Funziona dal telefono, senza installare niente dagli store.',
    '<div class="giro-es centro-testo"><div style="font-size:2.6rem">🍅 🫑 🥬 🧅</div><p class="piccolo muted">Pensato per chi coltiva un lotto, da solo o insieme ad altri.</p></div>'],
  ['🌅', 'Ogni mattina sai cosa fare', 'Un avviso sul telefono con i lavori del giorno, anche se non apri il sito.',
    '<div class="giro-es"><strong>🔔 Oggi nell\'orto: 3 cose da fare</strong><div class="piccolo">• Da piantare · Pomodoro: meteo adatto · luna crescente ✓<br>• Legare le piante · Fagiolini<br>• In raccolta · Zucchine</div></div>'],
  ['🧺', 'Scegli gli ortaggi, il piano lo fa lui', 'Metti la spunta su cosa vuoi coltivare e quante piantine hai: il sito le dispone nei filari con le distanze giuste e ti dà il disegno con le misure.',
    '<div class="giro-es"><div class="chips"><span class="chip on">🍅 Pomodoro</span><span class="chip on">🫑 Peperone</span><span class="chip on">🥒 Zucchina</span><span class="chip">🍆 Melanzana</span></div><div class="piccolo">Filari 1–4 · Pomodoro · una pianta ogni foro · 80 piante<br>Filare 5 · Zucchina · un foro sì e uno no · 10 piante</div></div>'],
  ['🌤️', 'Ti dice quando piantare', 'Guarda il periodo, il meteo, le temperature della notte e la luna. Ogni settimana ti propone cosa mettere: tu rispondi sì o no.',
    '<div class="giro-es"><strong>🌱 Questa settimana puoi piantare</strong><div class="piccolo">🥬 Lattuga · meteo adatto, minime sui 9 °C<br>🌔 Luna crescente</div><div class="riga-btn"><span class="btn piccolo-btn">✓ Sì, nel piano</span><span class="btn secondario piccolo-btn">No</span></div></div>'],
  ['📅', 'Il calendario della stagione', 'Semine, trapianti, tagli, concime e raccolta di tutto l\'anno. Lo porti anche nel calendario del telefono.',
    '<div class="giro-es piccolo"><strong>Settimana del 3 maggio</strong><br>📅 Piantare: pomodoro, peperone<br>✂️ Tagli: togliere le femminelle ai pomodori<br>🧺 Raccolta: fave, piselli</div>'],
  ['📖', 'Una scheda per ogni ortaggio', 'Come si pianta, a che distanza, i sostegni, i tagli, quanta acqua, le malattie con le foto di esempio e i buoni vicini.',
    '<div class="giro-es piccolo"><strong>🍅 Pomodoro</strong><br>Una piantina ogni 50 cm, file a 1 metro · telo nero · primo raccolto dopo circa 65 giorni<br>🤝 Sta bene con basilico e cipolla</div>'],
  ['📊', 'Raccolti, foto e conti', 'Segni i chili raccolti e vedi i grafici. Tieni il diario con le foto, prepari il compost e calcoli il concime per i tuoi metri.',
    '<div class="giro-es piccolo"><strong>Raccolto di luglio: 48 kg</strong><div class="giro-barre"><i style="height:30%"></i><i style="height:55%"></i><i style="height:100%"></i><i style="height:70%"></i><i style="height:40%"></i></div>giu · lug · ago · set · ott</div>'],
  ['🏡', 'Per chi divide un terreno', 'Ogni coltivatore ha il suo lotto e vede solo il suo. Chi gestisce il terreno ha la piantina, le persone e le quote sotto controllo.',
    '<div class="giro-es piccolo">🌿 Lotto 1 · occupato<br>🌿 Lotto 2 · ★ il tuo<br>🌿 Lotto 3 · libero</div>'],
];
function mostraGiro(i = 0) {
  document.querySelectorAll('.velo.giro').forEach((x) => x.remove());
  const d = document.createElement('div'); d.className = 'velo sopra giro';
  const disegna = () => { const [ic, tit, testo, es] = GIRO[i]; const ultimo = i === GIRO.length - 1;
    d.innerHTML = `<div class="card dialogo alto"><div class="riga-tit"><span class="muted piccolo">${i + 1} di ${GIRO.length}</span><button type="button" class="icona-btn piccolo" data-chiudi aria-label="Chiudi">✕</button></div>
      <div class="giro-ic">${ic}</div><h2 class="centro-testo">${tit}</h2><p class="centro-testo">${testo}</p>${es}
      <div class="giro-punti">${GIRO.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      ${ultimo ? (db.demo ? '<button type="button" class="btn grande" data-chiudi>👀 Prova l\'orto finto</button><button type="button" class="btn secondario grande" data-registra>Mi piace: voglio registrarmi</button>'
          : '<a class="btn grande" href="?demo=1">👀 Prova l\'orto finto</a><button type="button" class="btn secondario grande" data-registra>Registrati</button>')
        : `<div class="riga-btn">${i > 0 ? '<button type="button" class="btn secondario" data-ind>← Indietro</button>' : ''}<button type="button" class="btn" data-av>Avanti →</button></div>`}</div>`; };
  d.onclick = (e) => { if (e.target === d || e.target.closest('[data-chiudi]')) return d.remove();
    if (e.target.closest('[data-av]')) { i = Math.min(GIRO.length - 1, i + 1); disegna(); }
    if (e.target.closest('[data-ind]')) { i = Math.max(0, i - 1); disegna(); }
    if (e.target.closest('[data-registra]')) { d.remove(); try { sessionStorage.setItem('orto-vai-registrati', '1'); } catch { /* pazienza */ } if (db.demo) db.auth.esci(); else render(); } };
  disegna(); document.body.appendChild(d);
}
// Click delegati: data-go="#/..." naviga
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-go]');
  if (el) { e.preventDefault(); vai(el.dataset.go); }
});

// ---------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------
// Tendine: aprendone una si chiudono le altre dello stesso gruppo, così la pagina non si allunga
document.addEventListener('toggle', (ev) => {
  const d = ev.target; if (!(d instanceof HTMLDetailsElement) || !d.open || !d.parentElement) return;
  for (const altro of d.parentElement.querySelectorAll(':scope > details[open]')) if (altro !== d) altro.open = false;
  const r = d.getBoundingClientRect(); if (r.top < 60) d.scrollIntoView({ block: 'start', behavior: 'smooth' });
}, true);

// Registro degli accessi: una volta al giorno per telefono. Chi ha un account risulta col suo nome, il visitatore è solo un numero.
function contaAccesso() {
  try { if (!navigator.onLine) return;
    const tipo = db.demo ? (db.demoAdmin ? 'prova_admin' : 'prova') : (S.sessione && !S.sessione.offline ? 'utente:' + S.sessione.user.id : 'pagina');
    const chiave = 'orto-contato'; const valore = `${oggi()}|${tipo}`;
    const gia = (localStorage.getItem(chiave) || '').split(';'); if (gia.includes(valore)) return;
    localStorage.setItem(chiave, gia.filter((x) => x.startsWith(oggi())).concat(valore).join(';'));
    if (tipo.startsWith('utente:')) { db.segnaAccesso(); PUSH.rinfresca(); } else db.segnaVisita(tipo);
  } catch { /* pazienza */ }
}
async function render() {
  if (!db.configurato) return viewNonConfigurato();
  if (S.recupero) return viewAccesso('nuova');
  if (['negozio', 'prenota'].includes(parametri().parti[0])) return viewNegozio();
  if (!S.sessione) { let reg = parametri().parti[0] === 'registrati'; try { if (sessionStorage.getItem('orto-vai-registrati')) { reg = true; sessionStorage.removeItem('orto-vai-registrati'); } } catch { /* pazienza */ }
    return viewAccesso(reg ? 'registrati' : 'accedi'); }
  const { parti, q } = parametri();
  try {
    if (!S.profilo) {
      try { S.profilo = await db.mioProfilo(S.sessione.user.id); } catch (e) {
        const c = leggiCache();
        if (!senzaRete(e) || !c || c.uid !== S.sessione.user.id) throw e;
        S.profilo = c.profilo;
      }
    }
    if (!isAdmin() && ['in_attesa', 'bloccato'].includes(S.profilo?.stato)) return viewNonAutorizzato(S.profilo.stato);
    await caricaDati();
    const [a, b, c] = parti;
    // chi ha solo l'oliveto e guarda la sezione Orto: una pagina che spiega, invece di pagine vuote
    if (S.lotti.length && sezione() === 'orto' && !mieiDiTipo(false).length && (!a || (a === 'lotto' && !b) || a === 'registra' || a === 'calendario')) return viewOrtoVuoto(a);
    if (!a) return viewOggi();
    if (a === 'lotto') return viewLotto(b || (lottiVisibili()[0]?.id), q);
    if (a === 'configura') return viewConfigura(b);
    if (a === 'piano') return viewPiano(b, q);
    if (a === 'sole') return viewSole(q);
    if (a === 'ricorrenze') return viewRicorrenze();
    if (a === 'ricorrenza') return viewFormRicorrenza(b === 'nuova' ? null : b, q);
    if (a === 'filare' && c === 'disegno') return viewDisegno(b, q);
    if (a === 'filare') return viewFormFilare(b === 'nuovo' ? null : b, q);
    if (a === 'coltura' && b === 'nuova') return viewFormColtura(null, q);
    if (a === 'coltura' && c === 'modifica') return viewFormColtura(b, q);
    if (a === 'coltura') return viewColtura(b);
    if (a === 'registra') return viewRegistra(q);
    if (a === 'raccolto') return viewRaccolto(q);
    if (a === 'raccolti') return viewRaccolti(q);
    if (a === 'cassette') return viewCassette();
    if (a === 'vendita') return viewVendita();
    if (a === 'notifiche') return viewNotifiche();
    if (a === 'avvisi') return viewAvvisi();
    if (a === 'piantato') return viewPiantato();
    if (a === 'adesso') return b ? viewAdessoSpecie(b) : (q.get('vista') === 'aromi' ? viewAromi(q) : q.get('vista') === 'peperoncini' ? viewPeperoncini() : viewAdesso(q));
    if (a === 'scegli') return viewScegli(b, q);
    if (a === 'eventi') return viewEventi(b);
    if (a === 'cassetta') return viewFormCassetta(b === 'nuova' ? null : b, q);
    if (a === 'calendario') return viewCalendario(q);
    if (a === 'meteo') return viewMeteo();
    if (a === 'clima') return viewClima();
    if (a === 'guida') return viewGuida(b, q);
    if (a === 'posto') return viewNuovoPosto(q);
    if (a === 'correggi') return viewCorreggi(q);
    if (a === 'tempi') return viewTempiOliveto(q);
    if (a === 'popola') return viewPopola(q);
    if (a === 'terra') return viewTerra(q);
    if (a === 'risparmiare') return viewRisparmiare();
    if (a === 'diario') return viewDiario(q);
    if (a === 'bilancio' && isAdmin()) return viewBilancio(q);
    if (a === 'consigli') return viewConsigli();
    if (a === 'acqua') return viewAcqua();
    if (a === 'uso') return viewComeSiUsa();
    if (a === 'dove') return viewDove(q);
    if (a === 'altro') return viewAltro(q);
    if (a === 'cerca') return viewCerca(q);
    if (a === 'profilo') return viewProfilo();
    if (a === 'admin' && isAdmin()) {
      if (b === 'lotto') return viewFormLotto(c === 'nuovo' || c === 'prova' ? null : c, c === 'prova');
      return viewAdmin(q);
    }
    vai('#/');
  } catch (e) {
    console.error(e);
    const err = db.traduciErrore(e);
    layout('Errore', `<div class="card"><p>${esc(err.message)}</p><button class="btn" data-go="#/">Riprova</button></div>`);
  }
}

// ---------------------------------------------------------------------
// Accesso
// ---------------------------------------------------------------------
function viewNonConfigurato() {
  $app.innerHTML = `<main class="centro"><div class="card">
    <h2>🌱 ${esc(CONFIG.nomeSito)}</h2>
    <p>Il sito non è ancora collegato al database.</p>
    <p class="muted">Apri il file <code>js/config.js</code> e incolla l'indirizzo e la chiave di Supabase (guida, passo 3).</p>
  </div></main>`;
}

// Chi si è registrato ma non è ancora stato approvato (o è stato bloccato) vede solo questa schermata
// ---------- Richiesta di un lotto nuovo: chi arriva sceglie la misura, l'amministratore approva ----------
const lungoDi = (metri) => Math.max(2, Math.round((metri / LOTTO_LARGO) * 2) / 2);
// il riquadro per chiedere un lotto (o per vedere la richiesta già fatta). dove = elemento in cui disegnarlo
async function riquadroRichiesta(dove) {
  if (!dove) return;
  const mie = S.offline ? null : await db.richiesteLotto().catch(() => null);
  if (mie === null) { dove.innerHTML = ''; return; }
  const uid = S.sessione.user.id; const aperta = mie.find((r) => r.utente_id === uid && r.stato === 'in_attesa'); const rifiutata = mie.find((r) => r.utente_id === uid && r.stato === 'rifiutata');
  if (aperta) {
    dove.innerHTML = `<div class="card evidenza"><h2>🌱 Richiesta inviata</h2>
      <p>Hai chiesto un lotto di <strong>${aperta.metri} m²</strong> (${LOTTO_LARGO} × ${kg(lungoDi(aperta.metri))} m). L'amministratore dell'orto ha ricevuto l'avviso: quando approva, il lotto compare qui e lo configuri tu, filari compresi.</p>
      <button class="btn secondario" id="rRitira">Ritira la richiesta</button></div>`;
    document.getElementById('rRitira').onclick = async () => { if (await conErrore(() => db.ritiraRichiesta(aperta.id)) !== undefined) { toast('Richiesta ritirata'); riquadroRichiesta(dove); } };
    return;
  }
  let scelta = 125;
  const disegna = () => {
    const metri = scelta === 'altra' ? Number(dove.querySelector('#rMetri')?.value || 0) : scelta; const ok = metri >= 40 && metri <= 1000;
    const nota = dove.querySelector('#rNota')?.value || ''; const altra = dove.querySelector('#rMetri')?.value || '300';
    dove.innerHTML = `<div class="card"><h2>🌱 Chiedi un lotto nuovo</h2>
      ${rifiutata ? '<p class="consiglio">La tua richiesta precedente non è stata accettata: puoi farne un\'altra o scrivere all\'amministratore.</p>' : ''}
      <p class="muted piccolo">Scegli quanto lo vuoi grande. Il lotto è largo ${LOTTO_LARGO} m, dal lato del muro al lato della rete, ed è sempre diviso a metà: una parte invernale e una estiva.</p>
      <div class="sc-chips">${[[125, '125 m² (25 × 5 m)'], [250, '250 m² (25 × 10 m)'], ['altra', 'Altra misura']].map(([k, t]) => `<button type="button" class="sc-chip ${scelta === k ? 'on' : ''}" data-mis="${k}">${t}</button>`).join('')}</div>
      ${scelta === 'altra' ? `<label>Quanti metri quadri<input id="rMetri" type="number" inputmode="numeric" min="40" max="1000" step="10" value="${esc(altra)}"></label>` : ''}
      <p class="piccolo" id="rRiga">${ok ? `<strong>${metri} m²</strong> = ${LOTTO_LARGO} × ${kg(lungoDi(metri))} m: ${kg(lungoDi(metri) * META_LARGA)} m² invernali e ${kg(lungoDi(metri) * META_LARGA)} m² estivi.` : 'Scrivi una misura tra 40 e 1000 m².'}</p>
      <label>Vuoi aggiungere qualcosa? <span class="muted piccolo">(facoltativo)</span><input id="rNota" maxlength="300" value="${esc(nota)}"></label>
      <button class="btn grande" id="rInvia" ${ok ? '' : 'disabled'}>Invia la richiesta</button>
      <p class="muted piccolo">La richiesta arriva all'amministratore, che decide se e dove creare il lotto.</p></div>`;
    dove.querySelectorAll('[data-mis]').forEach((b) => (b.onclick = () => { scelta = b.dataset.mis === 'altra' ? 'altra' : Number(b.dataset.mis); disegna(); }));
    const m = dove.querySelector('#rMetri');
    if (m) m.oninput = () => { const v = Number(m.value || 0); const va = v >= 40 && v <= 1000; dove.querySelector('#rInvia').disabled = !va;
      dove.querySelector('#rRiga').innerHTML = va ? `<strong>${v} m²</strong> = ${LOTTO_LARGO} × ${kg(lungoDi(v))} m: ${kg(lungoDi(v) * META_LARGA)} m² invernali e ${kg(lungoDi(v) * META_LARGA)} m² estivi.` : 'Scrivi una misura tra 40 e 1000 m².'; };
    dove.querySelector('#rInvia').onclick = async (e) => { e.target.disabled = true;
      const quanti = scelta === 'altra' ? Number(dove.querySelector('#rMetri').value || 0) : scelta;
      const r = await conErrore(() => db.creaRichiesta(quanti, (dove.querySelector('#rNota').value || '').trim() || null));
      if (r) { toast('Richiesta inviata ✓'); riquadroRichiesta(dove); } else e.target.disabled = false; };
  };
  disegna();
}

function viewNonAutorizzato(stato) {
  const attesa = stato === 'in_attesa';
  $app.innerHTML = `<main class="centro"><div class="card">
    <h2>${attesa ? '⏳ In attesa di autorizzazione' : '🔒 Accesso sospeso'}</h2>
    <p>${attesa
      ? `Ciao ${esc(S.profilo?.nome || '')}, la registrazione è andata a buon fine. Prima di usare il sito serve l'autorizzazione dell'amministratore dell'orto.`
      : 'Il tuo accesso a questo sito è stato sospeso dall\'amministratore dell\'orto.'}</p>
    <p class="muted">Per informazioni scrivi a <a href="mailto:${esc(CONFIG.emailContatto)}">${esc(CONFIG.emailContatto)}</a>.</p>
    ${attesa ? '<button class="btn grande" id="ricontrolla">Ho ricevuto l\'ok: ricontrolla</button>' : ''}
    <button class="btn grande secondario" id="esciAttesa">Esci</button>
  </div>${attesa ? '<div id="rBox"></div>' : ''}</main>`;
  if (attesa) riquadroRichiesta(document.getElementById('rBox'));
  const r = document.getElementById('ricontrolla');
  if (r) r.onclick = () => { S.profilo = null; S.dati = null; render(); };
  document.getElementById('esciAttesa').onclick = async () => { S.profilo = null; await db.auth.esci(); };
}

function viewAccesso(modo) {
  const titoli = { accedi: 'Accedi', registrati: 'Registrati', recupera: 'Password dimenticata', nuova: 'Nuova password' };
  const campi = {
    accedi: `
      <label>Email<input type="email" id="email" autocomplete="email" required></label>
      <label>Password<input type="password" id="pw" autocomplete="current-password" required></label>`,
    registrati: `
      <label>Nome<input type="text" id="nome" autocomplete="given-name" required></label>
      <label>Cognome<input type="text" id="cognome" autocomplete="family-name" required></label>
      <label>Email<input type="email" id="email" autocomplete="email" required></label>
      <label>Password (almeno 6 caratteri)<input type="password" id="pw" autocomplete="new-password" minlength="6" required></label>
      <label class="check"><input type="checkbox" id="privacy" required> Ho letto l'<a href="privacy.html" target="_blank">informativa privacy</a></label>`,
    recupera: `<p class="muted">Ti mandiamo un'email con il link per scegliere una nuova password.</p>
      <label>Email<input type="email" id="email" autocomplete="email" required></label>`,
    nuova: `<label>Nuova password<input type="password" id="pw" autocomplete="new-password" minlength="6" required></label>`,
  };
  const link = {
    accedi: `<a class="btn grande raccolto" href="#/prenota">🧺 Prenota una cassetta di prodotti</a>
      <button type="button" class="btn secondario grande" data-giro>🧭 Scopri come funziona</button>
      <a class="btn secondario grande" href="?demo=1">👀 Guarda una prova senza registrarti</a>
      <button type="button" class="link" data-modo="registrati">Prima volta? Registrati</button>
             <button type="button" class="link" data-modo="recupera">Password dimenticata?</button>`,
    registrati: `<button type="button" class="link" data-modo="accedi">Hai già un account? Accedi</button>`,
    recupera: `<button type="button" class="link" data-modo="accedi">Torna all'accesso</button>`,
    nuova: '',
  };
  $app.innerHTML = `<main class="centro">
    <div class="intestazione-accesso"><div class="logo-grande">${icona('germoglio')}</div><h1>${esc(CONFIG.nomeSito)}</h1>
    <p class="muted">Il quaderno dell'orto</p></div>
    <form class="card" id="form">
      <h2>${titoli[modo]}</h2>${campi[modo]}
      <button class="btn grande" type="submit">${titoli[modo]}</button>
      <div class="link-col">${link[modo]}</div>
    </form>
    <p class="piccolo centro-testo"><a href="privacy.html">Privacy</a></p></main>`;
  $app.querySelectorAll('[data-modo]').forEach((b) => (b.onclick = () => viewAccesso(b.dataset.modo)));
  document.getElementById('form').onsubmit = async (e) => {
    e.preventDefault();
    const v = (id) => document.getElementById(id)?.value.trim();
    const btn = e.submitter; btn.disabled = true;
    await conErrore(async () => {
      if (modo === 'accedi') { await db.auth.accedi(v('email'), document.getElementById('pw').value); }
      if (modo === 'registrati') {
        const r = await db.auth.registrati(v('email'), document.getElementById('pw').value, `${v('nome')} ${v('cognome')}`.trim());
        if (!r.session) {
          $app.querySelector('#form').innerHTML = `<h2>Quasi fatto</h2><p>Ti abbiamo mandato un'email: apri il link per confermare l'indirizzo, poi accedi.</p>
            <button type="button" class="btn" id="vai">Vai all'accesso</button>`;
          document.getElementById('vai').onclick = () => viewAccesso('accedi');
        }
      }
      if (modo === 'recupera') { await db.auth.recupera(v('email')); toast('Email inviata: controlla la posta'); viewAccesso('accedi'); }
      if (modo === 'nuova') { await db.auth.nuovaPassword(document.getElementById('pw').value); S.recupero = false; toast('Password aggiornata'); vai('#/'); }
    });
    btn.disabled = false;
  };
}

// ---------------------------------------------------------------------
// OGGI
// ---------------------------------------------------------------------
const IGNORATI = 'orto-ignorati';
function ignorati() {
  try { const x = JSON.parse(localStorage.getItem(IGNORATI) || '{}'); return x.data === oggi() ? new Set(x.chiavi) : new Set(); } catch { return new Set(); }
}
function ignora(chiave) {
  const s = ignorati(); s.add(chiave);
  localStorage.setItem(IGNORATI, JSON.stringify({ data: oggi(), chiavi: [...s] }));
}

function schedaMeteoBreve(m) {
  if (!m) return `<div class="card meteo"><p class="muted">Meteo non disponibile (serve la rete).</p></div>`;
  const [ic, desc] = descriviCodice(m.attuale.codice);
  const prossimi = m.giorni.filter((g) => g.data >= oggi()).slice(0, 4);
  return `<a class="card meteo" href="#/meteo">
    <div class="meteo-ora"><span class="meteo-ic">${ic}</span>
      <div><strong>${m.attuale.temp != null ? Math.round(m.attuale.temp) + ' °C' : ''}</strong> ${esc(desc)}<br>
      <span class="muted piccolo">Vento ${Math.round(m.attuale.vento || 0)} km/h ${esc(R.nomeVento(m.attuale.direzione))}${m.vecchio ? ' · dati non aggiornati' : ''}</span></div></div>
    <div class="meteo-giorni">${prossimi.map((g, i) => `<div><span class="piccolo">${i === 0 ? 'Oggi' : giornoBreve(g.data)}</span>
      <span>${descriviCodice(g.codice)[0]}</span><span class="piccolo">${Math.round(g.tmin)}°/${Math.round(g.tmax)}°</span>
      <span class="piccolo blu">${g.pioggia >= 0.5 ? g.pioggia.toFixed(0) + ' mm' : '&nbsp;'}</span></div>`).join('')}</div></a>`;
}
const giornoBreve = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric' });

// la stessa spiegazione ("Sarchiatura = …") su quattro lavori di fila allunga la pagina: la mostro solo la prima volta
let gia_spiegate = new Set();
const oggiAperti = new Set();   // le tendine della pagina Oggi lasciate aperte: restano tali quando la pagina si ridisegna
const unaVolta = (h) => (!h || gia_spiegate.has(h) ? '' : (gia_spiegate.add(h), h));
// Gli avvisi del meteo che partono da soli come notifica (li spedisce il programma sul server, mattina e sera)
const METEO_DA_SOLI = new Set(['meteo:caldo', 'meteo:gelo', 'meteo:vento', 'meteo:sospendi']);
// Sotto ogni avviso del meteo: dove leggere come si fa quel lavoro
const COSA_FARE_METEO = {
  'meteo:vento': [['#/guida/tecniche?apri=tec-otto', 'legare le piante'], ['#/guida/tecniche?apri=tec-tutore', 'mettere i tutori'], ['#/guida/tecniche?apri=tec-dove', 'dove e ogni quanto']],
  'meteo:caldo': [['#/acqua', 'acqua e irrigazione']], 'meteo:sospendi': [['#/acqua', 'acqua e irrigazione']], 'meteo:acqua': [['#/acqua', 'acqua e irrigazione']],
};
async function viewOggi() {
  gia_spiegate = new Set();
  const d = S.dati;
  const lotti = lottiVisibili();
  const ids = new Set(lotti.map((l) => l.id));
  if (!S.meteo) {
    meteoMio().then((m) => { S.meteo = m; if (parametri().parti.length === 0 && m) viewOggi(); });
  }
  const nome = S.profilo?.nome || '';
  if (!S.lotti.length) return viewScegliLotto();
  // l'invito a configurare compare solo se il lotto è davvero vuoto: chi ha già filari o colture non deve rifare niente
  const daConfigurare = lotti.filter((l) => !l.configurato && l.assegnato_a === S.sessione.user.id && !d.filari.some((f) => f.lotto_id === l.id) && !d.colture.some((c) => c.lotto_id === l.id));
  const argProm = { lotti, colture: d.colture.filter((c) => ids.has(c.lotto_id)),
    attivita: d.attivita.filter((a) => ids.has(a.lotto_id)), meteo: S.meteo, oggi: oggi(),
    ricorrenze: (d.ricorrenze || []).filter((x) => ids.has(x.lotto_id)), filari: d.filari };
  const prom = R.calcolaPromemoria(argProm);
  if (S.meteo) programmaAvvisi(argProm);
  const ign = ignorati();
  const visibili = prom.filter((p) => !ign.has(p.chiave));
  const multipli = lotti.length > 1;
  // lo stesso lavoro, con la stessa spiegazione, su più colture: una scheda sola con una riga per coltura
  const meteoAvv = visibili.filter((p) => p.chiave.startsWith('meteo:'));
  const lavori = visibili.filter((p) => !p.chiave.startsWith('meteo:'));
  const gruppi = []; const perLavoro = new Map();
  for (const p of lavori) {
    const parti = p.titolo.split(' · ');
    const k = p.colturaId && parti.length === 2 && (p.tipo === 'raccolta' || (p.lottoId && R.TIPI_ATTIVITA[p.tipo] && p.tipo !== 'nota'))
      ? [p.livello, p.tipo, parti[0], p.testo, p.lottoId].join('|') : null;
    if (k && perLavoro.has(k)) perLavoro.get(k).voci.push(p);
    else { const g = { voci: [p], nome: parti[0] }; gruppi.push(g); if (k) perLavoro.set(k, g); }
  }
  // le spiegazioni delle parole stanno dietro un tasto piccolo: si aprono solo se servono
  const spiega = (t) => { const h = unaVolta(spiegaParole(t)); if (!h) return '';
    return `<details class="parole-cosa"><summary>❓ ${esc(paroleIn(t, 2).map((x) => x.parola).join(', '))}: cosa vuol dire</summary>${h}</details>`; };
  // i tasti secondari: uno solo si vede, di più stanno dietro "Altro"
  const altro = (tasti) => { const t = tasti.filter(Boolean);
    return t.length <= 1 ? t.join('') : `<button class="link" data-altro aria-expanded="false">Altro</button><div class="prom-altro-voci" hidden>${t.join('')}</div>`; };
  const aperta = (k) => `data-k="${esc(k)}" ${oggiAperti.has(k) ? 'open' : ''}`;
  const cardGruppo = (g, gi) => { const p0 = g.voci[0]; const raccolta = p0.tipo === 'raccolta';
    return `<div class="prom ${p0.livello} gruppo">
      <div class="prom-testo"><strong>${esc(g.nome)}</strong> <span class="pill piccolo">${g.voci.length} colture</span>
        ${multipli && p0.lottoNome ? `<span class="pill piccolo">${esc(p0.lottoNome)}</span>` : ''}
        <p>${esc(p0.testo)}</p>${spiega(g.nome + ' ' + p0.testo)}</div>
      <div class="prom-azioni">${raccolta ? '' : `<button class="btn piccolo-btn" data-fatto-gruppo="${gi}">✓ Fatto per tutte</button>`}
        ${altro([`<button class="link" data-ricorda-gruppo="${gi}">🔔 Ricordamelo</button>`, `<button class="link" data-ignora-gruppo="${gi}">Nascondi tutti</button>`])}</div>
      <details class="prom-una" ${aperta('g:' + p0.tipo + ':' + g.nome + ':' + p0.lottoId)}><summary>${raccolta ? `Segna i kg: vedi le ${g.voci.length} colture` : 'Una per una'}</summary>
      <div class="prom-righe">${g.voci.map((p) => { const cc = d.colture.find((x) => x.id === p.colturaId); const guida = cc && G.GUIDA[cc.specie];
        return `<div class="prom-riga" data-chiave="${esc(p.chiave)}"><span class="pr-nome">${esc(p.titolo.split(' · ')[1])}</span>
          ${guida ? `<button class="link pr-guida" data-go="#/guida/${cc.specie}${SEZIONE_GUIDA[p.tipo] ? '?apri=' + SEZIONE_GUIDA[p.tipo] : ''}" aria-label="Come si fa" title="Come si fa">📖</button>` : ''}
          ${p.tipo === 'raccolta' ? `<button class="btn piccolo-btn" data-go="#/raccolto?coltura=${p.colturaId}">🧺 Segna kg</button>` : `<button class="btn piccolo-btn" data-fatto="${esc(p.chiave)}">✓ Fatto</button>`}</div>`; }).join('')}</div></details>
    </div>`; };
  const cardUna = (p) => { const cc = p.colturaId && d.colture.find((x) => x.id === p.colturaId);
    const primo = p.tipo === 'impianto' ? `<button class="btn piccolo-btn" data-piantata="${p.colturaId}">🌱 Fatto oggi</button>`
      : p.tipo === 'raccolta' ? `<button class="btn piccolo-btn" data-go="#/raccolto?coltura=${p.colturaId}">🧺 Segna kg</button>`
        : p.lottoId && R.TIPI_ATTIVITA[p.tipo] && (p.tipo !== 'nota' || p.ricorrenzaId) ? `<button class="btn piccolo-btn" data-fatto="${esc(p.chiave)}">✓ Fatto oggi</button>`
          : p.colturaId ? `<button class="btn piccolo-btn" data-go="#/coltura/${p.colturaId}">Apri</button>` : '';
    return `<div class="prom ${p.livello}" data-chiave="${esc(p.chiave)}">
        <div class="prom-testo"><strong>${esc(p.titolo)}</strong>
          ${multipli && p.lottoNome ? `<span class="pill piccolo">${esc(p.lottoNome)}</span>` : ''}
          <p>${esc(p.testo)}</p>${spiega(p.titolo + ' ' + p.testo)}</div>
        <div class="prom-azioni">${primo}${altro([
          p.tipo === 'impianto' ? `<button class="link" data-go="#/coltura/${p.colturaId}">Apri</button>` : '',
          cc && G.GUIDA[cc.specie] ? `<button class="link" data-go="#/guida/${cc.specie}${SEZIONE_GUIDA[p.tipo] ? '?apri=' + SEZIONE_GUIDA[p.tipo] : ''}">📖 Come si fa</button>` : '',
          p.ricorrenzaId && T.eSovescio((d.ricorrenze || []).find((x) => x.id === p.ricorrenzaId) || {}) ? '<button class="link" data-go="#/terra?apri=sovescio">📖 Come si fa</button>' : '',
          `<button class="link" data-ricorda="${esc(p.chiave)}">🔔 Ricordamelo</button>`,
          `<button class="link" data-ignora="${esc(p.chiave)}">Nascondi</button>`])}
        </div>
      </div>`; };
  const scheda = (g, gi) => (g.voci.length > 1 ? cardGruppo(g, gi) : cardUna(g.voci[0]));
  // "Hai poco tempo?": le tre cose che contano di più oggi. Prima gli avvisi seri del meteo, poi i lavori nell'ordine di urgenza.
  const peso = { alta: 0, media: 1, info: 2 };
  const contano = [...meteoAvv.filter((p) => p.livello === 'alta').map((p) => p.titolo.split(':')[0] + ': ' + p.testo.split(/[.(]/)[0].trim().toLowerCase()),
    ...[...gruppi].sort((a, b) => (peso[a.voci[0].livello] ?? 1) - (peso[b.voci[0].livello] ?? 1)).map((g) => (g.voci.length > 1 ? `${g.nome} (${g.voci.length} colture)` : g.voci[0].titolo))];
  const pocoTempo = contano.length > 3 ? `<div class="card poco-tempo"><strong>⏱️ Hai poco tempo? Bastano queste 3</strong><ol>${contano.slice(0, 3).map((t) => `<li>${esc(t)}</li>`).join('')}</ol></div>` : '';
  const PRIMI = 5;
  // gli avvisi del meteo stanno insieme, subito sotto il meteo, fuori dall'elenco dei lavori
  const boxMeteo = meteoAvv.length ? `<div class="card avvisi-meteo"><h2>⚠️ Dal meteo</h2>
    ${meteoAvv.map((p) => `<div class="am-riga ${p.livello}"><div><strong>${esc(p.titolo)}</strong><p>${esc(p.testo)}</p>
      ${(COSA_FARE_METEO[p.chiave] || []).filter((x) => x[0] !== '#/acqua' || (sezione() === 'orto' && !soloFuori())).length ? `<div class="am-fare">📖 Come si fa: ${COSA_FARE_METEO[p.chiave].filter((x) => x[0] !== '#/acqua' || (sezione() === 'orto' && !soloFuori())).map((x) => `<button type="button" class="link" data-go="${x[0]}">${esc(x[1])}</button>`).join(' · ')}</div>` : ''}
      ${spiega(p.titolo + ' ' + p.testo)}</div><button class="link am-via" data-ignora="${esc(p.chiave)}" aria-label="Nascondi questo avviso" title="Nascondi">✕</button></div>`).join('')}
    ${meteoAvv.some((p) => METEO_DA_SOLI.has(p.chiave)) ? (PUSH.quiAttive() ? '<p class="muted piccolo am-nota">🔔 Vento, gelo, pioggia e caldo ti arrivano da soli come notifica.</p>' : '<button class="link am-attiva" data-go="#/notifiche">🔔 Attiva le notifiche: così ti arrivano da soli</button>') : ''}</div>` : '';
  const azioni = ['irrigazione', 'rame', 'potatura', 'concimazione', 'legatura', 'sarchiatura'];

  const uid = S.sessione.user.id;
  const mioLotto = (l) => (isAdmin() ? S.lotti.find((x) => x.id === l.id)?.assegnato_a === uid : S.lotti.some((x) => x.id === l.id));
  const apertaMappa = localStorage.getItem('orto-mappa') !== 'chiusa';
  const piantina = (S.mappa || []).length && !soloFuori() ? `<details class="piantina-casa" ${apertaMappa ? 'open' : ''}><summary>🗺️ Piantina del terreno <span class="muted piccolo">tocca un lotto</span></summary>
    ${mappaTerreno(S.mappa, { stato: (l) => (mioLotto(l) ? 'mio' : l.libero ? 'libero' : 'preso'),
      attributi: (l) => `data-mappa="${l.id}" tabindex="0" role="button" aria-label="${esc(l.nome)}"` })}</details>` : '';
  layout('Oggi', `
    ${isAdmin() && sezione() === 'orto' ? '<div id="attesaAdmin"></div>' : ''}
    ${(() => { const pr = eventiProssimi(); return pr.length ? `<a class="card evidenza ordini-nuovi riga" href="#/eventi"><span>🎪</span><strong>${pr.length === 1 ? esc(pr[0].titolo) : `${pr.length} eventi in arrivo`}${pr.length === 1 ? ` <small>${fData(pr[0].data) + (pr[0].luogo ? ' · ' + esc(pr[0].luogo) : '')}</small>` : ''}</strong></a>` : ''; })()}
    ${(() => { const n = (d.ordini || []).filter((o) => ids.has(o.lotto_id) && o.stato === 'nuovo').length;
      return n ? `<a class="card evidenza ordini-nuovi riga" href="#/vendita"><span>🧺</span><strong>${n === 1 ? 'Hai 1 prenotazione nuova' : `Hai ${n} prenotazioni nuove`}</strong></a>` : ''; })()}
    ${daConfigurare.map((l) => `<div class="card evidenza"><h2>🧭 Prepara ${esc(l.nome)}</h2>
      <p>Ti guido passo passo: filari, fori, irrigazione, telo e pacciamatura. Alla fine il sito crea lo schema del lotto.</p>
      <button class="btn grande" data-go="#/configura/${l.id}">🌱 Nuovo orto? Inizia la configurazione guidata</button></div>`).join('')}
    ${sezione() === 'orto' ? schedaMeteoBreve(S.meteo) : ''}
    ${boxMeteo}
    <div id="oliveti"></div>
    <div class="oggi-colonne"><div class="oggi-a">
    <h2 class="sez">Da fare ${lavori.length ? `<span class="badge">${lavori.length}</span>` : ''}</h2>
    ${pocoTempo}
    ${lavori.length ? gruppi.slice(0, PRIMI).map(scheda).join('')
      + (gruppi.length > PRIMI ? `<details class="altri-lavori" ${aperta('altri')}><summary>Mostra gli altri lavori (${gruppi.slice(PRIMI).reduce((n, g) => n + g.voci.length, 0)})</summary>${gruppi.slice(PRIMI).map((g, k) => scheda(g, k + PRIMI)).join('')}</details>` : '')
      : '<div class="card vuoto">Niente di urgente oggi. 🌞</div>'}
    </div><div class="oggi-b">
    ${(() => { const lp = lottoProposte(); if (!lp) return ''; const pr = proposteOggi(lp);
      if (!pr.length) { const at = pr.attesa || []; const nomi = at.slice(0, 6).map((x) => R.infoColtura(x.specie).nome.split(/ \(| \//)[0].toLowerCase()).join(', ');
        return `<div class="card proposte" id="proposte"><h2>🌱 Questa settimana <span class="pill">${esc(lp.nome)}</span></h2>
          ${at.length ? `<p><strong>Meglio non piantare niente.</strong> Sarebbe il momento di ${esc(nomi)}, ma il meteo non è adatto.</p><p class="piccolo">⏳ ${esc(at[0].motivo)}</p><p class="muted piccolo">Ricontrollo ogni giorno: appena il tempo torna buono te li propongo qui, con il sì e il no.</p>`
            : S.meteo ? '<p class="piccolo">Per questa settimana non ho niente di nuovo da proporti per ' + esc(lp.nome) + ': quello che è di stagione ce l\'hai già, oppure hai già detto di no.</p>'
              : '<p class="piccolo">Sto caricando il meteo: tra un momento ti dico cosa si può piantare.</p>'}</div>`; }
      return `<details class="card proposte tendina" id="proposte" ${aperta('proposte')}><summary>🌱 Questa settimana puoi piantare <span class="muted piccolo">${pr.length === 1 ? '1 idea' : Math.min(pr.length, 6) + ' idee'} · ${esc(lp.nome)}</span></summary>
        <p class="muted piccolo">Sono idee in più, oltre a quello che hai già messo: guardo periodo, meteo, temperature e luna. Se dici <strong>sì</strong> lo metto nel piano, in un filare libero. Se dici <strong>no</strong> non te lo propongo più per quest'anno.</p>
        ${pr.slice(0, 6).map((x) => { const c = R.infoColtura(x.specie);
          return `<div class="prop-riga"><div class="imp-testa"><strong>${c.icona} ${esc(c.nome)}</strong><span class="pill">${x.data <= oggi() ? 'da oggi' : 'dal ' + fData(x.data).replace(/ \d{4}$/, '')}</span></div>
            <div class="piccolo">${R.TIPI_IMPIANTO[x.tipo].icona} ${esc(R.etichettaTipo(x.specie, x.tipo))} · ${x.filare ? 'andrebbe in ' + esc(x.filare) + ' (metà ' + x.meta + ')' : 'nella metà ' + x.meta + ' non c\'è un filare libero'}</div>
            ${x.meteo ? `<div class="piccolo">🌤️ ${esc(x.meteo)}</div>` : ''}<div class="piccolo muted">${esc(x.luna.testo)}</div>
            <div class="riga-btn">${x.filareId ? `<button class="btn piccolo-btn" data-prop-si="${x.specie}">✓ Sì, nel piano</button>` : `<button class="btn secondario piccolo-btn" data-go="#/lotto/${lp.id}">Apri il lotto</button>`}<button class="btn secondario piccolo-btn" data-prop-no="${x.specie}">No</button></div></div>`; }).join('')}
        ${pr.length > 6 ? `<p class="muted piccolo">Ce ne sono altri ${pr.length - 6}: li trovi in "Cosa posso piantare adesso".</p>` : ''}</details>`; })()}
    ${(() => { const pi = R.prossimiImpianti({ colture: d.colture.filter((c) => ids.has(c.lotto_id)), meteo: S.meteo, oggi: oggi() }); if (!pi.length) return '';
      const col = { ok: '✅', sposta: '⏳', aspetta: '⏳', ignoto: '🗓️' };
      return `<div class="card impianti"><h2>🗓️ Da piantare nei prossimi giorni</h2>
        <p class="muted piccolo">Una cosa alla volta, in ordine di data. Per ogni coltura guardo le previsioni: notti fredde, piogge forti, vento e caldo.</p>
        ${pi.map((g) => { const i2 = R.infoColtura(g.specie); const m = g.meteo;
          return `<div class="imp-riga ${m.stato}"><div class="imp-testa"><strong>${i2.icona} ${esc(i2.nome)}${g.varieta ? ' ' + esc(g.varieta) : ''}</strong><span class="pill ${g.tra <= 7 ? 'gialla' : ''}">${g.tra < 0 ? 'in ritardo' : g.tra === 0 ? 'oggi' : g.tra === 1 ? 'domani' : 'tra ' + g.tra + ' giorni'}</span></div>
            <div class="piccolo">${R.TIPI_IMPIANTO[g.tipo].icona} ${esc(R.etichettaTipo(g.specie, g.tipo))} · ${fData(g.data)} · ${g.filari === 1 ? '1 filare' : g.filari + ' filari'}${S.lotti.length > 1 ? ' · ' + esc(S.lotti.find((l) => l.id === g.lottoId)?.nome || '') : ''}</div>
            ${m.sintesi ? `<div class="piccolo imp-meteo">${col[m.stato]} ${esc(m.sintesi)}</div>` : ''}
            ${g.luna ? `<div class="piccolo muted">${esc(g.luna.testo)}</div>` : ''}
            ${g.tra >= 4 && g.tra <= 8 ? `<div class="piccolo muted">Manca circa una settimana: ${g.tipo === 'seme' ? 'procurati i semi' : 'ordina o compra le piantine'} e prepara il terreno.</div>` : ''}
            ${g.tra <= 3 ? `<button type="button" class="btn piccolo-btn" data-go="#/piantato">🌱 L'ho messa</button>` : ''}
            ${m.stato === 'sposta' && m.consigliata ? `<button type="button" class="btn secondario piccolo-btn" data-sposta="${esc(g.chiave)}" data-a="${m.consigliata}">Sposta al ${fData(m.consigliata).replace(/ \d{4}$/, '')}</button>` : ''}</div>`; }).join('')}</div>`; })()}
    ${sezione() === 'orto' ? piantina : ''}
    ${soloFuori() || sezione() === 'oliveto' ? '' : `<a class="card voce ad-link" href="#/adesso"><span>🌱</span><span class="ad-testo"><strong>Cosa posso piantare adesso?</strong><small>Semi, piantine e innesti adatti a questo periodo e al meteo dei prossimi giorni</small></span></a>`}
    <p class="detto">💬 <em>${esc(R.dettoDelMese(oggi()))}</em> <span class="muted piccolo">detto di ${R.MESI[Number(oggi().slice(5, 7)) - 1]}</span></p>
    <details class="card reg-rapido"><summary>✍️ Registro rapido <span class="muted piccolo">segna un lavoro fatto</span></summary>
    <div class="griglia-azioni">
      ${azioni.map((t) => `<button class="azione" data-go="#/registra?tipo=${t}"><span>${R.TIPI_ATTIVITA[t].icona}</span>${R.TIPI_ATTIVITA[t].label}</button>`).join('')}
      <button class="azione" data-go="#/piantato"><span>🌱</span>Seminato o piantato</button>
      <button class="azione raccolto" data-go="#/raccolto"><span>🧺</span>Raccolto</button>
      <button class="azione" data-go="#/registra?tipo=nota"><span>📝</span>Nota</button>
    </div></details>
    </div></div>
  `, { attivo: 'oggi' });
  if (isAdmin() && !S.offline) db.richiesteLotto().then((rs) => { const n = (rs || []).filter((r) => r.stato === 'in_attesa').length; const box = document.getElementById('attesaAdmin');
    if (n && box && !document.getElementById('avvRichieste')) box.insertAdjacentHTML('beforebegin', `<a class="card evidenza ordini-nuovi riga" id="avvRichieste" href="#/admin?vista=persone"><span>🌱</span><strong>${n === 1 ? '1 richiesta di lotto da approvare' : n + ' richieste di lotto da approvare'}</strong></a>`); }).catch(() => {});
  if (isAdmin() && !S.offline) db.suggerimenti().then((ss) => { const n = (ss || []).filter((x) => x.stato !== 'fatto' && x.utente_id !== S.sessione.user.id).length; const box = document.getElementById('attesaAdmin');
    if (n && box && !document.getElementById('avvAppunti')) box.insertAdjacentHTML('beforebegin', `<a class="card evidenza ordini-nuovi riga" id="avvAppunti" href="#/correggi"><span>✍️</span><strong>${n === 1 ? '1 appunto o correzione da leggere' : n + ' appunti o correzioni da leggere'}</strong></a>`); }).catch(() => {});
  if (isAdmin() && !S.offline) db.profili().then((ps) => {
    const n = ps.filter((x) => x.stato === 'in_attesa' && x.ruolo !== 'admin').length; const box = document.getElementById('attesaAdmin');
    if (n && box) box.innerHTML = `<a class="card evidenza ordini-nuovi riga" href="#/admin?vista=persone"><span>⏳</span><strong>${n === 1 ? 'Una persona aspetta' : n + ' persone aspettano'} la tua autorizzazione</strong></a>`;
  }).catch(() => {});

  const det = $app.querySelector('.piantina-casa');
  if (det) det.ontoggle = () => localStorage.setItem('orto-mappa', det.open ? 'aperta' : 'chiusa');
  $app.querySelectorAll('[data-mappa]').forEach((g) => (g.onclick = async (ev) => {
    const l = S.mappa.find((x) => String(x.id) === g.dataset.mappa);
    if (!l) return;
    const toccata = ev.target.closest?.('[data-meta]')?.dataset.meta || metaCorrente();
    const mio = mioLotto(l);
    if (mio || isAdmin()) { // i propri lotti (e per l'amministratore tutti) si aprono
      const chi = mio ? '' : isAdmin() ? (chiDi(l) ? `Coltivato da ${chiDi(l)}.` : 'Lotto libero: si assegna da Amministrazione → Lotti, oppure lo sceglie il coltivatore.') : '';
      const r = await schedaLotto(l, { apri: toccata, nota: chi, mio, scegli: false });
      if (r) { if (r !== 'tutto') localStorage.setItem('orto-meta', r); else localStorage.setItem('orto-meta', 'tutto'); vai(`#/lotto/${l.id}?meta=${r}`); }
      return;
    }
    // lotti degli altri: si guardano soltanto; quelli liberi non si possono prendere se si ha già un lotto
    await schedaLotto(l, { scegli: false, nota: l.libero ? 'Lotto libero. Hai già un lotto: per averne un altro chiedi all\'amministratore.' : '' });
  }));
  $app.querySelectorAll('[data-ignora]').forEach((b) => (b.onclick = () => { ignora(b.dataset.ignora); viewOggi(); }));
  $app.querySelectorAll('[data-ignora-gruppo]').forEach((b) => (b.onclick = () => { gruppi[Number(b.dataset.ignoraGruppo)].voci.forEach((p) => ignora(p.chiave)); viewOggi(); }));
  $app.querySelectorAll('[data-ricorda-gruppo]').forEach((b) => (b.onclick = () => { const g = gruppi[Number(b.dataset.ricordaGruppo)];
    chiediRicordo({ lottoId: g.voci[0].lottoId, titolo: `${g.nome}: ${g.voci.map((p) => p.titolo.split(' · ')[1]).join(', ')}`, testo: g.voci[0].testo }); }));
  $app.querySelectorAll('[data-ricorda]').forEach((b) => (b.onclick = () => { const p = prom.find((x) => x.chiave === b.dataset.ricorda); if (p) chiediRicordo(p); }));
  riempiOliveti();
  $app.querySelectorAll('[data-prop-no]').forEach((b) => (b.onclick = () => { const k = b.dataset.propNo; const m = { ...proposteNo(), [k]: oggi().slice(0, 4) }; salvaProposteNo(m);
    toast(`${R.infoColtura(k).nome}: non te lo propongo più per quest'anno`); viewOggi(); }));
  $app.querySelectorAll('[data-prop-si]').forEach((b) => (b.onclick = async () => { const lp = lottoProposte(); const x = lp && proposteOggi(lp).find((y) => y.specie === b.dataset.propSi); if (!x || !x.filareId) return;
    const f = S.dati.filari.find((y) => y.id === x.filareId); const N = foriDi(f); const ogni = R.foriOgni(x.specie, f.passo_cm || CONFIG.passoCm || 50);
    const fori = []; for (let i = 1; i <= N; i += ogni) fori.push(i);
    b.disabled = true;
    const r = await conErrore(() => db.inserisci('colture', { filare_id: f.id, lotto_id: f.lotto_id, specie: x.specie, varieta: null, tipo_impianto: x.tipo, data_impianto: x.data, stato: 'programmata',
      pacciamatura: !!R.haCopertura(f), ...(fori.length ? { fori, quantita: fori.length } : {}) }));
    if (r) { S.dati.colture.unshift(r); invalida(); toast(`${R.infoColtura(x.specie).nome} nel piano: ${f.nome}, ${fData(x.data)} ✓`); viewOggi(); } else b.disabled = false; }));
  $app.querySelectorAll('[data-sposta]').forEach((b) => (b.onclick = async () => {
    const g = R.prossimiImpianti({ colture: S.dati.colture, meteo: S.meteo, oggi: oggi() }).find((x) => x.chiave === b.dataset.sposta); if (!g) return;
    b.disabled = true;
    const ok = await conErrore(async () => { for (const idC of g.ids) { const r = await db.aggiorna('colture', idC, { data_impianto: b.dataset.a }); S.dati.colture = S.dati.colture.map((c) => (c.id === idC ? { ...c, ...r } : c)); } return true; });
    if (ok) { toast(`Spostato al ${fData(b.dataset.a)} ✓`); viewOggi(); } else b.disabled = false;
  }));
  $app.querySelectorAll('[data-piantata]').forEach((b) => (b.onclick = async () => {
    const c = S.dati.colture.find((x) => String(x.id) === b.dataset.piantata);
    b.disabled = true;
    if (c && await segnaPiantata(c)) render(); else b.disabled = false;
  }));
  $app.querySelectorAll('details[data-k]').forEach((t) => (t.ontoggle = () => { if (t.open) oggiAperti.add(t.dataset.k); else oggiAperti.delete(t.dataset.k); }));
  $app.querySelectorAll('[data-altro]').forEach((b) => (b.onclick = () => { const v = b.nextElementSibling; v.hidden = !v.hidden; b.setAttribute('aria-expanded', String(!v.hidden)); }));
  // segna un lavoro come fatto oggi; torna la riga salvata (o niente se non è riuscito)
  const segnaFatto = async (p) => {
    const riga = { tipo: p.tipo, data: oggi(), lotto_id: p.lottoId, note: p.nota || p.titolo.split(' · ')[0] };
    if (p.colturaId) riga.coltura_id = p.colturaId;
    else if (p.filareId) riga.filare_id = p.filareId;
    if (p.ricorrenzaId) riga.ricorrenza_id = p.ricorrenzaId;
    const r = await conErrore(() => db.inserisciOCoda('attivita', riga));
    if (!r) return null;
    if (r.inCoda) ignora(p.chiave);
    else { S.dati.attivita.unshift(r); if (p.ricorrenzaId) await dopoSovescio((d.ricorrenze || []).find((x) => x.id === p.ricorrenzaId), r.data); }
    return r;
  };
  $app.querySelectorAll('[data-fatto]').forEach((b) => (b.onclick = async () => {
    const p = prom.find((x) => x.chiave === b.dataset.fatto);
    b.disabled = true;
    const r = await segnaFatto(p);
    if (r) { toast(r.inCoda ? 'Salvato sul telefono: verrà inviato appena c\'è rete' : 'Registrato ✓'); viewOggi(); } else b.disabled = false;
  }));
  $app.querySelectorAll('[data-fatto-gruppo]').forEach((b) => (b.onclick = async () => {
    const g = gruppi[Number(b.dataset.fattoGruppo)]; if (!g) return;
    b.disabled = true;
    let fatti = 0, inCoda = false;
    for (const p of g.voci) { const r = await segnaFatto(p); if (!r) break; fatti++; if (r.inCoda) inCoda = true; }
    if (fatti) { toast(inCoda ? 'Salvato sul telefono: verrà inviato appena c\'è rete' : `Registrato per ${fatti} colture ✓`); viewOggi(); } else b.disabled = false;
  }));
}

// ---------------------------------------------------------------------
// SCELTA DEL LOTTO (primo accesso del coltivatore)
// ---------------------------------------------------------------------
// Planimetria del terreno (misure in metri dal piano): muro a sinistra, rete a destra, cancello in basso.
// La posizione di ogni lotto si legge dalla descrizione ("80–90 m dal cancello…").
// Fin dove possono scendere i lotti verso il cancello: sopra la casetta, il pozzo e il compost
const LIMITE_GIU = 25;
// Misure dei lotti sul terreno, in metri (il terreno è 31 dal muro alla rete × 93 dal cancello al fondo).
// Dal 24 dicembre 2026: lotti larghi 25 m, a 3 m dalla rete laterale e a 3 m dal muro; il primo parte a 2 m dalla rete di fondo.
const LOTTO_LARGO = 25; const META_LARGA = LOTTO_LARGO / 2;   // ogni metà (invernale, estiva) è larga 12,5 m
const LOTTO_X0 = 3; const LOTTO_XM = LOTTO_X0 + META_LARGA; const LOTTO_X1 = LOTTO_X0 + LOTTO_LARGO;   // dal muro: inizio, divisorio, fine
const CIMA_LOTTI = 91;                                          // metri dal cancello del lato in fondo del primo lotto
// Oggetti che l'amministratore disegna a mano sulla piantina
const TIPI_OGGETTO = { compost: ['🍂', 'Compost', '#7a5a3a'], attrezzi: ['🧰', 'Attrezzi', '#8d8d8d'], cisterna: ['💧', 'Cisterna', '#4a90c2'], albero: ['🌳', 'Albero', '#4f8a4a'], altro: ['⬛', 'Altro', '#9a8f7a'] };
const svgOggetto = (o) => { const t = TIPI_OGGETTO[o.tipo] || TIPI_OGGETTO.altro; const x = Number(o.x), m = Number(o.m), w = Number(o.largo), h = Number(o.lungo);
  return `<g class="m-oggetto" data-oggetto="${o.id}"><rect x="${x - w / 2}" y="${93 - m - h / 2}" width="${w}" height="${h}" rx="${o.tipo === 'albero' || o.tipo === 'cisterna' ? Math.min(w, h) / 2 : 0.3}" fill="${t[2]}" stroke="#3a2c1c" stroke-width=".2"/>
    <text x="${x}" y="${93 - m + 0.7}" class="m-ogg-ic">${t[0]}</text><text x="${x}" y="${93 - m + h / 2 + 1.9}" class="m-ogg-nome">${esc(o.nome || t[1])}</text></g>`; };
function mappaTerreno(lotti, { stato = () => 'preso', attributi = () => '', sopra = '', semplice = false } = {}) {
  const L = 93; const W = 31;
  const pos = (l) => { const m = /(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)\s*m/.exec(l.descrizione || ''); return m ? [Number(m[1]), Number(m[2])] : null; };
  const dis = lotti.filter(pos);
  if (!dis.length) return '';
  const Y = (m) => L - m;
  const lottiSvg = dis.map((l) => {
    const [a, b] = pos(l); const st = stato(l); const h = b - a; const cy = Y((a + b) / 2);
    const grande = h >= 8;
    const etichetta = st === 'mio' ? '★ il tuo' : st === 'libero' ? 'libero' : 'occupato';
    return `<g class="m-lotto ${st}" ${attributi(l)}>
      <rect x="${LOTTO_X0 + 0.3}" y="${Y(b) + 0.3}" width="${LOTTO_LARGO - 0.6}" height="${h - 0.6}" rx="1" class="m-ombra"/>
      <rect x="${LOTTO_X0}" y="${Y(b) + 0.15}" width="${META_LARGA}" height="${h - 0.3}" fill="url(#m-filari-inv)" class="m-inv" data-meta="invernale"/>
      <rect x="${LOTTO_XM}" y="${Y(b) + 0.15}" width="${META_LARGA}" height="${h - 0.3}" fill="url(#m-filari-est)" class="m-est" data-meta="estiva"/>
      <rect x="${LOTTO_X0}" y="${Y(b) + 0.15}" width="${LOTTO_LARGO}" height="${h - 0.3}" rx="1" class="m-bordo"/>
      <g class="m-divisore"><line x1="${LOTTO_XM}" y1="${Y(b)}" x2="${LOTTO_XM}" y2="${Y(a)}" class="d1"/><line x1="${LOTTO_XM}" y1="${Y(b)}" x2="${LOTTO_XM}" y2="${Y(a)}" class="d2"/></g>
      <rect x="${LOTTO_XM - (grande ? 6.8 : 8.4)}" y="${cy - (grande ? 2.9 : 1.45)}" width="${grande ? 13.6 : 16.8}" height="${grande ? 5.8 : 2.9}" rx="1.2" class="m-targa"/>
      ${grande ? `<text x="${LOTTO_XM}" y="${cy - 0.3}" class="m-nome">${esc(l.nome)}</text>
        <text x="${LOTTO_XM}" y="${cy + 2.1}" class="m-info">${l.superficie_m2 || ''} m² · ${etichetta}</text>`
        : `<text x="${LOTTO_XM}" y="${cy + 0.8}" class="m-nome piccolo">${esc(l.nome)} <tspan class="m-info">· ${etichetta}</tspan></text>`}
    </g>`;
  }).join('');
  const alberi = Array.from({ length: 16 }, (_, k) => { const m = 4 + k * 5.7; const r = 1.9 + (k % 3) * 0.35;
    return `<circle cx="${-2.6 - (k % 2) * 0.5}" cy="${Y(m)}" r="${r}" class="m-albero"/><circle cx="${-3 - (k % 2) * 0.5}" cy="${Y(m) - 0.5}" r="${r * 0.55}" class="m-albero2"/>`; }).join('');
  return `<div class="card mappa"><svg viewBox="-7 -6 46 108" role="img" aria-label="Planimetria del terreno con i lotti">
    <defs>
      <linearGradient id="m-terra" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9d3b4"/><stop offset="1" stop-color="#d9b98f"/></linearGradient>
      <pattern id="m-filari-inv" width="1" height="4" patternUnits="userSpaceOnUse"><rect width="1" height="4" fill="#bfe0bd"/><rect x="0.42" width="0.16" height="4" fill="#8cc08b"/></pattern>
      <pattern id="m-filari-est" width="1" height="4" patternUnits="userSpaceOnUse"><rect width="1" height="4" fill="#f7dfb0"/><rect x="0.42" width="0.16" height="4" fill="#e6b869"/></pattern>
      <pattern id="m-ghiaia" width="1.6" height="1.6" patternUnits="userSpaceOnUse"><rect width="1.6" height="1.6" fill="#d8d3c8"/><circle cx="0.4" cy="0.5" r="0.16" fill="#bdb7aa"/><circle cx="1.1" cy="1.2" r="0.13" fill="#c8c2b6"/></pattern>
    </defs>
    ${alberi}
    <rect x="0" y="0" width="${W}" height="${L}" rx="1.2" fill="url(#m-terra)" class="m-terreno"/>
    <rect x="${LOTTO_X1 + 0.3}" y="0.6" width="${W - LOTTO_X1 - 0.6}" height="${L - 1.2}" rx="1" fill="url(#m-ghiaia)"/>
    <text transform="translate(${(LOTTO_X1 + W) / 2 + 0.7} ${Y(36)}) rotate(-90)" class="m-etichetta">passaggio</text>
    ${(() => { const giu = Math.min(...dis.map((l) => pos(l)[0])); return giu > LIMITE_GIU + 2 ? `<rect x="${LOTTO_X0}" y="${Y(giu - 1)}" width="${LOTTO_LARGO}" height="${giu - 1 - LIMITE_GIU}" rx="1" class="m-futuri"/>
    <text x="${LOTTO_XM}" y="${Y((giu + LIMITE_GIU) / 2)}" class="m-etichetta">spazio per i lotti futuri</text>` : ''; })()}
    <line x1="1" y1="${Y(LIMITE_GIU)}" x2="${LOTTO_X1}" y2="${Y(LIMITE_GIU)}" class="m-limite"><title>Limite dei lotti: ${LIMITE_GIU} m dal cancello</title></line>
    <rect x="9" y="${Y(13)}" width="15" height="11" rx="1" class="m-parcheggio"/>
    <text x="16.5" y="${Y(8.2)}" class="m-P">P</text><text x="16.5" y="${Y(4.6)}" class="m-etichetta">ingresso e parcheggio</text>
    <line x1="0" y1="0" x2="0" y2="${L}" class="m-muro"/><line x1="0" y1="0" x2="0" y2="${L}" class="m-muro2"/>
    <line x1="${W}" y1="0" x2="${W}" y2="${L}" class="m-rete"/>
    <text transform="translate(33.4 ${Y(36)}) rotate(-90)" class="m-etichetta">rete</text>
    <g class="m-edificio"><rect x="0.9" y="${Y(21)}" width="6.2" height="8" rx="0.4" class="m-casa"/>
      <path d="M0.9 ${Y(21)} L4 ${Y(17)} L7.1 ${Y(21)} M0.9 ${Y(13)} L4 ${Y(17)} L7.1 ${Y(13)}" class="m-tetto"/>
      <rect x="0.6" y="${Y(24.8)}" width="3.6" height="3.8" rx="0.4" class="m-compost" style="opacity:.35"/><circle cx="2.3" cy="${Y(22.4)}" r="1.1" class="m-pozzo"/><circle cx="2.3" cy="${Y(22.4)}" r="0.5" class="m-pozzo2"/></g>
    <text x="8.2" y="${Y(16.6)}" class="m-piccolo">casetta</text>
    ${(S.oggetti || []).some((o) => o.tipo === 'compost') ? `<text x="9.4" y="${Y(22.9)}" class="m-piccolo">pozzo</text>`
      : `<rect x="5" y="${Y(24.8)}" width="2.2" height="2.6" rx="0.3" class="m-compost"/>
    <text x="9.4" y="${Y(24)}" class="m-piccolo">pozzo</text><text x="9.4" y="${Y(21.8)}" class="m-piccolo">e compost</text>`}
    ${lottiSvg}
    ${(() => { const su = Math.max(...dis.map((l) => pos(l)[1])); const giu = Math.min(...dis.map((l) => pos(l)[0]));
      return `<g class="m-divisore"><line x1="${LOTTO_XM}" y1="${Y(su) - 1.6}" x2="${LOTTO_XM}" y2="${Y(su)}" class="d2"/><line x1="${LOTTO_XM}" y1="${Y(giu)}" x2="${LOTTO_XM}" y2="${Y(giu) + 1.2}" class="d2"/>
        <text x="${LOTTO_X0 + META_LARGA / 2}" y="${Y(su) - 0.5}" class="m-testa inv">❄ INVERNALE</text><text x="${LOTTO_XM + META_LARGA / 2}" y="${Y(su) - 0.5}" class="m-testa est">☀ ESTIVA</text></g>`; })()}
    ${[[88, 'A4'], [73, 'A3'], [47, 'A2'], [28, 'A1']].map(([m, n]) => `<path d="M0 ${Y(m) - 1.5} C1.3 ${Y(m) - 0.2} 1.2 ${Y(m) + 1.1} 0 ${Y(m) + 1.1} C-1.2 ${Y(m) + 1.1} -1.3 ${Y(m) - 0.2} 0 ${Y(m) - 1.5}Z" class="m-acqua"/><text x="1.7" y="${Y(m) + 0.7}" class="m-piccolo acqua">${n}</text>`).join('')}
    <g class="m-cancello"><rect x="-0.5" y="${L - 12.4}" width="1" height="10" rx="0.3"/><circle cx="0" cy="${L - 12.4}" r="0.8"/><circle cx="0" cy="${L - 2.4}" r="0.8"/></g>
    <text x="3.2" y="${L + 3.6}" class="m-etichetta forte">◂ cancello</text>
    <text x="15" y="-2.6" class="m-etichetta">fondo del terreno</text>
    <g transform="translate(33.5 3.5) rotate(-38)" class="m-bussola"><circle r="3"/><path d="M0 -2.4 L0.9 0.6 L0 0.1 L-0.9 0.6 Z"/><text y="-3.5">N</text></g>
    <g class="m-vento"><path d="M34.5 ${L - 2} L34.5 ${L - 12}" /><path d="M33.3 ${L - 10} L34.5 ${L - 12.6} L35.7 ${L - 10}"/><text transform="translate(37.2 ${L - 3}) rotate(-90)">libeccio dal mare</text></g>
    ${(S.oggetti || []).map(svgOggetto).join('')}
    ${sopra}
  </svg>${semplice ? '</div>' : `
  <p class="legenda piccolo"><span><i class="l-inv"></i>metà invernale (verso il muro)</span><span><i class="l-est"></i>metà estiva (verso la rete)</span>
    <span><i class="l-preso"></i>occupato</span><span><i class="l-mio"></i>il tuo</span><span><i class="l-acqua"></i>attacco dell'acqua</span></p>
  <details class="foto-terreno"><summary>📷 Foto del terreno dall'alto</summary><img src="img/terreno.jpg" alt="Foto dall'alto del terreno con i sei lotti lungo il muro" loading="lazy"></details>
  <p class="centro-testo"><a class="link" href="#/sole">☀️ Guarda come gira il sole sul terreno</a></p></div>`}`;
}

// Scheda di un lotto: si guarda, e se è libero si può scegliere; "Torna alla piantina" per cambiare idea
function schedaLotto(l, { scegli = l.libero, nota = '', apri = false, mio = false } = {}) {
  return new Promise((risolvi) => {
    const m = /(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)\s*m/.exec(l.descrizione || '');
    const att = /attacco\s+(A\d)/i.exec(l.descrizione || '');
    const meta = l.superficie_m2 ? Math.round(l.superficie_m2 / 2) : null;
    const lung = l.superficie_m2 ? Math.round((l.superficie_m2 / LOTTO_LARGO) * 2) / 2 : null;
    const d = document.createElement('div');
    d.className = 'velo';
    d.innerHTML = `<div class="card dialogo scheda-lotto" role="dialog" aria-modal="true">
      <div class="riga-tit"><h2>${esc(l.nome)}</h2><span class="pill ${mio ? 'mia' : l.libero ? '' : 'grigia'}">${mio ? '★ Il tuo lotto' : l.libero ? 'Libero' : 'Occupato'}</span></div>
      <ul class="dati-lotto">
        <li><strong>${l.superficie_m2 || '–'} m²</strong>${m ? ` · da ${m[1]} a ${m[2]} m dal cancello, lungo il muro` : ''}</li>
        ${meta ? `<li><span class="q inv"></span>Metà invernale, verso il muro: ${meta} m²</li><li><span class="q est"></span>Metà estiva, verso la rete: ${meta} m²</li>` : ''}
        ${att ? `<li>💧 Attacco dell'acqua ${att[1]}, in comune con il lotto accanto</li>` : ''}
        ${lung ? `<li>🌱 Schema proposto: ${Math.floor(META_LARGA) * 2} filari da ${kg(lung)} m, uno ogni metro</li>` : ''}
      </ul>
      ${nota ? `<p class="avviso">${esc(nota)}</p>` : l.libero || mio ? '' : '<p class="avviso">Questo lotto è già di un altro coltivatore: puoi guardarlo ma non sceglierlo.</p>'}
      <div class="riga-btn"><button type="button" class="btn secondario" data-r="0">← Torna alla piantina</button>
        ${apri ? '' : scegli ? '<button type="button" class="btn" data-r="1">Scelgo questo lotto</button>' : ''}</div>
      ${apri ? `<div class="etichetta">Su quale parte lavori adesso?</div><div class="riga-btn">
        <button type="button" class="btn meta-inv ${apri === 'invernale' ? 'scelta' : ''}" data-r="invernale">❄️ Metà invernale</button>
        <button type="button" class="btn meta-est ${apri === 'estiva' ? 'scelta' : ''}" data-r="estiva">☀️ Metà estiva</button></div>
        <p class="centro-testo"><button type="button" class="link" data-r="tutto">Apri tutto il lotto</button></p>` : ''}
      ${scegli && !apri ? '<p class="muted piccolo">Potrai cambiare idea anche dopo, finché non hai messo colture.</p>' : ''}</div>`;
    d.onclick = (e) => { const b = e.target.closest('[data-r]'); if (b || e.target === d) { d.remove(); const r = b?.dataset.r; risolvi(!r || r === '0' ? false : r === '1' ? true : r); } };
    document.body.appendChild(d);
  });
}

async function viewScegliLotto() {
  const nome = S.profilo?.nome || '';
  let tutti = null;
  if (!S.offline) {
    try { tutti = await db.mappaLotti(); }
    catch (e) { try { tutti = (await db.lottiLiberi()).map((l) => ({ ...l, libero: true })); } catch (e2) { console.error(e2); } }
  }
  const liberi = tutti ? tutti.filter((l) => l.libero) : [];
  layout('Scegli il tuo orto', `
    <div class="card"><h2>Ciao ${esc(nome)} 👋</h2>
      <p>Prepariamo insieme il tuo orto, un passo alla volta.</p>
      <button class="btn grande" id="wInizia">🌱 Nuovo orto? Inizia qui</button>
      <div class="wizard-num">Passo 1 di 7 · Scegli il lotto</div>
      <p class="muted piccolo">Tocca un lotto sulla piantina per guardarlo: se è libero puoi sceglierlo, altrimenti torni indietro e ne guardi un altro.</p></div>
    <a class="card voce-link" href="#/posto/nuovo"><span>🫒</span><strong>Non coltivi a Torvaianica?</strong><small>Puoi seguire un oliveto in un altro posto: indichi dove si trova e il sito guarda meteo, sole e vento di lì</small></a>
    ${tutti === null ? '<div class="card vuoto">Serve la connessione per vedere i lotti.</div>'
      : mappaTerreno(tutti, { stato: (l) => (l.libero ? 'libero' : 'preso'),
        attributi: (l) => `data-lotto="${l.id}" tabindex="0" role="button" aria-label="${esc(l.nome)}, ${l.libero ? 'libero' : 'occupato'}"` })}
    ${tutti ? tutti.map((l) => `<button class="card voce-lotto ${l.libero ? '' : 'preso'}" data-lotto="${l.id}">
        <strong>${esc(l.nome)}</strong><span class="pill ${l.libero ? '' : 'grigia'}">${l.superficie_m2 || '–'} m² · ${l.libero ? 'libero' : 'occupato'}</span>
        <small class="muted">${esc(l.descrizione || '')}</small></button>`).join('') : ''}
    ${tutti && !liberi.length ? '<div class="card vuoto">Non ci sono lotti liberi già pronti: chiedine uno nuovo qui sotto.</div>' : ''}
    <div id="rBox"></div>`, { attivo: 'oggi' });
  riquadroRichiesta(document.getElementById('rBox'));
  const apri = async (id) => {
    const l = tutti.find((x) => String(x.id) === String(id));
    if (!l || !(await schedaLotto(l)) || !l.libero) return;
    if (await conErrore(() => db.scegliLotto(l.id)) !== undefined) { S.dati = null; toast(`${l.nome} è tuo ✓`); vai(`#/configura/${l.id}`); }
    else viewScegliLotto();
  };
  const wIn = document.getElementById('wInizia');
  if (wIn) wIn.onclick = () => ($app.querySelector('.mappa, svg') || wIn).scrollIntoView({ behavior: 'smooth', block: 'start' });
  $app.querySelectorAll('[data-lotto]').forEach((b) => {
    b.onclick = () => apri(b.dataset.lotto);
    b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apri(b.dataset.lotto); } };
  });
}

// Chi ha scelto il lotto sbagliato può lasciarlo, finché non ci sono colture
function bloccoCambiaLotto(l) {
  if (isAdmin() || l.assegnato_a !== S.sessione.user.id) return '';
  if (S.dati.colture.some((c) => c.lotto_id === l.id)) return '';
  return `<p class="centro-testo"><button type="button" class="link" id="cambiaLotto">Non è il lotto giusto? Torna alla piantina e scegline un altro</button></p>`;
}
function attivaCambiaLotto(l) {
  const b = document.getElementById('cambiaLotto');
  if (b) b.onclick = async () => {
    if (!(await chiedi(`Lasci ${l.nome} e torni alla scelta? I filari creati per questo lotto vengono tolti.`, 'Sì, cambio lotto'))) return;
    if (await conErrore(() => db.lasciaLotto(l.id)) !== undefined) { S.dati = null; S.lottoSel = 'tutti'; toast('Lotto lasciato'); vai('#/'); }
  };
}

// ---------------------------------------------------------------------
// CONFIGURAZIONE GUIDATA DEL LOTTO
// ---------------------------------------------------------------------
const numFori = (lunghezzaM, passoCm) => Math.max(1, Math.floor((lunghezzaM * 100) / passoCm));

// ---------- La vena dell'irrigazione: su che bordo corre e da che lato parte ----------
const VENE = ['cancello-muro', 'cancello-rete', 'cancello-meta', 'fondo-muro', 'fondo-rete', 'fondo-meta', 'nessuna'];
const venaDi = (l) => { let v = l && l.vena; let qui = null; let soloQui = false;
  try { qui = localStorage.getItem('orto-vena-' + l.id); soloQui = localStorage.getItem('orto-vena-locale-' + l.id) === '1'; } catch { qui = null; }
  if (!v || (soloQui && qui)) v = qui;   // se il database non ha potuto salvarla, vale quella scelta su questo telefono
  return VENE.includes(v) ? v : 'cancello-muro'; };
function disegnoVena(v, n = 6) {
  const [lato, inizio] = v.split('-'); const no = v === 'nessuna'; const yV = lato === 'fondo' ? 34 : 150; const x0 = 50; const x1 = 250;
  const xs = Array.from({ length: n }, (_, k) => x0 + (k + 0.5) * ((x1 - x0) / n)); const xR = inizio === 'rete' ? x1 + 8 : inizio === 'meta' ? (x0 + x1) / 2 : x0 - 8;
  return `<svg viewBox="0 0 300 184" class="disegno-vena" role="img" aria-label="Schema del lotto con la vena dell'irrigazione">
    <rect x="${x0}" y="34" width="${x1 - x0}" height="116" rx="6" fill="var(--verde-chiaro)" stroke="var(--bordo)"/>
    ${xs.map((x) => `<line x1="${x}" y1="44" x2="${x}" y2="140" stroke="var(--verde)" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9"/>`).join('')}
    ${no ? '' : `<line x1="${x0 - 8}" y1="${yV}" x2="${x1 + 8}" y2="${yV}" stroke="#2f7fb8" stroke-width="6" stroke-linecap="round"/>
      ${xs.map((x) => `<line x1="${x}" y1="${yV}" x2="${x}" y2="${lato === 'fondo' ? yV + 12 : yV - 12}" stroke="#2f7fb8" stroke-width="3"/>`).join('')}
      <circle cx="${xR}" cy="${yV}" r="9" fill="#2f7fb8"/><text x="${xR}" y="${yV + 4}" text-anchor="middle" font-size="11">🚰</text>`}
    <text x="150" y="14" text-anchor="middle" class="dv-t">fondo del terreno</text><text x="150" y="178" text-anchor="middle" class="dv-t">cancello e parcheggio (tu guardi da qui)</text>
    <text x="22" y="96" text-anchor="middle" class="dv-t">muro</text><text x="278" y="96" text-anchor="middle" class="dv-t">rete</text></svg>`;
}

function viewConfigura(id) {
  const l = S.lotti.find((x) => String(x.id) === String(id));
  if (!l) return vai('#/');
  const esistenti = S.dati.filari.filter((f) => f.lotto_id === l.id);
  // schema del piano: lotto largo 25 m, un filare ogni metro → 12 filari per metà
  const lungDef = l.superficie_m2 ? Math.max(1, Math.round((l.superficie_m2 / LOTTO_LARGO) * 2) / 2) : 5;
  const passoDef = l.passo_cm || CONFIG.passoCm || 50;
  const passi = [...new Set([20, 30, 40, 50, passoDef])].sort((a, b) => a - b);
  const gruppo = (nome, opzioni, sel) => `<div class="scelte colonna" data-gruppo="${nome}">${Object.entries(opzioni).map(([k, t]) =>
    `<button type="button" data-val="${k}" class="${k === sel ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>`;

  // Configurazione guidata: una domanda per schermata
  const nuovo = !esistenti.length;
  const passiW = [
    nuovo && { t: 'Quanti filari', h: `
      <p class="muted piccolo">Schema del piano: un filare ogni metro, parallelo al muro, in ognuna delle due metà.</p>
      <label>Filari per metà (invernale ed estiva)<input id="nFilari" type="number" inputmode="numeric" min="1" max="30" value="${Math.floor(META_LARGA)}" required></label>
      <label>Lunghezza di ogni filare (m)<input id="lung" type="number" inputmode="decimal" step="0.5" min="1" max="100" value="${lungDef}" required></label>` },
    { t: 'Irrigazione', h: `<p class="muted piccolo">Come bagni il lotto. Se bagni a mano salto le domande sul tubo a goccia.</p>${gruppo('irrigazione', R.OPZIONI.irrigazione, l.irrigazione || 'goccia_centralina')}` },
    { t: 'Distanza tra i fori del gocciolatore', soloGoccia: true, h: `
      <p class="muted piccolo">Di solito 50 cm. Se non lo sai lascia così: si può cambiare dopo.</p>
      <div class="scelte" data-gruppo="passo">${passi.map((p) => `<button type="button" data-val="${p}" class="${p === passoDef ? 'on' : ''}">${p} cm</button>`).join('')}</div>` },
    { t: 'Dove passa la vena dell\'acqua', soloGoccia: true, h: `<p class="muted piccolo">La vena è il tubo grosso sul bordo del lotto, da cui parte uno stacco per ogni filare. Dimmi dov'è: lo schema e le distanze degli stacchi si sistemano da soli.</p>
      <div id="disVena"></div>
      <div class="etichetta">Su quale bordo corre</div>
      <div class="scelte" data-gruppo="venaLato">${[['cancello', 'Verso il cancello'], ['fondo', 'Verso il fondo'], ['nessuna', 'Non c\'è']].map(([k, t]) => `<button type="button" data-val="${k}" class="${(venaDi(l) === 'nessuna' ? 'nessuna' : venaDi(l).split('-')[0]) === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div id="venaInizioBox"><div class="etichetta">Da che lato arriva l'acqua (rubinetto)</div>
      <div class="scelte" data-gruppo="venaInizio">${[['muro', 'Lato muro'], ['rete', 'Lato rete'], ['meta', 'A metà, con due vene']].map(([k, t]) => `<button type="button" data-val="${k}" class="${(venaDi(l).split('-')[1] || 'muro') === k ? 'on' : ''}">${t}</button>`).join('')}</div></div>` },
    { t: 'Telo pacciamante', h: `<p class="muted piccolo">Il telo steso sul filare, con i fori per le piante.</p>${gruppo('telo', R.OPZIONI.telo, l.telo || 'nessuno')}` },
    { t: 'Pacciamatura naturale', h: `<p class="muted piccolo">Paglia, erba secca o altro materiale sopra la terra.</p>${gruppo('pacciamatura', R.OPZIONI.pacciamatura, l.pacciamatura || 'nessuna')}
      <div class="etichetta">Dove usi telo e pacciamatura</div>
      <div class="scelte" data-gruppo="dove">
        <button type="button" data-val="tutto" class="on">Tutto il lotto</button>
        <button type="button" data-val="estiva">Solo metà estiva</button>
        <button type="button" data-val="invernale">Solo metà invernale</button>
      </div>` },
    { t: 'Riepilogo', h: `<ul class="riepilogo" id="riepilogo"></ul><div id="anteprima" class="consiglio"></div>
      <p class="muted piccolo">Dopo potrai cambiare ogni filare singolarmente.</p>` },
  ].filter(Boolean);
  const primo = nuovo ? 2 : 1; // per un orto nuovo il passo 1 è stato la scelta del lotto
  const totale = passiW.length + primo - 1;

  layout(nuovo ? `Nuovo orto · ${l.nome}` : `Configura ${l.nome}`, `
    <form class="card wizard" id="form">
      <p class="muted">${l.superficie_m2 || '–'} m² · ${esc(l.descrizione || '')}</p>
      ${nuovo ? '' : `<p class="consiglio">Questo lotto ha già ${esistenti.length} filari: non ne creo altri, aggiorno solo irrigazione, telo e pacciamatura.</p>
        ${isAdmin() ? `<p class="piccolo">Vuoi cambiare numero di filari, lunghezze o distanze? <button type="button" class="link pericolo-link" id="wAzzera">🗑️ Azzera tutto il lotto e riparti da zero</button></p>` : '<p class="muted piccolo">Per cambiare numero di filari, lunghezze o distanze bisogna azzerare il lotto: lo può fare solo l\'amministratore, chiedilo a lui.</p>'}`}
      <div class="wizard-barra" id="wBarra" aria-hidden="true">${Array.from({ length: totale }, () => '<span></span>').join('')}</div>
      ${passiW.map((x, k) => `<section class="wizard-passo ${k ? 'nascosto' : ''}" data-passo="${k}">
        <div class="wizard-num">Passo ${k + primo} di ${totale}</div>
        <h2>${x.t}</h2>${x.h}</section>`).join('')}
      <div class="riga-btn">
        <button class="btn secondario" type="button" id="wIndietro">← Indietro</button>
        <button class="btn" type="button" id="wAvanti">Avanti →</button>
        <button class="btn nascosto" type="submit" id="wFine">${nuovo ? '✓ Crea il mio orto' : '✓ Salva'}</button>
      </div>
    </form>${bloccoCambiaLotto(l)}`, { indietro: `#/lotto/${l.id}`, attivo: 'lotto' });
  attivaCambiaLotto(l);

  const leggi = () => ({
    n: Number(document.getElementById('nFilari')?.value) || 0, lung: Number(document.getElementById('lung')?.value) || 0,
    passo_cm: Number(valoreScelta('passo')), irrigazione: valoreScelta('irrigazione'), telo: valoreScelta('telo'),
    pacciamatura: valoreScelta('pacciamatura'), dove: valoreScelta('dove'),
    vena: valoreScelta('irrigazione') === 'tubo' || valoreScelta('venaLato') === 'nessuna' ? 'nessuna' : `${valoreScelta('venaLato') || 'cancello'}-${valoreScelta('venaInizio') || 'muro'}`,
  });
  // chi bagna a mano non vede i passi sul tubo a goccia
  const saltato = (k) => Boolean(passiW[k].soloGoccia) && valoreScelta('irrigazione') === 'tubo';
  const visibili = () => passiW.map((_, k) => k).filter((k) => !saltato(k));
  const aggVena = () => { const v = leggi(); document.getElementById('disVena').innerHTML = disegnoVena(v.vena, Math.min(10, v.n || Math.max(2, esistenti.filter((f) => f.meta === 'invernale').length) || 6));
    document.getElementById('venaInizioBox').classList.toggle('nascosto', v.vena === 'nessuna'); };
  const anteprima = () => {
    const v = leggi(); const box = document.getElementById('anteprima');
    if (esistenti.length) { box.classList.add('nascosto'); return; }
    box.textContent = v.n > 0 && v.lung > 0
      ? `Creo ${v.n * 2} filari da ${kg(v.lung)} m (${v.n} invernali verso il muro, ${v.n} estivi verso la rete)${v.irrigazione === 'tubo' ? ', da bagnare a mano.' : `, ognuno con ${numFori(v.lung, v.passo_cm)} fori ogni ${v.passo_cm} cm.`}`
      : 'Indica quanti filari e quanto sono lunghi.';
  };
  let aggNum = () => {};
  attivaScelte(() => { anteprima(); aggVena(); aggNum(); });
  aggVena();
  ['nFilari', 'lung'].forEach((i) => { const el = document.getElementById(i); if (el) el.oninput = anteprima; });
  anteprima();

  let passoW = 0;
  aggNum = () => { const vis = visibili(); const qui = vis.indexOf(passoW); const tot = vis.length + primo - 1;
    document.querySelectorAll('#wBarra span').forEach((x, k) => { x.classList.toggle('on', k <= qui + primo - 1); x.classList.toggle('nascosto', k >= tot); });
    const num = document.querySelector(`.wizard-passo[data-passo="${passoW}"] .wizard-num`); if (num) num.textContent = `Passo ${qui + primo} di ${tot}`; };
  const mostraPasso = () => {
    document.querySelectorAll('.wizard-passo').forEach((x) => x.classList.toggle('nascosto', Number(x.dataset.passo) !== passoW));
    aggNum();
    const ultimo = passoW === passiW.length - 1;
    document.getElementById('wIndietro').textContent = passoW === 0 ? '← Esci' : '← Indietro';
    document.getElementById('wAvanti').classList.toggle('nascosto', ultimo);
    document.getElementById('wFine').classList.toggle('nascosto', !ultimo);
    if (ultimo) {
      const v = leggi(); const dove = { tutto: 'tutto il lotto', estiva: 'solo metà estiva', invernale: 'solo metà invernale' }[v.dove];
      document.getElementById('riepilogo').innerHTML = [
        nuovo ? ['Filari', `${v.n} per metà, lunghi ${kg(v.lung)} m`, 'Quanti filari'] : null,
        ['Irrigazione', R.OPZIONI.irrigazione[v.irrigazione], 'Irrigazione'], v.irrigazione === 'tubo' ? null : ['Fori', `ogni ${v.passo_cm} cm`, 'Distanza tra i fori del gocciolatore'],
        v.irrigazione === 'tubo' ? null : ['Vena', v.vena === 'nessuna' ? 'non c\'è' : `${v.vena.startsWith('cancello') ? 'verso il cancello' : 'verso il fondo'}, ${v.vena.endsWith('meta') ? 'acqua da metà lotto, due vene' : 'acqua dal lato ' + v.vena.split('-')[1]}`, 'Dove passa la vena dell\'acqua'],
        ['Telo', R.OPZIONI.telo[v.telo], 'Telo pacciamante'], ['Pacciamatura', R.OPZIONI.pacciamatura[v.pacciamatura], 'Pacciamatura naturale'], ['Dove', dove, 'Pacciamatura naturale'],
      ].filter(Boolean).map(([a2, b2, t2]) => `<li><span class="muted">${a2}</span><strong>${esc(b2)}</strong><button type="button" class="link" data-vai="${passiW.findIndex((x) => x.t === t2)}">Modifica</button></li>`).join('');
      anteprima();
    }
    document.getElementById('form').scrollIntoView({ block: 'start' });
  };
  const avanti = () => {
    if (nuovo && passoW === 0) { const v = leggi(); if (!(v.n > 0 && v.lung > 0)) return toast('Indica quanti filari e quanto sono lunghi', 'errore'); }
    if (passoW < passiW.length - 1) { do { passoW++; } while (saltato(passoW)); mostraPasso(); }
  };
  document.getElementById('wAvanti').onclick = avanti;
  document.getElementById('wIndietro').onclick = () => { if (passoW > 0) { do { passoW--; } while (passoW > 0 && saltato(passoW)); mostraPasso(); } else vai(nuovo ? '#/' : `#/lotto/${l.id}`); };
  document.getElementById('riepilogo').onclick = (e) => { const b = e.target.closest('[data-vai]'); if (b) { passoW = Number(b.dataset.vai); mostraPasso(); } };
  document.getElementById('form').onkeydown = (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && passoW < passiW.length - 1) { e.preventDefault(); avanti(); }
  };
  mostraPasso();
  const wAz = document.getElementById('wAzzera'); if (wAz) wAz.onclick = () => azzeraLotto(l);

  document.getElementById('form').onsubmit = async (e) => {
    e.preventDefault();
    const v = leggi(); const btn = e.submitter; btn.disabled = true;
    const copre = (meta) => v.dove === 'tutto' || v.dove === meta;
    const r = await conErrore(async () => {
      const esitoVena = await db.configuraLotto(l.id, v);
      try { localStorage.setItem('orto-vena-' + l.id, v.vena);
        if (esitoVena && esitoVena.venaSalvata === false) localStorage.setItem('orto-vena-locale-' + l.id, '1'); else localStorage.removeItem('orto-vena-locale-' + l.id); } catch { /* pazienza */ }
      if (!esistenti.length) {
        const righe = [];
        for (const meta of ['invernale', 'estiva']) for (let i = 1; i <= v.n; i++) righe.push({
          lotto_id: l.id, nome: `${meta === 'invernale' ? 'Invernale' : 'Estiva'} ${i}`, meta, lunghezza_m: v.lung,
          ordine: (meta === 'invernale' ? 0 : v.n) + i, passo_cm: v.passo_cm, fori: numFori(v.lung, v.passo_cm),
          telo: copre(meta) ? v.telo : 'nessuno', pacciamatura: copre(meta) ? v.pacciamatura : 'nessuna',
        });
        await db.inserisciMolti('filari', righe);
      } else {
        await Promise.all(esistenti.map((f) => db.aggiorna('filari', f.id, {
          telo: copre(f.meta) ? v.telo : 'nessuno', pacciamatura: copre(f.meta) ? v.pacciamatura : 'nessuna',
          passo_cm: f.passo_cm || v.passo_cm, fori: f.fori || (f.lunghezza_m ? numFori(f.lunghezza_m, f.passo_cm || v.passo_cm) : null),
        })));
      }
      return true;
    });
    if (!r) { btn.disabled = false; return; }
    invalida(); toast('Lotto configurato ✓');
    if (!nuovo) return vai(`#/lotto/${l.id}`);
    // ultimo passo della guida: cosa fare adesso
    layout('Orto pronto', `
      <div class="card evidenza"><h2>🎉 ${esc(l.nome)} è pronto</h2>
        <p>Ho creato ${v.n * 2} filari: ${v.n} nella metà invernale (verso il muro) e ${v.n} nella metà estiva (verso la rete).</p>
        <p><strong>Adesso dimmi cosa vuoi piantare:</strong> metti la spunta sugli ortaggi e il piano lo preparo io. Poi lo puoi cambiare a mano.</p>
        <button class="btn grande" data-go="#/scegli/${l.id}?meta=invernale">❄️ Scegli gli ortaggi della metà invernale</button>
        <button class="btn grande" data-go="#/scegli/${l.id}?meta=estiva">☀️ Scegli gli ortaggi della metà estiva</button>
        <button class="btn grande secondario" data-go="#/piano/${l.id}?meta=${metaCorrente()}">✏️ Preferisco disporre tutto a mano</button>
        <button class="btn grande secondario" data-go="#/lotto/${l.id}">Lo faccio dopo: vai al lotto</button>
        <button class="btn grande secondario" data-go="#/configura/${l.id}">← Torna alla configurazione e modifica</button>
        <p class="muted piccolo">Irrigazione, vena, telo e pacciamatura si possono cambiare quando vuoi. I filari si modificano uno per uno dalla pagina del lotto.</p>
      </div>`, { attivo: 'lotto' });
  };
}

// ---------------------------------------------------------------------
// DISEGNO DEL FILARE: cosa c'è in ogni foro del gocciolatore
// ---------------------------------------------------------------------
const TINTE = { pomodoro: 4, peperone: 48, melanzana: 280, patata: 30, zucchina: 135, cetriolo: 160, melone: 28, anguria: 345, zucca: 22,
  fagiolino: 175, fagiolo: 12, fava: 95, pisello: 115, aglio: 260, cipolla: 310, porro: 120, scalogno: 335, lattuga: 105, catalogna: 150, radicchio: 330, bietola: 190,
  spinacio: 145, rucola: 80, ravanello: 350, carota: 20, finocchio: 165, cavolfiore: 55, broccolo: 125, cavolo: 205, cime_di_rapa: 70,
  sedano: 90, mais: 45, basilico: 110, prezzemolo: 130, carciofo: 240, fragola: 355, asparago: 100, olivo: 75, sovescio: 60 };
const tinta = (specie) => { if (TINTE[specie] != null) return TINTE[specie]; let h = 0; for (const ch of String(specie)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
const foriDi = (f) => f.fori || (f.lunghezza_m ? numFori(f.lunghezza_m, f.passo_cm || CONFIG.passoCm || 50) : 0);

function miniFori(f, colture) {
  const n = foriDi(f); if (!n) return '';
  const mappa = {}; colture.forEach((c) => (c.fori || []).forEach((i) => { mappa[i] = c; }));
  let html = '';
  for (let i = 1; i <= n; i++) html += mappa[i] ? `<i class="${inProgramma(mappa[i]) ? 'prog' : ''}" style="--c:hsl(${tinta(mappa[i].specie)} 55% 45%)"></i>` : '<i></i>';
  return `<div class="mini-fori" aria-hidden="true">${html}</div>`;
}

function viewDisegno(id, q) {
  const f = S.dati.filari.find((x) => String(x.id) === String(id));
  if (!f) return vai('#/lotto');
  const n = foriDi(f); const passo = f.passo_cm || CONFIG.passoCm || 50;
  if (!n) return layout(f.nome, `<div class="card vuoto">Per disegnare i fori indica la lunghezza del filare.</div>
    <button class="btn grande" data-go="#/filare/${f.id}">Modifica filare</button>`, { indietro: `#/lotto/${f.lotto_id}`, attivo: 'lotto' });
  const attive = S.dati.colture.filter((c) => c.filare_id === f.id && c.stato !== 'finita');
  const mappa = new Array(n + 1).fill(null);
  attive.forEach((c) => (c.fori || []).forEach((i) => { if (i >= 1 && i <= n) mappa[i] = c.id; }));
  let pennello = q.get('coltura') ? Number(q.get('coltura')) : (attive[0]?.id ?? null); // 0 = gomma
  if (pennello && !attive.some((c) => c.id === pennello)) pennello = attive[0]?.id ?? null;
  let ogni = 1; let cambiato = false;
  const colt = (cid) => attive.find((c) => c.id === cid);
  const sugg = R.suggerimentiFilare({ filare: f, filari: S.dati.filari, colture: S.dati.colture, oggi: oggi() });

  layout(f.nome, `
    <div class="card">
      <p class="muted piccolo">${n} fori ogni ${passo} cm · ${f.meta === 'invernale' ? 'metà invernale' : f.meta === 'estiva' ? 'metà estiva' : ''}
        ${f.telo && f.telo !== 'nessuno' ? ' · ' + esc(R.OPZIONI.telo[f.telo] || f.telo) : ''}${f.pacciamatura && f.pacciamatura !== 'nessuna' ? ' · ' + esc(R.OPZIONI.pacciamatura[f.pacciamatura] || f.pacciamatura) : ''}</p>
      <div class="etichetta">1 · Scegli cosa mettere</div>
      <div class="scelte dove" id="tavolozza"></div>
      ${sugg.length ? `<div class="etichetta">⭐ Consigliate per questo filare</div>
        <div class="sugg">${sugg.map((x) => { const i = R.infoColtura(x.specie);
          return `<button type="button" class="sugg-btn" data-go="#/coltura/nuova?filare=${f.id}&specie=${x.specie}">${i.icona} <strong>${esc(i.nome)}</strong><small>${esc(x.motivo)}</small></button>`; }).join('')}</div>` : ''}
      <button type="button" class="btn secondario piccolo-btn" data-go="#/coltura/nuova?filare=${f.id}">＋ Altra coltura</button>
    </div>
    <div class="card">
      <div class="etichetta">2 · Tocca i fori</div>
      <p class="muted piccolo">Il foro 1 è all'inizio del filare, dal lato del tubo principale.</p>
      <div class="fori" id="fori"></div>
      <div id="riempi"></div>
    </div>
    <button class="btn grande" id="salva">Salva il disegno</button>`, { indietro: `#/lotto/${f.lotto_id}`, attivo: 'lotto' });

  const disegna = () => {
    const conta = {}; mappa.forEach((cid) => { if (cid) conta[cid] = (conta[cid] || 0) + 1; });
    document.getElementById('tavolozza').innerHTML = (attive.length ? attive.map((c) =>
      `<button type="button" data-pen="${c.id}" class="${pennello === c.id ? 'on' : ''}" style="border-left:8px solid hsl(${tinta(c.specie)} 55% 45%)">${inProgramma(c) ? '📅 ' : ''}${etichetta(c)} <span class="badge">${conta[c.id] || 0}</span></button>`).join('')
      : '<p class="muted piccolo">Nessuna coltura in questo filare: aggiungine una dai consigli qui sotto.</p>') +
      (attive.length ? `<button type="button" data-pen="0" class="${pennello === 0 ? 'on' : ''}">🧽 Svuota foro</button>` : '');
    let h = '';
    for (let i = 1; i <= n; i++) {
      const c = colt(mappa[i]);
      h += `<button type="button" class="foro ${c ? 'pieno' : ''} ${c && inProgramma(c) ? 'prog' : ''}" data-n="${i}" ${c ? `style="border-color:hsl(${tinta(c.specie)} 55% 45%)"` : ''}
        aria-label="Foro ${i}${c ? ': ' + esc(R.infoColtura(c.specie).nome) : ' vuoto'}"><span>${c ? R.infoColtura(c.specie).icona : ''}</span><small>${i}</small></button>`;
    }
    document.getElementById('fori').innerHTML = h;
    const c = colt(pennello);
    const liberi = mappa.slice(1).filter((x) => !x).length;
    document.getElementById('riempi').innerHTML = c && liberi ? `
      <div class="riempi"><span>Riempi i ${liberi} fori liberi con ${esc(R.infoColtura(c.specie).nome.toLowerCase())}: 1 pianta ogni</span>
        <button type="button" class="passo-btn" data-ogni="-1" aria-label="Meno">−</button><strong>${ogni} ${ogni === 1 ? 'foro' : 'fori'}</strong>
        <button type="button" class="passo-btn" data-ogni="1" aria-label="Più">＋</button>
        <button type="button" class="btn piccolo-btn" id="btnRiempi">Riempi</button></div>
      <p class="muted piccolo">${consiglioDistanza(c.specie, passo)}</p>` : '';
    document.querySelectorAll('[data-pen]').forEach((b) => (b.onclick = () => {
      pennello = Number(b.dataset.pen); const cc = colt(pennello); if (cc) ogni = R.foriOgni(cc.specie, passo); disegna();
    }));
    document.querySelectorAll('.foro').forEach((b) => (b.onclick = () => {
      const i = Number(b.dataset.n);
      if (pennello === null) { toast('Scegli prima una coltura', 'errore'); return; }
      mappa[i] = pennello === 0 || mappa[i] === pennello ? null : pennello; cambiato = true; disegna();
    }));
    document.querySelectorAll('[data-ogni]').forEach((b) => (b.onclick = () => { ogni = Math.max(1, Math.min(10, ogni + Number(b.dataset.ogni))); disegna(); }));
    const br = document.getElementById('btnRiempi');
    if (br) br.onclick = () => { let k = 0; for (let i = 1; i <= n; i++) if (!mappa[i]) { if (k % ogni === 0) mappa[i] = pennello; k++; } cambiato = true; disegna(); };
  };
  if (colt(pennello)) ogni = R.foriOgni(colt(pennello).specie, passo);
  disegna();

  document.getElementById('salva').onclick = async (e) => {
    e.target.disabled = true;
    const r = await conErrore(async () => {
      for (const c of attive) {
        const nuovi = []; for (let i = 1; i <= n; i++) if (mappa[i] === c.id) nuovi.push(i);
        if (JSON.stringify(nuovi) !== JSON.stringify(c.fori || [])) await db.aggiorna('colture', c.id, { fori: nuovi, quantita: nuovi.length || c.quantita || null });
      }
      return true;
    });
    if (r) { invalida(); toast(cambiato ? 'Disegno salvato ✓' : 'Nessuna modifica'); vai(`#/lotto/${f.lotto_id}`); } else e.target.disabled = false;
  };
}

function consiglioDistanza(specie, passo) {
  const d = R.DISTANZE[specie]; if (!d) return '';
  const ogni = R.foriOgni(specie, passo); const per = R.piantePerForo(specie, passo);
  return `Distanza consigliata sulla fila: ${d} cm → ${ogni > 1 ? `1 pianta ogni ${ogni} fori` : per > 1 ? `in ogni foro, circa ${per} piante o semi attorno al gocciolatore` : 'una pianta in ogni foro'}.`;
}

// ---------------------------------------------------------------------
// SCHEDA INFORMATIVA DI UNA COLTURA (il pulsante "i")
// ---------------------------------------------------------------------
const posFilare = (f) => { // 0 = filare più vicino al muro, 1 = più vicino alla rete, nella sua metà
  const st = S.dati.filari.filter((x) => x.lotto_id === f.lotto_id && (x.meta || '') === (f.meta || '')).sort((x, y) => (x.ordine - y.ordine) || (x.id - y.id));
  return st.length > 1 ? st.findIndex((x) => x.id === f.id) / (st.length - 1) : 0.5;
};
const barraZona = (z) => `<div class="zona-barra"><span class="zb-muro">muro</span><div class="zb-pista"><i style="left:${z.da * 100}%;width:${(z.a - z.da) * 100}%"></i></div><span class="zb-rete">rete</span></div>`;

function blocchiColtura(specie, { tipo, filare } = {}) {
  const info = R.COLTURE[specie]; if (!info) return '';
  const tipi = R.tipiPer(specie);
  const z = R.zonaConsigliata(specie, filare?.meta);
  const passo = filare?.passo_cm || CONFIG.passoCm || 50;
  const t0 = tipo || R.tipoPredefinito(specie);
  const dataUtile = R.prossimaData(specie, t0, oggi());
  const m = dataUtile <= oggi() ? R.meteoPerImpianto(specie, t0, S.meteo, oggi()) : null;
  const lavori = [...new Map(info.regole.map((x) => [x.tipo + x.testo, x])).values()];
  return `
    <h3>📅 Quando si mette</h3>
    ${tipi.map((t) => { const ii = R.infoImpianto(specie, t);
      return `<div class="tipo-info ${t === tipo ? 'on' : ''}"><strong>${R.TIPI_IMPIANTO[t].icona} ${esc(R.etichettaTipo(specie, t))}</strong><p>${esc(ii.quando)}</p>
        ${ii.note.map((n) => `<p class="piccolo muted">• ${esc(n)}</p>`).join('')}</div>`; }).join('')}
    ${info.raccolta.length ? `<p class="piccolo">🧺 Raccolta ${esc(R.periodo(info.raccolta))}, a ${info.giorni[0]}–${info.giorni[1]} giorni dall'impianto.</p>` : ''}
    <h3>📍 Dove metterla (sole e vento)</h3>
    <p>Metà <strong>${z.parte}</strong> del lotto${z.parte === 'estiva' ? ', verso la rete' : ', verso il muro'}. ${esc(z.motivo)}</p>
    ${z.ovunque ? '' : barraZona(z)}
    ${filare && !z.ovunque ? `<p class="${R.inZona(specie, filare.meta, posFilare(filare)) && filare.meta === z.parte ? 'consiglio' : 'avviso'}">${R.inZona(specie, filare.meta, posFilare(filare)) && filare.meta === z.parte
      ? `✓ ${esc(filare.nome)} è nella posizione consigliata.` : `${esc(filare.nome)} non è nella posizione consigliata: va bene lo stesso, ma tieni conto di sole e ombra.`}</p>` : ''}
    <p class="piccolo muted">${esc(z.vento)}</p>
    <h3>📏 Distanze</h3>
    <p>${esc(consiglioDistanza(specie, passo) || 'A piacere.')}</p>
    <h3>🌦️ Il meteo di questi giorni</h3>
    ${dataUtile > oggi() ? `<p>Adesso è fuori periodo: si mette dal <strong>${fData(dataUtile)}</strong>.</p>`
      : m ? `<p class="meteo-esito l${m.livello}"><strong>${['✓', '⚠️', '✋'][m.livello]} ${esc(m.sintesi)}</strong></p>${m.motivi.map((x) => `<p class="piccolo">• ${esc(x)}</p>`).join('')}`
        : '<p class="muted piccolo">Meteo non disponibile in questo momento.</p>'}
    ${lavori.length ? `<h3>🧰 Lavori che ti ricorderò</h3>${lavori.map((x) => `<p class="piccolo">${R.TIPI_ATTIVITA[x.tipo].icona} ${esc(x.testo)}</p>`).join('')}` : ''}
    ${info.rame ? '<p class="piccolo">🛡️ Sensibile alla peronospora: ti avviso per l\'acqua ramata prima e dopo le piogge.</p>' : ''}
    ${info.consigli.length ? `<h3>💡 Consigli</h3>${info.consigli.map((x) => `<p class="piccolo">${esc(x)}</p>`).join('')}` : ''}`;
}

function schedaColtura(specie, opzioni = {}) {
  const info = R.infoColtura(specie);
  if (!S.meteo) meteoMio().then((m) => { S.meteo = m; });
  const d = document.createElement('div');
  d.className = 'velo sopra';
  d.innerHTML = `<div class="card dialogo alto scheda-coltura" role="dialog" aria-modal="true">
    <div class="riga-tit"><h2 class="con-img">${immagine(specie, 'img-coltura media') || info.icona} ${esc(info.nome)}</h2><button type="button" class="icona-btn piccolo" data-chiudi aria-label="Chiudi">✕</button></div>
    <p class="muted piccolo">${esc(R.FAMIGLIE[info.famiglia]?.nome || '')}</p>
    ${blocchiColtura(specie, opzioni) || '<p class="muted">Per questa coltura non ho informazioni: segui le indicazioni della bustina o del vivaio.</p>'}
    ${G.GUIDA[specie] ? `<button type="button" class="btn grande" data-chiudi data-go="#/guida/${specie}">📖 Guida: piantare, legare, tagliare</button>` : ''}
    <button type="button" class="btn secondario grande" data-chiudi>Chiudi</button></div>`;
  d.onclick = (e) => { if (e.target === d || e.target.closest('[data-chiudi]')) d.remove(); };
  document.body.appendChild(d);
}
// ---------- "Serve aiuto?": come si pianta, un passo per schermata ----------
function bottoneAiuto(specie, testo = '🙋 Serve aiuto? Ti spiego come si pianta', varieta = '') {
  return haAiuto(specie) ? `<button type="button" class="btn grande aiuto" data-aiuto="${specie}" data-varieta="${esc(varieta)}">${testo}</button>` : '';
}
function apriAiuto(specie, varietaScritta = '') {
  const info = R.infoColtura(specie); const tipi = V.tipiDi(specie);
  let tipoV = V.riconosci(specie, varietaScritta);
  let passi = passiImpianto(specie, CONFIG.passoCm, tipoV);
  if (!passi) return toast('Per questa coltura non ho ancora la spiegazione', 'errore');
  let k = 0; let scelta = tipi.length > 1 && !tipoV; // prima schermata: che tipo è?
  const d = document.createElement('div');
  d.className = 'velo sopra';
  const disegna = () => {
    if (scelta) {
      d.innerHTML = `<div class="card dialogo alto aiuto-passo" role="dialog" aria-modal="true">
        <div class="riga-tit"><h2 class="con-img">${immagine(specie, 'img-coltura media')} Come si pianta: ${esc(info.nome.toLowerCase())}</h2>
          <button type="button" class="icona-btn piccolo" data-chiudi aria-label="Chiudi">✕</button></div>
        <h2>🏷️ Che tipo pianti?</h2>
        <p class="muted piccolo">Il procedimento cambia secondo il tipo: scegli quello che hai (lo trovi sul cartellino o sulla bustina).</p>
        <div class="scelte-tipo">${tipi.map((t) => `<button type="button" class="card" data-tipo-v="${t.id}"><strong>${esc(t.nome)}</strong><small>${esc(t.esempi.join(', '))}</small></button>`).join('')}
          <button type="button" class="card" data-tipo-v=""><strong>Non lo so</strong><small>Ti do le indicazioni generali</small></button></div></div>`;
      return;
    }
    const x = passi[k]; const ultimo = k === passi.length - 1;
    d.innerHTML = `<div class="card dialogo alto aiuto-passo" role="dialog" aria-modal="true">
      <div class="riga-tit"><h2 class="con-img">${immagine(specie, 'img-coltura media')} Come si pianta: ${esc(info.nome.toLowerCase())}</h2>
        <button type="button" class="icona-btn piccolo" data-chiudi aria-label="Chiudi">✕</button></div>
      <div class="wizard-barra">${passi.map((_, i) => `<span class="${i <= k ? 'on' : ''}"></span>`).join('')}</div>
      <div class="wizard-num">Passo ${k + 1} di ${passi.length}</div>
      <h2>${x.icona} ${esc(x.titolo)}</h2>
      ${x.disegno || ''}
      <ol class="elenco passi">${x.lista.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>
      ${x.nota ? `<p class="muted piccolo">${esc(x.nota)}</p>` : ''}
      ${x.video ? `<p><a class="btn secondario piccolo-btn" href="${linkVideo(x.video)}" target="_blank" rel="noopener">▶️ Guarda un video su YouTube</a></p>` : ''}
      <div class="riga-btn">
        ${k ? '<button type="button" class="btn secondario" data-passo="-1">← Indietro</button>' : ''}
        ${ultimo ? '<button type="button" class="btn" data-chiudi>✓ Ho capito</button>' : '<button type="button" class="btn" data-passo="1">Avanti →</button>'}
      </div>
      ${ultimo ? `<button type="button" class="btn secondario grande" data-chiudi data-go="#/guida/${specie}">📖 Sostegni, tagli e problemi</button>` : ''}
    </div>`;
  };
  d.onclick = (e) => {
    const tv = e.target.closest('[data-tipo-v]');
    if (tv) { tipoV = V.tipo(specie, tv.dataset.tipoV); passi = passiImpianto(specie, CONFIG.passoCm, tipoV); scelta = false; k = 0; disegna(); return; }
    const p = e.target.closest('[data-passo]');
    if (p) { k = Math.max(0, Math.min(passi.length - 1, k + Number(p.dataset.passo))); disegna(); d.querySelector('.dialogo').scrollTop = 0; return; }
    if (e.target === d || e.target.closest('[data-chiudi]')) d.remove();
  };
  disegna();
  document.body.appendChild(d);
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-aiuto]');
  if (!el) return;
  e.preventDefault();
  apriAiuto(el.dataset.aiuto, el.dataset.varieta || '');
});

// qualsiasi elemento con data-info="specie" apre la scheda
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-info]');
  if (!el) return;
  e.preventDefault(); e.stopPropagation();
  const f = el.dataset.filare ? S.dati?.filari.find((x) => String(x.id) === el.dataset.filare) : null;
  schedaColtura(el.dataset.info, { filare: f, tipo: el.dataset.tipo || undefined });
}, true);
const bottoneInfo = (specie, { filare, tipo, testo = '' } = {}) => (R.COLTURE[specie]
  ? `<button type="button" class="info-btn ${testo ? 'lungo' : ''}" data-info="${specie}" ${filare ? `data-filare="${filare.id}"` : ''} ${tipo ? `data-tipo="${tipo}"` : ''} aria-label="Informazioni su ${esc(R.COLTURE[specie].nome)}">i${testo ? ' <span>' + esc(testo) + '</span>' : ''}</button>` : '');

// ---------------------------------------------------------------------
// IL SOLE SUL TERRENO: come si muovono luce e ombre durante il giorno
// ---------------------------------------------------------------------
const ROTAZIONE_MAPPA = 38; // il lato lungo, dal cancello al fondo, punta a 38° da nord (misure GPS del piano)
function scafo(punti) { // contorno convesso
  const p = punti.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const giu = []; for (const q of p) { while (giu.length >= 2 && cr(giu[giu.length - 2], giu[giu.length - 1], q) <= 0) giu.pop(); giu.push(q); }
  const su = []; for (const q of p.slice().reverse()) { while (su.length >= 2 && cr(su[su.length - 2], su[su.length - 1], q) <= 0) su.pop(); su.push(q); }
  return giu.slice(0, -1).concat(su.slice(0, -1));
}
function stratoSole(iso, minuti) {
  const L = 93; const { az, alt } = Sole.posizioneSole(iso, minuti, CONFIG.latitudine, CONFIG.longitudine);
  const { alba, tramonto } = Sole.albaTramonto(iso, CONFIG.latitudine, CONFIG.longitudine);
  const versoSole = (azimut) => { const t = (azimut - ROTAZIONE_MAPPA) * Math.PI / 180; return [Math.sin(t), -Math.cos(t)]; };
  const punto = (azimut) => { const [x, y] = versoSole(azimut); return [15.5 + 19.5 * x, 46.5 + 50 * y]; };
  let percorso = '';
  for (let m = alba; m <= tramonto; m += 15) { const p = Sole.posizioneSole(iso, m, CONFIG.latitudine, CONFIG.longitudine); const [x, y] = punto(p.az); percorso += `${percorso ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }
  const [ax, ay] = punto(Sole.posizioneSole(iso, alba, CONFIG.latitudine, CONFIG.longitudine).az);
  const [tx, ty] = punto(Sole.posizioneSole(iso, tramonto, CONFIG.latitudine, CONFIG.longitudine).az);
  const comune = `<path d="${percorso}" class="s-percorso"/>
    <text x="${Math.max(-3, Math.min(35, ax))}" y="${ay + (ay > 46 ? 3 : -1.5)}" class="s-ora">alba ${Sole.ora(alba)}</text>
    <text x="${Math.max(-3, Math.min(35, tx))}" y="${ty + (ty > 46 ? 3 : -1.5)}" class="s-ora">tramonto ${Sole.ora(tramonto)}</text>`;
  if (alt <= 0) return { svg: `<rect x="-7" y="-6" width="46" height="108" class="s-notte"/>${comune}`, az, alt, ombraMuro: 0, alba, tramonto };
  const [sx, sy] = versoSole(az);
  const lung = (h) => Math.min(120, h / Math.tan(alt * Math.PI / 180));
  const ombra = (x0, y0, x1, y1, h) => { const l = lung(h); const dx = -sx * l; const dy = -sy * l;
    const pts = scafo([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0 + dx, y0 + dy], [x1 + dx, y0 + dy], [x1 + dx, y1 + dy], [x0 + dx, y1 + dy]]);
    return `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" class="s-ombra"/>`; };
  const hAlberi = CONFIG.altezzaAlberiM || 8;
  const [px, py] = punto(az);
  const svg = `<defs><clipPath id="s-taglio"><rect x="0" y="0" width="31" height="${L}" rx="1.2"/></clipPath></defs>
    <g clip-path="url(#s-taglio)">${ombra(-4.6, 0, -0.8, L, hAlberi)}${ombra(0.9, L - 21, 7.1, L - 13, 3)}</g>
    ${comune}
    <line x1="${px}" y1="${py}" x2="${px - sx * 9}" y2="${py - sy * 9}" class="s-raggio"/>
    <circle cx="${px}" cy="${py}" r="3.4" class="s-alone"/><circle cx="${px}" cy="${py}" r="2.2" class="s-sole"/>`;
  return { svg, az, alt, ombraMuro: Math.max(0, -sx * lung(hAlberi) - 0.8), alba, tramonto };
}

// Frecce del vento sul terreno. dir = da dove viene (gradi da nord), v = km/h
function stratoVento(vento) {
  if (!vento || vento.dir == null) return '';
  const t = (vento.dir + 180 - ROTAZIONE_MAPPA) * Math.PI / 180; const dx = Math.sin(t); const dy = -Math.cos(t);
  const lung = Math.max(2.5, Math.min(9, 2 + vento.v / 5)); const forza = vento.raff >= 50 ? 'forte' : vento.v >= 20 ? 'medio' : 'debole';
  let svg = '';
  for (const x of [6.5, 15.5, 24.5]) for (let y = 9; y <= 87; y += 13) {
    const x1 = x - dx * lung / 2; const y1 = y - dy * lung / 2; const x2 = x + dx * lung / 2; const y2 = y + dy * lung / 2;
    const ax = -dx * 1.5; const ay = -dy * 1.5; // punta
    svg += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>
      <path d="M${(x2 + ax - dy * 0.9).toFixed(1)} ${(y2 + ay + dx * 0.9).toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} L${(x2 + ax + dy * 0.9).toFixed(1)} ${(y2 + ay - dx * 0.9).toFixed(1)}"/>`;
  }
  return `<g class="v-frecce ${forza}">${svg}</g>`;
}
function testoVento(vento, previsione) {
  if (!vento || vento.dir == null) return '';
  const lungoFile = Math.abs(Math.cos((vento.dir - ROTAZIONE_MAPPA) * Math.PI / 180)) > 0.8; // le file sono parallele al muro
  const verso = Math.cos((vento.dir + 180 - ROTAZIONE_MAPPA) * Math.PI / 180) > 0 ? 'dal cancello verso il fondo' : 'dal fondo verso il cancello';
  return `💨 <strong>Vento da ${esc(R.nomeVento(vento.dir))}</strong>, ${Math.round(vento.v)} km/h${vento.raff ? `, raffiche a ${Math.round(vento.raff)}` : ''}. ` +
    (lungoFile ? `Corre lungo le file, ${verso}: la prima pianta di ogni fila da quel lato è la più esposta.` : 'Arriva di traverso alle file: tutori e teli lavorano di più, controlla le legature.') +
    (vento.raff >= 50 ? ' <strong>Vento forte:</strong> controlla tutori, picchetti del telo e frangivento.' : '') +
    (previsione ? '' : ' <span class="muted">Per questo giorno non c\'è una previsione: è il vento dominante della zona.</span>');
}

// Grafico dell'altezza del sole durante il giorno (inclinazione), con inverno ed estate a confronto
function profiloSole(iso, minuti) {
  const lat = CONFIG.latitudine; const lon = CONFIG.longitudine;
  const W = 100; const H = 46; const x0 = 8; const x1 = 97; const yBase = 38; const scalaY = 32 / 75; // 75° = cima del grafico
  const X = (m) => x0 + ((m - 240) / (1320 - 240)) * (x1 - x0); // dalle 4 alle 22
  const Yg = (alt) => yBase - Math.max(0, alt) * scalaY;
  const curva = (giorno) => { const at = Sole.albaTramonto(giorno, lat, lon); let d = '';
    for (let m = at.alba; m <= at.tramonto; m += 10) d += `${d ? 'L' : 'M'}${X(m).toFixed(1)} ${Yg(Sole.posizioneSole(giorno, m, lat, lon).alt).toFixed(1)}`;
    return { d, at, max: Sole.posizioneSole(giorno, at.mezzogiorno, lat, lon).alt }; };
  const anno = iso.slice(0, 4);
  const inv = curva(`${anno}-12-21`); const est = curva(`${anno}-06-21`); const og = curva(iso);
  const p = Sole.posizioneSole(iso, minuti, lat, lon);
  const ore = [6, 9, 12, 15, 18, 21];
  return `<svg viewBox="0 0 ${W} ${H}" class="profilo" role="img" aria-label="Altezza del sole durante il giorno">
    ${[0, 30, 60].map((g) => `<line x1="${x0}" y1="${Yg(g)}" x2="${x1}" y2="${Yg(g)}" class="pr-griglia"/><text x="${x0 - 1}" y="${Yg(g) + 0.9}" class="pr-asse dx">${g}°</text>`).join('')}
    ${ore.map((h) => `<text x="${X(h * 60)}" y="${yBase + 4}" class="pr-asse">${h}</text>`).join('')}
    <path d="${est.d}" class="pr-rif"/><text x="${X(est.at.mezzogiorno)}" y="${Yg(est.max) - 1}" class="pr-nota">21 giugno · ${est.max.toFixed(0)}°</text>
    <path d="${inv.d}" class="pr-rif"/><text x="${X(inv.at.mezzogiorno)}" y="${Yg(inv.max) + 3.2}" class="pr-nota">21 dicembre · ${inv.max.toFixed(0)}°</text>
    <path d="${og.d}" class="pr-oggi"/>
    <line x1="${x0}" y1="${yBase}" x2="${x1}" y2="${yBase}" class="pr-orizzonte"/>
    ${p.alt > 0 ? `<line x1="${X(minuti)}" y1="${yBase}" x2="${X(minuti)}" y2="${Yg(p.alt)}" class="pr-filo"/><circle cx="${X(minuti)}" cy="${Yg(p.alt)}" r="1.9" class="s-sole"/>
      <text x="${Math.min(x1 - 6, Math.max(x0 + 6, X(minuti)))}" y="${Yg(p.alt) - 2.6}" class="pr-valore">${p.alt.toFixed(0)}°</text>` : ''}
    <text x="${(x0 + x1) / 2}" y="${H - 0.6}" class="pr-asse">ora del giorno</text>
  </svg>`;
}

// Scena grafica: il cielo visto guardando verso sud, con il sole che si muove da est a ovest
function scenaSole(iso, minuti) {
  const lat = CONFIG.latitudine; const lon = CONFIG.longitudine;
  const W = 320; const H = 190; const yO = 138; // yO = orizzonte
  const X = (az) => 14 + ((Math.max(45, Math.min(315, az)) - 45) / 270) * (W - 28);
  const Y = (alt) => yO - (Math.max(-12, alt) / 75) * (yO - 16);
  const p = Sole.posizioneSole(iso, minuti, lat, lon); const at = Sole.albaTramonto(iso, lat, lon);
  const mix = (c1, c2, t) => { const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const a1 = h(c1); const a2 = h(c2);
    return '#' + a1.map((v, i) => Math.round(v + (a2[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, '0')).join(''); };
  // colori del cielo secondo l'altezza del sole
  let alto; let basso;
  if (p.alt <= -8) { alto = '#0a1633'; basso = '#1b2a55'; }
  else if (p.alt <= 0) { const t = (p.alt + 8) / 8; alto = mix('#0a1633', '#3b4f8f', t); basso = mix('#1b2a55', '#f2925a', t); }
  else if (p.alt <= 12) { const t = p.alt / 12; alto = mix('#3b4f8f', '#3f9be6', t); basso = mix('#f2925a', '#cfe9fb', t); }
  else { alto = '#3f9be6'; basso = '#cfe9fb'; }
  const notte = p.alt <= -4; const luce = Math.max(0, Math.min(1, (p.alt + 4) / 14)); // 0 = buio, 1 = pieno giorno
  const arco = (giorno, passo = 10) => { const a = Sole.albaTramonto(giorno, lat, lon); let d = '';
    for (let m = a.alba; m <= a.tramonto; m += passo) { const q = Sole.posizioneSole(giorno, m, lat, lon); d += `${d ? 'L' : 'M'}${X(q.az).toFixed(1)} ${Y(q.alt).toFixed(1)}`; }
    return d; };
  const anno = iso.slice(0, 4);
  const tacche = []; for (let h = Math.ceil(at.alba / 60); h * 60 <= at.tramonto; h++) { if (h % 2) continue; const q = Sole.posizioneSole(iso, h * 60, lat, lon);
    tacche.push(`<circle cx="${X(q.az).toFixed(1)}" cy="${Y(q.alt).toFixed(1)}" r="1.8" fill="#fff" opacity=".9"/><text x="${X(q.az).toFixed(1)}" y="${(Y(q.alt) - 5).toFixed(1)}" class="sc-ora">${h}</text>`); }
  const sx = X(p.az); const sy = Y(p.alt);
  const stelle = notte ? [[30, 22], [70, 40], [110, 18], [150, 34], [196, 20], [236, 44], [280, 26], [52, 64], [262, 70], [176, 60], [300, 54], [96, 78]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 0.9 : 1.4}" fill="#fff" opacity="${0.5 + (i % 4) * 0.12}"/>`).join('')
    + '<circle cx="258" cy="36" r="9" fill="#f4f1dc"/><circle cx="254" cy="33" r="8.4" fill="' + alto + '"/>' : '';
  // palo di 2 m con la sua ombra (in scala: 1 m = 9 px), ombra dalla parte opposta al sole
  const paloX = 160; const mPx = 9; const lOmbra = p.alt > 1.5 ? Math.min(13, 2 / Math.tan(p.alt * Math.PI / 180)) : 0;
  const verso = sx < paloX ? 1 : -1;
  const terra1 = mix('#1f3a22', '#5aa24a', luce); const terra2 = mix('#162a18', '#3f7d35', luce);
  return `<svg viewBox="0 0 ${W} ${H}" class="scena-sole" role="img" aria-label="Posizione del sole nel cielo">
    <defs>
      <linearGradient id="sc-cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${alto}"/><stop offset="1" stop-color="${basso}"/></linearGradient>
      <radialGradient id="sc-alone"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset=".45" stop-color="#ffd24a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd24a" stop-opacity="0"/></radialGradient>
      <linearGradient id="sc-terra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${terra1}"/><stop offset="1" stop-color="${terra2}"/></linearGradient>
      <clipPath id="sc-taglio"><rect x="0" y="0" width="${W}" height="${yO}"/></clipPath>
    </defs>
    <rect x="0" y="0" width="${W}" height="${H}" rx="14" fill="url(#sc-cielo)"/>
    ${stelle}
    <g clip-path="url(#sc-taglio)">
      <path d="${arco(`${anno}-06-21`)}" class="sc-rif"/><path d="${arco(`${anno}-12-21`)}" class="sc-rif"/>
      <path d="${arco(iso, 5)}" class="sc-arco"/>
      ${tacche.join('')}
      <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="26" fill="url(#sc-alone)"/>
      <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="9.5" fill="${p.alt < 8 ? '#ffb347' : '#ffe066'}" stroke="#fff" stroke-width="1.5"/>
    </g>
    <text x="${X(180).toFixed(1)}" y="${(Y(Sole.posizioneSole(`${anno}-06-21`, Sole.albaTramonto(`${anno}-06-21`, lat, lon).mezzogiorno, lat, lon).alt) - 4).toFixed(1)}" class="sc-nota">estate</text>
    <text x="${X(180).toFixed(1)}" y="${(Y(Sole.posizioneSole(`${anno}-12-21`, Sole.albaTramonto(`${anno}-12-21`, lat, lon).mezzogiorno, lat, lon).alt) + 9).toFixed(1)}" class="sc-nota">inverno</text>
    <path d="M0 ${yO} L${W} ${yO} L${W} ${H - 14} Q${W} ${H} ${W - 14} ${H} L14 ${H} Q0 ${H} 0 ${H - 14} Z" fill="url(#sc-terra)"/>
    ${[40, 62, 84, 236, 258, 280].map((x, i) => `<path d="M${x} ${yO + 2} C${x - 9} ${yO - 6} ${x - 7} ${yO - 20} ${x} ${yO - 22 - (i % 2) * 4} C${x + 7} ${yO - 20} ${x + 9} ${yO - 6} ${x} ${yO + 2} Z" fill="${mix('#0f2414', '#2f6b34', luce)}"/>`).join('')}
    <path d="M118 ${yO + 1} L118 ${yO - 12} L128 ${yO - 19} L138 ${yO - 12} L138 ${yO + 1} Z" fill="${mix('#3a2418', '#b5653a', luce)}"/>
    ${lOmbra ? `<path d="M${paloX} ${yO + 9} L${(paloX + verso * lOmbra * mPx).toFixed(1)} ${yO + 13} L${(paloX + verso * lOmbra * mPx).toFixed(1)} ${yO + 17} L${paloX} ${yO + 12} Z" fill="#000" opacity=".32"/>` : ''}
    <line x1="${paloX}" y1="${yO + 11}" x2="${paloX}" y2="${yO + 11 - 2 * mPx}" stroke="${mix('#6b4a2b', '#c98a4b', luce)}" stroke-width="2.6" stroke-linecap="round"/>
    <text x="${paloX}" y="${H - 4}" class="sc-punto">${lOmbra ? `tutore 2 m · ombra ${(p.alt > 1.5 ? 2 / Math.tan(p.alt * Math.PI / 180) : 0).toFixed(1).replace('.', ',')} m` : 'tutore 2 m'}</text>
    <text x="${X(90).toFixed(1)}" y="${yO + 30}" class="sc-punto forte">EST</text><text x="${X(180).toFixed(1)}" y="${yO + 30}" class="sc-punto forte">SUD</text><text x="${X(270).toFixed(1)}" y="${yO + 30}" class="sc-punto forte">OVEST</text>
    <text x="${X(135).toFixed(1)}" y="${yO + 30}" class="sc-punto">sud-est</text><text x="${X(225).toFixed(1)}" y="${yO + 30}" class="sc-punto">sud-ovest</text>
  </svg>`;
}

// ---------- Le ombre delle colture di un lotto ----------
// Coordinate del lotto in metri: x dal lato muro verso il lato rete (0–25: invernale 0–12,5, estiva 12,5–25), y lungo il terreno (0 = lato fondo).
function geometriaLotto(lotto, filari, colture, iso = null) {
  const m = /(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)\s*m/.exec(lotto.descrizione || ''); const lungo = m ? Number(m[2]) - Number(m[1]) : 10;
  const righe = [];
  for (const meta of ['invernale', 'estiva']) {
    const fs = filari.filter((f) => f.lotto_id === lotto.id && f.meta === meta).sort((a, b) => (a.ordine - b.ordine) || (a.id - b.id));
    fs.forEach((f, k) => {
      const x = (meta === 'estiva' ? META_LARGA : 0) + (k + 0.5) * (META_LARGA / fs.length);
      const lung = Math.min(lungo, Number(f.lunghezza_m) || lungo); const passo = (f.passo_cm || lotto.passo_cm || CONFIG.passoCm || 50) / 100;
      const tratti = [];
      // solo le colture che nel giorno simulato sono in campo (dall'impianto alla fine del ciclo)
      const inCampo = (c2) => { if (!iso) return true; const info = R.infoColtura(c2.specie); if (c2.data_impianto > iso) return false;
        if (info.famiglia === 'perenni') return true; return iso <= (c2.data_fine || R.aggiungiGiorni(c2.data_impianto, (info.giorni ? R.giorniPer(c2.specie, c2.data_impianto)[1] : 150) + 20)); };
      for (const c of colture.filter((c2) => c2.filare_id === f.id && c2.stato !== 'finita' && inCampo(c2))) {
        const h = R.altezzaColtura(c.specie, c.varieta); const fori = (c.fori || []).slice().sort((a, b) => a - b);
        if (!fori.length) { tratti.push({ c, h, y0: 0, y1: lung }); continue; }
        let ini = fori[0]; let prec = fori[0];
        for (let i = 1; i <= fori.length; i++) { if (i === fori.length || fori[i] !== prec + 1) { tratti.push({ c, h, y0: Math.max(0, (ini - 1) * passo), y1: Math.min(lung, prec * passo) }); ini = fori[i]; } prec = fori[i]; }
      }
      righe.push({ f, x, lung, tratti });
    });
  }
  return { lungo, righe };
}
function dentro(pt, poli) { // punto dentro un poligono convesso
  let segno = 0;
  for (let i = 0; i < poli.length; i++) { const a = poli[i]; const b = poli[(i + 1) % poli.length]; const z = (b[0] - a[0]) * (pt[1] - a[1]) - (b[1] - a[1]) * (pt[0] - a[0]);
    if (Math.abs(z) < 1e-9) continue; if (!segno) segno = Math.sign(z); else if (Math.sign(z) !== segno) return false; }
  return true;
}
function ombreLotto(geo, iso, minuti) {
  const { az, alt } = Sole.posizioneSole(iso, minuti, CONFIG.latitudine, CONFIG.longitudine);
  if (alt <= 1.5) return { alt, az, poligoni: [], alberi: null, dir: [0, 0] };
  const t = (az - ROTAZIONE_MAPPA) * Math.PI / 180; const sx = Math.sin(t); const sy = -Math.cos(t); // direzione verso il sole, nelle coordinate della mappa
  const k = 1 / Math.tan(alt * Math.PI / 180);
  const poligoni = [];
  geo.righe.forEach((r, ir) => r.tratti.forEach((tr) => {
    if (tr.h < 0.35) return; // le colture basse non fanno ombra utile
    const l = Math.min(40, tr.h * k); const dx = -sx * l; const dy = -sy * l; const w = 0.25;
    const base = [[r.x - w, tr.y0], [r.x + w, tr.y0], [r.x + w, tr.y1], [r.x - w, tr.y1]];
    poligoni.push({ riga: ir, h: tr.h, punti: scafo([...base, ...base.map(([x, y]) => [x + dx, y + dy])]) });
  }));
  // alberi del vicino, oltre il muro (il muro è 3 m prima dell'inizio del lotto)
  const hA = CONFIG.altezzaAlberiM || 8; const lA = Math.min(120, hA * k);
  const baseA = [[-LOTTO_X0 - 4.6, -30], [-LOTTO_X0 - 0.8, -30], [-LOTTO_X0 - 0.8, geo.lungo + 30], [-LOTTO_X0 - 4.6, geo.lungo + 30]];
  const alberi = scafo([...baseA, ...baseA.map(([x, y]) => [x - sx * lA, y - sy * lA])]);
  return { alt, az, poligoni, alberi, dir: [sx, sy] };
}
// ore di sole diretto per ogni filare, nel giorno scelto
function oreDiSole(geo, iso) {
  const at = Sole.albaTramonto(iso, CONFIG.latitudine, CONFIG.longitudine); const passo = 20;
  const ore = geo.righe.map(() => 0);
  for (let m = at.alba; m <= at.tramonto; m += passo) {
    const o = ombreLotto(geo, iso, m); if (o.alt <= 3) continue;
    geo.righe.forEach((r, ir) => {
      const punti = [0.15, 0.5, 0.85].map((q) => [r.x, r.lung * q]);
      const alSole = punti.filter((pt) => !(o.alberi && dentro(pt, o.alberi)) && !o.poligoni.some((pg) => pg.riga !== ir && dentro(pt, pg.punti))).length / punti.length;
      ore[ir] += (passo / 60) * alSole;
    });
  }
  return ore;
}
function disegnoOmbreLotto(lotto, geo, iso, minuti, ore) {
  const o = ombreLotto(geo, iso, minuti); const H = geo.lungo; const mx = 1.6; const my = 2.4;
  const pol = (pts, cls) => `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(2)).join(',')).join(' ')}" class="${cls}"/>`;
  const colore = (h) => (h >= 1.5 ? '#1b5e20' : h >= 0.7 ? '#388e3c' : h >= 0.35 ? '#66bb6a' : '#a5d6a7');
  const righe = geo.righe.map((r, ir) => `
    <line x1="${r.x}" y1="0" x2="${r.x}" y2="${r.lung}" class="ol-filare"/>
    ${r.tratti.map((tr) => `<line x1="${r.x}" y1="${tr.y0 + 0.1}" x2="${r.x}" y2="${tr.y1 - 0.1}" stroke="${colore(tr.h)}" stroke-width="${tr.h >= 0.7 ? 0.5 : 0.36}" stroke-linecap="round"/>`).join('')}
    ${ore ? `<text x="${r.x}" y="${H + 1}" class="ol-ore ${ore[ir] < 4 ? 'poco' : ore[ir] < 6 ? 'medio' : ''}">${Math.round(ore[ir])}</text>` : ''}`).join('');
  const etichette = geo.righe.map((r) => { const tr = r.tratti[0]; return tr ? `<text x="${r.x}" y="-0.5" class="ol-icona">${R.infoColtura(tr.c.specie).icona}</text>` : ''; }).join('');
  const [sx, sy] = o.dir;
  return `<svg viewBox="${-mx} ${-my} ${LOTTO_LARGO + 2 * mx} ${H + my + 2.6}" class="ombre-lotto" role="img" aria-label="Ombre delle colture nel lotto">
    <defs><clipPath id="ol-taglio"><rect x="0" y="0" width="${LOTTO_LARGO}" height="${H}" rx="0.4"/></clipPath></defs>
    <rect x="0" y="0" width="${META_LARGA}" height="${H}" class="ol-inv"/><rect x="${META_LARGA}" y="0" width="${META_LARGA}" height="${H}" class="ol-est"/>
    ${righe}
    <g clip-path="url(#ol-taglio)">${o.alberi ? pol(o.alberi, 'ol-ombra alberi') : ''}${o.poligoni.map((pg) => pol(pg.punti, 'ol-ombra')).join('')}</g>
    <rect x="0" y="0" width="${LOTTO_LARGO}" height="${H}" rx="0.4" class="ol-bordo"/><line x1="${META_LARGA}" y1="0" x2="${META_LARGA}" y2="${H}" class="ol-meta"/>
    ${etichette}
    <text x="${META_LARGA / 2}" y="${-my + 0.75}" class="ol-testo">❄️ invernale · verso il muro</text><text x="${META_LARGA * 1.5}" y="${-my + 0.75}" class="ol-testo">☀️ estiva · verso la rete</text>
    ${o.alt > 1.5 ? `<g transform="translate(${META_LARGA + sx * 0} ${H / 2})"><line x1="${-sx * 2.2}" y1="${-sy * 2.2}" x2="${sx * 2.2}" y2="${sy * 2.2}" class="ol-raggio"/><circle cx="${sx * 2.6}" cy="${sy * 2.6}" r="0.7" class="s-sole"/></g>` : `<rect x="0" y="0" width="${LOTTO_LARGO}" height="${H}" class="ol-notte"/>`}
    ${ore ? `<text x="${META_LARGA}" y="${H + 2}" class="ol-testo">ore di sole diretto per ogni filare, nel giorno scelto</text>` : ''}
  </svg>`;
}

function viewSole(q) {
  const anno = Number(oggi().slice(0, 4));
  let iso = q.get('data') || oggi();
  const at0 = Sole.albaTramonto(iso, CONFIG.latitudine, CONFIG.longitudine);
  const adesso = new Date().getHours() * 60 + new Date().getMinutes();
  let minuti = q.get('min') ? Number(q.get('min')) : Math.max(at0.alba, Math.min(at0.tramonto, adesso));
  let timer = null;
  const prossimo = (md) => { const d = `${anno}-${md}`; return d >= oggi() ? d : `${anno + 1}-${md}`; };
  let ventoOrario = null; let mostraVento = localStorage.getItem('orto-vento') !== 'no';
  const ventoA = () => { const g = ventoOrario && ventoOrario[iso]; const h = g && g[Math.max(0, Math.min(23, Math.floor(minuti / 60)))];
    return h ? { ...h, previsione: true } : { v: 15, dir: 225, raff: 0, previsione: false }; }; // senza previsione: libeccio
  const giorni = [['Oggi', oggi()], ['Domani', R.aggiungiGiorni(oggi(), 1)], ['Inverno · 21 dic', prossimo('12-21')], ['Primavera · 21 mar', prossimo('03-21')], ['Estate · 21 giu', prossimo('06-21')], ['Autunno · 23 set', prossimo('09-23')]];
  layout('Sole sul terreno', `
    <div class="schede" id="sGiorni">${giorni.map(([t, d]) => `<button data-giorno="${d}" class="${d === iso ? 'on' : ''}">${t}</button>`).join('')}</div>
    <div class="simulatore">
      <canvas id="s3d" class="scena-3d" aria-label="Il terreno in tre dimensioni con il sole e le ombre"></canvas>
      <div class="sim-viste" id="sViste">
        <button type="button" data-zoom="lotto" class="on">Il mio lotto</button><button type="button" data-zoom="tutto">Tutto il terreno</button>
        <button type="button" data-vista="alto">Dall'alto</button><button type="button" data-vista="cancello">Dal cancello</button><button type="button" data-vista="sud">Da sud</button>
      </div>
      <p class="piccolo muted centro-testo">Trascina il disegno con il dito per girare e inclinare la vista.</p>
      <div class="sim-ora"><strong id="sOra"></strong></div>
      <div class="sim-comandi">
        <button type="button" class="sim-play" id="sPlay" aria-label="Fai scorrere la giornata">▶</button>
        <input type="range" id="sCursore" min="0" max="1439" step="5" value="${minuti}" aria-label="Ora del giorno">
      </div>
      <div class="sim-dati" id="sDati"></div>
    </div>
    <div class="card"><p id="sTesto"></p><p id="sOmbra" class="piccolo"></p></div>
    <div id="sColture"></div>
    <div class="card">
      <label class="check"><input type="checkbox" id="sVento" ${mostraVento ? 'checked' : ''}> Mostra anche il vento</label>
      <p id="sVentoTesto" class="piccolo"></p>
      <p class="piccolo muted">Nel disegno: la linea gialla a puntini è il percorso del sole nel giorno scelto, con le ore; la freccia rossa indica il nord. Il terreno è orientato come nella realtà. Simulazione calcolata sulla posizione del terreno e sul suo orientamento; l'ombra degli alberi del vicino suppone un'altezza di ${CONFIG.altezzaAlberiM || 8} m.</p>
    </div>`,
  { indietro: '#/', attivo: 'oggi' });
  // lotto di cui simulare le ombre delle colture: quello scelto in alto, altrimenti il primo che ha filari
  const conFilari = S.lotti.filter((l) => S.dati.filari.some((f) => f.lotto_id === l.id));
  let lottoOmbre = conFilari.find((l) => String(l.id) === String(S.lottoSel)) || conFilari.find((l) => l.assegnato_a === S.sessione.user.id) || conFilari[0] || null;
  let geo = null; let ore = null; let oreDi = '';
  let geoDi = '';
  const preparaLotto = () => { geo = lottoOmbre ? geometriaLotto(lottoOmbre, S.dati.filari, S.dati.colture, iso) : null; oreDi = ''; geoDi = iso; };
  preparaLotto();
  const disegnaColture = () => {
    const box = document.getElementById('sColture'); if (!box) return;
    if (geoDi !== iso) preparaLotto();
    if (!geo || !geo.righe.length) { box.innerHTML = lottoOmbre ? '' : '<div class="card vuoto">Quando avrai configurato il lotto e sistemato le colture, qui vedrai le loro ombre.</div>'; return; }
    if (oreDi !== iso) { ore = oreDiSole(geo, iso); oreDi = iso; }
    const nColture = geo.righe.reduce((t, r) => t + r.tratti.length, 0);
    const nomeC = (c) => `${R.infoColtura(c.specie).nome}${c.varieta ? ' ' + c.varieta : ''}`;
    const alte = [...new Map(geo.righe.flatMap((r) => r.tratti).filter((t) => t.h >= 0.7).map((t) => [nomeC(t.c), t])).values()].sort((a, b) => b.h - a.h);
    const inOmbra = geo.righe.map((r, i) => ({ r, o: ore[i] })).filter((x) => x.r.tratti.length && x.o < 6).sort((a, b) => a.o - b.o).slice(0, 4);
    box.innerHTML = `<h2 class="sez">Ore di sole per filare · ${esc(lottoOmbre.nome)}</h2>
      ${conFilari.length > 1 ? `<label>Lotto<select id="sLotto">${conFilari.map((l) => `<option value="${l.id}" ${l.id === lottoOmbre.id ? 'selected' : ''}>${esc(l.nome)}</option>`).join('')}</select></label>` : ''}
      <div class="card">${nColture ? '' : `<p class="muted">Il ${fData(iso)} in questo lotto non risulta niente in campo. Prova un altro giorno (per esempio "Estate") oppure aggiungi le colture dal piano.</p>`}
        ${disegnoOmbreLotto(lottoOmbre, geo, iso, minuti, ore)}
        <p class="piccolo muted">Il lotto visto dall'alto: ogni linea è un filare, più scuro e spesso dove la coltura è alta. Le macchie grigie sono le ombre in questo momento; i numeri in basso sono le ore di sole diretto che ogni filare riceve nel giorno scelto. Vedi le colture che in quel giorno sono in campo, comprese quelle in programma, tutte considerate a pianta cresciuta.</p>
        ${alte.length ? `<p class="piccolo"><strong>Fanno ombra:</strong> ${alte.map((t) => `${esc(nomeC(t.c))} (${String(t.h).replace('.', ',')} m)`).join(', ')}.</p>` : '<p class="piccolo">Nessuna coltura alta: non ci sono ombre tra i filari.</p>'}
        ${inOmbra.length ? `<p class="piccolo"><strong>Meno sole a:</strong> ${inOmbra.map((x) => `${esc(x.r.f.nome)} – ${x.r.tratti.map((t) => R.infoColtura(t.c.specie).nome).join(', ')} (${Math.round(x.o)} h)`).join('; ')}.</p>` : (nColture ? '<p class="piccolo">Tutti i filari coltivati ricevono almeno 6 ore di sole.</p>' : '')}
        <button class="btn secondario grande" data-go="#/piano/${lottoOmbre.id}?meta=estiva">Sposta le colture nel piano</button>
      </div>`;
    const sl = document.getElementById('sLotto'); if (sl) sl.onchange = () => { lottoOmbre = conFilari.find((l) => String(l.id) === sl.value); preparaLotto(); primaVolta3d = true; disegna(); };
  };
  const lottiMappa = (S.mappa || []).length ? S.mappa : S.lotti;
  let scena3d = null; let primaVolta3d = false; let lotto3d = null;
  const disegna = () => {
    const at = Sole.albaTramonto(iso, CONFIG.latitudine, CONFIG.longitudine);
    const c = document.getElementById('sCursore'); if (!c) { clearInterval(timer); return; }
    c.min = at.alba - 30; c.max = at.tramonto + 30; minuti = Math.max(Number(c.min), Math.min(Number(c.max), minuti)); c.value = minuti;
    const s = stratoSole(iso, minuti); const v = ventoA();
    // scena 3D: lotti, colture del lotto scelto, sole e vento
    const cv = document.getElementById('s3d');
    if (cv) {
      if (!scena3d || scena3d.canvas !== cv) { scena3d = creaScena(cv, { lat: CONFIG.latitudine, lon: CONFIG.longitudine, rotazione: ROTAZIONE_MAPPA, altezzaAlberi: CONFIG.altezzaAlberiM || 8 }); scena3d.canvas = cv; primaVolta3d = true; }
      const posL = (l) => { const m = /(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)\s*m/.exec(l.descrizione || ''); return m ? { l0: Number(m[1]), l1: Number(m[2]) } : null; };
      const lotti3 = lottiMappa.map((l) => ({ id: l.id, nome: l.nome, libero: l.libero != null ? l.libero : !l.assegnato_a && !l.intestatario, ...(posL(l) || {}) })).filter((l) => l.l0 != null);
      if (geoDi !== iso) preparaLotto();
      const mio = lottoOmbre && posL(lottoOmbre);
      const col3 = (c) => ({ pomodoro: '#2e7d32', peperone: '#43a047', melanzana: '#5e35b1', mais: '#9e9d24', fagiolino: '#558b2f', fagiolo: '#558b2f', pisello: '#7cb342', fava: '#689f38', carciofo: '#78909c', zucchina: '#66bb6a', cetriolo: '#4caf50' }[c.specie] || '#81c784');
      const righe3 = geo && mio ? geo.righe.map((r) => ({ a: 5 + r.x, tratti: r.tratti.map((t) => ({ l0: mio.l1 - t.y0, l1: mio.l1 - t.y1, h: t.h, colore: col3(t.c) })) })) : [];
      scena3d.aggiorna({ iso, minuti, lotti: lotti3, righe: righe3, lottoMio: lottoOmbre ? lottoOmbre.id : null, vento: mostraVento ? v : null });
      if (primaVolta3d) { primaVolta3d = false; lotto3d = mio ? { ...mio } : null; scena3d.vista('', lotto3d); if (!lotto3d) document.querySelectorAll('#sViste [data-zoom]').forEach((x) => x.classList.toggle('on', x.dataset.zoom === 'tutto')); }
    }
    document.getElementById('sVentoTesto').innerHTML = mostraVento ? testoVento(v, v.previsione) : '';
    document.getElementById('sOra').textContent = `Ore ${Sole.ora(minuti)} · ${fData(iso)}`;
    disegnaColture();
    const durata = at.tramonto - at.alba;
    document.getElementById('sDati').innerHTML = [['🌅', 'Alba', Sole.ora(at.alba)], ['☀️', 'Altezza', s.alt > 0 ? s.alt.toFixed(0) + '°' : 'sotto'], ['🧭', 'Direzione', s.alt > 0 ? Sole.direzione(s.az) : '–'], ['🌇', 'Tramonto', Sole.ora(at.tramonto)], ['⏱️', 'Luce', `${Math.floor(durata / 60)} h ${String(durata % 60).padStart(2, '0')}`]]
      .map(([ic, t, v]) => `<div><span>${ic}</span><small>${t}</small><strong>${v}</strong></div>`).join('');
    c.style.setProperty('--pos', `${((minuti - Number(c.min)) / (Number(c.max) - Number(c.min))) * 100}%`);
    const mz = Sole.posizioneSole(iso, at.mezzogiorno, CONFIG.latitudine, CONFIG.longitudine).alt;
    document.getElementById('sOmbra').innerHTML = s.alt > 1
      ? `Adesso un tutore di 2 m fa un'ombra di <strong>${Math.min(99, 2 / Math.tan(s.alt * Math.PI / 180)).toFixed(1)} m</strong>. A mezzogiorno (ore ${Sole.ora(at.mezzogiorno)}) il sole arriva a ${mz.toFixed(0)}° e la stessa ombra è di ${(2 / Math.tan(mz * Math.PI / 180)).toFixed(1)} m.`
      : `A mezzogiorno (ore ${Sole.ora(at.mezzogiorno)}) il sole arriva a ${mz.toFixed(0)}°: un tutore di 2 m fa ${(2 / Math.tan(mz * Math.PI / 180)).toFixed(1)} m d'ombra.`;
    const o = s.ombraMuro;
    document.getElementById('sTesto').innerHTML = s.alt <= 0 ? `Il sole è sotto l'orizzonte. Alba alle ${Sole.ora(at.alba)}, tramonto alle ${Sole.ora(at.tramonto)}: ${Math.floor((at.tramonto - at.alba) / 60)} ore e ${(at.tramonto - at.alba) % 60} minuti di luce.`
      : `Sole a <strong>${Sole.direzione(s.az)}</strong>, alto <strong>${s.alt.toFixed(0)}°</strong> sull'orizzonte. ` +
        (o < 1 ? 'Gli alberi lungo il muro non fanno ombra sui lotti: tutto al sole.'
          : o < 5 ? `L'ombra degli alberi arriva a ${o.toFixed(0)} m dal muro: resta nella fascia libera, i lotti sono al sole.`
          : o < 15 ? `L'ombra degli alberi arriva a ${o.toFixed(0)} m dal muro: copre parte della <strong>metà invernale</strong>, l'estiva è al sole.`
          : o < 25 ? `L'ombra degli alberi arriva a ${o.toFixed(0)} m dal muro: copre l'invernale e parte della <strong>metà estiva</strong>.`
          : 'Sole molto basso: l\'ombra degli alberi copre tutti i lotti.') +
        ` <span class="muted piccolo">Luce dalle ${Sole.ora(at.alba)} alle ${Sole.ora(at.tramonto)}.</span>`;
  };
  disegna();
  caricaVentoOrario().then((g) => { ventoOrario = g; if (document.getElementById('sCursore')) disegna(); });
  document.querySelectorAll('#sViste button').forEach((bt) => (bt.onclick = () => {
    if (!scena3d) return;
    if (bt.dataset.zoom) { document.querySelectorAll('#sViste [data-zoom]').forEach((x) => x.classList.toggle('on', x === bt)); scena3d.zoom(bt.dataset.zoom === 'lotto' ? lotto3d : null); }
    else scena3d.vista(bt.dataset.vista, document.querySelector('#sViste [data-zoom="lotto"].on') ? lotto3d : null);
  }));
  window.addEventListener('resize', () => { if (document.getElementById('s3d')) disegna(); }, { once: false });
  document.getElementById('sVento').onchange = (e) => { mostraVento = e.target.checked; localStorage.setItem('orto-vento', mostraVento ? 'si' : 'no'); disegna(); };
  document.getElementById('sCursore').oninput = (e) => { minuti = Number(e.target.value); disegna(); };
  document.querySelectorAll('#sGiorni [data-giorno]').forEach((b) => (b.onclick = () => {
    iso = b.dataset.giorno; document.querySelectorAll('#sGiorni button').forEach((x) => x.classList.toggle('on', x === b)); disegna();
  }));
  document.getElementById('sPlay').onclick = (e) => {
    if (timer) { clearInterval(timer); timer = null; e.target.textContent = '▶'; return; }
    const at = Sole.albaTramonto(iso, CONFIG.latitudine, CONFIG.longitudine);
    minuti = at.alba; e.target.textContent = '⏸';
    timer = setInterval(() => { minuti += 10; if (minuti > at.tramonto || !document.getElementById('sCursore')) { clearInterval(timer); timer = null; const b = document.getElementById('sPlay'); if (b) b.textContent = '▶'; return; } disegna(); }, 110);
  };
}

// ---------------------------------------------------------------------
// PIANO D'INSIEME DI UNA METÀ: tutti i filari con i loro fori, in una pagina
// ---------------------------------------------------------------------
// Finestra per scegliere una coltura da aggiungere al piano
function sceltaColtura(meta) {
  return new Promise((risolvi) => {
    const cons = R.consigliateMeta(meta, oggi());
    const btn = (k, extra = '') => { const i = R.infoColtura(k); return `<div class="sp-cella"><button type="button" data-sp="${k}">${i.icona}<br>${esc(i.nome)}${extra}</button>${bottoneInfo(k)}</div>`; };
    const d = document.createElement('div');
    d.className = 'velo';
    const passo1 = () => { d.innerHTML = `<div class="card dialogo alto" role="dialog" aria-modal="true">
      <div class="riga-tit"><h2>Aggiungi una coltura</h2><button type="button" class="icona-btn piccolo" data-chiudi aria-label="Chiudi">✕</button></div>
      <p class="muted piccolo">Tocca la coltura per sceglierla, la <strong>i</strong> per leggere quando e dove metterla.</p>
      <div class="etichetta">⭐ Adatte alla metà ${meta}</div>
      <div class="griglia-sp">${cons.map((x) => btn(x.specie, `<br><span class="piccolo muted">${x.data <= oggi() ? 'adesso' : 'da ' + fData(x.data).replace(/ \d{4}$/, '')}</span>`)).join('')}</div>
      <details><summary>Tutte le colture</summary><div class="griglia-sp">${Object.keys(R.COLTURE).map((k) => btn(k)).join('')}</div></details></div>`; };
    const passo2 = (specie) => { const i = R.infoColtura(specie); const tipi = R.tipiPer(specie); const def = R.tipoPredefinito(specie);
      d.innerHTML = `<div class="card dialogo alto" role="dialog" aria-modal="true">
      <div class="riga-tit"><h2>${i.icona} ${esc(i.nome)}</h2>${bottoneInfo(specie)}</div>
      <div class="etichetta">Cosa metti</div>
      <div class="scelte colonna" data-gruppo="tipoNuova">${tipi.map((t) => { const ii = R.infoImpianto(specie, t); const dd = R.prossimaData(specie, t, oggi());
        return `<button type="button" data-tipo-val="${t}" class="${t === def ? 'on' : ''}">${R.TIPI_IMPIANTO[t].icona} <strong>${esc(R.etichettaTipo(specie, t))}</strong> <span class="pill">${dd <= oggi() ? 'adesso' : 'dal ' + fData(dd)}</span><br><span class="piccolo">${esc(ii.quando)}</span></button>`; }).join('')}</div>
      <div class="etichetta">È già in campo?</div>
      <div class="scelte" data-gruppo="statoNuova">
        <button type="button" data-stato-val="programmata" class="on">📅 No, in programma</button>
        <button type="button" data-stato-val="attiva">🌱 Sì, da oggi</button>
      </div>
      <div class="riga-btn"><button type="button" class="btn secondario" data-indietro>← Cambia coltura</button><button type="button" class="btn" data-ok="${specie}">Aggiungi al piano</button></div></div>`; };
    passo1();
    d.onclick = (e) => {
      if (e.target.closest('[data-info]')) return;
      const t = e.target.closest('[data-tipo-val]'); if (t) { d.querySelectorAll('[data-tipo-val]').forEach((x) => x.classList.toggle('on', x === t)); return; }
      const s = e.target.closest('[data-stato-val]'); if (s) { d.querySelectorAll('[data-stato-val]').forEach((x) => x.classList.toggle('on', x === s)); return; }
      const b = e.target.closest('[data-sp]'); if (b) { passo2(b.dataset.sp); return; }
      if (e.target.closest('[data-indietro]')) { passo1(); return; }
      const ok = e.target.closest('[data-ok]');
      if (ok) { const r = { specie: ok.dataset.ok, tipo: d.querySelector('[data-tipo-val].on').dataset.tipoVal, stato: d.querySelector('[data-stato-val].on').dataset.statoVal }; d.remove(); risolvi(r); return; }
      if (e.target === d || e.target.closest('[data-chiudi]')) { d.remove(); risolvi(null); }
    };
    document.body.appendChild(d);
  });
}

function viewPiano(id, q) {
  const l = S.lotti.find((x) => String(x.id) === String(id));
  if (!l) return vai('#/lotto');
  const meta = ['invernale', 'estiva'].includes(q.get('meta')) ? q.get('meta') : metaCorrente();
  const righe = S.dati.filari.filter((f) => f.lotto_id === l.id && f.meta === meta && foriDi(f)).sort((x, y) => (x.ordine - y.ordine) || (x.id - y.id));
  const titolo = `Piano · ${meta === 'invernale' ? '❄️ invernale' : '☀️ estiva'}`;
  if (!righe.length) return layout(titolo, `<div class="card vuoto">In questa metà non ci sono ancora filari con i fori. Configura prima il lotto.</div>
    <button class="btn grande" data-go="#/configura/${l.id}">Configura il lotto</button>`, { indietro: `#/lotto/${l.id}?meta=${meta}`, attivo: 'lotto' });

  // un "pennello" = una coltura con stato e data; la stessa coltura può stare su più filari
  const chiave = (o) => [o.specie, o.varieta || '', o.stato, o.data_impianto, o.tipo_impianto || 'piantina'].join('|');
  const pennelli = new Map(); const griglia = {};
  const esistenti = S.dati.colture.filter((c) => c.stato !== 'finita' && righe.some((f) => f.id === c.filare_id));
  righe.forEach((f) => { griglia[f.id] = new Array(foriDi(f) + 1).fill(null); });
  esistenti.forEach((c) => { const k = chiave(c);
    pennelli.set(k, { specie: c.specie, varieta: c.varieta || null, stato: c.stato, data_impianto: c.data_impianto, tipo_impianto: c.tipo_impianto });
    (c.fori || []).forEach((i) => { if (i >= 1 && i < griglia[c.filare_id].length && !griglia[c.filare_id][i]) griglia[c.filare_id][i] = k; }); });
  let pen = pennelli.size ? [...pennelli.keys()][0] : null; // '' = gomma
  let cambiato = false;
  const nuovoPennello = (specie, stato, data, tipoScelto) => {
    const tipo = tipoScelto || R.tipoPredefinito(specie);
    const p = { specie, varieta: null, stato, tipo_impianto: tipo, data_impianto: stato === 'attiva' ? oggi() : (data || R.prossimaData(specie, tipo, oggi())) };
    if (p.stato === 'programmata' && p.data_impianto < oggi()) p.data_impianto = oggi();
    const k = chiave(p); if (!pennelli.has(k)) pennelli.set(k, p); return k;
  };
  const riempi = (f, k) => { const p = pennelli.get(k); const g = griglia[f.id]; const ogni = R.foriOgni(p.specie, f.passo_cm || CONFIG.passoCm || 50);
    let n = 0; let messi = 0; for (let i = 1; i < g.length; i++) if (!g[i]) { if (n % ogni === 0) { g[i] = k; messi++; } n++; } return messi; };

  layout(titolo, `
    <div class="card">
      <p class="muted piccolo">${esc(l.nome)} · ${righe.length} filari disegnati <strong>come li vedi dal parcheggio</strong>: muro a sinistra, rete a destra, il fondo del terreno in alto. Scegli una coltura nella striscia qui sotto, poi tocca il <strong>numero di un filare</strong> per riempirlo tutto, oppure i singoli fori.</p>
      <div class="riga-btn"><button type="button" class="btn secondario piccolo-btn" id="pAggiungi">＋ Coltura</button>
        <button type="button" class="btn secondario piccolo-btn" id="pProponi">✨ Proponi tu uno schema</button></div>
      <button type="button" class="btn secondario piccolo-btn" data-go="#/scegli/${l.id}?meta=${meta}">🧺 Scelgo io gli ortaggi, il piano fallo tu</button>
      ${S.dati.colture.some((c) => c.stato === 'programmata' && righe.some((f) => f.id === c.filare_id)) ? `<div class="consiglio piano-fatto"><strong>Hai già piantato qualcosa di questo piano?</strong>
        <p class="piccolo">Segnalo qui: il calendario si riempie da solo con tutte le attività di quell'ortaggio, e ti preparo la lista delle cose da fare.</p>
        <button type="button" class="btn" data-go="#/piantato">🌱 Ho piantato: segna e prepara la lista</button></div>` : ''}
      <div class="piano-reset"><span class="muted piccolo">Vuoi rifare tutto?</span>
        <button type="button" class="btn pericolo piccolo-btn" id="pCancella">🗑️ Cancella il piano di questa metà</button>
        ${isAdmin() ? '<button type="button" class="btn pericolo piccolo-btn" id="pAzzera">🗑️ Azzera tutto il lotto (anche filari e distanze)</button>' : ''}</div>
    </div>
    <div class="piano-testa"><div class="p-striscia" id="pTavolozza"></div></div>
    <div class="card piano" id="pGriglia"></div>
    <div id="pConsiglio"></div>
    <button class="btn grande" id="pSalva">Salva il piano</button>
    <p class="muted piccolo centro-testo">📅 = in programma (bordo tratteggiato): non genera lavori finché non la segni come piantata.</p>
    ${(() => { const salvate = S.dati.colture.filter((c) => c.stato !== 'finita' && righe.some((f) => f.id === c.filare_id)); if (!salvate.length) return '';
      const tuttaMeta = S.dati.filari.filter((f) => f.lotto_id === l.id && f.meta === meta && foriDi(f)); const haInv = S.dati.filari.some((f) => f.lotto_id === l.id && f.meta === 'invernale');
      const dq = disegnoQuoteFile({ filari: righe.map((f) => ({ id: f.id, lunghezza_m: f.lunghezza_m, passo: f.passo_cm || CONFIG.passoCm || 50 })),
        righe: salvate.map((c) => { const f = righe.find((x) => x.id === c.filare_id); const N = foriDi(f); const fori = (c.fori && c.fori.length ? c.fori.slice().sort((x, y) => x - y) : Array.from({ length: N }, (_, i) => i + 1));
          const passo = f.passo_cm || CONFIG.passoCm || 50; const dist = fori.length > 1 ? Math.max(passo, (fori[1] - fori[0]) * passo) : R.DISTANZE[c.specie] || passo;
          return { filareId: c.filare_id, specie: c.specie, fori, dist: (c.quantita || 0) > fori.length ? R.DISTANZE[c.specie] || dist : dist }; }),
        liberi: righe.filter((f) => /^Lasciato libero/.test(f.note || '')).map((f) => f.id), larghezzaCm: Math.round((META_LARGA * 100 * righe.length) / Math.max(1, tuttaMeta.length)), offsetCm: meta === 'estiva' && haInv ? META_LARGA * 100 : 0 });
      return dq.svg ? `<details class="card dq-card"><summary>📐 Disegno con le quote del piano salvato</summary>
        <p class="piccolo">Visto dal parcheggio: muro a sinistra, rete a destra, fondo in alto. Ogni pallino è una pianta, le righe tratteggiate sono i filari lasciati liberi apposta. I filari sono a <strong>${dq.inter} cm</strong> uno dall'altro.</p>
        <div class="p-lati"><span>🧱 muro</span><span>↑ fondo</span><span>rete 🕸️</span></div>${dq.svg}
        <div class="scorri">${dq.tabella}</div>
        <p class="muted piccolo">Mostra quello che è salvato: se hai appena cambiato qualcosa qui sopra, salva il piano e riapri la pagina. Le misure partono dal centro del filare.</p>
        <button type="button" class="btn secondario" id="dqStampa">🖨️ Stampa</button></details>` : ''; })()}`,
  { indietro: `#/lotto/${l.id}?meta=${meta}`, attivo: 'lotto' });
  { const dqS = document.getElementById('dqStampa'); if (dqS) dqS.onclick = () => { dqS.closest('details').open = true; window.print(); }; }

  const disegna = () => {
    const conta = {}; Object.values(griglia).forEach((g) => g.forEach((k) => { if (k) conta[k] = (conta[k] || 0) + 1; }));
    document.getElementById('pTavolozza').innerHTML = [...pennelli.entries()].map(([k, p]) => { const i = R.infoColtura(p.specie);
      return `<button type="button" data-pen="${esc(k)}" class="${pen === k ? 'on' : ''}" style="border-left:8px solid hsl(${tinta(p.specie)} 55% 45%)">${i.icona} ${esc(i.nome)}${p.tipo_impianto === 'innestata' ? ' innestata' : p.tipo_impianto === 'seme' && R.tipiPer(p.specie).length > 1 ? ' da seme' : ''}
        <span class="piccolo muted">${p.stato === 'programmata' ? '📅 ' + fData(p.data_impianto).replace(/ \d{4}$/, '') : '🌱 in campo'}</span> <span class="badge">${conta[k] || 0}</span></button>`; }).join('') +
      (pennelli.size ? `<button type="button" data-pen="" class="${pen === '' ? 'on' : ''}">🧽 Svuota</button>` : '<p class="muted piccolo">Aggiungi una coltura, oppure fatti proporre uno schema.</p>');
    const pZona = pen ? pennelli.get(pen) : null;
    const larg = META_LARGA / righe.length; // la metà del lotto è larga 12,5 m: i filari se la dividono
    const fitto = Math.max(...righe.map((f) => griglia[f.id].length - 1)) > 22;
    const vena = venaDi(l); const sotto = vena.startsWith('cancello'); /* si guarda dal parcheggio: cancello in basso, fondo in alto */ const daMeta = vena.endsWith('meta');
    const daRete = daMeta ? meta === 'invernale' : vena.endsWith('rete');   // con l'acqua a metà lotto, la metà invernale la riceve dal lato della rete
    const barra = vena === 'nessuna' ? '' : `<div class="p-vena"><span>${daRete ? '' : '🚰 '}💧 ${daMeta ? 'Vena di questa metà' : 'Vena principale'}${daRete ? ' 🚰' : ''}</span></div>`;
    // lo zero è dove sta il rubinetto: al muro (o alla rete) c'è la fascia di 3 m prima del lotto, e la metà più lontana viene dopo l'altra metà
    const lontana = !daMeta && (vena.endsWith('rete') ? meta === 'invernale' : meta === 'estiva');
    const zero = daMeta ? 0 : (eFuori(l) ? 0 : LOTTO_X0) + (lontana ? META_LARGA : 0);
    const dist = (f) => kg(Math.round((zero + ((daRete ? righe.length - 1 - righe.indexOf(f) : righe.indexOf(f)) + 0.5) * larg) * 100) / 100);
    const daDove = daMeta ? 'dal paletto a metà lotto' : eFuori(l) ? `dal principio della vena (lato ${daRete ? 'rete' : 'muro'})` : `dal rubinetto, che sta ${daRete ? 'alla rete' : 'al muro'} a ${LOTTO_X0} m dal bordo del lotto`;
    document.getElementById('pGriglia').innerHTML = `<div class="p-lati"><span>🧱 muro</span><span>↑ fondo del terreno</span><span>rete 🕸️</span></div>
      ${sotto ? '' : barra}
      <div class="p-colonne ${fitto ? 'fitto' : ''} ${sotto ? 'sotto' : ''} ${vena === 'nessuna' ? 'senza-vena' : ''}">` + righe.map((f) => { const g = griglia[f.id]; const icone = g.length - 1 <= 12;
      let celle = ''; for (let i = 1; i < g.length; i++) { const p = g[i] && pennelli.get(g[i]);
        celle += `<button type="button" class="p-foro ${p ? 'pieno' : ''} ${p && p.stato === 'programmata' ? 'prog' : ''}" data-f="${f.id}" data-n="${i}" ${p ? `style="--c:hsl(${tinta(p.specie)} 55% 45%)"` : ''}
          aria-label="${esc(f.nome)} foro ${i}${p ? ': ' + esc(R.infoColtura(p.specie).nome) : ''}">${p && icone ? R.infoColtura(p.specie).icona : ''}</button>`; }
      const usate = [...new Set(g.filter(Boolean))].map((k) => R.infoColtura(pennelli.get(k).specie).icona).join('');
      const inz = pZona && R.inZona(pZona.specie, meta, righe.length > 1 ? righe.indexOf(f) / (righe.length - 1) : 0.5);
      return `<div class="p-riga"><span class="p-stacco" title="Distanza dello stacco dal rubinetto, in metri">${dist(f)}</span><button type="button" class="p-nome ${inz ? 'zona' : ''}" data-riga="${f.id}" ${inz ? 'title="Posizione consigliata"' : ''}>${esc(f.nome.replace(/^(Invernale|Estiva)\s*/, '')) || esc(f.nome)}<small>${usate}</small></button><div class="p-fori">${celle}</div></div>`; }).join('') + `</div>${sotto ? barra : ''}<div class="p-lati"><span></span><span>↓ cancello e parcheggio: tu guardi da qui</span><span></span></div>${vena === 'nessuna' ? '' : `<p class="muted piccolo p-nota">I numeri in azzurro sono la distanza in metri di ogni stacco ${daDove}: circa ${kg(Math.round(larg * 100) / 100)} m tra un filare e il successivo.</p>`}<p class="centro-testo"><button type="button" class="link" data-go="#/configura/${l.id}">La vena è da un'altra parte? Cambia la configurazione</button></p>`;
    const p = pen && pennelli.get(pen);
    const zz = p ? R.zonaConsigliata(p.specie, meta) : null;
    document.getElementById('pConsiglio').innerHTML = p ? `<div class="consiglio"><strong>${R.infoColtura(p.specie).icona} ${esc(R.infoColtura(p.specie).nome)}</strong> ${bottoneInfo(p.specie, { tipo: p.tipo_impianto, filare: righe[0] })}
      <p class="piccolo">📍 ${zz.parte !== meta ? `Di solito va nella metà ${zz.parte}. ` : ''}${esc(zz.motivo)} ${zz.ovunque ? '' : 'I filari consigliati hanno la stella ★.'}</p>
      <p class="piccolo">📏 ${esc(consiglioDistanza(p.specie, righe[0].passo_cm || CONFIG.passoCm || 50))}</p></div>` : '';
    document.querySelectorAll('#pTavolozza [data-pen]').forEach((b) => (b.onclick = () => { pen = b.dataset.pen; disegna(); }));
    document.querySelectorAll('.p-foro').forEach((b) => (b.onclick = () => {
      if (pen === null) { toast('Scegli prima una coltura', 'errore'); return; }
      const g = griglia[b.dataset.f]; const i = Number(b.dataset.n);
      g[i] = pen === '' || g[i] === pen ? null : pen; cambiato = true; disegna();
    }));
    document.querySelectorAll('.p-nome').forEach((b) => (b.onclick = () => {
      if (pen === null) { toast('Scegli prima una coltura', 'errore'); return; }
      const f = righe.find((x) => String(x.id) === b.dataset.riga);
      if (pen === '') griglia[f.id].fill(null);
      else if (!riempi(f, pen)) { toast('Questo filare è già pieno: svuotalo prima', 'errore'); return; }
      cambiato = true; disegna();
    }));
  };
  disegna();

  document.getElementById('pAggiungi').onclick = async () => {
    const r = await sceltaColtura(meta);
    if (r) { pen = nuovoPennello(r.specie, r.stato, null, r.tipo); disegna(); }
  };
  document.getElementById('pCancella').onclick = async () => { if (await cancellaPiano(righe, `della metà ${meta}`)) render(); };
  { const pAz = document.getElementById('pAzzera'); if (pAz) pAz.onclick = () => azzeraLotto(l); }
  document.getElementById('pProponi').onclick = async () => {
    const vuoti = righe.filter((f) => !griglia[f.id].some(Boolean));
    if (!vuoti.length) { toast('Non ci sono filari vuoti da riempire', 'errore'); return; }
    const proposta = R.proponiSchema({ filari: righe, meta, colture: S.dati.colture, oggi: oggi() }).filter((x) => vuoti.some((f) => f.id === x.filareId));
    const nomi = [...new Set(proposta.map((x) => R.infoColtura(x.specie).nome.toLowerCase()))];
    if (!(await chiedi(`Riempio i ${vuoti.length} filari vuoti, dal muro verso la rete, con: ${nomi.join(', ')}. Sono tutte "in programma" con la prima data utile; poi puoi cambiare tutto.`, 'Sì, proponi'))) return;
    proposta.forEach((x) => { const k = nuovoPennello(x.specie, 'programmata', x.data, x.tipo); riempi(righe.find((f) => f.id === x.filareId), k); pen = k; });
    cambiato = true; disegna(); toast('Schema proposto: controllalo e salva');
  };
  document.getElementById('pSalva').onclick = async (e) => {
    e.target.disabled = true;
    const ok = await conErrore(async () => {
      for (const f of righe) {
        const g = griglia[f.id]; const perChiave = {};
        for (let i = 1; i < g.length; i++) if (g[i]) (perChiave[g[i]] = perChiave[g[i]] || []).push(i);
        const usate = new Set();
        for (const c of esistenti.filter((x) => x.filare_id === f.id)) {
          const k = chiave(c); const nuovi = usate.has(k) ? [] : (perChiave[k] || []); usate.add(k);
          if (JSON.stringify(nuovi) === JSON.stringify(c.fori || [])) continue;
          if (!nuovi.length && c.stato === 'programmata') await db.elimina('colture', c.id);
          else await db.aggiorna('colture', c.id, { fori: nuovi, quantita: nuovi.length || c.quantita || null });
        }
        for (const [k, fori] of Object.entries(perChiave)) {
          if (usate.has(k)) continue;
          const p = pennelli.get(k);
          await db.inserisci('colture', { filare_id: f.id, lotto_id: f.lotto_id, specie: p.specie, varieta: p.varieta, tipo_impianto: p.tipo_impianto,
            data_impianto: p.data_impianto, stato: p.stato, pacciamatura: !!R.haCopertura(f), fori, quantita: fori.length });
        }
      }
      return true;
    });
    if (ok) { invalida(); toast(cambiato ? 'Piano salvato ✓' : 'Nessuna modifica'); vai(`#/lotto/${l.id}?meta=${meta}`); } else e.target.disabled = false;
  };
}

// ---------- Scegli gli ortaggi: il sito prepara il piano, poi si può modificare a mano ----------
function viewScegli(id, q) {
  const l = S.lotti.find((x) => String(x.id) === String(id));
  if (!l) return vai('#/lotto');
  const meta = ['invernale', 'estiva'].includes(q.get('meta')) ? q.get('meta') : metaCorrente();
  const altraMeta = meta === 'invernale' ? 'estiva' : 'invernale';
  const chiaveD = `orto-dove-${l.id}-${meta}`;
  let dove = 'meta'; try { dove = sessionStorage.getItem(chiaveD) === 'tutto' ? 'tutto' : 'meta'; } catch { dove = 'meta'; }
  const ordineMeta = (f) => (f.meta === 'invernale' ? 0 : 1); // dal muro verso la rete: prima la metà invernale, poi l'estiva
  const filariDi = (d) => S.dati.filari.filter((f) => f.lotto_id === l.id && (d === 'tutto' || f.meta === meta) && foriDi(f)).sort((x, y) => (ordineMeta(x) - ordineMeta(y)) || (x.ordine - y.ordine) || (x.id - y.id));
  const libero = (f) => !S.dati.colture.some((c) => c.filare_id === f.id && c.stato !== 'finita');
  let tutti = filariDi(dove);
  const titolo = `Cosa pianti · ${meta === 'invernale' ? '❄️ invernale' : '☀️ estiva'}`;
  const indietro = `#/lotto/${l.id}?meta=${meta}`;
  const schede = `<div class="mesi"><button class="${meta === 'invernale' ? 'on' : ''}" data-go="#/scegli/${l.id}?meta=invernale">❄️ Metà invernale</button><button class="${meta === 'estiva' ? 'on' : ''}" data-go="#/scegli/${l.id}?meta=estiva">☀️ Metà estiva</button></div>`;
  if (!tutti.length) return layout(titolo, `${schede}<div class="card vuoto">In questa metà non ci sono ancora filari. Configura prima il lotto.</div>
    <button class="btn grande" data-go="#/configura/${l.id}">Configura il lotto</button>`, { indietro, attivo: 'lotto' });
  let vuoti = tutti.filter(libero);
  const haAltra = filariDi('tutto').length > filariDi('meta').length;
  const liberiAltra = filariDi('tutto').filter((f) => f.meta === altraMeta && libero(f)).length;
  const chiaveS = `orto-scelte-${l.id}-${meta}`;
  let scelte = {}; try { scelte = JSON.parse(sessionStorage.getItem(chiaveS) || '{}'); } catch { scelte = {}; }
  const ricorda = () => { try { sessionStorage.setItem(chiaveS, JSON.stringify(scelte)); } catch { /* pazienza */ } };
  const catalogo = R.coltureDiMeta(meta, oggi());
  const corta = (iso) => fData(iso).replace(/ \d{4}$/, '');

  const elenco = () => {
    const n = Object.values(scelte).filter((s) => s.on).length;
    layout(titolo, `${schede}
      <div class="card"><strong>Quali ortaggi vuoi mettere nella metà ${meta}?</strong>
        <p class="muted piccolo">Metti la spunta su quelli che vuoi: per ognuno scegli il tipo e se parti da seme, piantina o piantina innestata. Poi il piano lo preparo io, e tu lo puoi cambiare.</p>
        ${haAltra ? `<div class="etichetta">Dove li metto?</div>
        <div class="sc-chips"><button type="button" class="sc-chip ${dove === 'meta' ? 'on' : ''}" data-dove="meta">${dove === 'meta' ? '✓ ' : ''}Solo nella metà ${meta}</button>
          <button type="button" class="sc-chip ${dove === 'tutto' ? 'on' : ''}" data-dove="tutto">${dove === 'tutto' ? '✓ ' : ''}In tutto il lotto, anche nella metà ${altraMeta}</button></div>
        <p class="muted piccolo">${dove === 'tutto' ? `<strong>Attenzione:</strong> programmo anche i ${liberiAltra} filari liberi della metà ${altraMeta}. Il piano viene rifatto su tutto il lotto, dal muro alla rete.` : `Programmo <strong>solo la metà ${meta}</strong>. La metà ${altraMeta} <strong>non viene programmata</strong>: resta com'è.`}</p>` : ''}
        ${vuoti.length < tutti.length ? `<p class="consiglio">${vuoti.length ? `Uso solo i ${vuoti.length} filari ancora vuoti su ${tutti.length}: quelli già occupati non li tocco.` : 'Tutti i filari sono già occupati: per rifare il piano cancella quello in programma qui sotto, o svuotali dallo schema.'}</p>` : ''}
        ${(() => { const prog = S.dati.colture.filter((c) => c.stato === 'programmata' && tutti.some((f) => f.id === c.filare_id)); return prog.length ? `<button type="button" class="btn pericolo" id="scAzzera">🗑️ Cancella il piano e riparti da zero</button>
          <p class="muted piccolo">Toglie le ${prog.length} colture ancora "in programma" ${dove === 'tutto' ? 'di tutto il lotto' : 'di questa metà'}. Quelle già in campo, i raccolti e le attività non si toccano.</p>` : ''; })()}
        ${isAdmin() ? '<p class="piccolo"><button type="button" class="link pericolo-link" id="scAzzeraTutto">🗑️ Azzera tutto il lotto, anche filari e distanze</button></p>' : ''}</div>
      <div class="card sc-lista">${catalogo.map(({ specie }) => { const i = R.infoColtura(specie); const s = scelte[specie] || {}; const tipi = R.tipiPer(specie); const tipo = tipi.includes(s.tipo) ? s.tipo : R.tipoPredefinito(specie);
        const data = R.prossimaData(specie, tipo, oggi()); const entro = R.entroQuando(specie, tipo, data);
        return `<div class="sc-riga ${s.on ? 'on' : ''}">
          <label class="sc-testa"><input type="checkbox" data-sp="${specie}" ${s.on ? 'checked' : ''}><span class="sc-ic">${i.icona}</span>
            <span class="sc-nome"><strong>${esc(i.nome)}</strong><span class="muted piccolo">${data <= oggi() ? 'si può mettere adesso' : 'dal ' + corta(data)}${entro ? ', ' + entro : ''}</span></span></label>
          ${s.on ? `<div class="sc-dett">
            ${tipi.length > 1 ? `<div class="etichetta">Da cosa parti</div><div class="sc-chips">${tipi.map((t) => `<button type="button" class="sc-chip ${t === tipo ? 'on' : ''}" data-tipo="${t}" data-di="${specie}">${R.TIPI_IMPIANTO[t].icona} ${esc(R.etichettaTipo(specie, t))}</button>`).join('')}</div>` : `<p class="piccolo">${R.TIPI_IMPIANTO[tipo].icona} Si mette come <strong>${esc(R.etichettaTipo(specie, tipo).toLowerCase())}</strong>.</p>`}
            <p class="muted piccolo">${esc(R.infoImpianto(specie, tipo).quando)}</p>
            <label class="sc-quanti">Quanti ${tipo === 'seme' ? 'semi' : 'piantine'} hai già?
              <input type="number" inputmode="numeric" min="0" step="1" data-quanti="${specie}" value="${s.quanti || ''}" placeholder="non lo so: decidi tu"></label>
            <p class="muted piccolo">${s.quanti ? `Uso solo ${tipo === 'seme' ? 'i ' + s.quanti + ' semi' : 'le ' + s.quanti + ' piantine'} che hai: riempio i filari che bastano e il resto lo lascio libero.${(s.var || []).length > 1 ? ' Li divido in parti uguali tra i tipi scelti.' : ''}` : 'Lascia vuoto se devi ancora comprarli: riempio io i filari e ti dico quanti ne servono.'}</p>
            <details class="sc-misure" ${s.dist || s.file ? 'open' : ''}><summary>📏 Distanze: ${s.dist || s.file ? 'le hai decise tu' : 'decido io (tocca per cambiarle)'}</summary>
              <div class="sc-due"><label>Tra una pianta e l'altra (cm)
                <input type="number" inputmode="numeric" min="3" max="300" step="1" data-dist="${specie}" value="${s.dist || ''}" placeholder="${R.DISTANZE[specie] || 30} (la mia)"></label>
              <label>Tra una fila e l'altra (cm)
                <input type="number" inputmode="numeric" min="10" max="400" step="5" data-file="${specie}" value="${s.file || ''}" placeholder="${R.FILE_CM[specie] || 'come i filari'}${R.FILE_CM[specie] ? ' (la mia)' : ''}"></label></div>
              <p class="muted piccolo">Scrivi le misure che usi tu, per esempio quelle della bustina dei semi: il piano, il numero di piante e il disegno con le quote le seguono. Lascia vuoto per usare le mie. I filari restano dove sono: se chiedi più spazio tra le file, ne lascio qualcuno libero.</p></details>
            ${V.tipiDi(specie).length ? `<div class="etichetta">Quali tipi <span class="muted piccolo">(anche più di uno; se non scegli decido dopo)</span></div>
              ${V.tipiDi(specie).map((t) => `<div class="sc-gruppo"><span class="muted piccolo">${esc(t.nome)}</span><div class="sc-chips">${t.esempi.map((e) => `<button type="button" class="sc-chip ${(s.var || []).includes(e) ? 'on' : ''}" data-var="${esc(e)}" data-di="${specie}">${(s.var || []).includes(e) ? '✓ ' : ''}${esc(e)}</button>`).join('')}</div></div>`).join('')}` : ''}
          </div>` : ''}</div>`; }).join('')}</div>
      <div class="sc-fondo"><button class="btn grande" id="scVai" ${n && vuoti.length ? '' : 'disabled'}>✨ Prepara il piano${n ? ` (${n} ${n === 1 ? 'ortaggio' : 'ortaggi'})` : ''}</button>
        <button class="btn secondario grande" data-go="${indietro}">← Indietro</button></div>`, { indietro, attivo: 'lotto' });
    const tieni = (fn) => { const y = scrollY; fn(); ricorda(); elenco(); scrollTo(0, y); };
    $app.querySelectorAll('[data-sp]').forEach((x) => (x.onchange = () => tieni(() => { scelte[x.dataset.sp] = { ...(scelte[x.dataset.sp] || {}), on: x.checked }; })));
    $app.querySelectorAll('[data-tipo]').forEach((x) => (x.onclick = () => tieni(() => { scelte[x.dataset.di].tipo = x.dataset.tipo; })));
    $app.querySelectorAll('[data-dist]').forEach((x) => (x.onchange = () => tieni(() => { const v = Math.round(Number(x.value)); scelte[x.dataset.dist].dist = v >= 3 && v <= 300 ? v : 0; })));
    $app.querySelectorAll('[data-file]').forEach((x) => (x.onchange = () => tieni(() => { const v = Math.round(Number(x.value)); scelte[x.dataset.file].file = v >= 10 && v <= 400 ? v : 0; })));
    $app.querySelectorAll('[data-quanti]').forEach((x) => (x.onchange = () => tieni(() => { const v = Math.floor(Number(x.value)); scelte[x.dataset.quanti].quanti = v > 0 ? v : 0; })));
    $app.querySelectorAll('[data-var]').forEach((x) => (x.onclick = () => tieni(() => { const s = scelte[x.dataset.di]; const v = new Set(s.var || []); if (v.has(x.dataset.var)) v.delete(x.dataset.var); else v.add(x.dataset.var); s.var = [...v]; })));
    $app.querySelectorAll('[data-dove]').forEach((x) => (x.onclick = () => { const y = scrollY; dove = x.dataset.dove; try { sessionStorage.setItem(chiaveD, dove); } catch { /* pazienza */ }
      tutti = filariDi(dove); vuoti = tutti.filter(libero); elenco(); scrollTo(0, y); }));
    document.getElementById('scVai').onclick = () => { scrollTo(0, 0); proposta(); };
    const azT = document.getElementById('scAzzeraTutto'); if (azT) azT.onclick = () => azzeraLotto(l);
    const az = document.getElementById('scAzzera'); if (az) az.onclick = async () => {
      if (!(await cancellaPiano(tutti, dove === 'tutto' ? 'di tutto il lotto' : 'della metà ' + meta))) return;
      try { sessionStorage.removeItem(chiaveS); } catch { /* pazienza */ }
      render();
    };
  };

  let riempi = false; let passaggio = false;
  const proposta = () => {
    const lista = [];
    catalogo.forEach(({ specie }) => { const s = scelte[specie]; if (!s || !s.on) return; const tipo = R.tipiPer(specie).includes(s.tipo) ? s.tipo : R.tipoPredefinito(specie);
      const q = Number(s.quanti) > 0 ? Number(s.quanti) : 0;
      if (s.var && s.var.length) s.var.forEach((v) => lista.push({ specie, varieta: v, tipo, dist: s.dist || 0, file: s.file || 0, quanti: q ? Math.max(1, Math.floor(q / s.var.length)) : 0 })); else lista.push({ specie, varieta: null, tipo, dist: s.dist || 0, file: s.file || 0, quanti: q }); });
    const piano = R.pianoAutomatico({ filari: vuoti.map((f) => ({ id: f.id, nome: f.nome, nFori: foriDi(f), passo_cm: f.passo_cm || CONFIG.passoCm || 50 })), meta, scelte: lista, colture: S.dati.colture, oggi: oggi(), riempi,
      interfila: tutti.length ? Math.round(((dove === 'tutto' ? 20 : 10) * 100) / tutti.length) : 0 });
    // coltura di passaggio: nei filari lasciati liberi accanto a chi si allarga ci sta una lattuga, che si raccoglie prima che serva lo spazio
    // la lattuga va messa circa un mese prima della coltura vicina (o subito, se quel giorno è già passato)
    const quandoLattuga = (x) => { const da = R.aggiungiGiorni(x.data, -30); return R.prossimaData('lattuga', 'piantina', da > oggi() ? da : oggi()); };
    const adatti = piano.liberi.filter((x) => x.per && x.data && quandoLattuga(x) <= R.aggiungiGiorni(x.data, 15));
    const dataLattuga = adatti.length ? quandoLattuga(adatti[0]) : oggi();
    if (passaggio && !riempi) {
      adatti.forEach((x) => { const f = tutti.find((y) => y.id === x.filareId); const N = foriDi(f); const passo = f.passo_cm || CONFIG.passoCm || 50; const entro = R.aggiungiGiorni(x.data, 50);
        piano.righe.push({ filareId: f.id, filare: f.nome, specie: 'lattuga', varieta: null, tipo: 'piantina', data: quandoLattuga(x), fori: Array.from({ length: N }, (_, i) => i + 1), ogni: 1, dist: R.DISTANZE.lattuga,
          perForo: R.inFori('lattuga', passo).perForo, altezza: 0.3, motivo: `Di passaggio: va raccolta entro il ${corta(entro)}, prima che ${R.infoColtura(x.per).nome.toLowerCase()} si allarghi. Poi il filare resta libero.` });
        piano.note.push(`Filare ${tutti.indexOf(f) + 1}: lattuga di passaggio, da raccogliere entro il ${corta(entro)}.`); });
      piano.liberi = piano.liberi.filter((x) => !adatti.includes(x));
      piano.righe.sort((a, b) => tutti.findIndex((f) => f.id === a.filareId) - tutti.findIndex((f) => f.id === b.filareId));
    }
    const perFilare = (fid) => piano.righe.filter((r) => r.filareId === fid);
    const fitto = Math.max(...tutti.map(foriDi)) > 22;
    const interi = filariDi('tutto'); const nomeMeta = (m) => (m === 'invernale' ? '❄️ metà invernale' : '☀️ metà estiva');
    const colonna = (f, kk) => { const k = tutti.indexOf(f); const N = foriDi(f); const fuori = k < 0; const occupato = !fuori && !vuoti.includes(f); const celle = new Array(N + 1).fill(null);
      perFilare(f.id).forEach((r) => r.fori.forEach((i) => { celle[i] = r.specie; }));
      let h = ''; for (let i = 1; i <= N; i++) h += `<span class="p-foro ${celle[i] ? 'pieno prog' : ''} ${occupato ? 'occupato' : ''} ${fuori ? 'fuori' : ''}" ${celle[i] ? `style="--c:hsl(${tinta(celle[i])} 55% 45%)"` : ''}></span>`;
      return `<div class="p-riga ${kk > 0 && interi[kk - 1].meta !== f.meta ? 'sc-confine' : ''} ${fuori ? 'sc-fuori' : ''}"><span class="p-nome sc-num">${fuori ? '–' : k + 1}<small>${[...new Set(perFilare(f.id).map((r) => R.infoColtura(r.specie).icona))].join('') || (occupato ? '🔒' : '')}</small></span><div class="p-fori">${h}</div></div>`; };
    // righe uguali su filari vicini → una sola voce "Filari 1–3"
    const gruppi = [];
    piano.righe.forEach((r) => { const k = tutti.findIndex((f) => f.id === r.filareId); const u = gruppi[gruppi.length - 1]; const intero = r.fori[0] === 1 && perFilare(r.filareId).length === 1;
      if (u && intero && u.intero && u.specie === r.specie && u.varieta === r.varieta && u.a === k - 1) { u.a = k; u.piante += r.fori.length * r.perForo; } else gruppi.push({ ...r, da: k, a: k, intero, piante: r.fori.length * r.perForo }); });
    layout(titolo, `${schede}
      <div class="card evidenza"><strong>Ecco il piano che ti propongo.</strong>
        <p class="piccolo">Come nello schema: lo guardi dal parcheggio, muro a sinistra e rete a destra. Le colture alte stanno dove non tolgono il sole alle basse nelle ore calde. Tutto è "in programma" con la prima data utile.</p></div>
      <div class="card ${dove === 'tutto' ? 'sc-avviso' : ''}">${dove === 'tutto'
        ? `<strong>⚠️ Stai usando tutto il lotto per gli ortaggi ${meta === 'estiva' ? 'estivi' : 'invernali'}.</strong>
          <p class="piccolo">Programmo anche i filari liberi della <strong>${nomeMeta(altraMeta)}</strong>. Finché questi ortaggi sono in campo, lì non potrai mettere quelli ${altraMeta === 'estiva' ? 'estivi' : 'invernali'}.</p>
          <button type="button" class="link" id="scSoloMeta">No, usa solo la ${nomeMeta(meta)}</button>`
        : `<strong>Programmo solo la ${nomeMeta(meta)}.</strong>
          <p class="piccolo">La <strong>${nomeMeta(altraMeta)}</strong> non viene programmata: resta com'è (nel disegno è in grigio). ${haAltra ? 'Per quella apri la sua scheda qui sopra, oppure torna indietro e scegli "In tutto il lotto".' : ''}</p>`}</div>
      <div class="card piano"><div class="p-lati"><span>🧱 muro</span><span>↑ fondo del terreno</span><span>rete 🕸️</span></div>
        <div class="sc-meta-testa">${['invernale', 'estiva'].filter((m) => interi.some((f) => f.meta === m)).map((m) => `<span style="flex:${interi.filter((f) => f.meta === m).length}" class="${dove === 'tutto' || m === meta ? 'on' : ''}">${nomeMeta(m)}${dove === 'tutto' || m === meta ? '' : ': non la tocco'}</span>`).join('')}</div>
        <div class="p-colonne ${fitto || interi.length > 12 ? 'fitto' : ''} sc-anteprima">${interi.map(colonna).join('')}</div>
        <div class="p-lati"><span></span><span>↓ cancello e parcheggio</span><span></span></div></div>
      ${riempi || passaggio || piano.liberi.some((x) => x.perche.startsWith('Lasciato libero')) ? `<div class="card"><strong>Filari accanto agli ortaggi che si allargano</strong>
        <div class="sc-chips"><button type="button" class="sc-chip ${riempi ? '' : 'on'}" data-riempi="0">${riempi ? '' : '✓ '}↔️ Rispetta le distanze (consigliato)</button>
          <button type="button" class="sc-chip ${riempi ? 'on' : ''}" data-riempi="1">${riempi ? '✓ ' : ''}Riempi tutti i filari</button></div>
        <p class="muted piccolo">${riempi ? 'Nessun filare vuoto: le piante che si allargano stanno più strette del consigliato (vedi gli avvisi sotto).' : 'Lascio vuoto il filare accanto a chi ha bisogno di spazio. I fori dei tubi sono fissi: sulla fila ti dico solo "ogni foro" oppure "un foro sì e uno no".'}</p>
        ${!riempi && (adatti.length || passaggio) ? `<label class="check-riga"><input type="checkbox" id="scPassaggio" ${passaggio ? 'checked' : ''}> <span>🥬 <strong>Nel frattempo metti una lattuga nei filari liberi</strong><br><span class="muted piccolo">Quei filari servono solo quando le piante vicine si allargano, circa un mese e mezzo dopo il trapianto. La lattuga si mette ${dataLattuga <= oggi() ? 'adesso' : 'dal ' + corta(dataLattuga)} e si raccoglie prima. È una coltura di passaggio: poi il filare torna libero.</span></span></label>` : ''}</div>` : ''}
      ${(() => { const dq = disegnoQuoteFile({ filari: tutti.map((f) => ({ id: f.id, lunghezza_m: f.lunghezza_m, passo: f.passo_cm || CONFIG.passoCm || 50 })), righe: piano.righe,
          liberi: piano.liberi.map((x) => x.filareId), larghezzaCm: (dove === 'tutto' ? LOTTO_LARGO : META_LARGA) * 100, offsetCm: dove !== 'tutto' && meta === 'estiva' && interi.some((f) => f.meta === 'invernale') ? META_LARGA * 100 : 0 });
        return dq.svg ? `<details class="card dq-card tendina"><summary>📐 Disegno con le quote <span class="muted piccolo">filari a ${dq.inter} cm · tocca per aprire</span></summary>
          <p class="piccolo">Visto dal parcheggio: muro a sinistra, rete a destra, fondo in alto. Ogni pallino è una pianta, le righe tratteggiate sono i filari lasciati liberi. I filari sono a <strong>${dq.inter} cm</strong> uno dall'altro.</p>
          <div class="p-lati"><span>🧱 muro</span><span>↑ fondo</span><span>rete 🕸️</span></div>${dq.svg}
          <div class="scorri">${dq.tabella}</div>
          <p class="muted piccolo">"Dal bordo lato muro" è misurato dal bordo del tuo lotto dalla parte del muro. Le misure partono dal centro del filare.</p>
          <button type="button" class="btn secondario" id="dqStampa">🖨️ Stampa il piano</button></details>` : ''; })()}
      ${(() => { const sp = new Set(piano.righe.map((r) => r.specie)); const ff = R.FIORI_UTILI.filter((f) => f.con.some((k) => sp.has(k)));
        return ff.length ? `<details class="card tendina"><summary>🌼 Fiori utili <span class="muted piccolo">${ff.map((f) => f.nome.toLowerCase()).join(' e ')}</span></summary>
          <p class="muted piccolo">Non sono nel piano: si mettono in testa ai filari o tra le piante. Sono aiuti piccoli, non sostituiscono rotazione e controlli.</p>
          ${ff.map((f) => rigaFiore(f, [...sp])).join('')}</details>` : ''; })()}
      ${(() => { const sv = R.suggerimentiVicinato([...new Set(piano.righe.map((r) => r.specie))], tutti.map((f) => [...new Set(perFilare(f.id).map((r) => r.specie))]));
        return sv.length ? `<details class="card tendina" ${sv.some((x) => x.tipo === 'attento') ? 'open' : ''}><summary>🤝 Buoni e cattivi vicini <span class="muted piccolo">${sv.length} ${sv.length === 1 ? 'suggerimento' : 'suggerimenti'}${sv.some((x) => x.tipo === 'attento') ? ' · ⚠️ c\'è un avviso' : ''}</span></summary>
          <p class="muted piccolo">Sono suggerimenti: il piano non cambia da solo. Se vuoi seguirli, torna a scegliere gli ortaggi o usa "modifica a mano".</p>
          ${(() => { const pom = piano.righe.filter((r) => r.specie === 'pomodoro'); if (!pom.length || piano.righe.some((r) => r.specie === 'basilico')) return '';
            const perFila = pom.map((r) => r.fori.filter((_, i) => i % 3 === 1)); const tot = perFila.reduce((t, x) => t + x.length, 0); const nF = [...new Set(pom.map((r) => tutti.findIndex((f) => f.id === r.filareId) + 1))];
            const quando = R.prossimaData('basilico', 'piantina', pom[0].data > oggi() ? pom[0].data : oggi());
            return `<div class="vic idea"><strong>🌿 Come mettere il basilico tra i pomodori</strong>
              <ul class="elenco"><li>Una piantina di basilico <strong>ogni 3 pomodori</strong>: nei ${nF.length === 1 ? `filare ${nF[0]}` : `filari ${nF.join(', ')}`} vicino ai fori ${perFila[0].slice(0, 6).join(', ')}${perFila[0].length > 6 ? '…' : ''}.</li>
              <li>Non serve un foro suo: mettila a <strong>15–20 cm dal foro del pomodoro</strong>, dalla parte dove batte il sole, così beve dallo stesso gocciolatore.</li>
              <li>In tutto servono circa <strong>${tot} piantine</strong>.</li>
              <li>Mettile ${quando <= oggi() ? 'adesso' : 'dal ' + corta(quando)}, quando i pomodori hanno attecchito e le notti non sono più fresche.</li>
              <li>Cimalo spesso (togli le punte prima che fiorisca): resta basso e folto e non fa ombra al pomodoro.</li></ul>
              <p class="muted piccolo">Che il basilico aiuti il pomodoro è sostenuto da studi. Il modo di disporlo con i tubi a fori fissi è una mia proposta pratica: nel piano non occupa fori e non compare nello schema.</p></div>`; })()}
          ${sv.map((x) => `<div class="vic ${x.tipo}">${x.tipo === 'attento' ? '⚠️' : x.tipo === 'bene' ? '✅' : '💡'} ${esc(x.testo)} <span class="pill">${R.ETICHETTA_VICINATO[x.livello]}</span></div>`).join('')}</details>` : ''; })()}
      <div class="card"><h2>Dove va ogni ortaggio</h2>
        ${gruppi.map((g) => { const i = R.infoColtura(g.specie); const entro = R.entroQuando(g.specie, g.tipo, g.data);
          return `<div class="sc-voce" style="border-left:6px solid hsl(${tinta(g.specie)} 55% 45%)"><strong>${i.icona} ${esc(i.nome)}${g.varieta ? ' ' + esc(g.varieta) : ''}</strong> · ${g.da === g.a ? `filare ${g.da + 1}` : `filari ${g.da + 1}–${g.a + 1}`}${g.intero ? '' : ' (un tratto)'}
            <div class="piccolo">${R.TIPI_IMPIANTO[g.tipo].icona} ${esc(R.etichettaTipo(g.specie, g.tipo))} · ${g.data <= oggi() ? 'da mettere adesso' : 'dal ' + corta(g.data)}${entro ? ', ' + entro : ''}</div>
            <div class="piccolo">${(() => { const x = R.inFori(g.specie, (tutti.find((f) => f.id === g.filareId) || {}).passo_cm || CONFIG.passoCm || 50, g.dist).testo;
              return g.suMisura ? `📏 <strong>Uno ogni ${g.dist} cm, come hai deciso tu</strong> <span class="muted">(se usi il tubo forato: ${esc(x)})</span>` : `🕳️ <strong>${esc(x[0].toUpperCase() + x.slice(1))}</strong>`; })()} · circa ${Math.round(g.piante)} in tutto</div>
            <div class="muted piccolo">📍 ${esc(g.motivo)}</div></div>`; }).join('')}
        ${piano.liberi.map((x) => `<div class="sc-voce"><strong>Filare ${tutti.findIndex((f) => f.id === x.filareId) + 1}</strong><div class="muted piccolo">${esc(x.perche)}</div></div>`).join('')}
        ${piano.note.length ? `<div class="consiglio">${piano.note.map((x) => `<div>⚠️ ${esc(x)}</div>`).join('')}</div>` : ''}
        <p class="muted piccolo">Tra un filare e il successivo c'è la distanza che hai nel lotto (circa ${kg(Math.round((META_LARGA / filariDi('meta').length) * 100) / 100)} m).</p></div>
      <div class="card"><h2>Vuoi modificare qualcosa?</h2>
        <button class="btn grande" id="scSalva">✓ Va bene così: salva il piano ${dove === 'tutto' ? 'di tutto il lotto' : 'della metà ' + meta}</button>
        <button class="btn secondario grande" id="scModifica">✏️ Salva e modifica a mano</button>
        <button class="btn secondario grande" id="scIndietro">← Torna a scegliere gli ortaggi</button>
        <p class="muted piccolo">Con "modifica a mano" apri lo schema e sposti, togli o aggiungi quello che vuoi, foro per foro.</p></div>`, { indietro, attivo: 'lotto' });
    document.getElementById('scIndietro').onclick = () => { scrollTo(0, 0); elenco(); };
    const dqS = document.getElementById('dqStampa'); if (dqS) dqS.onclick = () => { dqS.closest('details').open = true; window.print(); };
    $app.querySelectorAll('[data-riempi]').forEach((x) => (x.onclick = () => { const y = scrollY; riempi = x.dataset.riempi === '1'; proposta(); scrollTo(0, y); }));
    const scP = document.getElementById('scPassaggio'); if (scP) scP.onchange = () => { const y = scrollY; passaggio = scP.checked; proposta(); scrollTo(0, y); };
    const sm = document.getElementById('scSoloMeta'); if (sm) sm.onclick = () => { dove = 'meta'; try { sessionStorage.setItem(chiaveD, dove); } catch { /* pazienza */ } tutti = filariDi(dove); vuoti = tutti.filter(libero); scrollTo(0, 0); proposta(); };
    const salva = async (poi) => {
      document.getElementById('scSalva').disabled = true; document.getElementById('scModifica').disabled = true;
      const ok = await conErrore(async () => { for (const r of piano.righe) { const f = tutti.find((x) => x.id === r.filareId);
        await db.inserisci('colture', { filare_id: f.id, lotto_id: f.lotto_id, specie: r.specie, varieta: r.varieta, tipo_impianto: r.tipo, data_impianto: r.data, stato: 'programmata',
          pacciamatura: !!R.haCopertura(f), fori: r.fori, quantita: Math.round(r.fori.length * r.perForo) }); }
        for (const x of piano.liberi.filter((y) => y.perche.startsWith('Lasciato libero'))) await db.aggiorna('filari', x.filareId, { note: `Lasciato libero per dare spazio: ${(/^Lasciato libero: (.+?) (vuole|si allarga)/.exec(x.perche) || [])[1] || 'ortaggio vicino'}.` });
        return true; });
      if (!ok) { document.getElementById('scSalva').disabled = false; document.getElementById('scModifica').disabled = false; return; }
      try { sessionStorage.removeItem(chiaveS); } catch { /* pazienza */ }
      invalida(); toast('Piano salvato ✓');
      if (poi === 'modifica') return vai(`#/piano/${l.id}?meta=${meta}`);
      const altra = altraMeta; if (dove === 'tutto') return vai(`#/lotto/${l.id}?meta=${meta}`);
      const altraVuota = S.dati.filari.some((f) => f.lotto_id === l.id && f.meta === altra && !S.dati.colture.some((c) => c.filare_id === f.id && c.stato !== 'finita'));
      if (altraVuota && await chiedi(`Piano della metà ${meta} salvato ✓\n\nVuoi configurare adesso anche la metà ${altra}?`, 'Sì, andiamo', 'No, salta')) return vai(`#/scegli/${l.id}?meta=${altra}`);
      vai(`#/lotto/${l.id}?meta=${meta}`);
    };
    document.getElementById('scSalva').onclick = () => salva('fine');
    document.getElementById('scModifica').onclick = () => salva('modifica');
  };
  elenco();
}

// ---------------------------------------------------------------------
// LOTTO
// ---------------------------------------------------------------------
// Su quale metà si sta lavorando: quella scelta l'ultima volta, altrimenti secondo la stagione
function metaCorrente() {
  const s = localStorage.getItem('orto-meta');
  if (s === 'invernale' || s === 'estiva') return s;
  const m = Number(oggi().slice(5, 7));
  return m >= 4 && m <= 9 ? 'estiva' : 'invernale';
}

function viewLotto(id, q = new URLSearchParams()) {
  const l = S.lotti.find((x) => String(x.id) === String(id));
  if (!l) return layout('Lotto', `<div class="card vuoto">Nessun lotto disponibile.</div>`, { attivo: 'lotto' });
  if (dueSezioni() && !inSezione(l)) cambiaSezione(eOliveto(l) ? 'oliveto' : 'orto');
  if (eOliveto(l)) return viewOliveto(l);
  if (S.lottoSel !== 'tutti' && String(S.lottoSel) !== String(l.id)) { S.lottoSel = String(l.id); localStorage.setItem('orto-lotto', S.lottoSel); }
  const d = S.dati;
  const filari = d.filari.filter((f) => f.lotto_id === l.id);
  const colture = d.colture.filter((c) => c.lotto_id === l.id);
  const anno = oggi().slice(0, 4);
  const kgAnno = d.raccolti.filter((r) => r.lotto_id === l.id && r.data.startsWith(anno)).reduce((s, r) => s + Number(r.kg), 0);
  const ultime = d.attivita.filter((a) => a.lotto_id === l.id && !T.eScorta(a)).slice(0, 8); // le scorte di semi sono salvate come note: qui non servono

  const blocco = (meta, titolo) => {
    const fs = filari.filter((f) => (f.meta || '') === meta);
    if (!fs.length && meta === '') return '';
    const scheda = (f) => {
      const cs = colture.filter((c) => c.filare_id === f.id && c.stato !== 'finita');
      const nf = foriDi(f);
      return `<div class="card filare">
        <div class="riga-tit"><strong>${esc(f.nome)}</strong><span class="muted piccolo">${f.lunghezza_m ? kg(f.lunghezza_m) + ' m' : ''}${nf ? ' · ' + nf + ' fori' : ''}</span>
          <button class="link" data-go="#/filare/${f.id}">Modifica</button></div>
        ${miniFori(f, cs)}
        ${cs.length ? cs.map((c) => `<a class="coltura-riga ${inProgramma(c) ? 'prog' : ''}" href="#/coltura/${c.id}">${etichetta(c)}
          <span class="muted piccolo">${quando(c)}${c.fori?.length ? ' · ' + c.fori.length + ' fori' : ''}</span></a>`).join('') : ''}
        ${cs.length ? `<p class="filare-pieno muted piccolo">✓ Filare occupato${nf ? ` · <button class="link" data-go="#/filare/${f.id}/disegno">cambia i fori</button>` : ''} · <button class="link" data-go="#/coltura/nuova?filare=${f.id}">aggiungi un'altra coltura</button></p>`
          : /^Lasciato libero/.test(f.note || '') ? `<p class="filare-pieno muted piccolo">↔️ ${esc(f.note)} <button class="link" data-go="#/coltura/nuova?filare=${f.id}">Usalo lo stesso</button></p>`
          : `<div class="riga-btn">${nf ? `<button class="btn secondario piccolo-btn" data-go="#/filare/${f.id}/disegno">✏️ Cosa metto?</button>` : ''}
          <button class="btn secondario piccolo-btn" data-go="#/coltura/nuova?filare=${f.id}">＋ Coltura</button></div>`}
      </div>`;
    };
    if (!fs.length) return `<h2 class="sez">${titolo}</h2><p class="muted piccolo">Nessun filare.</p>`;
    // quando nella metà c'è già qualcosa, i filari uguali e vicini si chiudono in una tendina sola
    const csDi = (f) => colture.filter((c) => c.filare_id === f.id && c.stato !== 'finita');
    if (!fs.some((f) => csDi(f).length)) return `<h2 class="sez">${titolo}</h2>${fs.map(scheda).join('')}`;
    const firma = (f) => { const cs = csDi(f); return cs.length ? cs.map((c) => `${c.specie}|${c.varieta || ''}|${inProgramma(c) ? 'p' : 'c'}`).sort().join('+') : /^Lasciato libero/.test(f.note || '') ? 'spazio' : 'libero'; };
    const gruppi = []; fs.forEach((f) => { const k = firma(f); const u = gruppi[gruppi.length - 1]; if (u && u.k === k) u.f.push(f); else gruppi.push({ k, f: [f] }); });
    const numero = (f) => (/(\d+)\s*$/.exec(f.nome) || [])[1] || f.nome;
    return `<h2 class="sez">${titolo}</h2><p class="muted piccolo">Tocca un gruppo per aprire i suoi filari.</p>${gruppi.map((g) => { const cs = csDi(g.f[0]); const n = g.f.length;
      const quali = n > 1 ? `Filari ${esc(numero(g.f[0]))}–${esc(numero(g.f[n - 1]))}` : `Filare ${esc(numero(g.f[0]))}`;
      const cosa = cs.length ? cs.map((c) => etichetta(c)).join(' + ') : g.k === 'spazio' ? (n > 1 ? '↔️ lasciati liberi per dare spazio' : '↔️ lasciato libero per dare spazio') : (n > 1 ? '▫️ liberi' : '▫️ libero');
      const piante = cs.length ? g.f.reduce((t, f) => t + csDi(f).reduce((a, c) => a + (Number(c.quantita) || 0), 0), 0) : 0;
      const stato = cs.length ? (cs.every((c) => inProgramma(c)) ? '📅 in programma' : `🌱 in campo${cs[0].data_impianto ? ' dal ' + fData(cs[0].data_impianto) : ''}`) : '';
      return `<details class="card filari-gruppo"><summary><strong>${quali}</strong> <span class="muted piccolo">${n > 1 ? n + ' filari' : ''}</span>
        <div class="fg-cosa">${cosa}</div><div class="muted piccolo">${[stato, piante ? `circa ${piante} ${cs.some((c) => c.tipo_impianto === 'seme') ? 'semi' : 'piante'} in tutto` : ''].filter(Boolean).join(' · ')}</div></summary>
        ${g.f.map(scheda).join('')}</details>`; }).join('')}`;
  };
  const finite = colture.filter((c) => c.stato === 'finita');
  let parte = q.get('meta') || localStorage.getItem('orto-meta') || metaCorrente();
  if (!['invernale', 'estiva', 'tutto'].includes(parte)) parte = metaCorrente();
  if (q.get('meta')) localStorage.setItem('orto-meta', parte);
  const nInv = filari.filter((f) => f.meta === 'invernale').length; const nEst = filari.filter((f) => f.meta === 'estiva').length;

  const conf = [l.irrigazione && R.OPZIONI.irrigazione[l.irrigazione], l.telo && l.telo !== 'nessuno' && R.OPZIONI.telo[l.telo],
    l.pacciamatura && l.pacciamatura !== 'nessuna' && R.OPZIONI.pacciamatura[l.pacciamatura]].filter(Boolean);
  layout(l.nome, `
    ${!l.configurato ? `<div class="card evidenza"><h2>🧭 Lotto da preparare</h2>
      <p>Imposta filari, irrigazione, telo e pacciamatura: il sito crea lo schema del lotto.</p>
      <button class="btn grande" data-go="#/configura/${l.id}">Configura il lotto</button></div>` : ''}
    <div class="card info-lotto">
      <div><strong>${l.superficie_m2 || '–'} m²</strong><span class="muted piccolo">${esc((l.descrizione || '').replace(/attacco\s+(A\d+)/i, 'rubinetto dell\'acqua $1'))}</span></div>
      <div><strong>${kg(kgAnno)} kg</strong><span class="muted piccolo">raccolti nel ${anno}</span></div>
      ${isAdmin() ? `<div><span class="muted piccolo">Assegnato a</span> ${esc(chiDi(l) || 'nessuno')}</div>` : ''}
      ${l.configurato ? `<div class="largo"><span class="muted piccolo">${esc(conf.join(' · ') || 'Configurato')}</span>
        <button class="link" data-go="#/configura/${l.id}">Cambia impostazioni</button></div>` : ''}
    </div>
    ${l.configurato ? (() => { const a = R.acquaLotto(l, S.dati.filari, R.et0Recente(S.meteo, oggi()));
      return `<details class="card acqua-lotto"><summary>💧 Quanta acqua serve a questo lotto${a.litri != null ? `: circa <strong>${a.litri.toFixed(1).replace('.', ',')} litri per m²</strong> al giorno` : ''}</summary>
        <ul class="elenco">${a.note.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        ${a.litriLotto ? `<p>Per tutto il lotto: circa <strong>${a.litriLotto} litri al giorno</strong> (calcolato sull'evaporazione degli ultimi tre giorni).</p>` : '<p class="muted piccolo">La quantità in litri compare quando è disponibile il meteo degli ultimi giorni.</p>'}
        <p class="muted piccolo">Stima indicativa: cambia da sola se modifichi telo, pacciamatura o irrigazione in "Cambia impostazioni". Le colture che vogliono più o meno acqua sono indicate nei promemoria e nella guida.</p></details>`; })() : ''}
    <div class="etichetta">Su quale parte lavori adesso?</div>
    <div class="parti">
      <button class="parte inv ${parte === 'invernale' ? 'on' : ''}" data-go="#/lotto/${l.id}?meta=invernale">❄️ Invernale<small>verso il muro · ${nInv} ${nInv === 1 ? 'filare' : 'filari'}</small></button>
      <button class="parte est ${parte === 'estiva' ? 'on' : ''}" data-go="#/lotto/${l.id}?meta=estiva">☀️ Estiva<small>verso la rete · ${nEst} ${nEst === 1 ? 'filare' : 'filari'}</small></button>
      <button class="parte tutto ${parte === 'tutto' ? 'on' : ''}" data-go="#/lotto/${l.id}?meta=tutto">Tutto</button>
    </div>
    ${(parte === 'tutto' ? ['invernale', 'estiva'] : [parte]).map((m) => { const fm = filari.filter((f) => f.meta === m); if (!fm.length) return '';
      const cm = colture.filter((c) => c.stato !== 'finita' && fm.some((f) => f.id === c.filare_id)); const prog = cm.filter(inProgramma).length; const campo = cm.length - prog;
      const pieni = fm.filter((f) => cm.some((c) => c.filare_id === f.id)).length; const apposta = fm.filter((f) => /^Lasciato libero/.test(f.note || '') && !cm.some((c) => c.filare_id === f.id)).length; const nomeM = m === 'invernale' ? '❄️ invernale' : '☀️ estiva';
      if (!cm.length) return `<button class="btn grande piano-btn" data-go="#/piano/${l.id}?meta=${m}">🗺️ Pianifica la parte ${m}</button>`;
      return `<div class="card stato-piano"><strong>✅ Piano della metà ${nomeM} fatto</strong>
        <p class="piccolo">${pieni} filari su ${fm.length} occupati${apposta ? `, ${apposta} lasciati liberi apposta` : ''}${prog ? ` · ${prog} ${prog === 1 ? 'coltura' : 'colture'} ancora da mettere` : ''}${campo ? ` · ${campo} già in campo` : ''}.</p>
        ${prog ? `<button class="btn grande" data-go="#/piantato">🌱 Ho piantato: segna e prepara la lista</button>` : ''}
        <button class="btn secondario" data-go="#/piano/${l.id}?meta=${m}">🗺️ Vedi o modifica il piano</button>
        ${prog ? `<button class="btn pericolo piccolo-btn" data-rifai="${m}">🗑️ Cancella questo piano e rifallo</button>` : ''}</div>`; }).join('')}
    ${parte !== 'estiva' ? blocco('invernale', '❄️ Metà invernale (verso il muro)') : ''}
    ${parte === 'tutto' ? '<div class="riga-divisoria"><span>— dal muro verso la rete: qui finisce l\'invernale e comincia l\'estiva —</span></div>' : ''}
    ${parte !== 'invernale' ? blocco('estiva', '☀️ Metà estiva (verso la rete)') : ''}
    ${blocco('', 'Altri filari')}
    <button class="btn grande" data-go="#/filare/nuovo?lotto=${l.id}">＋ Aggiungi filare</button>
    ${finite.length ? `<details class="card"><summary>Colture finite (${finite.length}) — servono per la rotazione</summary>
      ${finite.map((c) => `<a class="coltura-riga" href="#/coltura/${c.id}">${etichetta(c)}
        <span class="muted piccolo">${fData(c.data_impianto)} → ${fData(c.data_fine)} · ${esc(filari.find((f) => f.id === c.filare_id)?.nome || '')}</span></a>`).join('')}</details>` : ''}
    <h2 class="sez">Ultime attività</h2>
    ${listaAttivita(ultime)}
    ${bloccoCambiaLotto(l)}
    ${isAdmin() && l.configurato ? '<p class="centro-testo azzera-fondo"><button class="link pericolo-link" id="lAzzera">🗑️ Azzera tutto il lotto</button><br><span class="muted piccolo">Cancella filari, colture e distanze. Serve solo per ripartire da zero.</span></p>' : ''}
  `, { attivo: 'lotto', indietro: null });
  attivaCambiaLotto(l);
  const lAz = document.getElementById('lAzzera'); if (lAz) lAz.onclick = () => azzeraLotto(l);
  $app.querySelectorAll('[data-rifai]').forEach((x) => (x.onclick = async () => { const m = x.dataset.rifai;
    if (await cancellaPiano(filari.filter((f) => f.meta === m), `della metà ${m}`)) vai(`#/scegli/${l.id}?meta=${m}`); }));
}

const iconaScad = (tipo) => (tipo === 'raccolta' ? '🧺' : tipo === 'impianto' ? '📅' : R.TIPI_ATTIVITA[tipo].icona);
const inProgramma = (c) => c.stato === 'programmata';
const quando = (c) => (inProgramma(c) ? `📅 in programma per il ${fData(c.data_impianto)}` : `dal ${fData(c.data_impianto)} · ${R.giorniTra(c.data_impianto, oggi())} g`);

async function segnaPiantata(c) {
  const r = await conErrore(() => db.aggiorna('colture', c.id, { stato: 'attiva', data_impianto: oggi() }));
  if (r) { invalida(); toast('Segnata come piantata oggi ✓'); }
  return r;
}

function listaAttivita(lista, { cancella = true } = {}) {
  if (!lista.length) return '<div class="card vuoto">Ancora nessuna attività.</div>';
  const d = S.dati;
  const html = `<div class="card lista">${lista.map((a) => {
    const t = R.TIPI_ATTIVITA[a.tipo];
    const c = a.coltura_id && d.colture.find((x) => x.id === a.coltura_id);
    const f = !c && a.filare_id && d.filari.find((x) => x.id === a.filare_id);
    const dove = c ? etichetta(c) : f ? esc(f.nome) : 'Tutto il lotto';
    return `<div class="att"><span class="att-ic">${t.icona}</span><div><strong>${t.label}</strong> · ${dove}
      <div class="muted piccolo">${fData(a.data)}${a.note ? ' · ' + esc(a.note) : ''}</div></div>
      ${cancella ? `<button class="icona-btn piccolo" data-del-att="${a.id}" aria-label="Elimina">✕</button>` : ''}</div>`;
  }).join('')}</div>`;
  setTimeout(() => document.querySelectorAll('[data-del-att]').forEach((b) => (b.onclick = async () => {
    if (!(await chiedi('Eliminare questa attività?'))) return;
    if (await conErrore(() => db.elimina('attivita', Number(b.dataset.delAtt))) !== undefined) {
      S.dati.attivita = S.dati.attivita.filter((x) => x.id !== Number(b.dataset.delAtt)); toast('Eliminata'); render();
    }
  })));
  return html;
}

// ---------------------------------------------------------------------
// FILARE
// ---------------------------------------------------------------------
function viewFormFilare(id, q) {
  const f = id ? S.dati.filari.find((x) => String(x.id) === String(id)) : null;
  const lottoId = f ? f.lotto_id : Number(q.get('lotto'));
  const l = S.lotti.find((x) => x.id === lottoId);
  if (!l) return vai('#/lotto');
  const n = S.dati.filari.filter((x) => x.lotto_id === lottoId).length + 1;
  const meta = f?.meta || 'estiva';
  const lottoF = l;
  layout(f ? 'Modifica filare' : 'Nuovo filare', `
    <form class="card" id="form">
      <label>Nome<input id="nome" required value="${esc(f?.nome || 'Filare ' + n)}"></label>
      <div class="etichetta">Metà del lotto</div>
      <div class="scelte" data-gruppo="meta">
        <button type="button" data-val="invernale" class="${meta === 'invernale' ? 'on' : ''}">❄️ Invernale<br><span class="piccolo">verso il muro</span></button>
        <button type="button" data-val="estiva" class="${meta === 'estiva' ? 'on' : ''}">☀️ Estiva<br><span class="piccolo">verso la rete</span></button>
      </div>
      <label>Lunghezza (m)<input id="lung" type="number" inputmode="decimal" step="0.5" min="0.5" value="${f?.lunghezza_m ?? ''}"></label>
      <label>Distanza tra i fori (cm)<input id="passo" type="number" inputmode="numeric" min="10" max="100" value="${f?.passo_cm ?? lottoF.passo_cm ?? CONFIG.passoCm ?? 50}"></label>
      <label>Numero di fori <span class="muted piccolo">(vuoto = calcolato dalla lunghezza)</span><input id="fori" type="number" inputmode="numeric" min="1" max="300" value="${f?.fori ?? ''}"></label>
      <label>Telo pacciamante<select id="telo">${Object.entries(R.OPZIONI.telo).map(([k, t]) => `<option value="${k}" ${(f?.telo ?? lottoF.telo ?? 'nessuno') === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label>Pacciamatura naturale<select id="pacc">${Object.entries(R.OPZIONI.pacciamatura).map(([k, t]) => `<option value="${k}" ${(f?.pacciamatura ?? lottoF.pacciamatura ?? 'nessuna') === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label>Ordine (1 = più vicino al muro)<input id="ordine" type="number" inputmode="numeric" value="${f?.ordine ?? n}"></label>
      <label>Note<textarea id="note" rows="2">${esc(f?.note || '')}</textarea></label>
      <button class="btn grande" type="submit">Salva</button>
      ${f ? '<button type="button" class="btn pericolo" id="del">Elimina filare</button>' : ''}
    </form>`, { indietro: `#/lotto/${lottoId}`, attivo: 'lotto' });
  attivaScelte();
  document.getElementById('form').onsubmit = async (e) => {
    e.preventDefault();
    const riga = {
      lotto_id: lottoId, nome: document.getElementById('nome').value.trim(), meta: valoreScelta('meta'),
      lunghezza_m: Number(document.getElementById('lung').value) || null,
      ordine: Number(document.getElementById('ordine').value) || 0, note: document.getElementById('note').value.trim() || null,
      passo_cm: Number(document.getElementById('passo').value) || null,
      telo: document.getElementById('telo').value, pacciamatura: document.getElementById('pacc').value,
    };
    riga.fori = Number(document.getElementById('fori').value) || (riga.lunghezza_m && riga.passo_cm ? numFori(riga.lunghezza_m, riga.passo_cm) : null);
    const r = await conErrore(() => (f ? db.aggiorna('filari', f.id, riga) : db.inserisci('filari', riga)));
    if (r) { invalida(); toast('Salvato'); vai(`#/lotto/${lottoId}`); }
  };
  const del = document.getElementById('del');
  if (del) del.onclick = async () => {
    if (!(await chiedi('Eliminare il filare con tutte le sue colture, attività e raccolti?'))) return;
    if (await conErrore(() => db.elimina('filari', f.id)) !== undefined) { invalida(); toast('Eliminato'); vai(`#/lotto/${lottoId}`); }
  };
}

// Gruppi di bottoni a scelta singola
function attivaScelte(onChange) {
  document.querySelectorAll('.scelte').forEach((g) => g.querySelectorAll('button[data-val]').forEach((b) => (b.onclick = () => {
    g.querySelectorAll('button').forEach((x) => x.classList.remove('on'));
    b.classList.add('on');
    if (onChange) onChange(g.dataset.gruppo, b.dataset.val);
  })));
}
const valoreScelta = (gruppo) => document.querySelector(`.scelte[data-gruppo="${gruppo}"] button.on`)?.dataset.val ?? null;

// ---------------------------------------------------------------------
// COLTURA
// ---------------------------------------------------------------------
function viewFormColtura(id, q) {
  const c = id ? S.dati.colture.find((x) => String(x.id) === String(id)) : null;
  const filareId = c ? c.filare_id : Number(q.get('filare'));
  const f = S.dati.filari.find((x) => x.id === filareId);
  if (!f) return vai('#/lotto');
  const mese = Number(oggi().slice(5, 7));
  const tutte = Object.entries(R.COLTURE);
  const delMese = tutte.filter(([, x]) => x.semina.includes(mese) || x.trapianto.includes(mese));
  const altre = tutte.filter(([, x]) => !(x.semina.includes(mese) || x.trapianto.includes(mese)));
  let specie = c?.specie || q.get('specie') || '';
  const sugg = c ? [] : R.suggerimentiFilare({ filare: f, filari: S.dati.filari, colture: S.dati.colture, oggi: oggi() });
  const coperto = c ? c.pacciamatura : R.haCopertura(f);
  const dataIniz = c?.data_impianto || (specie && R.COLTURE[specie] ? R.prossimaData(specie, undefined, oggi()) : oggi());
  const statoIniz = c ? (c.stato === 'programmata' ? 'programmata' : 'attiva') : (q.get('stato') || (dataIniz > oggi() ? 'programmata' : 'attiva'));
  const bottoni = (lista) => lista.map(([k, x]) => `<button type="button" data-val="${k}" class="${k === specie ? 'on' : ''}">${x.icona}<br>${esc(x.nome)}</button>`).join('');

  layout(c ? 'Modifica coltura' : 'Nuova coltura', `
    <form class="card" id="form">
      <p class="muted piccolo">${esc(f.nome)} · ${f.meta === 'invernale' ? 'metà invernale' : f.meta === 'estiva' ? 'metà estiva' : ''}</p>
      ${sugg.length ? `<div class="etichetta">⭐ Consigliate per questo filare</div>
        <div class="scelte specie">${sugg.map((x) => { const i = R.infoColtura(x.specie);
          return `<button type="button" data-val="${x.specie}" title="${esc(x.motivo)}">${i.icona}<br>${esc(i.nome)}</button>`; }).join('')}</div>` : ''}
      <div class="etichetta">Coltura ${delMese.length ? '<span class="muted piccolo">— prima quelle di ' + R.MESI[mese - 1] + '</span>' : ''}</div>
      <div class="scelte specie" data-gruppo="specie">${bottoni(delMese)}</div>
      <details ${specie && altre.some(([k]) => k === specie) ? 'open' : ''}><summary>Altre colture</summary><div class="scelte specie" data-gruppo="specie2">${bottoni(altre)}
        <button type="button" data-val="__altra" class="${specie && !R.COLTURE[specie] ? 'on' : ''}">🌱<br>Altra…</button></div></details>
      <label id="lblAltra" class="${specie && !R.COLTURE[specie] ? '' : 'nascosto'}">Nome coltura<input id="altra" value="${esc(specie && !R.COLTURE[specie] ? specie : '')}"></label>
      <button type="button" class="btn secondario grande aiuto" id="aiutoForm">🙋 Serve aiuto? Ti spiego come si pianta</button>
      <label>Varietà<input id="varieta" list="listaVarieta" autocomplete="off" value="${esc(c?.varieta || '')}" placeholder="es. San Marzano, Cuore di bue, rampicante…"></label>
      <datalist id="listaVarieta"></datalist>
      <div id="tipoVarieta"></div>
      <div class="etichetta">Cosa metti</div>
      <div class="scelte colonna" data-gruppo="tipo" id="tipiBox"></div>
      <div class="etichetta">È già in campo?</div>
      <div class="scelte" data-gruppo="stato">
        <button type="button" data-val="attiva" class="${statoIniz === 'attiva' ? 'on' : ''}">🌱 Sì, già messa</button>
        <button type="button" data-val="programmata" class="${statoIniz === 'programmata' ? 'on' : ''}">📅 No, è in programma</button>
      </div>
      <label><span id="lblData">${statoIniz === 'programmata' ? 'Data prevista' : 'Data di semina o trapianto'}</span><input id="data" type="date" value="${dataIniz}" required></label>
      <label>Quantità di piante <span class="muted piccolo">(facoltativa: la conta il disegno dei fori)</span><input id="quantita" type="number" inputmode="numeric" min="1" value="${c?.quantita ?? ''}"></label>
      <div class="etichetta">Telo o pacciamatura <span class="muted piccolo">(con sì, niente promemoria di sarchiatura)</span></div>
      <div class="scelte" data-gruppo="pacc">
        <button type="button" data-val="si" class="${coperto ? 'on' : ''}">Sì</button>
        <button type="button" data-val="no" class="${!coperto ? 'on' : ''}">No</button>
      </div>
      <label>Note<textarea id="note" rows="2">${esc(c?.note || '')}</textarea></label>
      <div id="avvisi"></div>
      <button class="btn grande" type="submit">Salva</button>
    </form>`, { indietro: c ? `#/coltura/${c.id}` : `#/lotto/${f.lotto_id}`, attivo: 'lotto' });

  let tipoSel = c?.tipo_impianto || (specie && R.COLTURE[specie] ? R.tipoPredefinito(specie) : 'piantina');
  const disegnaTipi = () => {
    const sp = R.COLTURE[specie] ? specie : null;
    const tipi = sp ? R.tipiPer(sp) : ['piantina', 'seme'];
    if (!tipi.includes(tipoSel)) tipoSel = sp ? R.tipoPredefinito(sp) : tipi[0];
    const box = document.getElementById('tipiBox');
    box.innerHTML = tipi.map((t) => `<button type="button" data-val="${t}" class="${t === tipoSel ? 'on' : ''}">${R.TIPI_IMPIANTO[t].icona} <strong>${esc(sp ? R.etichettaTipo(sp, t) : R.TIPI_IMPIANTO[t].label)}</strong>
      ${sp ? `<br><span class="piccolo">${esc(R.infoImpianto(sp, t).quando)}</span>` : ''}</button>`).join('');
    box.querySelectorAll('button').forEach((b) => (b.onclick = () => {
      tipoSel = b.dataset.val; disegnaTipi();
      if (!c && sp) { const d = R.prossimaData(sp, tipoSel, oggi()); document.getElementById('data').value = d;
        document.querySelectorAll('.scelte[data-gruppo="stato"] button').forEach((x) => x.classList.toggle('on', x.dataset.val === (d > oggi() ? 'programmata' : 'attiva')));
        document.getElementById('lblData').textContent = d > oggi() ? 'Data prevista' : 'Data di semina o trapianto'; }
      aggiornaAvvisi();
    }));
  };
  const aggiornaAvvisi = () => {
    const sp = specie === '__altra' ? document.getElementById('altra').value.trim() : specie;
    const box = document.getElementById('avvisi');
    if (!sp) { box.innerHTML = ''; return; }
    const av = R.avvisiNuovaColtura({ specie: sp, data: document.getElementById('data').value || oggi(),
      tipoImpianto: tipoSel === 'seme' ? 'seme' : 'piantina', filareId, colture: S.dati.colture.filter((x) => !c || x.id !== c.id) });
    const info = R.COLTURE[sp];
    const motivo = sugg.find((x) => x.specie === sp)?.motivo;
    const dist = foriDi(f) ? consiglioDistanza(sp, f.passo_cm || CONFIG.passoCm || 50) : '';
    box.innerHTML = av.map((a) => `<div class="avviso">⚠️ ${esc(a)}</div>`).join('') +
      (motivo ? `<div class="consiglio">⭐ ${esc(motivo)}</div>` : '') +
      (info && info.consigli.length ? `<div class="consiglio">💡 ${esc(info.consigli[0])}</div>` : '') +
      (dist ? `<div class="consiglio">📏 ${esc(dist)}</div>` : '') +
      (info ? (() => { const z = R.zonaConsigliata(sp, f.meta); const okZ = z.ovunque || (R.inZona(sp, f.meta, posFilare(f)) && f.meta === z.parte);
        const dU = R.prossimaData(sp, tipoSel, oggi()); const mm = dU <= oggi() ? R.meteoPerImpianto(sp, tipoSel, S.meteo, oggi()) : null;
        return `<div class="${okZ ? 'consiglio' : 'avviso'}">📍 ${okZ ? 'Posizione giusta per sole e vento.' : 'Posizione consigliata: metà ' + z.parte + '. ' + esc(z.motivo)}</div>` +
          (mm ? `<div class="${mm.livello ? 'avviso' : 'consiglio'}">🌦️ ${esc(mm.sintesi)}${mm.livello ? ': ' + esc(mm.motivi[0]) : '.'}</div>` : '') +
          `<p class="centro-testo">${bottoneInfo(sp, { filare: f, tipo: tipoSel, testo: 'Tutte le informazioni su ' + info.nome.toLowerCase() })}</p>`; })() : '');
  };
  document.getElementById('aiutoForm').onclick = () => (R.COLTURE[specie] ? apriAiuto(specie, document.getElementById('varieta').value) : toast('Scegli prima la coltura', 'errore'));
  // suggerimenti di varietà per la coltura scelta e, se la riconosco, cosa cambia per quel tipo
  const aggiornaVarieta = () => {
    document.getElementById('listaVarieta').innerHTML = V.esempiDi(specie).map((x) => `<option value="${esc(x)}">`).join('');
    const t = V.riconosci(specie, document.getElementById('varieta').value); const tipi = V.tipiDi(specie);
    document.getElementById('tipoVarieta').innerHTML = t ? `<div class="consiglio"><strong>🏷️ ${esc(t.nome)}.</strong> ${esc(t.cambia[0])} ${t.cambia[1] ? esc(t.cambia[1]) : ''}</div>`
      : tipi.length > 1 ? `<p class="muted piccolo">Tipi: ${tipi.map((x) => esc(x.nome.toLowerCase())).join(' · ')}. Scrivi la varietà e ti dico cosa cambia.</p>` : '';
  };
  document.getElementById('varieta').addEventListener('input', aggiornaVarieta);
  new MutationObserver(aggiornaVarieta).observe(document.querySelector('.scelte.specie'), { attributes: true, subtree: true, attributeFilter: ['class'] });
  const sp2 = document.querySelector('.scelte[data-gruppo="specie2"]'); if (sp2) new MutationObserver(aggiornaVarieta).observe(sp2, { attributes: true, subtree: true, attributeFilter: ['class'] });
  setTimeout(aggiornaVarieta, 0);
  // le due griglie di specie si comportano come un gruppo unico
  document.querySelectorAll('.scelte.specie button').forEach((b) => (b.onclick = () => {
    document.querySelectorAll('.scelte.specie button').forEach((x) => x.classList.remove('on'));
    b.classList.add('on'); specie = b.dataset.val;
    document.getElementById('lblAltra').classList.toggle('nascosto', specie !== '__altra');
    if (!c && R.COLTURE[specie]) { // propone la prima data utile e, se è nel futuro, la mette "in programma"
      const tipo = R.tipoPredefinito(specie); const d = R.prossimaData(specie, tipo, oggi());
      document.getElementById('data').value = d; tipoSel = tipo;
      document.querySelectorAll('.scelte[data-gruppo="stato"] button').forEach((x) => x.classList.toggle('on', x.dataset.val === (d > oggi() ? 'programmata' : 'attiva')));
      document.getElementById('lblData').textContent = d > oggi() ? 'Data prevista' : 'Data di semina o trapianto';
    }
    disegnaTipi(); aggiornaAvvisi();
  }));
  if (specie && !R.COLTURE[specie]) specie = '__altra';
  document.querySelectorAll('.scelte:not(.specie):not(#tipiBox)').forEach((g) => g.querySelectorAll('button').forEach((b) => (b.onclick = () => {
    g.querySelectorAll('button').forEach((x) => x.classList.remove('on')); b.classList.add('on');
    if (g.dataset.gruppo === 'stato') document.getElementById('lblData').textContent = b.dataset.val === 'programmata' ? 'Data prevista' : 'Data di semina o trapianto';
    aggiornaAvvisi();
  })));
  document.getElementById('data').onchange = aggiornaAvvisi;
  document.getElementById('altra').oninput = aggiornaAvvisi;
  disegnaTipi(); aggiornaAvvisi();

  document.getElementById('form').onsubmit = async (e) => {
    e.preventDefault();
    const sp = specie === '__altra' ? document.getElementById('altra').value.trim().toLowerCase() : specie;
    if (!sp) { toast('Scegli la coltura', 'errore'); return; }
    const riga = {
      filare_id: filareId, lotto_id: f.lotto_id, specie: sp,
      varieta: document.getElementById('varieta').value.trim() || null,
      tipo_impianto: tipoSel, data_impianto: document.getElementById('data').value,
      quantita: Number(document.getElementById('quantita').value) || null,
      pacciamatura: valoreScelta('pacc') === 'si', note: document.getElementById('note').value.trim() || null,
    };
    if (!c || c.stato !== 'finita') riga.stato = valoreScelta('stato') || 'attiva';
    if (riga.stato === 'attiva' && riga.data_impianto > oggi()) { toast('Una coltura già in campo non può avere una data futura: scegli "in programma"', 'errore'); return; }
    const r = await conErrore(() => (c ? db.aggiorna('colture', c.id, riga) : db.inserisci('colture', riga)));
    if (r) { invalida(); toast(c ? 'Salvato' : 'Ora tocca i fori dove la metti'); vai(!c && foriDi(f) ? `#/filare/${f.id}/disegno?coltura=${r.id}` : `#/coltura/${r.id}`); }
  };
}

function viewColtura(id) {
  const c = S.dati.colture.find((x) => String(x.id) === String(id));
  if (!c) return vai('#/lotto');
  const info = R.infoColtura(c.specie);
  const f = S.dati.filari.find((x) => x.id === c.filare_id);
  const eta = R.giorniTra(c.data_impianto, oggi());
  const att = S.dati.attivita.filter((a) => a.coltura_id === c.id || (!a.coltura_id && a.filare_id === c.filare_id) ||
    (!a.coltura_id && !a.filare_id && a.lotto_id === c.lotto_id)).filter((a) => a.data >= c.data_impianto);
  const racc = S.dati.raccolti.filter((r) => r.coltura_id === c.id);
  const tot = racc.reduce((s, r) => s + Number(r.kg), 0);
  const scad = c.stato === 'attiva' ? R.prossimeScadenze({ colture: [c], attivita: S.dati.attivita, oggi: oggi(), giorni: 21, ricorrenze: S.dati.ricorrenze || [], filari: S.dati.filari }).filter((x) => x.coltura).slice(0, 6) : [];

  layout(info.nome, `
    <div class="card">
      <div class="riga-tit"><h2>${etichetta(c)}</h2>${bottoneInfo(c.specie, { filare: f, tipo: c.tipo_impianto })}</div>
      <p class="muted">${esc(f?.nome || '')} · ${R.TIPI_IMPIANTO[c.tipo_impianto]?.icona || ''} ${esc(R.etichettaTipo(c.specie, c.tipo_impianto).toLowerCase())} · ${inProgramma(c) ? `📅 in programma per il ${fData(c.data_impianto)} (${c.tipo_impianto === 'seme' ? 'semina' : 'trapianto'})` : `${c.tipo_impianto === 'seme' ? 'seminata' : 'trapiantata'} il ${fData(c.data_impianto)} (${eta} giorni)`}
        ${c.fori?.length ? ' · ' + c.fori.length + ' fori' : c.quantita ? ' · ' + c.quantita + ' piante' : ''}${c.pacciamatura ? ' · con telo o pacciamatura' : ''}</p>
      ${inProgramma(c) ? bottoneAiuto(c.specie, undefined, c.varieta || '') : ''}
      ${eOliveto(S.lotti.find((x) => x.id === c.lotto_id)) ? '' : `<p class="piccolo"><strong>Acqua:</strong> ${V.ETICHETTA_ACQUA[V.bisognoAcqua(c.specie, c.varieta).livello]}. ${esc(V.bisognoAcqua(c.specie, c.varieta).nota)}</p>`}
      ${V.riconosci(c.specie, c.varieta) ? schedaTipo(V.riconosci(c.specie, c.varieta), false, c.specie) : ''}
      ${c.stato === 'finita' ? `<p class="pill">Finita il ${fData(c.data_fine)}</p>` : ''}
      ${c.note ? `<p>${esc(c.note)}</p>` : ''}
      ${inProgramma(c) ? `<div class="riga-btn"><button class="btn grande" id="piantata">🌱 ${c.tipo_impianto === 'seme' ? 'Seminata' : 'Piantata'} oggi</button></div>
        <p class="muted piccolo">Finché è in programma non genera promemoria di lavori. Se l'hai messa in un altro giorno, usa Modifica.</p>` : `<div class="riga-btn">
        <button class="btn" data-go="#/registra?coltura=${c.id}">＋ Attività</button>
        ${info.raccolta.length || !R.COLTURE[c.specie] ? `<button class="btn raccolto" data-go="#/raccolto?coltura=${c.id}">🧺 Raccolto</button>` : ''}
        <button class="btn secondario" data-go="#/diario?coltura=${c.id}&nuova=1">📷 Foto</button>
      </div>`}
    </div>
    ${scad.length ? `<h2 class="sez">Prossimi lavori</h2><div class="card lista">${scad.map((s) => `<div class="att"><span class="att-ic">${iconaScad(s.tipo)}</span>
      <div><strong>${s.data <= oggi() ? 'Oggi' : fData(s.data)}</strong> · ${esc(s.testo)}</div></div>`).join('')}</div>` : ''}
    <h2 class="sez">Raccolti <span class="badge">${kg(tot)} kg</span></h2>
    ${racc.length ? `<div class="card lista">${racc.map((r) => `<div class="att"><span class="att-ic">🧺</span><div><strong>${kg(r.kg)} kg</strong>
      <div class="muted piccolo">${fData(r.data)}${r.note ? ' · ' + esc(r.note) : ''}</div></div>
      <button class="icona-btn piccolo" data-del-racc="${r.id}" aria-label="Elimina">✕</button></div>`).join('')}</div>` : '<div class="card vuoto">Nessun raccolto registrato.</div>'}
    <h2 class="sez">Attività</h2>
    ${listaAttivita(att.slice(0, 30))}
    ${info.consigli.length && !eOliveto(S.lotti.find((x) => x.id === c.lotto_id)) ? `<h2 class="sez">Consigli</h2><div class="card">${info.consigli.map((x) => `<p>💡 ${esc(x)}</p>`).join('')}</div>` : ''}
    <div class="card riga-btn">
      <button class="btn secondario" data-go="#/coltura/${c.id}/modifica">Modifica</button>
      ${f && foriDi(f) && c.stato !== 'finita' ? `<button class="btn secondario" data-go="#/filare/${f.id}/disegno?coltura=${c.id}">✏️ Fori</button>` : ''}
      ${c.stato === 'attiva' ? '<button class="btn secondario" id="finita">Segna come finita</button>' : c.stato === 'finita' ? '<button class="btn secondario" id="riattiva">Rimetti attiva</button>' : ''}
      <button class="btn pericolo" id="del">${inProgramma(c) ? 'Togli dal piano' : 'Elimina'}</button>
    </div>`, { indietro: `#/lotto/${c.lotto_id}`, attivo: 'lotto' });

  const salva = async (campi, msg) => { if (await conErrore(() => db.aggiorna('colture', c.id, campi))) { invalida(); toast(msg); render(); } };
  const bp = document.getElementById('piantata'); if (bp) bp.onclick = async () => { bp.disabled = true; if (await segnaPiantata(c)) render(); else bp.disabled = false; };
  const bf = document.getElementById('finita'); if (bf) bf.onclick = () => salva({ stato: 'finita', data_fine: oggi() }, 'Segnata come finita');
  const br = document.getElementById('riattiva'); if (br) br.onclick = () => salva({ stato: 'attiva', data_fine: null }, 'Di nuovo attiva');
  document.getElementById('del').onclick = async () => {
    if (!(await chiedi(inProgramma(c) ? 'Togliere questa coltura dal piano?' : 'Eliminare la coltura con attività e raccolti? Per la rotazione è meglio "Segna come finita".'))) return;
    if (await conErrore(() => db.elimina('colture', c.id)) !== undefined) { invalida(); toast('Eliminata'); vai(`#/lotto/${c.lotto_id}`); }
  };
  document.querySelectorAll('[data-del-racc]').forEach((b) => (b.onclick = async () => {
    if (!(await chiedi('Eliminare questo raccolto?'))) return;
    if (await conErrore(() => db.elimina('raccolti', Number(b.dataset.delRacc))) !== undefined) { invalida(); toast('Eliminato'); render(); }
  }));
}

// ---------------------------------------------------------------------
// REGISTRA ATTIVITÀ
// ---------------------------------------------------------------------
// Cancella le colture ancora "in programma" di un gruppo di filari (una metà o tutto il lotto)
async function cancellaPiano(filari, dove) {
  const prog = S.dati.colture.filter((c) => c.stato === 'programmata' && filari.some((f) => f.id === c.filare_id));
  if (!prog.length) { toast('Non c\'è niente in programma da cancellare'); return false; }
  if (!(await chiedi(`Cancello le ${prog.length} colture in programma ${dove}? Quelle già in campo restano. Non si può annullare.`))) return false;
  const ok = await conErrore(async () => { for (const c of prog) await db.elimina('colture', c.id);
    for (const f of filari.filter((x) => /^Lasciato libero/.test(x.note || ''))) await db.aggiorna('filari', f.id, { note: null }); return true; });
  if (!ok) return false;
  invalida(); toast('Piano cancellato: puoi ripartire da zero'); return true;
}

// Copia di sicurezza di tutto l'orto in un file. Parte da sola prima di ogni cancellazione grossa fatta dall'amministratore.
async function scaricaCopia(motivo = '') {
  try {
    const d = S.dati; if (!d) return false;
    const persone = isAdmin() ? (await db.profili().catch(() => [])) || [] : [];
    const copia = { sito: CONFIG.nomeSito, creataIl: new Date().toISOString(), ...(motivo ? { motivo } : {}), lotti: S.lotti.map(({ assegnatario, ...l }) => l),
      persone: persone.map((x) => ({ id: x.id, nome: x.nome, email: x.email, ruolo: x.ruolo, stato: x.stato })),
      filari: d.filari, colture: d.colture, attivita: d.attivita, raccolti: d.raccolti, ricorrenze: d.ricorrenze || [],
      bilancio: isAdmin() ? (await db.movimenti().catch(() => null)) || [] : [],
      diario: (await db.diario(S.lotti.map((l) => l.id)).catch(() => null)) || [] };   // del diario l'elenco, senza le foto
    const a2 = document.createElement('a');
    a2.href = URL.createObjectURL(new Blob([JSON.stringify(copia, null, 2)], { type: 'application/json' }));
    a2.download = `orto-copia-${oggi()}${motivo ? '-prima-di-cancellare' : ''}.json`; document.body.appendChild(a2); a2.click(); a2.remove();
    return true;
  } catch { return false; }
}

// Azzera un lotto: via filari, colture, raccolti e attività collegate. Poi riparte la configurazione guidata, con filari e distanze nuovi.
async function azzeraLotto(l, poi = null) {
  const filari = S.dati.filari.filter((f) => f.lotto_id === l.id); const idF = new Set(filari.map((f) => f.id));
  const colture = S.dati.colture.filter((c) => idF.has(c.filare_id)); const idC = new Set(colture.map((c) => c.id));
  const raccolti = S.dati.raccolti.filter((r) => idC.has(r.coltura_id)); const attivita = S.dati.attivita.filter((a) => idC.has(a.coltura_id) || idF.has(a.filare_id));
  const kgTot = raccolti.reduce((t, r) => t + (Number(r.kg) || 0), 0); const inCampo = colture.filter((c) => c.stato === 'attiva').length;
  if (!isAdmin()) return toast('Solo l\'amministratore può azzerare un lotto');
  if (!filari.length && !poi) return toast('Questo lotto è già vuoto');
  if (!(await chiedi(`Azzero ${l.nome} e riparto da zero?\n\nCancello ${filari.length} filari con le loro misure, ${colture.length} colture${inCampo ? ` (${inCampo} già in campo)` : ''}, ${attivita.length} attività${raccolti.length ? ` e ${raccolti.length} raccolti (${kg(kgTot)} kg), anche dallo storico` : ''}.\n\nNon si può annullare: prima ti scarico una copia di sicurezza.`))) return;
  if ((raccolti.length || inCampo) && !(await chiedi(`Sei sicuro? ${raccolti.length ? 'I raccolti registrati di questo lotto spariscono per sempre.' : 'Le colture già in campo spariscono dal sito.'}`))) return;
  if (filari.length) await scaricaCopia(`prima di azzerare ${l.nome}`);
  const ok = await conErrore(async () => {
    for (const r of raccolti) await db.elimina('raccolti', r.id);
    for (const a of attivita) await db.elimina('attivita', a.id);
    for (const c of colture) await db.elimina('colture', c.id);
    for (const f of filari) await db.elimina('filari', f.id);
    if (isAdmin()) await db.aggiorna('lotti', l.id, { configurato: false });   // così chi lo prende trova l'invito a configurarlo
    return true; });
  if (!ok) return false;
  try { ['invernale', 'estiva'].forEach((m) => { sessionStorage.removeItem(`orto-scelte-${l.id}-${m}`); sessionStorage.removeItem(`orto-dove-${l.id}-${m}`); }); } catch { /* pazienza */ }
  S.dati = null; S.lotti = [];
  if (poi) { toast(`${l.nome} azzerato ✓`); vai(poi); return true; }
  toast(`${l.nome} azzerato: rifai la configurazione`); vai(`#/configura/${l.id}`); if (location.hash === `#/configura/${l.id}`) render();
  return true;
}

// Disegno quotato dei filari di un piano, visto dal parcheggio (muro a sinistra): distanze tra le file in cm, vuoti, lunghezza
// filari: [{id, lunghezza_m, passo}] da sinistra a destra · righe: [{filareId, specie, fori, dist}] · larghezzaCm: quanto è larga la zona · offsetCm: da dove parte rispetto al bordo del lotto
function disegnoQuoteFile({ filari, righe, liberi = [], larghezzaCm, offsetCm = 0 }) {
  const n = filari.length; if (!n) return { svg: '', tabella: '' };
  const inter = larghezzaCm / n; const lungCm = Math.max(...filari.map((f) => (Number(f.lunghezza_m) || 10) * 100));
  const W = 360; const mL = 10; const mR = 34; const mT = 26; const sx = (W - mL - mR) / larghezzaCm; const altoPx = Math.max(110, Math.min(300, lungCm * sx)); const sy = altoPx / lungCm;
  const H = mT + altoPx + 44; const X = (k) => mL + (k + 0.5) * inter * sx; const y0 = mT; const y1 = mT + altoPx;
  const col = (sp) => R.COLORE_ORTAGGIO[sp] || '#2f6b3a'; const perF = (id) => righe.filter((r) => r.filareId === id);
  let g = `<rect x="${mL}" y="${y0}" width="${larghezzaCm * sx}" height="${altoPx}" class="dq-area"/>`;
  const piantati = [];
  filari.forEach((f, k) => { const rr = perF(f.id); const x = X(k); const passo = f.passo || 50;
    g += `<text x="${x}" y="${y0 - 6}" class="dq-num">${k + 1}</text>`;
    if (!rr.length) { g += `<line x1="${x}" y1="${y0 + 4}" x2="${x}" y2="${y1 - 4}" class="${liberi.includes(f.id) ? 'dq-libero' : 'dq-altro'}"/>`; return; }
    piantati.push(k);
    rr.forEach((r) => { const ya = y0 + Math.max(0, (r.fori[0] - 0.5) * passo) * sy; const yb = y0 + Math.min(lungCm, (r.fori[r.fori.length - 1] - 0.5) * passo) * sy;
      g += `<line x1="${x}" y1="${Math.min(ya, yb) - 3}" x2="${x}" y2="${Math.max(ya, yb) + 3}" stroke="${col(r.specie)}" class="dq-fila"/>`;
      if (r.fori.length <= 45) r.fori.forEach((i) => { g += `<circle cx="${x}" cy="${y0 + (i - 0.5) * passo * sy}" r="2.6" fill="${col(r.specie)}" class="dq-pianta"/>`; }); }); });
  // catena di quote in basso: dal bordo al primo filare piantato, poi da un filare piantato al successivo
  const yq = y1 + 14; const tacca = (x) => `<line x1="${x}" y1="${yq - 5}" x2="${x}" y2="${yq + 5}" class="dq-quota"/>`;
  if (piantati.length) {
    g += `<line x1="${mL}" y1="${yq}" x2="${X(piantati[piantati.length - 1])}" y2="${yq}" class="dq-quota"/>${tacca(mL)}`;
    let prima = mL; let cmPrima = 0;
    piantati.forEach((k, j) => { const x = X(k); const cm = (k + 0.5) * inter; const d = Math.round(cm - cmPrima);
      g += tacca(x) + `<line x1="${x}" y1="${y1}" x2="${x}" y2="${yq - 5}" class="dq-guida"/>`;
      if (x - prima >= 15) g += `<text x="${(x + prima) / 2}" y="${yq + (j % 2 && x - prima < 26 ? 17 : -4)}" class="dq-cm">${d}</text>`;
      prima = x; cmPrima = cm; });
    g += `<text x="${mL}" y="${yq + 28}" class="dq-nota">quote in cm tra una fila piantata e la successiva</text>`;
  }
  // lunghezza a destra
  const xr = mL + larghezzaCm * sx + 12;
  g += `<line x1="${xr}" y1="${y0}" x2="${xr}" y2="${y1}" class="dq-quota"/><line x1="${xr - 5}" y1="${y0}" x2="${xr + 5}" y2="${y0}" class="dq-quota"/><line x1="${xr - 5}" y1="${y1}" x2="${xr + 5}" y2="${y1}" class="dq-quota"/>
    <text x="${xr + 8}" y="${(y0 + y1) / 2}" class="dq-cm" transform="rotate(90 ${xr + 8} ${(y0 + y1) / 2})">${kg(lungCm / 100)} m</text>`;
  const svg = `<svg viewBox="0 0 ${W} ${H}" class="dq-svg" role="img" aria-label="Disegno dei filari con le distanze">${g}</svg>`;
  let cmPrec = null;
  const tabella = `<table class="tab-semplice dq-tab"><thead><tr><th>Filare</th><th>Ortaggio</th><th>Dal bordo lato muro</th><th>Dalla fila prima</th><th>Fori</th></tr></thead><tbody>${
    filari.map((f, k) => { const rr = perF(f.id); if (!rr.length) return ''; const cm = (k + 0.5) * inter; const da = cmPrec == null ? '—' : `${Math.round(cm - cmPrec)} cm`; cmPrec = cm;
      return `<tr><td><strong>${k + 1}</strong></td><td>${rr.map((r) => `<span class="dq-pallino" style="background:${col(r.specie)}"></span>${esc(R.infoColtura(r.specie).nome.split(/ \(| \//)[0])}`).join('<br>')}</td>
        <td>${kg(Math.round(offsetCm + cm) / 100)} m</td><td>${da}</td><td>${rr.map((r) => esc(R.inFori(r.specie, f.passo || 50, r.dist).breve)).join('<br>')}</td></tr>`; }).join('')}</tbody></table>`;
  return { svg, tabella, inter: Math.round(inter) };
}

// ---------- Cosa piantare adesso: periodo + meteo, senza bisogno di aver fatto un piano ----------
async function viewAdesso(q) {
  if (q.get('vista') === 'anno') return viewAdessoAnno(q);
  const mSel = Number(q.get('mese')) || null; const mOggi = Number(oggi().slice(5, 7));
  const mese = mSel && mSel !== mOggi ? mSel : null;
  if (!mese && !S.meteo) S.meteo = await meteoMio().catch(() => null);
  const meteo = S.meteo; const r = R.cosaPiantare({ meteo, oggi: oggi(), mese });
  const corta = (d) => fData(d).replace(/ \d{4}$/, '');
  const doveT = { campo: 'in campo', foro: 'nel foro o in semenzaio', semenzaio: 'in semenzaio' };
  const riga = (sp, m) => {
    const cls = m.stato === 'ok' || m.stato === 'periodo' ? 'ok' : m.stato === 'presto' || m.stato === 'dopo' ? 'poi' : 'aspetta';
    const segno = { ok: '✅', periodo: '🗓️', sposta: '⏳', aspetta: '⏳', presto: '🔜', dopo: '·' }[m.stato];
    const testo = m.stato === 'presto' || m.stato === 'dopo' ? `dal ${corta(m.da)}` : m.stato === 'periodo' ? (mese ? 'è il suo periodo' : 'è il suo periodo (meteo non disponibile)') : m.sintesi;
    return `<div class="ad-modo ${cls}"><strong>${segno} ${R.TIPI_IMPIANTO[m.tipo].icona} ${esc(R.etichettaTipo(sp, m.tipo))}</strong> <span class="muted">${doveT[m.dove]}</span><div class="piccolo">${esc(testo)}</div></div>`; };
  const scheda = (v) => { const c = R.COLTURE[v.specie];
    const fr = R.frequenzaAcqua(v.specie); const ac = R.acquaImpianto(v.specie, mese ? null : meteo, oggi()); const te = ORTOMIO[v.specie] && ORTOMIO[v.specie].telo ? { livello: ORTOMIO[v.specie].telo } : R.teloPer(v.specie);
    return `<a class="card ad-voce" href="#/adesso/${v.specie}" style="border-left:6px solid ${R.COLORE_ORTAGGIO[v.specie] || 'var(--verde)'}"><div class="riga-tit"><strong>${immagine(v.specie, 'img-coltura media') || c.icona} ${esc(c.nome)}</strong><span class="piccolo ad-apri">come si fa ›</span></div>
      ${v.modi.map((m) => riga(v.specie, m)).join('')}
      <div class="chips ad-chips"><span class="chip">💧 ${ac.serveOra === false ? 'ora basta la pioggia' : ac.serveOra ? 'ora va annaffiata' : fr.nome.toLowerCase()}</span><span class="chip">⬛ telo: ${te.livello === 'si' ? 'sì' : te.livello === 'utile' ? 'facoltativo' : 'no'}</span></div></a>`; };
  const gruppo = (tit, sotto, lista, chiuso = false) => (!lista.length ? '' : chiuso
    ? `<details class="ad-gruppo"><summary>${tit} <span class="badge">${lista.length}</span></summary>${sotto ? `<p class="muted piccolo">${sotto}</p>` : ''}${lista.map(scheda).join('')}</details>`
    : `<h2 class="sez">${tit} <span class="badge">${lista.length}</span></h2>${sotto ? `<p class="muted piccolo">${sotto}</p>` : ''}${lista.map(scheda).join('')}`);
  let testa = '';
  if (!mese) {
    const pross = meteo ? meteo.giorni.filter((g) => g.data >= oggi()).slice(0, 5) : [];
    const tmin = pross.length ? Math.min(...pross.map((g) => g.tmin ?? 99)) : null; const tmax = pross.length ? Math.max(...pross.map((g) => g.tmax ?? -99)) : null;
    const piog = pross.reduce((t, g) => t + (g.pioggia || 0), 0); const raff = pross.length ? Math.max(...pross.map((g) => g.raffiche || 0)) : 0;
    testa = `<div class="card evidenza"><strong>📍 ${esc(CONFIG.nomeLuogo || 'Torvaianica')} · ${fData(oggi())}</strong>
      ${pross.length ? `<p class="piccolo">Prossimi 5 giorni: minime fino a <strong>${Math.round(tmin)} °C</strong>, massime fino a <strong>${Math.round(tmax)} °C</strong>, pioggia <strong>${Math.round(piog)} mm</strong>${raff >= 40 ? `, raffiche fino a <strong>${Math.round(raff)} km/h</strong>` : ''}.</p>`
        : '<p class="piccolo">Meteo non disponibile (serve la rete): ti mostro solo il periodo giusto.</p>'}
      ${(() => { const l = R.luna(oggi()); const nomi = (fase, tipo) => Object.keys(R.COLTURE).filter((k) => R.lunaGiusta(k, tipo) === fase && (tipo === 'seme' ? R.COLTURE[k].semina.length : R.COLTURE[k].trapianto.length)).map((k) => R.infoColtura(k).nome.split(/ \(| \//)[0].toLowerCase()).join(', ');
        const fase = l.crescente ? 'crescente' : 'calante';
        return `<details class="luna-box"><summary>${l.icona} <strong>${l.nome}</strong> fino al ${fData(l.finoA)} <span class="muted piccolo">cosa dice il calendario lunare</span></summary>
          <p class="piccolo"><strong>Da seminare in luna ${fase}:</strong> ${esc(nomi(fase, 'seme'))}.</p>
          <p class="piccolo"><strong>Da trapiantare in luna ${fase}:</strong> ${esc(nomi(fase, 'piantina'))}.</p>
          ${l.crescente ? '' : `<p class="piccolo"><strong>Lavori da luna calante:</strong> ${esc(R.LAVORI_LUNA_CALANTE)}.</p>`}
          <p class="piccolo"><strong>I detti dei mesi</strong><br>${R.DETTI.map((x, k) => `<span class="${k === Number(oggi().slice(5, 7)) - 1 ? '' : 'muted'}">${R.MESI[k][0].toUpperCase() + R.MESI[k].slice(1)}: <em>${esc(x)}</em></span>`).join('<br>')}</p>
          <p class="muted piccolo">Dal calendario lunare di <a href="${R.FONTE_LUNA.url}" target="_blank" rel="noopener">Ortoggi</a>, dove trovi anche i loro detti mese per mese, ricontrollato con un secondo calendario per l'Italia centrale: dove i due non sono d'accordo (carota e ravanello) il sito non indica una fase. È un'usanza contadina, non è provato che cambi il raccolto: sul sito decidono sempre meteo e temperature.</p></details>`; })()}
      <p class="muted piccolo">Guardo il periodo dell'anno e le previsioni per l'orto. Non serve aver programmato niente.</p></div>`;
  } else testa = `<div class="card evidenza"><strong>🗓️ ${R.MESI[mese - 1][0].toUpperCase() + R.MESI[mese - 1].slice(1)}</strong><p class="piccolo">Per un altro mese guardo solo il periodo: il meteo di quei giorni non si può ancora sapere.</p></div>`;
  const niente = !r.adesso.length && !r.aspetta.length;
  layout('Cosa piantare adesso', `${schedeAdesso('adesso')}${testa}${notaAnniPassati(ST.gruppoDelMese(mese || mOggi))}
    <label class="ad-mese">Guarda un altro mese
      <select id="adMese">${R.MESI.map((n, i) => `<option value="${i + 1}" ${(mese || mOggi) === i + 1 ? 'selected' : ''}>${n}${i + 1 === mOggi ? ' (adesso)' : ''}</option>`).join('')}</select></label>
    ${niente ? '<div class="card vuoto">In questo periodo non c\'è niente da mettere.</div>' : ''}
    ${gruppo(mese ? '🗓️ Si mette in questo mese' : '✅ Si può mettere in questi giorni', '', r.adesso)}
    ${gruppo('⏳ È il periodo, ma il meteo dice di aspettare', 'Ricontrollo ogni giorno con le previsioni nuove.', r.aspetta, r.adesso.length > 0)}
    ${gruppo('🔜 Tra poco', 'Nelle prossime sei settimane.', r.traPoco, true)}
    ${!mese && r.dopo.length ? `<details class="ad-gruppo"><summary>💤 Non è periodo <span class="badge">${r.dopo.length}</span></summary>${r.dopo.map((v) => { const c = R.COLTURE[v.specie]; return `<a class="ad-dopo" href="#/adesso/${v.specie}">${immagine(v.specie, 'img-coltura mini') || c.icona} ${esc(c.nome)} <span class="muted piccolo">dal ${corta(v.da)} ›</span></a>`; }).join('')}</details>` : ''}
    <p class="muted piccolo">Periodi e soglie sono indicazioni generali per la costa laziale: guarda sempre anche il terreno e le piantine che hai.</p>
    ${S.lotti && S.lotti.length ? '<button class="btn secondario grande" data-go="#/piantato">🌱 Ho seminato o piantato</button>' : ''}`,
    { attivo: 'adesso', senzaLotto: true });
  document.getElementById('adMese').onchange = (e) => vai(Number(e.target.value) === mOggi ? '#/adesso' : `#/adesso?mese=${e.target.value}`);
}

// Un fiore utile (tagete, nasturzio): per chi serve, quanto è provato e come si mette
function rigaFiore(f, solo) {
  const con = (Array.isArray(solo) ? f.con.filter((k) => solo.includes(k)) : f.con).map((k) => R.infoColtura(k).nome.split(/ \(| \//)[0].toLowerCase()).join(', ');
  return `<div class="vic bene">${f.icona} <strong>${esc(f.nome)}</strong> <span class="pill">${R.ETICHETTA_VICINATO[f.livello]}</span>
    <div class="piccolo">Vicino a: ${esc(con)}.</div><div class="piccolo">${esc(f.testo)}</div><div class="piccolo"><strong>Come:</strong> ${esc(f.come)}</div></div>`;
}
// Tre scelte in cima; aromi e peperoncini sono calendari dell'anno, quindi stanno dentro "Anno"
const schedeAdesso = (on) => { const anno = ['anno', 'aromi', 'peperoncini'].includes(on);
  return `<div class="sezioni tre">
  <button class="${on === 'fare' ? 'on' : ''}" data-go="#/calendario"><span>✅</span>Da fare</button>
  <button class="${on === 'adesso' ? 'on' : ''}" data-go="#/adesso"><span>🌱</span>Piantare</button>
  <button class="${anno ? 'on' : ''}" data-go="#/adesso?vista=anno"><span>🗓️</span>Anno</button></div>
  ${anno ? `<div class="schede sotto-anno">
    <button class="${on === 'anno' ? 'on' : ''}" data-go="#/adesso?vista=anno">Ortaggi</button>
    <button class="${on === 'aromi' ? 'on' : ''}" data-go="#/adesso?vista=aromi">Erbe aromatiche</button>
    <button class="${on === 'peperoncini' ? 'on' : ''}" data-go="#/adesso?vista=peperoncini">Peperoncini</button></div>` : ''}`; };

// Sezione a parte: le erbe aromatiche (dal catalogo Orto Mio). I peperoncini hanno la loro, qui sotto.
const rigaCatalogo = (x, extra = '') => `<div class="cat-v"><strong>${esc(x.n)}</strong> ${extra}<div class="piccolo">${esc(x.nota)} <span class="muted">In vendita ${esc(x.disp)}.</span></div></div>`;
// "marzo–giugno" → [3, 4, 5, 6]
function mesiDaPeriodo(testo) {
  const [da, a] = String(testo || '').split('–').map((x) => R.MESI.findIndex((m) => m.toLowerCase() === x.trim().toLowerCase()) + 1);
  if (!da || !a) return [];
  const out = []; for (let m = da; ; m = (m % 12) + 1) { out.push(m); if (m === a || out.length > 12) break; }
  return out;
}
// Calendario delle erbe aromatiche: una riga per erba, con i mesi in cui Orto Mio vende la piantina (cioè quando si mette).
// Rosmarini, salvie, timi, lavande e mente del catalogo stanno su una riga sola.
const ERBE_INSIEME = ['Rosmarino', 'Salvia', 'Timo', 'Lavanda', 'Menta'];
const COLORE_ERBE = { asciutte: '#66761c', fresche: '#2f8f4e', radice: '#8a5a2b' };
function calendarioErbe(erbe, tipi, tutte) {
  const mOggi = Number(oggi().slice(5, 7)); const vicini = [0, 1, 2].map((k) => ((mOggi - 1 + k) % 12) + 1);
  const righe = new Map();   // nome → { nome, tipo, mesi }
  for (const x of erbe) {
    const prima = x.n.split(' ')[0]; const nome = ERBE_INSIEME.includes(prima) ? prima : x.n === 'Finocchio selvatico' ? 'Finocchietto' : x.n.replace(/ \(.*\)$/, '').replace(/ (italiano|montana|comune|francese|vera|delle fontane|a fiore giallo)$/, '');
    const r = righe.get(nome) || { nome, tipo: x.t, mesi: new Set() }; mesiDaPeriodo(x.disp).forEach((m) => r.mesi.add(m)); righe.set(nome, r);
  }
  const lista = [...righe.values()]; const diStagione = (r) => vicini.some((m) => r.mesi.has(m));
  const cucina = ['basilico', 'prezzemolo'].map((k) => ({ k, c: R.COLTURE[k] })).filter((x) => x.c);
  const cucinaVista = cucina.filter(({ c }) => tutte || vicini.some((m) => c.semina.includes(m) || c.trapianto.includes(m)));
  const testa = (t) => `<tr class="anno-gruppo"><th colspan="13">${esc(t)}</th></tr>`;
  const cella = (m, dentro) => `<td class="${m === mOggi ? 'ora' : ''}">${dentro}</td>`;
  const rigaCucina = ({ k, c }) => { const col = R.COLORE_ORTAGGIO[k] || '#2f6b3a';
    return `<tr data-go="#/adesso/${k}" role="link" tabindex="0" class="tocca"><th style="border-left:5px solid ${col}">${c.icona} ${esc(c.nome)}</th>${Array.from({ length: 12 }, (_, i) => cella(i + 1,
      `${c.semina.includes(i + 1) ? `<i class="s" style="--c:${col}"></i>` : '<i></i>'}${c.trapianto.includes(i + 1) ? `<i class="p" style="background:${col}"></i>` : '<i></i>'}${c.raccolta.includes(i + 1) ? '<i class="r"></i>' : '<i></i>'}`)).join('')}</tr>`; };
  const rigaErba = (r) => `<tr><th style="border-left:5px solid ${COLORE_ERBE[r.tipo] || '#2f6b3a'}">${esc(r.nome)}</th>${Array.from({ length: 12 }, (_, i) => cella(i + 1, r.mesi.has(i + 1) ? `<i class="p" style="background:${COLORE_ERBE[r.tipo] || '#2f6b3a'}"></i>` : '<i></i>')).join('')}</tr>`;
  const corpo = (cucinaVista.length ? testa('Le più usate in cucina') + cucinaVista.map(rigaCucina).join('') : '')
    + tipi.map((t) => { const l = lista.filter((r) => r.tipo === t.id && (tutte || diStagione(r))); return l.length ? testa(t.nome) + l.map(rigaErba).join('') : ''; }).join('');
  // cosa si può mettere questo mese; se niente, quando arrivano le prime
  const nomi = (m) => lista.filter((r) => r.mesi.has(m)).map((r) => r.nome.toLowerCase());
  let frase; const ora = nomi(mOggi);
  if (ora.length) frase = `<strong>A ${R.MESI[mOggi - 1]} trovi e puoi mettere ${ora.length} erbe:</strong> ${esc(ora.join(', '))}.`;
  else { let m = mOggi, giri = 0; do { m = (m % 12) + 1; giri++; } while (!nomi(m).length && giri < 12);
    frase = `<strong>A ${R.MESI[mOggi - 1]} non è periodo:</strong> le piantine non sono in vendita. Le prime arrivano a ${R.MESI[m - 1]}: ${esc(nomi(m).join(', '))}.`; }
  const quante = lista.filter(diStagione).length + cucina.filter(({ c }) => vicini.some((m) => c.semina.includes(m) || c.trapianto.includes(m))).length;
  return `<h2 class="sez">Calendario delle erbe</h2>
    <div class="card consiglio-erbe">${frase}</div>
    <div class="schede">
      <button class="${tutte ? '' : 'on'}" data-go="#/adesso?vista=aromi">Dei prossimi mesi (${quante})</button>
      <button class="${tutte ? 'on' : ''}" data-go="#/adesso?vista=aromi&filtro=tutte">Tutte (${lista.length + cucina.length})</button></div>
    <div class="anno-box"><table class="anno erbe">
      <thead><tr><th></th>${R.MESI.map((n, i) => `<td class="${i + 1 === mOggi ? 'ora' : ''}">${n[0].toUpperCase()}</td>`).join('')}</tr></thead>
      <tbody>${corpo || '<tr><td colspan="13" class="muted" style="padding:12px">Nessuna erba da mettere nei prossimi mesi.</td></tr>'}</tbody></table></div>
    <div class="card anno-leg piccolo">
      <span><i class="p" style="background:var(--verde)"></i> piantina: quando si trova e si mette</span>
      <span><i class="s" style="--c:var(--verde)"></i> seme</span>
      <span><i class="r"></i> raccolta</span>
      <div class="muted">${tutte ? '' : `"Dei prossimi mesi" = si possono mettere tra ${R.MESI[vicini[0] - 1]} e ${R.MESI[vicini[2] - 1]}. `}La colonna evidenziata è il mese di adesso. I mesi sono quelli in cui Orto Mio ha la piantina in vendita. Seme e raccolta sono segnati solo per basilico e prezzemolo.</div>
      <div><strong>Il momento migliore sul litorale</strong> è la primavera (marzo–maggio) oppure l'inizio dell'autunno (settembre–ottobre): d'estate attecchiscono solo se le bagni spesso.</div>
      <div><strong>Raccolta</strong> (indicazione generale): rosmarino, salvia, timo e alloro si colgono tutto l'anno; le erbe da foglia fresca dalla primavera all'autunno.</div></div>`;
}
function viewAromi(q) {
  const erbe = catalogoDi('aromatiche'); const tipi = V.tipiDi('aromatiche');
  layout('Erbe aromatiche', `${schedeAdesso('aromi')}
    ${calendarioErbe(erbe, tipi, q && q.get('filtro') === 'tutte')}
    <div class="card evidenza"><strong>🌿 Un angolo a parte</strong>
      <p class="piccolo">Le erbe aromatiche non seguono il piano dell'orto: stanno anni nello stesso punto e vogliono poca acqua. Qui trovi quelle del catalogo Orto Mio.</p>
      <button type="button" class="btn secondario grande" data-go="#/adesso/aromatiche">📖 Come si coltivano: la scheda</button></div>
    <h2 class="sez">Tutte le erbe, una per una <span class="badge">${erbe.length}</span></h2>
    ${tipi.map((t) => { const l = erbe.filter((x) => x.t === t.id); return l.length ? `<details class="card"><summary>${esc(t.nome)} (${l.length})</summary>
      <p class="piccolo"><strong>Acqua: ${V.ETICHETTA_ACQUA[t.acqua]}.</strong> ${esc(t.acquaNota)}</p><ul class="elenco">${t.cambia.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
      ${l.map((x) => rigaCatalogo(x)).join('')}</details>` : ''; }).join('')}
    <p class="muted piccolo">Dati dal catalogo Orto Mio "Piante da orto", riassunti.</p>`,
    { attivo: 'adesso', senzaLotto: true });
}
// I peperoncini piccanti: quando si mettono, come si curano e le varietà per piccantezza
async function viewPeperoncini() {
  const specie = 'peperoncino'; const c = R.COLTURE[specie]; const col = R.COLORE_ORTAGGIO[specie];
  if (!S.meteo) S.meteo = await meteoMio().catch(() => null);
  const tutto = R.cosaPiantare({ meteo: S.meteo, oggi: oggi() });
  const voce = [...tutto.adesso, ...tutto.aspetta, ...tutto.traPoco, ...tutto.dopo].find((v) => v.specie === specie);
  const corta = (d) => fData(d).replace(/ \d{4}$/, '');
  const doveT = { campo: 'in campo', foro: 'nel foro o in semenzaio', semenzaio: 'in semenzaio' };
  const statoT = (m) => (m.stato === 'ok' ? `adesso si può. ${m.sintesi}` : m.stato === 'periodo' ? 'è il suo periodo.' : m.stato === 'sposta' || m.stato === 'aspetta' ? m.sintesi : `dal ${corta(m.da)}.`);
  const ms = voce ? voce.modi : []; const haS = (st) => ms.find((m) => st.includes(m.stato));
  const modo = (tipo) => { const m = ms.find((x) => x.tipo === tipo); return m ? `. <strong>${esc(statoT(m)[0].toUpperCase() + statoT(m).slice(1))}</strong>` : ''; };
  const mOk = haS(['ok', 'periodo']); const mAsp = haS(['sposta', 'aspetta']); const primo = ms.map((m) => m.da).filter(Boolean).sort()[0];
  const adesso = mOk ? ['ok', `✅ Adesso si può: ${R.etichettaTipo(specie, mOk.tipo).toLowerCase()} ${doveT[mOk.dove]}.`]
    : mAsp ? ['aspetta', `⏳ È il periodo, ma meglio aspettare${mAsp.consigliata ? ` fino al ${corta(mAsp.consigliata)}` : ' qualche giorno'} per il meteo.`]
    : ['poi', `Adesso non è periodo${primo ? `: si parte dal ${corta(primo)}` : ''}.`];
  const pic = catalogoDi(specie); const grado = (x) => Number((/Piccantezza (\d)/.exec(x.nota) || [])[1]) || 0;
  const fasce = [['Poco piccanti (1–3)', 1, 3], ['Medi (4–5)', 4, 5], ['Molto piccanti (6–7)', 6, 7], ['Estremi (8–9): solo con i guanti', 8, 9]];
  layout('Peperoncini', `${schedeAdesso('peperoncini')}
    <div class="card ad-riass" style="border-top:6px solid ${col}"><h2>${immagine(specie, 'img-coltura media') || c.icona} Quando si piantano</h2>
      ${annoOrtaggio(specie)}
      <p class="ad-modo ${adesso[0]}"><strong>${esc(adesso[1])}</strong></p>
      <dl class="ad-dl">
        <dt>🌰 Seme</dt><dd>${esc(R.periodo(c.semina))}, in semenzaio al caldo${modo('seme')}</dd>
        <dt>🔥 Molto piccanti</dt><dd>Habanero e simili (piccantezza da 8 in su) crescono lenti: <strong>seme da gennaio a metà febbraio</strong>, al caldo, a 25–28 gradi (meglio con un tappetino riscaldante). Possono metterci 2–4 settimane a spuntare.</dd>
        <dt>🌱 Piantina</dt><dd>${esc(R.periodo(c.trapianto))}, in campo quando il caldo è stabile e le notti non sono più fredde${modo('piantina')}</dd>
        <dt>🧺 Raccolta</dt><dd>${esc(R.periodo(c.raccolta))}</dd>
      </dl>
      <div class="riga-btn"><button type="button" class="btn secondario" data-go="#/adesso/peperoncino">Scheda completa</button>${G.GUIDA[specie] ? '<button type="button" class="btn secondario" data-go="#/guida/peperoncino">📖 Come si fa</button>' : ''}</div></div>
    <h2>🧑‍🌾 Come si tengono</h2>
    <div class="card piccolo"><ul class="elenco"><li>A 40 cm uno dall'altro. In vaso serve un diametro di 20–40 cm.</li><li>Almeno 6 ore di sole al giorno e acqua solo quando la terra in superficie è asciutta.</li><li>Tutore quando superano i 35 cm.</li><li>Con i più piccanti usa i guanti: semi e filamenti interni sono le parti che bruciano di più.</li><li>Per metterli nel lotto: aggiungi un <strong>Peperoncino piccante</strong> e scegli la varietà.</li></ul></div>
    <h2>🌶️ Le varietà (${pic.length})</h2>
    ${fasce.map(([nome, da, a]) => { const l = pic.filter((x) => grado(x) >= da && grado(x) <= a).sort((x, y) => grado(x) - grado(y)); return l.length ? `<details class="card"><summary>${esc(nome)} · ${l.length}</summary>${l.map((x) => rigaCatalogo(x, `<span class="pill">${'🌶️'.repeat(Math.ceil(grado(x) / 3))} ${grado(x)}/9</span>`)).join('')}</details>` : ''; }).join('')}
    <p class="muted piccolo">I periodi sono quelli del sito per il litorale laziale, con le date di Orto Mio. Varietà e piccantezza dal catalogo Orto Mio "Piante da orto", riassunti. La semina anticipata dei molto piccanti è un'indicazione generale, non di Orto Mio.</p>`,
    { attivo: 'adesso', senzaLotto: true });
}

const scegliOrtaggio = (sel) => `<label class="ad-mese">Scegli un ortaggio e guarda il suo calendario
  <select id="adOrt"><option value="">— tutti —</option>${Object.keys(R.COLTURE).sort((x, y) => R.COLTURE[x].nome.localeCompare(R.COLTURE[y].nome, 'it')).map((k) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${R.COLTURE[k].icona} ${esc(R.COLTURE[k].nome)}</option>`).join('')}</select></label>`;
const attaccaOrtaggio = () => { const e = document.getElementById('adOrt'); if (e) e.onchange = () => vai(e.value ? `#/adesso/${e.value}` : '#/adesso?vista=anno'); };
// il calendario di un solo ortaggio: dodici mesi, tre righe
function annoOrtaggio(specie) {
  const c = R.COLTURE[specie]; const col = R.COLORE_ORTAGGIO[specie] || '#2f6b3a'; const mOggi = Number(oggi().slice(5, 7));
  const fila = (nome, lista, cls, stile) => (lista.length ? `<tr><th>${nome}</th>${Array.from({ length: 12 }, (_, i) => `<td class="${i + 1 === mOggi ? 'ora' : ''}">${lista.includes(i + 1) ? `<i class="${cls}" style="${stile}"></i>` : ''}</td>`).join('')}</tr>` : '');
  return `<div class="anno-box"><table class="anno uno">
    <thead><tr><th></th>${R.MESI.map((n, i) => `<td class="${i + 1 === mOggi ? 'ora' : ''}">${n[0].toUpperCase()}</td>`).join('')}</tr></thead>
    <tbody>${fila('<span class="tre-punto tre-s"></span>Seme', c.semina, 's', `--c:${col}`)}${fila('<span class="tre-punto tre-p"></span>Piantina', c.trapianto, 'p', `background:${col}`)}${fila('<span class="tre-punto tre-r"></span>Raccolta', c.raccolta, 'r', '')}</tbody></table></div>`;
}

// Calendario dell'anno: una riga per ortaggio, con il suo colore
function viewAdessoAnno(q) {
  const mOggi = Number(oggi().slice(5, 7)); const tutti = q.get('filtro') === 'tutti';
  const vicini = [0, 1, 2].map((k) => ((mOggi - 1 + k) % 12) + 1);   // questo mese e i due dopo
  const stagione = (c) => vicini.some((m) => c.semina.includes(m) || c.trapianto.includes(m));
  const tutteSpecie = Object.keys(R.COLTURE).sort((x, y) => R.COLTURE[x].nome.localeCompare(R.COLTURE[y].nome, 'it'));
  const specie = tutti ? tutteSpecie : tutteSpecie.filter((k) => stagione(R.COLTURE[k]));
  const righe = specie.map((k) => { const c = R.COLTURE[k]; const col = R.COLORE_ORTAGGIO[k] || '#2f6b3a';
    const celle = Array.from({ length: 12 }, (_, i) => { const m = i + 1;
      return `<td class="${m === mOggi ? 'ora' : ''}">${c.semina.includes(m) ? `<i class="s" style="--c:${col}"></i>` : '<i></i>'}${c.trapianto.includes(m) ? `<i class="p" style="background:${col}"></i>` : '<i></i>'}${c.raccolta.includes(m) ? '<i class="r"></i>' : '<i></i>'}</td>`; }).join('');
    return `<tr data-go="#/adesso/${k}" role="link" tabindex="0"><th style="border-left:5px solid ${col}">${immagine(k, 'img-coltura mini') || c.icona} ${esc(c.nome.split(/ \(| \//)[0])}</th>${celle}</tr>`; }).join('');
  layout('Cosa piantare adesso', `${schedeAdesso('anno')}${scegliOrtaggio('')}
    <div class="schede">
      <button class="${tutti ? '' : 'on'}" data-go="#/adesso?vista=anno">Di stagione (${tutteSpecie.filter((k) => stagione(R.COLTURE[k])).length})</button>
      <button class="${tutti ? 'on' : ''}" data-go="#/adesso?vista=anno&filtro=tutti">Tutti (${tutteSpecie.length})</button></div>
    <div class="card anno-leg piccolo">
      <span><i class="s" style="--c:var(--verde)"></i> seme</span>
      <span><i class="p" style="background:var(--verde)"></i> piantina in campo</span>
      <span><i class="r"></i> raccolta</span>
      <div class="muted">${tutti ? '' : `"Di stagione" = si semina o si pianta tra ${R.MESI[vicini[0] - 1]} e ${R.MESI[vicini[2] - 1]}. `}Verde è il seme, arancio la piantina, rosso la raccolta: gli stessi colori in tutto il sito. La striscia accanto al nome è il colore dell'ortaggio, la colonna evidenziata è il mese di adesso. Tocca un ortaggio per la sua scheda.</div></div>
    <div class="anno-box"><table class="anno">
      <thead><tr><th></th>${R.MESI.map((n, i) => `<td class="${i + 1 === mOggi ? 'ora' : ''}">${n[0].toUpperCase()}</td>`).join('')}</tr></thead>
      <tbody>${righe || '<tr><td colspan="13" class="muted" style="padding:12px">Niente da mettere in questo periodo.</td></tr>'}</tbody></table></div>
    <p class="muted piccolo">Periodi indicativi per la costa laziale.</p>`, { attivo: 'adesso', senzaLotto: true });
  attaccaOrtaggio();
}

// "nov–mar", "gen–mag, ago–ott": i mesi di un elenco scritti corti, a tratti continui (l'anno gira: dicembre e gennaio sono vicini)
function mesiCorti(lista) {
  const ci = new Set(lista); if (!ci.size) return ''; if (ci.size === 12) return 'tutto l\'anno';
  const nome = (m) => R.MESI[m - 1].slice(0, 3); const tratti = [];
  for (let m = 1; m <= 12; m++) { if (!ci.has(m) || ci.has(m === 1 ? 12 : m - 1)) continue;
    let fine = m; while (ci.has((fine % 12) + 1)) fine = (fine % 12) + 1;
    tratti.push(fine === m ? nome(m) : `${nome(m)}–${nome(fine)}`); }
  return tratti.join(', ');
}
// I quattro numeri che servono subito, in cima alla scheda: quando si mette, a che distanza, in quanto è pronto, quanta acqua.
// Sotto, per chi parte dal seme: temperatura, giorni per nascere e profondità (solo dove il dato c'è).
function numeriChiave(specie) {
  const c = R.COLTURE[specie]; if (!c) return '';
  const pianta = c.trapianto.length > 0; const dist = R.DISTANZE[specie]; const fr = R.frequenzaAcqua(specie); const se = T.SEMENZAIO[specie];
  const acqua = { 'Turni frequenti': 'Poca e spesso', 'Turni medi': 'Regolare', 'Turni più larghi': 'Di rado, a fondo' }[fr.nome] || fr.nome;
  const caselle = [
    [pianta ? 'tre-p' : 'tre-s', pianta ? 'Si pianta' : 'Si semina', mesiCorti(pianta ? c.trapianto : c.semina) || '—'],
    ['', 'Distanza', specie === 'sovescio' ? 'a spaglio' : dist ? `${dist} cm` : '—'],
    ['tre-r', c.raccolta.length && c.famiglia !== 'perenni' ? 'Pronto in' : 'Resta in campo', c.famiglia === 'perenni' ? 'più anni' : c.giorni ? `${c.giorni[0]}–${c.giorni[1]} giorni` : '—'],
    ['', 'Acqua', acqua],
  ];
  const num = (x) => String(x).replace('.', ',');
  return `<div class="numeri-chiave">${caselle.map(([cls, et, val]) => `<div class="nc ${cls}"><span>${esc(et)}</span><strong>${esc(val)}</strong></div>`).join('')}</div>
    ${se ? `<p class="nc-seme piccolo"><span class="tre-punto tre-s"></span><strong>Dal seme:</strong> germina a ${se.temp[0]}–${se.temp[1]} °C · nasce in ${se.germ[0]}–${se.germ[1]} giorni · profondità ${num(se.prof)} cm</p>` : ''}`;
}

// Scheda di un ortaggio: come si mette, telo, acqua
async function viewAdessoSpecie(specie) {
  const c = R.COLTURE[specie]; if (!c) return vai('#/adesso');
  if (!S.meteo) S.meteo = await meteoMio().catch(() => null);
  const meteo = S.meteo; const col = R.COLORE_ORTAGGIO[specie] || 'var(--verde)';
  const tutto = R.cosaPiantare({ meteo, oggi: oggi() });
  const voce = [...tutto.adesso, ...tutto.aspetta, ...tutto.traPoco, ...tutto.dopo].find((v) => v.specie === specie);
  const corta = (d) => fData(d).replace(/ \d{4}$/, '');
  const doveT = { campo: 'in campo', foro: 'nel foro o in semenzaio', semenzaio: 'in semenzaio' };
  const statoT = (m) => (m.stato === 'ok' ? `✅ Adesso si può. ${m.sintesi}` : m.stato === 'periodo' ? '🗓️ È il suo periodo.' : m.stato === 'sposta' || m.stato === 'aspetta' ? `⏳ ${m.sintesi}` : `Non adesso: dal ${corta(m.da)}.`);
  const bis = V.bisognoAcqua(specie, ''); const ac = R.acquaImpianto(specie, meteo, oggi()); const fr = R.frequenzaAcqua(specie); const te = R.teloPer(specie);
  const dist = R.DISTANZE[specie]; const om = ORTOMIO[specie];
  const teloOm = om && om.telo ? { livello: om.telo, titolo: om.telo === 'si' ? 'Sì, consigliato' : 'Non serve per forza, ma aiuta', testo: om.teloNota } : null;
  const teF = teloOm || te; const pn = R.pacciamaturaNaturale(specie);
  const modi = (voce ? voce.modi : []).map((m) => { const info = R.infoImpianto(specie, m.tipo);
    return `<div class="ad-sez"><h3>${R.TIPI_IMPIANTO[m.tipo].icona} ${esc(R.etichettaTipo(specie, m.tipo))} <span class="muted piccolo">${doveT[m.dove]}</span></h3>
      <p class="ad-modo ${m.stato === 'ok' || m.stato === 'periodo' ? 'ok' : m.stato === 'sposta' || m.stato === 'aspetta' ? 'aspetta' : 'poi'}">${esc(statoT(m))}</p>
      <p>${esc(info.quando)}</p><ul class="elenco">${info.note.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>`; }).join('');
  // riassunto: le quattro cose che servono subito
  const ms = voce ? voce.modi : []; const haS = (st) => ms.find((m) => st.includes(m.stato));
  const mOk = haS(['ok', 'periodo']); const mAsp = haS(['sposta', 'aspetta']); const primo = ms.map((m) => m.da).filter(Boolean).sort()[0];
  const rAdesso = mOk ? ['ok', `✅ Adesso si può: ${R.etichettaTipo(specie, mOk.tipo).toLowerCase()} ${doveT[mOk.dove]}.`]
    : mAsp ? ['aspetta', `⏳ È il periodo, ma meglio aspettare${mAsp.consigliata ? ` fino al ${corta(mAsp.consigliata)}` : ' qualche giorno'} per il meteo.`]
    : ['poi', `Non è periodo${primo ? `: si parte dal ${corta(primo)}` : ''}.`];
  const rAcqua = ac.serveOra === false ? 'In questi giorni basta la pioggia.' : om ? om.acqua[0] : `${fr.nome}.`;
  layout(c.nome, `${scegliOrtaggio(specie)}
    <div class="card ad-riass" style="border-top:6px solid ${col}"><div class="testa-coltura">${pianta(specie) || immagine(specie, 'img-coltura grande') || c.icona}<div><h2>${esc(c.nome)}</h2><p class="muted piccolo">${esc(R.FAMIGLIE[c.famiglia]?.nome || '')}</p></div></div>
      ${numeriChiave(specie)}
      ${annoOrtaggio(specie)}
      ${notaAnniPassati(ST.gruppoStorico(specie), 'ad-sez')}
      <p class="ad-modo ${rAdesso[0]}"><strong>${esc(rAdesso[1])}</strong></p>
      <dl class="ad-dl">
        <dt>📏 Distanze</dt><dd>${om ? esc(om.distanze) : dist ? `circa ${dist} cm tra una pianta e l'altra` : '—'}</dd>
        <dt>🕳️ Sui tubi</dt><dd>${esc((() => { const t = R.inFori(specie, CONFIG.passoCm || 50).testo; return t[0].toUpperCase() + t.slice(1); })())}</dd>
        <dt>💧 Acqua</dt><dd>${esc(rAcqua)}</dd>
        <dt>⬛ Telo nero</dt><dd>${esc(teF.titolo)}${pn && teF.livello !== 'si' ? `. Bene ${esc(pn.materiale.split(/,| o /)[0])} intorno alle piante` : ''}</dd>
        ${c.giorni && c.famiglia !== 'perenni' ? `<dt>⏱️ Raccolta</dt><dd>dopo circa ${R.giorniPrimavera(specie) ? `${R.giorniPrimavera(specie)[0]}–${R.giorniPrimavera(specie)[1]} giorni se la metti in primavera, ${c.giorni[0]}–${c.giorni[1]} in autunno-inverno` : `${c.giorni[0]}–${c.giorni[1]} giorni da quando la metti`}</dd>` : ''}
      </dl></div>
    <details class="card"><summary>🗓️ Quando e come si mette</summary>
      <p class="piccolo">${c.semina.length ? `<span class="tre-punto tre-s"></span><strong>Semina:</strong> ${esc(R.periodo(c.semina))}.<br>` : ''}${c.trapianto.length ? `<span class="tre-punto tre-p"></span><strong>Trapianto:</strong> ${esc(R.periodo(c.trapianto))}.<br>` : ''}${c.raccolta.length ? `<span class="tre-punto tre-r"></span><strong>Raccolta:</strong> ${esc(R.periodo(c.raccolta))}.` : ''}</p>
      ${om && om.trapianto ? `<p class="piccolo">Piantine Orto Mio: ${esc(om.trapianto)}</p>` : ''}
      ${modi}
      ${om && om.cure ? `<div class="ad-sez"><h3>🧑‍🌾 Consigli pratici</h3><ul class="elenco">${om.cure.map((t) => `<li>${esc(t)}</li>`).join('')}</ul><p class="muted piccolo">Riassunto da ${esc(om.fonte || 'Orto Mio')}.</p></div>` : ''}</details>
    <details class="card"><summary>⬛ Telo e pacciamatura</summary><p><strong>Telo nero: ${esc(teF.titolo.toLowerCase())}.</strong> ${esc(teF.testo)}</p>
      <p class="muted piccolo">${teloOm ? 'Indicazione di Orto Mio.' : om && om.pagina ? 'La scheda Orto Mio non parla di pacciamatura per questo ortaggio: questa è un\'indicazione generale.' : 'Indicazione generale.'}</p>
      ${pn ? `<div class="ad-sez"><h3>🌾 Pacciamatura naturale</h3><p>Per questo ortaggio va bene <strong>${esc(pn.materiale)}</strong>: ${esc(pn.perche)}.</p><ul class="elenco">${R.REGOLE_PACCIAMATURA.map((t) => `<li>${esc(t)}</li>`).join('')}</ul><p class="muted piccolo">La paglia è leggera ed economica ma va rimessa; le foglie secche sono gratis ma vanno sminuzzate perché si compattano; il compost nutre ma si consuma in fretta; il cippato dura a lungo ma all'inizio toglie un po' di azoto. Riassunto dalla guida di SeminaLab.</p></div>` : ''}</details>
    ${(() => { const v = R.viciniDi(specie); const nomi = (l) => l.map((k) => R.infoColtura(k).nome.split(/ \(| \//)[0].toLowerCase()).join(', ');
      const riga = (x, segno) => `<div class="vic ${segno === '⚠️' ? 'attento' : 'bene'}">${segno} <strong>${esc(nomi(x.con))}</strong> <span class="pill">${R.ETICHETTA_VICINATO[x.livello]}</span><div class="piccolo">${esc(x.testo)}</div></div>`;
      const fiori = R.fioriPer(specie);
      return v.buoni.length || v.evita.length || fiori.length ? `<details class="card"><summary>🤝 Buoni e cattivi vicini</summary>
        ${v.buoni.length ? `<div class="etichetta">Sta bene con</div>${v.buoni.map((x) => riga(x, '✅')).join('')}` : ''}
        ${v.evita.length ? `<div class="etichetta">Meglio lontano da</div>${v.evita.map((x) => riga(x, '⚠️')).join('')}` : ''}
        ${fiori.length ? `<div class="etichetta">Fiori utili</div>${fiori.map(rigaFiore).join('')}` : ''}
        <p class="muted piccolo">Dove è scritto "tradizione" è un abbinamento tramandato dagli ortolani, senza prove solide: provalo, ma non aspettarti miracoli.</p></details>` : ''; })()}
    ${(() => { const cat = catalogoDi(specie); if (!cat.length) return '';
      const tipi = V.tipiDi(specie); const gruppi = [...tipi.map((t) => [t.nome, cat.filter((x) => x.t === t.id)]), ['Altre', cat.filter((x) => !x.t || !tipi.some((t) => t.id === x.t))]].filter((g) => g[1].length);
      return `<details class="card"><summary>🏷️ Varietà Orto Mio (${cat.length})</summary>
        <p class="muted piccolo">Dal catalogo Orto Mio "Piante da orto". Quando aggiungi una coltura, scrivi il nome nella casella Varietà: il sito lo propone da solo e adatta distanze e lavori al tipo.</p>
        ${gruppi.map(([nome, lista]) => `${gruppi.length > 1 ? `<div class="etichetta">${esc(nome)}</div>` : ''}${lista.map((x) => `<div class="cat-v"><strong>${esc(x.n)}</strong> ${x.come.map((c) => `<span class="pill">${ETICHETTA_COME[c]}</span>`).join(' ')}<div class="piccolo">${esc(x.nota)} <span class="muted">In vendita ${esc(x.disp)}.</span></div></div>`).join('')}`).join('')}
        ${R.INNESTABILI.has(specie) ? '<p class="piccolo">🌿 <strong>Innestata</strong> vuol dire che la varietà è montata su una radice più forte: resiste meglio alle malattie del terreno, parte prima e produce più a lungo. Al trapianto non interrarla e non rincalzarla: il punto d\'innesto deve restare fuori dalla terra.</p>' : ''}
        <p class="muted piccolo">Elenco in costruzione: ci sono le pagine del catalogo lette finora, non tutte.</p></details>`; })()}
    <details class="card"><summary>💧 Acqua: quanta e ogni quanto</summary>
      <p><strong>Quanta: ${V.ETICHETTA_ACQUA[bis.livello]}.</strong> ${esc(bis.nota)}</p>
      <p><strong>Ogni quanto: ${esc(fr.nome.toLowerCase())}.</strong> ${esc(fr.perche)}</p>
      <p class="piccolo">Il momento in cui non deve mai mancare: dalla fioritura a quando ingrossano frutti, cespi o radici. Verso la raccolta ne serve meno.</p>
      ${ac.adesso ? `<p class="ad-modo ${ac.serveOra ? 'aspetta' : 'ok'}"><strong>Se pianti in questi giorni:</strong> ${esc(ac.adesso)}</p>` : ''}
      <ul class="elenco">${ac.impianto.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      ${om ? `<div class="etichetta">Ogni quanto, secondo ${esc(om.fonte || 'Orto Mio')}</div><ul class="elenco">${om.acqua.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        ${urlOrtoMio(specie) ? `<p class="muted piccolo">Sono le indicazioni di chi produce le piantine, per un terreno medio. Il nostro è sabbioso e asciuga in fretta: d'estate stai sul numero più alto. <a href="${urlOrtoMio(specie)}" target="_blank" rel="noopener">Scheda Orto Mio</a></p>` : ''}` : ''}
      ${ac.stagioni.length ? `<div class="etichetta">${om ? 'Stima per stagione sul nostro terreno' : 'Ogni quanto, quando è cresciuta'}</div>
        <table class="tab-semplice">${ac.stagioni.map(([n, t], i) => `<tr class="${i === ac.attuale ? 'ad-ora' : ''}"><td><strong>${n}</strong>${i === ac.attuale ? ' <span class="pill">adesso</span>' : ''}</td><td>${esc(t)}</td></tr>`).join('')}</table>
        <p class="muted piccolo">Con la goccia, su terreno sabbioso (asciuga in fretta: d'estate turni giornalieri o a giorni alterni). Con il telo o la paglia serve meno acqua; a mano con la canna un po' di più. Meglio la mattina presto.</p>
        <p class="muted piccolo">Da dove vengono i dati: ${fr.daTabella ? 'profondità delle radici e sensibilità alla sete dalle tabelle FAO' : 'questo ortaggio non è nelle tabelle FAO, l\'ho classificato per somiglianza'}; i giorni tra un turno e l'altro sono una traduzione pratica per il nostro terreno, da aggiustare guardando la terra. ${R.FONTI_ACQUA.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' · ')}</p>` : ''}</details>
    ${G.GUIDA[specie] ? `<button class="btn grande" data-go="#/guida/${specie}">📖 Guida completa: sostegni, tagli, problemi</button>` : ''}
    ${(() => { const v = VIDEO_ORTAGGIO[specie]; const u = urlOrtoMio(specie); if (!v && !u) return '';
      return `<details class="card"><summary>${v ? '🎬 Video' : '📄 Scheda Orto Mio'}${v && u ? ' e scheda Orto Mio' : ''}</summary>
        ${v ? `<p><a href="https://www.youtube.com/watch?v=${v[0]}" target="_blank" rel="noopener">▶️ ${esc(v[1])}</a>${v[2] ? ` <span class="muted piccolo">· ${esc(v[2])}</span>` : ''}</p>` : ''}
        ${v && v[2] ? '<p class="muted piccolo">Matt coltiva nel Nord Italia: i consigli sul come valgono anche qui, ma per le date guarda il calendario di questa pagina, perché da noi sulla costa la stagione parte prima.</p>' : ''}
        ${u ? `<p><a href="${u}" target="_blank" rel="noopener">📄 La scheda di Orto Mio</a></p>` : ''}</details>`; })()}
    ${S.lotti && S.lotti.length ? '<button class="btn secondario grande" data-go="#/piantato">🌱 Ho seminato o piantato</button>' : ''}`,
    { indietro: '#/adesso', attivo: 'adesso', senzaLotto: true });
  attaccaOrtaggio();
}

// ---------- Ho seminato o piantato: le colture in programma diventano "in campo" e partono i promemoria ----------
function viewPiantato() {
  const ids = new Set(lottiVisibili().map((l) => l.id));
  const prog = S.dati.colture.filter((c) => ids.has(c.lotto_id) && c.stato === 'programmata').sort((x, y) => x.data_impianto.localeCompare(y.data_impianto));
  const nomeF = (c) => { const f = S.dati.filari.find((x) => x.id === c.filare_id); return f ? `filare ${f.nome}${f.meta ? ' · ' + (f.meta === 'invernale' ? '❄️' : '☀️') : ''}` : 'filare'; };
  const gruppi = new Map();
  prog.forEach((c) => { const k = [c.lotto_id, c.specie, c.varieta || '', c.tipo_impianto || '', c.data_impianto].join('|'); if (!gruppi.has(k)) gruppi.set(k, []); gruppi.get(k).push(c); });
  const lista = [...gruppi.values()];
  layout('Ho seminato o piantato', `
    <form class="card" id="form">
      <p class="muted piccolo">Segna qui quello che hai messo in campo. Da quella data partono da soli i promemoria: acqua, concime, tagli e legature, acqua ramata dove serve e inizio della raccolta.</p>
      ${sceltaData()}
      <div class="etichetta">Cosa hai messo</div>
      ${lista.length ? lista.map((cs, gi) => { const c = cs[0]; const i = R.infoColtura(c.specie); const tra = R.giorniTra(oggi(), c.data_impianto);
        return `<div class="sc-riga" data-gruppo-p="${gi}">
          <label class="sc-testa"><input type="checkbox" data-tutti="${gi}"><span class="sc-ic">${i.icona}</span>
            <span class="sc-nome"><strong>${esc(i.nome)}${c.varieta ? ' ' + esc(c.varieta) : ''}</strong>
              <span class="muted piccolo">${R.TIPI_IMPIANTO[c.tipo_impianto || R.tipoPredefinito(c.specie)].icona} ${esc(R.etichettaTipo(c.specie, c.tipo_impianto || R.tipoPredefinito(c.specie)))} · era in programma per il ${fData(c.data_impianto).replace(/ \d{4}$/, '')}${tra < 0 ? ' (in ritardo)' : ''} · ${cs.length === 1 ? nomeF(c) : cs.length + ' filari'}${S.lotti.length > 1 ? ' · ' + esc(S.lotti.find((l) => l.id === c.lotto_id)?.nome || '') : ''}</span></span></label>
          ${cs.length > 1 ? `<details class="sc-dett"><summary class="piccolo">Ne ho messa solo una parte</summary>${cs.map((x) => `<label class="check-riga"><input type="checkbox" data-col="${x.id}" data-di="${gi}"> ${esc(nomeF(x))}</label>`).join('')}</details>` : `<input type="checkbox" class="nascosto" data-col="${c.id}" data-di="${gi}">`}
        </div>`; }).join('') : '<p class="muted">Non hai colture in programma. Se hai messo qualcosa, aggiungila qui sotto.</p>'}
      ${lista.length ? '<button class="btn grande" type="submit">🌱 Segna come in campo</button>' : ''}
    </form>
    <button class="btn secondario grande" data-go="#/lotto">＋ Ho messo una coltura che non era in programma</button>
    <p class="muted piccolo centro-testo">Si apre il lotto: tocca il filare e poi "＋ Coltura".</p>`, { attivo: 'registra', indietro: '#/registra' });
  attivaScelte((g, v) => { if (g === 'quando') document.getElementById('altraData').classList.toggle('nascosto', v !== 'altra'); });
  $app.querySelectorAll('[data-tutti]').forEach((x) => (x.onchange = () => { $app.querySelectorAll(`[data-col][data-di="${x.dataset.tutti}"]`).forEach((y) => { y.checked = x.checked; }); x.closest('.sc-riga').classList.toggle('on', x.checked); }));
  $app.querySelectorAll('details [data-col]').forEach((x) => (x.onchange = () => { const tutti = [...$app.querySelectorAll(`[data-col][data-di="${x.dataset.di}"]`)]; const t = $app.querySelector(`[data-tutti="${x.dataset.di}"]`);
    t.checked = tutti.every((y) => y.checked); t.indeterminate = !t.checked && tutti.some((y) => y.checked); x.closest('.sc-riga').classList.toggle('on', tutti.some((y) => y.checked)); }));
  const f = document.getElementById('form');
  f.onsubmit = async (e) => { e.preventDefault();
    const scelti = [...$app.querySelectorAll('[data-col]:checked')].map((x) => Number(x.dataset.col)); const data = leggiData();
    if (!scelti.length) return toast('Metti la spunta su quello che hai messo', 'errore');
    if (!data || data > oggi()) return toast('Scegli una data di oggi o passata', 'errore');
    e.submitter.disabled = true;
    const ok = await conErrore(async () => { for (const idC of scelti) await db.aggiorna('colture', idC, { stato: 'attiva', data_impianto: data }); return true; });
    if (!ok) { e.submitter.disabled = false; return; }
    const specie = [...new Set(scelti.map((idC) => prog.find((c) => c.id === idC).specie))];
    invalida();
    // lista delle cose da fare: subito, e poi le scadenze che da oggi compaiono nel calendario
    const messe = scelti.map((idC) => ({ ...prog.find((c) => c.id === idC), stato: 'attiva', data_impianto: data }));
    const scad = R.prossimeScadenze({ colture: messe, attivita: [], oggi: oggi(), giorni: 150, filari: S.dati.filari });
    const corta = (d) => fData(d).replace(/ \d{4}$/, '');
    const blocchi = specie.map((sp) => { const i = R.infoColtura(sp); const g = G.GUIDA[sp] || {}; const om = ORTOMIO[sp];
      const ac = R.acquaImpianto(sp, S.meteo, oggi()); const pn = R.pacciamaturaNaturale(sp); const te = om && om.telo ? om.telo : R.teloPer(sp).livello;
      const tipi = new Set(messe.filter((c) => c.specie === sp).map((c) => c.tipo_impianto || R.tipoPredefinito(sp)));
      const subito = [
        tipi.has('seme') && tipi.size === 1 ? 'Bagna a pioggia fine dopo la semina e tieni umido finché spunta.' : 'Bagna bene ogni foro subito dopo aver piantato.',
        ac.adesso ? ac.adesso.split('. ')[0] + '.' : null,
        te === 'si' ? 'Controlla che il telo sia teso e ben fermato intorno ai fori.' : pn ? `Quando le piante sono alte una spanna, metti ${pn.materiale.split(/,| o /)[0]} intorno (5–10 cm, lasciando libero il colletto).` : null,
        (g.sostegno || []).length || (g.legatura || []).length ? 'Prepara i sostegni: meglio metterli adesso che quando le radici sono cresciute.' : null,
        'Tra una settimana fai un giro: sostituisci le piantine che non hanno attecchito.',
        sp === 'pomodoro' ? 'Quando hanno attecchito, metti una piantina di basilico ogni 3 pomodori, a 15–20 cm dal foro dalla parte del sole.' : null,
      ].filter(Boolean);
      const perTesto = new Map(); scad.filter((e) => e.coltura && e.coltura.specie === sp).sort((x, y) => x.data.localeCompare(y.data))
        .forEach((e) => { const v = perTesto.get(e.testo); if (!v) perTesto.set(e.testo, { data: e.data, testo: e.testo, date: new Set([e.data]) }); else v.date.add(e.data); });
      const poi = [...perTesto.values()].slice(0, 8);
      return `<div class="card"><h2>${immagine(sp, 'img-coltura media') || i.icona} ${esc(i.nome)}</h2>
        <div class="etichetta">Da fare adesso</div>
        ${subito.map((t, k) => `<label class="check-riga"><input type="checkbox" data-fatto="${sp}-${data}-${k}"> ${esc(t)}</label>`).join('')}
        <div class="etichetta">Nei prossimi mesi (già nel calendario)</div>
        ${poi.length ? `<ul class="riepilogo">${poi.map((e) => `<li><span>${corta(e.data)}</span><span class="piccolo">${esc(e.testo)}${e.date.size > 1 ? ` <span class="muted">(poi altre ${e.date.size - 1} ${e.date.size === 2 ? 'volta' : 'volte'})</span>` : ''}</span></li>`).join('')}</ul>` : '<p class="muted piccolo">Le scadenze compaiono nel calendario man mano che si avvicinano.</p>'}
        <p class="piccolo"><a href="#/adesso/${sp}">Scheda completa: acqua, telo, distanze ›</a></p></div>`; }).join('');
    $app.querySelector('main').innerHTML = `<div class="card fatto-ordine"><div class="logo-grande">🌱</div><h2>Segnato: ${scelti.length === 1 ? '1 filare' : scelti.length + ' filari'} in campo dal ${fData(data)}</h2>
        <p>Ho messo nel <strong>Calendario</strong> tutte le attività che partono da questa data: acqua, concime, tagli, sostegni, trattamenti e inizio raccolta. Qui sotto la lista delle cose da fare, ortaggio per ortaggio.</p></div>
      ${blocchi}
      <button class="btn grande" data-go="#/calendario">📅 Apri il calendario</button>
      <button class="btn secondario grande" data-go="#/">Vai a Oggi</button>
      <button class="btn secondario grande" data-go="#/piantato">Segna altro</button>`;
    $app.querySelectorAll('[data-fatto]').forEach((x) => { const k = 'orto-fatto-' + x.dataset.fatto; try { x.checked = localStorage.getItem(k) === '1'; } catch { /* pazienza */ }
      x.onchange = () => { try { if (x.checked) localStorage.setItem(k, '1'); else localStorage.removeItem(k); } catch { /* pazienza */ } }; });
    scrollTo(0, 0);
  };
}

function sceltaData() {
  const ieri = R.aggiungiGiorni(oggi(), -1);
  return `<div class="etichetta">Quando</div>
    <div class="scelte" data-gruppo="quando">
      <button type="button" data-val="${oggi()}" class="on">Oggi</button>
      <button type="button" data-val="${ieri}">Ieri</button>
      <button type="button" data-val="altra">Altra data</button>
    </div>
    <input type="date" id="altraData" class="nascosto" value="${oggi()}" max="${oggi()}">`;
}
function leggiData() {
  const v = valoreScelta('quando');
  return v === 'altra' ? document.getElementById('altraData').value : v;
}

// Parole difficili trovate in un testo, spiegate in una riga (con il video)
function spiegaParole(testo, max = 2) {
  return paroleIn(testo, max).map((p) => `<p class="parola-spiegata">📖 <strong>${esc(p.parola)}</strong> = ${esc(p.semplice)}. <a href="${linkVideoParola(p)}" target="_blank" rel="noopener">▶️ video</a></p>`).join('');
}
// ---------- Accortezze: cosa ricordare per un lavoro su una certa coltura ----------
const CONCIME_FAMIGLIA = {
  solanacee: 'Pianta esigente: poco concime e spesso. Dalla fioritura meglio un concime con più potassio che azoto: troppo azoto dà foglie e pochi frutti.',
  cucurbitacee: 'Pianta molto esigente: compost alla base e concime liquido ogni 15 giorni da quando inizia a produrre.',
  legumi: 'Non serve concime azotato: l\'azoto se lo procura da sola. Al massimo un po\' di compost maturo.',
  alliacee: 'Niente concime fresco né letame: fa marcire i bulbi. Basta il terreno concimato per la coltura precedente.',
  foglie_radici: 'Concime moderato: troppo azoto rende le foglie acquose e fa spaccare radici e cespi.',
  aromatiche: 'Poco concime: troppo azoto toglie profumo.',
  perenni: 'Compost maturo alla base una o due volte l\'anno, a fine inverno e dopo il raccolto.',
  sovescio: 'Non si concima.',
};
function accortezze(tipo, c) {
  const info = R.COLTURE[c.specie]; if (!info) return null;
  const g = G.GUIDA[c.specie] || {}; const tv = V.riconosci(c.specie, c.varieta);
  const out = { righe: [], tecniche: [], guida: true };
  const delTipo = (re) => (tv ? tv.cambia.filter((x) => re.test(x)) : []);
  if (tipo === 'potatura') {
    out.righe = [...delTipo(/femminell|cima|fust|foglie|fiore|pota|tagli/i), ...(g.taglio || [])];
    if (tv && (tv.senza || []).some((x) => /femminell/i.test(x))) out.righe = out.righe.filter((x) => !/^Sfemminellatura ogni settimana|uno o due fusti|Cimatura a fine agosto/i.test(x));
    out.tecniche = [...(g.tecniche || []), 'igiene'];
  } else if (tipo === 'legatura') {
    out.righe = [...delTipo(/sostegn|tutor|lega|canne|rete|recinto/i), ...(g.legatura || [])];
    if (!out.righe.length) out.righe = [(g.sostegno || []).length ? 'Guida la pianta sul sostegno e controlla che non sfreghi.' : 'Questa coltura di solito non si lega.'];
    out.tecniche = [...new Set([...(g.sostegno || []).map((x) => x[0]).slice(0, 2), ...((g.legatura || []).length ? ['otto', 'dove'] : [])])];
  } else if (tipo === 'irrigazione') {
    const a = V.bisognoAcqua(c.specie, c.varieta);
    out.righe = [`Bisogno d'acqua: ${V.ETICHETTA_ACQUA[a.livello]}. ${a.nota}`, 'Bagna al piede, la mattina presto; mai sulle foglie.', ...(g.attenzione || []).filter((x) => /acqua|bagn/i.test(x))];
  } else if (tipo === 'rame') {
    out.righe = info.rame
      ? ['Coltura sensibile alla peronospora: il rame è utile come prevenzione, prima della pioggia.', 'Tratta a foglie asciutte, senza vento, bagnando anche sotto le foglie.', 'Rispetta la dose dell\'etichetta e i giorni di attesa prima di raccogliere.', 'Non trattare in piena fioritura né nelle ore calde.']
      : ['Su questa coltura di solito il rame non serve: usalo solo se vedi una malattia che lo richiede.', 'Rispetta sempre dose e giorni di attesa dell\'etichetta.'];
    out.problemi = P.problemiDi(c.specie).filter((x) => x.tipo === 'fungo').slice(0, 3);
  } else if (tipo === 'trattamento') {
    out.righe = ['Prima di trattare riconosci il problema: molti si risolvono senza prodotti.', 'Tratta la sera, senza vento, mai sui fiori aperti: proteggi le api.', 'Segna nelle note il prodotto e la dose: ti serve per rispettare i giorni di attesa.'];
    out.problemi = P.problemiDi(c.specie).filter((x) => x.tipo !== 'fisio').slice(0, 5);
  } else if (tipo === 'concimazione') {
    out.righe = [CONCIME_FAMIGLIA[info.famiglia] || 'Concime moderato.', 'Distribuisci a terreno umido, lontano dal fusto, e bagna dopo.', ...(g.attenzione || []).filter((x) => /concim|azoto|compost/i.test(x)), ...delTipo(/concim|azoto|nutrim/i)];
  } else if (tipo === 'sarchiatura') {
    const rinc = (g.tecniche || []).includes('rincalzo');
    out.righe = [rinc ? 'Questa coltura va rincalzata: porta terra dai lati verso il piede.' : 'Zappa in superficie (2–3 cm), lontano dal fusto, per non tagliare le radici.', 'Lavora con terreno asciutto in superficie: le erbe tolte seccano subito.', 'Dove c\'è il telo non serve: togli solo le erbe che spuntano dai fori.'];
    out.tecniche = rinc ? ['rincalzo'] : [];
  } else return null;
  out.righe = [...new Set(out.righe)].slice(0, 7);
  return out;
}
function schedaAccortezze(tipo, c, aperta = true) {
  const a = accortezze(tipo, c); if (!a) return '';
  const tv = V.riconosci(c.specie, c.varieta);
  return `<details class="card accortezze" ${aperta ? 'open' : ''}><summary>${etichetta(c)}${tv ? ` <span class="pill">${esc(tv.nome.toLowerCase())}</span>` : ''}</summary>
    <ul class="elenco">${a.righe.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    ${(a.tecniche || []).map((id) => { const v = G.tecnica(id); return v ? schedaTecnica(v) : ''; }).join('')}
    ${(a.problemi || []).length ? `<p class="piccolo"><strong>Problemi più frequenti:</strong> ${a.problemi.map((x) => esc(x.nome)).join(', ')}. <button type="button" class="link" data-go="#/guida/problemi?coltura=${c.specie}">Come riconoscerli</button></p>` : ''}
  </details>`;
}

function viewRegistra(q) {
  const coltura = q.get('coltura') ? S.dati.colture.find((c) => String(c.id) === q.get('coltura')) : null;
  let lotti = lottiVisibili();
  if (coltura) lotti = S.lotti.filter((l) => l.id === coltura.lotto_id);
  if (!lotti.length) return layout('Registra', '<div class="card vuoto">Nessun lotto assegnato.</div>', { attivo: 'registra' });
  let lotto = lotti[0];
  const tipo = q.get('tipo') || '';

  let sceltaDove = ''; let primaLePiante = ['potatura', 'legatura', 'rame', 'trattamento', 'concimazione'].includes(tipo);
  const destinazioni = (l) => {
    const fs = S.dati.filari.filter((f) => f.lotto_id === l.id);
    const cs = S.dati.colture.filter((c) => c.lotto_id === l.id && c.stato === 'attiva');
    const sel = sceltaDove || (coltura ? 'c' + coltura.id : 'lotto');
    const bf = fs.map((f) => `<button type="button" data-val="f${f.id}" class="${sel === 'f' + f.id ? 'on' : ''}">Filare ${esc(f.nome)}</button>`).join('');
    const bc = cs.map((c) => `<button type="button" data-val="c${c.id}" class="${sel === 'c' + c.id ? 'on' : ''}">${etichetta(c)}</button>`).join('');
    // per i lavori sulle piante (potatura, legatura…) vengono prima le colture, poi i filari
    return `<button type="button" data-val="lotto" class="${sel === 'lotto' ? 'on' : ''}">🌿 Tutto il lotto</button>` + (primaLePiante ? bc + bf : bf + bc);
  };

  layout('Registra attività', `
    ${sezione() === 'oliveto' ? '' : `<button class="btn grande raccolto" data-go="#/piantato">🌱 Ho seminato o piantato</button>
    <p class="muted piccolo centro-testo">Segna la data: da lì partono i promemoria di tagli, legature, acqua ramata e raccolta.</p>`}
    <form class="card" id="form">
      <div class="etichetta">Cosa hai fatto</div>
      <div class="scelte tipi" data-gruppo="tipo">
        ${Object.entries(R.TIPI_ATTIVITA).map(([k, t]) => `<button type="button" data-val="${k}" class="${k === tipo ? 'on' : ''}"><span>${t.icona}</span>${t.label}</button>`).join('')}
      </div>
      <div id="cosaVuolDire"></div>
      ${lotti.length > 1 ? `<div class="etichetta">Lotto</div><div class="scelte" data-gruppo="lotto">
        ${lotti.map((l, i) => `<button type="button" data-val="${l.id}" class="${i === 0 ? 'on' : ''}">${esc(l.nome)}</button>`).join('')}</div>` : ''}
      <div class="etichetta" id="etDove">Dove</div>
      <div class="scelte dove" data-gruppo="dove">${destinazioni(lotto)}</div>
      <div id="accortezze"></div>
      ${sceltaData()}
      <label>Note <span class="muted piccolo">(facoltative: prodotto, dose, minuti…)</span><textarea id="note" rows="2"></textarea></label>
      <button class="btn grande" type="submit">Salva</button>
    </form>`, { attivo: 'registra', indietro: coltura ? `#/coltura/${coltura.id}` : null });

  // accortezze per il lavoro scelto, sulla pianta scelta
  const SULLE_PIANTE = ['potatura', 'legatura', 'rame', 'trattamento', 'concimazione', 'irrigazione', 'sarchiatura'];
  const mostraAccortezze = () => {
    const box = document.getElementById('accortezze'); if (!box) return;
    const t = valoreScelta('tipo'); const dove = valoreScelta('dove') || 'lotto';
    const tt = t && R.TIPI_ATTIVITA[t];
    document.getElementById('cosaVuolDire').innerHTML = tt ? `<p class="parola-spiegata">${esc(tt.cosa)}${tt.video ? ` <a href="https://www.youtube.com/results?search_query=${encodeURIComponent(tt.video)}" target="_blank" rel="noopener">▶️ Guarda come si fa</a>` : ''}</p>` : '';
    const sullePiante = SULLE_PIANTE.includes(t);
    document.getElementById('etDove').textContent = sullePiante && t !== 'irrigazione' && t !== 'sarchiatura' ? 'Dove? Su quali piante?' : 'Dove';
    if (!sullePiante) { box.innerHTML = ''; return; }
    const attive = S.dati.colture.filter((c) => c.lotto_id === lotto.id && c.stato === 'attiva');
    let scelte; let unica = false;
    if (dove.startsWith('c')) { scelte = attive.filter((c) => String(c.id) === dove.slice(1)); unica = true; }
    else if (dove.startsWith('f')) scelte = attive.filter((c) => String(c.filare_id) === dove.slice(1));
    else scelte = attive;
    // una scheda per ogni tipo di pianta diverso
    const diverse = [...new Map(scelte.map((c) => [c.specie + '|' + (V.riconosci(c.specie, c.varieta)?.id || ''), c])).values()];
    const nomeLavoro = R.TIPI_ATTIVITA[t].label.toLowerCase();
    if (!diverse.length) { box.innerHTML = `<p class="muted piccolo">Qui non ci sono colture in campo: le accortezze per ${esc(nomeLavoro)} compaiono quando scegli una pianta.</p>`; return; }
    box.innerHTML = `<div class="etichetta">💡 Accortezze per ${esc(nomeLavoro)}</div>
      ${unica || diverse.length === 1 ? '' : `<p class="muted piccolo">${dove === 'lotto' ? 'Nel lotto' : 'In questo filare'} ci sono ${diverse.length} tipi di piante: scegli la pianta in "Dove" per registrare il lavoro su quella, oppure leggi qui sotto le indicazioni per ognuna.</p>`}
      ${diverse.slice(0, 12).map((c) => schedaAccortezze(t, c, unica || diverse.length === 1)).join('')}`;
  };
  const alCambio = (gruppo, val) => {
    if (gruppo === 'dove') sceltaDove = val;
    if (gruppo === 'lotto') sceltaDove = '';
    if (gruppo === 'tipo') { const prima = ['potatura', 'legatura', 'rame', 'trattamento', 'concimazione'].includes(val);
      if (prima !== primaLePiante) { primaLePiante = prima; sceltaDove = valoreScelta('dove') || sceltaDove; document.querySelector('.scelte.dove').innerHTML = destinazioni(lotto); attivaScelte(alCambio); } }
    if (gruppo === 'tipo' || gruppo === 'dove' || gruppo === 'lotto') setTimeout(mostraAccortezze, 0);
    if (gruppo === 'quando') document.getElementById('altraData').classList.toggle('nascosto', val !== 'altra');
    if (gruppo === 'lotto') {
      lotto = S.lotti.find((l) => String(l.id) === val);
      document.querySelector('.scelte.dove').innerHTML = destinazioni(lotto);
      attivaScelte(alCambio);
    }
  };
  attivaScelte(alCambio);
  mostraAccortezze();
  document.getElementById('form').onsubmit = async (e) => {
    e.preventDefault();
    const t = valoreScelta('tipo');
    if (!t) { toast('Scegli cosa hai fatto', 'errore'); return; }
    const dove = valoreScelta('dove') || 'lotto';
    const riga = { tipo: t, data: leggiData(), lotto_id: lotto.id, note: document.getElementById('note').value.trim() || null };
    if (dove.startsWith('f')) riga.filare_id = Number(dove.slice(1));
    if (dove.startsWith('c')) riga.coltura_id = Number(dove.slice(1));
    e.submitter.disabled = true;
    const r = await conErrore(() => db.inserisciOCoda('attivita', riga));
    if (r) {
      toast(r.inCoda ? 'Salvato sul telefono: verrà inviato appena c\'è rete' : 'Registrato ✓');
      if (!r.inCoda) S.dati.attivita.unshift(r);
      vai(coltura ? `#/coltura/${coltura.id}` : '#/');
    } else e.submitter.disabled = false;
  };
}

// ---------------------------------------------------------------------
// RACCOLTO
// ---------------------------------------------------------------------
function viewRaccolto(q) {
  const ids = new Set(lottiVisibili().map((l) => l.id));
  const scelta = q.get('coltura');
  const cs = S.dati.colture.filter((c) => (ids.has(c.lotto_id) || String(c.id) === scelta) && c.stato === 'attiva');
  if (!cs.length) return layout('Raccolto', `<div class="card vuoto">Nessuna coltura attiva. Aggiungi prima una coltura dal lotto.</div>
    <button class="btn grande" data-go="#/lotto">Vai al lotto</button>`, { attivo: 'oggi' });
  const sel = scelta || (cs.length === 1 ? String(cs[0].id) : '');
  const multipli = new Set(cs.map((c) => c.lotto_id)).size > 1;
  const nomeL = (id) => S.lotti.find((l) => l.id === id)?.nome || '';
  layout('Raccolto', `
    <form class="card" id="form">
      <div class="etichetta">Coltura</div>
      <div class="scelte dove" data-gruppo="coltura">
        ${cs.map((c) => `<button type="button" data-val="${c.id}" class="${String(c.id) === sel ? 'on' : ''}">${etichetta(c)}${multipli ? ` <span class="piccolo muted">${esc(nomeL(c.lotto_id))}</span>` : ''}</button>`).join('')}
      </div>
      <div class="etichetta">Quanti kg</div>
      <div class="kg-box">
        <button type="button" class="kg-meno" aria-label="Meno">−</button>
        <input id="kg" type="number" inputmode="decimal" step="0.01" min="0.01" value="1" required>
        <button type="button" class="kg-piu" aria-label="Più">＋</button>
      </div>
      <div class="kg-rapidi">${[0.5, 1, 2, 5, 10].map((n) => `<button type="button" data-kg="${n}">${kg(n)} kg</button>`).join('')}</div>
      ${S.dati.negozioAttivo && !S.offline ? `<div class="etichetta">Di questi, quanti kg metti a disposizione per le prenotazioni?</div>
      <div class="vendi-box"><input id="kgVendi" type="number" inputmode="decimal" step="0.01" min="0" value="0" aria-label="Chili per le prenotazioni">
        <button type="button" class="btn secondario piccolo-btn" data-vendi="0">Niente</button><button type="button" class="btn secondario piccolo-btn" data-vendi="0.5">Metà</button><button type="button" class="btn secondario piccolo-btn" data-vendi="1">Tutto</button></div>
      <p class="muted piccolo" id="vendiNota">Tieni tutto per te.</p>` : ''}
      ${S.dati.fotoAttive && !S.offline ? `<div class="etichetta">Foto della bilancia <span class="muted piccolo">(facoltativa)</span></div>
      <label class="btn secondario grande foto-btn">📷 Fotografa la bilancia<input type="file" id="foto" accept="image/*" capture="environment" hidden></label>
      <div id="fotoAnteprima"></div>` : ''}
      ${sceltaData()}
      <label>Note <span class="muted piccolo">(facoltative)</span><input id="note"></label>
      <button class="btn grande raccolto" type="submit" data-poi="fine">🧺 Salva raccolto</button>
      <button class="btn secondario grande" type="submit" data-poi="altro">＋ Salva e aggiungi un altro prodotto</button>
    </form>
    <button class="btn secondario grande" data-go="#/raccolti">📊 Grafici e storico dei raccolti</button>
    <button class="btn secondario grande" data-go="#/cassette">📦 Prepara una cassetta</button>`, { attivo: 'oggi', indietro: scelta ? `#/coltura/${scelta}` : '#/' });
  // foto della bilancia: la rimpicciolisco e la mostro grande, così si legge il peso mentre lo si scrive
  let fotoDati = null;
  const fIn = document.getElementById('foto');
  if (fIn) fIn.onchange = async () => {
    const f = fIn.files && fIn.files[0]; if (!f) return;
    try { fotoDati = await rimpicciolisci(f); } catch { fotoDati = null; toast('Non riesco a leggere la foto', 'errore'); return; }
    document.getElementById('fotoAnteprima').innerHTML = `<img src="${fotoDati}" alt="Foto della bilancia" class="foto-bilancia">
      <p class="muted piccolo">Leggi il peso sulla foto e scrivilo nel campo dei kg qui sopra: la foto resta salvata insieme al raccolto.</p>`;
    document.getElementById('kg').focus(); document.getElementById('kg').select();
  };
  const inp = document.getElementById('kg');
  // quanti kg vanno in vendita e quanti restano a me
  const kv = document.getElementById('kgVendi');
  const nomeVendita = (c) => `${R.infoColtura(c.specie).nome}${c.varieta ? ' ' + c.varieta.trim() : ''}`;
  const aggVendi = () => { if (!kv) return;
    const tot = Number(String(inp.value).replace(',', '.')) || 0; let v = Number(String(kv.value).replace(',', '.')) || 0; if (v > tot) { v = tot; kv.value = tot; }
    document.getElementById('vendiNota').textContent = v > 0 ? `${kg(v)} kg prenotabili, ${kg(Math.round((tot - v) * 100) / 100)} kg per te.` : 'Tieni tutto per te.'; };
  if (kv) { kv.oninput = aggVendi; inp.addEventListener('input', aggVendi);
    $app.querySelectorAll('[data-vendi]').forEach((b) => (b.onclick = () => { kv.value = Math.round((Number(String(inp.value).replace(',', '.')) || 0) * Number(b.dataset.vendi) * 100) / 100; aggVendi(); })); }
  attivaScelte((g, v) => { if (g === 'quando') document.getElementById('altraData').classList.toggle('nascosto', v !== 'altra'); if (g === 'coltura') aggVendi(); });
  const passo = () => (Number(inp.value) >= 5 ? 1 : 0.5);
  $app.querySelector('.kg-meno').onclick = () => { inp.value = Math.max(0.1, Math.round((Number(inp.value) - passo()) * 10) / 10);  aggVendi(); };
  $app.querySelector('.kg-piu').onclick = () => { inp.value = Math.round((Number(inp.value) + passo()) * 10) / 10;  aggVendi(); };
  $app.querySelectorAll('[data-kg]').forEach((b) => (b.onclick = () => { inp.value = b.dataset.kg;  aggVendi(); }));
  document.getElementById('form').onsubmit = async (e) => {
    e.preventDefault();
    const colturaId = valoreScelta('coltura');
    if (!colturaId) { toast('Scegli la coltura', 'errore'); return; }
    const k = Number(String(inp.value).replace(',', '.'));
    if (!(k > 0)) { toast('Inserisci i kg', 'errore'); return; }
    const c = S.dati.colture.find((x) => String(x.id) === colturaId);
    e.submitter.disabled = true;
    const r = await conErrore(() => db.inserisciOCoda('raccolti', { coltura_id: c.id, lotto_id: c.lotto_id, kg: k, data: leggiData(),
      note: document.getElementById('note').value.trim() || null }));
    if (r) {
      if (!r.inCoda) { S.dati.raccolti.unshift(r);
        if (fotoDati) { const okF = await conErrore(() => db.salvaFotoRaccolto(r.id, r.lotto_id, fotoDati)); if (okF) S.dati.conFoto.push(r.id); } }
      const inV = kv && !r.inCoda ? Math.min(k, Number(String(kv.value).replace(',', '.')) || 0) : 0;
      if (inV > 0) await mettiInVendita(c.lotto_id, c.specie, nomeVendita(c), inV);
      toast(r.inCoda ? 'Salvato sul telefono: verrà inviato appena c\'è rete' : `${kg(k)} kg di ${R.infoColtura(c.specie).nome.toLowerCase()} registrati${inV > 0 ? `, ${kg(inV)} prenotabili` : ''} ✓`);
      if (e.submitter.dataset.poi === 'altro') { render(); return; }
      vai(scelta ? `#/coltura/${scelta}` : '#/');
    } else e.submitter.disabled = false;
  };
}

// ---------------------------------------------------------------------
// CALENDARIO
// ---------------------------------------------------------------------
const ETICHETTE_LAVORO = { impianto: ['🌱', 'Da mettere in campo'], raccolta: ['🧺', 'Inizio raccolta'] };
const nomeLavoro = (tipo) => ETICHETTE_LAVORO[tipo] || [R.TIPI_ATTIVITA[tipo].icona, R.TIPI_ATTIVITA[tipo].label];
const senzaIcona = (s) => s.replace(/^\S+\s/, '');

// File per il calendario del telefono (formato .ics): un impegno per settimana e per tipo di lavoro
function scaricaIcs(settimane, titolo) {
  const pulisci = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const piega = (riga) => { const pezzi = []; let r = riga; while (r.length > 70) { pezzi.push(r.slice(0, 70)); r = ' ' + r.slice(70); } pezzi.push(r); return pezzi.join('\r\n'); };
  const giorno = (iso) => iso.replace(/-/g, '');
  const adesso = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const righe = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Orto Torvaianica//IT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${pulisci(titolo)}`];
  for (const s of settimane) for (const v of s.voci) {
    const [ic, nome] = nomeLavoro(v.tipo);
    // impianto e raccolta: un promemoria solo (il primo giorno); gli altri lavori: uno per ogni giorno in cui cadono
    const giorni = v.tipo === 'impianto' || v.tipo === 'raccolta' ? [[v.prima, v.volte]] : v.giorni;
    for (const [d, n] of giorni) righe.push('BEGIN:VEVENT', `UID:orto-${d}-${v.tipo}-${titolo.replace(/[^a-z0-9]/gi, '')}@ortotorvaianica.it`, `DTSTAMP:${adesso}`,
      `DTSTART;VALUE=DATE:${giorno(d)}`, `DTEND;VALUE=DATE:${giorno(R.aggiungiGiorni(d, 1))}`,
      piega(`SUMMARY:${pulisci(`${ic} ${nome}: ${v.colture.map(senzaIcona).join(', ')}`)}`),
      piega(`DESCRIPTION:${pulisci(v.testi.join('\n') + (v.tipo !== 'impianto' && v.tipo !== 'raccolta' && n > 1 ? `\nSu ${n} filari.` : '') + (v.tipo === 'impianto' ? `\n${R.luna(d).icona} ${R.luna(d).nome} quel giorno. Meteo e temperature: guarda l'avviso del mattino.` : '') + `\n${titolo}`)}`),
      'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${pulisci(nome)}`, 'TRIGGER:PT7H', 'END:VALARM', 'END:VEVENT');
  }
  righe.push('END:VCALENDAR');
  const el = document.createElement('a');
  el.href = URL.createObjectURL(new Blob([righe.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' }));
  el.download = `${titolo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`; document.body.appendChild(el); el.click(); el.remove();
}

function viewCalendario(q) {
  const oliv = sezione() === 'oliveto';
  const vista = oliv && q.get('vista') !== 'prossimi' ? 'stagione' : q.get('vista') || 'stagione';
  const mese = Number(q.get('mese') || oggi().slice(5, 7));
  let corpo = ''; let settimaneStagione = null; let titoloIcs = 'Orto Torvaianica'; let filtroParte = ''; let scelta = '';
  if (vista === 'stagione') {
    const parte = ['invernale', 'estiva'].includes(q.get('parte')) ? q.get('parte') : 'tutto';
    const lv = lottiVisibili(); const ids = new Set(lv.map((l) => l.id));
    const metaFilare = (id) => S.dati.filari.find((f) => f.id === id)?.meta;
    const cs = S.dati.colture.filter((c) => ids.has(c.lotto_id) && (parte === 'tutto' || metaFilare(c.filare_id) === parte));
    const ric = (S.dati.ricorrenze || []).filter((x) => ids.has(x.lotto_id) && (parte === 'tutto' || !(x.meta || metaFilare(x.filare_id) || metaFilare(S.dati.colture.find((c) => c.id === x.coltura_id)?.filare_id)) || (x.meta || metaFilare(x.filare_id) || metaFilare(S.dati.colture.find((c) => c.id === x.coltura_id)?.filare_id)) === parte));
    const eventi = R.calendario({ colture: cs, attivita: S.dati.attivita.filter((x) => ids.has(x.lotto_id)), oggi: oggi(), giorni: 365, ricorrenze: ric, filari: S.dati.filari });
    const sett = R.perSettimana(eventi); settimaneStagione = sett;
    titoloIcs = `Orto ${lv.length === 1 ? lv[0].nome : 'Torvaianica'}${parte !== 'tutto' ? ' ' + parte : ''}`;
    const perMese = new Map();
    sett.forEach((s) => { const k = (s.settimana < oggi() ? oggi() : s.settimana).slice(0, 7); if (!perMese.has(k)) perMese.set(k, []); perMese.get(k).push(s); });
    const giornoMese = (iso) => `${Number(iso.slice(8, 10))} ${R.MESI[Number(iso.slice(5, 7)) - 1].slice(0, 3)}`;
    filtroParte = oliv ? '' : `<div class="etichetta">Quale metà del lotto</div><div class="parti tre basse">
        <button class="parte tutto ${parte === 'tutto' ? 'on' : ''}" data-go="#/calendario?vista=stagione">Tutto</button>
        <button class="parte inv ${parte === 'invernale' ? 'on' : ''}" data-go="#/calendario?vista=stagione&parte=invernale">❄️ Invernale</button>
        <button class="parte est ${parte === 'estiva' ? 'on' : ''}" data-go="#/calendario?vista=stagione&parte=estiva">☀️ Estiva</button>
      </div>`;
    scelta = parte === 'tutto' ? 'tutto il lotto' : 'metà ' + parte;
    corpo = `
      ${sett.length ? [...perMese.entries()].map(([k, lista], i) => { const n = lista.reduce((t, x) => t + x.voci.length, 0);
        return `<details class="card tendina mese-card" ${i === 0 ? 'open' : ''}><summary>${R.MESI[Number(k.slice(5)) - 1]} ${k.slice(0, 4)} <span class="muted piccolo">${n} ${n === 1 ? 'lavoro' : 'lavori'}</span></summary>
        ${lista.map((s) => `<div class="sett"><div class="sett-data">${s.settimana <= oggi() ? 'Questa settimana' : `Settimana del ${giornoMese(s.settimana)}`}</div>
          ${s.voci.map((v) => { const [ic, nome] = nomeLavoro(v.tipo);
            const speciale = v.tipo === 'impianto' || v.tipo === 'raccolta';
            const quando = v.giorni.length > 1 ? `${v.giorni.length} giorni` : giornoLungo(v.prima);
            return `<div class="sett-voce ${v.tipo}"><span class="att-ic">${ic}</span><div><strong>${nome}</strong>
              <div class="piccolo">${v.colture.map(esc).join(' · ')}</div>${speciale ? `<div class="muted piccolo">dal ${giornoMese(v.prima)}</div>` : `
              <details class="sett-det"><summary>📅 ${esc(quando)}${v.volte > v.giorni.length ? ` · ${v.volte} filari` : ''} · cosa fare</summary>
                <ul class="elenco">${v.giorni.map(([d, n]) => `<li><strong>${esc(giornoLungo(d))}</strong>${n > 1 ? `: su ${n} filari, lo stesso giorno` : ''}</li>`).join('')}</ul>
                ${v.testi.map((t) => `<p class="piccolo">${esc(t)}</p>`).join('')}</details>`}${tastiComeSiFa(v.tipo, v.specie)}</div></div>`; }).join('')}</div>`).join('')}</details>`; }).join('')
        : oliv ? '<div class="card vuoto">Nessun lavoro in calendario per l\'oliveto.</div>' : `<div class="card vuoto">Il calendario si riempie da solo quando metti le colture nel piano.<br><br><button class="btn" data-go="#/lotto">Vai al lotto</button></div>`}
      ${sett.length ? `<button class="btn grande" id="btnIcs">📲 Aggiungi al calendario del telefono</button>
        <p class="muted piccolo centro-testo">Un promemoria per ogni giorno di lavoro, alle 7 del mattino. Se cambi il piano, riscaricalo.</p>` : ''}
      <a class="card voce-link" href="#/ricorrenze">⚙️ <strong>Personalizza il calendario</strong><small>Aggiungi attività tue con la cadenza che vuoi: ogni settimana, ogni 15 giorni, ogni mese…</small></a>
      <p class="muted piccolo">${oliv ? 'I mesi dei lavori seguono il clima del posto. Gli avvisi che dipendono dal meteo (gelo, vento, caldo) non sono qui: compaiono in "Oggi".' : 'I lavori delle colture in programma sono calcolati dalla data prevista: se pianti in un altro giorno si spostano. Gli avvisi che dipendono dal meteo (acqua ramata, gelo, vento) non sono qui: compaiono in "Oggi".'}</p>`;
  } else if (vista === 'prossimi') {
    const ids = new Set(lottiVisibili().map((l) => l.id));
    const sc = R.prossimeScadenze({ colture: S.dati.colture.filter((c) => ids.has(c.lotto_id)),
      attivita: S.dati.attivita.filter((a) => ids.has(a.lotto_id)), oggi: oggi(), giorni: 30,
      ricorrenze: (S.dati.ricorrenze || []).filter((x) => ids.has(x.lotto_id)), filari: S.dati.filari });
    const perData = {};
    sc.forEach((s) => (perData[s.data] = perData[s.data] || []).push(s));
    corpo = Object.keys(perData).length ? Object.entries(perData).map(([data, lista]) => `
      <h2 class="sez">${data === oggi() ? 'Oggi e arretrati' : giornoLungo(data)}</h2>
      <div class="card lista">${lista.map((s) => `<a class="att" href="${s.coltura ? '#/coltura/' + s.coltura.id : '#/ricorrenze'}"><span class="att-ic">${iconaScad(s.tipo)}</span>
        <div><strong>${s.etichetta}</strong><div class="muted piccolo">${esc(s.testo)}</div></div></a>`).join('')}</div>`).join('')
      : '<div class="card vuoto">Nessun lavoro in calendario. Aggiungi le colture nel lotto per avere i promemoria.</div>';
  } else {
    const lav = R.lavoriDelMese(mese);
    const voce = (lista, vuoto) => (lista.length ? `<div class="chips">${lista.map((x) => `<span class="chip">${x.icona} ${esc(x.nome)}</span>`).join('')}</div>` : `<p class="muted piccolo">${vuoto}</p>`);
    corpo = `
      <div class="mesi">${R.MESI.map((m, i) => `<button class="${i + 1 === mese ? 'on' : ''}" data-go="#/calendario?vista=mesi&mese=${i + 1}">${m.slice(0, 3)}</button>`).join('')}</div>
      <div class="card tre-scheda tre-s"><h2>🌰 Semina (diretta o in semenzaio)</h2>${voce(lav.semina, 'Niente da seminare.')}</div>
      <div class="card tre-scheda tre-p"><h2>🌱 Trapianto</h2>${voce(lav.trapianto, 'Niente da trapiantare.')}</div>
      <div class="card tre-scheda tre-r"><h2>🧺 Raccolta</h2>${voce(lav.raccolta, 'Poco da raccogliere.')}</div>
      <p class="muted piccolo">Calendario indicativo per la costa a sud di Roma, tutto all'aperto, senza serra.</p>`;
  }
  const nomeVista = { stagione: 'tutta la stagione', prossimi: 'prossimi 30 giorni', mesi: 'semine del mese' }[vista] || 'tutta la stagione';
  layout('Calendario', `${oliv ? '' : schedeAdesso('fare')}
    <details class="filtri-cal"><summary><span>⚙️ Filtri</span><span class="muted piccolo">${esc(nomeVista)}${scelta ? ' · ' + esc(scelta) : ''}</span></summary>
      <div class="etichetta">Cosa guardare</div>
      <div class="schede">
        <button class="${vista === 'stagione' ? 'on' : ''}" data-go="#/calendario">Stagione</button>
        <button class="${vista === 'prossimi' ? 'on' : ''}" data-go="#/calendario?vista=prossimi">30 giorni</button>
        ${oliv ? '' : `<button class="${vista === 'mesi' ? 'on' : ''}" data-go="#/calendario?vista=mesi">Semine</button>`}
      </div>${filtroParte}
    </details>${corpo}`, { attivo: 'calendario' });
  const bi = document.getElementById('btnIcs');
  if (bi) bi.onclick = () => { scaricaIcs(settimaneStagione, titoloIcs); toast('File scaricato: aprilo per aggiungerlo al calendario'); };
}
const giornoLungo = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });

// ---------------------------------------------------------------------
// ATTIVITÀ RICORRENTI IMPOSTATE A MANO
// ---------------------------------------------------------------------
function doveRicorrenza(x) {
  const c = x.coltura_id && S.dati.colture.find((y) => y.id === x.coltura_id);
  const f = x.filare_id && S.dati.filari.find((y) => y.id === x.filare_id);
  return c ? etichetta(c) : f ? esc(f.nome) : x.meta === 'invernale' ? '❄️ metà invernale' : x.meta === 'estiva' ? '☀️ metà estiva' : 'tutto il lotto';
}

function viewRicorrenze() {
  const lv = lottiVisibili(); const ids = new Set(lv.map((l) => l.id));
  const lista = (S.dati.ricorrenze || []).filter((x) => ids.has(x.lotto_id));
  const nomeL = (id) => S.lotti.find((l) => l.id === id)?.nome || '';
  layout('Attività ricorrenti', `
    <div class="card"><p>Qui imposti i lavori che vuoi fare tu a intervalli fissi, per esempio <strong>concime liquido ogni 15 giorni</strong>. Compaiono in "Oggi" quando è il momento e nel calendario della stagione.</p></div>
    ${lista.length ? lista.map((x) => { const s = R.scadenzaRicorrenza(x, S.dati.attivita, oggi()); const t = R.TIPI_ATTIVITA[x.tipo];
      return `<div class="card ric ${x.attiva === false ? 'spenta' : ''}">
        <div class="riga-tit"><strong>${T.eSovescio(x) ? '🌾' : t.icona} ${esc(x.titolo)}</strong>${T.eSovescio(x) ? '<button class="link" data-go="#/terra?apri=sovescio">Apri</button>' : `<button class="link" data-go="#/ricorrenza/${x.id}">Modifica</button>`}</div>
        ${x.prodotto ? `<div>${esc(x.prodotto)}</div>` : ''}
        <div class="muted piccolo">${esc(R.unaVolta(x) ? 'Una volta sola' : R.cadenza(x.ogni_giorni))} · ${doveRicorrenza(x)}${lv.length > 1 ? ' · ' + esc(nomeL(x.lotto_id)) : ''}${x.note ? ' · ' + esc(R.notaLeggibile(x.note)) : ''}</div>
        <div class="piccolo">${x.attiva === false ? '⏸ In pausa' : !s ? 'Terminata' : s.ritardo > 0 ? `<span class="avviso-testo">Da fare da ${s.ritardo} giorni</span>` : s.ritardo === 0 ? '<strong>Da fare oggi</strong>' : `Prossima volta: ${fData(s.data)}`}
          ${s && s.ultima ? ` · ultima: ${fData(s.ultima)}` : ''}</div>
        ${x.attiva !== false && s ? `<div class="riga-btn"><button class="btn piccolo-btn" data-ric-fatto="${x.id}">✓ Fatto oggi</button></div>` : ''}
      </div>`; }).join('') : '<div class="card vuoto">Non hai ancora attività ricorrenti.</div>'}
    ${lv.length ? `<button class="btn grande" data-go="#/ricorrenza/nuova">＋ Nuova attività ricorrente</button>` : ''}`,
  { indietro: '#/calendario', attivo: 'calendario' });
  $app.querySelectorAll('[data-ric-fatto]').forEach((b) => (b.onclick = async () => {
    const x = lista.find((y) => String(y.id) === b.dataset.ricFatto); b.disabled = true;
    const riga = { tipo: x.tipo, data: oggi(), lotto_id: x.lotto_id, ricorrenza_id: x.id, note: `${x.titolo}${x.prodotto ? ' · ' + x.prodotto : ''}` };
    if (x.coltura_id) riga.coltura_id = x.coltura_id; else if (x.filare_id) riga.filare_id = x.filare_id;
    const r = await conErrore(() => db.inserisciOCoda('attivita', riga));
    if (r) { if (!r.inCoda) { S.dati.attivita.unshift(r); await dopoSovescio(x, r.data); } toast(r.inCoda ? 'Salvato sul telefono: verrà inviato appena c\'è rete' : 'Registrato ✓'); viewRicorrenze(); } else b.disabled = false;
  }));
}

function viewFormRicorrenza(id, q) {
  const x = id ? (S.dati.ricorrenze || []).find((y) => String(y.id) === String(id)) : null;
  if (id && !x) return vai('#/ricorrenze');
  const lotti = x ? S.lotti.filter((l) => l.id === x.lotto_id) : lottiVisibili();
  if (!lotti.length) return vai('#/ricorrenze');
  let lotto = lotti[0];
  const doveIniz = x ? (x.coltura_id ? 'c' + x.coltura_id : x.filare_id ? 'f' + x.filare_id : x.meta || 'lotto') : (q.get('dove') || 'lotto');
  const cadIniz = x ? x.ogni_giorni : 15;
  const fissa = R.CADENZE.some(([g]) => g === cadIniz);
  const opzioniDove = (l, sel) => {
    const fs = S.dati.filari.filter((f) => f.lotto_id === l.id); const cs = S.dati.colture.filter((c) => c.lotto_id === l.id && c.stato !== 'finita');
    const o = (v, t) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${t}</option>`;
    return o('lotto', 'Tutto il lotto') + o('invernale', 'Solo la metà invernale') + o('estiva', 'Solo la metà estiva') +
      (cs.length ? `<optgroup label="Una coltura">${cs.map((c) => o('c' + c.id, `${R.infoColtura(c.specie).nome}${c.varieta ? ' ' + esc(c.varieta) : ''} · ${esc(fs.find((f) => f.id === c.filare_id)?.nome || '')}`)).join('')}</optgroup>` : '') +
      (fs.length ? `<optgroup label="Un filare">${fs.map((f) => o('f' + f.id, esc(f.nome))).join('')}</optgroup>` : '');
  };
  layout(x ? 'Modifica attività' : 'Nuova attività ricorrente', `
    <form class="card" id="form">
      ${x ? '' : `<div class="etichetta">Parti da un esempio</div>
        <div class="chips">${R.PRESET_RICORRENZE.map((p, i) => `<button type="button" class="chip scelta-chip" data-preset="${i}">${R.TIPI_ATTIVITA[p.tipo].icona} ${esc(p.titolo)}</button>`).join('')}</div>`}
      <label>Come la chiami<input id="titolo" required maxlength="60" value="${esc(x?.titolo || '')}" placeholder="es. Concime liquido"></label>
      <div class="etichetta">Che tipo di lavoro è</div>
      <div class="scelte tipi" data-gruppo="tipo">
        ${Object.entries(R.TIPI_ATTIVITA).filter(([k]) => k !== 'nota').map(([k, t]) => `<button type="button" data-val="${k}" class="${k === (x?.tipo || 'concimazione') ? 'on' : ''}"><span>${t.icona}</span>${t.label}</button>`).join('')}
      </div>
      <label>Prodotto <span class="muted piccolo">(facoltativo)</span><input id="prodotto" maxlength="80" value="${esc(x?.prodotto || '')}" placeholder="marca e nome del prodotto"></label>
      <label>Dose o nota <span class="muted piccolo">(facoltativa)</span><input id="nota" maxlength="120" value="${esc(x?.note || '')}" placeholder="es. 1 tappo ogni 10 litri"></label>
      <div class="etichetta">Ogni quanto</div>
      <div class="scelte" data-gruppo="cadenza">
        ${R.CADENZE.map(([g, t]) => `<button type="button" data-val="${g}" class="${g === cadIniz ? 'on' : ''}">${t}</button>`).join('')}
        <button type="button" data-val="altro" class="${fissa ? '' : 'on'}">Altro…</button>
      </div>
      <label id="lblGiorni" class="${fissa ? 'nascosto' : ''}">Ogni quanti giorni<input id="giorni" type="number" inputmode="numeric" min="1" max="365" value="${cadIniz}"></label>
      ${lotti.length > 1 ? `<label>Lotto<select id="lotto">${lotti.map((l) => `<option value="${l.id}">${esc(l.nome)}</option>`).join('')}</select></label>` : ''}
      <label>Dove<select id="dove">${opzioniDove(lotto, doveIniz)}</select></label>
      <label>Da quando<input id="dal" type="date" required value="${x?.dal || oggi()}"></label>
      <label>Fino a quando <span class="muted piccolo">(vuoto = senza scadenza)</span><input id="al" type="date" value="${x?.al || ''}"></label>
      <label class="check"><input type="checkbox" id="sost" ${x?.sostituisce === false ? '' : 'checked'}> Sostituisce i promemoria automatici dello stesso tipo per quelle colture</label>
      ${x ? `<label class="check"><input type="checkbox" id="attiva" ${x.attiva === false ? '' : 'checked'}> Attiva (togli la spunta per metterla in pausa)</label>` : ''}
      <div id="avvisoRic"></div>
      <button class="btn grande" type="submit">Salva</button>
      ${x ? '<button type="button" class="btn pericolo" id="del">Elimina</button>' : ''}
    </form>`, { indietro: '#/ricorrenze', attivo: 'calendario' });

  const avviso = () => { const t = valoreScelta('tipo');
    document.getElementById('avvisoRic').innerHTML = t === 'rame' || t === 'trattamento'
      ? '<div class="avviso">⚠️ Per rame e trattamenti la cadenza la decide l\'etichetta del prodotto: rispetta dosi, intervallo minimo tra un trattamento e l\'altro, numero massimo di trattamenti e giorni di attesa prima del raccolto.</div>' : ''; };
  attivaScelte((gruppo, val) => { if (gruppo === 'cadenza') document.getElementById('lblGiorni').classList.toggle('nascosto', val !== 'altro'); avviso(); });
  avviso();
  document.querySelectorAll('[data-preset]').forEach((b) => (b.onclick = () => {
    const p = R.PRESET_RICORRENZE[Number(b.dataset.preset)];
    document.getElementById('titolo').value = p.titolo; document.getElementById('nota').placeholder = p.segnaposto || '';
    document.querySelectorAll('.scelte[data-gruppo="tipo"] button').forEach((y) => y.classList.toggle('on', y.dataset.val === p.tipo));
    const fis = R.CADENZE.some(([g]) => g === p.ogni);
    document.querySelectorAll('.scelte[data-gruppo="cadenza"] button').forEach((y) => y.classList.toggle('on', y.dataset.val === (fis ? String(p.ogni) : 'altro')));
    document.getElementById('giorni').value = p.ogni; document.getElementById('lblGiorni').classList.toggle('nascosto', fis);
    document.querySelectorAll('[data-preset]').forEach((y) => y.classList.toggle('on', y === b)); avviso();
  }));
  const selLotto = document.getElementById('lotto');
  if (selLotto) selLotto.onchange = () => { lotto = S.lotti.find((l) => String(l.id) === selLotto.value); document.getElementById('dove').innerHTML = opzioniDove(lotto, 'lotto'); };
  document.getElementById('form').onsubmit = async (e) => {
    e.preventDefault();
    const cad = valoreScelta('cadenza'); const giorni = cad === 'altro' ? Number(document.getElementById('giorni').value) : Number(cad);
    if (!(giorni >= 1 && giorni <= 365)) { toast('Indica ogni quanti giorni (da 1 a 365)', 'errore'); return; }
    const dove = document.getElementById('dove').value; const al = document.getElementById('al').value || null; const dal = document.getElementById('dal').value;
    if (al && al < dal) { toast('La data finale viene prima di quella iniziale', 'errore'); return; }
    const riga = { lotto_id: lotto.id, titolo: document.getElementById('titolo').value.trim(), tipo: valoreScelta('tipo'),
      prodotto: document.getElementById('prodotto').value.trim() || null, note: document.getElementById('nota').value.trim() || null,
      ogni_giorni: giorni, dal, al, sostituisce: document.getElementById('sost').checked,
      meta: dove === 'invernale' || dove === 'estiva' ? dove : null,
      filare_id: dove.startsWith('f') ? Number(dove.slice(1)) : null, coltura_id: dove.startsWith('c') ? Number(dove.slice(1)) : null };
    if (x) riga.attiva = document.getElementById('attiva').checked;
    e.submitter.disabled = true;
    const r = await conErrore(() => (x ? db.aggiorna('ricorrenze', x.id, riga) : db.inserisci('ricorrenze', riga)));
    if (r) { invalida(); toast('Salvata ✓'); vai('#/ricorrenze'); } else e.submitter.disabled = false;
  };
  const del = document.getElementById('del');
  if (del) del.onclick = async () => {
    if (!(await chiedi('Eliminare questa attività ricorrente? Le registrazioni già fatte restano nel registro.'))) return;
    if (await conErrore(() => db.elimina('ricorrenze', x.id)) !== undefined) { invalida(); toast('Eliminata'); vai('#/ricorrenze'); }
  };
}

// ---------------------------------------------------------------------
// METEO
// ---------------------------------------------------------------------
async function viewMeteo() {
  layout('Meteo', '<div class="card vuoto">Carico il meteo…</div>', { indietro: '#/altro', attivo: 'altro' });
  S.meteo = await meteoMio({ forza: true }) || S.meteo;
  const m = S.meteo;
  if (!m) return layout('Meteo', '<div class="card vuoto">Meteo non disponibile: serve la connessione.</div>', { indietro: '#/altro', attivo: 'altro' });
  const avvisi = R.avvisiMeteo(m, oggi(), (S.dati?.colture || []).filter((c) => c.stato === "attiva"));
  const maxP = Math.max(5, ...m.giorni.map((g) => g.pioggia || 0));
  const riga = (g) => `<tr class="${g.data === oggi() ? 'oggi' : g.data < oggi() ? 'passato' : ''}">
    <td>${g.data === oggi() ? '<strong>Oggi</strong>' : giornoBreve(g.data)}</td><td>${descriviCodice(g.codice)[0]}</td>
    <td>${Math.round(g.tmin)}° / <strong>${Math.round(g.tmax)}°</strong></td>
    <td><div class="barra-pioggia"><span style="width:${Math.min(100, (g.pioggia / maxP) * 100)}%"></span></div>
      ${g.pioggia >= 0.1 ? g.pioggia.toFixed(1) + ' mm' : '–'}${g.probPioggia != null && g.data >= oggi() ? ` <span class="muted piccolo">${g.probPioggia}%</span>` : ''}</td>
    <td>${Math.round(g.raffiche || 0)} <span class="muted piccolo">${esc(R.nomeVento(g.direzione).split(' ')[0])}</span></td>
    <td>${(g.et0 || 0).toFixed(1)}</td></tr>`;
  layout('Meteo', `
    ${schedaMeteoBreve(m)}
    ${avvisi.map((a) => `<div class="prom ${a.livello}"><div class="prom-testo"><strong>${esc(a.titolo)}</strong><p>${esc(a.testo)}</p></div></div>`).join('')}
    <div class="card tabella-scroll"><table class="meteo-tab">
      <thead><tr><th>Giorno</th><th></th><th>Min/Max</th><th>Pioggia</th><th>Raffiche km/h</th><th>ET0 mm</th></tr></thead>
      <tbody>${m.giorni.map(riga).join('')}</tbody></table></div>
    <p class="muted piccolo">Ultimi 7 giorni e prossimi 7 sul terreno. ET0 = acqua che il terreno e le piante perdono in un giorno (1 mm = 1 litro per m²).
      Dati <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>.</p>
    <p><a class="btn secondario" href="#/clima">📈 Com'è andata negli ultimi dieci anni</a></p>`, { indietro: '#/altro', attivo: 'altro' });
}

// Il riassunto degli anni passati, con le minime tarate sulla stazione vera più vicina
const riassumiTarato = (giorni) => ST.riassumiStorico(giorni, ST.TARATURA);

// ---------- Gli anni passati dentro le schede: "quando piantare per evitare sorprese" ----------
// Dà il riassunto dei dieci anni se il telefono lo ha già; altrimenti lo scarica una volta e, quando arriva, ridisegna la pagina.
function storicoPronto() {
  if (sezione() === 'oliveto' || soloFuori()) return null;   // i numeri valgono per il terreno di Torvaianica
  const s = storicoInMemoria(); if (s) return s;
  if (!storicoPronto.inCorso && !storicoPronto.fallito) {
    storicoPronto.inCorso = true; const qui = location.hash;
    caricaStorico(riassumiTarato).then((r) => { storicoPronto.inCorso = false; if (!r) storicoPronto.fallito = true; else if (location.hash === qui) render(); });
  }
  return null;
}
function notaAnniPassati(gruppo, classe = 'card') {
  const s = storicoPronto(); const nota = ST.noteStorico(s, gruppo); if (!nota) return '';
  return `<div class="${classe} clima-nota"><h3>📈 Sul terreno, negli ultimi ${s.n} anni <span class="muted piccolo">${esc(nota.titolo.toLowerCase())}</span></h3>
    <ul class="elenco">${nota.righe.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <p class="piccolo"><a href="#/clima">Tutti i numeri degli anni passati →</a></p></div>`;
}

// ---------- Il meteo degli anni passati: gelate, notti fredde, caldo, pioggia. Serve a capire le stagioni e quando piantare ----------
const virgola = (x) => (x == null ? '–' : String(x).replace('.', ','));
function graficoClima(mesi, tipo) {
  const L = 340; const H = 168; const sx = 28; const dx = 334; const su = 12; const giu = 140; const passo = (dx - sx) / 12; const largo = 14;
  const caldo = tipo === 'temp';
  const lo = caldo ? Math.floor((Math.min(...mesi.map((m) => m.tmin)) - 3) / 5) * 5 : 0;   // tre gradi di margine sotto: ci sta il numero della minima
  const hi = caldo ? Math.ceil((Math.max(...mesi.map((m) => m.tmax)) + 1) / 5) * 5 : Math.max(20, Math.ceil(Math.max(...mesi.map((m) => m.pioggia)) / 20) * 20);
  const y = (v) => giu - ((v - lo) / (hi - lo)) * (giu - su);
  const tacche = []; for (let v = lo; v <= hi; v += caldo ? 5 : (hi > 120 ? 40 : 20)) tacche.push(v);
  const iMax = mesi.reduce((b, m, i) => ((caldo ? m.tmax > mesi[b].tmax : m.pioggia > mesi[b].pioggia) ? i : b), 0);
  const iMin = caldo ? mesi.reduce((b, m, i) => (m.tmin < mesi[b].tmin ? i : b), 0) : -1;
  return `<svg viewBox="0 0 ${L} ${H}" class="grafico clima-g" role="img" aria-label="${caldo ? 'Temperature medie mese per mese: di notte e di giorno' : 'Pioggia media mese per mese'}">
    ${tacche.map((v) => `<line class="g-griglia${caldo && v === 10 ? ' cl-dieci' : ''}" x1="${sx}" y1="${y(v)}" x2="${dx}" y2="${y(v)}"/><text class="g-asse dx" x="${sx - 4}" y="${y(v) + 3}">${v}${caldo ? '°' : ''}</text>`).join('')}
    ${mesi.map((m, i) => { const cx = sx + passo * (i + 0.5); const alto = caldo ? y(m.tmax) : y(m.pioggia); const basso = caldo ? y(m.tmin) : giu;
      const testo = caldo ? `${R.MESI[i]}: di notte ${virgola(m.tmin)}°, di giorno ${virgola(m.tmax)}° (in media)` : `${R.MESI[i]}: ${m.pioggia} mm in ${virgola(m.gPioggia)} giorni di pioggia (in media)`;
      return `<g class="g-barra cl-b" tabindex="0" data-cl="${esc(testo)}"><title>${esc(testo)}</title>
        <rect x="${cx - passo / 2}" y="${su}" width="${passo}" height="${giu - su + 16}" fill="transparent"/>
        <rect class="${caldo ? 'cl-temp' : 'cl-pioggia'}" x="${cx - largo / 2}" y="${alto}" width="${largo}" height="${Math.max(2, basso - alto)}" rx="4"/>
        ${i === iMax ? `<text class="g-valore" x="${cx}" y="${alto - 4}">${caldo ? Math.round(m.tmax) + '°' : m.pioggia}</text>` : ''}
        ${i === iMin ? `<text class="g-valore" x="${cx}" y="${basso + 11}">${Math.round(m.tmin)}°</text>` : ''}
        <text class="g-asse" x="${cx}" y="${giu + 24}">${ST.MESI_CORTI[i]}</text></g>`; }).join('')}
    <line class="g-base" x1="${sx}" y1="${giu}" x2="${dx}" y2="${giu}"/></svg>`;
}
async function viewClima() {
  const op = { indietro: '#/altro', attivo: 'altro' }; const tit = 'Anni passati';
  let s = storicoInMemoria();
  if (!s) layout(tit, '<div class="card vuoto">Scarico dieci anni di meteo del terreno: ci vuole qualche secondo…</div>', op);
  s = await caricaStorico(riassumiTarato);
  if (parametri().parti[0] !== 'clima') return;   // nel frattempo si è cambiata pagina
  if (!s) { layout(tit, '<div class="card vuoto">Non riesco a scaricare il meteo degli anni passati: serve la connessione. Riprova tra poco.</div><p><button class="btn" id="clRiprova">Riprova</button></p>', op);
    document.getElementById('clRiprova')?.addEventListener('click', () => viewClima()); return; }
  const n = s.n; const frasi = ST.frasiStorico(s);
  const dec = (i) => s.decadi[i];
  const rigaPrim = (i) => `<tr><td>${ST.nomeDecade(i)}</td><td>${virgola(dec(i).sotto10)}</td><td>${dec(i).pioggia} mm</td><td>${dec(i).anniForti ? dec(i).anniForti + ' su ' + n : 'mai'}</td></tr>`;
  const rigaAut = (i) => `<tr><td>${ST.nomeDecade(i)}</td><td>${virgola(dec(i).sopra30)}</td><td>${dec(i).pioggia} mm</td><td>${dec(i).anniForti ? dec(i).anniForti + ' su ' + n : 'mai'}</td></tr>`;
  const dm = (mg) => (mg ? `${Number(mg.slice(3))} ${ST.MESI_CORTI[Number(mg.slice(0, 2)) - 1]}` : '–');
  const grandine = (S.dati?.attivita || []).filter((a) => /grandin/i.test(a.note || '')).sort((a, b) => (a.data < b.data ? 1 : -1));
  layout(tit, `
    <p class="muted piccolo">Il meteo sul terreno dal ${s.da} al ${s.a}, per capire come vanno davvero le stagioni e quando conviene piantare.${s.vecchio ? ' Non sono riuscito ad aggiornare: questi sono i dati scaricati l\'ultima volta.' : ''}</p>
    <div class="card clima-breve"><h2>In breve</h2>
      ${frasi.map(([ic, t, tx]) => `<div class="cl-frase"><span class="cl-ic" aria-hidden="true">${ic}</span><div><strong>${esc(t)}</strong><p>${esc(tx)}</p></div></div>`).join('')}</div>
    <div class="card"><h2>🌡️ Temperature, mese per mese</h2>
      <p class="muted piccolo">Ogni colonna va dalla minima media della notte alla massima media del giorno. La riga tratteggiata segna i 10 gradi.</p>
      ${graficoClima(s.mesi, 'temp')}<p class="cl-detto muted piccolo" id="clTemp" aria-live="polite">Tocca una colonna per leggere i numeri.</p></div>
    <div class="card"><h2>🌧️ Pioggia, mese per mese</h2>
      <p class="muted piccolo">Millimetri in un mese, in media. 1 mm è un litro d'acqua per metro quadro.</p>
      ${graficoClima(s.mesi, 'pioggia')}<p class="cl-detto muted piccolo" id="clPioggia" aria-live="polite">Tocca una colonna per leggere i numeri.</p></div>
    <div class="clima-tendine">
    <details class="card tendina"><summary>🍅 Primavera: quando mettere le estive <span class="muted piccolo">da aprile a giugno, dieci giorni per volta</span></summary>
      <div class="tabella-scroll"><table class="meteo-tab clima-tab"><thead><tr><th>Periodo</th><th>Notti sotto 10°</th><th>Pioggia</th><th>Anni con pioggia forte</th></tr></thead>
      <tbody>${[9, 10, 11, 12, 13, 14, 15, 16].map(rigaPrim).join('')}</tbody></table></div>
      <p class="muted piccolo">Notti sotto 10°: quante ce ne sono state in media in quei dieci giorni. Pioggia forte: almeno un giorno con 20 mm o più.</p></details>
    <details class="card tendina"><summary>🥦 Fine estate: quando mettere le invernali <span class="muted piccolo">da agosto a metà ottobre</span></summary>
      <div class="tabella-scroll"><table class="meteo-tab clima-tab"><thead><tr><th>Periodo</th><th>Giorni a 30° o più</th><th>Pioggia</th><th>Anni con pioggia forte</th></tr></thead>
      <tbody>${[21, 22, 23, 24, 25, 26, 27].map(rigaAut).join('')}</tbody></table></div>
      <p class="muted piccolo">Cavoli, finocchi e insalate trapiantati con giornate a 30 gradi soffrono: serve ombra e acqua tutti i giorni finché non attecchiscono.</p></details>
    <details class="card tendina"><summary>📅 Mese per mese <span class="muted piccolo">medie e punte di ${n} anni</span></summary>
      <div class="tabella-scroll"><table class="meteo-tab clima-tab"><thead><tr><th>Mese</th><th>Notte</th><th>Giorno</th><th>Pioggia</th><th>Giorni di pioggia</th>${s.vento ? '<th>Giorni di vento forte</th>' : ''}<th>Notte più fredda</th><th>Giorno più caldo</th></tr></thead>
      <tbody>${s.mesi.map((m, i) => `<tr><td>${R.MESI[i]}</td><td>${virgola(m.tmin)}°</td><td><strong>${virgola(m.tmax)}°</strong></td><td>${m.pioggia} mm</td><td>${virgola(m.gPioggia)}</td>${s.vento ? `<td>${virgola(m.v50)}</td>` : ''}<td>${m.recMin ? virgola(m.recMin[0]) + '° <span class="muted piccolo">' + m.recMin[1] + '</span>' : '–'}</td><td>${m.recMax ? virgola(m.recMax[0]) + '° <span class="muted piccolo">' + m.recMax[1] + '</span>' : '–'}</td></tr>`).join('')}</tbody></table></div>
      <p class="muted piccolo">Sul telefono scorri la tabella di lato per vedere tutte le colonne.${s.vento ? ' Vento forte: raffiche a 50 km/h o più.' : ''}</p></details>
    <details class="card tendina"><summary>🗓️ Anno per anno <span class="muted piccolo">dal ${s.da} al ${s.a}</span></summary>
      <div class="tabella-scroll"><table class="meteo-tab clima-tab stretta"><thead><tr><th>Anno</th><th>Notti a 0° o meno</th><th>Notti a 2° o meno</th><th>Ultima notte sotto 10°</th><th>Giorni a 33° o più</th><th>Pioggia dell'anno</th></tr></thead>
      <tbody>${[...s.perAnno].reverse().map((y) => `<tr><td><strong>${y.anno}</strong></td><td>${y.gelate}</td><td>${y.brina}</td><td>${dm(y.ultima10)}</td><td>${y.caldi33}</td><td>${y.pioggia} mm</td></tr>`).join('')}</tbody></table></div>
      <p class="muted piccolo">Il giorno più piovoso di ogni anno: ${[...s.perAnno].reverse().filter((y) => y.piuPiovoso).map((y) => `${y.anno}, ${y.piuPiovoso[0]} mm il ${dm(y.piuPiovoso[1])}`).join(' · ')}.</p></details>
    </div>
    <div class="card"><h2>🧊 Grandine</h2>
      <p>In questi dati la grandine non c'è: nessun archivio la registra campo per campo. Quando grandina, registra una <strong>Nota</strong> con scritto "grandine": il sito le raccoglie qui e negli anni avrai la tua statistica.</p>
      ${grandine.length ? `<ul class="elenco">${grandine.map((a) => `<li>${fData(a.data)}${a.note ? ' · ' + esc(a.note) : ''}</li>`).join('')}</ul>` : '<p class="muted piccolo">Finora nessuna grandinata segnata.</p>'}
      <p><a class="btn secondario piccolo-btn" href="#/registra">Registra una nota</a></p></div>
    <details class="card tendina"><summary>🔎 Da dove vengono i numeri <span class="muted piccolo">e quanto ci si può fidare</span></summary>
      <p>I dati sono dell'archivio di <a href="https://open-meteo.com/en/docs/historical-weather-api" target="_blank" rel="noopener">Open-Meteo</a>, anni ${s.da}–${s.a}, nel punto del terreno. Non vengono da una centralina nel campo: li ricostruisce un modello meteo.</p>
      ${s.tarato ? `<p><strong>Le minime sono state controllate con una stazione vera.</strong> Le ho confrontate giorno per giorno con le misure dell'Aeronautica a Pratica di Mare, a pochi chilometri dal terreno (2017–2025, 2.079 giorni). Il modello dava minime più alte: in media di 1,2 gradi, di 1,6 nelle notti fredde. Per questo qui le minime sono abbassate di ${virgola(s.tarato)} gradi. Così i conti tornano con la stazione: 51 notti a 2 gradi o meno contro 52 misurate, 9 gelate contro 9, e l'ultima notte sotto i 10 gradi a 3 giorni, in media, da quella vera.</p>` : ''}
      <p><strong>Il caldo è indicativo.</strong> Le massime del modello sono vicine a quelle misurate (in media 0,4 gradi in meno), ma il conto dei giorni a 33 gradi cambia da un anno all'altro: nel 2024 il modello ne dà 14 e la stazione 4, nel 2026 30 contro 18. La tendenza però è vera anche alla stazione: circa 3 giorni l'anno fino al 2022, 18 nel 2025 e nel 2026.</p>
      <p><strong>La pioggia vale come statistica, non giorno per giorno.</strong> L'ho confrontata con le misure di tre stazioni agrometeorologiche ARSIAL (Capocotta a 8 km dal terreno, Aprilia e Maccarese, anni 2017–2023). Il totale torna entro il 10–20 per cento. Il modello conta circa un terzo di giorni di pioggia in più, perché vede pioviggini che non ci sono. I giorni con 20 mm o più sono più o meno gli stessi di numero, ma il giorno giusto lo prende una volta su due. Anche nelle misure i primi venti giorni di maggio sono i più piovosi e gli ultimi dieci i più asciutti.</p>
      <p class="muted piccolo">Come rischio di brina conto le notti a 2 gradi o meno: a livello del terreno fa più freddo che a due metri, dove si misura. Misure della stazione: <a href="https://meteostat.net/" target="_blank" rel="noopener">Meteostat</a> (dati NOAA e Aeronautica Militare); <a href="https://dati.lazio.it/dataset/serie-storica-agrometeo" target="_blank" rel="noopener">ARSIAL, serie storica agrometeo</a>.</p></details>`, op);
  document.querySelectorAll('.clima-g').forEach((g) => {
    const dove = g.parentElement.querySelector('.cl-detto');
    const mostra = (b) => { g.querySelectorAll('.cl-b.on').forEach((x) => x.classList.remove('on')); b.classList.add('on'); if (dove) { dove.textContent = b.dataset.cl; dove.classList.remove('muted'); } };
    g.querySelectorAll('.cl-b').forEach((b) => { b.addEventListener('click', () => mostra(b)); b.addEventListener('mouseenter', () => mostra(b)); b.addEventListener('focus', () => mostra(b)); });
  });
}

// ---------------------------------------------------------------------
// CONSIGLI
// ---------------------------------------------------------------------
// ---------- Vendita: il magazzino di ogni lotto e le prenotazioni ----------
// aggiunge kg a un prodotto in vendita (lo crea se non c'è); prezzo undefined = lascia quello che c'era
async function mettiInVendita(lottoId, specie, nome, quanti, prezzo) {
  const gia = S.dati.vendita.find((x) => x.lotto_id === lottoId && x.nome === nome);
  const r = await conErrore(() => (gia
    ? db.aggiorna('vendita', gia.id, { kg: Math.round((Number(gia.kg) + quanti) * 100) / 100, attivo: true, ...(prezzo !== undefined ? { prezzo_kg: prezzo } : {}) })
    : db.inserisci('vendita', { lotto_id: lottoId, specie, nome, kg: quanti, prezzo_kg: prezzo === undefined ? null : prezzo, attivo: true })));
  if (r) S.dati.vendita = [r, ...S.dati.vendita.filter((x) => x.id !== r.id)].sort((x, y) => x.nome.localeCompare(y.nome));
  return r;
}
const STATI_ORDINE = { nuovo: '🆕 Nuova', confermato: '👍 Confermata', consegnato: '✅ Consegnata', annullato: '✖ Annullata' };
const linkNegozio = () => location.origin + location.pathname + '#/prenota';
const euro = (n) => Number(n).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
function viewVendita() {
  if (!S.dati.negozioAttivo) return layout('Prenotazioni', '<div class="card evidenza">Per usare le prenotazioni va eseguito una volta l\'aggiornamento del database (file <code>aggiornamento-prenotazioni.sql</code>).</div>', { indietro: '#/altro', attivo: 'altro' });
  const lotti = lottiVisibili().filter((l) => S.lotti.some((x) => x.id === l.id)); const ids = new Set(lotti.map((l) => l.id));
  if (!lotti.length) return layout('Prenotazioni', '<div class="card vuoto">Nessun lotto assegnato.</div>', { indietro: '#/altro', attivo: 'altro' });
  const prodotti = S.dati.vendita.filter((v) => ids.has(v.lotto_id));
  const ordini = S.dati.ordini.filter((o) => ids.has(o.lotto_id));
  const aperti = ordini.filter((o) => o.stato === 'nuovo' || o.stato === 'confermato'); const chiusi = ordini.filter((o) => o.stato === 'consegnato' || o.stato === 'annullato');
  const nomeL = (id) => (lotti.length > 1 ? ` <span class="muted piccolo">${esc(S.lotti.find((l) => l.id === id)?.nome || '')}</span>` : '');
  const wa = (t) => { let n = String(t).replace(/[^0-9]/g, ''); if (n.length <= 10) n = '39' + n; return 'https://wa.me/' + n; };
  const schedaOrdine = (o) => `<div class="card ordine ${o.stato}">
      <div class="riga-tit"><strong>${esc(o.cliente)}</strong><span class="pill ${o.stato === 'nuovo' ? 'gialla' : ''}">${STATI_ORDINE[o.stato]}</span></div>
      <div class="muted piccolo">${new Date(o.creato_il).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${nomeL(o.lotto_id)}</div>
      <ul class="voci-cassetta">${(o.voci || []).map((v) => `<li>${esc(v.nome)} <strong>${kg(v.kg)} kg</strong></li>`).join('')}</ul>
      <div>Cassetta da <strong>${kg(o.totale_kg)} kg</strong></div>
      ${o.note ? `<p class="piccolo">📝 ${esc(o.note)}</p>` : ''}
      <div class="riga-btn"><a class="btn piccolo-btn" href="tel:${esc(o.telefono)}">📞 ${esc(o.telefono)}</a><a class="btn secondario piccolo-btn" href="${wa(o.telefono)}" target="_blank" rel="noopener">WhatsApp</a></div>
      <div class="riga-btn">${o.stato === 'nuovo' ? `<button class="btn piccolo-btn" data-ord="${o.id}" data-st="confermato">👍 Conferma</button>` : ''}
        ${o.stato === 'nuovo' || o.stato === 'confermato' ? `<button class="btn secondario piccolo-btn" data-ord="${o.id}" data-st="consegnato">✅ Consegnata</button><button class="btn secondario piccolo-btn" data-ord="${o.id}" data-st="annullato">Annulla</button>` : `<button class="btn secondario piccolo-btn" data-delord="${o.id}">Elimina</button>`}</div></div>`;
  layout('Prenotazioni', `
    <div class="card"><h2>🔗 Il link da mandare a chi vuole prenotare</h2>
      <p class="muted piccolo">Chi apre questo link vede cosa c'è e prenota la sua cassetta, senza registrarsi.</p>
      <input readonly id="linkNeg" value="${esc(linkNegozio())}">
      <div class="riga-btn"><button class="btn piccolo-btn" id="copiaLink">Copia il link</button><a class="btn secondario piccolo-btn" href="#/prenota">Guarda la pagina</a></div></div>
    ${lotti.map((l) => { const im = S.dati.impNeg.find((x) => x.lotto_id === l.id); if (!im) return '';
      return `<div class="card" data-imp="${l.id}"><h2>⚖️ Cassetta a peso controllato${lotti.length > 1 ? ' · ' + esc(l.nome) : ''}</h2>
        <p class="muted piccolo">Chi prenota compone una cassetta con più prodotti, ma non può superare questo peso.</p>
        <label>Peso massimo di una cassetta (kg)<input type="number" inputmode="decimal" step="0.5" min="0.5" max="100" data-max value="${im.max_kg}"></label>
        <button class="btn piccolo-btn" data-salvamax="${l.id}">Salva il peso massimo</button>
        <h2>🔔 Avviso sul telefono</h2>
        <p class="muted piccolo">Per ricevere una notifica a ogni prenotazione: installa l'app gratuita <strong>ntfy</strong> (Play Store o App Store), premi ＋ e incolla questo nome di canale. Va fatto una volta sola. Il nome è segreto: non darlo ad altri. Nell'avviso non ci sono nome e telefono di chi prenota: li vedi qui sul sito.</p>
        <input readonly value="${esc(im.avviso_canale)}" data-canale>
        <div class="riga-btn"><button class="btn piccolo-btn" data-copiacanale="${l.id}">Copia il nome</button><a class="btn secondario piccolo-btn" href="https://ntfy.sh/${encodeURIComponent(im.avviso_canale)}" target="_blank" rel="noopener">Apri sul computer</a>
          <button class="btn secondario piccolo-btn" data-avvisi="${l.id}">${im.avvisi ? 'Spegni gli avvisi' : 'Accendi gli avvisi'}</button></div></div>`; }).join('')}
    <h2 class="sez">Prenotazioni${aperti.length ? ` (${aperti.length})` : ''}</h2>
    ${aperti.length ? aperti.map(schedaOrdine).join('') : '<div class="card vuoto">Nessuna prenotazione in attesa.</div>'}
    ${chiusi.length ? `<details class="card"><summary>Consegnate e annullate (${chiusi.length})</summary>${chiusi.slice(0, 40).map(schedaOrdine).join('')}</details>` : ''}
    <h2 class="sez">Disponibile per le prenotazioni</h2>
    <div class="card">
      ${prodotti.length ? prodotti.map((v) => `<div class="vendita-riga ${v.attivo && Number(v.kg) > 0 ? '' : 'spento'}" data-riga="${v.id}">
        <div class="vr-nome"><strong>${esc(v.nome)}</strong>${nomeL(v.lotto_id)}<span class="muted piccolo">${!v.attivo ? 'nascosto' : Number(v.kg) > 0 ? 'si può prenotare' : 'finito: non si vede più'}</span></div>
        <label>kg disponibili<input type="number" inputmode="decimal" step="0.01" min="0" data-vkg value="${v.kg}"></label>
        <div class="riga-btn"><button class="btn piccolo-btn" data-salva="${v.id}">Salva</button><button class="btn secondario piccolo-btn" data-attivo="${v.id}">${v.attivo ? 'Nascondi' : 'Rimetti disponibile'}</button><button class="icona-btn piccolo" data-delv="${v.id}" aria-label="Togli">🗑️</button></div></div>`).join('')
      : '<p class="muted">Non hai messo niente a disposizione. Quando registri un raccolto puoi dire quanti kg rendere prenotabili, oppure aggiungi un prodotto qui sotto.</p>'}
    </div>
    <form class="card" id="nuovoV"><h2>＋ Aggiungi un prodotto</h2>
      ${lotti.length > 1 ? `<label>Lotto<select id="nvLotto">${lotti.map((l) => `<option value="${l.id}">${esc(l.nome)}</option>`).join('')}</select></label>` : ''}
      <label>Prodotto<input id="nvNome" list="nvElenco" required maxlength="80" placeholder="es. Pomodoro San Marzano"></label>
      <datalist id="nvElenco">${[...new Set(S.dati.colture.filter((c) => ids.has(c.lotto_id) && c.stato === 'attiva').map((c) => `${R.infoColtura(c.specie).nome}${c.varieta ? ' ' + c.varieta.trim() : ''}`))].map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
      <label>Kg disponibili<input id="nvKg" type="number" inputmode="decimal" step="0.01" min="0.01" required></label>
      <button class="btn grande" type="submit">Rendi prenotabile</button></form>`, { indietro: '#/altro', attivo: 'altro' });
  document.getElementById('copiaLink').onclick = async () => { try { await navigator.clipboard.writeText(linkNegozio()); toast('Link copiato ✓'); } catch { document.getElementById('linkNeg').select(); toast('Tieni premuto sul link per copiarlo'); } };
  const trova = (id) => S.dati.vendita.find((x) => String(x.id) === String(id));
  const metti = (r) => { S.dati.vendita = S.dati.vendita.map((x) => (x.id === r.id ? r : x)); };
  $app.querySelectorAll('[data-salva]').forEach((b) => (b.onclick = async () => { const riga = b.closest('[data-riga]');
    const k = Number(String(riga.querySelector('[data-vkg]').value).replace(',', '.')); if (!(k >= 0)) return toast('Scrivi i kg', 'errore');
    const r = await conErrore(() => db.aggiorna('vendita', Number(b.dataset.salva), { kg: k })); if (r) { metti(r); toast('Salvato ✓'); render(); } }));
  $app.querySelectorAll('[data-attivo]').forEach((b) => (b.onclick = async () => { const v = trova(b.dataset.attivo);
    const r = await conErrore(() => db.aggiorna('vendita', v.id, { attivo: !v.attivo })); if (r) { metti(r); render(); } }));
  $app.querySelectorAll('[data-delv]').forEach((b) => (b.onclick = async () => { const v = trova(b.dataset.delv);
    if (!(await chiedi(`Togliere "${v.nome}" dai prodotti prenotabili?`, 'Sì, togli'))) return;
    if (await conErrore(() => db.elimina('vendita', v.id)) !== undefined) { S.dati.vendita = S.dati.vendita.filter((x) => x.id !== v.id); render(); } }));
  $app.querySelectorAll('[data-ord]').forEach((b) => (b.onclick = async () => { const st = b.dataset.st;
    if (st === 'annullato' && !(await chiedi('Annullare questa prenotazione? I kg tornano disponibili e non si può riaprire.', 'Sì, annulla'))) return;
    const r = await conErrore(() => db.aggiorna('ordini', Number(b.dataset.ord), { stato: st }));
    if (r) { S.dati.ordini = S.dati.ordini.map((x) => (x.id === r.id ? r : x)); if (st === 'annullato') { const nv = await db.vendita([...ids]).catch(() => null); if (nv) S.dati.vendita = S.dati.vendita.filter((x) => !ids.has(x.lotto_id)).concat(nv); } toast('Fatto ✓'); render(); } }));
  $app.querySelectorAll('[data-delord]').forEach((b) => (b.onclick = async () => {
    if (!(await chiedi('Eliminare questa prenotazione dall\'elenco? Spariscono anche nome e telefono del cliente.', 'Sì, elimina'))) return;
    if (await conErrore(() => db.elimina('ordini', Number(b.dataset.delord))) !== undefined) { S.dati.ordini = S.dati.ordini.filter((x) => String(x.id) !== b.dataset.delord); render(); } }));
  document.getElementById('nuovoV').onsubmit = async (e) => { e.preventDefault();
    const nome = document.getElementById('nvNome').value.trim(); const k = Number(String(document.getElementById('nvKg').value).replace(',', '.'));
    if (!nome || !(k > 0)) return toast('Scrivi prodotto e kg', 'errore');
    const lottoId = lotti.length > 1 ? Number(document.getElementById('nvLotto').value) : lotti[0].id;
    const sp = Object.entries(R.COLTURE).find(([, x]) => nome.toLowerCase().startsWith(x.nome.toLowerCase()));
    if (await mettiInVendita(lottoId, sp ? sp[0] : null, nome, k)) { toast('Ora è prenotabile ✓'); render(); } };
  const mettiImp = (r) => { S.dati.impNeg = S.dati.impNeg.map((x) => (x.lotto_id === r.lotto_id ? r : x)); };
  $app.querySelectorAll('[data-salvamax]').forEach((b) => (b.onclick = async () => { const m = Number(String(b.closest('[data-imp]').querySelector('[data-max]').value).replace(',', '.'));
    if (!(m >= 0.5 && m <= 100)) return toast('Scrivi un peso tra 0,5 e 100 kg', 'errore');
    const r = await conErrore(() => db.salvaImpostazioniNegozio(Number(b.dataset.salvamax), { max_kg: m })); if (r) { mettiImp(r); toast('Salvato ✓'); } }));
  $app.querySelectorAll('[data-avvisi]').forEach((b) => (b.onclick = async () => { const im = S.dati.impNeg.find((x) => String(x.lotto_id) === b.dataset.avvisi);
    const r = await conErrore(() => db.salvaImpostazioniNegozio(im.lotto_id, { avvisi: !im.avvisi })); if (r) { mettiImp(r); render(); } }));
  $app.querySelectorAll('[data-copiacanale]').forEach((b) => (b.onclick = async () => { const c = b.closest('[data-imp]').querySelector('[data-canale]');
    try { await navigator.clipboard.writeText(c.value); toast('Nome copiato ✓'); } catch { c.select(); toast('Tieni premuto sul nome per copiarlo'); } }));
}

// ---------- Negozio: la pagina che vedono i clienti (anche senza accesso) ----------
async function viewNegozio() {
  const dentro = !!S.sessione;
  const testa = `<header class="barra">${dentro ? '<button class="icona-btn" data-go="#/altro" aria-label="Indietro">←</button>' : '<span class="logo">🌱</span>'}<h1>Prenota la tua cassetta</h1></header>`;
  $app.innerHTML = `${testa}<main class="negozio"><p class="muted">Carico i prodotti…</p></main>`;
  let prodotti;
  try { prodotti = await db.negozio(); } catch (e) {
    $app.innerHTML = `${testa}<main class="negozio"><div class="card evidenza">Non riesco a caricare i prodotti. Controlla la connessione e riprova.</div><button class="btn grande" id="riprova">Riprova</button>${dentro ? '' : '<a class="btn secondario grande" href="#/">Vai all\'accesso</a>'}</main>`;
    document.getElementById('riprova').onclick = () => viewNegozio(); return;
  }
  if (!['negozio', 'prenota'].includes(parametri().parti[0])) return;
  const scelti = {}; // id prodotto -> kg
  const gruppi = {}; prodotti.forEach((p) => { (gruppi[p.lotto] = gruppi[p.lotto] || []).push(p); });
  const icona = (p) => (p.specie && R.COLTURE[p.specie] ? R.infoColtura(p.specie).icona : '🧺');
  $app.innerHTML = `${testa}<main class="negozio">
    <div class="card"><strong>Verdura appena raccolta, direttamente da chi la coltiva.</strong>
      <p class="muted piccolo">Componi la tua cassetta scegliendo i chili di ogni prodotto, fino al peso massimo indicato. Lascia nome e telefono: il coltivatore ti contatta per il ritiro. Questa è solo una prenotazione.</p></div>
    ${prodotti.length ? Object.entries(gruppi).map(([lotto, ps]) => `<h2 class="sez">Cassetta del ${esc(lotto)}</h2><div class="card"><div class="peso-cassetta" data-peso="${ps[0].lotto_id}"></div>${ps.map((p) => `<div class="neg-prod" data-p="${p.id}">
        <div class="neg-nome"><span class="neg-ic">${icona(p)}</span><div><strong>${esc(p.nome)}</strong>
          <div class="muted piccolo">disponibili ${kg(p.kg)} kg${p.note ? ' · ' + esc(p.note) : ''}</div></div></div>
        <div class="neg-kg"><button type="button" class="kg-meno" data-meno="${p.id}" aria-label="Meno">−</button><input type="number" inputmode="decimal" step="0.5" min="0" max="${p.kg}" value="0" data-q="${p.id}" aria-label="Chili di ${esc(p.nome)}"><span>kg</span><button type="button" class="kg-piu" data-piu="${p.id}" aria-label="Più">＋</button></div></div>`).join('')}</div>`).join('')
      : '<div class="card vuoto">In questo momento non c\'è niente da prenotare. Riprova tra qualche giorno!</div>'}
    ${prodotti.length ? `<form class="card" id="formOrd"><h2>La tua prenotazione</h2>
      <div id="riepilogo" class="totale-cassetta"></div>
      <label>Il tuo nome<input id="oNome" required minlength="2" maxlength="60" autocomplete="name"></label>
      <label>Telefono<input id="oTel" type="tel" required autocomplete="tel" inputmode="tel" placeholder="es. 333 1234567"></label>
      <label>Note <span class="muted piccolo">(facoltative: quando puoi passare, richieste…)</span><input id="oNote" maxlength="300"></label>
      <p class="muted piccolo">Nome e telefono servono solo al coltivatore per mettersi d'accordo con te sul ritiro. <a href="privacy.html" target="_blank">Informativa privacy</a></p>
      <button class="btn grande raccolto" type="submit">🧺 Prenota</button></form>` : ''}
    ${dentro ? '' : '<p class="centro-testo"><a class="link" href="#/">Sei un coltivatore? Accedi</a></p>'}</main>`;
  const prod = (id) => prodotti.find((p) => String(p.id) === String(id));
  const pesoLotto = (lid) => Math.round(Object.entries(scelti).filter(([id]) => String(prod(id).lotto_id) === String(lid)).reduce((t, [, k]) => t + k, 0) * 100) / 100;
  const riepilogo = () => {
    $app.querySelectorAll('[data-peso]').forEach((el) => { const lid = el.dataset.peso; const max = Number(prodotti.find((p) => String(p.lotto_id) === lid).max_kg); const ora = pesoLotto(lid);
      el.innerHTML = `<div class="pc-testo"><span>Peso della cassetta</span><strong>${kg(ora)} di ${kg(max)} kg</strong></div><div class="pc-pista"><span style="width:${Math.min(100, (ora / max) * 100)}%"></span></div>${ora >= max ? '<div class="piccolo">Cassetta piena: per aggiungere un prodotto togline un po\' da un altro.</div>' : ''}`;
      el.classList.toggle('piena', ora >= max); });
    const r = document.getElementById('riepilogo'); if (!r) return;
    const v = Object.entries(scelti).filter(([, k]) => k > 0); const totKg = v.reduce((t, [, k]) => t + k, 0);
    r.innerHTML = v.length ? `${v.map(([id, k]) => `${esc(prod(id).nome)}: <strong>${kg(k)} kg</strong>`).join('<br>')}<br><strong>Totale: ${kg(Math.round(totKg * 100) / 100)} kg</strong>` : 'La cassetta è vuota: usa ＋ accanto ai prodotti.'; };
  const imposta = (id, v) => { const p = prod(id); const libero = Math.round((Number(p.max_kg) - (pesoLotto(p.lotto_id) - (scelti[id] || 0))) * 100) / 100;
    const k = Math.max(0, Math.min(Number(p.kg), libero, Math.round(v * 100) / 100)); if (v > k + 0.001 && libero < Number(p.kg)) toast(`La cassetta non può superare ${kg(p.max_kg)} kg`);
    scelti[id] = Math.round(k * 100) / 100; $app.querySelector(`[data-q="${id}"]`).value = scelti[id]; $app.querySelector(`[data-p="${id}"]`).classList.toggle('scelto', k > 0); riepilogo(); };
  $app.querySelectorAll('[data-piu]').forEach((b) => (b.onclick = () => imposta(b.dataset.piu, (scelti[b.dataset.piu] || 0) + 0.5)));
  $app.querySelectorAll('[data-meno]').forEach((b) => (b.onclick = () => imposta(b.dataset.meno, (scelti[b.dataset.meno] || 0) - 0.5)));
  $app.querySelectorAll('[data-q]').forEach((x) => (x.onchange = () => imposta(x.dataset.q, Number(String(x.value).replace(',', '.')) || 0)));
  riepilogo();
  const f = document.getElementById('formOrd');
  if (f) f.onsubmit = async (e) => { e.preventDefault();
    const voci = Object.entries(scelti).filter(([, k]) => k > 0).map(([id, k]) => ({ id: Number(id), kg: k }));
    if (!voci.length) return toast('Scegli almeno un prodotto', 'errore');
    e.submitter.disabled = true;
    const n = await conErrore(() => db.ordina(document.getElementById('oNome').value.trim(), document.getElementById('oTel').value.trim(), document.getElementById('oNote').value.trim() || null, voci));
    if (n === undefined || n === null) { e.submitter.disabled = false; return; }
    if (dentro) S.dati = null;
    $app.innerHTML = `${testa}<main class="negozio"><div class="card fatto-ordine"><div class="logo-grande">✅</div><h2>Prenotazione inviata!</h2>
      <p>Il coltivatore ti chiamerà o ti scriverà al numero che hai lasciato per mettervi d'accordo sul ritiro.</p></div>
      <button class="btn secondario grande" id="ancora">Torna ai prodotti</button></main>`;
    document.getElementById('ancora').onclick = () => viewNegozio(); scrollTo(0, 0); };
}

// ---------- Notifiche sul telefono (con l'app gratuita ntfy): "Ricordamelo" e avviso del mattino ----------
const notificheAttive = () => { try { return localStorage.getItem('orto-notifiche') === '1'; } catch { return false; } };
const canaleDi = (lottoId) => { const im = S.dati && (S.dati.impNeg || []).find((x) => x.lotto_id === lottoId); return im ? im.avviso_canale : null; };
// quando: Date nel futuro (al massimo 3 giorni) oppure null per subito. Nel messaggio non vanno mai nomi di persone.
function mandaNotifica(canale, { titolo, testo, quando = null, dove = '#/' }) {
  if (!canale) return Promise.resolve(false);
  if (db.demo) { toast('Nella prova le notifiche non partono davvero'); return Promise.resolve(false); }
  const p = new URLSearchParams({ title: titolo, tags: 'seedling', click: location.origin + location.pathname + dove });
  if (quando) p.set('delay', String(Math.floor(quando.getTime() / 1000)));
  return fetch(`https://ntfy.sh/${encodeURIComponent(canale)}?${p.toString()}`, { method: 'POST', body: testo, mode: 'no-cors' }).then(() => true).catch(() => false);
}
// A che ora arriva l'avviso del giorno: la sceglie ognuno, nella sua ora locale (default 7:30)
const fusoMio = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Rome'; } catch { return 'Europe/Rome'; } };
function oraAvviso() {
  const mio = S.dati && (S.dati.impNeg || []).find((x) => S.lotti.some((l) => l.id === x.lotto_id && l.assegnato_a === S.sessione.user.id) && Number.isInteger(x.avviso_ora));
  let v = mio ? mio.avviso_ora : null; if (v == null) { try { const t = localStorage.getItem('orto-avviso-ora'); if (t !== null) v = Number(t); } catch { /* pazienza */ } }
  return Number.isInteger(v) && v >= 0 && v <= 23 ? v : 7;
}
const alleOre = (giorniDaOggi, ora, minuti = 0) => { const d = new Date(); d.setDate(d.getDate() + giorniDaOggi); d.setHours(ora, minuti, 0, 0); return d; };
// "Ricordamelo": l'ortolano sceglie quando, e la notifica arriva anche a sito chiuso
function chiediRicordo(p) {
  const canale = canaleDi(p.lottoId) || canaleDi((lottiVisibili()[0] || {}).id);
  const dalSito = PUSH.quiAttive();
  if (!dalSito && (!notificheAttive() || !canale)) { toast('Prima attiva le notifiche sul telefono'); return vai('#/notifiche'); }
  const adesso = new Date(); const opzioni = [];
  if (adesso.getHours() < 17) opzioni.push(['Stasera alle 18', alleOre(0, 18)]);
  opzioni.push(['Domani mattina alle 8', alleOre(1, 8)], ['Domani sera alle 18', alleOre(1, 18)], ['Tra 3 giorni, al mattino', new Date(Math.min(alleOre(3, 8).getTime(), Date.now() + 71 * 3600 * 1000))]);
  const d = document.createElement('div'); d.className = 'velo sopra';
  d.innerHTML = `<div class="card dialogo"><div class="riga-tit"><h2>🔔 Quando te lo ricordo?</h2><button type="button" class="icona-btn piccolo" data-chiudi aria-label="Chiudi">✕</button></div>
    <p class="piccolo"><strong>${esc(p.titolo)}</strong></p>
    ${opzioni.map(([t], i) => `<button class="btn secondario grande" data-q="${i}">${t}</button>`).join('')}</div>`;
  d.onclick = async (e) => { if (e.target === d || e.target.closest('[data-chiudi]')) return d.remove();
    const b = e.target.closest('[data-q]'); if (!b) return; const [t, quando] = opzioni[Number(b.dataset.q)];
    const ok = dalSito ? await db.pushAccoda('Promemoria orto', `${p.titolo}\n${p.testo}`.slice(0, 900), '#/', quando).then(() => true).catch(() => false)
      : await mandaNotifica(canale, { titolo: 'Promemoria orto', testo: `${p.titolo}\n${p.testo}`, quando });
    d.remove(); toast(ok ? `Te lo ricordo: ${t.toLowerCase()} 🔔` : 'Non sono riuscito a programmare la notifica: serve la rete', ok ? '' : 'errore'); };
  document.body.appendChild(d);
}
// a ogni apertura del sito programmo l'avviso del mattino per i prossimi 3 giorni (una volta sola per giorno)
function programmaAvvisi(argomenti) {
  if ((!notificheAttive() && !PUSH.quiAttive()) || S.offline || db.demo) return;
  if (PUSH.quiAttive()) return preparaAvvisiLontani(argomenti, ignorati());   // niente programmazione da qui: ci pensa il database
  let fatti = {}; try { fatti = JSON.parse(localStorage.getItem('orto-notifiche-prog') || '{}'); } catch { fatti = {}; }
  const ign = ignorati(); const nuovi = {};
  for (let k = 1; k <= 3; k++) {
    const giorno = R.aggiungiGiorni(oggi(), k); if (fatti[giorno]) { nuovi[giorno] = 1; continue; }
    const miei = new Set(S.lotti.filter((l) => l.assegnato_a === S.sessione.user.id).map((l) => l.id)); // solo i lotti miei, anche se sono amministratore
    const lista = R.calcolaPromemoria({ ...argomenti, oggi: giorno }).filter((x) => !ign.has(x.chiave) && miei.has(x.lottoId));
    const perLotto = {}; lista.forEach((x) => { (perLotto[x.lottoId] = perLotto[x.lottoId] || []).push(x); });
    Object.entries(perLotto).forEach(([lid, xs]) => { const canale = canaleDi(Number(lid)); if (!canale) return;
      mandaNotifica(canale, { titolo: xs.length === 1 ? 'Oggi nell\'orto: 1 cosa da fare' : `Oggi nell'orto: ${xs.length} cose da fare`,
        testo: xs.slice(0, 6).map((x) => '• ' + (x.avviso || x.titolo)).join('\n') + (xs.length > 6 ? `\n… e altre ${xs.length - 6}` : ''), quando: alleOre(k, oraAvviso(), 30) }); });
    nuovi[giorno] = 1;
  }
  try { localStorage.setItem('orto-notifiche-prog', JSON.stringify(nuovi)); } catch { /* pazienza */ }
  preparaAvvisiLontani(argomenti, ign);
}
// Dal 4° al 21° giorno gli avvisi si lasciano scritti nel database, che li manda da solo ogni mattina anche se il sito resta chiuso.
// Una volta al giorno. Se il database non è aggiornato non succede niente e restano i tre giorni di prima.
async function preparaAvvisiLontani(argomenti, ign) {
  try {
    if (localStorage.getItem('orto-avvisi-db') === oggi()) return;
    const miei = S.lotti.filter((l) => l.assegnato_a === S.sessione.user.id && canaleDi(l.id)).map((l) => l.id); if (!miei.length) return;
    const righe = [];
    for (let k = PUSH.quiAttive() ? 1 : 4; k <= 21; k++) { const giorno = R.aggiungiGiorni(oggi(), k);
      const lista = R.calcolaPromemoria({ ...argomenti, oggi: giorno }).filter((x) => !ign.has(x.chiave) && miei.includes(x.lottoId));
      for (const lid of miei) { const xs = lista.filter((x) => x.lottoId === lid); if (!xs.length) continue;
        righe.push({ lotto_id: lid, giorno, titolo: xs.length === 1 ? 'Oggi nell\'orto: 1 cosa da fare' : `Oggi nell'orto: ${xs.length} cose da fare`,
          testo: (xs.slice(0, 6).map((x) => '• ' + (x.avviso || x.titolo)).join('\n') + (xs.length > 6 ? `\n… e altre ${xs.length - 6}` : '')).slice(0, 900) }); } }
    const ok = await db.salvaAvvisi(miei, righe);
    localStorage.setItem('orto-avvisi-db', oggi()); localStorage.setItem('orto-avvisi-auto', ok ? '1' : '0');
  } catch { /* senza rete o senza permesso: si riprova alla prossima apertura */ }
}
// Le notifiche del sito: cosa mostrare secondo com'è messo questo telefono
const PUSH_TESTI = {
  installa: `<p><strong>Sull'iPhone serve un passo in più:</strong> le notifiche funzionano solo se il sito è sulla schermata Home.</p>
    <ol class="passi-lista"><li>Apri questo sito con <strong>Safari</strong>.</li><li>Tocca il tasto <strong>Condividi</strong> (il quadrato con la freccia in su).</li>
    <li>Scegli <strong>"Aggiungi alla schermata Home"</strong>.</li><li>Apri il sito dall'icona nuova e torna in questa pagina: comparirà il tasto "Attiva".</li></ol>`,
  vecchio: '<p>Questo telefono o questo programma non riceve le notifiche dei siti. Prova ad aggiornare il telefono (sull\'iPhone serve iOS 16.4 o più recente) oppure usa l\'app ntfy qui sotto.</p>',
  negate: `<p><strong>Su questo telefono hai detto no alle notifiche.</strong> Per riaccenderle:</p>
    <ul class="elenco piccolo"><li><strong>iPhone:</strong> Impostazioni → Notifiche → Orto → "Consenti notifiche".</li><li><strong>Android:</strong> tieni premuta l'icona del sito → Informazioni → Notifiche.</li></ul><p class="piccolo">Poi torna qui.</p>`,
  nonpronto: '<p class="muted">Le notifiche dal sito non sono ancora accese: manca un aggiornamento del database. Intanto puoi usare l\'app ntfy qui sotto.</p>',
};
async function disegnaPush() {
  const box = () => document.getElementById('pushBox'); if (!box()) return;
  const st = await PUSH.stato(); if (!box()) return;
  if (st === 'attive') {
    box().innerHTML = `<div class="consiglio"><strong>✅ Attive su questo telefono.</strong></div>
      <div class="riga-btn"><button class="btn" id="puProva">Manda una notifica di prova</button><button class="btn secondario" id="puSpegni">Spegni su questo telefono</button></div>
      <div id="puEsito" aria-live="polite"></div>`;
    document.getElementById('puSpegni').onclick = async () => { await PUSH.spegni(); toast('Notifiche spente su questo telefono'); disegnaPush(); };
    document.getElementById('puProva').onclick = async (e) => { const b = e.currentTarget; const esito = document.getElementById('puEsito'); b.disabled = true;
      esito.innerHTML = '<p class="muted piccolo">Spedisco…</p>';
      const id = await db.pushAccoda('Orto Torvaianica', 'Notifica di prova: se la leggi, funziona tutto.', '#/notifiche').catch(() => null);
      if (!id) { b.disabled = false; esito.innerHTML = '<div class="consiglio attenzione">Non sono riuscito a metterla in partenza: serve la rete.</div>'; return; }
      db.pushSveglia();
      let r = null; for (let i = 0; i < 6; i++) { await new Promise((ok) => setTimeout(ok, 2500)); r = await db.pushEsito(id); if (r && r.esito && r.esito !== 'in corso') break; if (i === 2) db.pushSveglia(); }
      b.disabled = false; if (!document.getElementById('puEsito')) return;
      const t = (r && r.esito) || '';
      esito.innerHTML = /^consegnata a \d+ telefon/.test(t) ? `<div class="consiglio"><strong>✅ Partita.</strong> È stata ${esc(t)}: dovresti vederla entro un minuto. Se non compare, controlla che non sia attiva una modalità "Non disturbare" o "Full immersion".</div>`
        : t === 'nessun telefono attivo' ? '<div class="consiglio attenzione">Il sito non trova più questo telefono: tocca "Spegni" e poi di nuovo "Attiva".</div>'
        : !t || t === 'in corso' ? '<div class="consiglio">⏳ È in coda: parte entro 5 minuti. Se arriva, funziona tutto.</div>'
        : `<div class="consiglio attenzione"><strong>🔴 Non è arrivata al telefono.</strong> Risposta del servizio: ${esc(t)}. Dillo a chi gestisce il sito.</div>`; };
  } else if (st === 'spente') {
    box().innerHTML = `<button class="btn grande" id="puAttiva">🔔 Attiva le notifiche su questo telefono</button>
      <p class="muted piccolo">Il telefono ti chiederà il permesso: tocca "Consenti". Va fatto una volta per ogni telefono.</p>`;
    document.getElementById('puAttiva').onclick = async (e) => { e.currentTarget.disabled = true; const r = await attivaPushConMessaggio(); if (!r && document.getElementById('puAttiva')) document.getElementById('puAttiva').disabled = false; disegnaPush(); };
  } else box().innerHTML = PUSH_TESTI[st] || PUSH_TESTI.vecchio;
}
async function attivaPushConMessaggio() {
  const r = await PUSH.attiva();
  if (r.ok) { toast('Notifiche attive su questo telefono ✓'); return true; }
  toast(r.perche === 'prova' ? 'Nella prova le notifiche non si attivano davvero' : r.perche === 'negate' ? 'Hai detto no: si riaccendono dalle impostazioni del telefono'
    : r.perche === 'chiuso' ? 'Non hai risposto alla domanda del telefono: riprova' : r.perche === 'nonpronto' ? 'Le notifiche dal sito non sono ancora accese'
    : r.perche === 'installa' ? 'Sull\'iPhone prima metti il sito sulla schermata Home' : 'Non ci sono riuscito: ' + (r.dettaglio || 'riprova'), r.perche === 'prova' ? '' : 'errore');
  return false;
}
// Appena entrati: a chi ha un lotto e non le ha ancora attivate propongo le notifiche, a ogni ingresso finché non le attiva.
// "Non ora" vale solo per questa apertura del sito. Chi sul telefono ha detto no vede come riaccenderle, una volta a settimana.
async function proponiNotifiche() {
  const prova = db.demo ? new URLSearchParams(location.search).get('provanotifiche') : null;   // solo per le prove: ?demo=1&provanotifiche=spente
  if (!prova && (db.demo || !S.sessione || !S.lotti.some((l) => l.assegnato_a === S.sessione.user.id))) return false;
  try { if (sessionStorage.getItem('orto-push-chiesto')) return false; } catch { /* si chiede lo stesso */ }
  const st = prova || await PUSH.stato().catch(() => 'vecchio');
  if (!['spente', 'installa', 'negate'].includes(st)) return false;
  if (st === 'negate') { try { if (Date.now() - Number(localStorage.getItem('orto-push-negate') || 0) < 7 * 86400000) return false; localStorage.setItem('orto-push-negate', String(Date.now())); } catch { return false; } }
  if (document.querySelector('.velo') || parametri().parti.length) return false;
  try { sessionStorage.setItem('orto-push-chiesto', '1'); } catch { /* pazienza */ }
  const d = document.createElement('div'); d.className = 'velo';
  d.innerHTML = `<div class="card dialogo"><div class="riga-tit"><h2>🔔 Attiva le notifiche</h2><button type="button" class="icona-btn piccolo" data-chiudi aria-label="Chiudi">✕</button></div>
    <p><strong>Servono a tutti quelli che hanno un lotto.</strong> Ricevi sul telefono, anche a sito chiuso:</p>
    <ul class="elenco piccolo"><li>l'avviso del mattino con i lavori da fare;</li><li>l'allerta se domani sono previsti gelo, vento o pioggia forte;</li><li>gli avvisi di chi gestisce il terreno (per esempio se l'acqua è chiusa).</li></ul>
    ${st === 'installa' ? `${PUSH_TESTI.installa}<button class="btn grande secondario" data-chiudi>Ho capito</button>`
      : st === 'negate' ? `${PUSH_TESTI.negate}<button class="btn grande secondario" data-chiudi>Ho capito</button>`
      : '<button class="btn grande" data-attiva>🔔 Attiva adesso</button><p class="muted piccolo">Il telefono ti chiederà il permesso: tocca "Consenti". Non serve installare niente.</p><button class="btn secondario" data-chiudi>Non ora</button><p class="muted piccolo">Se scegli "Non ora" te lo richiedo al prossimo ingresso. Le spegni quando vuoi da Altro → Notifiche.</p>'}</div>`;
  const chiudi = () => { d.remove(); setTimeout(popupEventi, 300); };
  d.onclick = async (e) => {
    if (e.target.closest('[data-attiva]')) { e.target.closest('[data-attiva]').disabled = true; await attivaPushConMessaggio(); return chiudi(); }
    if (e.target === d || e.target.closest('[data-chiudi]')) chiudi(); };
  document.body.appendChild(d); return true;
}
const dopoNovita = () => proponiNotifiche().then((mostrato) => { if (!mostrato) popupEventi(); }).catch(() => popupEventi());
// ---------- Avvisi ricevuti: quello che il sito mi ha spedito, da rileggere con calma (campanello in alto) ----------
const avvisiVisti = () => { try { return localStorage.getItem('orto-avvisi-visti') || ''; } catch { return ''; } };
const avvisiNuovi = () => Boolean(S.avvisi && S.avvisi.lista[0] && S.avvisi.lista[0].inviata > avvisiVisti());
const segnaCampana = () => document.querySelectorAll('.campana-btn').forEach((b) => b.classList.toggle('nuovi', avvisiNuovi()));
async function caricaAvvisi(forza = false) {
  if (!S.sessione || S.offline) return (S.avvisi && S.avvisi.lista) || [];
  if (!forza && S.avvisi && Date.now() - S.avvisi.quando < 90000) return S.avvisi.lista;
  S.avvisi = { lista: (S.avvisi && S.avvisi.lista) || [], quando: Date.now() };   // segno subito l'ora: due pagine di fila non chiedono due volte
  try { S.avvisi.lista = await db.pushRicevute(); } catch { /* resta l'elenco di prima */ }
  segnaCampana();
  return S.avvisi.lista;
}
const TIPI_AVVISO = { meteo: ['🌦️', 'Meteo'], mattino: ['☀️', 'Avviso del mattino'], mio: ['🔔', 'Promemoria'], tutti: ['📣', 'Da chi gestisce il terreno'], ordine: ['🧺', 'Prenotazione'], richiesta: ['🌱', 'Richiesta di lotto'] };
function quandoArrivato(iso) {
  const d = new Date(iso); const ora = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  const giorno = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); const diff = Math.round((giorno(new Date()) - giorno(d)) / 86400000);
  return diff === 0 ? `oggi alle ${ora}` : diff === 1 ? `ieri alle ${ora}` : `${d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })}, ${ora}`;
}
async function viewAvvisi() {
  const disegna = (lista, carico) => { const visti = avvisiVisti();
    layout('Avvisi ricevuti', `
      ${lista.length ? lista.map((m) => { const t = TIPI_AVVISO[m.tipo] || ['🔔', 'Avviso']; const dove = String(m.dove || '#/').split('?avvisi=')[0];
        return `<div class="card avviso-ric ${m.inviata > visti ? 'nuovo' : ''}"><div class="riga-tit"><strong>${t[0]} ${esc(m.titolo)}</strong>${m.inviata > visti ? '<span class="pill mia">nuovo</span>' : ''}</div>
          <div class="muted piccolo">${esc(t[1])} · ${esc(quandoArrivato(m.inviata))}</div>
          ${String(m.testo || '').split('\n').filter(Boolean).map((r) => `<p>${esc(r)}</p>`).join('')}
          ${dove && dove !== '#/' ? `<button class="link" data-go="${esc(dove)}">Apri la pagina ›</button>` : ''}</div>`; }).join('')
        : `<div class="card vuoto">${carico ? 'Carico gli avvisi…' : 'Nessun avviso negli ultimi 15 giorni.'}</div>`}
      <p class="muted piccolo">Qui trovi quello che il sito ti ha mandato negli ultimi 15 giorni: meteo, avviso del mattino, promemoria e avvisi di chi gestisce il terreno. Li vedi anche se sul telefono non hai attivato le notifiche.</p>
      <button class="btn secondario grande" data-go="#/notifiche">🔔 Impostazioni delle notifiche</button>`, { indietro: '#/', attivo: 'oggi' }); };
  disegna((S.avvisi && S.avvisi.lista) || [], true);
  const lista = await caricaAvvisi(true);
  if (parametri().parti[0] !== 'avvisi') return;
  disegna(lista, false);
  if (lista[0]) { try { localStorage.setItem('orto-avvisi-visti', lista[0].inviata); } catch { /* pazienza */ } segnaCampana(); }
}

function viewNotifiche() {
  const lotti = lottiVisibili().filter((l) => canaleDi(l.id));
  if (!lotti.length) return layout('Notifiche', '<div class="card evidenza">Le notifiche si attivano quando hai un lotto assegnato e il database è aggiornato.</div>', { indietro: '#/altro', attivo: 'altro' });
  const on = notificheAttive();
  layout('Notifiche', `
    <div class="card evidenza"><h2>🔔 Notifiche su questo telefono</h2>
      <p class="piccolo">Arrivano direttamente dal sito, <strong>senza installare altre app</strong>: l'avviso del mattino, i promemoria, l'allerta meteo e gli avvisi di chi gestisce il terreno.</p>
      <div id="pushBox"><p class="muted piccolo">Controllo questo telefono…</p></div></div>
    ${isAdmin() ? `<div class="card"><h2>📣 Avviso a tutti</h2>
      <p class="muted piccolo">Arriva subito sul telefono di chi ha un lotto a Torvaianica e ha attivato le notifiche. Per esempio: "Domani l'acqua è chiusa fino alle 10".</p>
      <form id="fTutti"><label>Titolo<input id="tuTitolo" maxlength="80" required placeholder="es. Acqua chiusa domani mattina"></label>
        <label>Testo (se serve)<textarea id="tuTesto" maxlength="600" rows="3" placeholder="Scrivi solo cose dell'orto: niente nomi né numeri di telefono."></textarea></label>
        <button class="btn grande" type="submit">📣 Manda a tutti</button></form>
      <div id="pushChi" class="piccolo"></div></div>` : ''}
    <details class="card tendina" id="nNtfy"><summary>📱 In alternativa: l'app ntfy <span class="muted piccolo">${on ? 'attiva su questo telefono' : 'per chi la preferisce'}</span></summary>
      <p class="muted piccolo">È il sistema di prima e funziona ancora: serve l'app gratuita <strong>ntfy</strong>. Si fa una volta sola:</p>
      <ol class="passi-lista"><li>Installa <strong>ntfy</strong> dal Play Store o dall'App Store.</li>
        <li>Nell'app premi ＋ e incolla il nome del canale qui sotto.</li>
        <li>Torna qui e premi "Attiva su questo telefono".</li>
        <li>Premi "Manda una notifica di prova": il sito ti dice se è partita e, se non la vedi, dove guardare.</li></ol>
      ${lotti.map((l) => `<div class="etichetta">Canale${lotti.length > 1 ? ' · ' + esc(l.nome) : ''}</div><input readonly value="${esc(canaleDi(l.id))}" data-canale>
        <div class="riga-btn"><button class="btn secondario piccolo-btn" data-copia="${l.id}">Copia il nome</button><button class="btn secondario piccolo-btn" data-prova="${l.id}">Manda una notifica di prova</button></div>
        <div data-esito-prova="${l.id}" aria-live="polite"></div>`).join('')}
      <p class="muted piccolo">Il nome del canale è segreto: chi lo conosce riceve i tuoi avvisi. Nei messaggi ci sono solo i lavori dell'orto, mai nomi o telefoni.</p>
      <button class="btn grande secondario" id="nAttiva">${on ? 'Spegni ntfy su questo telefono' : 'Attiva ntfy su questo telefono'}</button></details>
    <div class="card"><h2>⏰ A che ora vuoi l'avviso</h2>
      <label>L'avviso con le cose da fare arriva alle<select id="nOra">${Array.from({ length: 18 }, (_, i) => i + 5).map((h) => `<option value="${h}" ${h === oraAvviso() ? 'selected' : ''}>${h}:30</option>`).join('')}</select></label>
      <p class="muted piccolo">È la tua ora, quella di dove ti trovi adesso (<strong>${esc(fusoMio().replace(/_/g, ' '))}</strong>): se vivi all'estero l'avviso arriva al tuo mattino, non a quello italiano. Gli avvisi già preparati per i prossimi tre giorni restano all'ora di prima.</p>
      <button class="btn" id="nOraSalva">Salva l'ora</button></div>
    <div class="card"><h2>Cosa ricevi</h2>
      <ul class="passi-lista"><li><strong>Avviso del giorno</strong> (alle ${oraAvviso()}:30, ora tua) con le cose da fare quel giorno.</li>
        <li><strong>Quando piantare:</strong> per le colture del tuo piano l'avviso dice se il meteo è adatto, se conviene aspettare (notti fredde, pioggia forte, vento) e com'è la luna.</li>
        <li><strong>Ricordamelo:</strong> su ogni attività della pagina Oggi c'è il tasto 🔔: scegli tu quando vuoi essere avvisato.</li>
        <li><strong>Prenotazioni:</strong> un avviso appena qualcuno prenota una cassetta.</li>
        <li><strong>Avvisi del meteo:</strong> da soli, senza toccare niente. Il sito controlla due volte al giorno, verso le 7 e verso le 18, oggi e i due giorni dopo: se sono previsti gelo, vento forte, pioggia o caldo forte, lo scrive a tutti con il giorno. Ogni avviso arriva una volta sola.</li>
        <li><strong>Avvisi di chi gestisce il terreno:</strong> per le cose che riguardano tutti.</li></ul>
      <p class="consiglio">${(() => { try { return localStorage.getItem('orto-avvisi-auto') === '1'; } catch { return false; } })()
        ? 'Gli avvisi del mattino sono preparati per le <strong>tre settimane</strong> dopo l\'ultima volta che hai aperto il sito: arrivano anche se non lo apri. Si basano su quello che avevi segnato quel giorno, quindi ogni tanto aprilo e segna i lavori fatti.'
        : 'L\'avviso del mattino viene preparato quando apri il sito, per i tre giorni dopo. Se non apri il sito per più di tre giorni, gli avvisi del mattino si fermano finché non lo riapri.'}</p></div>`, { indietro: '#/altro', attivo: 'altro' });
  disegnaPush();
  const fTutti = document.getElementById('fTutti');
  if (fTutti) {
    fTutti.onsubmit = async (e) => { e.preventDefault();
      const titolo = document.getElementById('tuTitolo').value.trim(); const testo = document.getElementById('tuTesto').value.trim();
      if (!(await chiedi(`Mandare a tutti l'avviso "${titolo}"? Non si può ritirare.`, 'Manda'))) return;
      e.submitter.disabled = true;
      const n = await conErrore(() => db.pushATutti(titolo, testo));
      e.submitter.disabled = false;
      if (n !== undefined && n !== null) { toast(`Avviso messo in partenza per ${n} ${n === 1 ? 'persona' : 'persone'} ✓`); fTutti.reset(); }
    };
    db.pushChi().then((chi) => { const box = document.getElementById('pushChi'); if (!box || !chi) return;
      const si = chi.filter((x) => x.telefoni > 0); const no = chi.filter((x) => !x.telefoni);
      box.innerHTML = `<div class="etichetta">Chi ha attivato le notifiche: ${si.length} su ${chi.length}</div>
        ${si.length ? `<div>✅ ${si.map((x) => esc(x.nome || 'senza nome')).join(', ')}</div>` : ''}
        ${no.length ? `<div class="muted">Non ancora: ${no.map((x) => esc(x.nome || 'senza nome')).join(', ')}. L'avviso a loro non arriva.</div>` : ''}`; });
  }
  $app.querySelectorAll('[data-copia]').forEach((b) => (b.onclick = async () => { try { await navigator.clipboard.writeText(canaleDi(Number(b.dataset.copia))); toast('Nome copiato ✓'); } catch { toast('Tieni premuto sul nome per copiarlo'); } }));
  $app.querySelectorAll('[data-prova]').forEach((b) => (b.onclick = async () => { const ok = await mandaNotifica(canaleDi(Number(b.dataset.prova)), { titolo: 'Orto Torvaianica', testo: 'Notifica di prova: se la leggi, funziona tutto.' });
    const box = $app.querySelector(`[data-esito-prova="${b.dataset.prova}"]`); const canale = canaleDi(Number(b.dataset.prova));
    if (!ok) { toast('Non riesco a inviarla: serve la rete', 'errore'); if (box) box.innerHTML = ''; return; }
    toast('Inviata: controllo se è arrivata…'); b.disabled = true;
    if (box) box.innerHTML = '<p class="muted piccolo">Controllo se il messaggio è arrivato al servizio…</p>';
    await new Promise((r) => setTimeout(r, 2500));
    const esito = NT.canaleValido(canale) ? await NT.arrivata(canale) : false; b.disabled = false;
    if (!box) return;
    const telefono = `<ol class="passi-lista"><li>Apri l'app <strong>ntfy</strong>: il messaggio di prova deve essere nella lista del canale.</li>
      <li><strong>Se nell'app non c'è il canale</strong>, o il messaggio non compare: premi ＋ e incolla di nuovo il nome con "Copia il nome". Deve essere uguale lettera per lettera, senza spazi.</li>
      <li><strong>Se nell'app il messaggio c'è ma non è comparso l'avviso:</strong> sull'iPhone vai in Impostazioni → Notifiche → ntfy e accendi "Consenti notifiche". Controlla anche che non sia attiva una modalità "Non disturbare" o "Full immersion".</li></ol>`;
    box.innerHTML = esito === true ? `<div class="consiglio"><strong>✅ Il messaggio è partito ed è arrivato al servizio ntfy.</strong> Se sul telefono non l'hai visto, il problema è nel telefono:</div>${telefono}`
      : esito === false ? `<div class="consiglio attenzione"><strong>🔴 Il messaggio non è arrivato al servizio ntfy.</strong> ${NT.canaleValido(canale) ? 'Controlla la connessione e riprova tra un minuto. Se succede ancora, dillo a chi gestisce il sito.' : 'Il nome del canale non è valido: dillo a chi gestisce il sito.'}</div>`
      : `<div class="consiglio"><strong>Inviata.</strong> Da qui non riesco a verificare se è arrivata. Se sul telefono non la vedi:</div>${telefono}`; }));
  document.getElementById('nOraSalva').onclick = async (e) => { const h = Number(document.getElementById('nOra').value); e.target.disabled = true;
    try { localStorage.setItem('orto-avviso-ora', String(h)); } catch { /* pazienza */ }
    const miei = S.lotti.filter((l) => l.assegnato_a === S.sessione.user.id && canaleDi(l.id)); let nelDb = miei.length > 0;
    for (const l of miei) { try { const r = await db.salvaImpostazioniNegozio(l.id, { avviso_ora: h, avviso_fuso: fusoMio() }); const im = S.dati.impNeg.find((x) => x.lotto_id === l.id); if (im && r) Object.assign(im, r); } catch { nelDb = false; } }
    toast(nelDb ? `Fatto: l'avviso arriva alle ${h}:30 ✓` : `Salvato su questo telefono (${h}:30). Per gli avvisi a sito chiuso serve l'aggiornamento del database.`); viewNotifiche(); };
  document.getElementById('nAttiva').onclick = () => { try { localStorage.setItem('orto-notifiche', on ? '0' : '1'); if (on) localStorage.removeItem('orto-notifiche-prog'); localStorage.removeItem('orto-avvisi-db'); } catch { /* pazienza */ } toast(on ? 'Notifiche spente' : 'Notifiche attive ✓'); viewNotifiche(); };
}

// ---------- Novità: cosa è cambiato nel sito, mostrato una volta dopo ogni aggiornamento ----------
// Ogni voce ha il numero dell'aggiornamento in cui è arrivata: a ognuno compaiono solo le voci che non ha ancora visto, una volta sola.
const NOVITA = [
  [170, '🧪', 'Compost con l\'attivatore', 'In "Terra e semi" → Compost c\'è la parte nuova sull\'attivatore, il granulato che accelera il cumulo: dosi per strato e quando usarlo. Quando crei un cumulo puoi spuntare "Ci metto l\'attivatore": il sito calcola la dose per le sue misure e la scrive sulla scheda. Così puoi fare la prova: un cumulo con e uno senza.', '#/terra?apri=compost'],
  [169, '🌧️', 'Anni passati: controllata anche la pioggia', 'La pioggia degli anni passati è stata confrontata con tre stazioni ARSIAL vicine: come statistica regge, giorno per giorno no. Confermato anche dalle misure: a maggio piove di più nei primi venti giorni e molto meno negli ultimi dieci. Nelle schede delle estive c\'è una riga nuova per chi trapianta ai primi di maggio: quante notti fredde aspettarsi e come riparare le piantine.', '#/adesso?mese=5'],
  [168, '🎯', 'Anni passati: minime controllate con una stazione vera', 'Ho confrontato i dati del meteo degli anni passati con le misure della stazione dell\'Aeronautica a Pratica di Mare, a pochi chilometri dal terreno. Il modello dava notti troppo miti, di circa un grado e mezzo: ora è corretto. Cambia una cosa importante: le notti sotto i 10 gradi non finiscono a fine aprile ma verso metà maggio. In fondo alla pagina "Anni passati" c\'è scritto di quali numeri ci si può fidare e di quali meno.', '#/clima'],
  [167, '📈', 'Gli anni passati dentro le schede', 'In "Cosa piantare adesso" e nella scheda di ogni ortaggio c\'è un riquadro nuovo, "Sul terreno, negli ultimi 10 anni": per le estive dice quando finiscono le notti fredde e quando cala la pioggia di maggio, per cavoli e finocchi quando finisce il caldo a 30 gradi, per fave, piselli e agli quante gelate ci sono state. Così si sceglie il momento senza sorprese.', '#/adesso'],
  [166, '📈', 'Anni passati: ritocchi', 'Nella pagina del meteo degli anni passati la tabella "Anno per anno" ora sta tutta nello schermo, e nel grafico delle temperature il numero della minima non finisce più sulla riga in basso.', '#/clima'],
  [165, '📈', 'Il meteo degli ultimi dieci anni', 'In Altro → Meteo c\'è la linguetta nuova "Anni passati": gelate e brina, quando finiscono le notti fredde, fine maggio contro inizio giugno, caldo, pioggia e vento degli ultimi dieci anni sul terreno. Serve a capire come vanno davvero le stagioni e quando conviene piantare. La grandine non è nei dati: se la segni con una Nota, il sito la raccoglie lì.', '#/clima'],
  [164, '🥒', 'Cetrioli sulla rete inclinata', 'Nella guida c\'è un sostegno nuovo per i cetrioli: cinque pali e una rete inclinata. I cetrioli pendono sotto e si raccolgono in piedi; sotto, all\'ombra, ci sta una fila di lattuga. Trovi il disegno, le misure e come montarla perché regga al vento.', '#/guida/tecniche?apri=tec-rete_inclinata'],
  [163, '🎨', 'Disegni nuovi per tutti gli ortaggi', 'Ogni ortaggio ha un disegno nuovo, più ricco: la pianta intera con la terra, i frutti e le foglie vere. Per aglio, cipolla, carota, patata e gli altri che crescono sotto, si vede anche cosa c\'è sotto terra. Li trovi in Altro → Guida e consigli e in cima a ogni scheda.', '#/guida'],
  [162, '🎯', 'Schede a colpo d\'occhio', 'In cima a ogni scheda di ortaggio ci sono quattro caselle: quando si mette, a che distanza, in quanto è pronto, quanta acqua. In Oggi, se i lavori sono tanti, compare "Hai poco tempo? Bastano queste 3". Nella guida "Se qualcosa non va" mette su una riga cosa vedi e la prima cosa da fare. E i colori sono gli stessi dappertutto: verde il seme, arancio la piantina, rosso la raccolta.', '#/guida'],
  [161, '🔔', 'Il campanello: rileggi gli avvisi', 'In alto a destra c\'è un campanello: lì trovi tutto quello che il sito ti ha mandato negli ultimi 15 giorni, con il testo intero. Ha un pallino rosso quando c\'è qualcosa di nuovo, e toccando una notifica sul telefono arrivi lì. Sotto ogni avviso del meteo ci sono i link a come si fa (legare, mettere i tutori). La versione del sito ora si guarda in fondo ad Altro.', '#/avvisi'],
  [160, '👆', 'Calendario: righe più facili da toccare', 'Nel calendario le righe con il giorno ("venerdì 1 gennaio · cosa fare") sono più alte: si aprono al primo tocco.', '#/calendario'],
  [159, '📚', 'Pagine lunghe accorciate', '"Cosa piantare adesso" mostra subito solo quello che si può mettere in questi giorni: "tra poco" e "non è periodo" si aprono con un tocco. In "Consigli" c\'è una casella per cercare e le colture sono raggruppate per famiglia.', '#/adesso'],
  [158, '🔍', 'Più spazio in cima alle pagine', 'La barra "Cerca" è diventata una lente in alto a sinistra: la pagina comincia subito. I tasti piccoli ora sono più alti, più facili da toccare. Il nome del lotto compare una volta sola.', '#/'],
  [157, '🗓️', 'Calendario più pulito', 'In cima restano tre scelte: Da fare, Piantare, Anno. Erbe aromatiche e peperoncini sono dentro Anno. Stagione, 30 giorni, Semine e la scelta della metà del lotto stanno nel tasto "Filtri". "Come si fa" è un rigo con i link, non più quattro tasti per ogni lavoro.', '#/calendario'],
  [156, '🗂️', 'Altro è più corto', 'Da 27 riquadri a 18, con descrizioni di poche parole. Compost, sovescio, concimi e semi sono in "Terra e semi"; prenotazioni e cassette in "Vendita"; meteo e sole insieme; guida, vicini e consigli in "Guida e consigli": dentro ci si sposta con le linguette in cima. In alto trovi le quattro voci che apri più spesso. Novità e Privacy sono in fondo alla pagina.', '#/altro'],
  [155, '✨', 'La pagina Oggi è più corta', 'Gli avvisi del meteo sono insieme, subito sotto il meteo. Ogni lavoro ha un tasto solo in vista e gli altri dietro "Altro". Se un lavoro riguarda più colture c\'è "Fatto per tutte". Le spiegazioni delle parole si aprono toccando "cosa vuol dire". Si vedono i primi cinque lavori, gli altri con un tocco.', '#/'],
  [154, '🧹', 'Due ritocchi alla pagina Oggi', 'I ritardi ora sono scritti per intero ("da 30 giorni" invece di "da 30 g", che sembrava grammi). E l\'avviso delle richieste da approvare non compare più due volte.', '#/'],
  [153, '🌦️', 'Il meteo ti avvisa da solo', 'Vento forte, gelata, pioggia e caldo forte ora arrivano come notifica senza toccare niente: il sito controlla due volte al giorno, verso le 7 e verso le 18, e guarda fino a due giorni avanti. Per questi avvisi il tasto "Ricordamelo" non c\'è più: serve solo avere le notifiche attive.', '#/notifiche'],
  [152, '🌾', 'Sovescio: il concime verde', 'In "Compost, concimi e semi" c\'è la voce nuova Sovescio: cosa seminare, quanti semi servono per i tuoi metri, quando tagliare e come interrare. Se segni il tuo sovescio, anche con una data futura, il sito ti ricorda la semina, il taglio e la fine del mese di riposo.', '#/terra?apri=sovescio'],
  [151, '🔔', 'Invito ad attivare le notifiche', 'Chi ha un lotto e non ha ancora attivato le notifiche vede l\'invito a ogni ingresso, finché non le attiva. Sistemato anche il tasto "Aggiorna adesso", che dopo l\'ultima versione continuava a chiedere di aggiornare.', '#/notifiche'],
  [149, '🔔', 'Notifiche senza altre app', 'Le notifiche ora arrivano direttamente dal sito: basta toccare "Attiva" in Altro → Notifiche (sull\'iPhone il sito deve essere sulla schermata Home). Ricevi l\'avviso del mattino, i promemoria, l\'allerta meteo della sera prima e gli avvisi di chi gestisce il terreno. L\'app ntfy resta come alternativa.', '#/notifiche'],
  [148, '🔔', 'Notifica di prova che ti dice dove si ferma', 'In Notifiche, dopo "Manda una notifica di prova" il sito controlla se il messaggio è arrivato al servizio e ti dice dove guardare se sul telefono non compare. Nei Peperoncini: i molto piccanti si seminano prima, da gennaio a metà febbraio.', '#/notifiche'],
  [147, '🍂', 'L\'area del compost, per tutti', 'In "Compost, concimi e semi" c\'è la pianta dell\'area del compost del terreno: il recinto di bancali contro il muro, largo 4,80 m e profondo 2,40 m, diviso in tre parti. Con le regole su cosa portare e come aggiungerlo.', '#/terra?apri=compost'],
  [146, '🔍', 'Compost: va bene o no?', 'In "Compost, concimi e semi", nella parte del compost, c\'è un pulsante nuovo: rispondi a sette domande guardando e toccando il cumulo e il sito ti dice se va bene, cosa correggere subito e cosa è a posto.', '#/terra?apri=compost'],
  [145, '🎨', 'Titoli interi e date dentro la scheda', 'Nelle pagine interne la scelta del lotto è scesa sotto la barra verde, così il titolo si legge tutto. Sull\'iPhone i campi con la data non escono più dal bordo della scheda.', '#/terra'],
  [144, '📅', 'Calendario delle erbe aromatiche', 'Nella linguetta "Aromi" c\'è il calendario dell\'anno: una riga per ogni erba con i mesi in cui si trova la piantina e si mette a dimora, e in cima cosa puoi mettere questo mese.', '#/adesso?vista=aromi'],
  [143, '🎨', 'Ritocchi', 'Nella pagina delle erbe aromatiche il titolo non tocca più le schede e c\'è un solo pulsante (i peperoncini hanno già la loro linguetta in alto). Il selettore Orto / Oliveto ha le icone disegnate come il resto del sito.', '#/adesso?vista=aromi'],
  [142, '💧', 'Acqua, scorte di semi e ultime icone', 'In Altro ci sono due pagine nuove. "Acqua e irrigazione": come arriva l\'acqua al lotto, quando c\'è e cosa collegare al rubinetto, con il riduttore di pressione obbligatorio. "Scorte di semi": segni i semi che hai in casa e il sito ti dice quando seminarli e se sono ancora buoni. Icone disegnate anche negli avvisi, nei lavori e nei pulsanti.', '#/altro'],
  [141, '🎨', 'Icone nuove e pagine più ordinate', 'Nei menu e nelle barre ci sono icone disegnate, tutte dello stesso stile, al posto delle faccine. La pagina "Altro" è a riquadri colorati per gruppo ed è lunga la metà. Calendario con i filtri più leggeri, pagina di ingresso rifatta.', '#/altro'],
  [140, '🗂️', 'Oggi più corta e ordinata', 'Quando lo stesso lavoro riguarda più colture (per esempio zappare, o segnare i kg) ora è una scheda sola, con una riga e un tasto per ogni coltura. Sul computer la pagina Oggi è su due colonne: a sinistra i lavori, a destra cosa piantare e la piantina.', '#/'],
  [139, '🎨', 'Grafica rinfrescata', 'Pulsanti più grandi e tondi, schede con una leggera ombra, menu in basso più chiaro. Nei lavori da fare "Come si fa", "Ricordamelo" e "Nascondi" sono diventati pulsanti veri. Nel piano del lotto le distanze degli stacchi non si accavallano più e nel Bilancio le cifre restano su una riga.', '#/'],
  [138, '🌶️', 'I peperoncini hanno la loro sezione', 'Nel Calendario c\'è una quinta voce, "Peperoncini": dice quando si mette il seme, quando la piantina va in campo e quando si raccoglie, con le varietà divise per piccantezza. Gli Aromi restano nella loro.', '#/adesso?vista=peperoncini'],
  [137, '🎨', 'Pagine più ordinate', 'Oggi: le cose da fare sono subito in alto, gli avvisi stanno su una riga e la piantina è più in basso. Calendario: i mesi sono a tendina, aperto solo quello in corso, e i tasti in alto sono più corti. Lotto: "Azzera tutto il lotto" è in fondo alla pagina. Sul computer il menu è in alto.', '#/calendario'],
  [136, '🤝', 'Buoni e cattivi vicini in una pagina', 'Tutti gli abbinamenti ora stanno in una pagina sola: in Altro c\'è la voce "Buoni e cattivi vicini", e nella Guida la scheda "Vicini". Puoi scegliere un ortaggio e vedere solo i suoi.', '#/guida/vicini'],
  [135, '🔍', 'Cerca nel sito', 'In cima a Oggi, Lotto, Registra, Calendario e Altro c\'è la barra "Cerca nel sito": scrivi una parola e trovi pagine, ortaggi, lavori della guida, problemi e le tue colture.', '#/cerca'],
  [134, '📏', 'Distanze degli stacchi dal rubinetto', 'Nel piano del lotto le distanze degli stacchi ora partono tutte da dove sta il rubinetto. Con il rubinetto al muro si contano anche i 3 metri prima del lotto, e nella metà più lontana anche i 12,5 metri dell\'altra metà.', '#/lotto'],
  [133, '💧', 'Acqua che arriva a metà lotto', 'Nella configurazione del lotto, alla domanda sulla vena dell\'acqua, ora c\'è una terza scelta: "A metà, con due vene". Serve a chi mette il rubinetto con la centralina in mezzo al lotto: lo schema e le distanze degli stacchi partono da lì.', '#/lotto'],
  [132, '🫒', 'Sezione Oliveto più pulita', 'Nella sezione Oliveto ora c\'è solo quello che riguarda gli olivi: via dal calendario le voci di semine, aromi e metà invernale o estiva, e via dal menu Altro le voci dell\'orto.', '#/calendario'],
  [131, '🫒', 'Orto e Oliveto, due sezioni', 'Chi ha sia un orto sia un oliveto trova in alto due tasti, Orto e Oliveto: tocchi quello che vuoi guardare e Oggi, Lotto e Calendario mostrano solo quello.', '#/'],
  [130, '🌡️', 'Olivi giovani: i mesi seguono il clima del posto', 'Anche acqua, erba e rovi, e controllo dei legacci degli olivi giovani ora cadono nei mesi giusti per il clima di dove sta l\'oliveto, calcolati sugli ultimi 5 anni.', '#/calendario'],
  [129, '🫒', 'Calendario per gli olivi giovani', 'Per gli olivi appena piantati il calendario ora propone i lavori dei primi anni: protezione del tronco, acqua d\'estate, erba e rovi da ripassare, controllo dei legacci. Raccolta e mosca arrivano quando la pianta è cresciuta.', '#/calendario'],
  [128, '🫒', 'Olivi giovani', 'Nei dati dell\'oliveto puoi dire quanti anni hanno le piante: per quelle appena messe il sito dà i consigli giusti (acqua, tutori, gelo) invece di parlare di raccolta.', '#/popola'],
  [127, '📐', 'Lotti larghi 25 metri', 'I lotti ora sono larghi 25 metri invece di 20: metà invernale e metà estiva da 12 metri e mezzo. Il primo paletto è nell\'angolo delle due reti, a 2 metri dalla rete di fondo e a 3 da quella laterale. Piantina, quote e metri quadri sono aggiornati.', '#/'],
  [126, '📍', 'Dove siamo', 'In Altro c\'è la pagina Dove siamo: indirizzo, indicazioni e il tasto che apre Google Maps per arrivare. La vede solo chi ha un account autorizzato; chi visita senza account trova solo come scriverci.', '#/dove'],
  [125, '🧭', 'Come si usa il sito, e aggiornamenti da soli', 'In Altro c\'è la pagina Come si usa il sito: tutto quello che c\'è, in poche righe, con il tasto per andarci. E quando esce una versione nuova compare una riga in alto: la tocchi e il sito si aggiorna, senza cercare tasti.', '#/uso'],
  [124, '💶', 'Risparmiare nell\'orto', 'In Altro c\'è la pagina Risparmiare: dove si spende di più e come spendere meno, guardando anche quello che hai piantato. Nel bilancio vedi quanto pesa ogni voce di spesa, in percentuale, con un consiglio per ciascuna.', '#/risparmiare'],
  [123, '❓', 'Il tasto ? ti dice che versione hai', 'In alto a destra, accanto al tasto per aggiornare, c\'è un punto interrogativo: toccalo per sapere che versione hai su quell\'apparecchio e se è l\'ultima pubblicata.', '#/altro'],
  [122, '💻', 'Si vede meglio dal computer', 'Sul computer la pagina è più larga, le schede dell\'Amministrazione stanno tutte in vista senza barra da scorrere, la piantina è più grande e la pagina Altro è su due colonne.', '#/admin'],
  [121, '👣', 'Registro degli accessi', 'In Amministrazione c\'è la scheda Accessi: quante persone hanno aperto il sito o la prova da visitatore, e quando è entrato l\'ultima volta chi ha un account. Telefono e computer sono contati tutti e due, separati.', '#/admin?vista=accessi'],
  [119, '📖', 'Come si fa: dal lavoro alla guida', 'Nel calendario e nelle cose da fare, accanto a ogni lavoro c\'è il tasto Come si fa: apre la guida di quell\'ortaggio proprio nel punto giusto (tagli, legature, come si pianta, acqua, problemi).', '#/calendario'],
  [118, '🌱', 'Solo i tuoi lotti, proposte più giuste, guida più corta', 'Nel menu in alto scegli solo tra i lotti che coltivi tu (chi amministra accende la vista di tutto il terreno dalla pagina Amministrazione). Nel bilancio ci sono le voci Bolletta della corrente (per il pozzo) e IMU. Nella configurazione guidata prima ti chiedo come bagni: se bagni a mano, le domande sul tubo a goccia non compaiono. Quello che hai già piantato o messo in programma, in uno qualsiasi dei tuoi lotti, non ti viene più riproposto. La proposta segue il lotto che scegli in alto. E l\'invito a configurare compare solo per un lotto ancora vuoto.', '#/'],
  [116, '🏠', 'Oggi e Altro più ordinati', 'In Oggi trovi subito il meteo e le cose da fare, poi cosa piantare questa settimana; il Registro rapido è in fondo, in una riga che si apre. La pagina Altro è divisa in gruppi con un titolo, così le voci si trovano prima.', '#/'],
  [115, '⏰', 'Scegli a che ora ricevere l\'avviso', 'In Altro → Notifiche scegli l\'ora dell\'avviso con le cose da fare. Vale la tua ora locale: chi vive all\'estero lo riceve al suo mattino.', '#/notifiche'],
  [114, '📅', 'Periodi di semina e luna ricontrollati', 'Luna: aggiunte fava, mais, patata, rucola e asparago; lattuga e bietola ora in calante, basilico e cime di rapa in crescente; per carota e ravanello nessuna fase obbligata perché i calendari non sono d\'accordo. Mesi di semina e di raccolta: più larghi per bietola, carota, cetriolo, prezzemolo, ravanello, spinacio, radicchio, fagiolo e fava (anche a febbraio); raccolta più lunga per patata, zucchina, anguria e melone.', '#/adesso'],
  [112, '🌡️', 'Compost: il calore e le piante malate', 'Se il cumulo arriva tra 50 e 70 gradi per 5–6 giorni, il calore uccide malattie e semi di erbacce: in quel caso anche le piante malate possono andare nel compost. Trovi tutto in Compost, concimi e semi.', '#/terra?apri=compost'],
  [111, '🍂', 'Compost a strati: verde e marrone', 'In Compost, concimi e semi trovi il disegno degli strati: verde (roba fresca, azoto) e marrone (roba secca, carbonio), sempre alternati. Le quantità precise non contano: conta alternare e tenerlo umido ma non troppo. E come capire se è compost o è marcito.', '#/terra?apri=compost'],
  [109, '🔔', 'Appunti e correzioni: avviso a chi gestisce il sito', 'Quando chi coltiva scrive un appunto libero o una correzione, chi gestisce il sito lo trova segnalato in Oggi e può applicarlo da lì: cambiare i tempi o i dati di quell\'oliveto e segnarlo come recepito.', '#/correggi'],
  [108, '📥', 'Popola i dati del tuo oliveto', 'In Altro c\'è la voce Popola i dati: chi segue un oliveto scrive com\'è il terreno, l\'acqua, la varietà, i numeri di un\'analisi. Consigli e data di raccolta si adattano subito.', '#/popola'],
  [107, '📋', 'Oliveto in Molise: le indicazioni della Regione', 'Nella scheda dell\'oliveto, se il posto è in Molise, trovi le indicazioni del Servizio Fitosanitario regionale su mosca e rame e il collegamento ai comunicati dell\'anno.', '#/'],
  [106, '🏔️', 'L\'oliveto segue il clima del suo posto', 'Potatura, concime, rame, mosca e raccolta ora si calcolano dal clima vero del posto dove sta l\'oliveto (gelate e temperature degli ultimi cinque anni). E chi lo coltiva può cambiare i mesi da solo: il calendario si aggiorna subito.', '#/'],
  [104, '✍️', 'Ho sbagliato qualcosa? Correggimi', 'In Altro, e nella scheda dell\'oliveto, c\'è un tasto per scrivere cosa non torna: una data, un consiglio, un lavoro. Arriva a chi gestisce il sito, che lo usa per correggere. Nel calendario ora compaiono anche la raccolta delle piante che restano anni, come olivi e carciofi.', '#/correggi'],
  [103, '🫒', 'Un oliveto, anche lontano da Torvaianica', 'Da Altro puoi aggiungere un oliveto in un altro posto: indichi dove si trova (con la posizione del telefono o le coordinate di Google Maps) e il sito segue meteo, sole e vento di lì, e ti dice quando potare, trattare e raccogliere.', '#/posto/nuovo'],
  [102, '🫒', 'Tasto Aggiorna in alto, e arriva l\'olivo', 'In alto a destra in ogni pagina c\'è il tasto 🔄: scarica subito l\'ultima versione del sito. Tra le colture ora c\'è anche l\'olivo, con potatura, concime, rame e controllo della mosca.', '#/adesso/olivo'],
  [102, '💬', 'Il detto del mese', 'Nella pagina Oggi, sotto il meteo, trovi un proverbio contadino diverso ogni mese. Tutti e dodici stanno in "Cosa piantare adesso", toccando la riga della luna.', '#/'],
  [101, '⚡', 'Gli aggiornamenti arrivano subito', 'Prima, dopo una novità, il telefono poteva mostrare la versione vecchia ancora per una decina di minuti. Ora a ogni apertura controlla se il sito è cambiato.', '#/altro'],
  [100, '🔄', 'Numero di versione e tasto Aggiorna', 'In fondo alla pagina Altro vedi il numero di versione del sito. Se ti dico che c\'è una novità e non la vedi, tocca "Aggiorna adesso": scarica subito l\'ultima versione.', '#/altro'],
  [99, '🌱', 'La proposta della settimana si vede sempre', 'Il riquadro "Questa settimana" nella pagina Oggi ora c\'è anche quando non conviene piantare: ti dice cosa sarebbe di stagione e perché è meglio aspettare (pioggia, vento, freddo).', '#/'],
  [98, '🛠️', 'Prova da amministratore', 'Oltre alla prova da visitatore c\'è un secondo link che mostra il sito come lo vede chi gestisce un terreno, con lotti, persone e conti inventati. Serve per farlo vedere a chi vuole usarlo per il suo terreno.', '#/altro'],
  [97, '🧭', 'Come funziona, per chi arriva', 'Nella pagina di accesso e nella prova da visitatore c\'è una presentazione in otto passi che spiega cosa fa il sito, con esempi. Utile da mostrare a chi vuole un lotto.', '#/altro'],
  [96, '🌱', 'La proposta della settimana', 'Nella pagina Oggi trovi cosa si può piantare questa settimana nel tuo lotto, guardando periodo, meteo e luna. Con "Sì" finisce nel piano in un filare libero; con "No" non te lo ripropongo per quest\'anno.', '#/'],
  [95, '🌔', 'Luna: semina e trapianto ortaggio per ortaggio', 'La luna ora segue il calendario lunare di Ortoggi, distinto tra semina e trapianto per ogni ortaggio, e il piano sceglie le date guardando anche la fase giusta. In "Cosa piantare adesso" tocca la riga della luna per vedere cosa si semina e cosa si trapianta in questi giorni.', '#/adesso'],
  [94, '🌔', 'Quando piantare: meteo, temperature e luna', 'L\'avviso del mattino ora dice, per le colture del tuo piano, se il meteo è adatto o se conviene aspettare, e com\'è la luna. In "Cosa piantare adesso" trovi la fase di oggi. La luna è un\'usanza: decidono meteo e temperature.', '#/adesso'],
  [93, '🗺️', 'Compost e altro sulla piantina', 'Sulla piantina ora compaiono le cose messe a mano dall\'amministratore, come il cumulo del compost, nel punto dove stanno davvero.', '#/'],
  [92, '🍉', 'Angurie più larghe, legumi in piantina', 'Come indica Orto Mio: le angurie vogliono 2 metri tra le file, e per fagiolini, fagioli e piselli il sito propone per prima la piantina (il seme resta possibile). Piselli a seme rugoso: meglio a febbraio–marzo.', '#/adesso/pisello'],
  [90, '🔔', 'Avvisi del mattino anche a sito chiuso', 'Gli avvisi vengono preparati per tre settimane: arrivano ogni mattina anche se non apri il sito. Serve un aggiornamento del database, fatto una volta dall\'amministratore.', '#/notifiche'],
  [90, '📷', 'Diario con le foto', 'In Altro: scatti una foto del lotto, di un filare o di una coltura, con la data. Le ritrovi in ordine, con il giorno dalla semina, e vedi dopo quanti giorni è arrivato davvero il primo raccolto.', '#/diario'],
  [90, '🌼', 'Porro, scalogno e fiori utili', 'Due ortaggi nuovi, porro e scalogno. Nei buoni vicini trovi anche tagete e nasturzio: per chi servono, quanto è provato e come metterli.', '#/adesso/porro'],
  [89, '🍂', 'Compost, concimi e semi', 'Pagina nuova in Altro: crei il cumulo di compost e il sito ti ricorda di rivoltarlo e ti dice quando è pronto; calcola paglia e concime per i tuoi metri; segni le semine in semenzaio e vedi quando spuntano e quando trapiantare.', '#/terra'],
  [88, '🗂️', 'Una tendina alla volta', 'Quando apri una tendina, quella che era aperta nello stesso gruppo si chiude da sola: sul telefono la pagina resta corta.', '#/adesso?vista=aromi'],
  [87, '🌶️', 'Il peperoncino è un ortaggio a sé', 'Prima i peperoncini stavano sotto "Peperone". Ora "Peperoncino piccante" ha la sua scheda, le sue 39 varietà, la sua acqua (poca) e si sceglie da solo quando aggiungi una coltura.', '#/adesso/peperoncino'],
  [86, '🗂️', 'Altre tendine', 'Nel piano proposto il disegno con le quote e i buoni vicini si aprono con un tocco. In Amministrazione ogni persona è una riga: la tocchi per vedere email, lotto e pulsanti.', '#/lotto'],
  [85, '🗂️', 'Lotto più corto: filari a tendina', 'Nella pagina del lotto i filari vicini con la stessa coltura sono raccolti in una riga sola (per esempio "Filari 1–5 · Fava"): la tocchi per aprirli. I filari liberi stanno in un gruppo a parte.', '#/lotto'],
  [84, '📅', 'Calendario: date precise a tendina', 'Nel calendario ogni lavoro ha una tendina: toccandola vedi i giorni esatti, su quanti filari e cosa fare. Il file per il calendario del telefono crea un promemoria per ciascun giorno.', '#/calendario'],
  [83, '🫛', 'Fave: le misure della semina vera', 'Per le fave da seme il sito usa ora un seme ogni 20 cm a 4–5 cm di profondità, come fatto in campo, e il primo raccolto dopo circa 125 giorni come indica la scatola.', '#/adesso/fava'],
  [82, '📏', 'Le distanze le decidi tu', 'In "Cosa pianti", sotto ogni ortaggio scelto, puoi scrivere la distanza tra le piante e tra le file che usi tu (per esempio quelle della bustina): piano, numero di piante e disegno le seguono.', '#/lotto'],
  [81, '🗺️', 'Pozzo e cancello con le misure vere', 'Sulla piantina il cancello è lungo 10 metri e parte a 2,4 metri dal confine; il pozzo è attaccato alla casetta, lato muro, con il cemento che arriva a 3,8 metri.', '#/'],
  [80, '✋', 'Lotti da trascinare', 'Nella pagina Quote l\'amministratore può allungare, accorciare o spostare un lotto trascinandolo col dito o col mouse: area e misure dei paletti si ricalcolano da sole.', '#/admin?vista=quote'],
  [78, '🌰', 'Il piano parte da quello che hai', 'Quando scegli gli ortaggi puoi scrivere quanti semi o piantine hai già: il piano riempie solo i filari che bastano e ti dice se ne avanzano. Se lasci vuoto, decide il sito come prima.', '#/lotto'],
  [77, '🗺️', 'Piantina corretta', 'Sulla piantina il pozzo è ora dietro la casetta e il cancello sul lato del muro, come sono davvero.', '#/'],
  [76, '🌿', 'Aromatiche e peperoncini', 'Nuova sezione accanto a "Piantare ora": 55 erbe aromatiche e 39 peperoncini piccanti del catalogo Orto Mio, con acqua, cure e piccantezza. Le Erbe aromatiche si possono anche aggiungere al lotto.', '#/adesso?vista=aromi'],
  [75, '🏷️', 'Zucchine, zucche e pomodori da salsa', 'Altre varietà Orto Mio: zucchine, zucche, sedano, prezzemolo, datterini, pomodori nani da salsa e 39 peperoncini piccanti. Con l\'indicazione di quali resistono a virus, peronospora e mal bianco.', '#/adesso/zucchina'],
  [74, '🏷️', 'Altre varietà Orto Mio', 'Aggiunte cipolle, lattughe, cavolfiori, angurie, cetrioli, peperoni, fagiolini, fagioli e tanti altri pomodori dal catalogo Orto Mio.', '#/adesso/cipolla'],
  [73, '🏷️', 'Le varietà Orto Mio', 'Nella scheda di pomodori, peperoni, melanzane, meloni, angurie, cetrioli e aglio trovi le varietà del catalogo Orto Mio, con cosa le distingue e quando sono in vendita. Il nome lo ritrovi tra i suggerimenti quando aggiungi una coltura.', '#/adesso/pomodoro'],
  [72, '🎈', 'Area di prova', 'L\'amministratore può creare un pezzo di terra per fare prove, staccato dagli orti programmati, dalla parte del cancello. Funziona come un lotto normale.', '#/admin?vista=lotti'],
  [71, '⏱️', 'Tempi di raccolta tarati sulla nostra zona', 'Con le foto di un orto di Pomezia del 2024 ho accorciato i giorni al primo raccolto di melanzane, fagiolini, cetrioli e pomodorini: qui arrivano un po\' prima di quanto dicono le tabelle generali.', '#/adesso'],
  [70, '💾', 'Copia di sicurezza prima di cancellare', 'Quando l\'amministratore azzera un lotto o cancella un utente, il sito scarica prima da solo una copia di tutto l\'orto in un file.', '#/admin?vista=esporta'],
  [69, '🔒', 'Azzerare tutto: solo l\'amministratore', 'Per non perdere niente per sbaglio, il pulsante che azzera tutto il lotto (filari, colture e raccolti) ora lo vede solo l\'amministratore. Ognuno può sempre cancellare il proprio piano non ancora piantato e rifarlo.', '#/lotto'],
  [68, '📐', 'Il disegno con le quote resta nel piano', 'Dopo aver salvato, il disegno con le misure lo ritrovi in fondo alla pagina del piano, pronto da stampare. In più: fagiolini, fagioli e piselli hanno ora i consigli di Orto Mio anche per le piantine, e i colori si leggono meglio con lo schermo scuro.', '#/lotto'],
  [65, '🤝', 'Buoni e cattivi vicini', 'Nel piano e nella scheda di ogni ortaggio trovi chi sta bene accanto a chi (il basilico tra i pomodori, la cipolla vicino a carote e cavoli) e chi è meglio tenere lontano. È scritto anche se la cosa è provata o solo tradizione.', '#/adesso?vista=anno'],
  [63, '🕳️', 'Distanze dette in fori, e piano che si può rifare', 'I fori dei tubi sono fissi: il piano ora ti dice "ogni foro" oppure "un foro sì e uno no". Puoi scegliere se lasciare il filare libero accanto ad angurie e zucche o riempire tutto, e dalla pagina del lotto puoi cancellare il piano e rifarlo.', '#/lotto'],
  [58, '✅', 'Hai piantato? Lista delle cose da fare', 'Quando segni che hai seminato o piantato (da Registra o dallo schema del lotto), il calendario si riempie da solo e ti compare la lista delle cose da fare, ortaggio per ortaggio.', '#/piantato'],
  [53, '↔️', 'Piano con le distanze tra le file e disegno quotato', 'Quando ti fai preparare il piano, gli ortaggi che vogliono spazio (angurie, meloni, zucche, e i pomodori se i filari sono stretti) hanno un filare libero accanto. Nella proposta trovi anche il disegno con le misure in centimetri, da stampare.', '#/lotto'],
  [50, '⏱️', 'Giorni alla raccolta e pacciamatura', 'Nella scheda di ogni ortaggio trovi dopo quanti giorni si raccoglie. Piselli, broccoli e spinaci messi in primavera ora hanno tempi più corti. Nella sezione "Telo e pacciamatura" c\'è anche quale materiale naturale usare (paglia, foglie, compost).', '#/adesso?vista=anno'],
  [46, '🌿', 'Periodi e distanze secondo Orto Mio', 'Il calendario dei trapianti e le distanze tra le piante ora seguono le schede di Orto Mio. In ogni scheda di Piantare trovi anche quanta acqua dare e se serve il telo.', '#/adesso?vista=anno'],
  [43, '🌱', 'Cosa posso piantare adesso?', 'In Calendario → Piantare ora: ti dice subito cosa si può mettere in questi giorni (seme, piantina o innesto) guardando il periodo e il meteo. C\'è il calendario dell\'anno colorato per ortaggio: toccandone uno vedi come si mette, se serve il telo nero e quanta acqua dare.', '#/adesso'],
  [34, '🧺', 'Scegli gli ortaggi, il piano lo fa il sito', 'Metti la spunta su cosa vuoi piantare (anche il tipo, per esempio San Marzano o datterino) e il sito dispone tutto nei filari. Poi puoi cambiare a mano.', '#/lotto'],
  [34, '🗓️', 'Quando piantare, guardando il meteo', 'Nella pagina Oggi trovi cosa piantare nei prossimi giorni: ti avvisa una settimana prima e ti dice se conviene aspettare per freddo o pioggia.', '#/'],
  [34, '🌱', 'Ho seminato o piantato', 'In Registra segni cosa hai messo in campo e quando: da lì partono i promemoria di tagli, legature, acqua ramata e raccolta.', '#/piantato'],
  [34, '💧', 'Schema del lotto con la vena dell\'acqua', 'Lo schema è disegnato come lo vedi dal parcheggio, con la vena e la distanza di ogni stacco. Nella guida c\'è come montare l\'impianto a goccia.', '#/lotto'],
  [34, '📊', 'Raccolti con foto e grafici', 'Registri il peso (anche con la foto della bilancia) e vedi i grafici per mese, per prodotto e lo storico degli anni.', '#/raccolti'],
  [34, '📦', 'Cassette e prenotazioni', 'Decidi quanti chili rendere prenotabili: chi ha il link compone la sua cassetta fino al peso massimo che scegli tu.', '#/vendita'],
  [34, '🎪', 'Eventi', 'Fiere e incontri nei dintorni, con la locandina: puoi segnare se partecipi.', '#/eventi'],
  [35, '📐', 'Lotti su misura', 'Chi arriva chiede un lotto da 100, 200 o un\'altra misura. L\'amministratore approva e il lotto nasce nel primo spazio libero.', '#/'],
  [34, '🔔', 'Notifiche sul telefono', 'Avviso del mattino con le cose da fare e tasto "Ricordamelo" su ogni attività. Si attiva da Altro → Notifiche.', '#/notifiche'],
];
const NOVITA_ULTIMA = Math.max(...NOVITA.map((n) => n[0]));
const novitaLocale = () => { try { return Number(localStorage.getItem('orto-novita-vista') || 0); } catch { return 0; } };
const novitaAccount = () => Number((S.sessione && S.sessione.user && S.sessione.user.user_metadata && S.sessione.user.user_metadata.novita_vista) || 0);
const novitaVista = () => Math.max(novitaLocale(), novitaAccount());
function segnaNovitaVista(v) {
  try { localStorage.setItem('orto-novita-vista', String(v)); } catch { /* pazienza */ }
  if (S.sessione && S.sessione.user) { S.sessione.user.user_metadata = { ...(S.sessione.user.user_metadata || {}), novita_vista: v }; if (!db.demo && !S.offline) db.segnaNovita(v); }
}
function mostraNovita(tutte = false) {
  const visto = novitaVista(); const lista = NOVITA.filter((n) => tutte || n[0] > visto).sort((a, b) => b[0] - a[0]);
  if (!tutte && visto > novitaAccount()) segnaNovitaVista(visto); // allinea l'account a quello che questo telefono ha già visto
  if (!lista.length) return false;
  if (!tutte) segnaNovitaVista(NOVITA_ULTIMA);
  const d = document.createElement('div'); d.className = 'velo sopra';
  d.innerHTML = `<div class="card dialogo alto novita"><div class="riga-tit"><h2>✨ ${tutte ? 'Novità nel sito' : lista.length === 1 ? 'Una novità nel sito' : 'Novità nel sito'}</h2><button type="button" class="icona-btn piccolo" data-chiudi aria-label="Chiudi">✕</button></div>
    ${lista.map(([, ic, tit, testo, dove]) => `<button type="button" class="novita-voce" data-vai="${dove}"><span>${ic}</span><span><strong>${esc(tit)}</strong><small>${esc(testo)}</small></span></button>`).join('')}
    <button class="btn grande" data-chiudi>Ho capito</button>
    <p class="muted piccolo centro-testo">${tutte ? 'Qui trovi sempre l\'elenco completo.' : 'Compare una volta sola. L\'elenco completo è in Altro → Novità.'}</p></div>`;
  d.onclick = (e) => { const v = e.target.closest('[data-vai]');
    if (v) { d.remove(); return vai(v.dataset.vai); }
    if (e.target === d || e.target.closest('[data-chiudi]')) { d.remove(); setTimeout(tutte ? popupEventi : dopoNovita, 300); } };   // chiuse le novità, subito l'invito alle notifiche
  document.body.appendChild(d); return true;
}
// appena entrati: prima le novità (una volta per aggiornamento), poi gli eventi nuovi
function popupIngresso() {
  if (document.querySelector('.velo') || parametri().parti.length) return;
  if (!db.demo && mostraNovita()) return;
  dopoNovita();
}

// ---------- Eventi: locandine, avviso a tutti gli ortolani, "partecipo" ----------
const eventiProssimi = () => (S.dati && S.dati.eventi ? S.dati.eventi.filter((e) => e.data >= oggi()).sort((x, y) => x.data.localeCompare(y.data)) : []);
const eventiVisti = () => { try { return JSON.parse(localStorage.getItem('orto-eventi-visti') || '[]'); } catch { return []; } };
const segnaVisto = (id) => { try { localStorage.setItem('orto-eventi-visti', JSON.stringify([...new Set([...eventiVisti(), id])].slice(-200))); } catch { /* pazienza */ } };
const partecipo = (id) => S.dati.partecipanti.some((p) => p.evento_id === id && p.utente_id === S.sessione.user.id);
const quanti = (id) => S.dati.partecipanti.filter((p) => p.evento_id === id).length;
async function cambiaPartecipazione(ev) {
  const uid = S.sessione.user.id;
  if (partecipo(ev.id)) { if (await conErrore(() => db.lasciaEvento(ev.id, uid)) !== undefined) { S.dati.partecipanti = S.dati.partecipanti.filter((p) => !(p.evento_id === ev.id && p.utente_id === uid)); toast('Tolto: non partecipi più'); return true; } }
  else { const r = await conErrore(() => db.partecipa(ev.id)); if (r) { S.dati.partecipanti.push({ evento_id: ev.id, utente_id: uid }); toast('Segnato: partecipi ✓'); return true; } }
  return false;
}
async function caricaLocandine(dove) {
  for (const el of dove.querySelectorAll('[data-locandina]')) {
    const f = await db.locandina(Number(el.dataset.locandina)).catch(() => null);
    if (f) el.innerHTML = `<img src="${f}" alt="Locandina dell'evento" class="locandina">`; else el.remove();
  }
}
// il pop-up: compare una volta sola per ogni evento nuovo, quando si apre la pagina "Oggi"
function popupEventi() {
  if (!S.dati || !S.dati.eventiAttivi || document.querySelector('.velo') || parametri().parti.length) return;
  const visti = eventiVisti(); const ev = eventiProssimi().find((e) => !visti.includes(e.id)); if (!ev) return;
  segnaVisto(ev.id);
  const d = document.createElement('div'); d.className = 'velo sopra';
  const disegna = () => { d.innerHTML = `<div class="card dialogo alto"><div class="riga-tit"><h2>🎪 Nuovo evento</h2><button type="button" class="icona-btn piccolo" data-chiudi aria-label="Chiudi">✕</button></div>
    <div data-locandina="${ev.id}"></div>
    <h2>${esc(ev.titolo)}</h2><p><strong>${fData(ev.data)}${ev.ora ? ' · ore ' + esc(ev.ora) : ''}</strong>${ev.luogo ? '<br>📍 ' + esc(ev.luogo) : ''}</p>
    ${ev.descrizione ? `<p class="piccolo">${esc(ev.descrizione)}</p>` : ''}
    <button class="btn grande ${partecipo(ev.id) ? 'secondario' : ''}" data-part>${partecipo(ev.id) ? '✓ Partecipi (tocca per togliere)' : '🙋 Partecipo'}</button>
    <button class="btn secondario grande" data-tutti>Vedi tutti gli eventi</button></div>`; caricaLocandine(d); };
  disegna();
  d.onclick = async (e) => { if (e.target === d || e.target.closest('[data-chiudi]')) return d.remove();
    if (e.target.closest('[data-tutti]')) { d.remove(); return vai('#/eventi'); }
    if (e.target.closest('[data-part]') && await cambiaPartecipazione(ev)) disegna(); };
  document.body.appendChild(d);
}
async function viewEventi(sub) {
  if (!S.dati.eventiAttivi) return layout('Eventi', '<div class="card evidenza">Per usare gli eventi va eseguito una volta l\'aggiornamento del database (file <code>aggiornamento-eventi.sql</code>).</div>', { indietro: '#/altro', attivo: 'altro' });
  if (sub === 'nuovo' && isAdmin()) return viewFormEvento();
  const pross = eventiProssimi(); const passati = S.dati.eventi.filter((e) => e.data < oggi()).sort((x, y) => y.data.localeCompare(x.data));
  pross.forEach((e) => segnaVisto(e.id));
  const nomi = {};
  if (isAdmin()) { const ps = await db.profili().catch(() => []); ps.forEach((p) => { nomi[p.id] = p.nome || p.email; }); }
  const scheda = (e, vecchio) => `<div class="card evento">
      ${vecchio ? '' : `<div data-locandina="${e.id}"></div>`}
      <h2>${esc(e.titolo)}</h2>
      <p><strong>📅 ${fData(e.data)}${e.ora ? ' · ore ' + esc(e.ora) : ''}</strong>${e.luogo ? `<br>📍 ${esc(e.luogo)} <a class="link" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.luogo)}" target="_blank" rel="noopener">mappa</a>` : ''}</p>
      ${e.descrizione ? `<p>${esc(e.descrizione)}</p>` : ''}
      ${e.link && /^https?:\/\//i.test(e.link) ? `<p><a class="link" href="${esc(e.link)}" target="_blank" rel="noopener">Maggiori informazioni</a></p>` : ''}
      <p class="muted piccolo">🙋 ${quanti(e.id) === 0 ? 'Ancora nessuno ha detto che partecipa' : quanti(e.id) === 1 ? '1 ortolano partecipa' : `${quanti(e.id)} ortolani partecipano`}${isAdmin() && quanti(e.id) ? ': ' + esc(S.dati.partecipanti.filter((p) => p.evento_id === e.id).map((p) => nomi[p.utente_id] || '?').join(', ')) : ''}</p>
      ${vecchio ? '' : `<button class="btn grande ${partecipo(e.id) ? 'secondario' : ''}" data-part="${e.id}">${partecipo(e.id) ? '✓ Partecipi (tocca per togliere)' : '🙋 Partecipo'}</button>`}
      ${isAdmin() ? `<button class="btn secondario piccolo-btn" data-delev="${e.id}">Elimina evento</button>` : ''}</div>`;
  layout('Eventi', `
    ${isAdmin() ? '<button class="btn grande" data-go="#/eventi/nuovo">＋ Nuovo evento</button>' : ''}
    ${pross.length ? pross.map((e) => scheda(e)).join('') : `<div class="card vuoto">Nessun evento in programma.${isAdmin() ? ' Quando ne aggiungi uno, tutti gli ortolani lo vedono in un riquadro alla prossima apertura del sito.' : ''}</div>`}
    ${passati.length ? `<details class="card"><summary>Eventi passati (${passati.length})</summary>${passati.slice(0, 20).map((e) => scheda(e, true)).join('')}</details>` : ''}`, { indietro: '#/altro', attivo: 'altro' });
  caricaLocandine($app);
  $app.querySelectorAll('[data-part]').forEach((b) => (b.onclick = async () => { const ev = S.dati.eventi.find((x) => String(x.id) === b.dataset.part); if (await cambiaPartecipazione(ev)) render(); }));
  $app.querySelectorAll('[data-delev]').forEach((b) => (b.onclick = async () => {
    if (!(await chiedi('Eliminare questo evento? Sparisce per tutti e non si può annullare.', 'Sì, elimina'))) return;
    if (await conErrore(() => db.elimina('eventi', Number(b.dataset.delev))) !== undefined) { S.dati.eventi = S.dati.eventi.filter((x) => String(x.id) !== b.dataset.delev); toast('Eliminato'); render(); } }));
}
function viewFormEvento() {
  layout('Nuovo evento', `
    <form class="card" id="form">
      <label>Titolo<input id="eTitolo" required minlength="2" maxlength="120" placeholder="es. Fiera delle sementi"></label>
      <label>Data<input id="eData" type="date" required min="${oggi()}" value="${oggi()}"></label>
      <label>Ora <span class="muted piccolo">(facoltativa)</span><input id="eOra" maxlength="20" placeholder="es. 10:00"></label>
      <label>Dove <span class="muted piccolo">(facoltativo)</span><input id="eLuogo" maxlength="160" placeholder="es. Piazza del mercato, Pomezia"></label>
      <label>Descrizione <span class="muted piccolo">(facoltativa)</span><textarea id="eDesc" rows="4" maxlength="2000"></textarea></label>
      <label>Link per saperne di più <span class="muted piccolo">(facoltativo)</span><input id="eLink" type="url" maxlength="300" placeholder="https://…"></label>
      <div class="etichetta">Locandina <span class="muted piccolo">(facoltativa)</span></div>
      <label class="btn secondario grande foto-btn">🖼️ Scegli la locandina<input type="file" id="eFoto" accept="image/*" hidden></label>
      <div id="eAnteprima"></div>
      <p class="muted piccolo">Appena salvi, tutti gli ortolani autorizzati vedono l'evento in un riquadro alla prossima apertura del sito.</p>
      <button class="btn grande" type="submit">Pubblica l'evento</button>
    </form>`, { indietro: '#/eventi', attivo: 'altro' });
  let foto = null;
  document.getElementById('eFoto').onchange = async (e) => { const f = e.target.files && e.target.files[0]; if (!f) return;
    try { foto = await rimpicciolisci(f, 1200, 0.7); if (foto.length > 680000) foto = await rimpicciolisci(f, 900, 0.6); } catch { foto = null; return toast('Non riesco a leggere l\'immagine', 'errore'); }
    document.getElementById('eAnteprima').innerHTML = `<img src="${foto}" alt="Locandina" class="locandina">`; };
  document.getElementById('form').onsubmit = async (e) => { e.preventDefault(); e.submitter.disabled = true;
    const v = (id) => document.getElementById(id).value.trim() || null;
    const r = await conErrore(() => db.creaEvento({ titolo: v('eTitolo'), data: v('eData'), ora: v('eOra'), luogo: v('eLuogo'), descrizione: v('eDesc'), link: v('eLink'), locandina: foto }));
    if (r) { S.dati.eventi.push({ ...r, locandina: undefined }); segnaVisto(r.id); toast('Evento pubblicato ✓'); vai('#/eventi'); } else e.submitter.disabled = false; };
}

// ---------- Foto: rimpicciolire prima di salvare ----------
function rimpicciolisci(file, lato = 1000, qualita = 0.62) {
  return new Promise((ok, ko) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, lato / Math.max(img.width, img.height)); const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', qualita)); };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('foto')); };
    img.src = url;
  });
}

// ---------- Grafico a barre (una serie, un colore): verticale per i mesi, orizzontale per i prodotti ----------
function barreVerticali(dati, { unita = 'kg' } = {}) { // dati: [{ etichetta, valore, titolo }]
  const W = 320; const H = 170; const x0 = 30; const y0 = 140; const hMax = 112; const max = Math.max(1, ...dati.map((d) => d.valore));
  const passo = (W - x0 - 6) / dati.length; const larg = Math.min(18, passo - 4);
  const tacche = [0, max / 2, max];
  return `<svg viewBox="0 0 ${W} ${H}" class="grafico" role="img" aria-label="Grafico a barre">
    ${tacche.map((t) => `<line x1="${x0}" y1="${y0 - (t / max) * hMax}" x2="${W - 4}" y2="${y0 - (t / max) * hMax}" class="g-griglia"/><text x="${x0 - 4}" y="${y0 - (t / max) * hMax + 3}" class="g-asse dx">${kg(Math.round(t * 10) / 10)}</text>`).join('')}
    ${dati.map((d, i) => { const h = (d.valore / max) * hMax; const x = x0 + i * passo + (passo - larg) / 2;
      return `<g class="g-barra"><title>${esc(d.titolo || d.etichetta)}: ${kg(d.valore)} ${unita}</title>
        <rect x="${x - 2}" y="${y0 - hMax}" width="${larg + 4}" height="${hMax}" fill="transparent"/>
        ${d.valore > 0 ? `<path d="M${x} ${y0} V${y0 - h + Math.min(4, h)} Q${x} ${y0 - h} ${x + Math.min(4, larg / 2)} ${y0 - h} H${x + larg - Math.min(4, larg / 2)} Q${x + larg} ${y0 - h} ${x + larg} ${y0 - h + Math.min(4, h)} V${y0} Z" class="g-pieno"/>` : ''}
        ${d.valore === max && max > 0 ? `<text x="${x + larg / 2}" y="${y0 - h - 4}" class="g-valore">${kg(d.valore)}</text>` : ''}
        <text x="${x + larg / 2}" y="${y0 + 12}" class="g-asse">${esc(d.etichetta)}</text></g>`; }).join('')}
    <line x1="${x0}" y1="${y0}" x2="${W - 4}" y2="${y0}" class="g-base"/>
  </svg>`;
}
function barreOrizzontali(dati) { // dati: [{ etichetta, valore }], già ordinati
  const max = Math.max(1, ...dati.map((d) => d.valore));
  return `<div class="grafico-righe">${dati.map((d) => `<div class="gr-riga" title="${esc(d.etichetta)}: ${kg(d.valore)} kg">
    <span class="gr-nome">${d.icona || ''} ${esc(d.etichetta)}</span>
    <span class="gr-pista"><span class="gr-pieno" style="width:${Math.max(2, (d.valore / max) * 100)}%"></span></span>
    <span class="gr-valore">${kg(d.valore)} kg</span></div>`).join('')}</div>`;
}

// ---------- I miei raccolti: numeri, grafici, elenco ----------
function viewRaccolti(q) {
  const ids = new Set(lottiVisibili().map((l) => l.id));
  const col = (id) => S.dati.colture.find((c) => c.id === id);
  const elenco = S.dati.raccolti.filter((r) => ids.has(r.lotto_id));
  // righe per le analisi: l'archivio (tutti gli anni, resta anche se la coltura è stata tolta) più i raccolti non ancora archiviati
  const arch = (S.dati.storico || []).filter((r) => ids.has(r.lotto_id));
  const inArch = new Set(arch.map((r) => String(r.raccolto_id)));
  const tutti = arch.map((r) => ({ data: r.data, specie: r.specie, varieta: r.varieta || '', kg: Number(r.kg) }))
    .concat(elenco.filter((r) => !inArch.has(String(r.id))).map((r) => { const c = col(r.coltura_id); return { data: r.data, specie: c ? c.specie : '?', varieta: c ? (c.varieta || '').trim() : '', kg: Number(r.kg) }; }));
  const anni = [...new Set(tutti.map((r) => Number(r.data.slice(0, 4))).concat([Number(oggi().slice(0, 4))]))].sort((a, b) => b - a);
  const anno = Number(q.get('anno') || anni[0]);
  const racc = tutti.filter((r) => r.data.startsWith(String(anno)));
  const lista = elenco.filter((r) => r.data.startsWith(String(anno)));
  const arr = (n) => Math.round(n * 10) / 10;
  // confronto tra gli anni
  const perAnno = [...anni].reverse().map((a) => ({ etichetta: String(a), titolo: 'Anno ' + a, valore: arr(tutti.filter((r) => r.data.startsWith(String(a))).reduce((t, r) => t + r.kg, 0)) }));
  const tab = {}; tutti.forEach((r) => { const a = r.data.slice(0, 4); (tab[r.specie] = tab[r.specie] || {})[a] = (tab[r.specie][a] || 0) + r.kg; });
  const righeTab = Object.entries(tab).sort((x, y) => Object.values(y[1]).reduce((t, v) => t + v, 0) - Object.values(x[1]).reduce((t, v) => t + v, 0));
  const anniCon = anni.filter((a) => tutti.some((r) => r.data.startsWith(String(a))));
  const totale = racc.reduce((t, r) => t + Number(r.kg), 0);
  const MESI_C = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  const perMese = MESI_C.map((m, i) => ({ etichetta: m, titolo: R.MESI[i] + ' ' + anno, valore: Math.round(racc.filter((r) => Number(r.data.slice(5, 7)) === i + 1).reduce((t, r) => t + Number(r.kg), 0) * 10) / 10 }));
  const perProd = {};
  racc.forEach((r) => { perProd[r.specie] = (perProd[r.specie] || 0) + r.kg; });
  const prodotti = Object.entries(perProd).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ etichetta: R.infoColtura(k).nome, icona: R.infoColtura(k).icona, valore: Math.round(v * 10) / 10 }));
  const perVar = {};
  racc.forEach((r) => { if (!r.varieta) return; const k = `${R.infoColtura(r.specie).nome} ${r.varieta}`; perVar[k] = (perVar[k] || 0) + r.kg; });
  const varieta = Object.entries(perVar).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const giorni = new Set(racc.map((r) => r.data)).size;
  layout('I miei raccolti', `
    <div class="mesi">${anni.map((a) => `<button class="${a === anno ? 'on' : ''}" data-go="#/raccolti?anno=${a}">${a}</button>`).join('')}</div>
    <div class="numeri">
      <div class="card"><small>Raccolto nel ${anno}</small><strong>${kg(Math.round(totale * 10) / 10)} kg</strong></div>
      <div class="card"><small>Giorni di raccolta</small><strong>${giorni}</strong></div>
      <div class="card"><small>Prodotto più raccolto</small><strong>${prodotti[0] ? `${prodotti[0].icona} ${esc(prodotti[0].etichetta)}` : '–'}</strong></div>
    </div>
    ${racc.length ? `
      <div class="card"><h2>Chili raccolti per mese</h2>${barreVerticali(perMese)}<p class="muted piccolo">Tocca una barra per vedere il valore del mese.</p></div>
      <div class="card"><h2>Chili per prodotto</h2>${barreOrizzontali(prodotti.map((x) => ({ ...x, etichetta: String(x.etichetta).split(/ \(| \//)[0] })))}
        ${varieta.length ? `<details><summary>Per varietà</summary>${barreOrizzontali(varieta.map(([k, v]) => ({ etichetta: k, valore: Math.round(v * 10) / 10 })))}</details>` : ''}</div>
      ${lista.length ? `<h2 class="sez">Tutte le raccolte del ${anno}</h2>
      <div class="card lista">${lista.slice(0, 80).map((r) => { const c = col(r.coltura_id); const foto = S.dati.conFoto.includes(r.id);
        return `<div class="att"><span class="att-ic">${c ? R.infoColtura(c.specie).icona : '🧺'}</span><div class="largo2"><strong>${kg(r.kg)} kg</strong> · ${c ? etichetta(c) : 'coltura rimossa'}
          <div class="muted piccolo">${fData(r.data)}${r.note ? ' · ' + esc(r.note) : ''}</div></div>
          ${foto ? `<button type="button" class="icona-btn piccolo" data-foto="${r.id}" aria-label="Vedi la foto della bilancia">📷</button>` : ''}
          <button type="button" class="icona-btn piccolo" data-via="${r.id}" aria-label="Elimina">🗑️</button></div>`; }).join('')}</div>` : ''}
      ${lista.length > 80 ? `<p class="muted piccolo">Sono mostrate le ultime 80 raccolte su ${lista.length}.</p>` : ''}`
      : `<div class="card vuoto">Nel ${anno} non hai ancora registrato raccolti.</div>`}
    ${tutti.length ? `<h2 class="sez">Storico: tutti gli anni</h2>
      <div class="card"><h2>Chili raccolti per anno</h2>
        ${anniCon.length > 1 ? barreVerticali(perAnno) : `<p class="muted">Per ora c'è un solo anno (${anniCon[0]}): dal prossimo qui vedrai il confronto. Ogni raccolto entra da solo nell'archivio e ci resta, anche se poi togli la coltura dal filare.</p>`}
        <div class="scorri"><table class="tab-storico"><thead><tr><th>Prodotto</th>${anniCon.map((a) => `<th>${a}</th>`).join('')}</tr></thead>
          <tbody>${righeTab.map(([sp, v]) => `<tr><td>${R.infoColtura(sp).icona || ''} ${esc(R.infoColtura(sp).nome)}</td>${anniCon.map((a) => `<td>${v[a] ? kg(arr(v[a])) : '–'}</td>`).join('')}</tr>`).join('')}
          <tr class="tot"><td>Totale kg</td>${anniCon.map((a) => `<td>${kg(arr(tutti.filter((r) => r.data.startsWith(String(a))).reduce((t, r) => t + r.kg, 0)))}</td>`).join('')}</tr></tbody></table></div>
        <button class="btn secondario grande" id="csvStorico">⬇️ Scarica lo storico (si apre con Excel)</button></div>` : ''}
    <button class="btn grande raccolto" data-go="#/raccolto">🧺 Registra un raccolto</button>
    <button class="btn secondario grande" data-go="#/cassette">📦 Prepara una cassetta</button>`, { indietro: '#/altro', attivo: 'altro' });
  const csv = document.getElementById('csvStorico');
  if (csv) csv.onclick = () => {
    const t = (x) => `"${String(x ?? '').replace(/"/g, '""')}"`;
    const righe = [['Data', 'Anno', 'Mese', 'Prodotto', 'Varietà', 'Kg'].join(';')].concat([...tutti].sort((x, y) => x.data.localeCompare(y.data))
      .map((r) => [r.data, r.data.slice(0, 4), Number(r.data.slice(5, 7)), t(R.infoColtura(r.specie).nome), t(r.varieta), String(r.kg).replace('.', ',')].join(';')));
    const u = URL.createObjectURL(new Blob(['\ufeff' + righe.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const l = document.createElement('a'); l.href = u; l.download = `storico-raccolti-${oggi()}.csv`; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
  };
  document.querySelectorAll('[data-foto]').forEach((b) => (b.onclick = async () => {
    const f = await conErrore(() => db.fotoRaccolto(Number(b.dataset.foto))); if (!f) return;
    const d = document.createElement('div'); d.className = 'velo sopra';
    d.innerHTML = `<div class="card dialogo alto"><div class="riga-tit"><h2>📷 Foto della bilancia</h2><button type="button" class="icona-btn piccolo" data-chiudi aria-label="Chiudi">✕</button></div><img src="${f}" alt="Foto della bilancia" class="foto-bilancia"></div>`;
    d.onclick = (e) => { if (e.target === d || e.target.closest('[data-chiudi]')) d.remove(); }; document.body.appendChild(d);
  }));
  document.querySelectorAll('[data-via]').forEach((b) => (b.onclick = async () => {
    if (!(await chiedi('Eliminare questa raccolta? Non si può annullare.', 'Sì, elimina'))) return;
    if (await conErrore(() => db.elimina('raccolti', Number(b.dataset.via))) !== undefined) { S.dati.raccolti = S.dati.raccolti.filter((r) => String(r.id) !== b.dataset.via); S.dati.storico = (S.dati.storico || []).filter((r) => String(r.raccolto_id) !== b.dataset.via); toast('Eliminata'); render(); }
  }));
}

// ---------- Cassette: più prodotti, con il peso da mettere di ognuno ----------
const STATI_CASSETTA = { da_preparare: '📝 Da preparare', pronta: '✅ Pronta', consegnata: '🚚 Consegnata' };
const pesoCassetta = (c) => Math.round((c.voci || []).reduce((t, v) => t + (Number(v.kg) || 0), 0) * 100) / 100;
function viewCassette() {
  const ids = new Set(lottiVisibili().map((l) => l.id));
  const cs = (S.dati.cassette || []).filter((c) => ids.has(c.lotto_id));
  if (!S.dati.cassetteAttive) return layout('Cassette', '<div class="card evidenza">Per usare le cassette va eseguito una volta l\'aggiornamento del database (file <code>aggiornamento-raccolti-cassette.sql</code>).</div>', { indietro: '#/altro', attivo: 'altro' });
  const scheda = (c) => `<div class="card cassetta">
      <div class="riga-tit"><strong>📦 ${esc(c.nome)}</strong><span class="pill ${c.stato === 'da_preparare' ? 'gialla' : ''}">${STATI_CASSETTA[c.stato] || ''}</span></div>
      <div class="muted piccolo">${fData(c.data)}${c.per_chi ? ' · per ' + esc(c.per_chi) : ''} · <strong>${kg(pesoCassetta(c))} kg</strong>${c.prezzo != null ? ` · ${kg(c.prezzo)} €` : ''}</div>
      <ul class="voci-cassetta">${(c.voci || []).map((v) => `<li class="${v.messo ? 'fatto' : ''}">${v.messo ? '☑' : '☐'} ${esc(v.nome)} <strong>${kg(v.kg)} kg</strong></li>`).join('')}</ul>
      <div class="riga-btn"><button class="btn piccolo-btn" data-go="#/cassetta/${c.id}">Apri</button><button class="btn secondario piccolo-btn" data-go="#/cassetta/nuova?da=${c.id}">Usa come modello</button></div></div>`;
  const aperte = cs.filter((c) => c.stato !== 'consegnata'); const fatte = cs.filter((c) => c.stato === 'consegnata');
  layout('Cassette', `
    <button class="btn grande" data-go="#/cassetta/nuova">＋ Nuova cassetta</button>
    ${cs.length ? '' : '<div class="card vuoto">Nessuna cassetta. Una cassetta è un elenco di prodotti con il peso da mettere di ognuno: ti serve per prepararla e per sapere quanto pesa in tutto.</div>'}
    ${aperte.map(scheda).join('')}
    ${fatte.length ? `<details class="card"><summary>Cassette consegnate (${fatte.length})</summary>${fatte.slice(0, 30).map(scheda).join('')}</details>` : ''}`, { indietro: '#/altro', attivo: 'altro' });
}
function viewFormCassetta(id, q) {
  const esistente = id ? (S.dati.cassette || []).find((c) => String(c.id) === String(id)) : null;
  const modello = !id && q.get('da') ? (S.dati.cassette || []).find((c) => String(c.id) === q.get('da')) : null;
  const lotti = lottiVisibili(); if (!lotti.length) return layout('Cassetta', '<div class="card vuoto">Nessun lotto assegnato.</div>', { indietro: '#/cassette', attivo: 'altro' });
  let lotto = esistente ? S.lotti.find((l) => l.id === esistente.lotto_id) || lotti[0] : lotti[0];
  let voci = (esistente || modello) ? (esistente || modello).voci.map((v) => ({ ...v, messo: esistente ? !!v.messo : false })) : [];
  const nomeCol = (c) => `${R.infoColtura(c.specie).nome}${c.varieta ? ' ' + c.varieta : ''}`;
  // prodotti suggeriti: prima quelli che hai in campo, poi tutto il catalogo
  const inCampo = [...new Set(S.dati.colture.filter((c) => c.lotto_id === lotto.id && c.stato === 'attiva').map(nomeCol))];
  const suggeriti = [...new Set([...inCampo, ...Object.values(R.COLTURE).map((x) => x.nome)])];
  // quanto ne hai raccolto negli ultimi tre giorni (per sapere cosa c'è da mettere)
  const daPoco = {}; const limite = R.aggiungiGiorni(oggi(), -3);
  S.dati.raccolti.filter((r) => r.lotto_id === lotto.id && r.data >= limite).forEach((r) => { const c = S.dati.colture.find((x) => x.id === r.coltura_id); if (c) daPoco[nomeCol(c)] = (daPoco[nomeCol(c)] || 0) + Number(r.kg); });
  layout(esistente ? 'Cassetta' : 'Nuova cassetta', `
    <form class="card" id="form">
      <label>Nome<input id="nome" required value="${esc(esistente?.nome || (modello ? modello.nome : 'Cassetta del ' + fData(oggi()).replace(/ \d{4}$/, '')))}"></label>
      <label>Per chi <span class="muted piccolo">(facoltativo)</span><input id="perChi" value="${esc(esistente?.per_chi || '')}" placeholder="es. Maria, mercato del sabato"></label>
      <label>Data<input id="dataC" type="date" value="${esc(esistente?.data || oggi())}"></label>
      <div class="etichetta">Prodotti e peso da mettere</div>
      <div id="voci"></div>
      <datalist id="prodotti">${suggeriti.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
      <div class="riga-btn"><button type="button" class="btn secondario piccolo-btn" id="piuVoce">＋ Aggiungi prodotto</button>
        ${Object.keys(daPoco).length ? '<button type="button" class="btn secondario piccolo-btn" id="daRaccolto">🧺 Metti i raccolti degli ultimi 3 giorni</button>' : ''}</div>
      <div class="totale-cassetta" id="totale"></div>
      <label>Prezzo della cassetta (€) <span class="muted piccolo">(facoltativo)</span><input id="prezzo" type="number" inputmode="decimal" step="0.5" min="0" value="${esistente?.prezzo ?? (modello?.prezzo ?? '')}"></label>
      <div class="etichetta">A che punto è</div>
      <div class="scelte" data-gruppo="statoC">${Object.entries(STATI_CASSETTA).map(([k, t]) => `<button type="button" data-val="${k}" class="${(esistente?.stato || 'da_preparare') === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <label>Note <span class="muted piccolo">(facoltative)</span><input id="noteC" value="${esc(esistente?.note || '')}"></label>
      <button class="btn grande" type="submit">Salva la cassetta</button>
      ${esistente ? '<button type="button" class="btn pericolo" id="delC">Elimina cassetta</button>' : ''}
    </form>`, { indietro: '#/cassette', attivo: 'altro' });
  const box = document.getElementById('voci');
  const disegnaVoci = () => {
    box.innerHTML = voci.length ? voci.map((v, i) => `<div class="voce-riga">
        <label class="check"><input type="checkbox" data-messo="${i}" ${v.messo ? 'checked' : ''} aria-label="Messo nella cassetta"></label>
        <input data-nome="${i}" list="prodotti" value="${esc(v.nome || '')}" placeholder="Prodotto" aria-label="Prodotto">
        <input data-kg="${i}" type="number" inputmode="decimal" step="0.01" min="0" value="${v.kg ?? ''}" placeholder="kg" aria-label="Chili">
        <button type="button" class="icona-btn piccolo" data-togli="${i}" aria-label="Togli">✕</button>
        ${daPoco[v.nome] ? `<small class="muted">raccolti negli ultimi 3 giorni: ${kg(Math.round(daPoco[v.nome] * 10) / 10)} kg</small>` : ''}</div>`).join('')
      : '<p class="muted piccolo">Aggiungi il primo prodotto: scrivi il nome (o sceglilo dall\'elenco) e i chili da mettere.</p>';
    box.querySelectorAll('[data-nome]').forEach((x) => (x.oninput = () => { voci[x.dataset.nome].nome = x.value; }));
    box.querySelectorAll('[data-nome]').forEach((x) => (x.onchange = () => { voci[x.dataset.nome].nome = x.value.trim(); disegnaVoci(); }));
    box.querySelectorAll('[data-kg]').forEach((x) => (x.oninput = () => { voci[x.dataset.kg].kg = x.value === '' ? null : Number(String(x.value).replace(',', '.')); totale(); }));
    box.querySelectorAll('[data-messo]').forEach((x) => (x.onchange = () => { voci[x.dataset.messo].messo = x.checked; totale(); }));
    box.querySelectorAll('[data-togli]').forEach((x) => (x.onclick = () => { voci.splice(Number(x.dataset.togli), 1); disegnaVoci(); }));
    totale();
  };
  const totale = () => {
    const p = pesoCassetta({ voci }); const messi = voci.filter((v) => v.messo).length; const prezzo = Number(document.getElementById('prezzo').value);
    document.getElementById('totale').innerHTML = voci.length ? `<strong>Peso totale: ${kg(p)} kg</strong> · ${messi} di ${voci.length} prodotti già messi${prezzo > 0 && p > 0 ? ` · ${kg(Math.round((prezzo / p) * 100) / 100)} € al kg` : ''}` : '';
  };
  disegnaVoci();
  document.getElementById('prezzo').oninput = totale;
  document.getElementById('piuVoce').onclick = () => { voci.push({ nome: '', kg: 1, messo: false }); disegnaVoci(); const ult = box.querySelectorAll('[data-nome]'); ult[ult.length - 1].focus(); };
  const dr = document.getElementById('daRaccolto');
  if (dr) dr.onclick = () => { Object.entries(daPoco).forEach(([nome, k]) => { if (!voci.some((v) => v.nome === nome)) voci.push({ nome, kg: Math.round(k * 10) / 10, messo: false }); }); disegnaVoci(); };
  attivaScelte();
  document.getElementById('form').onsubmit = async (e) => {
    e.preventDefault();
    const pulite = voci.filter((v) => (v.nome || '').trim() && Number(v.kg) > 0).map((v) => { const sp = Object.entries(R.COLTURE).find(([, x]) => v.nome.toLowerCase().startsWith(x.nome.toLowerCase()));
      return { specie: sp ? sp[0] : null, nome: v.nome.trim(), kg: Number(v.kg), messo: !!v.messo }; });
    if (!pulite.length) return toast('Aggiungi almeno un prodotto con il suo peso', 'errore');
    const pr = document.getElementById('prezzo').value;
    const riga = { lotto_id: lotto.id, nome: document.getElementById('nome').value.trim(), per_chi: document.getElementById('perChi').value.trim() || null, data: document.getElementById('dataC').value || oggi(),
      prezzo: pr === '' ? null : Number(pr), stato: valoreScelta('statoC') || 'da_preparare', voci: pulite, note: document.getElementById('noteC').value.trim() || null };
    e.submitter.disabled = true;
    const r = await conErrore(() => (esistente ? db.aggiorna('cassette', esistente.id, riga) : db.inserisci('cassette', riga)));
    if (r) { S.dati.cassette = [r, ...(S.dati.cassette || []).filter((c) => c.id !== r.id)]; toast('Cassetta salvata ✓'); vai('#/cassette'); } else e.submitter.disabled = false;
  };
  const del = document.getElementById('delC');
  if (del) del.onclick = async () => {
    if (!(await chiedi(`Eliminare "${esistente.nome}"?`, 'Sì, elimina'))) return;
    if (await conErrore(() => db.elimina('cassette', esistente.id)) !== undefined) { S.dati.cassette = S.dati.cassette.filter((c) => c.id !== esistente.id); toast('Eliminata'); vai('#/cassette'); }
  };
}

// ---------- Guida: piantare, sostenere, legare, tagliare ----------
function schedaTecnica(v, nota) {
  return `<details class="card tecnica" id="tec-${esc(v.id)}"><summary>${esc(v.nome)}</summary>
    ${nota ? `<p class="consiglio">${esc(nota)}</p>` : ''}
    ${v.disegno ? G.DISEGNI[v.disegno] : ''}
    ${(v.foto || []).map(([f, t]) => `<figure class="foto-guida"><img src="img/${f}" alt="${esc(t)}" loading="lazy"><figcaption>${esc(t)}</figcaption></figure>`).join('')}
    <p>${esc(v.cosa)}</p>
    ${v.adatto ? `<p class="piccolo"><strong>Adatto a:</strong> ${esc(v.adatto)}</p>` : ''}
    ${v.come ? `<ol>${v.come.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
    ${v.pro ? `<p class="piccolo">👍 ${esc(v.pro)}</p>` : ''}
    ${v.contro ? `<p class="piccolo">👎 ${esc(v.contro)}</p>` : ''}
    <p><a class="btn secondario piccolo-btn" href="${linkVideo(v.video || v.nome.split(' (')[0] + ' orto')}" target="_blank" rel="noopener">▶️ Guarda un video su YouTube</a></p></details>`;
}
function schedaTipo(t, aperta = false, specie = '') {
  return `<details class="card tecnica" ${aperta ? 'open' : ''}><summary>${esc(t.nome)}</summary>
    <p class="muted piccolo">Per esempio: ${esc(t.esempi.join(', '))}.</p>
    <ul class="elenco">${t.cambia.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    ${specie ? `<p class="piccolo"><strong>Acqua:</strong> ${V.ETICHETTA_ACQUA[V.acquaDelTipo(specie, t).livello]}. ${esc(V.acquaDelTipo(specie, t).nota)}</p>` : ''}
    ${t.dist ? `<p class="piccolo"><strong>Distanza sulla fila:</strong> ${t.dist >= 100 ? String(t.dist / 100).replace('.', ',') + ' m' : t.dist + ' cm'}</p>` : ''}</details>`;
}
function schedaProblema(p) {
  return `<details class="card tecnica problema" id="prob-${esc(p.id)}"><summary>${esc(p.nome)}</summary>
    ${P.DISEGNI_P[p.disegno] || ''}
    <p><strong>Come si riconosce.</strong> ${esc(p.segni)}</p>
    <p class="piccolo"><a class="btn secondario piccolo-btn" href="${P.linkFoto(p)}" target="_blank" rel="noopener">🔎 Vedi foto vere</a>
      <a class="btn secondario piccolo-btn" href="${linkVideo(p.foto + ' rimedi')}" target="_blank" rel="noopener">▶️ Video</a></p>
    <h3>Perché succede</h3><ul class="elenco">${p.cause.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <h3>Cosa fare</h3><ul class="elenco">${p.fare.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <h3>Per evitarlo</h3><ul class="elenco">${p.prevenire.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <p class="piccolo muted">Colpisce: ${p.colture.map((k) => esc(R.COLTURE[k]?.nome || k)).join(', ')}.</p></details>`;
}
const NOTA_PRODOTTI = '<p class="muted piccolo">I disegni servono a orientarsi: confronta sempre con le foto vere. Per i trattamenti usa solo prodotti ammessi per l\'orto di casa e segui dosi e tempi dell\'etichetta. Se hai un dubbio, porta una foglia a un vivaio o a un consorzio agrario.</p>';

// Da un lavoro (potatura, legatura…) alla parte giusta della guida di quell'ortaggio
const SEZIONE_GUIDA = { potatura: 'taglio', legatura: 'legatura', impianto: 'impianto', irrigazione: 'acqua', rame: 'problemi', trattamento: 'problemi', raccolta: 'attenzione' };
function tastiComeSiFa(tipo, specie) {
  const ss = [...new Set(specie || [])].filter((k) => G.GUIDA[k] && R.COLTURE[k]); if (!ss.length) return '';
  const sez = SEZIONE_GUIDA[tipo];
  // un rigo solo, con un link per coltura: prima erano fino a quattro tasti grandi sotto ogni lavoro
  return `<div class="come-si-fa">📖 Come si fa: ${ss.slice(0, 4).map((k) => `<button type="button" class="link" data-go="#/guida/${k}${sez ? '?apri=' + sez : ''}">${esc(R.COLTURE[k].nome.split(/ \(| \//)[0].toLowerCase())}</button>`).join(' · ')}</div>`;
}
function viewGuida(cosa, q) {
  const schede = (att) => `<div class="schede cinque">
    <button class="${att === 'ortaggi' ? 'on' : ''}" data-go="#/guida">Ortaggi</button>
    <button class="${att === 'tecniche' ? 'on' : ''}" data-go="#/guida/tecniche">Tecniche</button>
    <button class="${att === 'problemi' ? 'on' : ''}" data-go="#/guida/problemi">Problemi</button>
    <button class="${att === 'parole' ? 'on' : ''}" data-go="#/guida/parole">Parole</button>
    <button class="${att === 'vicini' ? 'on' : ''}" data-go="#/guida/vicini">Vicini</button></div>`;
  const chiedi2 = `<div class="card"><h2>🙋 Non ti è chiaro qualcosa?</h2><p>Certe cose si capiscono meglio viste dal vero: chiedi pure, anche con una foto.</p>
    <a class="btn secondario grande" href="mailto:${esc(CONFIG.emailContatto)}?subject=${encodeURIComponent('Una domanda sull\'orto')}">✉️ Chiedi un consiglio</a></div>`;

  if (cosa === 'vicini') {
    // tutti gli abbinamenti in una pagina sola: prima erano solo dentro la scheda di ogni ortaggio
    const filtro = (q && q.get('coltura')) || '';
    const nome = (k) => R.infoColtura(k).nome.split(/ \(| \//)[0]; const nomi = (l) => l.map((k) => nome(k).toLowerCase()).join(', ');
    const regole = R.VICINATO.filter((r) => !filtro || r.a.includes(filtro) || r.b.includes(filtro));
    const riga = (r) => `<div class="vic ${r.tipo === 'evita' ? 'attento' : 'bene'}">${r.tipo === 'evita' ? '⚠️' : '✅'} <strong>${esc(nomi(r.a))}</strong> ${r.tipo === 'evita' ? 'lontano da' : 'con'} <strong>${esc(nomi(r.b))}</strong> <span class="pill">${R.ETICHETTA_VICINATO[r.livello]}</span><div class="piccolo">${esc(r.testo)}</div></div>`;
    const buone = regole.filter((r) => r.tipo === 'buona'); const evita = regole.filter((r) => r.tipo === 'evita'); const fiori = filtro ? R.fioriPer(filtro) : R.FIORI_UTILI;
    const specie = [...new Set([...R.VICINATO.flatMap((r) => [...r.a, ...r.b]), ...R.FIORI_UTILI.flatMap((f) => f.con)])].sort((x, y) => nome(x).localeCompare(nome(y), 'it'));
    layout('Guida', `${schede('vicini')}
      <label>Che cosa vuoi piantare?
        <select id="filtroVicini"><option value="">Tutti gli ortaggi</option>
          ${specie.map((k) => `<option value="${k}" ${k === filtro ? 'selected' : ''}>${R.infoColtura(k).icona || ''} ${esc(nome(k))}</option>`).join('')}</select></label>
      <p class="muted piccolo">Chi sta bene accanto a chi, e chi è meglio tenere lontano.</p>
      ${buone.length ? `<h2 class="sez">✅ Stanno bene vicini</h2><div class="card">${buone.map(riga).join('')}</div>` : ''}
      ${evita.length ? `<h2 class="sez">⚠️ Meglio lontani</h2><div class="card">${evita.map(riga).join('')}</div>` : ''}
      ${fiori.length ? `<h2 class="sez">🌼 Fiori utili</h2><div class="card">${fiori.map((f) => rigaFiore(f)).join('')}</div>` : ''}
      ${!buone.length && !evita.length && !fiori.length ? '<div class="card vuoto">Per questo ortaggio non ho abbinamenti da segnalare.</div>' : ''}
      <p class="muted piccolo">Dove è scritto "tradizione" è un abbinamento tramandato dagli ortolani, senza prove solide: provalo, ma non aspettarti miracoli. Gli stessi abbinamenti li trovi nella scheda di ogni ortaggio e nel piano del lotto.</p>`,
    { indietro: '#/altro', attivo: 'altro' });
    document.getElementById('filtroVicini').onchange = (e) => vai(`#/guida/vicini${e.target.value ? '?coltura=' + e.target.value : ''}`);
    return;
  }

  if (cosa === 'parole') {
    layout('Guida', `${schede('parole')}
      <p class="muted piccolo">Le parole dell'orto spiegate semplici. Tocca "video" per vedere come si fa.</p>
      ${PAROLE.slice().sort((x, y) => x.parola.localeCompare(y.parola, 'it')).map((p) => `<details class="card tecnica" id="${idVoce('par', p.parola)}"><summary>${esc(p.parola)} <span class="muted piccolo">= ${esc(p.semplice)}</span></summary>
        <p>${esc(p.spiega)}</p><p><a class="btn secondario piccolo-btn" href="${linkVideoParola(p)}" target="_blank" rel="noopener">▶️ Guarda un video su YouTube</a></p></details>`).join('')}
      ${chiedi2}`, { indietro: '#/altro', attivo: 'altro' });
    return apriVoceGuida(q);
  }

  if (cosa === 'problemi') {
    const filtro = (q && q.get('coltura')) || '';
    const lista = filtro ? P.problemiDi(filtro) : P.PROBLEMI;
    const tipi = Object.entries(P.TIPI_PROBLEMI).sort((x, y) => x[1].ordine - y[1].ordine);
    layout('Guida', `${schede('problemi')}
      <label>Che cosa hai piantato?
        <select id="filtroProblemi"><option value="">Tutte le colture</option>
          ${Object.entries(R.COLTURE).filter(([k]) => P.problemiDi(k).length).map(([k, x]) => `<option value="${k}" ${k === filtro ? 'selected' : ''}>${x.icona} ${esc(x.nome)}</option>`).join('')}</select></label>
      <p class="muted piccolo">Tocca un problema per vedere come riconoscerlo, perché succede e cosa fare.</p>
      ${tipi.map(([k, t]) => { const ps = lista.filter((x) => x.tipo === k); return ps.length ? `<h2 class="sez">${t.nome}</h2>${ps.map(schedaProblema).join('')}` : ''; }).join('')}
      ${NOTA_PRODOTTI}`, { indietro: '#/altro', attivo: 'altro' });
    document.getElementById('filtroProblemi').onchange = (e) => vai(`#/guida/problemi${e.target.value ? '?coltura=' + e.target.value : ''}`);
    return apriVoceGuida(q);
  }

  if (cosa === 'tecniche') {
    layout('Guida', `${schede('tecniche')}
      <p class="muted piccolo">Tocca una voce per aprirla.</p>
      ${G.TECNICHE.map((sez) => `<h2 class="sez">${sez.titolo}</h2>${sez.voci.map((v) => schedaTecnica(v)).join('')}`).join('')}`,
    { indietro: '#/altro', attivo: 'altro' });
    return apriVoceGuida(q);
  }

  const g = cosa && G.GUIDA[cosa]; const c = cosa && R.COLTURE[cosa];
  if (g && c) {
    const lista = (tit, righe, id = '') => (righe && righe.length ? `<div class="card" ${id ? `id="sez-${id}"` : ''}><h2>${tit}</h2><ul class="elenco">${righe.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '');
    const sost = (g.sostegno || []).map(([id, nota]) => { const v = G.tecnica(id); return v ? schedaTecnica(v, nota) : ''; }).join('');
    const prob = P.problemiDi(cosa);
    layout(c.nome, `
      <div class="testa-coltura">${pianta(cosa) || immagine(cosa, 'img-coltura grande')}<div><h2>${esc(c.nome)}</h2><p class="muted piccolo">${esc(R.FAMIGLIE[c.famiglia]?.nome || '')}</p></div></div>
      ${numeriChiave(cosa)}
      ${notaAnniPassati(ST.gruppoStorico(cosa))}
      ${bottoneAiuto(cosa, '🙋 Mai piantata? Ti spiego passo per passo')}
      ${V.tipiDi(cosa).length ? `<h2 class="sez">🏷️ Tipi e varietà: cosa cambia</h2><p class="muted piccolo">Non tutte le varietà si coltivano allo stesso modo. Tocca il tuo tipo.</p>${V.tipiDi(cosa).map((t) => schedaTipo(t, false, cosa)).join('')}` : ''}
      ${lista('🌱 Come si pianta', g.impianto, 'impianto')}
      ${sost ? `<h2 class="sez">🎋 Sostegno: i metodi possibili</h2><p class="muted piccolo">Dal più consigliato in giù. Tocca per vedere come si costruisce.</p>${sost}`
        : '<div class="card"><h2>🎋 Sostegno</h2><p class="muted">Non serve sostegno.</p></div>'}
      ${lista('🪢 Come si lega', g.legatura, 'legatura')}
      ${g.legatura && g.legatura.length ? schedaTecnica(G.tecnica('otto')) : ''}
      ${lista('✂️ Tagli e potature', g.taglio, 'taglio')}
      ${[...(g.tecniche || []), 'igiene'].map((id) => { const v = G.tecnica(id); return v ? schedaTecnica(v) : ''; }).join('')}
      <div class="card" id="sez-acqua"><h2>💧 Quanta acqua</h2><p>${V.ETICHETTA_ACQUA[V.bisognoAcqua(cosa, '').livello]}. ${esc(V.bisognoAcqua(cosa, '').nota)}</p>${V.tipiDi(cosa).some((t) => t.acqua) ? `<ul class="elenco">${V.tipiDi(cosa).filter((t) => t.acqua).map((t) => `<li><strong>${esc(t.nome)}:</strong> ${V.ETICHETTA_ACQUA[t.acqua]}. ${esc(t.acquaNota)}</li>`).join('')}</ul>` : ''}</div>
      ${lista('⚠️ Da ricordare', g.attenzione, 'attenzione')}
      ${prob.length ? `<h2 class="sez" id="sez-problemi">🩺 Se qualcosa non va</h2>
        <div class="card non-va">${prob.slice(0, 6).map((x) => `<button type="button" class="nv-riga" data-nv="prob-${x.id}"><strong>${esc(x.nome)}</strong><span>${esc((x.fare && x.fare[0]) || '')}</span></button>`).join('')}</div>
        <p class="muted piccolo">A sinistra cosa vedi, a destra la prima cosa da fare. Tocca una riga per la scheda intera.${prob.length > 6 ? ` Qui sotto ci sono tutte e ${prob.length} le schede.` : ''}</p>${prob.map(schedaProblema).join('')}${NOTA_PRODOTTI}` : ''}
      <p>${bottoneInfo(cosa, { testo: 'Quando, dove nel lotto e meteo' })}</p>
      <button class="btn secondario grande" data-go="#/guida/tecniche">Tutte le tecniche</button>`,
    { indietro: '#/guida', attivo: 'altro' });
    // arrivando da un lavoro del calendario o di Oggi: porto subito alla parte giusta
    $app.querySelectorAll('[data-nv]').forEach((b) => (b.onclick = () => { const el = document.getElementById(b.dataset.nv); if (!el) return; if ('open' in el) el.open = true; else { const d = el.querySelector('details'); if (d) d.open = true; } el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }));
    const sezA = q && q.get('apri') && document.getElementById('sez-' + q.get('apri'));
    if (sezA) { sezA.classList.add('sez-aperta'); setTimeout(() => sezA.scrollIntoView({ block: 'start', behavior: 'smooth' }), 150); }
    return;
  }

  layout('Guida', `${schede('ortaggi')}
    <p class="muted piccolo">Per ogni ortaggio: come si pianta, quale sostegno usare, come si lega e cosa si taglia.</p>
    <div class="griglia-guida">${Object.entries(R.COLTURE).filter(([k]) => G.GUIDA[k]).map(([k, x]) =>
      `<a class="card" href="#/guida/${k}">${pianta(k, 'img-pianta griglia', true) || immagine(k) || `<span class="ic">${x.icona}</span>`}${esc(x.nome)}</a>`).join('')}</div>
    ${chiedi2}`,
  { indietro: '#/altro', attivo: 'altro' });
}

// ---------- Acqua e irrigazione: come arriva l'acqua al lotto e cosa collegare al rubinetto ----------
function viewAcqua() {
  const blu = '#2f7fb8';
  const stacchi = Array.from({ length: 10 }, (_, i) => `<line x1="${88 + i * 25}" y1="150" x2="${88 + i * 25}" y2="38" stroke="${blu}" stroke-width="1.5"/>`).join('');
  const schema = `<svg class="acqua-schema" viewBox="0 0 340 204" role="img" aria-label="Schema: il tubo principale corre lungo il muro, ogni lotto ha il suo rubinetto al muro; dal rubinetto un tubo interrato attraversa il passaggio di 3 metri e arriva alla vena, da cui parte uno stacco per ogni filare.">
    <rect x="4" y="8" width="16" height="170" rx="3" fill="#b9a58a"/><line x1="12" y1="8" x2="12" y2="178" stroke="${blu}" stroke-width="4" stroke-linecap="round"/>
    <rect x="74" y="24" width="250" height="140" rx="6" fill="var(--verde-chiaro)" stroke="var(--verde)" stroke-width="1.5" stroke-dasharray="5 4"/>
    <line x1="199" y1="28" x2="199" y2="144" stroke="var(--verde)" stroke-width="1" stroke-dasharray="3 4" opacity=".6"/>
    ${stacchi}
    <line x1="20" y1="150" x2="74" y2="150" stroke="${blu}" stroke-width="3" stroke-dasharray="6 4"/>
    <line x1="74" y1="150" x2="318" y2="150" stroke="${blu}" stroke-width="5" stroke-linecap="round"/><line x1="318" y1="143" x2="318" y2="157" stroke="${blu}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="12" cy="150" r="8" fill="var(--carta)" stroke="${blu}" stroke-width="3"/><circle cx="12" cy="150" r="2.5" fill="${blu}"/>
    <g font-size="11" fill="currentColor" font-family="inherit">
      <text x="136" y="19" text-anchor="middle">metà invernale</text><text x="262" y="19" text-anchor="middle">metà estiva</text>
      <text x="47" y="142" text-anchor="middle">3 m</text><text x="47" y="166" text-anchor="middle" opacity=".75">passaggio</text>
      <text x="196" y="176" text-anchor="middle" font-weight="700" fill="${blu}">vena lungo il bordo del lotto</text>
      <text x="4" y="194" font-weight="700" fill="${blu}">● rubinetto del lotto</text><text x="336" y="194" text-anchor="end" opacity=".75">↓ cancello e parcheggio</text>
      <text x="30" y="60" opacity=".75">tubo</text><text x="30" y="72" opacity=".75">principale</text><text x="30" y="84" opacity=".75">sul muro</text>
    </g></svg>`;
  const passo = (n, titolo, testo, forte = false) => `<li class="${forte ? 'forte' : ''}"><span class="ac-n">${n}</span><div><strong>${titolo}</strong><div class="piccolo">${testo}</div></div></li>`;
  layout('Acqua e irrigazione', `
    <div class="card"><h2>Come arriva l'acqua</h2>
      <p>L'acqua viene dal pozzo. Un tubo principale corre lungo il muro e <strong>ogni lotto ha il suo rubinetto</strong>, su un paletto, con l'attacco da ¾ di pollice (quello dei rubinetti da giardino).</p>
      <p>Il rubinetto è già pronto. <strong>Dal rubinetto in poi l'impianto è tuo</strong>: colleghi quello che vuoi.</p>
      ${schema}
      <p class="muted piccolo">Disegno visto dal parcheggio: il muro è a sinistra. Il lotto comincia a 3 metri dal muro: quel tratto è un passaggio, quindi il tubo lì va interrato.</p></div>
    <div class="card evidenza"><h2>🕗 Quando c'è l'acqua</h2>
      <p><strong>Di giorno, dal mattino fino a sera.</strong> Di notte la pompa è spenta: se un tubo si rompe, l'acqua non corre tutta la notte.</p>
      <p class="piccolo">Non ci sono turni tra i lotti. Se usi una centralina, falla partire di giorno: di notte non arriverebbe acqua.</p></div>
    <div class="card"><h2>Cosa colleghi al rubinetto, in ordine</h2>
      <ol class="ac-passi">
        ${passo(1, 'Centralina a batteria', 'Solo se vuoi l\'acqua automatica. Si avvita al rubinetto e apre e chiude da sola all\'ora che scegli.')}
        ${passo(2, 'Filtro a rete (120 mesh)', 'Ferma sabbia e sporco prima che arrivino ai gocciolatori. Va aperto e sciacquato ogni tanto.')}
        ${passo(3, 'Riduttore di pressione da 1 bar: obbligatorio', 'La pompa spinge molto più forte di quanto reggono le ali gocciolanti, che lavorano a circa 1 bar. Senza riduttore i raccordi saltano e le ali si spaccano.', true)}
        ${passo(4, 'Tubo fino al lotto, interrato', 'Dal paletto del rubinetto al bordo del lotto ci sono 3 metri di passaggio: il tubo va sotto terra, così non ci si inciampa e non si schiaccia.')}
        ${passo(5, 'La vena', 'Un tubo più grosso steso lungo il bordo del lotto, chiuso in fondo con un tappo.')}
        ${passo(6, 'Uno stacco per ogni filare', 'Meglio con il suo rubinettino, così chiudi i filari vuoti. Da ogni stacco parte l\'ala gocciolante, chiusa in fondo.')}
      </ol>
      <p class="muted piccolo">L'ordine conta: prima il filtro, poi il riduttore, poi i tubi. Se usi il telo, l'ala gocciolante va stesa sotto.</p></div>
    <div class="card"><h2>Buone abitudini</h2>
      <ul class="elenco"><li>La prima volta apri l'acqua con i fondi dei tubi aperti, per far uscire la terra. Poi chiudi e controlla che ogni gocciolatore goccioli.</li>
      <li>Se vedi una perdita, chiudi il tuo rubinetto e avvisa chi gestisce il terreno.</li>
      <li>Usa raccordi ad avvitare: tengono meglio di quelli a pressione.</li></ul></div>
    <button class="btn grande" data-go="#/guida/tecniche?apri=tec-vena">📖 Come si monta l'impianto a goccia</button>
    <button class="btn secondario grande" data-go="#/lotto">🗺️ Lo schema del mio lotto, con le distanze degli stacchi</button>`, { indietro: '#/altro', attivo: 'altro' });
}

function viewConsigli() {
  const perFam = new Map();
  for (const [k, c] of Object.entries(R.COLTURE)) { if (!perFam.has(c.famiglia)) perFam.set(c.famiglia, []); perFam.get(c.famiglia).push([k, c]); }
  const voce = ([k, c]) => `<details class="c-voce"><summary>${c.icona} ${esc(c.nome)}</summary>
      <p>${bottoneInfo(k, { testo: 'Scheda completa: quando, dove, meteo' })}</p>
      <p class="piccolo">${c.semina.length ? '<span class="tre-punto tre-s"></span><strong>Semina:</strong> ' + mesiCorti(c.semina) + '<br>' : ''}
      ${c.trapianto.length ? '<span class="tre-punto tre-p"></span><strong>Trapianto:</strong> ' + mesiCorti(c.trapianto) + '<br>' : ''}
      ${c.raccolta.length ? '<span class="tre-punto tre-r"></span><strong>Raccolta:</strong> ' + mesiCorti(c.raccolta) : ''}</p>
      ${c.consigli.map((x) => `<p>💡 ${esc(x)}</p>`).join('')}
      ${c.rame ? '<p class="piccolo muted">Sensibile alla peronospora: riceve i promemoria per l\'acqua ramata.</p>' : ''}</details>`;
  layout('Consigli', `
    <label class="c-cerca"><span class="sr">Cerca nei consigli</span><input type="search" id="cFiltro" placeholder="Cerca: pomodoro, vento, rame…" autocomplete="off"></label>
    <p class="muted piccolo" id="cNiente" hidden>Nessun consiglio con queste parole.</p>
    <details class="card tendina c-fam"><summary>🌍 Il nostro terreno <span class="muted piccolo">${R.CONSIGLI_GENERALI.length} consigli</span></summary>
      ${R.CONSIGLI_GENERALI.map((c) => `<details class="c-voce"><summary>${esc(c.titolo)}</summary><p>${esc(c.testo)}</p></details>`).join('')}</details>
    <h2 class="sez">Per coltura</h2>
    ${[...perFam.entries()].map(([f, lista]) => `<details class="card tendina c-fam"><summary>${esc(R.FAMIGLIE[f].nome)} <span class="muted piccolo">${lista.map(([, c]) => c.nome.split(/ \(| \//)[0].toLowerCase()).join(', ')}</span></summary>${lista.map(voce).join('')}</details>`).join('')}`,
  { indietro: '#/altro', attivo: 'altro' });
  const senza = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  document.getElementById('cFiltro').oninput = (e) => { const q = senza(e.target.value.trim()); let trovati = 0;
    $app.querySelectorAll('.c-fam').forEach((fam) => { let qui = 0;
      fam.querySelectorAll('.c-voce').forEach((v) => { const si = !q || senza(v.textContent).includes(q); v.hidden = !si; if (si) qui++; });
      fam.hidden = !qui; fam.open = Boolean(q) && qui > 0; trovati += qui; });
    document.getElementById('cNiente').hidden = trovati > 0; };
}

// ---------------------------------------------------------------------
// COMPOST, PACCIAMATURA, CONCIMI E SEMI
// ---------------------------------------------------------------------
// Sovescio: quando un passo è fatto, prepara il successivo.
// Semina fatta → le date del taglio si ricalcolano dal giorno vero. Interrato → nasce il promemoria di fine riposo.
async function dopoSovescio(ric, data) {
  if (!ric || !T.eSovescio(ric)) return;
  const tutte = S.dati.ricorrenze || (S.dati.ricorrenze = []);
  const di = (p) => tutte.find((x) => x.lotto_id === ric.lotto_id && x.titolo === ric.titolo && T.eSovescio(x) && T.passoSovescio(x) === p);
  try {
    const tg = di('taglio');
    if (T.passoSovescio(ric) === 'semina' && tg) { const n = T.rigaTaglioSovescio(tg.lotto_id, tg.titolo, data, T.leggiSovescio(tg).m2);
      Object.assign(tg, await db.aggiorna('ricorrenze', tg.id, { note: n.note, dal: n.dal, al: n.al })); }
    if (T.passoSovescio(ric) === 'taglio' && !di('riposo')) tutte.push(await db.inserisci('ricorrenze', T.rigaRiposoSovescio(ric.lotto_id, ric.titolo, data)));
  } catch { /* il passo resta registrato: le date si leggono comunque alla voce Sovescio */ }
}

// L'area del compost del terreno di Torvaianica: dov'è, quanto misura e come si usa. Vale per tutti i coltivatori.
// Misure prese sul posto il 30 dicembre 2026: 4,80 m lungo il muro, 2,40 m di profondità, muro alto circa 77 cm.
function areaCompost() {
  const zona = (x, colore, t1, t2) => `<rect x="${x}" y="34" width="96" height="96" rx="6" fill="${colore}" opacity=".22" stroke="${colore}" stroke-width="1.5"/>
    <text x="${x + 48}" y="78" text-anchor="middle" font-weight="700">${t1}</text><text x="${x + 48}" y="93" text-anchor="middle" opacity=".8">${t2}</text>`;
  const schema = `<svg class="acqua-schema" viewBox="0 0 340 176" role="img" aria-label="Pianta dell'area del compost: un recinto di bancali largo 4 metri e 80 lungo il muro e profondo 2 metri e 40, diviso in tre parti: cumulo in corso, cumulo che matura, scorta di secco.">
    <rect x="14" y="6" width="312" height="14" rx="3" fill="#b9a58a"/><line x1="14" y1="13" x2="326" y2="13" stroke="#2f7fb8" stroke-width="3" stroke-linecap="round"/>
    <rect x="20" y="28" width="300" height="108" rx="4" fill="none" stroke="#c9a66b" stroke-width="4"/>
    <g font-size="11" fill="currentColor" font-family="inherit">
      ${zona(26, '#2f8f4e', '1. In corso', 'qui si aggiunge')}${zona(122, '#8a5a2b', '2. Matura', 'non si tocca')}${zona(218, '#b98a2f', '3. Secco', 'tritato di scorta')}
      <text x="170" y="152" text-anchor="middle">← 4,80 m lungo il muro →</text><text x="170" y="168" text-anchor="middle" opacity=".75">profondo 2,40 m · muro alto circa 77 cm</text>
    </g></svg>`;
  return `<div class="area-compost">
    <h3>📍 L'area del compost del terreno</h3>
    <p class="piccolo">È il recinto di bancali contro il muro, <strong>per tutti</strong>: largo 4,80 m e profondo 2,40 m. È diviso in tre parti.</p>
    ${schema}
    <ul class="piccolo">
      <li><strong>1. Cumulo in corso:</strong> è l'unico dove si aggiunge. Tienilo stretto e alto, circa 1,20 m per lato e 1 m di altezza: steso basso non scalda.</li>
      <li><strong>2. Cumulo che matura:</strong> non aggiungere niente. Serve anche vuoto, per rivoltare quello in corso spostandolo con la forca.</li>
      <li><strong>3. Scorta di secco:</strong> potature tritate e foglie secche da tenere pronte per coprire il verde.</li>
    </ul>
    <h3>Quando porti qualcosa</h3>
    <ul class="piccolo">
      <li><strong>Erba e scarti verdi:</strong> entro un giorno o due dal taglio, in strati sottili di circa 10 cm. In mucchio da soli si impastano e puzzano.</li>
      <li><strong>Sopra ogni strato verde, uno di secco</strong> preso dalla scorta. Si chiude sempre con il secco, così non arrivano moscerini.</li>
      <li><strong>Rami e piante intere:</strong> prima tritati o spezzati. Interi restano lì per anni.</li>
      <li><strong>Bagna il secco, non l'erba:</strong> l'erba fresca è già umida.</li>
      <li><strong>Stacca il cumulo dal muro di una spanna</strong> (20 cm) e non coprire il tubo dell'acqua che corre sopra il muro.</li>
      <li><strong>Mai:</strong> ${esc(T.RICETTA_COMPOST.no.slice(1).join(', '))}, escrementi di cani e gatti, legno verniciato, plastica.</li>
    </ul></div>`;
}
function viewTerra(q) {
  const lotti = lottiVisibili();
  if (!lotti.length) return layout('Compost, concimi e semi', '<div class="card vuoto">Serve un lotto assegnato per usare questa pagina.</div>', { indietro: '#/altro', attivo: 'altro' });
  const lotto = lotti.find((l) => String(l.id) === q.get('lotto')) || lotti.find((l) => l.assegnato_a === S.profilo?.id) || lotti[0];
  const apri = q.get('apri') || '';
  const og = oggi();
  const ids = new Set(lotti.map((l) => l.id));
  const cumuli = (S.dati.ricorrenze || []).filter((x) => ids.has(x.lotto_id) && T.eCompost(x));
  const semine = S.dati.attivita.map(T.leggiSemina).filter((s) => s && ids.has(s.lotto_id)).sort((a, b) => (a.data < b.data ? 1 : -1));
  const scorte = S.dati.attivita.map(T.leggiScorta).filter((s) => s && ids.has(s.lotto_id)).sort((a, b) => R.infoColtura(a.specie).nome.localeCompare(R.infoColtura(b.specie).nome, 'it'));
  const meseOra = Number(og.slice(5, 7)); const annoOra = Number(og.slice(0, 4));
  const siSemina = (k) => (R.COLTURE[k]?.semina || []).includes(meseOra);
  const quantoScorta = (s) => `${String(s.quanti).replace('.', ',')} ${s.unita === 'bustine' && s.quanti === 1 ? 'bustina' : s.unita}`;
  const schedaScorta = (s) => { const c = R.infoColtura(s.specie); const st = T.statoScorta(s, annoOra); const mesi = R.COLTURE[s.specie]?.semina || [];
    return `<div class="t-scheda sc-scheda ${st.livello}"><div class="riga-tit"><strong>${c.icona} ${esc(c.nome)}${s.varieta ? ' <span class="muted">' + esc(s.varieta) + '</span>' : ''}</strong><span class="pill ${s.quanti ? '' : 'grigia'}">${s.quanti ? quantoScorta(s) : 'finiti'}</span></div>
      <div class="piccolo">${siSemina(s.specie) && s.quanti ? '<span class="pill mia">si semina adesso</span> ' : ''}${mesi.length ? 'Si semina ' + esc(R.periodo(mesi)) + (T.haSemenzaio(s.specie) ? ', in semenzaio' : T.SEMINA_IN_CAMPO.includes(s.specie) ? ', direttamente in campo' : '') + '.' : 'Di solito si parte dalla piantina.'}</div>
      <div class="piccolo ${st.livello === 'vecchi' ? 'avviso-testo' : 'muted'}">${st.livello === 'vecchi' ? '⚠️ ' : ''}${esc(st.testo)}</div>
      <div class="sc-azioni"><label class="sc-cambia">Ne restano<input type="number" inputmode="decimal" min="0" max="100000" step="any" value="${s.quanti}" data-scorta-n="${s.id}" aria-label="Quanti ne restano"></label>
        <button type="button" class="btn secondario piccolo-btn" data-scorta-salva="${s.id}">Salva</button><button type="button" class="link" data-scorta-via="${s.id}">🗑️ Togli</button></div></div>`; };
  const daSeminare = scorte.filter((s) => s.quanti && siSemina(s.specie));
  const meta = lotto.superficie_m2 ? Math.round(lotto.superficie_m2 / 2) : 100;
  const specieLotto = [...new Set(S.dati.colture.filter((c) => c.lotto_id === lotto.id && c.stato !== 'finita').map((c) => c.specie))];
  const scegliLotto = lotti.length > 1 ? `<label>Lotto<select id="tLotto">${lotti.map((l) => `<option value="${l.id}" ${l.id === lotto.id ? 'selected' : ''}>${esc(l.nome)}</option>`).join('')}</select></label>` : '';
  const barra = (p) => `<div class="t-barra"><i style="width:${p}%"></i></div>`;

  const schedaCumulo = (x) => {
    const s = T.statoCompost(x, S.dati.attivita, og); const sc = R.scadenzaRicorrenza(x, S.dati.attivita, og); const chiuso = x.attiva === false;
    return `<div class="t-scheda ${chiuso ? 'spenta' : ''}">
      <div class="riga-tit"><strong>🍂 ${esc(x.titolo.replace(/^Compost\s*·?\s*/, '') || 'Cumulo')}</strong><span class="pill ${chiuso ? 'grigia' : ''}">${chiuso ? 'chiuso' : s.percento >= 100 ? 'pronto?' : s.percento + '%'}</span></div>
      ${chiuso ? '' : barra(s.percento)}
      <div class="piccolo">Avviato il ${fData(s.avvio)} · ${s.eta} giorni fa${chiuso ? '' : ` · pronto verso <strong>${fData(s.pronto)}</strong>`}</div>
      ${T.attivatoreCumulo(x) ? `<div class="piccolo"><span class="pill mia">🧪 con attivatore</span> ${T.attivatoreCumulo(x) === 'sì' ? '' : esc(T.attivatoreCumulo(x))}</div>` : ''}
      ${chiuso ? '' : `<div class="piccolo">${esc(s.fase)}</div>
      <div class="piccolo">Rivoltato ${s.giri.length} ${s.giri.length === 1 ? 'volta' : 'volte'}${s.giri.length ? ` (ultima: ${fData(s.giri[s.giri.length - 1])})` : ''}${sc ? ` · ${sc.ritardo > 0 ? `<span class="avviso-testo">da rivoltare da ${sc.ritardo} giorni</span>` : sc.ritardo === 0 ? '<strong>da rivoltare oggi</strong>' : 'prossimo giro: ' + fData(sc.data)}` : ''}</div>
      <div class="riga-btn"><button class="btn piccolo-btn" data-giro="${x.id}">🔄 Rivoltato</button><button class="btn piccolo-btn secondario" data-chiudi="${x.id}">✓ È pronto</button></div>`}
      <button class="link" data-via-cumulo="${x.id}">Elimina</button></div>`;
  };
  const schedaSemina = (s) => {
    const st = T.statoSemina(s, og); const c = R.infoColtura(s.specie);
    return `<div class="t-scheda">
      <div class="riga-tit"><strong>${c.icona} ${esc(c.nome)}${s.varieta ? ' ' + esc(s.varieta) : ''}</strong><span class="pill ${st.pronta ? 'mia' : ''}">${st.pronta ? 'pronta' : st.eta + ' giorni'}</span></div>
      <div class="piccolo">Seminata il ${fData(s.data)}${s.quanti ? ` · ${s.quanti} semi` : ''}</div>
      <div class="piccolo">Spunta tra il ${fData(st.spuntaDa)} e il ${fData(st.spuntaA)} · trapianto tra il <strong>${fData(st.prontaDa)}</strong> e il ${fData(st.prontaA)}</div>
      <div class="piccolo">${esc(st.fase)}</div>
      <button class="link" data-via-semina="${s.id}">Elimina</button></div>`;
  };
  const semOrd = Object.keys(T.SEMENZAIO).sort((a, b) => R.infoColtura(a).nome.localeCompare(R.infoColtura(b).nome));
  // prima quelli in corso, e tra questi il più recente
  const sov = T.sovesci((S.dati.ricorrenze || []).filter((x) => ids.has(x.lotto_id))).map((g) => ({ g, s: T.statoSovescio(g, S.dati.attivita, og) }))
    .sort((a, b) => (a.s.fase === 'chiuso') - (b.s.fase === 'chiuso') || (a.s.programmata < b.s.programmata ? 1 : -1)).map((x) => x.g);
  const sovAperti = sov.filter((g) => T.statoSovescio(g, S.dati.attivita, og).fase !== 'chiuso').length;
  const semiSovescio = (m2) => T.doseSovescio(m2).voci.map((v) => `${T.scriviGrammi(v.grammi)} di ${v.nome.toLowerCase()}`).join(', ');
  const schedaSovescio = (g) => { const s = T.statoSovescio(g, S.dati.attivita, og);
    const passo = s.fase === 'da-seminare' && g.semina ? `<button class="btn piccolo-btn" data-so-fatto="${g.semina.id}">🌱 Ho seminato</button>`
      : s.fase === 'cresce' || s.fase === 'da-tagliare' ? `<button class="btn piccolo-btn ${s.fase === 'cresce' ? 'secondario' : ''}" data-so-fatto="${g.taglio.id}">✂️ Ho tagliato e interrato</button>`
        : s.fase === 'pronto' && g.riposo ? `<button class="btn piccolo-btn" data-so-fatto="${g.riposo.id}">✓ Ho ripiantato: chiudi</button>` : '';
    return `<div class="t-scheda so-scheda ${s.fase === 'chiuso' ? 'spenta' : ''}">
      <div class="riga-tit"><strong>🌾 ${esc(g.nome)}</strong><span class="pill ${s.fase === 'chiuso' ? 'grigia' : s.fase === 'da-tagliare' || s.fase === 'pronto' ? 'mia' : ''}">${T.FASI_SOVESCIO[s.fase]}</span></div>
      <div class="piccolo">${s.seminato ? `Seminato il ${fData(s.seminato)} · ${s.giorni} giorni fa` : `Semina in programma per il ${fData(s.programmata)}`}${s.m2 ? ` · ${String(s.m2).replace('.', ',')} m²` : ''}</div>
      ${s.fase === 'da-seminare' && s.m2 ? `<div class="piccolo">Semi da comprare: circa ${semiSovescio(s.m2)}.</div>` : ''}
      ${s.interrato ? `<div class="piccolo">Interrato il ${fData(s.interrato)} · ${s.fase === 'riposa' ? `si può piantare dal <strong>${fData(s.pronto)}</strong>` : `riposo finito il ${fData(s.pronto)}`}</div>`
        : `<div class="piccolo">Taglio: quando vedi i <strong>primi boccioli ancora chiusi</strong>. A occhio tra il ${fData(s.finestra.da)} e il ${fData(s.finestra.a)}.</div>`}
      ${passo ? `<div class="so-passo"><label>Quando<input type="date" value="${og}" max="${og}" ${s.seminato ? `min="${s.seminato}"` : ''} data-so-quando></label>${passo}</div>` : ''}
      <button class="link" data-via-sovescio="${esc(g.chiave)}">Elimina</button></div>`; };

  layout('Compost, concimi e semi', `
    <div class="card"><p>Qui prepari quello che serve al terreno e alle piante: il <strong>compost</strong>, la <strong>paglia</strong>, il <strong>concime</strong>, il <strong>sovescio</strong> e le <strong>piantine dai semi</strong>. Tocca una riga per aprirla.</p>${scegliLotto}
      <p class="muted piccolo">Dosi e tempi sono stime da manuale, adattate alla costa laziale: servono per orientarsi, poi conta quello che vedi in campo.</p></div>

    <details class="card tendina" id="tCompost" ${apri === 'compost' ? 'open' : ''}><summary>🍂 Compost <span class="muted piccolo">${cumuli.filter((x) => x.attiva !== false).length ? cumuli.filter((x) => x.attiva !== false).length + ' in corso' : 'crea un cumulo'}</span></summary>
      ${eFuori(lotto) || sezione() === 'oliveto' ? '' : areaCompost()}
      ${cumuli.length ? cumuli.map(schedaCumulo).join('') : '<p class="muted">Nessun cumulo ancora.</p>'}
      <form id="fCumulo" class="t-form">
        <div class="etichetta">Nuovo cumulo</div>
        <label>Come lo chiami<input id="cuNome" maxlength="40" placeholder="es. Cumulo vicino alla casetta"></label>
        <label>Avviato il<input type="date" id="cuData" value="${og}" max="${og}" required></label>
        <div class="t-tre"><label>Largo (m)<input type="number" id="cuL" step="0.1" min="0.5" max="5" value="1"></label><label>Profondo (m)<input type="number" id="cuP" step="0.1" min="0.5" max="10" value="1"></label><label>Alto (m)<input type="number" id="cuH" step="0.1" min="0.3" max="2" value="1"></label></div>
        <div class="consiglio" id="cuResa"></div>
        <label class="check"><input type="checkbox" id="cuAtt"> Ci metto l'attivatore (il granulato che accelera)</label>
        <div class="consiglio" id="cuAttDose" hidden></div>
        <button class="btn grande" type="submit">＋ Crea il cumulo</button>
        <p class="muted piccolo">Ti ricordo di rivoltarlo ogni ${T.OGNI_GIRO} giorni, in "Oggi" e nel calendario.</p>
      </form>
      <div class="cu-controllo">
        <button type="button" class="btn secondario grande" id="cuApri" aria-expanded="false">🔍 Va bene o no? Controlla il cumulo</button>
        <form id="fControllo" hidden>
          <p class="piccolo muted">Rispondi guardando e toccando il cumulo: ti dico se va bene e cosa correggere.</p>
          ${T.DOMANDE_CUMULO.map((d) => `<label>${esc(d.domanda)}<select data-cu="${d.id}" required><option value="">Scegli…</option>${d.scelte.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select></label>`).join('')}
          <button class="btn grande" type="submit">Dimmi com'è</button>
          <div id="cuEsito" aria-live="polite"></div>
        </form>
      </div>
      <h3>🧪 L'attivatore: serve davvero?</h3>
      <p class="piccolo">È un granulato (per esempio COMPO Composter) che nutre i microrganismi e fa partire prima il cumulo. Aiuta soprattutto quando c'è tanto secco e legnoso. Non sostituisce le tre cose che contano: pezzi piccoli, cumulo umido e rivoltato.</p>
      <ul class="piccolo">
        <li><strong>Materiale tenero</strong> (erba, foglie, scarti): ${T.ATTIVATORE.tenero} g per metro quadro sopra ogni strato di 20 cm.</li>
        <li><strong>Rami e potature</strong>: strati da 10 cm e ${T.ATTIVATORE.legnoso} g per metro quadro sopra ognuno.</li>
        <li><strong>Senza bilancia:</strong> un bicchiere di plastica da 200 ml pieno è circa ${T.ATTIVATORE.bicchiere} g.</li>
        <li><strong>Quando:</strong> meglio da marzo a ottobre; d'inverno si può, ma col freddo il cumulo parte piano.</li>
        <li><strong>Per capire se funziona:</strong> fai due cumuli uguali, stessa roba e stesse misure, uno con e uno senza. Nel modulo "Nuovo cumulo" spunta "Ci metto l'attivatore": il sito ti calcola la dose per strato e la scrive sulla scheda. Poi confrontali con "Va bene o no?".</li>
      </ul>
      <p class="muted piccolo">Dosi dalla confezione del prodotto. I tempi della scatola (6–8 settimane) valgono per materiale tenero e tritato, con il caldo.</p>
      <h3>La ricetta</h3>
      <p class="piccolo"><strong>Secco (marrone), a occhio un po' di più:</strong> ${T.RICETTA_COMPOST.secco.join(', ')}.</p>
      <p class="piccolo"><strong>Verde:</strong> ${esc(T.RICETTA_COMPOST.verde.join(', '))}.</p>
      <p class="piccolo"><strong>Mai:</strong> ${T.RICETTA_COMPOST.no.join(', ')}.</p>
      <h3>A strati: marrone, verde, marrone, verde</h3>
      <div class="strati-compost"><div class="verde"><strong>Verde = azoto</strong><span>roba fresca e umida: erba tagliata, scarti di frutta e verdura, piante dell'orto, fondi di caffè</span></div><div class="marrone"><strong>Marrone = carbonio</strong><span>roba secca e dura: foglie secche, paglia, rametti, cartone, segatura</span></div><div class="verde"><strong>Verde = azoto</strong><span>dà il nutrimento e fa scaldare il cumulo</span></div><div class="marrone"><strong>Marrone = carbonio</strong><span>fa passare l'aria e asciuga. Si parte da qui, sul fondo</span></div></div>
      <p class="piccolo"><strong>Le quantità precise non contano:</strong> non serve pesare né misurare gli strati. Conta farlo così, uno strato verde e uno marrone, sempre alternati. Il verde da solo marcisce e puzza, il marrone da solo resta lì per anni. Chiudi sempre con uno strato marrone, così non arrivano moscerini.</p>
      <p class="piccolo"><strong>Umido, ma non troppo.</strong> Deve stare come una spugna strizzata: prendi una manciata e stringi, deve restare unita senza gocciolare. Se si sbriciola è secco: bagnalo con l'annaffiatoio mentre lo rivolti. Se gocciola è fradicio: aggiungi marrone secco e, quando piove molto, coprilo con un telo o un cartone.</p>
      <h3>🌡️ Il calore: da 50 a 70 gradi</h3>
      <p class="piccolo">Un cumulo fatto bene si scalda da solo. Se dentro arriva <strong>tra 50 e 70 gradi e ci resta 5–6 giorni</strong>, il calore uccide le malattie e i semi delle erbacce.</p>
      <ul class="piccolo"><li><strong>Piante malate nel compost?</strong> Sì, nessun problema, ma solo se il cumulo raggiunge davvero quel calore. Mettile al centro, dove scalda di più.</li>
        <li><strong>Come lo sai:</strong> con un termometro da compost (quello con l'asta lunga, costa pochi euro) infilato nel mezzo. Senza termometro: infila la mano o un ferro, deve scottare.</li>
        <li><strong>Se non scalda</strong> (cumulo piccolo, sotto il metro cubo, o freddo): le piante malate e le erbacce con il seme lasciale fuori.</li>
        <li><strong>Sopra i 70 gradi</strong> è troppo: rivoltalo per farlo sfiatare.</li></ul>
      <h3>Marcio o compost?</h3>
      <ul class="piccolo"><li><strong>Compost fatto bene:</strong> scuro, sbriciolato, sa di sottobosco, non si riconosce più quello che ci hai messo. Stretto in mano resta unito e non gocciola.</li>
        <li><strong>Materiale marcio:</strong> molle e viscido, puzza di uova marce o di ammoniaca, è fradicio. È mancata l'aria: troppo verde o troppa acqua.</li>
        <li><strong>Come si rimedia:</strong> rivoltalo tutto e mescola materiale marrone e secco (foglie, paglia, cartone a pezzi). In pochi giorni l'odore passa.</li></ul>
      <p class="muted piccolo">Spunti da due video di Molishere sul compost: strati alternati di azoto e carbonio senza badare alle percentuali, e piante malate ammesse se il cumulo sta a 50–70 gradi per 5–6 giorni. Rimedi, misura del cumulo e limite dei 70 gradi sono indicazioni pratiche generali.</p>
      <p class="piccolo">Almeno 1 metro per lato, appoggiato sulla terra. Umido come una spugna strizzata: se puzza aggiungi secco, se non scalda aggiungi verde e acqua.</p>
    </details>

    <details class="card tendina" id="tPaglia" ${apri === 'paglia' ? 'open' : ''}><summary>🌾 Pacciamatura <span class="muted piccolo">quanta paglia serve</span></summary>
      <p class="piccolo">Dove c'è il telo nero sei già a posto. La paglia serve dove il telo non c'è: fagiolini, lattughe, cipolle, tra una fila e l'altra.</p>
      <label>Metri quadri da coprire<input type="number" id="paM2" min="1" max="2000" value="${Math.round(meta / 4)}"></label>
      <div class="consiglio" id="paRis"></div>
      <p class="piccolo"><strong>Quando:</strong> da maggio, a terreno caldo e dopo aver tolto le erbacce. Prima tiene il terreno freddo e ripara le lumache.</p>
      <p class="piccolo"><strong>Come:</strong> 5–8 cm, lasciando libero il colletto della pianta. L'erba tagliata va fatta seccare qualche giorno, altrimenti fermenta. A fine stagione si interra: diventa sostanza per il terreno.</p>
    </details>

    <details class="card tendina" id="tConcime" ${apri === 'concime' ? 'open' : ''}><summary>🧪 Concimi <span class="muted piccolo">dosi per i tuoi metri</span></summary>
      <div class="t-due"><label>Metri quadri<input type="number" id="coM2" min="1" max="5000" value="${meta}"></label>
        <label>Per cosa<select id="coFame"><option value="1">Pomodori, peperoni, melanzane, zucchine, angurie</option><option value="0.5">Lattughe, bietole, finocchi</option><option value="0.3">Cipolle, aglio, carote</option><option value="0">Fave, piselli, fagiolini</option></select></label></div>
      <p class="muted piccolo">${esc(lotto.nome)}: ${lotto.superficie_m2 || '–'} m² in tutto, circa ${meta} m² per metà.</p>
      <div id="coRis"></div>
      ${specieLotto.length ? `<h3>Quello che hai nel lotto</h3>${specieLotto.map((k) => { const c = R.infoColtura(k); const f = T.fameDi(k);
        return `<p class="piccolo">${c.icona} <strong>${esc(c.nome)}:</strong> ${esc(T.etichettaFame(f))}. ${esc(T.COPERTURA[f >= 1 ? 1 : f >= 0.5 ? 0.5 : f > 0 ? 0.3 : 0])}</p>`; }).join('')}` : ''}
      <div class="riga-btn"><button class="btn piccolo-btn secondario" data-go="#/ricorrenza/nuova">🔁 Promemoria concime</button><button class="btn piccolo-btn secondario" data-go="#/registra?tipo=concimazione">✓ Segna concime dato</button></div>
      <p class="piccolo">Se il terreno è sabbioso il concime scappa con l'acqua: meglio poco e spesso. Quando fave e piselli finiscono, taglia le piante e interrale: lasciano azoto per chi viene dopo.</p>
    </details>

    <details class="card tendina" id="tSovescio" ${apri === 'sovescio' ? 'open' : ''}><summary>🌾 Sovescio <span class="muted piccolo">${sovAperti ? sovAperti + ' in corso' : 'il concime verde'}</span></summary>
      <p class="piccolo">Semini delle piante apposta e <strong>non le raccogli</strong>: le tagli e le interri. La terra guadagna sostanza, tiene più acqua e si lavora meglio. Rende di più proprio nei terreni difficili, molto sabbiosi o molto argillosi.</p>
      ${sov.length ? sov.map(schedaSovescio).join('') : '<p class="muted">Nessun sovescio segnato.</p>'}
      <form id="fSovescio" class="t-form">
        <div class="etichetta">Nuovo sovescio</div>
        <label>Dove lo fai<input id="soDove" maxlength="40" placeholder="es. due filari, metà invernale" required></label>
        <div class="t-due"><label>Metri quadri<input type="number" id="soM2" inputmode="decimal" min="1" max="5000" step="any" value="20" required></label>
          <label>Quando semini<input type="date" id="soData" value="${og}" min="${R.aggiungiGiorni(og, -200)}" max="${R.aggiungiGiorni(og, 365)}" required></label></div>
        <div class="consiglio" id="soRis"></div>
        <button class="btn grande" type="submit">＋ Segna il sovescio</button>
        <p class="muted piccolo">Puoi mettere anche una data futura: ti ricordo la semina, poi il taglio e la fine del riposo, in "Oggi" e nel calendario.</p>
      </form>
      <h3>Cosa seminare</h3>
      <p class="piccolo">Un miscuglio di tre semi, sparsi insieme. In agraria chiedi <strong>"miscuglio da sovescio autunno-inverno"</strong>: spesso è già pronto, e allora vale la dose scritta sul sacco.</p>
      <ul class="piccolo">${T.MISCUGLIO_SOVESCIO.map((v) => `<li><strong>${esc(v.nome)}.</strong> ${esc(v.cosa)}</li>`).join('')}
        <li><strong>Senape o rafano</strong> al posto dell'avena, se il terreno ha avuto nematodi o marciumi delle radici: aiutano a ripulirlo.</li></ul>
      <h3>Quando</h3>
      <p class="piccolo"><strong>Da ottobre a fine gennaio.</strong> D'inverno ci pensa la pioggia e le erbacce danno poco fastidio. Si può fare anche in primavera, ma va seminato più fitto perché nasce insieme alle erbacce.</p>
      <h3>Come si fa</h3>
      <ol class="piccolo so-passi"><li><strong>Semina.</strong> Terreno non fradicio. Passata leggera di motozappa, rastrello per pareggiare, semi a spaglio, di nuovo rastrello per coprirli di 3–4 cm. D'inverno non si irriga.</li>
        <li><strong>Taglio prima della fioritura.</strong> Quando vedi i primi boccioli, ancora chiusi. In quel momento la pianta è tenera e non ha ancora speso l'azoto per fare fiori e semi.</li>
        <li><strong>Due giorni a terra.</strong> Il tagliato perde un po' d'acqua. Se è lungo, spezzalo.</li>
        <li><strong>Interramento a 10–15 cm.</strong> Non più sotto: per trasformarsi gli serve aria, soprattutto nell'argilla.</li>
        <li><strong>Un mese di riposo.</strong> Poi pianti o semini.</li></ol>
      <h3>Dove, e cosa ci metti dopo</h3>
      <ul class="piccolo"><li><strong>Metà estiva:</strong> semini entro gennaio, interri entro i primi di maggio, pianti pomodori e zucchine a giugno.</li>
        <li><strong>Metà invernale:</strong> dopo l'interramento mancano mesi ai cavoli di fine agosto. Non lasciare la terra nuda: mettici una coltura estiva (zucchine, fagiolini) oppure coprila con erba tagliata e fatta seccare.</li>
        <li><strong>Per provare:</strong> fallo solo su uno o due filari e a fine stagione confrontali con quelli accanto.</li></ul>
      <p class="muted piccolo">Regole riprese dal video "Il sovescio: come si fa e quali sono i vantaggi" del canale Plant Nutrition Alchemy, scritte con parole nostre. Dosi e date sono stime per la costa laziale: conta quello che vedi sulle piante. <a href="https://www.youtube.com/watch?v=cQsqzyzyYMc" target="_blank" rel="noopener">Guarda il video</a></p>
    </details>

    <details class="card tendina" id="tScorte" ${apri === 'scorte' ? 'open' : ''}><summary>🌰 Scorte di semi <span class="muted piccolo">${scorte.length ? (scorte.length === 1 ? '1 bustina segnata' : scorte.length + ' bustine segnate') : 'i semi che hai in casa'}</span></summary>
      ${daSeminare.length ? `<div class="consiglio">🌱 <strong>Da seminare in questo periodo:</strong> ${daSeminare.map((s) => esc(R.infoColtura(s.specie).nome.split(/ \(| \//)[0].toLowerCase())).filter((x, i, a) => a.indexOf(x) === i).join(', ')}.</div>` : ''}
      ${scorte.length ? scorte.map(schedaScorta).join('') : '<p class="muted">Nessuna bustina segnata. Scrivi qui sotto i semi che hai: il sito ti dice quando seminarli e se sono ancora buoni.</p>'}
      <form id="fScorta" class="t-form">
        <div class="etichetta">Aggiungi dei semi</div>
        <label>Che semi sono<select id="scSpecie">${Object.keys(R.COLTURE).sort((a, b) => R.infoColtura(a).nome.localeCompare(R.infoColtura(b).nome, 'it')).map((k) => `<option value="${k}">${esc(R.infoColtura(k).nome)}</option>`).join('')}</select></label>
        <label>Varietà o marca (se vuoi)<input id="scVar" maxlength="40" placeholder="es. Aguadulce, Blumen"></label>
        <div class="t-due"><label>Quanti<input type="number" inputmode="decimal" id="scN" min="0" max="100000" step="any" placeholder="es. 400" required></label>
          <label>Contati in<select id="scUnita"><option value="semi">semi</option><option value="bustine">bustine</option><option value="grammi">grammi</option></select></label></div>
        <label>Anno scritto sulla bustina<input type="number" id="scAnno" min="2010" max="${annoOra + 1}" value="${annoOra}" inputmode="numeric"></label>
        <button class="btn grande" type="submit">＋ Aggiungi alle scorte</button>
      </form>
      <h3>Come tenerli</h3>
      <p class="piccolo">${esc(T.SEMI_CONSERVA)}</p>
      <p class="piccolo">${esc(T.PROVA_SEMI)}</p>
      <p class="piccolo muted">Gli anni di durata sono indicativi: dipendono da come sono stati conservati.</p>
    </details>
    <details class="card tendina" id="tSemi" ${apri === 'semi' ? 'open' : ''}><summary>🌱 Piantine dai semi <span class="muted piccolo">${semine.length ? semine.length + ' semine' : 'il semenzaio'}</span></summary>
      ${semine.length ? semine.map(schedaSemina).join('') : '<p class="muted">Nessuna semina in semenzaio ancora.</p>'}
      <form id="fSemina" class="t-form">
        <div class="etichetta">Nuova semina in semenzaio</div>
        <label>Cosa semini<select id="seSpecie">${semOrd.map((k) => `<option value="${k}">${esc(R.infoColtura(k).nome)}</option>`).join('')}</select></label>
        <div id="seInfo"></div>
        <div class="t-due"><label>Varietà (se vuoi)<input id="seVar" maxlength="40" placeholder="es. San Marzano"></label><label>Quanti semi<input type="number" id="seN" min="1" max="5000" placeholder="es. 40"></label></div>
        <label>Seminati il<input type="date" id="seData" value="${og}" max="${og}" required></label>
        <button class="btn grande" type="submit">＋ Segna la semina</button>
      </form>
      <h3>Come si fa</h3>
      <p class="piccolo"><strong>Cosa serve:</strong> vassoi con i fori o vasetti, terriccio per semine (fine, non quello da giardino), un coperchio trasparente, tanta luce. Per pomodori, peperoni e melanzane a febbraio serve anche il caldo da sotto.</p>
      <p class="piccolo"><strong>Semina:</strong> terriccio bagnato prima, uno o due semi per foro alla profondità giusta, coperchio chiuso finché spuntano. Poi coperchio via e luce subito, altrimenti filano (diventano lunghe e deboli).</p>
      <p class="piccolo"><strong>Acqua:</strong> da sotto, nel sottovaso, quando il terriccio schiarisce. Troppa acqua le fa marcire al piede.</p>
      <p class="piccolo"><strong>Prima dell'orto:</strong> una settimana fuori qualche ora al giorno, sempre di più, per abituarle a sole e vento.</p>
      <p class="piccolo muted">Si seminano direttamente nel terreno, senza semenzaio: ${T.SEMINA_IN_CAMPO.map((k) => R.infoColtura(k).nome.toLowerCase()).join(', ')}.</p>
    </details>

    <details class="card tendina" id="tPropri" ${apri === 'propri' ? 'open' : ''}><summary>🫘 Tenere i semi delle tue piante</summary>
      ${T.SEMI_PROPRI.map(([ic, tit, testo]) => `<p class="piccolo">${ic} <strong>${esc(tit)}.</strong> ${esc(testo)}</p>`).join('')}
      <h3>Dove non conviene</h3>
      ${T.SEMI_NO.map(([tit, testo]) => `<p class="piccolo">⚠️ <strong>${esc(tit)}.</strong> ${esc(testo)}</p>`).join('')}
      <div class="consiglio">${esc(T.SEMI_CONSERVA)}</div>
    </details>`, { indietro: '#/altro', attivo: 'altro' });

  const num = (id) => Number(document.getElementById(id).value) || 0;
  const tl = document.getElementById('tLotto'); if (tl) tl.onchange = () => vai(`#/terra?lotto=${tl.value}`);
  const kg = (d) => (d.min === d.max ? `${d.min} kg` : `${d.min}–${d.max} kg`);
  // Compost: resa del cumulo
  const doseAtt = () => { const box = document.getElementById('cuAttDose'); const si = document.getElementById('cuAtt').checked; box.hidden = !si;
    if (si) box.innerHTML = `🧪 Per questo cumulo: <strong>${esc(T.testoAttivatore(T.doseAttivatore(num('cuL'), num('cuP'))))}</strong>. Spargilo sopra ogni strato e bagna.`; };
  document.getElementById('cuAtt').addEventListener('change', doseAtt);
  ['cuL', 'cuP'].forEach((id) => document.getElementById(id).addEventListener('input', doseAtt));
  const resa = () => { const r = T.resaCumulo(num('cuL'), num('cuP'), num('cuH'));
    document.getElementById('cuResa').innerHTML = r.m3 < 0.9 ? 'Troppo piccolo per scaldare bene: prova ad arrivare a 1 metro per lato.'
      : `Circa ${r.m3.toFixed(1).replace('.', ',')} m³ di materiale: da maturo darà sui <strong>${r.kg} kg</strong> di compost, abbastanza per ${Math.round(r.kg / 3.5)} m² di orto.`; };
  ['cuL', 'cuP', 'cuH'].forEach((id) => (document.getElementById(id).oninput = resa)); resa();
  // Paglia
  const pag = () => { const p = T.paglia(num('paM2')); document.getElementById('paRis').innerHTML = `Servono circa <strong>${p.balle} ${p.balle === 1 ? 'balla piccola' : 'balle piccole'}</strong> di paglia (sui ${p.kg} kg), per uno strato di 5–8 cm.`; };
  document.getElementById('paM2').oninput = pag; pag();
  // Concimi
  const con = () => { const m2 = num('coM2'); const f = Number(document.getElementById('coFame').value);
    document.getElementById('coRis').innerHTML = f === 0
      ? `<div class="consiglio">${esc(T.COPERTURA[0])} Al massimo un po' di compost se il terreno è molto povero.</div>`
      : `<p class="piccolo"><strong>Prima di piantare, uno di questi</strong> (non tutti insieme):</p>` + Object.entries(T.FONDO).filter(([k]) => !(f < 0.5 && k === 'letame')).map(([k, p]) => { const d = T.doseFondo(k, m2, f);
        return `<div class="t-scheda"><div class="riga-tit"><strong>${p.icona} ${esc(p.nome)}</strong><span class="pill">${kg(d)}</span></div><div class="piccolo">${esc(p.come)}</div><div class="piccolo muted">${esc(p.quando)}</div></div>`; }).join('')
        + `<p class="piccolo"><strong>Durante la crescita:</strong> ${esc(T.COPERTURA[f])}</p>`; };
  document.getElementById('coM2').oninput = con; document.getElementById('coFame').onchange = con; con();
  // Semenzaio: scheda dell'ortaggio scelto
  const inf = () => { const k = document.getElementById('seSpecie').value; const d = T.SEMENZAIO[k];
    document.getElementById('seInfo').innerHTML = `<div class="consiglio"><strong>Quando:</strong> ${esc(d.quando)}.<br><strong>Profondità:</strong> ${d.prof < 0.3 ? 'appoggiato, senza coprire' : String(d.prof).replace('.', ',') + ' cm'} · <strong>caldo:</strong> ${d.temp[0]}–${d.temp[1]} °C<br><strong>Spunta in</strong> ${d.germ[0]}–${d.germ[1]} giorni · <strong>pronta in</strong> ${d.sett[0]}–${d.sett[1]} settimane${d.nota ? '<br>' + esc(d.nota) : ''}</div>`; };
  document.getElementById('seSpecie').onchange = inf; inf();

  const ricarica = (sez) => { invalida(); vai(`#/terra?apri=${sez}${lotti.length > 1 ? '&lotto=' + lotto.id : ''}`); };
  // Sovescio: semi che servono e date previste, poi il salvataggio
  const sovRis = () => { const m2 = num('soM2'); const data = document.getElementById('soData').value; const el = document.getElementById('soRis');
    if (!(m2 >= 1) || !data) { el.innerHTML = 'Scrivi i metri quadri e la data della semina.'; return; }
    const f = T.finestraTaglio(data); const mese = Number(data.slice(5, 7)); const d = T.doseSovescio(m2);
    el.innerHTML = `<strong>Semi:</strong> circa ${semiSovescio(m2)} (${T.scriviGrammi(d.totale)} in tutto).<br>
      <strong>Taglio:</strong> ai primi boccioli chiusi, a occhio tra il ${fData(f.da)} e il ${fData(f.a)}.<br>
      <strong>Si ripianta:</strong> un mese dopo l'interramento, più o meno dal ${fData(R.aggiungiGiorni(f.da, T.RIPOSO_SOVESCIO + 2))}.
      ${mese >= 5 && mese <= 8 ? '<br>⚠️ Tra maggio e agosto qui fa troppo caldo e secco: senza acqua nasce male. Meglio da ottobre a gennaio.' : ''}`; };
  document.getElementById('soM2').oninput = sovRis; document.getElementById('soData').onchange = sovRis; sovRis();
  document.getElementById('fSovescio').onsubmit = async (e) => {
    e.preventDefault();
    const dove = document.getElementById('soDove').value.trim().replace(/·/g, ' '); const m2 = Math.round(num('soM2') * 10) / 10; const data = document.getElementById('soData').value;
    if (!dove || !(m2 >= 1) || !data) { toast('Scrivi dove lo fai, i metri quadri e la data', 'errore'); return; }
    const presi = new Set((S.dati.ricorrenze || []).filter((x) => x.lotto_id === lotto.id && T.eSovescio(x)).map((x) => x.titolo));
    let titolo = `${T.PREFISSO_SOVESCIO} · ${dove}`.slice(0, 60); let n = 2;
    while (presi.has(titolo)) titolo = `${`${T.PREFISSO_SOVESCIO} · ${dove}`.slice(0, 55)} (${n++})`;
    const righe = [T.rigaTaglioSovescio(lotto.id, titolo, data, m2)]; if (data > og) righe.push(T.rigaSeminaSovescio(lotto.id, titolo, data, m2));
    e.submitter.disabled = true;
    let fatte = 0; for (const riga of righe) { if (await conErrore(() => db.inserisci('ricorrenze', riga))) fatte++; else break; }
    if (fatte) { toast(data > og ? 'Segnato ✓ Ti ricordo la semina' : 'Sovescio segnato ✓'); ricarica('sovescio'); } else e.submitter.disabled = false;
  };
  $app.querySelectorAll('[data-so-fatto]').forEach((b) => (b.onclick = async () => {
    const ric = (S.dati.ricorrenze || []).find((y) => String(y.id) === b.dataset.soFatto); if (!ric) return;
    const q = b.closest('.t-scheda').querySelector('[data-so-quando]'); const data = q && q.value && q.value <= og ? q.value : og;
    b.disabled = true;
    const r = await conErrore(() => db.inserisciOCoda('attivita', { tipo: 'nota', data, lotto_id: ric.lotto_id, ricorrenza_id: ric.id, note: `${ric.titolo} · ${ric.prodotto}` }));
    if (!r) { b.disabled = false; return; }
    if (r.inCoda) { toast('Salvato sul telefono: verrà inviato appena c\'è rete'); return; }
    await dopoSovescio(ric, data); toast('Segnato ✓'); ricarica('sovescio');
  }));
  $app.querySelectorAll('[data-via-sovescio]').forEach((b) => (b.onclick = async () => {
    const g = sov.find((x) => x.chiave === b.dataset.viaSovescio); if (!g) return;
    if (!(await chiedi('Eliminare questo sovescio dall\'elenco? Non riceverai più i suoi promemoria. Quello che hai già segnato resta nel registro.', 'Elimina'))) return;
    for (const x of [g.semina, g.taglio, g.riposo].filter(Boolean)) await conErrore(() => db.elimina('ricorrenze', x.id));
    toast('Eliminato'); ricarica('sovescio');
  }));
  document.getElementById('fCumulo').onsubmit = async (e) => {
    e.preventDefault();
    const nome = document.getElementById('cuNome').value.trim(); const data = document.getElementById('cuData').value;
    const r3 = T.resaCumulo(num('cuL'), num('cuP'), num('cuH'));
    const riga = { lotto_id: lotto.id, tipo: 'manutenzione', titolo: `${T.PREFISSO_COMPOST} · ${nome || 'cumulo'}`.slice(0, 60), prodotto: 'Rivoltare il cumulo',
      note: `Avviato il ${data} · circa ${r3.m3.toFixed(1).replace('.', ',')} m³${document.getElementById('cuAtt').checked ? ` · ${T.ATTIVATORE.segno}: ${T.testoAttivatore(T.doseAttivatore(num('cuL'), num('cuP')))}` : ''}`.slice(0, 300), ogni_giorni: T.OGNI_GIRO, dal: R.aggiungiGiorni(data, T.OGNI_GIRO), al: null, sostituisce: false, meta: null, filare_id: null, coltura_id: null };
    e.submitter.disabled = true;
    const r = await conErrore(() => db.inserisci('ricorrenze', riga));
    if (r) { toast('Cumulo creato ✓'); ricarica('compost'); } else e.submitter.disabled = false;
  };
  $app.querySelectorAll('[data-giro]').forEach((b) => (b.onclick = async () => {
    const x = cumuli.find((y) => String(y.id) === b.dataset.giro);
    b.disabled = true;
    const r = await conErrore(() => db.inserisciOCoda('attivita', { tipo: 'manutenzione', data: og, lotto_id: x.lotto_id, ricorrenza_id: x.id, note: `${x.titolo} · rivoltato` }));
    if (r) { toast(r.inCoda ? 'Salvato sul telefono: verrà inviato appena c\'è rete' : 'Segnato ✓'); if (!r.inCoda) ricarica('compost'); } else b.disabled = false;
  }));
  $app.querySelectorAll('[data-chiudi]').forEach((b) => (b.onclick = async () => {
    if (!(await chiedi('Il compost è pronto? Chiudo il cumulo e non te lo ricordo più. Resta in elenco come "chiuso".', 'Sì, è pronto'))) return;
    if (await conErrore(() => db.aggiorna('ricorrenze', Number(b.dataset.chiudi), { attiva: false, al: og }))) { toast('Cumulo chiuso ✓'); ricarica('compost'); }
  }));
  $app.querySelectorAll('[data-via-cumulo]').forEach((b) => (b.onclick = async () => {
    if (!(await chiedi('Eliminare questo cumulo dall\'elenco? I rivoltamenti già segnati restano nel registro.', 'Elimina'))) return;
    if (await conErrore(() => db.elimina('ricorrenze', Number(b.dataset.viaCumulo))) !== undefined) { toast('Eliminato'); ricarica('compost'); }
  }));
  // "Va bene o no?": poche domande sul cumulo e un esito con le cose da fare
  const cuApri = document.getElementById('cuApri'); const fControllo = document.getElementById('fControllo');
  if (cuApri) cuApri.onclick = () => { fControllo.hidden = !fControllo.hidden; cuApri.setAttribute('aria-expanded', String(!fControllo.hidden)); };
  if (fControllo) fControllo.onsubmit = (e) => {
    e.preventDefault();
    const r = {}; fControllo.querySelectorAll('[data-cu]').forEach((x) => { r[x.dataset.cu] = x.value; });
    const esito = T.controllaCumulo(r, Number(og.slice(5, 7)));
    const lista = (tit, voci) => (voci.length ? `<div class="cu-gruppo"><strong>${tit}</strong><ul>${voci.map((v) => `<li>${esc(v)}</li>`).join('')}</ul></div>` : '');
    document.getElementById('cuEsito').innerHTML = `<div class="cu-esito ${esito.livello}"><div class="cu-titolo">${esito.livello === 'bene' ? '✅' : esito.livello === 'occhio' ? '🟡' : '🔴'} ${esc(esito.titolo)}</div>
      ${lista('Da fare subito', esito.male)}${lista('Da sistemare', esito.occhio)}${lista('Cosa va bene', esito.bene)}
      <button type="button" class="btn secondario" id="cuCopia">📋 Copia il riassunto</button>
      <p class="piccolo muted">Se vuoi un parere in più, incolla il riassunto e manda le foto a chi ti aiuta. Sono indicazioni pratiche generali: conta quello che vedi sul cumulo.</p></div>`;
    document.getElementById('cuCopia').onclick = async () => {
      const testo = T.riassuntoCumulo(r, esito);
      try { await navigator.clipboard.writeText(testo); toast('Riassunto copiato ✓'); } catch { toast('Non riesco a copiare da questo telefono', 'errore'); }
    };
    document.getElementById('cuEsito').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  // scorte di semi: aggiungi, cambia la quantità, togli
  const scriviScorta = async (s, quanti) => db.inserisci('attivita', { tipo: 'nota', data: og, lotto_id: s.lotto_id, note: T.notaScorta(s.specie, quanti, s.unita, s.anno, s.varieta) });
  document.getElementById('fScorta').onsubmit = async (e) => {
    e.preventDefault();
    const n = Number(String(document.getElementById('scN').value).replace(',', '.'));
    if (!(n >= 0)) return toast('Scrivi quanti ne hai', 'errore');
    e.submitter.disabled = true;
    const r = await conErrore(() => scriviScorta({ lotto_id: lotto.id, specie: document.getElementById('scSpecie').value, unita: document.getElementById('scUnita').value, anno: num('scAnno') || '', varieta: document.getElementById('scVar').value.trim() }, n));
    if (r) { toast('Aggiunti alle scorte ✓'); ricarica('scorte'); } else e.submitter.disabled = false;
  };
  $app.querySelectorAll('[data-scorta-salva]').forEach((b) => (b.onclick = async () => {
    const s = scorte.find((x) => String(x.id) === b.dataset.scortaSalva); const campo = $app.querySelector(`[data-scorta-n="${b.dataset.scortaSalva}"]`);
    const n = Number(String(campo.value).replace(',', '.')); if (!s || !(n >= 0)) return toast('Scrivi quanti ne restano', 'errore');
    if (n === s.quanti) return toast('È già così');
    b.disabled = true;
    // prima scrivo la riga nuova, poi tolgo la vecchia: se qualcosa va storto la scorta non sparisce
    const r = await conErrore(() => scriviScorta(s, n));
    if (r && (await conErrore(() => db.elimina('attivita', s.id))) !== undefined) { toast('Aggiornato ✓'); ricarica('scorte'); } else if (r) ricarica('scorte'); else b.disabled = false;
  }));
  $app.querySelectorAll('[data-scorta-via]').forEach((b) => (b.onclick = async () => {
    if (!(await chiedi('Togliere questi semi dalle scorte?', 'Togli'))) return;
    if (await conErrore(() => db.elimina('attivita', Number(b.dataset.scortaVia))) !== undefined) { toast('Tolti dalle scorte'); ricarica('scorte'); }
  }));
  document.getElementById('fSemina').onsubmit = async (e) => {
    e.preventDefault();
    const k = document.getElementById('seSpecie').value;
    const riga = { tipo: 'nota', data: document.getElementById('seData').value, lotto_id: lotto.id, note: T.notaSemina(k, num('seN') || '', document.getElementById('seVar').value.trim()) };
    e.submitter.disabled = true;
    const r = await conErrore(() => db.inserisci('attivita', riga));
    if (r) { toast('Semina segnata ✓'); ricarica('semi'); } else e.submitter.disabled = false;
  };
  $app.querySelectorAll('[data-via-semina]').forEach((b) => (b.onclick = async () => {
    if (!(await chiedi('Eliminare questa semina dall\'elenco?', 'Elimina'))) return;
    if (await conErrore(() => db.elimina('attivita', Number(b.dataset.viaSemina))) !== undefined) { toast('Eliminata'); ricarica('semi'); }
  }));
}

// ---------------------------------------------------------------------
// POSTI DIVERSI DA TORVAIANICA: L'OLIVETO
// ---------------------------------------------------------------------
const eOliveto = (l) => l && l.tipo === 'oliveto';
const eFuori = (l) => l && l.tipo && l.tipo !== 'torvaianica';
// Chi ha solo posti lontani da Torvaianica (e non è amministratore) non deve vedere piantina, meteo e sole di Torvaianica
const soloFuori = () => !isAdmin() && S.lotti.length > 0 && S.lotti.every(eFuori);
const meteoMio = (opz) => { const l = soloFuori() ? S.lotti.find((x) => x.lat != null && x.lon != null) : null; return l ? caricaMeteoLuogo(Number(l.lat), Number(l.lon)) : caricaMeteo(opz); };
const linkMappa = (lat, lon) => `https://www.google.com/maps?q=${Number(lat).toFixed(5)},${Number(lon).toFixed(5)}`;
// Legge una posizione da un link di Google Maps o da due numeri scritti a mano ("41.80, 14.91")
function leggiPosizione(testo) {
  const t = String(testo || '').trim().replace(/(\d),(\d{3,})/g, '$1.$2');
  const prove = [/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/, /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/, /[?&](?:q|ll|query|destination)=(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/, /(-?\d{1,2}\.\d+)\s*[,; ]\s*(-?\d{1,3}\.\d+)/];
  for (const re of prove) { const m = re.exec(t); if (m) { const lat = Number(m[1]); const lon = Number(m[2]); if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { lat, lon }; } }
  return null;
}
// La scheda dell'oliveto: sole, vento, meteo del posto e cosa conviene fare
function schedaOliveto(l, meteo) {
  const og = oggi(); const lat = Number(l.lat); const lon = Number(l.lon);
  const c = S.dati.colture.find((x) => x.lotto_id === l.id && x.specie === 'olivo' && x.stato !== 'finita');
  const at = Sole.albaTramonto(og, lat, lon); const luce = at ? Math.round((at.tramonto - at.alba) / 6) / 10 : null;
  const gg = meteo ? meteo.giorni.filter((g) => g.data >= og).slice(0, 4) : []; const g0 = gg[0];
  const T = tempiOliveto(l); const consigli = meteo ? R.consigliOliveto(meteo, og, T.tempi, datiPosto(l).eta === 'giovane') : [];
  return `<div class="card oliveto"><div class="riga-tit"><h2>🫒 ${esc(l.nome)}</h2><a class="link" href="${linkMappa(lat, lon)}" target="_blank" rel="noopener">📍 ${esc(l.luogo || 'mappa')}</a></div>
    <div class="piccolo">${c ? `${c.quantita ? c.quantita + ' piante' : 'Olivi'}${c.varieta ? ' · ' + esc(c.varieta) : ''} · piantati nel ${c.data_impianto.slice(0, 4)}` : 'Nessun olivo segnato'}</div>
    ${at ? `<div class="piccolo">☀️ Alba ${Sole.ora(at.alba)} · tramonto ${Sole.ora(at.tramonto)} · ${String(luce).replace('.', ',')} ore di luce</div>` : ''}
    ${g0 ? `<div class="piccolo">💨 Oggi vento ${g0.vento != null ? Math.round(g0.vento) + ' km/h' : '–'}${g0.direzione != null ? ' da ' + Sole.direzione(g0.direzione) : ''}, raffiche fino a ${Math.round(g0.raffiche || 0)} km/h</div>
      <div class="ol-giorni">${gg.map((g, i) => `<div><span class="muted piccolo">${i === 0 ? 'Oggi' : fData(g.data).replace(/ \d{4}$/, '')}</span><span>${descriviCodice(g.codice)[0]}</span><strong>${Math.round(g.tmin)}°/${Math.round(g.tmax)}°</strong><span class="piccolo ol-pioggia">${Math.round(g.pioggia || 0)} mm</span></div>`).join('')}</div>` : '<div class="piccolo muted">Carico il meteo del posto…</div>'}
    ${consigli.map((x) => `<div class="ol-consiglio ${x.livello}"><strong>${x.icona} ${esc(x.titolo)}</strong><div class="piccolo">${esc(x.testo)}</div></div>`).join('')}
    <div class="riga-btn">${c ? `<button class="btn piccolo-btn" data-go="#/coltura/${c.id}">Scheda e lavori</button><button class="btn raccolto piccolo-btn" data-go="#/raccolto?coltura=${c.id}">🧺 Olive raccolte</button><button class="btn secondario piccolo-btn" data-go="#/diario?coltura=${c.id}&nuova=1">📷 Foto</button>` : ''}</div>
    <div class="ol-tempi"><strong>📅 I tempi di questo posto</strong>
      <div class="piccolo">✂️ Potatura: ${mesiTesto(T.tempi.potatura)} · 🌱 Concime: ${mesiTesto(T.tempi.concimazione)} · 🛡️ Rame: ${mesiTesto(T.tempi.rame)} · 🪰 Mosca: ${mesiTesto(T.tempi.trattamento)} · 🫒 Raccolta: dal ${Number(T.tempi.raccolta.slice(3))} ${R.MESI[Number(T.tempi.raccolta.slice(0, 2)) - 1]}</div>
      <div class="muted piccolo">${T.da === 'io' ? 'Scelti da chi coltiva qui: valgono più di ogni calcolo.' : T.da === 'clima' ? esc(fraseClima(T.clima) + (T.spostata ? ` Raccolta ${T.spostata < 0 ? 'anticipata' : 'spostata avanti'} perché la varietà è ${T.spostata < 0 ? 'precoce' : 'tardiva'}.` : '')) : 'Sono i tempi generici del centro Italia: appena arriva il clima del posto si adattano da soli.'}</div>
      <button class="link" data-go="#/tempi?lotto=${l.id}">Da noi si fa in altri mesi: cambia i tempi</button></div>
    ${(() => { const d = datiPosto(l); const scritti = CAMPI_POSTO.filter(([k]) => d[k]).map(([k, nome]) => `${nome.replace(/^\S+ /, '')}: ${etichettaPosto(k, d[k]).replace(/ \(.*\)$/, '').toLowerCase()}`).concat(NUMERI_POSTO.filter(([k]) => d[k] != null && d[k] !== '').map(([k, nome, , , , um]) => `${nome} ${String(d[k]).replace('.', ',')}${um ? ' ' + um : ''}`)); const cons = consigliDaDati(d);
      return `<div class="ol-tempi"><strong>📥 I dati del posto</strong>${scritti.length ? `<div class="piccolo">${esc(scritti.join(' · '))}</div>` : '<div class="piccolo muted">Ancora nessuno. Se sai com\'è il terreno, o hai un\'analisi, scrivilo: i consigli diventano più giusti.</div>'}
        ${cons.length ? `<ul class="piccolo ol-dati">${cons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${d.appunti ? `<div class="piccolo muted">📝 ${esc(d.appunti)}</div>` : ''}
        <button class="link" data-go="#/popola?lotto=${l.id}">${scritti.length ? 'Cambia o aggiungi dati' : 'Popola i dati'}</button></div>`; })()}
    ${inMolise(lat, lon) ? `<details class="ol-regione"><summary>📋 Dalla Regione Molise (Servizio Fitosanitario)</summary>
      <ul class="piccolo"><li><strong>Mosca:</strong> conta le olive punte direttamente sui frutti. Per le olive da olio la Regione ragiona su una soglia intorno al 10% di olive con punture fertili; per le olive da tavola e le varietà non del posto molto meno.</li>
      <li><strong>Se la mosca cresce a ridosso della maturazione:</strong> meglio raccogliere e molire presto che fare un trattamento in più.</li>
      <li><strong>Rame:</strong> dopo la raccolta e dopo la potatura, contro occhio di pavone, lebbra e rogna. Limite di legge 28 kg per ettaro in 7 anni: in pratica non più di 4 kg per ettaro l'anno.</li>
      <li><strong>Chioma ariosa</strong> e niente ristagni d'acqua nei terreni argillosi: riducono le malattie.</li></ul>
      <p class="muted piccolo">Riassunto di un comunicato del Servizio Fitosanitario (mosca dell'olivo, settembre 2023): le regole e i prodotti ammessi cambiano ogni anno, quindi guarda sempre l'ultimo.</p>
      <a class="btn secondario piccolo-btn" href="https://www.regione.molise.it/flex/cm/pages/ServeBLOB.php/L/IT/IDPagina/18077" target="_blank" rel="noopener">Comunicati fitosanitari dell'anno</a>
      <a class="btn secondario piccolo-btn" href="https://www.regione.molise.it/flex/cm/pages/ServeBLOB.php/L/IT/IDPagina/22116" target="_blank" rel="noopener">Disciplinari di produzione integrata</a></details>` : ''}
    <button class="btn secondario" data-go="#/correggi?arg=Oliveto&lotto=${l.id}">✍️ Ho sbagliato qualcosa? Correggimi</button>
    <p class="muted piccolo">Meteo e sole sono quelli della posizione dell'oliveto. I consigli sono stime dal meteo previsto: decidi sempre guardando le piante.</p></div>`;
}
// ---- I tempi dell'oliveto: prima quelli scritti da chi lo coltiva, poi quelli del clima del posto, poi quelli generici ----
// Riquadro approssimato del Molise (ai bordi può prendere un pezzetto delle regioni vicine)
const inMolise = (lat, lon) => lat >= 41.36 && lat <= 42.07 && lon >= 13.94 && lon <= 15.17;
const SEGNO_TEMPI = 'TEMPI ';
const filareOliveto = (l) => S.dati.filari.find((f) => f.lotto_id === l.id);
function tempiScritti(l) { const f = S.dati && filareOliveto(l); if (!f || !String(f.note || '').startsWith(SEGNO_TEMPI)) return null;
  try { const t = JSON.parse(f.note.slice(SEGNO_TEMPI.length)); const mesi = (x) => Array.isArray(x) && x.length && x.every((m) => Number.isInteger(m) && m >= 1 && m <= 12);
    return mesi(t.potatura) && mesi(t.concimazione) && mesi(t.rame) && mesi(t.trattamento) && /^\d\d-\d\d$/.test(t.raccolta) ? t : null; } catch { return null; } }
// I dati del posto scritti da chi lo coltiva (terreno, analisi, varietà…): stanno nella stessa nota dei tempi
function datiPosto(l) { const f = S.dati && filareOliveto(l); if (!f || !String(f.note || '').startsWith(SEGNO_TEMPI)) return {};
  try { const d = JSON.parse(f.note.slice(SEGNO_TEMPI.length)).dati; return d && typeof d === 'object' ? d : {}; } catch { return {}; } }
const notaPosto = (tempi, dati) => { const o = { ...(tempi || {}) }; delete o.dati; if (dati && Object.keys(dati).length) o.dati = dati; return Object.keys(o).length ? SEGNO_TEMPI + JSON.stringify(o) : null; };
const SPOSTA_RACCOLTA = { precoce: -10, media: 0, tardiva: 15 };
function tempiOliveto(l) {
  const miei = tempiScritti(l); if (miei) return { tempi: miei, da: 'io' };
  const cl = l.lat != null ? climaInMemoria(l.lat, l.lon) : null;
  const t = cl ? R.tempiDaClima(cl) : { ...R.TEMPI_OLIVO_BASE };
  const gg = SPOSTA_RACCOLTA[datiPosto(l).maturazione] || 0;   // varietà precoce o tardiva: la raccolta si sposta
  if (gg) t.raccolta = R.aggiungiGiorni(`2001-${t.raccolta}`, gg).slice(5);
  return cl ? { tempi: t, da: 'clima', clima: cl, spostata: gg } : { tempi: t, da: 'base', spostata: gg };
}
// ---- "Popola i dati": cosa si può scrivere del posto, e cosa ne ricava il sito ----
const CAMPI_POSTO = [
  ['eta', '🌱 Quanti anni hanno gli olivi', [['', 'Non lo so'], ['giovane', 'Appena piantati (meno di 4 anni)'], ['crescita', 'Giovani, iniziano a produrre (4–8 anni)'], ['adulto', 'Adulti, in piena produzione'], ['vecchio', 'Vecchi, secolari']]],
  ['terreno', '🟤 Com\'è il terreno', [['', 'Non lo so'], ['argilloso', 'Argilloso (pesante, fa le crepe)'], ['medio', 'Medio impasto'], ['sciolto', 'Sciolto o sabbioso'], ['sassoso', 'Sassoso, con molto scheletro'], ['calcareo', 'Calcareo (bianco, gessoso)']]],
  ['pendenza', '⛰️ Pendenza', [['', 'Non lo so'], ['piano', 'In piano'], ['lieve', 'Leggera'], ['forte', 'Forte o a terrazze']]],
  ['esposizione', '🧭 Verso dove guarda', [['', 'Non lo so'], ['sud', 'Sud'], ['sudest', 'Sud-est'], ['sudovest', 'Sud-ovest'], ['est', 'Est'], ['ovest', 'Ovest'], ['nord', 'Nord'], ['piano', 'È in piano']]],
  ['acqua', '💧 Acqua', [['', 'Non lo so'], ['no', 'Solo la pioggia'], ['soccorso', 'Posso bagnare se serve'], ['impianto', 'C\'è l\'impianto di irrigazione']]],
  ['uso', '🫒 Le olive servono per', [['', 'Non lo so'], ['olio', 'Olio'], ['tavola', 'Tavola'], ['tutti', 'Tutte e due']]],
  ['maturazione', '⏱️ La varietà matura', [['', 'Non lo so'], ['precoce', 'Presto (precoce)'], ['media', 'Nella media'], ['tardiva', 'Tardi (tardiva)']]],
  ['erba', '🌿 Sotto gli olivi', [['', 'Non lo so'], ['inerbito', 'Erba, la taglio'], ['lavorato', 'Terra lavorata'], ['misto', 'Un po\' e un po\'']]],
];
const NUMERI_POSTO = [['ph', 'pH', 3, 10, 0.1, ''], ['organica', 'Sostanza organica', 0, 15, 0.1, '%'], ['calcare', 'Calcare attivo', 0, 40, 0.1, '%'], ['distanza', 'Distanza tra le piante', 2, 15, 0.5, 'm'], ['resa', 'Resa al frantoio di solito', 5, 30, 0.5, '%']];
const etichettaPosto = (chiave, v) => { const c = CAMPI_POSTO.find((x) => x[0] === chiave); const o = c && c[2].find((x) => x[0] === v); return o ? o[1] : v; };
/** Cosa cambia nei consigli con i dati scritti da chi coltiva. Regole pratiche, da orto: non sostituiscono un tecnico. */
function consigliDaDati(d) {
  const out = []; const n = (k) => (d[k] === '' || d[k] == null ? null : Number(d[k]));
  if (d.terreno === 'argilloso') out.push('Terreno argilloso: tiene l\'acqua. Cura gli scoli, non lavorarlo da bagnato e non esagerare con l\'acqua: i ristagni fanno marcire le radici.');
  if (d.terreno === 'sciolto' || d.terreno === 'sassoso') out.push('Terreno che non trattiene: il concime rende di più diviso in due volte, e d\'estate la siccità si sente prima.');
  if (d.terreno === 'calcareo' || (n('calcare') != null && n('calcare') > 10)) out.push('Molto calcare: l\'olivo lo sopporta bene, ma se le foglie giovani ingialliscono può mancare il ferro.');
  if (n('ph') != null && n('ph') < 6) out.push(`pH ${String(d.ph).replace('.', ',')}: terreno acido per l'olivo, che preferisce da 6,5 a 8. Vale la pena chiedere a un tecnico se correggere con calce.`);
  if (n('ph') != null && n('ph') > 8.3) out.push(`pH ${String(d.ph).replace('.', ',')}: molto alcalino. Alcuni elementi (ferro, boro) diventano difficili da assorbire.`);
  if (n('organica') != null && n('organica') < 1.5) out.push('Poca sostanza organica: letame maturo o compost d\'autunno, e l\'erba tagliata lasciata sul posto, aiutano più del concime chimico.');
  if (d.eta === 'giovane') out.push('Olivi appena piantati: per i primi 3 o 4 anni non si pensa alla raccolta ma a farli crescere. Acqua d\'estate (anche col secchio, ogni 10–15 giorni se non piove), erba pulita per un metro intorno al piede, tutore e legacci larghi che non stringano il fusto.');
  if (d.eta === 'giovane') out.push('Potatura dei giovani: quasi niente. Si tolgono solo i polloni alla base e i rametti sotto l\'impalcatura; tagliare tanto ritarda la produzione.');
  if (d.eta === 'giovane') out.push('Gelo: sotto i −5 °C una pianta giovane soffre molto più di una adulta. Nelle notti più fredde aiuta fasciare il tronco con tessuto non tessuto, soprattutto alle piante più in basso, dove l\'aria fredda ristagna.');
  if (d.eta === 'crescita') out.push('Olivi giovani che iniziano a produrre: potatura leggera, per dare la forma senza togliere troppa chioma.');
  if (d.eta === 'vecchio') out.push('Olivi vecchi: la potatura di riforma si fa un po\' per anno, mai tutta insieme.');
  if (d.pendenza === 'forte') out.push('In pendenza: meglio l\'erba della terra lavorata, perché la pioggia forte si porta via il terreno.');
  if (d.esposizione === 'nord') out.push('Esposto a nord: più freddo e più umido. Pota un po\' più tardi e tieni la chioma ariosa contro l\'occhio di pavone.');
  if (d.acqua === 'no') out.push('Senza acqua: nei mesi secchi non c\'è rimedio, quindi conta la potatura equilibrata (meno chioma, meno sete).');
  if (d.acqua === 'soccorso' || d.acqua === 'impianto') out.push('Con l\'acqua a disposizione: i momenti che contano sono la fioritura e l\'indurimento del nocciolo, tra giugno e luglio.');
  if (d.uso === 'tavola' || d.uso === 'tutti') out.push('Olive da tavola: con la mosca si interviene molto prima, già alle prime punture.');
  if (d.maturazione === 'precoce') out.push('Varietà precoce: la raccolta è anticipata di circa dieci giorni.');
  if (d.maturazione === 'tardiva') out.push('Varietà tardiva: la raccolta è spostata avanti di circa due settimane.');
  return out;
}
function viewPopola(q) {
  const oliveti = S.lotti.filter((x) => eOliveto(x) && (isAdmin() || x.assegnato_a === S.sessione.user.id));
  const opz = { indietro: '#/altro', attivo: 'altro', senzaLotto: true };
  if (!oliveti.length) return layout('Popola i dati', `<div class="card"><h2>📥 Popola i dati</h2><p>Questa pagina serve a chi segue un oliveto in un altro posto: ci scrive quello che sa del suo terreno e il sito ne tiene conto.</p><button class="btn" data-go="#/posto/nuovo">Aggiungi un oliveto</button></div>`, opz);
  const l = oliveti.find((x) => String(x.id) === q.get('lotto')) || oliveti[0]; const f = filareOliveto(l); if (!f) return vai('#/');
  const d = datiPosto(l); const piene = Object.keys(d).filter((k) => d[k] !== '' && d[k] != null).length;
  layout('Popola i dati', `
    ${oliveti.length > 1 ? `<div class="card"><label>Quale oliveto<select id="pQuale">${oliveti.map((x) => `<option value="${x.id}" ${x.id === l.id ? 'selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></label></div>` : ''}
    <div class="card"><h2>📥 I dati di ${esc(l.nome)}</h2>
      <p>Scrivi quello che sai del posto: da un'analisi del terreno, dalle carte della Regione, o dalla tua esperienza. Tutto è facoltativo: lascia vuoto quello che non sai. Appena salvi, consigli e raccolta ne tengono conto.</p>
      <form id="fPopola">
        ${CAMPI_POSTO.map(([k, nome, opzioni]) => `<label>${nome}<select name="${k}">${opzioni.map(([v, t]) => `<option value="${v}" ${(d[k] || '') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`).join('')}
        <h3>Se hai un'analisi del terreno o altri numeri</h3>
        <div class="griglia-due">${NUMERI_POSTO.map(([k, nome, mn, mx, st, um]) => `<label>${nome}${um ? ` (${um})` : ''}<input name="${k}" type="number" inputmode="decimal" min="${mn}" max="${mx}" step="${st}" value="${d[k] ?? ''}"></label>`).join('')}</div>
        <label>Altro che vuoi ricordare del posto<textarea name="appunti" rows="3" maxlength="600" placeholder="es. La parte bassa gela di più. Frantoio a novembre. Analisi del 2024.">${esc(d.appunti || '')}</textarea></label>
        <button class="btn grande" type="submit">Salva i dati</button>
      </form>
      <p class="muted piccolo">${piene ? `Hai già scritto ${piene} ${piene === 1 ? 'dato' : 'dati'}. ` : ''}Li vede solo chi coltiva questo oliveto e chi gestisce il sito. Gli appunti liberi arrivano a chi gestisce il sito, che li legge e li applica. Non scrivere qui nomi, telefoni o indirizzi.</p></div>`, opz);
  const pq = document.getElementById('pQuale'); if (pq) pq.onchange = () => vai(`#/popola?lotto=${pq.value}`);
  document.getElementById('fPopola').onsubmit = async (e) => { e.preventDefault(); const fd = new FormData(e.target); const nuovi = {};
    for (const [k] of CAMPI_POSTO) if (fd.get(k)) nuovi[k] = String(fd.get(k));
    for (const [k, , mn, mx] of NUMERI_POSTO) { const v = String(fd.get(k) || '').replace(',', '.'); if (v !== '' && Number.isFinite(Number(v)) && Number(v) >= mn && Number(v) <= mx) nuovi[k] = Number(v); }
    const ap = String(fd.get('appunti') || '').trim(); if (ap) nuovi.appunti = ap.slice(0, 600);
    const nota = notaPosto(tempiScritti(l), nuovi); const appuntiNuovi = ap && ap !== (d.appunti || '') && !isAdmin();
    if (await conErrore(() => db.aggiorna('filari', f.id, { note: nota })) !== undefined) { f.note = nota;
      if (appuntiNuovi) await db.inserisci('suggerimenti', { argomento: 'Appunti del posto', testo: ap, lotto_id: l.id }).catch(() => {}); applicaTempiPosti(); try { localStorage.removeItem('orto-avvisi-db'); } catch { /* ignora */ } toast('Dati salvati ✓'); vai(q.get('da') === 'correggi' ? '#/correggi' : `#/lotto/${l.id}`); } };
}
const mesiTesto = (mm) => { const v = [...mm].sort((a, b) => a - b); const fila = v.every((m, i) => i === 0 || m === v[i - 1] + 1); return v.length > 2 && fila ? `${R.MESI[v[0] - 1]}–${R.MESI[v[v.length - 1] - 1]}` : v.map((m) => R.MESI[m - 1]).join(' e '); };
const quandoNelMese = (mmgg) => { const g = Number(mmgg.slice(3)); return `${g <= 10 ? 'inizio' : g <= 20 ? 'metà' : 'fine'} ${R.MESI[Number(mmgg.slice(0, 2)) - 1]}`; };
function fraseClima(cl) {
  const dove = cl.altitudine != null ? `a ${Math.round(cl.altitudine)} m di quota` : 'in questo posto';
  const gelo = cl.ultimaGelata ? `le ultime gelate forti arrivano di solito verso ${quandoNelMese(cl.ultimaGelata)}` : 'di solito non gela forte';
  const aut = cl.primaGelata ? `, le prime d'autunno verso ${quandoNelMese(cl.primaGelata)}` : '';
  return `Calcolati dal clima degli ultimi ${cl.anni} anni ${dove}: ${gelo}${aut}. A gennaio la media è ${String(cl.medie[0]).replace('.', ',')}°.`;
}
// Passa i tempi di ogni oliveto alle regole (calendario, promemoria, avvisi) e scarica il clima che manca
function applicaTempiPosti() {
  if (!S.dati) return; const oliveti = S.lotti.filter(eOliveto);
  R.impostaTempiLocali(Object.fromEntries(oliveti.map((l) => [l.id, tempiOliveto(l).tempi])));
  for (const l of oliveti) { if (l.lat == null || tempiScritti(l) || climaInMemoria(l.lat, l.lon)) continue;
    S.climaChiesto = S.climaChiesto || {}; if (S.climaChiesto[l.id]) continue; S.climaChiesto[l.id] = true;
    caricaClima(l.lat, l.lon, R.climaDaStorico).then((cl) => { if (!cl) return; applicaTempiPosti(); const h = location.hash.split('?')[0]; if (h === '' || h === '#/' || h === `#/lotto/${l.id}` || h === '#/calendario') render(); }); }
}
const MESI_3 = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
function viewTempiOliveto(q) {
  const l = S.lotti.find((x) => String(x.id) === q.get('lotto') && eOliveto(x)); const f = l && filareOliveto(l);
  if (!l || !f || !(isAdmin() || l.assegnato_a === S.sessione.user.id)) return vai('#/');
  const T = tempiOliveto(l); const t = T.tempi; const cl = l.lat != null ? climaInMemoria(l.lat, l.lon) : null;
  const scelta = (nome, mesi, sel) => `<div class="mesi-scelta" data-mesi="${nome}">${mesi.map((m) => `<label><input type="checkbox" value="${m}" ${sel.includes(m) ? 'checked' : ''}><span>${MESI_3[m - 1]}</span></label>`).join('')}</div>`;
  layout('I tempi dell\'oliveto', `
    <div class="card"><h2>📅 Quando si fa da voi</h2>
      <p>Segna i mesi come li fate davvero lì. Appena salvi, calendario, promemoria e avvisi di <strong>${esc(l.nome)}</strong> seguono le tue date. Vale solo per questo oliveto.</p>
      <p class="muted piccolo">${T.da === 'io' ? 'Adesso valgono i tempi scelti da te.' : T.da === 'clima' ? esc(fraseClima(T.clima)) : 'Adesso valgono i tempi generici.'}</p>
      <form id="fTempi">
        <label>✂️ Potatura</label>${scelta('potatura', [1, 2, 3, 4, 5], t.potatura)}
        <label>🌱 Concime</label>${scelta('concimazione', [2, 3, 4, 5, 6], t.concimazione)}
        <label>🛡️ Rame</label>${scelta('rame', [2, 3, 4, 5, 10, 11, 12], t.rame)}
        <label>🪰 Controllo della mosca</label>${scelta('trattamento', [5, 6, 7, 8, 9, 10], t.trattamento)}
        <label>🫒 La raccolta comincia
          <span class="riga-due"><select id="tGiorno">${[['01', 'ai primi di'], ['10', 'verso il 10 di'], ['15', 'a metà'], ['20', 'verso il 20 di'], ['25', 'a fine']].map(([g, n]) => `<option value="${g}" ${nearG(t.raccolta) === g ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <select id="tMese">${[9, 10, 11, 12, 1].map((m) => `<option value="${String(m).padStart(2, '0')}" ${Number(t.raccolta.slice(0, 2)) === m ? 'selected' : ''}>${R.MESI[m - 1]}</option>`).join('')}</select></span></label>
        <button class="btn grande" type="submit">Salva i miei tempi</button>
      </form>
      ${T.da === 'io' ? `<button class="btn secondario" id="tClima">Torna ai tempi calcolati ${cl ? 'dal clima del posto' : 'in automatico'}</button>` : ''}
      <p class="muted piccolo">Per tutto il resto (un consiglio che non torna, un lavoro che manca) usa <a class="link" href="#/correggi?arg=Oliveto&lotto=${l.id}">Correggimi</a>.</p></div>`, { indietro: `#/lotto/${l.id}`, attivo: 'lotto' });
  const salva = async (nota, msg) => { if (await conErrore(() => db.aggiorna('filari', f.id, { note: nota })) !== undefined) { f.note = nota; applicaTempiPosti(); try { localStorage.removeItem('orto-avvisi-db'); } catch { /* ignora */ } toast(msg); vai(q.get('da') === 'correggi' ? '#/correggi' : `#/lotto/${l.id}`); } };
  document.getElementById('fTempi').onsubmit = (e) => { e.preventDefault(); const o = {};
    for (const b of $app.querySelectorAll('[data-mesi]')) { o[b.dataset.mesi] = [...b.querySelectorAll('input:checked')].map((i) => Number(i.value)); if (!o[b.dataset.mesi].length) return toast('Segna almeno un mese per ogni lavoro'); }
    o.raccolta = `${document.getElementById('tMese').value}-${document.getElementById('tGiorno').value}`;
    salva(notaPosto(o, datiPosto(l)), 'Tempi salvati: il calendario è aggiornato ✓'); };
  const tc = document.getElementById('tClima'); if (tc) tc.onclick = () => salva(notaPosto(null, datiPosto(l)), 'Tornati i tempi calcolati ✓');
}
const nearG = (mmgg) => { const g = Number(mmgg.slice(3)); return ['01', '10', '15', '20', '25'].reduce((a, b) => (Math.abs(Number(b) - g) < Math.abs(Number(a) - g) ? b : a)); };
async function riempiOliveti() {
  const box = document.getElementById('oliveti'); if (!box) return;
  const miei = sezione() === 'oliveto' ? lottiVisibili().filter((l) => eOliveto(l) && l.lat != null) : [];
  if (!miei.length) return;
  S.meteoPosti = S.meteoPosti || {};
  box.innerHTML = miei.map((l) => schedaOliveto(l, S.meteoPosti[l.id] || null)).join('');
  for (const l of miei) { if (S.meteoPosti[l.id]) continue; const m = await caricaMeteoLuogo(Number(l.lat), Number(l.lon)); if (m) { S.meteoPosti[l.id] = m; const b2 = document.getElementById('oliveti'); if (b2) b2.innerHTML = miei.map((x) => schedaOliveto(x, S.meteoPosti[x.id] || null)).join(''); } }
}
// Sezione Orto per chi ha solo l'oliveto
function viewOrtoVuoto(a) {
  layout(a === 'calendario' ? 'Calendario' : a === 'registra' ? 'Registra' : a === 'lotto' ? 'Lotto' : 'Oggi', `
    <div class="card"><h2>🥬 L'orto</h2>
      <p>Qui trovi l'orto, quando ne avrai uno. Per ora con il sito segui solo l'oliveto: lo trovi toccando <strong>🫒 Oliveto</strong> qui sopra.</p>
      <p class="muted piccolo">Se vuoi coltivare anche un orto, puoi chiedere un lotto a Torvaianica.</p>
      <div class="riga-btn"><button type="button" class="btn" data-sez-vai="oliveto">🫒 Vai all'oliveto</button><a class="btn secondario" href="#/posto/nuovo">🌱 Voglio un orto</a></div></div>`,
    { attivo: a === 'calendario' ? 'calendario' : a === 'registra' ? 'registra' : a === 'lotto' ? 'lotto' : 'oggi', senzaLotto: true });
  const b = document.querySelector('[data-sez-vai]'); if (b) b.onclick = () => { cambiaSezione('oliveto'); vai('#/'); };
}
// Pagina del lotto quando è un oliveto: niente filari e niente schema, solo la scheda
function viewOliveto(l) {
  layout(l.nome, `<div id="oliveti">${schedaOliveto(l, (S.meteoPosti || {})[l.id] || null)}</div>
    <p class="muted piccolo centro-testo">Un oliveto non ha filari da disegnare: il sito segue il posto, il meteo e i lavori dell'anno.</p>`, { attivo: 'lotto' });
  if (!(S.meteoPosti || {})[l.id] && l.lat != null) caricaMeteoLuogo(Number(l.lat), Number(l.lon)).then((m) => { if (!m) return; S.meteoPosti = { ...(S.meteoPosti || {}), [l.id]: m }; const b = document.getElementById('oliveti'); if (b) b.innerHTML = schedaOliveto(l, m); });
}
// "Dove coltivi?": Torvaianica, un oliveto in un altro posto, oppure (più avanti) un orto in un altro posto
function viewNuovoPosto(q) {
  const cosa = q.get('cosa') || ''; const indietro = S.lotti.length ? '#/altro' : '#/';
  if (cosa !== 'oliveto') return layout('Dove coltivi?', `
    <div class="card"><p>Scegli cosa vuoi seguire con il sito.</p></div>
    <div class="menu">
      <a class="card voce" href="#/"><span>🌱</span>Un lotto a Torvaianica<small>Scegli il lotto sulla piantina e configura filari, piano e calendario</small></a>
      <a class="card voce" href="#/posto/nuovo?cosa=oliveto"><span>🫒</span>Un oliveto, in un altro posto<small>Indichi dove si trova: il sito segue meteo, sole, vento e i lavori dell'anno. Niente filari da disegnare</small></a>
      <div class="card voce spenta"><span>🏡</span>Un orto in un altro posto<small>In arrivo: per ora filari, piantina e calendario sono fatti sul terreno di Torvaianica</small></div>
    </div>`, { indietro, attivo: 'altro', senzaLotto: true });
  let pos = null;
  layout('Nuovo oliveto', `
    <form class="card" id="fOliveto">
      <label>Come lo chiami<input id="olNome" maxlength="40" required placeholder="es. Oliveto di casa"></label>
      <label>Paese o località<input id="olLuogo" maxlength="60" required placeholder="es. Larino (CB)"></label>
      <div class="etichetta">Dove si trova</div>
      <button type="button" class="btn secondario grande" id="olGps">📍 Sono nell'oliveto adesso: usa la posizione del telefono</button>
      <label>Oppure incolla il link di Google Maps, o le coordinate<input id="olLink" placeholder="es. 41.80012, 14.91234"></label>
      <p class="muted piccolo">Su Google Maps: tieni premuto sul punto dell'oliveto, poi tocca le coordinate che compaiono in alto per copiarle e incollale qui. I link corti (maps.app.goo.gl) non li so leggere: usa le coordinate.</p>
      <div id="olPos" class="consiglio">Posizione non ancora indicata.</div>
      <div class="t-due"><label>Quante piante<input id="olPiante" type="number" min="1" max="100000" inputmode="numeric" placeholder="es. 120"></label>
        <label>Anno di impianto<input id="olAnno" type="number" min="1800" max="${oggi().slice(0, 4)}" inputmode="numeric" placeholder="es. 1995"></label></div>
      <label>Varietà (se la sai)<input id="olVar" maxlength="60" placeholder="es. Gentile di Larino, Leccino"></label>
      <button class="btn grande" type="submit">Crea l'oliveto</button>
      <p class="muted piccolo">La posizione serve solo per meteo, sole e vento. La vedi tu e l'amministratore del sito.</p>
    </form>`, { indietro: '#/posto/nuovo', attivo: 'altro', senzaLotto: true });
  const mostra = () => { document.getElementById('olPos').innerHTML = pos ? `Posizione: <strong>${pos.lat.toFixed(5)}, ${pos.lon.toFixed(5)}</strong> · <a href="${linkMappa(pos.lat, pos.lon)}" target="_blank" rel="noopener">controlla su Google Maps</a>` : 'Posizione non ancora indicata.'; };
  document.getElementById('olLink').oninput = (e) => { const p = leggiPosizione(e.target.value); if (p) { pos = p; mostra(); } };
  document.getElementById('olGps').onclick = () => { if (!navigator.geolocation) return toast('Questo telefono non dà la posizione: incolla le coordinate', 'errore');
    toast('Cerco la posizione…'); navigator.geolocation.getCurrentPosition((g) => { pos = { lat: g.coords.latitude, lon: g.coords.longitude }; mostra(); toast('Posizione presa ✓'); },
      () => toast('Non riesco a leggere la posizione: controlla il permesso, oppure incolla le coordinate', 'errore'), { enableHighAccuracy: true, timeout: 15000 }); };
  document.getElementById('fOliveto').onsubmit = async (e) => { e.preventDefault(); if (!pos) return toast('Indica dove si trova l\'oliveto', 'errore');
    const v = (id) => document.getElementById(id).value.trim();
    e.submitter.disabled = true;
    const r = await conErrore(() => db.creaOliveto({ nome: v('olNome'), luogo: v('olLuogo'), lat: pos.lat, lon: pos.lon, piante: Number(v('olPiante')) || null, varieta: v('olVar') || null, anno: Number(v('olAnno')) || null }));
    if (r && r.manca) { e.submitter.disabled = false; return toast('Questa funzione non è ancora attiva: serve un aggiornamento del database (file aggiornamento-posti.sql).', 'errore'); }
    if (r) { S.lotti = []; S.dati = null; S.meteo = null; toast('Oliveto creato ✓'); vai('#/'); } else e.submitter.disabled = false; };
}

// ---------------------------------------------------------------------
// "HO SBAGLIATO QUALCOSA? CORREGGIMI": le correzioni di chi coltiva, per migliorare i consigli
// ---------------------------------------------------------------------
async function viewCorreggi(q) {
  const opz = { indietro: '#/altro', attivo: 'altro', senzaLotto: true };
  layout('Correggimi', '<div class="card vuoto">Carico…</div>', opz);
  const tutte = await db.suggerimenti().catch(() => undefined);
  if (location.hash.split('?')[0] !== '#/correggi') return;
  if (tutte === undefined) return layout('Correggimi', '<div class="card vuoto">Serve la connessione.</div>', opz);
  if (tutte === null) return layout('Correggimi', '<div class="card evidenza">Per usare le correzioni va eseguito una volta l\'aggiornamento del database (file <code>aggiornamento-posti.sql</code>).</div>', opz);
  const admin = isAdmin(); const io = S.sessione.user.id;
  const persone = admin ? ((await db.profili().catch(() => [])) || []) : [];
  const chi = (id) => { const p = persone.find((x) => x.id === id); return p ? (p.nome || p.email) : 'Qualcuno'; };
  const nomeL = (id) => S.lotti.find((l) => l.id === id)?.nome || '';
  const mie = S.lotti.filter((l) => l.assegnato_a === io);
  const riga = (x) => `<div class="card ${x.stato === 'fatto' ? 'spenta-poco' : ''}">
    <div class="riga-tit"><strong>${admin && x.utente_id !== io ? esc(chi(x.utente_id)) : 'Tu'}${x.argomento ? ' · ' + esc(x.argomento) : ''}</strong><span class="pill ${x.stato === 'fatto' ? '' : 'gialla'}">${x.stato === 'fatto' ? '✓ recepita' : 'in attesa'}</span></div>
    <div class="muted piccolo">${fData(x.creato_il.slice(0, 10))}${x.lotto_id ? ' · ' + esc(nomeL(x.lotto_id)) : ''}</div>
    <p>${esc(x.testo)}</p>${x.risposta ? `<div class="consiglio">💬 ${esc(x.risposta)}</div>` : ''}
    ${admin && eOliveto(S.lotti.find((l) => l.id === x.lotto_id)) ? `<div class="riga-btn"><button class="btn secondario piccolo-btn" data-go="#/tempi?lotto=${x.lotto_id}&da=correggi">📅 Cambia i tempi di questo oliveto</button><button class="btn secondario piccolo-btn" data-go="#/popola?lotto=${x.lotto_id}&da=correggi">📥 Cambia i suoi dati</button></div>` : ''}
    ${admin ? `<form data-risp="${x.id}"><label>Risposta (se vuoi)<input name="r" maxlength="500" value="${esc(x.risposta || '')}" placeholder="es. Grazie, ho spostato la potatura a marzo"></label>
      <div class="riga-btn"><button class="btn piccolo-btn" type="submit">${x.stato === 'fatto' ? 'Salva la risposta' : '✓ Segna come recepita'}</button><button type="button" class="btn pericolo piccolo-btn" data-via-sugg="${x.id}">Elimina</button></div></form>`
      : x.stato !== 'fatto' ? `<button class="link" data-via-sugg="${x.id}">Ritira</button>` : ''}</div>`;
  const mieiOliveti = mie.filter(eOliveto);
  layout('Correggimi', `
    ${mieiOliveti.map((l) => `<div class="card evidenza"><strong>📅 Le date di ${esc(l.nome)} non tornano?</strong><p class="piccolo">Potatura, concime, rame, mosca e raccolta le cambi tu, subito: il calendario si aggiorna appena salvi.</p><button class="btn" data-go="#/tempi?lotto=${l.id}">Cambia i tempi dell'oliveto</button></div>`).join('')}
    <div class="card"><h2>✍️ Ho sbagliato qualcosa? Correggimi</h2>
      <p>Se un consiglio, una data o un lavoro non tornano con la tua esperienza, scrivilo qui con parole tue. Chi coltiva da anni un posto ne sa più di qualunque tabella.</p>
      <form id="fSugg">
        <label>Di cosa si tratta<select id="sArg">${['Oliveto', 'Date di semina o raccolta', 'Lavori e trattamenti', 'Meteo e avvisi', 'Altro'].map((a) => `<option ${a === (q.get('arg') || '') ? 'selected' : ''}>${a}</option>`).join('')}</select></label>
        ${mie.length > 1 ? `<label>Quale posto<select id="sLotto"><option value="">Tutti</option>${mie.map((l) => `<option value="${l.id}" ${String(l.id) === q.get('lotto') ? 'selected' : ''}>${esc(l.nome)}</option>`).join('')}</select></label>` : ''}
        <label>Cosa non torna, e come fai tu<textarea id="sTesto" rows="5" maxlength="1500" required placeholder="es. Da noi le olive si raccolgono a fine ottobre, non a metà. E la potatura la facciamo a marzo, perché a febbraio gela ancora."></textarea></label>
        <button class="btn grande" type="submit">Invia la correzione</button>
        <p class="muted piccolo">La legge chi gestisce il sito e la usa per correggere consigli e lavori: quando viene recepita lo vedi qui sotto, con la risposta. Le date dell'oliveto invece le cambi tu da solo, subito.</p>
      </form></div>
    ${tutte.length ? `<h2 class="sez">${admin ? 'Correzioni ricevute' : 'Le tue correzioni'} (${tutte.length})</h2>${tutte.map(riga).join('')}` : ''}`, opz);
  document.getElementById('fSugg').onsubmit = async (e) => { e.preventDefault(); const testo = document.getElementById('sTesto').value.trim(); if (testo.length < 3) return;
    const sl = document.getElementById('sLotto'); const lotto = sl ? Number(sl.value) || null : (mie.length === 1 ? mie[0].id : null);
    e.submitter.disabled = true;
    const r = await conErrore(() => db.inserisci('suggerimenti', { argomento: document.getElementById('sArg').value, testo, lotto_id: lotto }));
    if (r) { toast('Grazie: correzione inviata ✓'); render(); } else e.submitter.disabled = false; };
  $app.querySelectorAll('[data-risp]').forEach((f) => (f.onsubmit = async (e) => { e.preventDefault();
    if (await conErrore(() => db.aggiorna('suggerimenti', Number(f.dataset.risp), { stato: 'fatto', risposta: f.elements.r.value.trim() || null }))) { toast('Segnata ✓'); render(); } }));
  $app.querySelectorAll('[data-via-sugg]').forEach((b) => (b.onclick = async () => { if (!(await chiedi('Eliminare questa correzione?', 'Elimina'))) return;
    if (await conErrore(() => db.elimina('suggerimenti', Number(b.dataset.viaSugg))) !== undefined) { toast('Eliminata'); render(); } }));
}

// ---------------------------------------------------------------------
// DIARIO CON LE FOTO
// ---------------------------------------------------------------------
const FILE_SQL_NUOVO = 'aggiornamento-diario-bilancio-avvisi.sql';
async function viewDiario(q) {
  const lotti = lottiVisibili();
  const opz = { indietro: '#/altro', attivo: 'altro' };
  if (!lotti.length) return layout('Diario con le foto', '<div class="card vuoto">Serve un lotto assegnato.</div>', opz);
  layout('Diario con le foto', '<div class="card vuoto">Carico il diario…</div>', opz);
  const ids = lotti.map((l) => l.id);
  const righe = await db.diario(ids).catch(() => undefined);
  if (location.hash.split('?')[0] !== '#/diario') return;
  if (righe === undefined) return layout('Diario con le foto', '<div class="card vuoto">Per vedere il diario serve la connessione.</div>', opz);
  if (righe === null) return layout('Diario con le foto', `<div class="card evidenza">Per usare il diario va eseguito una volta l'aggiornamento del database (file <code>${FILE_SQL_NUOVO}</code>).</div>`, opz);
  const d = S.dati; const og = oggi();
  const fCol = q.get('coltura'); const fFil = q.get('filare');
  const colSel = fCol && d.colture.find((c) => String(c.id) === fCol);
  const lotto = (colSel && lotti.find((l) => l.id === colSel.lotto_id)) || lotti.find((l) => l.assegnato_a === S.profilo?.id) || lotti[0];
  const nomeFil = (id) => d.filari.find((f) => f.id === id)?.nome || '';
  const nomeCol = (c) => `${R.infoColtura(c.specie).nome}${c.varieta ? ' ' + c.varieta : ''}`;
  const dove = (x) => { const c = x.coltura_id && d.colture.find((y) => y.id === x.coltura_id);
    return c ? `${R.infoColtura(c.specie).icona} ${esc(nomeCol(c))} · ${esc(nomeFil(c.filare_id))}` : x.filare_id ? esc(nomeFil(x.filare_id)) : 'Tutto il lotto'; };
  const giornoDi = (x) => { const c = x.coltura_id && d.colture.find((y) => y.id === x.coltura_id); if (!c || c.stato === 'programmata') return '';
    const g = R.giorniTra(c.data_impianto, x.data); return g >= 0 ? ` · giorno ${g}` : ''; };
  const lista = righe.filter((x) => (!fCol || String(x.coltura_id) === fCol) && (!fFil || String(x.filare_id) === fFil));
  // I tempi veri: dal giorno in cui hai piantato al primo raccolto segnato
  const tempi = {};
  for (const c of d.colture) { if (!ids.includes(c.lotto_id) || c.stato === 'programmata') continue;
    const primo = d.raccolti.filter((r) => r.coltura_id === c.id).map((r) => r.data).sort()[0]; if (!primo) continue;
    const g = R.giorniTra(c.data_impianto, primo); if (g <= 0) continue; (tempi[c.specie] = tempi[c.specie] || []).push(g); }
  const righeTempi = Object.entries(tempi).map(([k, gs]) => { const c = R.infoColtura(k); const medio = Math.round(gs.reduce((a, b) => a + b, 0) / gs.length); const stima = R.COLTURE[k] ? R.COLTURE[k].giorni[0] : null;
    return `<p class="piccolo">${c.icona} <strong>${esc(c.nome)}:</strong> primo raccolto dopo <strong>${medio} giorni</strong>${gs.length > 1 ? ` (media di ${gs.length} colture)` : ''}${stima ? ` · il sito ne stima ${stima}${Math.abs(medio - stima) >= 10 ? (medio < stima ? ': da te arriva prima' : ': da te arriva dopo') : ''}` : ''}</p>`; });
  const colture = d.colture.filter((c) => c.lotto_id === lotto.id && c.stato !== 'finita'); const filari = d.filari.filter((f) => f.lotto_id === lotto.id);
  const o = (v, t, sel) => `<option value="${v}" ${sel ? 'selected' : ''}>${t}</option>`;
  const mesi = []; for (const x of lista) { const m = x.data.slice(0, 7); if (!mesi.length || mesi[mesi.length - 1][0] !== m) mesi.push([m, []]); mesi[mesi.length - 1][1].push(x); }
  layout('Diario con le foto', `
    <div class="card"><p>Una foto ogni tanto, sempre dallo stesso punto: dopo qualche mese vedi come sono cresciute le piante. Le foto restano nel tuo lotto, le vede solo chi lo gestisce.</p>
      ${fCol || fFil ? `<p class="piccolo"><span class="pill">${fCol && colSel ? esc(nomeCol(colSel)) : esc(nomeFil(Number(fFil)))}</span> <button class="link" data-go="#/diario">Vedi tutto</button></p>` : ''}</div>
    <details class="card tendina" id="dNuova" ${q.get('nuova') || !righe.length ? 'open' : ''}><summary>📷 Nuova foto</summary>
      <form id="fDiario">
        <label class="btn secondario grande foto-btn">📷 Scatta o scegli la foto<input type="file" id="dFoto" accept="image/*" hidden></label>
        <div id="dAnteprima"></div>
        ${lotti.length > 1 ? `<p class="muted piccolo">Lotto: ${esc(lotto.nome)}</p>` : ''}
        <label>Cosa hai fotografato<select id="dDove">${o('lotto', 'Tutto il lotto', !colSel && !fFil)}
          ${colture.length ? `<optgroup label="Una coltura">${colture.map((c) => o('c' + c.id, `${esc(nomeCol(c))} · ${esc(nomeFil(c.filare_id))}`, colSel && colSel.id === c.id)).join('')}</optgroup>` : ''}
          ${filari.length ? `<optgroup label="Un filare">${filari.map((f) => o('f' + f.id, esc(f.nome), String(f.id) === fFil)).join('')}</optgroup>` : ''}</select></label>
        <label>Quando<input type="date" id="dData" value="${og}" max="${og}" required></label>
        <label>Nota (se vuoi)<input id="dNota" maxlength="200" placeholder="es. primi fiori, foglie gialle in basso"></label>
        <button class="btn grande" type="submit">Salva nel diario</button>
      </form></details>
    ${righeTempi.length ? `<details class="card tendina"><summary>⏱️ I tuoi tempi veri <span class="muted piccolo">dal trapianto al primo raccolto</span></summary>
      <p class="muted piccolo">Calcolati da quello che hai segnato: data di impianto e primo raccolto. Più stagioni registri, più sono affidabili.</p>${righeTempi.join('')}</details>` : ''}
    ${lista.length ? mesi.map(([m, xs]) => `<h2 class="sez">${R.MESI[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}</h2>
      <div class="diario-griglia">${xs.map((x) => `<figure class="diario-voce" data-voce="${x.id}"><div class="diario-foto" data-foto-id="${x.id}"></div>
        <figcaption><strong>${fData(x.data)}</strong>${giornoDi(x)}<br><span class="piccolo">${dove(x)}</span>${x.nota ? `<br><span class="piccolo">${esc(x.nota)}</span>` : ''}
        <button class="link" data-via-foto="${x.id}">Elimina</button></figcaption></figure>`).join('')}</div>`).join('')
      : '<div class="card vuoto">Nessuna foto ancora.</div>'}
    ${lista.length > 12 ? '<button class="btn secondario grande" id="dAltre">Mostra altre foto</button>' : ''}`, opz);

  // le foto si scaricano a gruppi di 12
  let caricate = 0;
  const caricaGruppo = async () => { const gruppo = lista.slice(caricate, caricate + 12); caricate += gruppo.length;
    const foto = await db.fotoDiario(gruppo.map((x) => x.id)).catch(() => []);
    for (const f of foto) { const el = $app.querySelector(`[data-foto-id="${f.id}"]`); if (el && /^data:image\//.test(f.foto)) el.innerHTML = `<img src="${f.foto}" alt="Foto del ${fData(gruppo.find((x) => x.id === f.id)?.data || og)}" loading="lazy">`; }
    const b = document.getElementById('dAltre'); if (b && caricate >= lista.length) b.remove(); };
  if (lista.length) caricaGruppo();
  const ba = document.getElementById('dAltre'); if (ba) ba.onclick = caricaGruppo;
  $app.querySelectorAll('.diario-foto').forEach((el) => (el.onclick = () => { const img = el.querySelector('img'); if (!img) return;
    const v = document.createElement('div'); v.className = 'velo sopra'; v.innerHTML = `<div class="card dialogo alto"><img src="${img.src}" alt="" class="locandina"><button class="btn secondario grande" data-chiudi>Chiudi</button></div>`;
    v.onclick = (e) => { if (e.target === v || e.target.closest('[data-chiudi]')) v.remove(); }; document.body.appendChild(v); }));
  let foto = null;
  document.getElementById('dFoto').onchange = async (e) => { const f = e.target.files[0]; if (!f) return;
    try { foto = await rimpicciolisci(f, 1100, 0.68); if (foto.length > 580000) foto = await rimpicciolisci(f, 800, 0.6); } catch { foto = null; return toast('Non riesco a leggere l\'immagine', 'errore'); }
    document.getElementById('dAnteprima').innerHTML = `<img src="${foto}" alt="Anteprima" class="locandina">`; };
  document.getElementById('fDiario').onsubmit = async (e) => {
    e.preventDefault(); if (!foto) return toast('Prima scatta o scegli la foto', 'errore');
    const dv = document.getElementById('dDove').value; const c = dv.startsWith('c') ? d.colture.find((y) => y.id === Number(dv.slice(1))) : null;
    const riga = { lotto_id: lotto.id, data: document.getElementById('dData').value, nota: document.getElementById('dNota').value.trim() || null, foto,
      coltura_id: c ? c.id : null, filare_id: c ? c.filare_id : dv.startsWith('f') ? Number(dv.slice(1)) : null };
    e.submitter.disabled = true;
    const r = await conErrore(() => db.inserisci('diario', riga));
    if (r) { toast('Foto salvata ✓'); render(); } else e.submitter.disabled = false;
  };
  $app.querySelectorAll('[data-via-foto]').forEach((b) => (b.onclick = async () => {
    if (!(await chiedi('Eliminare questa foto dal diario? Non si può recuperare.', 'Elimina'))) return;
    if (await conErrore(() => db.elimina('diario', Number(b.dataset.viaFoto))) !== undefined) { toast('Eliminata'); render(); }
  }));
}

// ---------------------------------------------------------------------
// BILANCIO (solo amministratore)
// ---------------------------------------------------------------------
const QUOTA_LOTTO = 400;   // euro l'anno che paga ogni lotto (l'area di prova no)
const CATEGORIE = { entrata: ['Quota lotto', 'Anticipo', 'Vendita prodotti', 'Altro'], uscita: ['Affitto del terreno', 'Bolletta della corrente (pozzo)', 'IMU', 'Acqua e irrigazione', 'Piantine e semi', 'Concimi e terriccio', 'Attrezzi', 'Carburante', 'Altro'] };
// Per ogni voce di spesa, il modo più semplice di spendere meno (consigli pratici generali)
const RISPARMIO = {
  'Piantine e semi': 'Fave, piselli, fagioli, zucchine, insalate e ravanelli riescono bene dal seme, che costa una frazione della piantina. E da qualche pianta puoi tenerti i semi per l\'anno dopo.',
  'Concimi e terriccio': 'Il compost fatto bene sostituisce buona parte del concime comprato: con gli scarti di più lotti il cumulo viene grande.',
  'Bolletta della corrente (pozzo)': 'Ogni ora di pompa è bolletta: goccia con la centralina all\'alba invece del tubo, e paglia sul terreno d\'estate per bagnare meno.',
  'Acqua e irrigazione': 'Tubo a goccia e raccordi comprati una volta sola per tutti i lotti costano meno. Controlla perdite e gocciolatori intasati prima di ricomprare.',
  'Attrezzi': 'Gli attrezzi che si usano poche volte l\'anno (motozappa, decespugliatore) conviene tenerli in comune o noleggiarli a giornata.',
  'Carburante': 'Raggruppa i lavori a motore nella stessa giornata, e dove puoi pacciama: meno erba da tagliare.',
  'Affitto del terreno': 'È una spesa fissa: pesa meno su ognuno quando tutti i lotti sono assegnati.',
  IMU: 'È una spesa fissa: pesa meno su ognuno quando tutti i lotti sono assegnati.',
};
// Ortaggi che vengono bene dal seme messo direttamente in terra o in un vasetto, senza comprare la piantina
const FACILI_DA_SEME = ['fava', 'pisello', 'fagiolo', 'fagiolino', 'zucchina', 'zucca', 'cetriolo', 'lattuga', 'ravanello', 'bietola', 'spinacio', 'rucola', 'carota', 'cime_di_rapa', 'prezzemolo', 'basilico', 'mais', 'anguria', 'melone'];
function viewRisparmiare() {
  const uid = S.sessione.user.id; const mieiId = new Set(S.lotti.filter((l) => l.assegnato_a === uid).map((l) => l.id));
  const mie = S.dati.colture.filter((c) => mieiId.has(c.lotto_id));
  const nome = (k) => (R.COLTURE[k] ? R.COLTURE[k].nome.split(/ \(| \//)[0].toLowerCase() : k);
  const daPiantina = [...new Set(mie.filter((c) => (c.tipo_impianto || 'piantina') === 'piantina' && FACILI_DA_SEME.includes(c.specie)).map((c) => c.specie))];
  const perSemi = [...new Set(mie.filter((c) => c.stato !== 'finita' && ['fava', 'pisello', 'fagiolo', 'fagiolino', 'pomodoro', 'peperone', 'peperoncino', 'lattuga', 'basilico', 'prezzemolo'].includes(c.specie)).map((c) => c.specie))];
  const passo = (ic, tit, testo, link, etich) => `<div class="card"><h2>${ic} ${tit}</h2><p>${testo}</p>${link ? `<button class="btn secondario piccolo-btn" data-go="${link}">${etich}</button>` : ''}</div>`;
  layout('Risparmiare', `
    <div class="card evidenza"><strong>💶 Dove si risparmia davvero</strong><p class="piccolo">Affitto, corrente del pozzo e tasse sono fissi. Il resto si può ridurre parecchio: qui sotto, dal più pesante al meno pesante.</p></div>
    ${daPiantina.length ? `<div class="card"><h2>🌱 Nel tuo orto</h2><p>Hai messo da piantina: <strong>${esc(daPiantina.map(nome).join(', '))}</strong>. Sono ortaggi che riescono bene anche dal seme: la prossima volta puoi provare così e spendere molto meno.</p>
      <button class="btn secondario piccolo-btn" data-go="#/terra?apri=semi">Come si fa dal seme</button></div>` : ''}
    ${perSemi.length ? `<div class="card"><h2>🫘 Semi da tenere</h2><p>Di quello che hai adesso, puoi lasciare qualche pianta per i semi dell'anno prossimo: <strong>${esc(perSemi.map(nome).join(', '))}</strong>.</p>
      <button class="btn secondario piccolo-btn" data-go="#/terra?apri=propri">Come si tengono i semi</button></div>` : ''}
    ${passo('1️⃣', 'Piantine: compra solo quelle difficili', 'Pomodori, peperoni e melanzane dal seme sono lunghi: lì la piantina conviene. Fave, piselli, fagioli, zucchine, insalate e ravanelli invece vengono bene dal seme, e una bustina costa quanto due o tre piantine.', '#/adesso', 'Cosa posso seminare adesso')}
    ${passo('2️⃣', 'Tieni i tuoi semi', 'Fave, piselli, fagioli, pomodori e insalate: lasci maturare qualche pianta e hai i semi gratis. Non funziona con le varietà con scritto F1 sulla bustina, e con zucchine e zucche se ne coltivi di tipi diversi vicini.', '#/terra?apri=propri', 'Quali semi si tengono')}
    ${passo('3️⃣', 'Compost al posto del concime', 'Un cumulo fatto bene, a strati di verde e marrone, sostituisce buona parte del concime comprato. In più lotti gli scarti bastano per un cumulo che scalda.', '#/terra?apri=compost', 'Come si fa il compost')}
    ${passo('4️⃣', 'Meno acqua, meno corrente', 'Con il pozzo ogni ora di pompa è bolletta. La goccia con la centralina all\'alba spreca molto meno del tubo, e uno strato di paglia d\'estate riduce le bagnature.', '#/terra?apri=paglia', 'Quanta paglia serve')}
    ${passo('5️⃣', 'Meno trattamenti', 'Rotazione e ortaggi vicini che si aiutano tengono lontane malattie e insetti: meno prodotti da comprare. Il piano del sito ne tiene già conto.', '#/guida', 'Apri la guida')}
    ${passo('6️⃣', 'Comprate insieme', 'Paglia, letame, tubo a goccia e piantine presi in gruppo, una volta sola, costano meno che comprati da ognuno per conto suo. E gli attrezzi che servono poche volte si possono tenere in comune.', '', '')}
    ${isAdmin() ? '<button class="btn grande" data-go="#/bilancio">💶 Guarda dove spendi nel bilancio</button>' : ''}
    <p class="muted piccolo">Sono consigli pratici generali, non conti fatti sui tuoi acquisti: quanto risparmi davvero dipende dai prezzi della tua zona.</p>`, { indietro: '#/altro', attivo: 'altro' });
}
async function viewBilancio(q) {
  const opz = { indietro: '#/altro', attivo: 'altro' };
  layout('Bilancio', '<div class="card vuoto">Carico il bilancio…</div>', opz);
  const tutti = await db.movimenti().catch(() => undefined);
  if (location.hash.split('?')[0] !== '#/bilancio') return;
  if (tutti === undefined) return layout('Bilancio', '<div class="card vuoto">Per vedere il bilancio serve la connessione.</div>', opz);
  if (tutti === null) return layout('Bilancio', `<div class="card evidenza">Per usare il bilancio va eseguito una volta l'aggiornamento del database (file <code>${FILE_SQL_NUOVO}</code>).</div>`, opz);
  const og = oggi(); const annoOra = Number(og.slice(0, 4));
  const anni = [...new Set([annoOra, ...tutti.map((m) => Number(m.data.slice(0, 4)))])].sort((a, b) => b - a);
  const anno = Number(q.get('anno')) || annoOra;
  const lista = tutti.filter((m) => m.data.startsWith(String(anno)));
  const som = (xs) => xs.reduce((t, m) => t + Number(m.importo), 0);
  const ent = lista.filter((m) => m.verso === 'entrata'); const usc = lista.filter((m) => m.verso === 'uscita');
  const saldo = som(ent) - som(usc);
  const perCat = (xs) => Object.entries(xs.reduce((o, m) => { o[m.categoria] = (o[m.categoria] || 0) + Number(m.importo); return o; }, {})).sort((a, b) => b[1] - a[1]);
  const nomeL = (id) => S.lotti.find((l) => l.id === id)?.nome || '';
  const quote = S.lotti.filter((l) => !eProva(l) && !eFuori(l)).map((l) => ({ l, pagato: som(ent.filter((m) => m.lotto_id === l.id && (m.categoria === 'Quota lotto' || m.categoria === 'Anticipo'))) }));
  const mod = q.get('modifica') ? tutti.find((m) => String(m.id) === q.get('modifica')) : null;
  const verso0 = mod ? mod.verso : (q.get('verso') === 'uscita' ? 'uscita' : 'entrata');
  const opzCat = (v, sel) => CATEGORIE[v].map((c) => `<option ${c === sel ? 'selected' : ''}>${esc(c)}</option>`).join('');
  layout('Bilancio', `
    <div class="card"><div class="riga-tit"><strong>Anno</strong><select id="bAnno" class="stretto">${anni.map((a) => `<option ${a === anno ? 'selected' : ''}>${a}</option>`).join('')}</select></div>
      <div class="bil-tre"><div><span class="muted piccolo">Entrate</span><strong class="bil-su">${euro(som(ent))}</strong></div><div><span class="muted piccolo">Uscite</span><strong class="bil-giu">${euro(som(usc))}</strong></div>
        <div><span class="muted piccolo">Saldo</span><strong class="${saldo >= 0 ? 'bil-su' : 'bil-giu'}">${saldo >= 0 ? '' : '− '}${euro(Math.abs(saldo))}</strong></div></div>
      <p class="muted piccolo">Lo vedi solo tu, come amministratore. Sono i conti che scrivi qui: il sito non incassa e non paga niente.</p></div>
    ${usc.length ? (() => { const tot = som(usc); const nLotti = quote.length || 1; const pc = perCat(usc);
      return `<div class="card"><h2>💡 Dove vanno i soldi nel ${anno}</h2>
        ${pc.map(([c, v]) => { const p = Math.round((v / tot) * 100); return `<div class="spesa"><div class="riga-tit"><span>${esc(c)}</span><strong>${euro(v)} <span class="muted piccolo">${p}%</span></strong></div><div class="spesa-barra"><span style="width:${Math.max(2, p)}%"></span></div>${RISPARMIO[c] ? `<p class="muted piccolo">${esc(RISPARMIO[c])}</p>` : ''}</div>`; }).join('')}
        <p class="piccolo"><strong>Per ogni lotto:</strong> le spese di quest'anno fanno ${euro(tot / nLotti)} a lotto (${nLotti} lotti), e la quota è ${euro(QUOTA_LOTTO)}. ${tot / nLotti > QUOTA_LOTTO ? 'Le spese superano le quote: o si spende meno, o la quota non basta.' : 'Le quote coprono le spese.'}</p>
        <button class="btn secondario piccolo-btn" data-go="#/risparmiare">Come spendere meno</button></div>`; })() : ''}
    <details class="card tendina" id="bNuovo" ${mod || !lista.length ? 'open' : ''}><summary>${mod ? '✏️ Modifica movimento' : '＋ Nuovo movimento'}</summary>
      <form id="fMov">
        <div class="etichetta">Entrata o uscita</div>
        <div class="scelte" data-gruppo="verso"><button type="button" data-val="entrata" class="${verso0 === 'entrata' ? 'on' : ''}"><span>⬇️</span>Entrata</button><button type="button" data-val="uscita" class="${verso0 === 'uscita' ? 'on' : ''}"><span>⬆️</span>Uscita</button></div>
        <label>Per cosa<select id="bCat">${opzCat(verso0, mod?.categoria)}</select></label>
        <div class="t-due"><label>Quanto (€)<input type="number" id="bImporto" step="0.01" min="0.01" max="999999" required inputmode="decimal" value="${mod ? Number(mod.importo) : ''}"></label>
          <label>Quando<input type="date" id="bData" value="${mod ? mod.data : og}" required></label></div>
        <label>Lotto (se riguarda un lotto)<select id="bLotto"><option value="">Nessuno</option>${S.lotti.map((l) => `<option value="${l.id}" ${mod && mod.lotto_id === l.id ? 'selected' : ''}>${esc(l.nome)}</option>`).join('')}</select></label>
        <label>Da chi o a chi (se vuoi)<input id="bChi" maxlength="60" value="${esc(mod?.chi || '')}" placeholder="es. il nome di chi ha pagato, o il negozio"></label>
        <label>Nota (se vuoi)<input id="bNota" maxlength="200" value="${esc(mod?.nota || '')}"></label>
        <div class="riga-btn"><button class="btn grande" type="submit">${mod ? 'Salva le modifiche' : 'Salva'}</button>${mod ? '<button type="button" class="btn pericolo" id="bVia">Elimina</button>' : ''}</div>
      </form></details>
    <details class="card tendina"><summary>🏡 Quote dei lotti <span class="muted piccolo">${quote.filter((x) => x.pagato >= QUOTA_LOTTO).length} su ${quote.length} in regola</span></summary>
      <p class="muted piccolo">Ogni lotto paga ${euro(QUOTA_LOTTO)} l'anno. Conto "Quota lotto" e "Anticipo" segnati su ogni lotto nel ${anno}. In tutto: versati ${euro(quote.reduce((t, x) => t + x.pagato, 0))} su ${euro(QUOTA_LOTTO * quote.length)}.</p>
      ${quote.map((x) => { const manca = QUOTA_LOTTO - x.pagato;
        return `<div class="riga-tit bil-riga"><span>${esc(x.l.nome)} <span class="muted piccolo">${chiDi(x.l) ? esc(chiDi(x.l)) : 'libero'}</span></span>
          <span class="bil-quota"><strong class="${x.pagato > 0 ? 'bil-su' : 'muted'}">${x.pagato > 0 ? euro(x.pagato) : '—'}</strong><span class="piccolo ${manca > 0 ? 'bil-giu' : 'muted'}">${manca > 0 ? 'mancano ' + euro(manca) : manca < 0 ? 'in regola, ' + euro(-manca) + ' in più' : 'in regola'}</span></span></div>`; }).join('')}</details>
    ${lista.length ? `<details class="card tendina"><summary>📊 Per voce</summary>
      ${ent.length ? `<div class="etichetta">Entrate</div>${perCat(ent).map(([c, v]) => `<div class="riga-tit bil-riga"><span>${esc(c)}</span><strong>${euro(v)}</strong></div>`).join('')}` : ''}
      ${usc.length ? `<div class="etichetta">Uscite</div>${perCat(usc).map(([c, v]) => `<div class="riga-tit bil-riga"><span>${esc(c)}</span><strong>${euro(v)}</strong></div>`).join('')}` : ''}</details>
    <h2 class="sez">Movimenti del ${anno}</h2>
    <div class="card lista">${lista.map((m) => `<a class="att" href="#/bilancio?anno=${anno}&modifica=${m.id}"><span class="att-ic">${m.verso === 'entrata' ? '⬇️' : '⬆️'}</span>
      <span><strong>${esc(m.categoria)}</strong>${m.lotto_id ? ' · ' + esc(nomeL(m.lotto_id)) : ''}<br><span class="muted piccolo">${fData(m.data)}${m.chi ? ' · ' + esc(m.chi) : ''}${m.nota ? ' · ' + esc(m.nota) : ''}</span></span>
      <strong class="${m.verso === 'entrata' ? 'bil-su' : 'bil-giu'}">${m.verso === 'entrata' ? '+' : '−'} ${euro(m.importo)}</strong></a>`).join('')}</div>
    <button class="btn secondario grande" id="bCsv">⬇️ Scarica l'elenco (CSV)</button>` : '<div class="card vuoto">Nessun movimento in questo anno.</div>'}`, opz);
  document.getElementById('bAnno').onchange = (e) => vai(`#/bilancio?anno=${e.target.value}`);
  attivaScelte((gruppo, val) => { if (gruppo === 'verso') document.getElementById('bCat').innerHTML = opzCat(val); });
  document.getElementById('fMov').onsubmit = async (e) => {
    e.preventDefault();
    const importo = Math.round(Number(String(document.getElementById('bImporto').value).replace(',', '.')) * 100) / 100;
    if (!(importo > 0)) return toast('Scrivi quanto', 'errore');
    const riga = { verso: valoreScelta('verso') || verso0, categoria: document.getElementById('bCat').value, importo, data: document.getElementById('bData').value,
      lotto_id: Number(document.getElementById('bLotto').value) || null, chi: document.getElementById('bChi').value.trim() || null, nota: document.getElementById('bNota').value.trim() || null };
    e.submitter.disabled = true;
    const r = await conErrore(() => (mod ? db.aggiorna('movimenti', mod.id, riga) : db.inserisci('movimenti', riga)));
    if (r) { toast('Salvato ✓'); vai(`#/bilancio?anno=${riga.data.slice(0, 4)}`); } else e.submitter.disabled = false;
  };
  const via = document.getElementById('bVia');
  if (via) via.onclick = async () => { if (!(await chiedi('Eliminare questo movimento?', 'Elimina'))) return;
    if (await conErrore(() => db.elimina('movimenti', mod.id)) !== undefined) { toast('Eliminato'); vai(`#/bilancio?anno=${anno}`); } };
  const csv = document.getElementById('bCsv');
  if (csv) csv.onclick = () => scaricaCsv(`bilancio-${anno}.csv`, ['Data', 'Entrata o uscita', 'Voce', 'Importo', 'Lotto', 'Da chi o a chi', 'Nota'],
    [...lista].reverse().map((m) => [m.data, m.verso, m.categoria, String(Number(m.importo).toFixed(2)).replace('.', ','), m.lotto_id ? nomeL(m.lotto_id) : '', m.chi || '', m.nota || '']));
}

// ---------------------------------------------------------------------
// ALTRO, PROFILO
// ---------------------------------------------------------------------
// Pagine "sorelle": nel menu Altro sono un riquadro solo, e dentro ci si sposta con le linguette in cima
const FAMIGLIE = [
  [['#/vendita', 'Prenotazioni'], ['#/cassette', 'Cassette']],
  [['#/meteo', 'Meteo'], ['#/clima', 'Anni passati'], ['#/sole', 'Sole e ombre']],
  [['#/guida', 'Guida'], ['#/consigli', 'Consigli'], ['#/uso', 'Usare il sito']],
];
function linguette() {
  if (sezione() === 'oliveto' || soloFuori()) return '';
  const pp = parametri().parti;   // le pagine-elenco della guida (tecniche, problemi, parole, vicini) contano come "Guida"; le schede dei singoli ortaggi no
  const qui = pp[0] === 'guida' && (pp.length === 1 || ['tecniche', 'problemi', 'parole', 'vicini'].includes(pp[1])) ? '#/guida' : '#/' + pp.join('/'); const f = FAMIGLIE.find((x) => x.some((v) => v[0] === qui));
  return f ? `<nav class="sorelle" aria-label="Pagine vicine">${f.map((v) => `<a href="${v[0]}" class="${v[0] === qui ? 'on' : ''}"${v[0] === qui ? ' aria-current="page"' : ''}>${esc(v[1])}</a>`).join('')}</nav>` : '';
}
// Le voci di Altro che uno apre più spesso: si contano sul telefono, per metterle in cima
const usate = () => { try { return JSON.parse(localStorage.getItem('orto-usate') || '{}'); } catch { return {}; } };
const contaUso = (href) => { try { const u = usate(); u[href] = (u[href] || 0) + 1; localStorage.setItem('orto-usate', JSON.stringify(u)); } catch { /* pazienza */ } };

function viewAltro(q) {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.navigator.standalone;
  const ol = sezione() === 'oliveto'; const orto = !ol; const terreno = orto && !soloFuori(); const adm = isAdmin() && orto;
  const haOliveto = S.lotti.some((x) => eOliveto(x) && (isAdmin() || x.assegnato_a === S.sessione.user.id));
  // gruppo, icona, nome, descrizione (quattro o cinque parole), indirizzo, si vede?
  const voci = [
    ['Gestione del terreno', '🛠️', 'Amministrazione', 'Lotti, persone, richieste', '#/admin', adm],
    ['Gestione del terreno', '💶', 'Bilancio', 'Quote e spese del terreno', '#/bilancio', adm],
    ['Ogni giorno', '🌱', 'Cosa piantare adesso', 'Semi e piantine del periodo', '#/adesso', orto],
    ['Ogni giorno', '🌦️', terreno ? 'Meteo e sole' : 'Meteo', terreno ? 'Previsioni, luce e ombre' : 'Ultimi 7 giorni e prossimi 7', '#/meteo', true],
    ['Ogni giorno', '🔔', 'Notifiche', 'Avvisi sul telefono', '#/notifiche', true],
    [ol ? 'Il mio oliveto' : 'Il mio orto', '📊', ol ? 'Le olive raccolte' : 'I miei raccolti', 'Chili, grafici e foto', '#/raccolti', true],
    [ol ? 'Il mio oliveto' : 'Il mio orto', '📷', 'Diario con le foto', 'Foto con la data', '#/diario', true],
    ['Il mio orto', '🍂', 'Terra e semi', 'Compost, sovescio, concime, semi', '#/terra', orto],
    ['Il mio orto', '💧', 'Acqua e irrigazione', 'Dal rubinetto ai filari', '#/acqua', terreno],
    [ol ? 'Il mio oliveto' : 'Il mio orto', '🔁', 'Lavori ripetuti', 'Concime e trattamenti a cadenza', '#/ricorrenze', true],
    ['Il mio orto', '💶', 'Risparmiare', 'Dove spendere meno', '#/risparmiare', orto],
    ['Vendere e incontrarsi', '🧺', 'Vendita', 'Prenotazioni e cassette', '#/vendita', orto],
    ['Vendere e incontrarsi', '🎪', 'Eventi', 'Fiere e mercatini vicini', '#/eventi', orto],
    ['Vendere e incontrarsi', '📍', 'Dove siamo', 'Indirizzo e strada', '#/dove', orto],
    ['Imparare', '📖', orto ? 'Guida e consigli' : 'Guida', orto ? 'Ortaggi, vicini, consigli' : 'Come si coltiva', '#/guida', true],
    ['Imparare', '🧭', 'Come si usa il sito', 'Tutto in poche righe', '#/uso', ol],
    ['Olive e altri posti', '🫒', 'Aggiungi un oliveto', 'In un altro posto', '#/posto/nuovo', true],
    ['Olive e altri posti', '📥', 'Popola i dati', 'Quello che sai dell\'oliveto', '#/popola', haOliveto],
    ['Io e il sito', '👤', 'Il mio profilo', 'Nome, password, uscita', '#/profilo', true],
    ['Io e il sito', '✍️', 'Correggimi', isAdmin() ? 'Correzioni da leggere' : 'Segnala un errore', '#/correggi', true],
  ].filter((v) => v[5]);
  const gruppi = [...new Set(voci.map((v) => v[0]))];
  // in cima le quattro più aperte da questo telefono; finché non si sa, quelle che servono più spesso
  const conta = usate(); const solite = ['#/adesso', '#/raccolti', '#/terra', '#/meteo'];
  const piu = [...voci].filter((v) => conta[v[4]] || solite.includes(v[4])).sort((a, b) => (conta[b[4]] || 0) - (conta[a[4]] || 0) || solite.indexOf(a[4]) - solite.indexOf(b[4])).slice(0, 4);
  layout('Altro', `
    ${barraCerca((q && q.get('q')) || '')}<div class="menu" id="cercaEsito"></div>
    <div class="menu" id="menuAltro">
      ${piu.length >= 3 ? `<nav class="piu-usate" aria-label="Le più usate"><span>Le più usate</span>${piu.map((v) => `<a href="${v[4]}">${esc(v[2])}</a>`).join('')}</nav>` : ''}
      ${gruppi.map((g) => `<h2 class="sez menu-tit">${esc(g)}</h2>${voci.filter((v) => v[0] === g).map((v, k, tutte) => `<a class="card voce${tutte.length % 2 && k === tutte.length - 1 ? ' larga' : ''}" href="${v[4]}"><span>${v[1]}</span><span class="voce-testo">${esc(v[2])}<small>${esc(v[3])}</small></span></a>`).join('')}`).join('')}
    </div>
    ${S.installa ? '<button class="btn secondario grande" id="installa">📲 Installa sulla schermata Home</button>' : ''}
    ${ios ? '<p class="muted piccolo centro-testo">📲 Per installare su iPhone: Safari → tasto Condividi → "Aggiungi alla schermata Home"</p>' : ''}
    <p class="muted piccolo centro-testo piede-altro"><button type="button" class="link" data-versione>Versione ${NOVITA_ULTIMA}</button> · <button type="button" class="link" id="vediNovita">✨ Novità</button> · <a class="link" href="privacy.html">🔒 Privacy</a> · <button type="button" class="link" data-aggiorna-sito>🔄 Aggiorna adesso</button></p>`, { attivo: 'altro' });
  attivaCerca({ base: '#/altro', menu: 'menuAltro' });
  $app.querySelectorAll('#menuAltro a[href^="#/"]').forEach((a) => a.addEventListener('click', () => contaUso(a.getAttribute('href'))));
  document.getElementById('vediNovita').onclick = (e) => { e.preventDefault(); mostraNovita(true); };
  const bi = document.getElementById('installa');
  if (bi) bi.onclick = async () => { S.installa.prompt(); await S.installa.userChoice; S.installa = null; viewAltro(q); };
}

function viewProfilo() {
  layout('Il mio profilo', `
    <form class="card" id="form">
      <label>Nome<input id="nome" value="${esc(S.profilo?.nome || '')}"></label>
      <p class="muted piccolo">Email: ${esc(S.profilo?.email || '')} · ${isAdmin() ? 'amministratore' : 'coltivatore'}</p>
      <button class="btn" type="submit">Salva nome</button>
    </form>
    <form class="card" id="formPw">
      <label>Nuova password<input type="password" id="pw" minlength="6" autocomplete="new-password" required></label>
      <button class="btn secondario" type="submit">Cambia password</button>
    </form>
    <button class="btn pericolo grande" id="esci">Esci</button>
    <p class="muted piccolo">Per cancellare il tuo account e i tuoi dati scrivi a ${esc(CONFIG.emailContatto)}.</p>`,
  { indietro: '#/altro', attivo: 'altro' });
  document.getElementById('form').onsubmit = async (e) => {
    e.preventDefault();
    const nome = document.getElementById('nome').value.trim();
    if (await conErrore(() => db.aggiornaNome(S.profilo.id, nome)) !== undefined) { S.profilo.nome = nome; toast('Salvato'); }
  };
  document.getElementById('formPw').onsubmit = async (e) => {
    e.preventDefault();
    if (await conErrore(() => db.auth.nuovaPassword(document.getElementById('pw').value))) { toast('Password cambiata'); e.target.reset(); }
  };
  document.getElementById('esci').onclick = async () => { await db.auth.esci(); };
}

// ---------------------------------------------------------------------
// AMMINISTRAZIONE
// ---------------------------------------------------------------------
// ---------- Quote per i paletti (solo amministratore) ----------
// Il punto 0 è il paletto 1: l'angolo in fondo del primo lotto dal lato della rete (a 3 m dalla rete laterale, 2 m da quella di fondo). Da lì si misura verso il muro e verso il cancello.
function quoteTerreno(lotti) {
  const L = 93; const W = 31; const A = [LOTTO_X1, LOTTO_XM, LOTTO_X0]; // distanze dal muro dei tre paletti di ogni fila, partendo dal lato rete (dove sta il paletto 1)
  const dalP1 = (a) => n1(LOTTO_X1 - a);   // quanto dista dal paletto 1, andando verso il muro
  const diRete = W - LOTTO_X1;              // dalla rete laterale ai lotti
  const pos = (l) => { const m = /(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)\s*m/.exec(l.descrizione || ''); return m ? [Number(m[1]), Number(m[2])] : null; };
  const dis = lotti.filter(pos).map((l) => ({ l, da: pos(l)[0], a: pos(l)[1] })).sort((x, y) => y.a - x.a);
  if (!dis.length) return '<div class="card vuoto">Nei lotti non trovo le posizioni (per esempio "70–80 m" nella descrizione): senza quelle non posso calcolare le quote.</div>';
  const cima = Math.max(...dis.map((x) => x.a)); // la linea del punto 0, in metri dal cancello
  const n1 = (x) => kg(Math.round(x * 100) / 100);
  const giu = (m) => Math.round((cima - m) * 100) / 100; // distanza dal punto 0 verso il cancello
  const linee = [...new Set(dis.flatMap((x) => [x.da, x.a]))].sort((x, y) => y - x); // dal fondo verso il cancello
  const paletti = []; linee.forEach((m) => A.forEach((a) => paletti.push({ n: paletti.length + 1, a, m,
    di: dis.filter((x) => x.da === m || x.a === m).map((x) => x.l.nome).join(' e '), tipo: a === LOTTO_XM ? 'divisorio tra le due metà' : a === LOTTO_X0 ? 'angolo lato muro' : 'angolo lato rete' })));
  const Y = (m) => L - m; const basso = Math.min(...dis.map((x) => x.da));
  const coperto = dis.reduce((t, x) => t + (x.a - x.da), 0); const spago = Math.ceil(coperto * 3 + linee.length * LOTTO_LARGO);
  const svg = `<svg viewBox="-10 -9 58 116" class="quote-svg" role="img" aria-label="Pianta quotata del terreno con i paletti">
    <rect x="0" y="0" width="${W}" height="${L}" class="q-terreno"/>
    <line x1="0" y1="0" x2="0" y2="${L}" class="q-muro"/><text transform="translate(-1.6 ${L / 2}) rotate(-90)" class="q-t">MURO</text>
    <text transform="translate(${W + 1.8} ${L / 2 + 14}) rotate(90)" class="q-t">RETE</text>
    <line x1="0" y1="${L - 12.4}" x2="0" y2="${L - 2.4}" stroke="#111" stroke-width="1.2"/><text x="4.6" y="${L - 9}" class="q-pic">cancello 10 m</text><text x="6.5" y="${L - 0.8}" class="q-pic">2,4 m dal confine</text><text x="${W / 2}" y="${L + 3.2}" class="q-t">lato strada e parcheggio</text><text x="${W / 2}" y="-6.6" class="q-t">fondo del terreno</text>
    <rect x="9" y="${Y(13)}" width="15" height="11" class="q-park"/><text x="16.5" y="${Y(7.5) + 0.6}" class="q-t">P · parcheggio</text>
    <rect x="0.9" y="${Y(21)}" width="6.2" height="8" class="q-park"/><text x="4" y="${Y(17) + 0.5}" class="q-pic">casetta</text>
    <rect x="0.6" y="${Y(24.8)}" width="3.6" height="3.8" class="q-park"/><circle cx="2.3" cy="${Y(22.4)}" r="1" class="q-pozzo"/><text x="13" y="${Y(22.9) + 0.5}" class="q-pic">pozzo: cemento fino a 3,8 m dalla casetta</text>
    
    <line x1="0" y1="${Y(LIMITE_GIU)}" x2="${W + 5}" y2="${Y(LIMITE_GIU)}" class="q-limite"/><text x="${W + 5.4}" y="${Y(LIMITE_GIU) + 0.6}" class="q-q sx rosso">${n1(giu(LIMITE_GIU))} m</text>
    <text x="16" y="${Y(LIMITE_GIU) - 0.9}" class="q-lim">limite dei lotti: sotto non se ne creano</text>
    ${dis.map((x) => `<rect x="${LOTTO_X0}" y="${Y(x.a)}" width="${META_LARGA}" height="${x.a - x.da}" class="q-inv"/><rect x="${LOTTO_XM}" y="${Y(x.a)}" width="${META_LARGA}" height="${x.a - x.da}" class="q-est"/>
      <text x="${LOTTO_XM}" y="${Y((x.da + x.a) / 2) + 0.6}" class="q-nome">${esc(x.l.nome)} · ${LOTTO_LARGO} × ${n1(x.a - x.da)} m</text>`).join('')}
    ${A.map((a) => `<line x1="${a}" y1="${Y(cima) - 3}" x2="${a}" y2="${Y(basso) + 1}" class="q-guida"/><text x="${a}" y="${Y(cima) - 3.6}" class="q-q">${dalP1(a)} m</text>`).join('')}
    <text x="${LOTTO_XM}" y="${Y(cima) - 5.4}" class="q-qs">↔ dal paletto 1 verso il muro</text>
    <line x1="${LOTTO_X1}" y1="${Y(cima)}" x2="${W}" y2="${Y(cima)}" class="q-misura"/><text x="${(LOTTO_X1 + W) / 2}" y="${Y(cima) + 1.6}" class="q-qs">${n1(diRete)} m</text>
    <line x1="${LOTTO_X1}" y1="0" x2="${LOTTO_X1}" y2="${Y(cima)}" class="q-misura"/><text x="${LOTTO_X1 - 1.6}" y="${Y(cima) / 2 + 0.5}" class="q-qs">${n1(L - cima)} m</text>
    ${linee.map((m) => `<line x1="${LOTTO_X0}" y1="${Y(m)}" x2="${W + 5}" y2="${Y(m)}" class="q-guida"/><text x="${W + 5.4}" y="${Y(m) + 0.6}" class="q-q sx">${n1(giu(m))} m</text>`).join('')}
    <text transform="translate(${W + 11} ${Y((cima + basso) / 2)}) rotate(90)" class="q-qs">↕ dal paletto 1 verso il cancello</text>
    ${paletti.map((p) => `<circle cx="${p.a}" cy="${Y(p.m)}" r="${p.n === 1 ? 1.25 : 0.95}" class="q-pal ${p.n === 1 ? 'zero' : ''}"/><text x="${p.a}" y="${Y(p.m) + 0.5}" class="q-num">${p.n}</text>`).join('')}
    ${dis.map((x) => `<g class="q-drag" data-lotto="${x.l.id}">
      <rect x="${LOTTO_X0}" y="${Y(x.a)}" width="${LOTTO_LARGO}" height="${x.a - x.da}" class="q-corpo" data-bordo="tutto"><title>Trascina per spostare ${esc(x.l.nome)}</title></rect>
      <rect x="${LOTTO_XM - 7}" y="${Y(x.a) - 0.9}" width="14" height="1.8" rx="0.9" class="q-man" data-bordo="a"><title>Trascina per spostare il lato verso il fondo</title></rect>
      <rect x="${LOTTO_XM - 7}" y="${Y(x.da) - 0.9}" width="14" height="1.8" rx="0.9" class="q-man" data-bordo="da"><title>Trascina per spostare il lato verso il cancello</title></rect></g>`).join('')}
    <text x="${LOTTO_XM}" y="50" class="q-vivo" id="qVivo"></text>
  </svg>`;
  return `
    <div class="card"><h2>📐 Quote per i paletti</h2>
      <p class="muted piccolo">Solo tu vedi questa pagina. Il disegno è visto dal parcheggio: muro a sinistra, cancello in basso.</p>
      <div class="consiglio"><strong>Il punto 0 è il paletto 1</strong> (quello più grosso nel disegno): l'angolo in fondo del primo lotto, <strong>dal lato della rete</strong>, vicino alla colonna d'angolo. Tutte le misure partono da lì: verso il muro (0, ${n1(META_LARGA)} e ${LOTTO_LARGO} m) e verso il cancello.</div>
      <p class="piccolo">📍 Dove va il paletto 1: <strong>a ${n1(L - cima)} m dalla rete di fondo</strong> e <strong>a ${n1(diRete)} m dalla rete laterale</strong>. Piantato quello, tutto il resto si misura da lui. Dall'altra parte, tra i lotti e il muro, restano ${n1(LOTTO_X0)} m.</p>
      <p class="consiglio non-stampa">✋ <strong>Puoi cambiare le misure col dito o col mouse:</strong> trascina una delle due maniglie verdi di un lotto per allungarlo o accorciarlo, oppure, col mouse, trascina il centro per spostarlo tutto. Area e quote si ricalcolano da sole; prima di salvare ti chiedo conferma.</p>
      ${svg}
      <button class="btn secondario grande" id="qStampa">🖨️ Stampa questa pagina</button></div>
    <div class="card"><h2>Elenco dei paletti (${paletti.length})</h2>
      <p class="muted piccolo">Misure dal paletto 1. Quando nasce un lotto nuovo i suoi paletti si aggiungono in fondo all'elenco: i numeri di quelli già piantati non cambiano.</p>
      <div class="scorri"><table class="tab-storico tab-quote"><thead><tr><th>N.</th><th>Verso il muro</th><th>Verso il cancello</th><th>Cosa segna</th></tr></thead>
        <tbody>${paletti.map((p) => `<tr><td><strong>${p.n}</strong></td><td>${dalP1(p.a)} m</td><td>${n1(giu(p.m))} m</td><td>${p.n === 1 ? '<strong>punto 0</strong> · ' : ''}${esc(p.tipo)}${p.di ? ' · ' + esc(p.di) : ''}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card"><h2>Lotto per lotto</h2>
      ${dis.map((x) => { const h = x.a - x.da; const fil = S.dati.filari.filter((f) => f.lotto_id === x.l.id && f.meta === 'invernale').length;
        return `<div class="sc-voce"><strong>${esc(x.l.nome)}</strong> · ${n1(LOTTO_LARGO * h)} m² · da ${n1(giu(x.a))} a ${n1(giu(x.da))} m dal paletto 1
          <div class="piccolo">Lati: ${LOTTO_LARGO} m (dal lato rete al lato muro) × ${n1(h)} m. Ogni metà: ${n1(META_LARGA)} × ${n1(h)} m.</div>
          <div class="piccolo">Controllo della squadra: la diagonale del lotto intero deve misurare <strong>${n1(Math.hypot(LOTTO_LARGO, h))} m</strong>, quella di una metà <strong>${n1(Math.hypot(META_LARGA, h))} m</strong>.</div>
          ${fil ? `<div class="piccolo muted">Filari: ${fil} per metà, uno ogni ${n1(META_LARGA / fil)} m; il primo a ${n1(META_LARGA / 2 / fil)} m dal bordo della metà.</div>` : ''}</div>`; }).join('')}</div>
    <div class="card"><h2>Cosa serve e come si fa</h2>
      <ul class="passi-lista"><li><strong>${paletti.length} paletti</strong> e circa <strong>${spago} m di spago</strong> per tirare tutte le linee.</li>
        <li><strong>Limiti:</strong> i lotti arrivano al massimo a ${n1(giu(LIMITE_GIU))} m dal paletto 1 verso il cancello: più giù ci sono compost, casetta, pozzo e parcheggio, e lì il sito non crea lotti. Spazio ancora libero: da ${n1(giu(basso))} a ${n1(giu(LIMITE_GIU))} m.</li>
        <li>Pianta per primo il paletto 1: a ${n1(L - cima)} m dalla rete di fondo e a ${n1(diRete)} m dalla rete laterale. Da lì tira uno spago parallelo alla rete laterale, verso il cancello: è la linea del lato rete dei lotti.</li>
        <li>Su quello spago segna le distanze: ${linee.map((m) => n1(giu(m)) + ' m').join(', ')}.</li>
        <li>Da ogni segno misura verso il muro, a squadra: a ${n1(META_LARGA)} m e a ${LOTTO_LARGO} m pianti gli altri due paletti di quella fila.</li>
        <li>Per fare la squadra senza attrezzi usa la regola 3-4-5: 3 m lungo lo spago, 4 m verso il muro, e la diagonale tra i due punti deve fare 5 m.</li>
        <li>Alla fine controlla le diagonali di ogni lotto con i numeri scritti qui sopra: se tornano, il lotto è in squadra.</li></ul></div>`;
}

async function viewAdmin(q) {
  const vista = q.get('vista') || 'panoramica';
  const d = S.dati;
  const anno = Number(q.get('anno') || oggi().slice(0, 4));
  const schede = `<div class="schede">
    ${[['panoramica', 'Panoramica'], ['lotti', 'Lotti'], ['persone', 'Utenti'], ['quote', '📐 Quote'], ['disegna', '✏️ Disegna'], ['accessi', '👣 Accessi'], ['esporta', 'Raccolti e CSV']]
      .map(([k, t]) => `<button class="${vista === k ? 'on' : ''}" data-go="#/admin?vista=${k}">${t}</button>`).join('')}</div>`;
  let corpo = '';

  if (vista === 'accessi') {
    const reg = await db.registroAccessi().catch(() => undefined);
    if (reg === null) corpo = '<div class="card evidenza">Per il registro degli accessi va eseguito una volta l\'aggiornamento del database (file <code>aggiornamento-accessi.sql</code>).</div>';
    else if (reg === undefined) corpo = '<div class="card vuoto">Non riesco a leggere il registro adesso. Riprova tra poco.</div>';
    else {
      const ps = await db.profili().catch(() => []); const nomeDi = (id) => { const x = ps.find((y) => y.id === id); return x ? (x.nome || x.email || 'Senza nome') : 'Account cancellato'; };
      const da7 = R.aggiungiGiorni(oggi(), -6); const da30 = R.aggiungiGiorni(oggi(), -29);
      const somma = (tipo, da, disp = null) => reg.visite.filter((v) => v.tipo === tipo && v.giorno >= da && (!disp || (v.dispositivo || 'telefono') === disp)).reduce((a, v) => a + v.quante, 0);
      const cella = (tipo, da) => { const t = somma(tipo, da); return `<td class="num"><strong>${t}</strong>${t ? `<br><span class="muted piccolo">📱 ${somma(tipo, da, 'telefono')} · 💻 ${somma(tipo, da, 'pc')}</span>` : ''}</td>`; };
      const perUtente = new Map(); reg.accessi.forEach((a) => { const u = perUtente.get(a.utente_id) || { g30: new Set(), tel: new Set(), pc: new Set(), ultimo: null, ultimoDa: '' }; if (a.giorno >= da30) { u.g30.add(a.giorno); ((a.dispositivo || 'telefono') === 'pc' ? u.pc : u.tel).add(a.giorno); } if (!u.ultimo || a.ultimo > u.ultimo) { u.ultimo = a.ultimo; u.ultimoDa = (a.dispositivo || 'telefono') === 'pc' ? '💻' : '📱'; } perUtente.set(a.utente_id, u); });
      const mai = ps.filter((x) => x.stato !== 'in_attesa' && !perUtente.has(x.id));
      const quando = (iso) => { const g = iso.slice(0, 10); return g === oggi() ? 'oggi' : g === R.aggiungiGiorni(oggi(), -1) ? 'ieri' : fData(g); };
      const giorniV = [...new Set(reg.visite.map((v) => v.giorno))].sort().reverse().slice(0, 14);
      const riga = (tit, tipo) => `<tr><td>${tit}</td>${cella(tipo, oggi())}${cella(tipo, da7)}${cella(tipo, da30)}</tr>`;
      corpo = `<div class="card"><h2>👣 Visitatori senza account</h2>
          <p class="muted piccolo">Di loro non si sa chi sono: conto solo quante volte il sito è stato aperto. Conto sia chi entra dal telefono (📱) sia chi entra dal computer (💻). Lo stesso apparecchio conta una volta al giorno.</p>
          <div class="tab-scorri"><table class="tab"><thead><tr><th></th><th class="num">Oggi</th><th class="num">7 giorni</th><th class="num">30 giorni</th></tr></thead><tbody>
            ${riga('Hanno aperto il sito senza entrare', 'pagina')}${riga('Hanno provato l\'orto da visitatore', 'prova')}${riga('Hanno aperto la prova da amministratore', 'prova_admin')}</tbody></table></div>
          ${giorniV.length ? `<details><summary>Giorno per giorno</summary><ul class="elenco piccolo">${giorniV.map((g) => { const n = (t) => reg.visite.filter((v) => v.giorno === g && v.tipo === t).reduce((a, v) => a + v.quante, 0); return `<li><strong>${esc(quando(g))}</strong>: ${n('pagina')} senza entrare · ${n('prova')} in prova · ${n('prova_admin')} prova amministratore</li>`; }).join('')}</ul></details>` : '<p class="muted piccolo">Ancora nessuna visita registrata: il conto parte da oggi.</p>'}</div>
        <div class="card"><h2>👤 Chi ha un account</h2>
          <p class="muted piccolo">Ultima volta che è entrato, da dove, e in quanti giorni diversi negli ultimi 30.</p>
          ${perUtente.size ? `<ul class="elenco">${[...perUtente.entries()].sort((a, b) => (a[1].ultimo < b[1].ultimo ? 1 : -1)).map(([id, u]) => `<li><strong>${esc(nomeDi(id))}</strong>: ${esc(quando(u.ultimo))} ${u.ultimoDa} · ${u.g30.size} ${u.g30.size === 1 ? 'giorno' : 'giorni'} su 30 <span class="muted piccolo">(📱 ${u.tel.size} · 💻 ${u.pc.size})</span></li>`).join('')}</ul>` : '<p class="muted">Ancora nessun accesso registrato: il conto parte da oggi.</p>'}
          ${mai.length ? `<p class="piccolo"><strong>Mai entrati da quando c'è il registro:</strong> ${mai.map((x) => esc(x.nome || x.email || 'Senza nome')).join(', ')}.</p>` : ''}</div>
        <p class="muted piccolo">Il registro tiene gli ultimi 13 mesi e qui mostra gli ultimi 90 giorni. Parte dal giorno in cui è stato acceso: prima non c'è niente.</p>`;
    }
  }

  if (vista === 'disegna') {
    const ogg = S.oggetti; const tipoSel = q.get('tipo') || 'compost';
    corpo = ogg === null || ogg === undefined ? '<div class="card evidenza">Per disegnare sulla piantina va eseguito una volta l\'aggiornamento del database (file <code>aggiornamento-piantina.sql</code>).</div>'
      : `<div class="card"><p><strong>1.</strong> Scegli cosa vuoi mettere. <strong>2.</strong> Tocca la piantina nel punto giusto. <strong>3.</strong> Per spostarlo, trascinalo col dito.</p>
        <div class="chips">${Object.entries(TIPI_OGGETTO).map(([k, t]) => `<button class="chip scelta-chip ${k === tipoSel ? 'on' : ''}" data-tipo-ogg="${k}">${t[0]} ${t[1]}</button>`).join('')}</div>
        <p class="muted piccolo">Il muro è a sinistra, la rete a destra, il cancello in basso. Si muove a passi di mezzo metro. Lo vedono tutti gli ortolani.</p></div>
      <div id="disegnaMappa">${mappaTerreno(S.lotti, { stato: (l) => (!l.assegnato_a && !l.intestatario ? 'libero' : 'preso'), semplice: true })}</div>
      ${ogg.length ? `<div class="etichetta">Quello che hai messo (${ogg.length})</div>${ogg.map((o) => { const t = TIPI_OGGETTO[o.tipo] || TIPI_OGGETTO.altro;
        return `<details class="card tendina"><summary>${t[0]} ${esc(o.nome || t[1])} <span class="muted piccolo">a ${kg(Number(o.x))} m dal muro e ${kg(Number(o.m))} m dal lato del cancello</span></summary>
          <form data-ogg-form="${o.id}"><label>Nome<input name="nome" maxlength="30" value="${esc(o.nome || '')}" placeholder="${t[1]}"></label>
            <div class="t-due"><label>Largo (m)<input name="largo" type="number" step="0.5" min="0.5" max="20" value="${Number(o.largo)}"></label><label>Lungo (m)<input name="lungo" type="number" step="0.5" min="0.5" max="30" value="${Number(o.lungo)}"></label></div>
            <div class="t-due"><label>Dal muro (m)<input name="x" type="number" step="0.5" min="0" max="31" value="${Number(o.x)}"></label><label>Dal lato del cancello (m)<input name="m" type="number" step="0.5" min="0" max="93" value="${Number(o.m)}"></label></div>
            <div class="riga-btn"><button class="btn piccolo-btn" type="submit">Salva</button><button type="button" class="btn pericolo piccolo-btn" data-via-ogg="${o.id}">Elimina</button></div></form></details>`; }).join('')}` : '<div class="card vuoto">Non hai ancora messo niente: tocca la piantina.</div>'}`;
  }

  if (vista === 'panoramica') {
    corpo = mappaTerreno(S.lotti, { stato: (l) => (l.assegnato_a === S.sessione.user.id ? 'mio' : !l.assegnato_a && !l.intestatario ? 'libero' : 'preso'),
      attributi: (l) => `data-go="#/lotto/${l.id}" role="link" tabindex="0"` }) + S.lotti.map((l) => {
      const cs = d.colture.filter((c) => c.lotto_id === l.id && c.stato === 'attiva');
      const ult = d.attivita.find((a) => a.lotto_id === l.id);
      const k = d.raccolti.filter((r) => r.lotto_id === l.id && r.data.startsWith(String(anno))).reduce((s, r) => s + Number(r.kg), 0);
      return `<a class="card lotto-card" href="#/lotto/${l.id}">
        <div class="riga-tit"><strong>${esc(l.nome)}</strong><span class="muted piccolo">${l.superficie_m2 || '–'} m²</span></div>
        <div class="muted piccolo">👤 ${esc(chiDi(l) || 'non assegnato')}</div>
        <div class="chips">${cs.length ? cs.map((c) => `<span class="chip">${etichetta(c)}</span>`).join('') : '<span class="muted piccolo">Niente in campo</span>'}</div>
        <div class="piccolo">Ultima attività: ${ult ? `${R.TIPI_ATTIVITA[ult.tipo].icona} ${R.TIPI_ATTIVITA[ult.tipo].label}, ${fData(ult.data)}` : '—'}
          · <strong>${kg(k)} kg</strong> nel ${anno}</div></a>`;
    }).join('') || '<div class="card vuoto">Nessun lotto.</div>';
  }

  if (vista === 'quote') corpo = quoteTerreno(S.lotti);
  if (vista === 'lotti') {
    corpo = `${S.lotti.map((l) => `<div class="card riga-tit"><div><strong>${esc(l.nome)}</strong> <span class="muted piccolo">${l.superficie_m2 || '–'} m²</span>
        <div class="muted piccolo">👤 ${esc(chiDi(l) || 'non assegnato')}</div></div>
        <button class="btn secondario piccolo-btn" data-go="#/admin/lotto/${l.id}">Modifica</button></div>`).join('')}
      <button class="btn grande" data-go="#/admin/lotto/nuovo">＋ Aggiungi un lotto e assegnalo</button>
      <button class="btn secondario grande" data-go="#/admin/lotto/prova">🎈 Crea un'area di prova</button>
      <p class="muted piccolo">L'area di prova è un pezzo di terra staccato dagli orti programmati, dalla parte del cancello: per seminare qualcosa fuori dal piano.</p>
      <button class="btn secondario" id="riordina">↕️ Chiudi i buchi tra i lotti</button>
      <p class="muted piccolo">Scegli tu la grandezza e la persona: il lotto nasce nel primo spazio libero partendo dal fondo, senza spostare quelli esistenti. Per rimpicciolire o ingrandire un lotto: Modifica → cambia la superficie.</p>`;
  }

  if (vista === 'persone') {
    const persone = await db.profili();
    const gestibile = persone.length && 'stato' in persone[0]; // falso finché il database non è aggiornato
    const st = (p) => (p.ruolo === 'admin' ? 'admin' : (p.stato || 'attivo'));
    const scheda = (p) => {
      const suoi = S.lotti.filter((l) => l.assegnato_a === p.id); const s2 = st(p);
      const pill = { admin: '<span class="pill">🛠️ amministratore</span>', attivo: '<span class="pill">✓ autorizzato</span>',
        in_attesa: '<span class="pill gialla">⏳ in attesa</span>', bloccato: '<span class="pill rossa">🔒 bloccato</span>' }[s2];
      return `<details class="card utente tendina" ${s2 === 'in_attesa' ? 'open' : ''}>
        <summary><span class="riga-tit"><strong>${esc(p.nome || '(senza nome)')}</strong>${pill}</span>
          <span class="muted piccolo">${suoi.length ? '🌿 ' + suoi.map((l) => esc(l.nome)).join(', ') : 'nessun lotto'}</span></summary>
        <div class="muted piccolo">${esc(p.email)} · registrato il ${fData(p.creato_il)}</div>
        ${suoi.length ? suoi.map((l) => `<div class="riga-tit lotto-utente"><span>🌿 ${esc(l.nome)} <span class="muted piccolo">${l.superficie_m2 || '–'} m²</span></span>
            <button class="btn pericolo piccolo-btn" data-libera="${l.id}">Togli il lotto</button></div>`).join('')
          : '<div class="piccolo muted">Nessun lotto</div>'}
        ${gestibile && s2 !== 'admin' ? `<div class="riga-btn">
          ${s2 !== 'attivo' ? `<button class="btn piccolo-btn" data-stato="attivo" data-utente="${p.id}">✓ ${s2 === 'bloccato' ? 'Riattiva' : 'Autorizza'}</button>` : ''}
          ${s2 !== 'bloccato' ? `<button class="btn pericolo piccolo-btn" data-stato="bloccato" data-utente="${p.id}">🔒 ${s2 === 'in_attesa' ? 'Rifiuta' : 'Blocca'}</button>` : ''}
          <button class="btn pericolo piccolo-btn" data-elimina="${p.id}">🗑️ Cancella utente</button>
        </div>` : ''}</details>`;
    };
    const gruppo = (tit, lista) => (lista.length ? `<div class="etichetta">${tit} (${lista.length})</div>${lista.map(scheda).join('')}` : '');
    S.personeAdmin = persone;
    const rich = ((await db.richiesteLotto().catch(() => null)) || []).filter((r) => r.stato === 'in_attesa');
    const posti = {}; for (const r of rich) posti[r.id] = await db.postoLibero(r.metri).catch(() => null);
    const nomeDi = (id) => { const p = persone.find((x) => x.id === id); return p ? (p.nome || p.email) : 'Qualcuno'; };
    const cimaL = Math.max(CIMA_LOTTI, ...S.lotti.map((l) => { const m = /(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)\s*m/.exec(l.descrizione || ''); return m ? Number(m[2]) : 0; }));
    const colonnaInt = S.lotti.length && 'intestatario' in S.lotti[0];
    const conNome = S.lotti.filter((l) => l.intestatario); const liberiPerNome = S.lotti.filter((l) => !l.assegnato_a && !l.intestatario);
    const senzaAccount = `<div class="etichetta">👤 Persone senza account (${conNome.length})</div>
      ${conNome.map((l) => `<div class="card riga-tit"><span><strong>${esc(l.intestatario)}</strong><br><span class="muted piccolo">🌿 ${esc(l.nome)} · ${l.superficie_m2 || '–'} m² · il lotto lo gestisci tu</span></span>
        <button class="btn pericolo piccolo-btn" data-via-nome="${l.id}">Togli</button></div>`).join('')}
      ${!colonnaInt ? '<div class="card evidenza">Per associare un lotto a una persona senza account va eseguito una volta l\'aggiornamento del database (file <code>aggiornamento-intestatario.sql</code>).</div>'
        : `<details class="card tendina"><summary>＋ Aggiungi una persona senza account</summary>
        <p class="muted piccolo">Per chi non si è registrato sul sito. Scrivi il nome e scegli il lotto: risulta occupato e nessun altro può prenderlo. Il lotto lo gestisci tu al suo posto. Se poi si registra, apri il lotto e assegnalo al suo account: i dati restano.</p>
        ${liberiPerNome.length ? `<form id="fNome"><label>Nome<input id="inNome" required maxlength="60" placeholder="es. Alessandro"></label>
          <label>Lotto<select id="inLotto">${liberiPerNome.map((l) => `<option value="${l.id}">${esc(l.nome)} · ${l.superficie_m2 || '–'} m²</option>`).join('')}</select></label>
          <button class="btn grande" type="submit">Associa al lotto</button></form>` : '<p class="avviso">Non ci sono lotti liberi. Se il lotto è associato a un\'altra persona, prima toglilo a lei.</p>'}</details>`}`;
    corpo = `${rich.length ? `<div class="etichetta">🌱 Richieste di lotto (${rich.length})</div>${rich.map((r) => { const po = posti[r.id];
        return `<div class="card evidenza"><div class="riga-tit"><strong>${esc(nomeDi(r.utente_id))}</strong><span class="pill gialla">${r.metri} m²</span></div>
          <div class="muted piccolo">chiesto il ${fData(r.creato_il.slice(0, 10))}${r.nota ? ' · "' + esc(r.nota) + '"' : ''}</div>
          ${po ? `<p class="piccolo">📐 Posto proposto: <strong>da ${kg(cimaL - Number(po.a))} a ${kg(cimaL - Number(po.da))} m dal paletto 1</strong>, verso il cancello, largo ${LOTTO_LARGO} m. Paletti nuovi: sulla fila a ${kg(cimaL - Number(po.da))} m, a 0, 10 e 20 m verso la rete. Dopo l'approvazione li trovi numerati nella scheda Quote.</p>`
            : '<p class="piccolo">⚠️ Non c\'è abbastanza spazio libero per questa misura.</p>'}
          <div class="riga-btn">${po ? `<button class="btn piccolo-btn" data-approva="${r.id}">✓ Approva e crea il lotto</button>` : ''}<button class="btn pericolo piccolo-btn" data-rifiuta="${r.id}">Rifiuta</button></div></div>`; }).join('')}` : ''}
      `+ senzaAccount +`${gestibile ? '' : '<div class="card evidenza">Per autorizzare e bloccare le persone va eseguito una volta l\'aggiornamento del database (file <code>aggiornamento-autorizzazioni.sql</code>).</div>'}
      ${gruppo('⏳ In attesa della tua autorizzazione', persone.filter((p) => st(p) === 'in_attesa'))}
      ${gruppo('✓ Autorizzati', persone.filter((p) => ['attivo', 'admin'].includes(st(p))))}
      ${gruppo('🔒 Bloccati', persone.filter((p) => st(p) === 'bloccato'))}
      <p class="muted piccolo">Chi si registra resta "in attesa" e non vede niente finché non lo autorizzi. Chi è bloccato non può più leggere né scrivere dati, anche se ha ancora la password. Per assegnare un lotto a qualcuno: scheda "Lotti" → Modifica.</p>`;
  }

  if (vista === 'esporta') {
    const anni = [...new Set(d.raccolti.map((r) => Number(r.data.slice(0, 4))).concat([Number(oggi().slice(0, 4))]))].sort((a, b) => b - a);
    const racc = d.raccolti.filter((r) => r.data.startsWith(String(anno)));
    const perSpecie = {};
    racc.forEach((r) => { const c = d.colture.find((x) => x.id === r.coltura_id); const k = c ? c.specie : '?'; perSpecie[k] = (perSpecie[k] || 0) + Number(r.kg); });
    const totale = racc.reduce((s, r) => s + Number(r.kg), 0);
    corpo = `
      <div class="mesi">${anni.map((a) => `<button class="${a === anno ? 'on' : ''}" data-go="#/admin?vista=esporta&anno=${a}">${a}</button>`).join('')}</div>
      <div class="card"><h2>Raccolti ${anno}: ${kg(totale)} kg</h2>
        ${Object.keys(perSpecie).length ? `<table class="tab-semplice">${Object.entries(perSpecie).sort((a, b) => b[1] - a[1]).map(([k, v]) => {
          const i = R.infoColtura(k); return `<tr><td>${i.icona} ${esc(i.nome)}</td><td class="num">${kg(v)} kg</td></tr>`; }).join('')}</table>` : '<p class="muted">Nessun raccolto.</p>'}
      </div>
      <button class="btn grande" id="csvRacc">⬇️ Scarica raccolti ${anno} (CSV)</button>
      <button class="btn secondario grande" id="csvAtt">⬇️ Scarica attività ${anno} (CSV)</button>
      <div class="card"><h2>💾 Copia di sicurezza</h2>
        <p class="piccolo">I dati di tutti stanno nel database online, non nei telefoni: cambiando telefono o svuotando il browser non si perde niente. Per stare tranquillo puoi comunque scaricare ogni tanto una copia completa.</p>
        <button class="btn secondario grande" id="copiaTutto">⬇️ Scarica una copia di tutti i dati</button>
        <p class="muted piccolo">Un solo file con lotti, filari, colture, attività, raccolti e attività ricorrenti di tutti i lotti. Conservalo sul computer.</p></div>
      <p class="muted piccolo">I file CSV si aprono con Excel, Numbers o Fogli Google (separatore punto e virgola).</p>`;
  }

  const tuttoOn = S.lottoSel === 'terreno';
  const vistaTerreno = `<div class="card ${tuttoOn ? 'evidenza' : ''}"><strong>👁️ Cosa vedi nelle pagine Oggi, Lotto e Calendario</strong>
    <p class="piccolo">${tuttoOn ? 'Adesso vedi <strong>tutto il terreno</strong>: i lavori e i lotti di tutti. Attento a non modificare il lotto di un altro per sbaglio.' : 'Adesso vedi <strong>solo i tuoi lotti</strong>, come un ortolano. Per guardare i lavori di tutti accendi la vista di tutto il terreno.'}</p>
    <button class="btn ${tuttoOn ? '' : 'secondario'}" id="vistaTerreno">${tuttoOn ? 'Torna a vedere solo i miei lotti' : '🛠️ Vedi tutto il terreno'}</button></div>`;
  layout('Amministrazione', schede + (vista === 'panoramica' ? vistaTerreno : '') + corpo, { indietro: '#/altro', attivo: 'altro' });
  const vt = document.getElementById('vistaTerreno'); if (vt) vt.onclick = () => { S.lottoSel = tuttoOn ? 'tutti' : 'terreno'; localStorage.setItem('orto-lotto', S.lottoSel); toast(tuttoOn ? 'Ora vedi solo i tuoi lotti' : 'Ora vedi tutto il terreno'); render(); };
  if (vista === 'disegna' && S.oggetti) attaccaDisegno(q.get('tipo') || 'compost');
  const qs = document.getElementById('qStampa'); if (qs) qs.onclick = () => window.print();
  attaccaQuote();
  const rio = document.getElementById('riordina'); if (rio) rio.onclick = riordinaLotti;

  if (vista === 'persone') {
    const chi = (id) => { const p = (S.personeAdmin || []).find((x) => x.id === id); return p ? (p.nome || p.email) : 'questa persona'; };
    document.querySelectorAll('[data-approva]').forEach((b) => (b.onclick = async () => {
      if (!(await chiedi('Creo il lotto nel posto proposto e lo assegno a questa persona? Poi lo configura lei: filari, irrigazione e tutto il resto.', 'Sì, crea il lotto'))) return;
      b.disabled = true;
      if (await conErrore(() => db.approvaRichiesta(Number(b.dataset.approva))) !== undefined) { S.lotti = []; S.dati = null; toast('Lotto creato e assegnato ✓'); vai('#/admin?vista=quote'); } else b.disabled = false; }));
    document.querySelectorAll('[data-rifiuta]').forEach((b) => (b.onclick = async () => {
      if (!(await chiedi('Rifiutare questa richiesta? La persona lo vedrà e potrà farne un\'altra.', 'Sì, rifiuta'))) return;
      if (await conErrore(() => db.rifiutaRichiesta(Number(b.dataset.rifiuta))) !== undefined) { toast('Richiesta rifiutata'); render(); } }));
    document.querySelectorAll('[data-stato]').forEach((b) => (b.onclick = async () => {
      const blocca = b.dataset.stato === 'bloccato'; const nomeP = chi(b.dataset.utente);
      if (blocca && !(await chiedi(`Bloccare ${nomeP}? Non potrà più vedere né modificare niente, anche se entra con la sua password. Il lotto resta associato finché non lo togli tu.`, 'Sì, blocca'))) return;
      if (await conErrore(() => db.impostaStato(b.dataset.utente, b.dataset.stato)) !== undefined) { toast(blocca ? `${nomeP} bloccato` : `${nomeP} autorizzato ✓`); render(); }
    }));
    document.querySelectorAll('[data-elimina]').forEach((b) => (b.onclick = async () => {
      const id = b.dataset.elimina; const nomeP = chi(id); const suoi = S.lotti.filter((l) => l.assegnato_a === id); const idL = new Set(suoi.map((l) => l.id));
      const nF = d.filari.filter((f) => idL.has(f.lotto_id)).length; const nC = d.colture.filter((c) => idL.has(c.lotto_id)).length; const racc = d.raccolti.filter((r) => idL.has(r.lotto_id));
      const cosa = suoi.length ? `Cancello tutto quello che ha fatto in ${suoi.map((l) => l.nome).join(' e ')}: ${nF} filari, ${nC} colture${racc.length ? `, ${racc.length} raccolti (${kg(racc.reduce((t, r) => t + (Number(r.kg) || 0), 0))} kg) anche dallo storico` : ''} e le attività. ${suoi.length > 1 ? 'I lotti tornano liberi' : 'Il lotto torna libero'} sulla piantina.` : 'Non ha lotti: tolgo solo la persona.';
      if (!(await chiedi(`Cancellare ${nomeP}?\n\n${cosa}\n\nTolgo anche il suo accesso, il nome e l'email. Non si può annullare: prima ti scarico una copia di sicurezza sul telefono.`, 'Sì, cancella', 'No, lascia com\'è'))) return;
      if (suoi.length && !(await chiedi(`Sei sicuro? I dati di ${nomeP} spariscono per sempre. Gli altri lotti non vengono toccati.`, 'Sì, cancella tutto', 'No, lascia com\'è'))) return;
      b.disabled = true; if (suoi.length) await scaricaCopia(`prima di cancellare un utente`);
      const fatto = await conErrore(async () => { const r = await db.eliminaUtente(id); if (!r.manca) return 'tolto';
        for (const l of suoi) await db.liberaLotto(l.id, true);        // senza l'aggiornamento del database: svuoto, libero e blocco
        await db.impostaStato(id, 'bloccato'); return 'bloccato'; });
      if (fatto === undefined) { b.disabled = false; return; }
      S.lotti = []; S.dati = null;
      if (fatto === 'bloccato') await chiedi(`Ho cancellato i dati di ${nomeP}, liberato ${suoi.length ? 'il suo lotto' : 'la persona'} e bloccato il suo accesso.\n\nNome ed email restano nell'elenco come "bloccato": per toglierli del tutto serve un aggiornamento del database, da eseguire una volta su Supabase.`, 'Ho capito', 'Chiudi');
      else toast(`${nomeP} cancellato ✓`);
      render(); }));
    const fNome = document.getElementById('fNome');
    if (fNome) fNome.onsubmit = async (e) => { e.preventDefault(); const nome = document.getElementById('inNome').value.trim(); if (!nome) return;
      e.submitter.disabled = true;
      const r = await conErrore(() => db.aggiorna('lotti', Number(document.getElementById('inLotto').value), { intestatario: nome }));
      if (r) { S.lotti = []; invalida(); toast(`${r.nome} associato a ${nome} ✓`); render(); } else e.submitter.disabled = false; };
    document.querySelectorAll('[data-via-nome]').forEach((b) => (b.onclick = async () => { const l = S.lotti.find((x) => String(x.id) === b.dataset.viaNome);
      if (!(await chiedi(`Togliere ${l.intestatario} da ${l.nome}? Il lotto torna libero. Filari, colture e raccolti restano: per cancellarli usa "Azzera il lotto".`, 'Togli'))) return;
      if (await conErrore(() => db.aggiorna('lotti', l.id, { intestatario: null }))) { S.lotti = []; invalida(); toast('Tolto'); render(); } }));
    document.querySelectorAll('[data-libera]').forEach((b) => (b.onclick = async () => {
      const l = S.lotti.find((x) => String(x.id) === b.dataset.libera); if (!l) return;
      const nomeP = chi(l.assegnato_a);
      if (!(await chiedi(`Togliere ${l.nome} a ${nomeP}? Il lotto torna libero sulla piantina.`, 'Sì, togli il lotto'))) return;
      const nDati = d.colture.filter((c) => c.lotto_id === l.id).length + d.filari.filter((f) => f.lotto_id === l.id).length;
      const svuota = nDati ? await chiedi(`Vuoi anche svuotare ${l.nome}? Cancello filari, colture, attività e raccolti di questo lotto, così chi arriva lo trova come nuovo. Non si può annullare. Se rispondi "Annulla" i dati restano.`, 'Sì, svuota il lotto') : false;
      if (svuota) await scaricaCopia(`prima di svuotare ${l.nome}`);
      if (await conErrore(() => db.liberaLotto(l.id, svuota)) !== undefined) { invalida(); toast(`${l.nome} è di nuovo libero`); render(); }
    }));
  }
  if (vista === 'esporta') {
    document.getElementById('csvRacc').onclick = () => esportaRaccolti(anno);
    document.getElementById('csvAtt').onclick = () => esportaAttivita(anno);
    document.getElementById('copiaTutto').onclick = async () => { if (await scaricaCopia()) toast('Copia scaricata ✓'); };
  }
}

const posLotto = (l) => { const m = /(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)\s*m/.exec(l?.descrizione || ''); return m ? { da: Number(m[1]), a: Number(m[2]) } : null; };
// Area di prova: un lotto messo apposta lontano dagli altri, verso il cancello. Non si sposta quando si riordinano o si allargano i lotti.
const eProva = (l) => /area di prova/i.test(l?.descrizione || '');
const pavimentoLotti = (escludi) => Math.max(LIMITE_GIU, ...S.lotti.filter((x) => x.id !== escludi && eProva(x)).map((x) => posLotto(x)?.a || 0));
function postoProva(metri) {
  const lung = lungoDi(metri); let base = LIMITE_GIU;
  const occ = S.lotti.map((l) => ({ l, o: posLotto(l) })).filter((x) => x.o).sort((x, y) => x.o.da - y.o.da);
  for (const { o } of occ) { if (o.da < base + lung && o.a > base) base = o.a; }
  const sopra = Math.min(90, ...occ.filter((x) => !eProva(x.l)).map((x) => x.o.da));
  return base + lung <= sopra ? { da: base, a: base + lung } : null;
}
// primo spazio libero partendo dal fondo (stessa regola del database), saltando eventualmente un lotto
function postoPer(metri, escludi) {
  const lung = lungoDi(metri); let cima = CIMA_LOTTI;
  const occ = S.lotti.filter((l) => l.id !== escludi).map(posLotto).filter(Boolean).sort((x, y) => y.a - x.a);
  for (const o of occ) { if (cima - o.a >= lung) return { da: cima - lung, a: cima }; cima = Math.min(cima, o.da); }
  return cima - LIMITE_GIU >= lung ? { da: cima - lung, a: cima } : null;
}
const testoPosto = (po) => `${kg(po.da)}–${kg(po.a)} m dal cancello, lungo il muro`.replace(/,(\d)/g, '.$1');

// --- Spostare i lotti: descrizione con i metri nuovi, anteprima e conferma ---
const conPosto = (l, da, a) => (l.descrizione || '').replace(/(\d+(?:\.\d+)?)(\s*[–-]\s*)(\d+(?:\.\d+)?)/, `${da}$2${a}`);
const haInCampo = (l) => !!(S.dati && S.dati.colture.some((c) => c.lotto_id === l.id && c.stato === 'attiva'));
/** mosse: [{lotto, da, a}] → testo per la conferma */
function testoMosse(mosse) {
  return mosse.map((m) => { const o = posLotto(m.lotto); const metri = Math.round((o.a - m.a) * 10) / 10;
    return `• ${m.lotto.nome}: da ${kg(o.da)}–${kg(o.a)} m a ${kg(m.da)}–${kg(m.a)} m (${metri > 0 ? `${kg(metri)} m verso il cancello` : `${kg(-metri)} m verso il fondo`})${haInCampo(m.lotto) ? ' ⚠️ ha colture in campo' : ''}`; }).join('\n');
}
const avvisoMosse = (mosse) => (mosse.some((m) => haInCampo(m.lotto))
  ? '\n\nAttenzione: sul sito cambiano solo le misure. I lotti con colture in campo sul terreno non si spostano da soli: vanno spostati davvero paletti e piante, oppure aspetta che siano vuoti.'
  : '\n\nRicordati di spostare i paletti: le misure nuove le trovi nella scheda Quote.');
// se un lotto cresce verso il cancello, quelli sotto scalano: restituisce le mosse, oppure quanti metri mancano
function scalaSotto(l, daNuovo) {
  const pos = posLotto(l); const pav = eProva(l) ? LIMITE_GIU : pavimentoLotti(l.id); const sotto = S.lotti.filter((x) => x.id !== l.id && (eProva(l) || !eProva(x)) && posLotto(x) && posLotto(x).a <= pos.a + 0.001).sort((x, y) => posLotto(y).a - posLotto(x).a);
  const mosse = []; let limite = daNuovo;
  for (const x of sotto) { const o = posLotto(x); if (o.a <= limite + 0.001) break; const lung = o.a - o.da; mosse.push({ lotto: x, a: limite, da: Math.round((limite - lung) * 10) / 10 }); limite = limite - lung; }
  const fondo = mosse.length ? mosse[mosse.length - 1].da : daNuovo;
  return { mosse, mancano: Math.max(0, Math.round((pav - Math.min(fondo, daNuovo)) * 10) / 10) };
}
// Pagina Quote: i lotti si allungano, accorciano e spostano trascinandoli, come le celle di un foglio di calcolo
// Scheda "Disegna": tocco sulla piantina = nuovo oggetto; trascinare un oggetto = spostarlo
function attaccaDisegno(tipoSel) {
  const svg = document.querySelector('#disegnaMappa svg'); if (!svg) return;
  const mezzo = (v) => Math.round(v * 2) / 2;
  const punto = (ev) => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; const r = p.matrixTransform(svg.getScreenCTM().inverse());
    return { x: Math.min(31, Math.max(0, mezzo(r.x))), m: Math.min(93, Math.max(0, mezzo(93 - r.y))) }; };
  const ricarica = async () => { S.oggetti = await db.oggettiMappa().catch(() => S.oggetti); render(); };
  $app.querySelectorAll('[data-tipo-ogg]').forEach((b) => (b.onclick = () => vai(`#/admin?vista=disegna&tipo=${b.dataset.tipoOgg}`)));
  let trascino = null;
  svg.addEventListener('pointerdown', (ev) => { const g = ev.target.closest('[data-oggetto]');
    trascino = g ? { g, id: Number(g.dataset.oggetto), da: punto(ev), mosso: false } : { nuovo: true, da: punto(ev), cx: ev.clientX, cy: ev.clientY };
    if (g) { svg.setPointerCapture(ev.pointerId); g.classList.add('preso'); } });
  svg.addEventListener('pointermove', (ev) => { if (!trascino || !trascino.g) return; const p = punto(ev);
    if (p.x !== trascino.da.x || p.m !== trascino.da.m) trascino.mosso = true;
    trascino.g.setAttribute('transform', `translate(${p.x - trascino.da.x} ${trascino.da.m - p.m})`); trascino.a = p; });
  svg.addEventListener('pointerup', async (ev) => { const t = trascino; trascino = null; if (!t) return;
    if (t.g) { t.g.classList.remove('preso'); if (!t.mosso || !t.a) return t.g.removeAttribute('transform');
      const o = S.oggetti.find((y) => y.id === t.id); const x = Math.min(31, Math.max(0, Number(o.x) + t.a.x - t.da.x)); const m = Math.min(93, Math.max(0, Number(o.m) + t.a.m - t.da.m));
      if (await conErrore(() => db.aggiorna('mappa_oggetti', t.id, { x, m }))) toast('Spostato ✓'); return ricarica(); }
    if (Math.abs(ev.clientX - t.cx) > 8 || Math.abs(ev.clientY - t.cy) > 8) return;   // stava scorrendo la pagina, non toccando
    const tp = TIPI_OGGETTO[tipoSel] ? tipoSel : 'compost';
    if (!(await chiedi(`Metto ${TIPI_OGGETTO[tp][1].toLowerCase()} qui, a ${kg(t.da.x)} m dal muro e ${kg(t.da.m)} m dal lato del cancello?`, 'Sì, metti', 'No'))) return;
    if (await conErrore(() => db.inserisci('mappa_oggetti', { tipo: tp, x: t.da.x, m: t.da.m, largo: tp === 'albero' ? 3 : 2, lungo: tp === 'albero' ? 3 : 2 }))) toast('Messo ✓'); ricarica(); });
  svg.addEventListener('pointercancel', () => { if (trascino && trascino.g) { trascino.g.classList.remove('preso'); trascino.g.removeAttribute('transform'); } trascino = null; });
  $app.querySelectorAll('[data-ogg-form]').forEach((f) => (f.onsubmit = async (e) => { e.preventDefault(); const v = (n) => Number(f.elements[n].value);
    const riga = { nome: f.elements.nome.value.trim() || null, largo: v('largo'), lungo: v('lungo'), x: v('x'), m: v('m') };
    if (await conErrore(() => db.aggiorna('mappa_oggetti', Number(f.dataset.oggForm), riga))) { toast('Salvato ✓'); ricarica(); } }));
  $app.querySelectorAll('[data-via-ogg]').forEach((b) => (b.onclick = async () => { if (!(await chiedi('Togliere questo oggetto dalla piantina?', 'Togli'))) return;
    if (await conErrore(() => db.elimina('mappa_oggetti', Number(b.dataset.viaOgg))) !== undefined) { toast('Tolto'); ricarica(); } }));
}
function attaccaQuote() {
  const svg = document.querySelector('svg.quote-svg'); if (!svg) return;
  const L = 93; const CIMA = CIMA_LOTTI; const PASSO = 0.5; const MIN = 2; const vivo = document.getElementById('qVivo');
  const metri = (ev) => { const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; return L - pt.matrixTransform(svg.getScreenCTM().inverse()).y; };
  const tondo = (m) => Math.round(m / PASSO) * PASSO;
  svg.querySelectorAll('.q-drag [data-bordo]').forEach((el) => {
    el.addEventListener('pointerdown', (ev) => {
      if (el.dataset.bordo === 'tutto' && ev.pointerType === 'touch') return;   // col dito il centro serve a scorrere la pagina
      const g = el.closest('.q-drag'); const l = S.lotti.find((x) => String(x.id) === g.dataset.lotto); const p0 = posLotto(l); if (!l || !p0) return;
      ev.preventDefault(); el.setPointerCapture(ev.pointerId);
      const altri = S.lotti.filter((x) => x.id !== l.id).map(posLotto).filter(Boolean);
      const sotto = Math.max(LIMITE_GIU, ...altri.filter((o) => o.a <= p0.da + 0.001).map((o) => o.a));
      const sopra = Math.min(CIMA, ...altri.filter((o) => o.da >= p0.a - 0.001).map((o) => o.da));
      const m0 = metri(ev); let da = p0.da; let a = p0.a; const bordo = el.dataset.bordo;
      const [corpo, manA, manDa] = [g.querySelector('[data-bordo="tutto"]'), g.querySelector('[data-bordo="a"]'), g.querySelector('[data-bordo="da"]')];
      const mostra = () => { corpo.setAttribute('y', L - a); corpo.setAttribute('height', a - da); manA.setAttribute('y', L - a - 0.9); manDa.setAttribute('y', L - da - 0.9); g.classList.add('mosso');
        vivo.setAttribute('y', L - (da + a) / 2 + 3.2); vivo.textContent = `${kg(da)}–${kg(a)} m · ${LOTTO_LARGO} × ${kg(a - da)} m = ${Math.round((a - da) * LOTTO_LARGO)} m²`; };
      const muovi = (e2) => { const d = tondo(metri(e2) - m0);
        if (bordo === 'a') a = Math.min(sopra, Math.max(da + MIN, p0.a + d));
        else if (bordo === 'da') da = Math.max(sotto, Math.min(a - MIN, p0.da + d));
        else { const lung = p0.a - p0.da; da = Math.max(sotto, Math.min(sopra - lung, p0.da + d)); a = da + lung; }
        mostra(); };
      const fine = async () => { el.removeEventListener('pointermove', muovi); el.removeEventListener('pointerup', fine); el.removeEventListener('pointercancel', fine);
        if (Math.abs(da - p0.da) < 0.01 && Math.abs(a - p0.a) < 0.01) { g.classList.remove('mosso'); vivo.textContent = ''; return; }
        const nF = S.dati ? S.dati.filari.filter((f) => f.lotto_id === l.id).length : 0; const cambiaMisura = Math.abs((a - da) - (p0.a - p0.da)) > 0.01;
        const ok = await chiedi(`${l.nome}: da ${kg(p0.da)}–${kg(p0.a)} m a ${kg(da)}–${kg(a)} m dal cancello.\n\n${cambiaMisura ? `Diventa ${LOTTO_LARGO} × ${kg(a - da)} m = ${Math.round((a - da) * LOTTO_LARGO)} m² (prima ${Math.round((p0.a - p0.da) * 20)} m²).` : 'La grandezza non cambia, si sposta soltanto.'}${nF && cambiaMisura ? `\n\nAttenzione: i ${nF} filari già creati restano com'erano. Se vuoi filari più lunghi o più corti, dopo azzera il lotto e riconfiguralo.` : ''}${haInCampo(l) ? '\n\nQuesto lotto ha colture in campo: sul sito cambiano solo le misure.' : ''}\n\nRicordati di spostare i paletti.`, 'Sì, salva', 'No, lascia com\'è');
        if (ok && await conErrore(() => db.aggiorna('lotti', l.id, { descrizione: conPosto(l, da, a), superficie_m2: Math.round((a - da) * LOTTO_LARGO) })) !== undefined) { S.lotti = []; invalida(); toast('Misure aggiornate ✓'); }
        render(); };
      el.addEventListener('pointermove', muovi); el.addEventListener('pointerup', fine); el.addEventListener('pointercancel', fine);
    });
  });
}
// tutti i lotti uno attaccato all'altro partendo dal fondo, nell'ordine in cui sono
async function riordinaLotti() {
  const conPos = S.lotti.filter((x) => posLotto(x) && !eProva(x)).sort((x, y) => posLotto(y).a - posLotto(x).a); if (!conPos.length) return;
  let cima = Math.max(CIMA_LOTTI, posLotto(conPos[0]).a); const mosse = [];
  for (const x of conPos) { const o = posLotto(x); const lung = o.a - o.da; const a = cima; const da = Math.round((cima - lung) * 10) / 10; if (Math.abs(a - o.a) > 0.01) mosse.push({ lotto: x, da, a }); cima = da; }
  if (!mosse.length) return toast('I lotti sono già uno attaccato all\'altro: non c\'è niente da spostare');
  if (!(await chiedi(`Chiudo i buchi tra i lotti, partendo dal fondo?\n\n${testoMosse(mosse)}${avvisoMosse(mosse)}`, 'Sì, sposta', 'No, lascia com\'è'))) return;
  const ok = await conErrore(async () => { for (const m of mosse) await db.aggiorna('lotti', m.lotto.id, { descrizione: conPosto(m.lotto, m.da, m.a) }); return true; });
  if (ok) { S.lotti = []; invalida(); toast('Posizioni aggiornate ✓'); vai('#/admin?vista=quote'); }
}

function viewFormLotto(id, apriProva = false) {
  const l = id ? S.lotti.find((x) => String(x.id) === String(id)) : null;
  db.profili().then((persone) => {
    const elenco = persone.filter((p) => p.stato !== 'bloccato');
    const scelta = (sel) => `<select id="assegna"><option value="">— nessuno (resta libero) —</option>
      ${elenco.map((p) => `<option value="${p.id}" ${sel === p.id ? 'selected' : ''}>${esc(p.nome || p.email)} (${esc(p.email)})${p.stato === 'in_attesa' ? ' · in attesa' : ''}</option>`).join('')}</select>`;
    if (!l) {
      const num = Math.max(0, ...S.lotti.map((x) => Number((/^Lotto (\d+)$/.exec(x.nome) || [])[1]) || 0)) + 1;
      layout(apriProva ? 'Crea un\'area di prova' : 'Aggiungi un lotto', `
        <form class="card" id="form">
          <p class="muted piccolo">Scegli la grandezza e a chi darlo. Il posto lo trovo io: il primo spazio libero partendo dal fondo, largo ${LOTTO_LARGO} m. I filari li crea poi la persona con la configurazione guidata.</p>
          <div class="etichetta">Quanto grande?</div>
          <div class="riga-btn" id="misure">
            <button type="button" class="btn secondario" data-m="125">125 m²</button>
            <button type="button" class="btn secondario" data-m="250">250 m²</button>
            <button type="button" class="btn secondario" data-m="0">Altra misura</button></div>
          <label id="altraBox" hidden>Metri quadrati<input id="sup" type="number" inputmode="numeric" min="40" max="1000" step="10" value="100"></label>
          <div class="etichetta">Dove lo metto?</div>
          <div class="riga-btn" id="doveScelta">
            <button type="button" class="btn" data-dove="fondo">In fondo, con gli altri</button>
            <button type="button" class="btn secondario" data-dove="prova">🎈 Area di prova, lontana dai lotti</button></div>
          <p class="muted piccolo" id="provaNota" hidden>Un pezzo di terra per fare prove, staccato dagli orti programmati: nasce dalla parte del cancello, subito dopo il limite di parcheggio e pozzo. Funziona come un lotto normale (filari, piano, raccolti), ma non si sposta quando riordini o allarghi gli altri lotti.</p>
          <div class="card evidenza piccolo" id="dove"></div>
          <label>A chi lo assegno?${scelta('')}</label>
          <label>Nome<input id="nome" required value="Lotto ${num}"></label>
          <button class="btn grande" type="submit" id="crea">Crea il lotto</button>
        </form>`, { indietro: '#/admin?vista=lotti', attivo: 'altro' });
      let metri = 100, posto = null, prova = false; const nomeIn = document.getElementById('nome');
      const cimaL = Math.max(CIMA_LOTTI, ...S.lotti.map((x) => posLotto(x)?.a || 0));
      const aggiorna = () => {
        document.querySelectorAll('#misure [data-m]').forEach((b) => { const altra = !document.getElementById('altraBox').hidden; b.classList.toggle('secondario', altra ? b.dataset.m !== '0' : Number(b.dataset.m) !== metri); });
        posto = metri >= 40 && metri <= 1000 ? (prova ? postoProva(metri) : postoPer(metri)) : null;
        document.querySelectorAll('#doveScelta [data-dove]').forEach((b) => b.classList.toggle('secondario', (b.dataset.dove === 'prova') !== prova)); document.getElementById('provaNota').hidden = !prova;
        document.getElementById('dove').innerHTML = posto
          ? `📐 Nasce <strong>da ${kg(posto.da)} a ${kg(posto.a)} m dal cancello</strong> (cioè da ${kg(cimaL - posto.a)} a ${kg(cimaL - posto.da)} m dal paletto 1), lungo ${kg(posto.a - posto.da)} m e largo ${LOTTO_LARGO} m: ${Math.round((posto.a - posto.da) * LOTTO_LARGO)} m². I paletti li trovi poi nella scheda Quote.`
          : (metri >= 40 && metri <= 1000 ? '⚠️ Non c\'è abbastanza spazio libero per questa misura.' : 'Scrivi una misura tra 40 e 1000 m².');
        document.getElementById('crea').disabled = !posto;
      };
      document.querySelectorAll('#misure [data-m]').forEach((b) => (b.onclick = () => {
        const m = Number(b.dataset.m); document.getElementById('altraBox').hidden = m !== 0;
        metri = m || Number(document.getElementById('sup').value) || 0; aggiorna(); }));
      document.getElementById('sup').oninput = (e) => { metri = Number(e.target.value) || 0; aggiorna(); };
      document.querySelectorAll('#doveScelta [data-dove]').forEach((b) => (b.onclick = () => { prova = b.dataset.dove === 'prova';
        const nProve = S.lotti.filter(eProva).length; const nomeProva = `Area di prova${nProve ? ` ${nProve + 1}` : ''}`;
        if (prova && /^Lotto \d+$/.test(nomeIn.value)) nomeIn.value = nomeProva; else if (!prova && /^Area di prova/.test(nomeIn.value)) nomeIn.value = `Lotto ${num}`;
        if (prova && S.profilo) { const sel = document.getElementById('assegna'); if (!sel.value) sel.value = S.profilo.id; }
        aggiorna(); }));
      if (apriProva) document.querySelector('#doveScelta [data-dove="prova"]').click(); else aggiorna();
      document.getElementById('form').onsubmit = async (e) => {
        e.preventDefault(); if (!posto) return;
        const chiId = document.getElementById('assegna').value || null;
        const pers = elenco.find((p) => p.id === chiId);
        const riga = { nome: document.getElementById('nome').value.trim(), superficie_m2: Math.round((posto.a - posto.da) * LOTTO_LARGO),
          descrizione: testoPosto(posto) + (prova ? ' · area di prova' : ''), ordine: prova ? 90 + S.lotti.filter(eProva).length : num, assegnato_a: chiId };
        const bott = document.getElementById('crea'); bott.disabled = true;
        const r = await conErrore(() => db.creaLottoAdmin(riga));
        if (!r) { bott.disabled = false; return; }
        if (pers && pers.stato === 'in_attesa') await conErrore(() => db.impostaStato(pers.id, 'attivo'));
        S.lotti = []; invalida(); toast(pers ? `${riga.nome} creato e assegnato a ${pers.nome || pers.email} ✓` : `${riga.nome} creato ✓`); vai('#/admin?vista=quote');
      };
      return;
    }
    const pos = posLotto(l);
    layout(`Modifica ${l.nome}`, `
      <form class="card" id="form">
        <label>Nome<input id="nome" required value="${esc(l.nome)}"></label>
        <label>Superficie (m²)<input id="sup" type="number" inputmode="numeric" min="1" value="${l.superficie_m2 ?? 100}"></label>
        ${pos ? '<p class="muted piccolo">Se cambi la superficie sposto io il confine verso il cancello: il lato in fondo resta dov\'è e la posizione qui sotto si aggiorna da sola. Se ingrandendo va sopra il lotto vicino, ti propongo di far scalare gli altri verso il cancello. I filari già creati non li tocco.</p>' : ''}
        <label>Posizione / descrizione<input id="desc" value="${esc(l.descrizione || '')}" placeholder="es. 45–50 m dal cancello · attacco A1"></label>
        <label>Ordine<input id="ordine" type="number" inputmode="numeric" value="${l.ordine ?? S.lotti.length + 1}"></label>
        <label>Assegnato a${scelta(l.assegnato_a)}</label>
        ${'intestatario' in l ? `<label>Oppure persona senza account<input id="intest" maxlength="60" value="${esc(l.intestatario || '')}" placeholder="es. Alessandro"></label>
        <p class="muted piccolo">Per chi non si è registrato: scrivi solo il nome. Se scegli un account qui sopra, questo nome viene tolto.</p>` : ''}
        <button class="btn grande" type="submit">Salva</button>
        <button type="button" class="btn secondario" id="azz">🗑️ Azzera il lotto (filari, colture, raccolti)</button>
        <p class="muted piccolo">Quando cambia la persona: scegli la nuova qui sopra e salva. Ti chiedo io se azzerare il lotto, così chi arriva parte dalla configurazione guidata. Il lotto resta dov'è, con la sua misura.</p>
        <button type="button" class="btn pericolo" id="del">Elimina lotto</button>
      </form>`, { indietro: '#/admin?vista=lotti', attivo: 'altro' });
    document.getElementById('form').onsubmit = async (e) => {
      e.preventDefault();
      const riga = { nome: document.getElementById('nome').value.trim(), superficie_m2: Number(document.getElementById('sup').value) || null,
        descrizione: document.getElementById('desc').value.trim() || null, ordine: Number(document.getElementById('ordine').value) || 0,
        assegnato_a: document.getElementById('assegna').value || null };
      const inI = document.getElementById('intest'); if (inI) riga.intestatario = riga.assegnato_a ? null : (inI.value.trim() || null);
      // superficie cambiata e posizione lasciata com'era: ricalcolo io il confine verso il cancello
      if (pos && riga.superficie_m2 && riga.superficie_m2 !== l.superficie_m2 && (riga.descrizione || '') === (l.descrizione || '')) {
        const da = pos.a - lungoDi(riga.superficie_m2);
        if (da < LIMITE_GIU) return toast(`Non c'è spazio per ${riga.superficie_m2} m² in quel punto: si entra nella zona di parcheggio e pozzo.`, 'errore');
        if (!eProva(l) && da < pavimentoLotti(l.id) && !scalaSotto(l, da).mosse.length) return toast(`Non c'è spazio per ${riga.superficie_m2} m²: si va sopra l'area di prova.`, 'errore');
        const sc = scalaSotto(l, da);
        if (sc.mosse.length) {
          if (sc.mancano > 0) return toast(`Non c'è spazio: anche spostando gli altri lotti verso il cancello mancano ${kg(sc.mancano)} m prima della zona di parcheggio e pozzo.`, 'errore');
          if (!(await chiedi(`${l.nome} diventa di ${riga.superficie_m2} m² (${kg(da)}–${kg(pos.a)} m dal cancello) e va sopra il lotto vicino.\n\nPer fargli posto sposto questi lotti:\n${testoMosse(sc.mosse)}${avvisoMosse(sc.mosse)}`, 'Sì, sposta gli altri', 'No, lascia com\'è'))) return;
          const fatto = await conErrore(async () => { for (const m of sc.mosse.slice().reverse()) await db.aggiorna('lotti', m.lotto.id, { descrizione: conPosto(m.lotto, m.da, m.a) }); return true; });
          if (!fatto) return;
        }
        riga.superficie_m2 = Math.round((pos.a - da) * LOTTO_LARGO);
        riga.descrizione = l.descrizione.replace(/(\d+(?:\.\d+)?)(\s*[–-]\s*)(\d+(?:\.\d+)?)/, `${da}$2$3`);
      }
      const pers = elenco.find((p) => p.id === riga.assegnato_a);
      const r = await conErrore(() => db.aggiorna('lotti', l.id, riga));
      if (r) { if (pers && pers.stato === 'in_attesa') await conErrore(() => db.impostaStato(pers.id, 'attivo'));
        const cambiata = (riga.assegnato_a || null) !== (l.assegnato_a || null); const haRoba = S.dati && S.dati.filari.some((f) => f.lotto_id === l.id);
        S.lotti = []; toast('Salvato');
        if (cambiata && haRoba && await chiedi(`Hai cambiato la persona di ${l.nome}. Vuoi anche azzerare il lotto, così ${pers ? (pers.nome || pers.email) : 'chi arriva'} parte da zero?`, 'Sì, azzera', 'No, lascia com\'è')) { if (await azzeraLotto({ ...l, ...riga }, '#/admin?vista=lotti')) return; }
        invalida(); vai('#/admin?vista=lotti'); }
    };
    document.getElementById('azz').onclick = () => azzeraLotto(l, '#/admin?vista=lotti');
    document.getElementById('del').onclick = async () => {
      if (!(await chiedi(`Eliminare ${l.nome} con TUTTI i filari, colture, attività e raccolti? Non si può annullare.`))) return;
      if (await conErrore(() => db.elimina('lotti', l.id)) !== undefined) { S.lotti = []; invalida(); toast('Eliminato'); vai('#/admin?vista=lotti'); }
    };
  }).catch((e) => toast(db.traduciErrore(e).message, 'errore'));
}

// CSV per Excel italiano: separatore ; e virgola decimale
function scaricaCsv(nome, intestazione, righe) {
  const cella = (v) => { const s = v == null ? '' : String(v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const testo = '﻿' + [intestazione, ...righe].map((r) => r.map(cella).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([testo], { type: 'text/csv;charset=utf-8' }));
  a.download = nome; document.body.appendChild(a); a.click(); a.remove();
}
const numIt = (n) => String(n).replace('.', ',');
const nomeLotto = (id) => S.lotti.find((l) => l.id === id)?.nome || '';
const chiLotto = (id) => { const l = S.lotti.find((x) => x.id === id); return l ? chiDi(l) : ''; };

function esportaRaccolti(anno) {
  const d = S.dati;
  const righe = d.raccolti.filter((r) => r.data.startsWith(String(anno))).sort((a, b) => (a.data < b.data ? -1 : 1)).map((r) => {
    const c = d.colture.find((x) => x.id === r.coltura_id) || {};
    return [r.data, nomeLotto(r.lotto_id), chiLotto(r.lotto_id), R.infoColtura(c.specie).nome, c.varieta || '', numIt(r.kg), r.note || ''];
  });
  scaricaCsv(`raccolti-${anno}.csv`, ['Data', 'Lotto', 'Coltivatore', 'Coltura', 'Varietà', 'Kg', 'Note'], righe);
}
function esportaAttivita(anno) {
  const d = S.dati;
  const righe = d.attivita.filter((a) => a.data.startsWith(String(anno))).sort((a, b) => (a.data < b.data ? -1 : 1)).map((a) => {
    const c = a.coltura_id && d.colture.find((x) => x.id === a.coltura_id);
    const f = a.filare_id && d.filari.find((x) => x.id === a.filare_id);
    return [a.data, nomeLotto(a.lotto_id), R.TIPI_ATTIVITA[a.tipo].label, c ? R.infoColtura(c.specie).nome : '', f ? f.nome : (c ? '' : 'Tutto il lotto'), a.note || ''];
  });
  scaricaCsv(`attivita-${anno}.csv`, ['Data', 'Lotto', 'Attività', 'Coltura', 'Filare', 'Note'], righe);
}

// ---------------------------------------------------------------------
// Avvio
// ---------------------------------------------------------------------
async function avvio() {
  if (!db.configurato) return render();
  db.sb.auth.onAuthStateChange((evento, sessione) => {
    if (evento === 'PASSWORD_RECOVERY') S.recupero = true;
    const prima = S.sessione?.user?.id;
    S.sessione = sessione; if (sessione) setTimeout(contaAccesso, 1500);
    if (evento === 'SIGNED_OUT') { S.profilo = null; S.dati = null; S.lotti = []; localStorage.removeItem(CACHE_DATI); history.replaceState(null, document.title, location.pathname + String.fromCharCode(35, 47)); }
    if (evento === 'PASSWORD_RECOVERY' || evento === 'SIGNED_OUT' || (evento === 'SIGNED_IN' && prima !== sessione?.user?.id)) {
      if (evento === 'SIGNED_IN') { S.profilo = null; S.dati = null; }
      setTimeout(render, 0);
    }
  });
  const errLink = new URLSearchParams(location.hash.replace(/^#/, '')).get('error_description');
  try { S.sessione = await db.auth.sessione(); } catch { S.sessione = null; }
  if (!S.sessione && !navigator.onLine) { // accesso scaduto mentre si è senza rete: si lavora sui dati salvati
    const c = leggiCache();
    if (c && c.uid) S.sessione = { user: { id: c.uid }, offline: true };
  }
  if (errLink) { toast('Link non valido o scaduto: richiedine un altro', 'errore'); history.replaceState(null, '', location.pathname + '#/'); }
  window.addEventListener('hashchange', render);
  setTimeout(contaAccesso, 1500);
  try { if (db.demo && !sessionStorage.getItem('orto-giro-visto')) { sessionStorage.setItem('orto-giro-visto', '1'); setTimeout(() => mostraGiro(0), 900); } } catch { /* pazienza */ }
  window.addEventListener('online', async () => {
    if (S.sessione?.offline) { S.sessione = await db.auth.sessione().catch(() => null); if (!S.sessione) return render(); }
    const n = await db.svuotaCoda(); if (n) toast(`Inviate ${n} registrazioni salvate offline`);
    invalida(); render();
  });
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installa = e; });
  if (S.sessione) db.svuotaCoda().then((n) => { if (n) { toast(`Inviate ${n} registrazioni salvate offline`); invalida(); render(); } });
  render();
}

// ---------- Menu a tendina ----------
// Ogni gruppo di scelte (.scelte[data-gruppo]) viene mostrato come menu a tendina.
// I bottoni restano nella pagina, nascosti: la tendina li "clicca", così la logica non cambia.
function testoBottone(b) {
  return [...b.childNodes].map((n) => {
    const t = n.textContent.replace(/\s+/g, ' ').trim();
    if (!t) return '';
    return n.nodeType === 1 && /\b(pill|piccolo)\b/.test(n.className || '') ? '· ' + t : t;
  }).filter(Boolean).join(' ');
}
function aggiornaTendine() {
  document.querySelectorAll('.scelte[data-gruppo]').forEach((g) => {
    const nome = g.dataset.gruppo;
    if (nome === 'specie2') return; // unito al menu "specie"
    let parti = [['', [...g.querySelectorAll('button')]]];
    if (nome === 'specie') {
      const g2 = document.querySelector('.scelte[data-gruppo="specie2"]');
      if (g2) {
        parti = [['Adatte a questo mese', parti[0][1]], ['Altre colture', [...g2.querySelectorAll('button')]]];
        const det = g2.closest('details'); if (det && !det.classList.contains('nascosto')) det.classList.add('nascosto');
      }
    }
    const bottoni = parti.flatMap((x) => x[1]);
    let sel = g.previousElementSibling;
    if (!sel || !sel.classList.contains('tendina')) {
      sel = document.createElement('select'); sel.className = 'tendina';
      const et = g.previousElementSibling;
      if (et && et.classList.contains('etichetta')) sel.setAttribute('aria-label', et.textContent.trim());
      g.before(sel);
      sel.addEventListener('change', () => { const b = sel._bottoni[Number(sel.value)]; if (b) b.click(); });
    }
    if (!g.classList.contains('nascosto')) g.classList.add('nascosto');
    sel._bottoni = bottoni;
    const attivo = bottoni.findIndex((b) => b.classList.contains('on'));
    const voce = (b) => `<option value="${bottoni.indexOf(b)}">${esc(testoBottone(b))}</option>`;
    const html = (attivo < 0 ? '<option value="-1">— scegli —</option>' : '')
      + parti.filter((x) => x[1].length).map(([tit, bs]) => (tit ? `<optgroup label="${tit}">${bs.map(voce).join('')}</optgroup>` : bs.map(voce).join(''))).join('');
    if (sel._html !== html) { sel.innerHTML = html; sel._html = html; }
    if (sel.value !== String(attivo)) sel.value = String(attivo);
    if (sel.classList.contains('nascosto') !== !bottoni.length) sel.classList.toggle('nascosto', !bottoni.length);
  });
}
let tendineInCoda = false;
const osservaTendine = new MutationObserver(() => {
  if (tendineInCoda) return;
  tendineInCoda = true;
  queueMicrotask(() => { aggiornaTendine(); osservaTendine.takeRecords(); tendineInCoda = false; });
});
osservaTendine.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

// L'etichetta "Powered by Netlify" (aggiunta dal servizio che ospita il sito) si mette nell'angolo in basso a destra,
// sopra il pulsante "Altro": quando c'è, alzo la barra dei pulsanti per non farla coprire.
const controllaEtichetta = () => document.body.classList.toggle('con-etichetta', !!document.getElementById('nl-badge-frame'));
new MutationObserver(controllaEtichetta).observe(document.body, { childList: true });
controllaEtichetta();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
avvio();
