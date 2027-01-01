// Icone a tratto, tutte della stessa famiglia, per menu, barre e pulsanti.
// Le emoji degli ortaggi restano emoji: qui ci sono solo le icone "di servizio" del sito.
// I disegni seguono lo stile delle raccolte libere Feather e Lucide (licenze MIT / ISC).

const svg = (d) => `<svg class="ic" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;

export const ICONE = {
  casa: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  foglia: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  germoglio: '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
  piu: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  calendario: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
  aggiorna: '<path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
  indietro: '<path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/>',
  lente: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>',
  strumenti: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  euro: '<circle cx="12" cy="12" r="9.5"/><path d="M15.5 8.6a4.4 4.4 0 1 0 0 6.8"/><path d="M7.5 11h5.5"/><path d="M7.5 13.5h5.5"/>',
  etichetta: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><path d="M7 7h.01"/>',
  pioggia: '<path d="M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"/><path d="M8 19v2"/><path d="M8 13v2"/><path d="M16 19v2"/><path d="M16 13v2"/><path d="M12 21v2"/><path d="M12 15v2"/>',
  campanella: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  grafico: '<path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/>',
  foto: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  strati: '<path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>',
  ripeti: '<path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  sole: '<circle cx="12" cy="12" r="5"/><path d="M12 1v2"/><path d="M12 21v2"/><path d="M4.22 4.22l1.42 1.42"/><path d="M18.36 18.36l1.42 1.42"/><path d="M1 12h2"/><path d="M21 12h2"/><path d="M4.22 19.78l1.42-1.42"/><path d="M18.36 5.64l1.42-1.42"/>',
  cesta: '<path d="M5 10l1.6 9.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L19 10"/><path d="M3 10h18"/><path d="M8 10l3-6"/><path d="M16 10l-3-6"/><path d="M10 14v2.5"/><path d="M14 14v2.5"/>',
  pacco: '<path d="M16.5 9.4L7.5 4.21"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05"/><path d="M12 22.08V12"/>',
  segnaposto: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  bandiera: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  oliva: '<ellipse cx="11.500" cy="15" rx="5" ry="6.500"/><path d="M11.500 8.500C11.500 6 10 4 7.500 3"/><path d="M11.500 8.500c1-3.500 4-5.500 8.500-5.500 0 3.500-3.500 6-8.500 5.500z"/>',
  scarica: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
  bussola: '<circle cx="12" cy="12" r="10"/><path d="M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z"/>',
  libro: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  vicini: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  lampadina: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.500A4.610 4.610 0 0 1 8.910 14"/>',
  stella: '<path d="M12 2l3.090 6.260L22 9.270l-5 4.870 1.180 6.880L12 17.770l-6.180 3.250L7 14.140 2 9.270l6.910-1.010L12 2z"/>',
  persona: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  matita: '<path d="M12 20h9"/><path d="M16.500 3.500a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.500 3.500z"/>',
  lucchetto: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  telefono: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
  spunta: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
  griglia: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  peperoncino: '<path d="M14.500 7.500c3 1.500 4.500 4.500 3.500 8-1 3.500-4.500 5.500-9 5.500-2 0-3.500-.5-4.500-1.500 5 .5 7.500-2.500 7.500-7 0-2 .5-4 2.500-5z"/><path d="M14.500 7.500c-.5-2 .5-4 3-4.500"/>',
  goccia: '<path d="M12 2.690l5.660 5.660a8 8 0 1 1-11.310 0z"/>',
  scudo: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  ampolla: '<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.720 20.550a1 1 0 0 0 .9 1.450h12.760a1 1 0 0 0 .9-1.450l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.500 2h7"/><path d="M7 16h10"/>',
  forbici: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.120 15.880"/><path d="M14.470 14.480L20 20"/><path d="M8.120 8.120L12 12"/>',
  sacco: '<path d="M8 3h8l-1.500 4h-5z"/><path d="M9.500 7C6 10 4 13 4 16.500A4.500 4.500 0 0 0 8.500 21h7a4.500 4.500 0 0 0 4.500-4.500C20 13 18 10 14.500 7"/><path d="M12 12v5"/><path d="M9.500 14.500h5"/>',
  nodo: '<path d="M10 13a5 5 0 0 0 7.540.540l3-3a5 5 0 0 0-7.070-7.070l-1.720 1.710"/><path d="M14 11a5 5 0 0 0-7.540-.540l-3 3a5 5 0 0 0 7.070 7.070l1.710-1.710"/>',
  zappa: '<path d="M21 3L10.500 13.500"/><path d="M12.500 15.500l-4-4L3 13c-.5 2.500.5 5.500 2.500 7.500s5 3 7.500 2.500z"/>',
  nota: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
  orologio: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  cestino: '<path d="M3 6h18"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  busta: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/>',
  occhio: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  stampante: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  mappa: '<path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z"/><path d="M8 2v16"/><path d="M16 6v16"/>',
  fiocco: '<path d="M12 2v20"/><path d="M3.340 7l17.320 10"/><path d="M3.340 17L20.660 7"/><path d="M9.500 3.500L12 6l2.500-2.500"/><path d="M9.500 20.500L12 18l2.500 2.500"/>',
  seme: '<path d="M12 21c-4.500 0-7-3-7-7.500C5 8 9 3.500 12 3c3 .5 7 5 7 10.500 0 4.500-2.500 7.500-7 7.500z"/><path d="M12 21v-9"/><path d="M12 14l3-3"/>',
};

export const icona = (nome) => svg(ICONE[nome] || '');

// emoji che oggi stanno nei menu → [icona, tono di colore]
const DA_EMOJI = {
  '🏠': ['casa'], '🌿': ['foglia'], '＋': ['piu'], '📅': ['calendario'], '☰': ['menu'], '🔄': ['aggiorna'], '←': ['indietro'], '🔍': ['lente'],
  '🌱': ['germoglio', 'verde'], '🛠': ['strumenti', 'terra'], '💶': ['euro', 'terra'], '🌦': ['pioggia', 'blu'], '🔔': ['campanella', 'blu'],
  '📊': ['grafico', 'verde'], '📷': ['foto', 'verde'], '🍂': ['strati', 'verde'], '🔁': ['ripeti', 'verde'], '☀': ['sole', 'verde'],
  '🧺': ['cesta', 'arancio'], '📦': ['pacco', 'arancio'], '📍': ['segnaposto', 'arancio'], '🎪': ['bandiera', 'arancio'],
  '🫒': ['oliva', 'oliva'], '📥': ['scarica', 'oliva'], '🧭': ['bussola', 'viola'], '📖': ['libro', 'viola'], '🤝': ['vicini', 'viola'],
  '💡': ['lampadina', 'viola'], '✨': ['stella', 'viola'], '👤': ['persona', 'grigio'], '✍': ['matita', 'grigio'], '🔒': ['lucchetto', 'grigio'],
  '📲': ['telefono', 'grigio'], '✅': ['spunta'], '🗓': ['griglia'], '🌶': ['peperoncino'], '💧': ['goccia', 'blu'],
  '🛡': ['scudo', 'blu'], '🧴': ['ampolla', 'viola'], '✂': ['forbici', 'grigio'], '🌾': ['sacco', 'terra'], '🪢': ['nodo', 'terra'], '⛏': ['zappa', 'terra'],
  '🔧': ['strumenti', 'grigio'], '📝': ['nota', 'grigio'], '⏳': ['orologio', 'arancio'], '🗑': ['cestino'], '✏': ['matita'], '⬇': ['scarica'], '✉': ['busta'],
  '🥬': ['germoglio'], '👀': ['occhio'], '🖨': ['stampante'], '🗺': ['mappa'], '❄': ['fiocco'], '🌰': ['seme', 'terra'],
};
// nella pagina "Altro" il colore segue il gruppo della voce, non l'emoji
const DA_PAGINA = {
  '#/adesso': ['germoglio', 'blu'], '#/risparmiare': ['etichetta', 'verde'], '#/vendita': ['cesta', 'arancio'],
  '#/guida': ['libro', 'viola'], '#/uso': ['bussola', 'viola'], '#/acqua': ['goccia', 'verde'], '#/terra?apri=scorte': ['seme', 'verde'], '#/terra?apri=sovescio': ['foglia', 'verde'],
};

const DOVE = 'nav.tab a > span, .barra .logo, .barra .aggiorna-btn, .barra [aria-label="Indietro"], .barra .cerca-testa, .barra .campana-btn, .cerca-finta > span, .cerca-barra > span, .menu .voce > span:first-child, .voce.ad-link > span:first-child, .sezioni button > span, .ordini-nuovi.riga > span:first-child, .att-ic, .azione > span';

// Sostituisce le emoji "di servizio" con le icone disegnate, dentro l'elemento dato. Si può richiamare quante volte si vuole.
export function vesti(radice) {
  radice.querySelectorAll('.menu-tit:not([data-ic])').forEach((t) => { t.dataset.ic = '1';
    const n = t.firstChild; if (n && n.nodeType === 3) n.textContent = n.textContent.replace(/^[^\p{L}\p{N}]+/u, ''); });
  radice.querySelectorAll(DOVE).forEach((e) => {
    if (e.dataset.ic) return;
    const chiave = e.textContent.trim().replace(/\uFE0F/g, '');
    const voce = e.closest('.voce'); const pagina = voce && voce.getAttribute('href');
    const scelta = (e.matches('.menu .voce > span') && DA_PAGINA[pagina]) || DA_EMOJI[chiave];
    if (!scelta) { e.dataset.ic = '0'; return; }
    e.dataset.ic = '1'; e.innerHTML = icona(scelta[0]); e.classList.add('ha-ic');
    if (scelta[1]) e.classList.add('tono-' + scelta[1]);
  });
  // pulsanti e scritte da toccare che cominciano con una faccina "di servizio": la faccina diventa l'icona
  radice.querySelectorAll('.btn, .link, .due-sez button').forEach((b) => {
    const n = b.firstChild; if (!n || n.nodeType !== 3) return;
    const m = n.textContent.match(/^\s*(\S+?)\uFE0F?(?:\s+|$)/u); if (!m) return;
    const scelta = DA_EMOJI[m[1]]; if (!scelta || m[1] === '＋') return;
    n.textContent = n.textContent.slice(m[0].length);
    const s = document.createElement('span'); s.className = 'ic-in'; s.innerHTML = icona(scelta[0]); b.insertBefore(s, n);
  });
}
