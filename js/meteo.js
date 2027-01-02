// Meteo automatico con Open-Meteo (gratuito, senza chiave)
import { CONFIG } from './config.js';

const CHIAVE_CACHE = 'orto-meteo-v1';
const DURATA_CACHE = 60 * 60 * 1000; // 1 ora

const CODICI = {
  0: ['☀️', 'Sereno'], 1: ['🌤️', 'Poco nuvoloso'], 2: ['⛅', 'Parz. nuvoloso'], 3: ['☁️', 'Coperto'],
  45: ['🌫️', 'Nebbia'], 48: ['🌫️', 'Nebbia'],
  51: ['🌦️', 'Pioviggine'], 53: ['🌦️', 'Pioviggine'], 55: ['🌦️', 'Pioviggine'],
  56: ['🌧️', 'Pioviggine gelata'], 57: ['🌧️', 'Pioviggine gelata'],
  61: ['🌧️', 'Pioggia debole'], 63: ['🌧️', 'Pioggia'], 65: ['🌧️', 'Pioggia forte'],
  66: ['🌧️', 'Pioggia gelata'], 67: ['🌧️', 'Pioggia gelata'],
  71: ['🌨️', 'Neve'], 73: ['🌨️', 'Neve'], 75: ['🌨️', 'Neve forte'], 77: ['🌨️', 'Nevischio'],
  80: ['🌦️', 'Rovesci'], 81: ['🌧️', 'Rovesci'], 82: ['⛈️', 'Rovesci forti'],
  85: ['🌨️', 'Rovesci di neve'], 86: ['🌨️', 'Rovesci di neve'],
  95: ['⛈️', 'Temporale'], 96: ['⛈️', 'Temporale e grandine'], 99: ['⛈️', 'Temporale e grandine'],
};
export function descriviCodice(c) { return CODICI[c] || ['🌡️', '']; }

function url(lat = CONFIG.latitudine, lon = CONFIG.longitudine) {
  const p = new URLSearchParams({
    latitude: lat, longitude: lon, timezone: 'auto',
    past_days: '7', forecast_days: '16', wind_speed_unit: 'kmh',
    current: 'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,' +
      'wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,et0_fao_evapotranspiration',
  });
  return 'https://api.open-meteo.com/v1/forecast?' + p.toString();
}

export function normalizzaMeteo(r) {
  const d = r.daily || {};
  const giorni = (d.time || []).map((t, i) => ({
    data: t, codice: d.weather_code?.[i], tmax: d.temperature_2m_max?.[i], tmin: d.temperature_2m_min?.[i],
    pioggia: d.precipitation_sum?.[i] ?? 0, probPioggia: d.precipitation_probability_max?.[i] ?? null,
    vento: d.wind_speed_10m_max?.[i], raffiche: d.wind_gusts_10m_max?.[i], direzione: d.wind_direction_10m_dominant?.[i],
    et0: d.et0_fao_evapotranspiration?.[i] ?? 0,
  }));
  const c = r.current || {};
  return {
    aggiornato: Date.now(), giorni,
    attuale: { temp: c.temperature_2m, umidita: c.relative_humidity_2m, pioggia: c.precipitation,
      codice: c.weather_code, vento: c.wind_speed_10m, raffiche: c.wind_gusts_10m, direzione: c.wind_direction_10m },
  };
}

export async function caricaMeteo({ forza = false } = {}) {
  let cache = null;
  try { cache = JSON.parse(localStorage.getItem(CHIAVE_CACHE) || 'null'); } catch { /* ignora */ }
  if (!forza && cache && Date.now() - cache.aggiornato < DURATA_CACHE) return cache;
  try {
    const risp = await fetch(url());
    if (!risp.ok) throw new Error('Meteo non disponibile');
    const m = normalizzaMeteo(await risp.json());
    try { localStorage.setItem(CHIAVE_CACHE, JSON.stringify(m)); } catch { /* ignora */ }
    return m;
  } catch (e) {
    if (cache) return { ...cache, vecchio: true };
    return null;
  }
}

// Vento ora per ora per i prossimi giorni (per la simulazione sul terreno)
const CHIAVE_VENTO = 'orto-vento-v1';
export async function caricaVentoOrario() {
  let cache = null;
  try { cache = JSON.parse(localStorage.getItem(CHIAVE_VENTO) || 'null'); } catch { /* ignora */ }
  if (cache && Date.now() - cache.aggiornato < DURATA_CACHE) return cache.giorni;
  try {
    const p = new URLSearchParams({ latitude: CONFIG.latitudine, longitude: CONFIG.longitudine, timezone: 'Europe/Rome', forecast_days: '4',
      wind_speed_unit: 'kmh', hourly: 'wind_speed_10m,wind_direction_10m,wind_gusts_10m' });
    const risp = await fetch('https://api.open-meteo.com/v1/forecast?' + p.toString());
    if (!risp.ok) throw new Error('vento non disponibile');
    const h = (await risp.json()).hourly || {}; const giorni = {};
    (h.time || []).forEach((t, i) => { const g = t.slice(0, 10); (giorni[g] = giorni[g] || [])[Number(t.slice(11, 13))] = {
      v: h.wind_speed_10m?.[i] ?? 0, dir: h.wind_direction_10m?.[i] ?? null, raff: h.wind_gusts_10m?.[i] ?? 0 }; });
    try { localStorage.setItem(CHIAVE_VENTO, JSON.stringify({ aggiornato: Date.now(), giorni })); } catch { /* ignora */ }
    return giorni;
  } catch { return cache ? cache.giorni : null; }
}

// Meteo di un altro posto (per esempio un oliveto lontano da Torvaianica), con la sua copia valida un'ora
export async function caricaMeteoLuogo(lat, lon) {
  const chiave = `orto-meteo-luogo-${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
  let cache = null;
  try { cache = JSON.parse(localStorage.getItem(chiave) || 'null'); } catch { /* ignora */ }
  if (cache && Date.now() - cache.aggiornato < DURATA_CACHE) return cache;
  try {
    const risp = await fetch(url(lat, lon));
    if (!risp.ok) throw new Error('Meteo non disponibile');
    const m = normalizzaMeteo(await risp.json());
    try { localStorage.setItem(chiave, JSON.stringify(m)); } catch { /* ignora */ }
    return m;
  } catch { return cache ? { ...cache, vecchio: true } : null; }
}

// Il clima del posto: minime e massime di ogni giorno degli ultimi 5 anni (archivio Open-Meteo). Si scarica una volta e si tiene.
export function climaInMemoria(lat, lon) { try { return JSON.parse(localStorage.getItem(`orto-clima-${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`) || 'null'); } catch { return null; } }
export async function caricaClima(lat, lon, riassumi) {
  const gia = climaInMemoria(lat, lon); if (gia && Date.now() - gia.preso < 200 * 86400000) return gia;
  try {
    const a = new Date().getFullYear() - 1;
    const p = new URLSearchParams({ latitude: Number(lat).toFixed(4), longitude: Number(lon).toFixed(4), start_date: `${a - 4}-01-01`, end_date: `${a}-12-31`, daily: 'temperature_2m_min,temperature_2m_max', timezone: 'auto' });
    const risp = await fetch('https://archive-api.open-meteo.com/v1/archive?' + p.toString());
    if (!risp.ok) throw new Error('clima');
    const j = await risp.json(); if (!j.daily || !j.daily.time || j.daily.time.length < 700) throw new Error('clima');
    const cl = { ...riassumi(j.daily, j.elevation ?? null), preso: Date.now() };
    try { localStorage.setItem(`orto-clima-${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`, JSON.stringify(cl)); } catch { /* ignora */ }
    return cl;
  } catch { return gia || null; }
}

// Il meteo degli ultimi dieci anni sul terreno (archivio Open-Meteo): si scarica una volta, si riassume e si tiene il riassunto per un mese.
const CHIAVE_STORICO = 'orto-storico-v2';   // v2: minime tarate sulla stazione di Pratica di Mare
try { localStorage.removeItem('orto-storico-v1'); } catch { /* ignora */ }
export function storicoInMemoria() { try { return JSON.parse(localStorage.getItem(CHIAVE_STORICO) || 'null'); } catch { return null; } }
export async function caricaStorico(riassumi, { forza = false } = {}) {
  const gia = storicoInMemoria(); const fine = new Date().getFullYear() - 1;
  if (!forza && gia && gia.a === fine && Date.now() - gia.preso < 30 * 86400000) return gia;
  const chiedi = async (campi) => {
    const p = new URLSearchParams({ latitude: CONFIG.latitudine, longitude: CONFIG.longitudine, start_date: `${fine - 9}-01-01`, end_date: `${fine}-12-31`, daily: campi, timezone: 'auto', wind_speed_unit: 'kmh' });
    const risp = await fetch('https://archive-api.open-meteo.com/v1/archive?' + p.toString());
    if (!risp.ok) throw new Error('storico ' + risp.status);
    const j = await risp.json(); if (!j.daily || !j.daily.time || j.daily.time.length < 700) throw new Error('storico vuoto');
    return j.daily;
  };
  try {
    let giorni;
    try { giorni = await chiedi('temperature_2m_min,temperature_2m_max,precipitation_sum,wind_gusts_10m_max'); }
    catch { giorni = await chiedi('temperature_2m_min,temperature_2m_max,precipitation_sum'); } // se le raffiche non ci sono, almeno temperature e pioggia
    const s = riassumi(giorni); if (!s) throw new Error('storico incompleto');
    const con = { ...s, preso: Date.now() };
    try { localStorage.setItem(CHIAVE_STORICO, JSON.stringify(con)); } catch { /* ignora */ }
    return con;
  } catch { return gia ? { ...gia, vecchio: true } : null; }
}
