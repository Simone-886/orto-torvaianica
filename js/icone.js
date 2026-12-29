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
};
// nella pagina "Altro" il colore segue il gruppo della voce, non l'emoji
const DA_PAGINA = {
  '#/adesso': ['germoglio', 'blu'], '#/risparmiare': ['etichetta', 'verde'], '#/vendita': ['cesta', 'arancio'],
  '#/guida': ['libro', 'viola'], '#/uso': ['bussola', 'viola'],
};

const DOVE = 'nav.tab a > span, .barra .logo, .barra .aggiorna-btn, .barra [aria-label="Indietro"], .cerca-finta > span, .cerca-barra > span, .menu .voce > span:first-child, .voce.ad-link > span:first-child, .sezioni button > span';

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
    if (scelta[1] && voce) e.classList.add('tono-' + scelta[1]);
  });
}
