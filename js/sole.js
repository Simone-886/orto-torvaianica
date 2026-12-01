// Posizione del sole (formule astronomiche approssimate, errore di circa 1 grado) per la simulazione sul terreno
const RAD = Math.PI / 180;
const giornoAnno = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5); };

// Ore di differenza dall'ora di Greenwich in Italia in quel giorno (1 = ora solare, 2 = ora legale)
export function fusoRoma(iso) {
  try {
    const [y, m, d] = iso.split('-').map(Number);
    const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', hour12: false }).format(new Date(Date.UTC(y, m - 1, d, 12))));
    return h - 12;
  } catch { return 1; }
}
function base(iso, lon) {
  const n = giornoAnno(iso);
  const decl = 23.44 * Math.sin(RAD * (360 / 365) * (284 + n));
  const b = RAD * (360 / 364) * (n - 81);
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b); // minuti
  const correzione = 4 * (lon - 15 * fusoRoma(iso)) + eot; // minuti da aggiungere all'ora dell'orologio
  return { decl, correzione };
}
// minuti = minuti dalla mezzanotte, ora dell'orologio in Italia. Restituisce azimut (0 = nord, 90 = est) e altezza in gradi.
export function posizioneSole(iso, minuti, lat, lon) {
  const { decl, correzione } = base(iso, lon);
  const H = RAD * 15 * ((minuti + correzione) / 60 - 12);
  const f = RAD * lat; const d = RAD * decl;
  const sinAlt = Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt))) / RAD;
  const az = (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(f) - Math.tan(d) * Math.cos(f)) / RAD + 180 + 360) % 360;
  return { az, alt };
}
export function albaTramonto(iso, lat, lon) {
  const { decl, correzione } = base(iso, lon);
  const cosH0 = (Math.sin(RAD * -0.833) - Math.sin(RAD * lat) * Math.sin(RAD * decl)) / (Math.cos(RAD * lat) * Math.cos(RAD * decl));
  const H0 = Math.acos(Math.max(-1, Math.min(1, cosH0))) / RAD;
  const mezzogiorno = 720 - correzione;
  return { alba: Math.round(mezzogiorno - 4 * H0), tramonto: Math.round(mezzogiorno + 4 * H0), mezzogiorno: Math.round(mezzogiorno) };
}
const VENTI = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'];
export const direzione = (az) => VENTI[Math.round(az / 45) % 8];
export const ora = (minuti) => `${String(Math.floor(minuti / 60)).padStart(2, '0')}:${String(Math.round(minuti) % 60).padStart(2, '0')}`;
