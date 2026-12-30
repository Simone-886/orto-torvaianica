// Notifiche spedite dal sito al telefono, senza altre app (Web Push).
// Sull'iPhone funzionano solo se il sito è stato messo sulla schermata Home (iOS 16.4 o più recente).
import * as db from './db.js';

const daB64 = (s) => { const t = String(s).replace(/-/g, '+').replace(/_/g, '/'); const bin = atob(t + '='.repeat((4 - (t.length % 4)) % 4)); return Uint8Array.from(bin, (c) => c.charCodeAt(0)); };
const aB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export const eIphone = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const installato = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
export const supportate = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
// su questo telefono le ho attivate? (ricordo locale: serve per non chiedere al telefono a ogni pagina)
export const quiAttive = () => { try { return localStorage.getItem('orto-push') === '1'; } catch { return false; } };
const ricorda = (si) => { try { if (si) localStorage.setItem('orto-push', '1'); else localStorage.removeItem('orto-push'); localStorage.removeItem('orto-avvisi-db'); } catch { /* pazienza */ } };

// la chiave pubblica del sito: la chiedo una volta e la tengo, così al tocco su "Attiva" non c'è da aspettare la rete
let chiave = null;
export async function prepara() { if (!chiave) chiave = await db.pushChiave().catch(() => null); return chiave; }

// Com'è messo questo telefono:
// 'attive' · 'spente' · 'negate' (ha detto no) · 'installa' (iPhone: prima va messo sulla Home) · 'vecchio' (non le supporta) · 'nonpronto' (manca l'aggiornamento del database)
export async function stato() {
  if (db.demo) return 'spente';
  if (!supportate()) return eIphone() && !installato() ? 'installa' : 'vecchio';
  if (!(await prepara())) return 'nonpronto';
  if (Notification.permission === 'denied') return 'negate';
  try {
    const reg = await navigator.serviceWorker.ready; const isc = await reg.pushManager.getSubscription();
    const si = Boolean(isc) && Notification.permission === 'granted'; if (si !== quiAttive()) ricorda(si);
    return si ? 'attive' : 'spente';
  } catch { return 'spente'; }
}

// Va chiamata direttamente dal tocco su un pulsante: l'iPhone mostra la domanda "Consenti notifiche?" solo così.
export async function attiva() {
  if (db.demo) return { ok: false, perche: 'prova' };
  if (!supportate()) return { ok: false, perche: eIphone() && !installato() ? 'installa' : 'vecchio' };
  const permesso = await Notification.requestPermission();   // per prima cosa, finché "vale" il tocco
  if (permesso !== 'granted') return { ok: false, perche: permesso === 'denied' ? 'negate' : 'chiuso' };
  const k = await prepara(); if (!k) return { ok: false, perche: 'nonpronto' };
  try {
    const reg = await navigator.serviceWorker.ready;
    let isc = await reg.pushManager.getSubscription();
    // iscrizione fatta con una chiave diversa (vecchia): si rifà
    if (isc && isc.options && isc.options.applicationServerKey && aB64(isc.options.applicationServerKey) !== k) { await isc.unsubscribe().catch(() => {}); isc = null; }
    if (!isc) isc = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: daB64(k) });
    const j = isc.toJSON();
    await db.pushIscrivi(j.endpoint, j.keys.p256dh, j.keys.auth);
    ricorda(true);
    return { ok: true };
  } catch (e) { return { ok: false, perche: 'errore', dettaglio: String((e && e.message) || e).slice(0, 160) }; }
}

export async function spegni() {
  try {
    const reg = await navigator.serviceWorker.ready; const isc = await reg.pushManager.getSubscription();
    if (isc) { await db.pushDisiscrivi(isc.endpoint).catch(() => {}); await isc.unsubscribe().catch(() => {}); }
  } catch { /* pazienza */ }
  ricorda(false);
}

// A ogni apertura: se su questo telefono sono attive, riscrivo l'iscrizione nel database (al massimo una volta al giorno).
// Serve se il telefono ha cambiato indirizzo o se l'iscrizione era stata tolta dopo un errore.
export async function rinfresca() {
  if (db.demo || !supportate() || Notification.permission !== 'granted') return;
  try {
    const oggi = new Date().toISOString().slice(0, 10); if (localStorage.getItem('orto-push-visto') === oggi) return;
    const reg = await navigator.serviceWorker.ready; const isc = await reg.pushManager.getSubscription(); if (!isc) return ricorda(false);
    const j = isc.toJSON(); await db.pushIscrivi(j.endpoint, j.keys.p256dh, j.keys.auth);
    localStorage.setItem('orto-push', '1'); localStorage.setItem('orto-push-visto', oggi);
  } catch { /* si riprova domani */ }
}
