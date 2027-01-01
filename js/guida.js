// Guida pratica: come si pianta, come si sostiene, come si lega, come si taglia.
// Solo testi e disegni: nessun dato personale, nessuna chiamata in rete.

// ---------- Disegni (piccoli schemi) ----------
const T = 'stroke="#8a5a2b" stroke-width="2.4" stroke-linecap="round" fill="none"'; // canne e pali
const F = 'stroke="#555" stroke-width="1.2" fill="none"'; // fili e spago
const P = 'stroke="#2f7d32" stroke-width="2.2" stroke-linecap="round" fill="none"'; // pianta
const terra = '<line x1="4" y1="84" x2="156" y2="84" stroke="#b08a5a" stroke-width="3" stroke-linecap="round"/>';
const foglia = (x, y, r = 5) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.55}" fill="#4caf50"/>`;
const frutto = (x, y) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#d9342b"/>`;
const svg = (dentro) => `<svg viewBox="0 0 160 92" class="disegno" role="img" aria-hidden="true">${dentro}${terra}</svg>`;

export const DISEGNI = {
  capanna: svg(`
    <line x1="30" y1="84" x2="62" y2="14" ${T}/><line x1="76" y1="84" x2="44" y2="14" ${T}/>
    <line x1="84" y1="84" x2="116" y2="14" ${T}/><line x1="130" y1="84" x2="98" y2="14" ${T}/>
    <line x1="40" y1="20" x2="122" y2="20" ${T}/>
    <path d="M32 82 C36 62 44 48 52 30" ${P}/><path d="M128 82 C124 62 116 48 108 30" ${P}/>
    ${foglia(38, 62)}${foglia(47, 44)}${foglia(122, 62)}${foglia(113, 44)}${frutto(42, 54)}${frutto(118, 54)}`),
  filare: svg(`
    <line x1="14" y1="84" x2="14" y2="12" ${T}/><line x1="146" y1="84" x2="146" y2="12" ${T}/>
    <line x1="14" y1="18" x2="146" y2="18" ${F}/><line x1="14" y1="40" x2="146" y2="40" ${F}/><line x1="14" y1="62" x2="146" y2="62" ${F}/>
    ${[44, 80, 116].map((x) => `<path d="M${x} 84 L${x} 22" ${P}/>${foglia(x - 7, 70)}${foglia(x + 7, 52)}${foglia(x - 7, 32)}${frutto(x + 5, 64)}`).join('')}`),
  tutore: svg(`
    <line x1="80" y1="90" x2="80" y2="8" ${T}/>
    <path d="M74 84 C72 64 76 44 74 16" ${P}/>
    ${foglia(64, 66)}${foglia(66, 44)}${foglia(64, 24)}${frutto(68, 56)}${frutto(69, 34)}
    <path d="M72 60 C76 56 78 64 82 60" ${F}/><path d="M72 38 C76 34 78 42 82 38" ${F}/>
    <line x1="80" y1="84" x2="80" y2="90" stroke="#8a5a2b" stroke-width="2.4" stroke-dasharray="2 2"/>`),
  spago: svg(`
    <line x1="14" y1="84" x2="14" y2="10" ${T}/><line x1="146" y1="84" x2="146" y2="10" ${T}/>
    <line x1="14" y1="14" x2="146" y2="14" stroke="#555" stroke-width="1.8"/>
    ${[50, 80, 110].map((x) => `<line x1="${x}" y1="14" x2="${x}" y2="82" ${F} stroke-dasharray="3 2"/>
      <path d="M${x} 84 C${x - 5} 70 ${x + 5} 60 ${x} 48 C${x - 5} 38 ${x + 5} 30 ${x} 20" ${P}/>${foglia(x - 8, 62)}${foglia(x + 8, 40)}${frutto(x + 5, 56)}`).join('')}`),
  rete: svg(`
    <line x1="14" y1="84" x2="14" y2="12" ${T}/><line x1="146" y1="84" x2="146" y2="12" ${T}/>
    ${[18, 32, 46, 60, 74].map((y) => `<line x1="14" y1="${y}" x2="146" y2="${y}" ${F}/>`).join('')}
    ${[36, 58, 80, 102, 124].map((x) => `<line x1="${x}" y1="18" x2="${x}" y2="84" ${F}/>`).join('')}
    <path d="M48 84 C40 66 60 54 52 36" ${P}/><path d="M92 84 C100 66 82 52 92 30" ${P}/>
    ${foglia(44, 60)}${foglia(58, 44)}${foglia(98, 62)}${foglia(86, 42)}`),
  reteInclinata: (() => {
    // vista di lato: la rete è il lato sinistro della capanna, i cetrioli pendono sotto, la lattuga sta all'ombra
    const su = (t) => [44 + 50 * t, 96 - 81 * t]; // punto lungo il palo con la rete
    const frutti = [0.36, 0.5, 0.64, 0.78].map((t) => { const [x, y] = su(t); return `<line x1="${x + 2}" y1="${y + 1}" x2="${x + 6}" y2="${y + 6}" stroke="#2f7d32" stroke-width="1.2"/><rect x="${x + 3.6}" y="${y + 5}" width="5" height="${t < 0.45 ? 12 : 14}" rx="2.5" fill="#2f7d32"/>`; }).join('');
    const foglie = [0.2, 0.34, 0.48, 0.62, 0.76, 0.9].map((t, i) => { const [x, y] = su(t); return `<ellipse cx="${x - 8}" cy="${y - 3}" rx="6" ry="3.4" fill="${i % 2 ? '#4caf50' : '#3f9a45'}" transform="rotate(-58 ${x - 8} ${y - 3})"/>`; }).join('');
    const maglie = [0.12, 0.26, 0.4, 0.54, 0.68, 0.82].map((t) => { const [x, y] = su(t); return `<line x1="${x - 5.5}" y1="${y - 3.2}" x2="${x - 0.5}" y2="${y - 0.3}" stroke="#777" stroke-width="1"/>`; }).join('');
    const cespo = (x) => `<ellipse cx="${x}" cy="90" rx="8" ry="4.6" fill="#8fce5f"/><ellipse cx="${x - 3}" cy="88.5" rx="4.5" ry="3" fill="#b5e08a"/><ellipse cx="${x + 3.5}" cy="89" rx="4" ry="2.8" fill="#a6d878"/>`;
    return `<svg viewBox="0 0 160 112" class="disegno" role="img" aria-hidden="true">
    <polygon points="52,96 89.5,22 112,96" fill="#2f7d32" opacity="0.1"/>
    <circle cx="17" cy="17" r="6" fill="#f2b632"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="${17 + 8.5 * Math.cos(a * Math.PI / 180)}" y1="${17 + 8.5 * Math.sin(a * Math.PI / 180)}" x2="${17 + 11.5 * Math.cos(a * Math.PI / 180)}" y2="${17 + 11.5 * Math.sin(a * Math.PI / 180)}" stroke="#f2b632" stroke-width="1.6" stroke-linecap="round"/>`).join('')}
    <line x1="124" y1="96" x2="86" y2="15" ${T}/><line x1="44" y1="96" x2="94" y2="15" ${T}/>
    <circle cx="90" cy="17.5" r="3.6" fill="#8a5a2b"/>
    <line x1="39" y1="93" x2="88" y2="13.6" stroke="#777" stroke-width="1.1"/>${maglie}
    <path d="M40 96 C44 84 50 76 55 66 C61 56 66 46 72 37 C77 29 81 23 85 17" ${P}/>
    ${foglie}${frutti}
    ${cespo(84)}${cespo(103)}
    <line x1="4" y1="96" x2="156" y2="96" stroke="#b08a5a" stroke-width="3" stroke-linecap="round"/>
    <line x1="146" y1="96" x2="146" y2="17" stroke="#999" stroke-width="1" stroke-dasharray="2 3"/><text x="150" y="58" font-size="7.5" fill="#555" text-anchor="middle" transform="rotate(90 150 58)">circa 1,7 m</text>
    <text x="30" y="52" font-size="7.5" fill="#555" text-anchor="middle">rete</text>
    <text x="110" y="42" font-size="7.5" fill="#2f7d32">cetrioli</text><text x="110" y="50" font-size="7.5" fill="#2f7d32">sotto</text>
    <text x="40" y="107" font-size="7.5" fill="#555" text-anchor="middle">si pianta qui</text>
    <text x="100" y="107" font-size="7.5" fill="#555" text-anchor="middle">lattuga all'ombra</text></svg>`;
  })(),
  recinto: svg(`
    <line x1="50" y1="84" x2="50" y2="26" ${T}/><line x1="110" y1="84" x2="110" y2="26" ${T}/><line x1="80" y1="84" x2="80" y2="20" ${T}/>
    <ellipse cx="80" cy="44" rx="31" ry="6" ${F}/><ellipse cx="80" cy="64" rx="31" ry="6" ${F}/>
    <path d="M78 84 C76 70 80 60 76 44" ${P}/><path d="M76 62 C66 56 62 50 60 44" ${P}/><path d="M77 58 C88 52 94 48 98 40" ${P}/>
    ${foglia(62, 42)}${foglia(98, 38)}${foglia(74, 40)}${frutto(88, 56)}${frutto(68, 60)}`),
  nodo: `<svg viewBox="0 0 160 92" class="disegno" role="img" aria-hidden="true">
    <line x1="104" y1="4" x2="104" y2="88" stroke="#8a5a2b" stroke-width="9" stroke-linecap="round"/>
    <line x1="58" y1="4" x2="58" y2="88" stroke="#2f7d32" stroke-width="7" stroke-linecap="round"/>
    <path d="M46 46 C46 34 70 34 81 46 C92 58 116 58 116 46 C116 34 92 34 81 46 C70 58 46 58 46 46 Z" stroke="#c98a2b" stroke-width="2.6" fill="none"/>
    <text x="50" y="14" font-size="8" text-anchor="end" fill="#2f7d32">fusto</text>
    <text x="112" y="14" font-size="8" fill="#8a5a2b">canna</text></svg>`,
  femminella: `<svg viewBox="0 0 160 92" class="disegno" role="img" aria-hidden="true">
    <line x1="70" y1="90" x2="70" y2="4" stroke="#2f7d32" stroke-width="6" stroke-linecap="round"/>
    <path d="M70 58 C92 54 112 50 134 52" stroke="#2f7d32" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${foglia(140, 52, 9)}
    <path d="M72 56 C80 44 86 36 90 24" stroke="#7cc47f" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    ${foglia(93, 20, 5)}
    <line x1="72" y1="42" x2="96" y2="50" stroke="#d9342b" stroke-width="2.4"/>
    <text x="84" y="12" font-size="8" fill="#d9342b">femminella: via</text>
    <text x="100" y="72" font-size="8" fill="#2f7d32">foglia: resta</text></svg>`,
  biforcazione: `<svg viewBox="0 0 160 92" class="disegno" role="img" aria-hidden="true">
    <line x1="80" y1="88" x2="80" y2="50" stroke="#2f7d32" stroke-width="6" stroke-linecap="round"/>
    <path d="M80 50 C70 38 60 26 52 10" stroke="#2f7d32" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M80 50 C90 38 100 26 108 10" stroke="#2f7d32" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${foglia(44, 14, 7)}${foglia(116, 14, 7)}
    <circle cx="80" cy="42" r="5" fill="#fff" stroke="#c9a400" stroke-width="2"/>
    <line x1="72" y1="34" x2="88" y2="50" stroke="#d9342b" stroke-width="2.4"/>
    <path d="M80 70 C90 66 96 62 102 56" stroke="#7cc47f" stroke-width="3" fill="none" stroke-linecap="round"/>
    <line x1="88" y1="58" x2="98" y2="70" stroke="#d9342b" stroke-width="2.4"/>
    <text x="4" y="40" font-size="8" fill="#d9342b">primo fiore: via</text>
    <text x="104" y="74" font-size="8" fill="#d9342b">germoglio</text><text x="104" y="83" font-size="8" fill="#d9342b">basso: via</text></svg>`,
  punta: `<svg viewBox="0 0 160 92" class="disegno" role="img" aria-hidden="true">
    <line x1="80" y1="88" x2="80" y2="30" stroke="#2f7d32" stroke-width="5" stroke-linecap="round"/>
    <line x1="80" y1="24" x2="80" y2="8" stroke="#7cc47f" stroke-width="4" stroke-linecap="round"/>
    ${foglia(70, 10, 5)}${foglia(90, 12, 5)}
    ${foglia(66, 36, 8)}${foglia(94, 36, 8)}${foglia(66, 56, 8)}${foglia(94, 56, 8)}${foglia(66, 74, 8)}${foglia(94, 74, 8)}
    <line x1="68" y1="27" x2="92" y2="27" stroke="#d9342b" stroke-width="2.4"/>
    <text x="98" y="22" font-size="8" fill="#d9342b">taglia qui,</text><text x="98" y="31" font-size="8" fill="#d9342b">sopra 2 foglie</text></svg>`,
  cuore: `<svg viewBox="0 0 160 92" class="disegno" role="img" aria-hidden="true">
    <line x1="4" y1="80" x2="156" y2="80" stroke="#b08a5a" stroke-width="3" stroke-linecap="round"/>
    <path d="M80 80 C60 70 40 56 26 34" stroke="#4caf50" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M80 80 C100 70 120 56 134 34" stroke="#4caf50" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M80 80 C74 62 72 44 74 26" stroke="#2f7d32" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M80 80 C86 62 88 44 86 26" stroke="#2f7d32" stroke-width="6" fill="none" stroke-linecap="round"/>
    <line x1="50" y1="76" x2="66" y2="62" stroke="#d9342b" stroke-width="2.4"/><line x1="110" y1="76" x2="94" y2="62" stroke="#d9342b" stroke-width="2.4"/>
    <text x="4" y="24" font-size="8" fill="#d9342b">foglie esterne:</text><text x="4" y="33" font-size="8" fill="#d9342b">si raccolgono</text>
    <text x="96" y="16" font-size="8" fill="#2f7d32">cuore: resta</text></svg>`,
  cetriolo: svg(`
    <line x1="80" y1="84" x2="80" y2="6" ${F} stroke-dasharray="3 2"/>
    <path d="M80 84 C76 66 84 50 80 34 C78 24 82 16 80 8" ${P}/>
    ${foglia(68, 70)}${foglia(92, 60)}
    <path d="M80 66 C90 64 96 62 102 58" stroke="#7cc47f" stroke-width="2.4" fill="none"/><line x1="88" y1="58" x2="96" y2="70" stroke="#d9342b" stroke-width="2.4"/>
    <line x1="30" y1="54" x2="130" y2="54" stroke="#999" stroke-width="1" stroke-dasharray="2 3"/>
    <text x="4" y="52" font-size="7.5" fill="#555">50 cm</text><text x="104" y="74" font-size="7.5" fill="#d9342b">sotto: tutto via</text>
    <path d="M80 40 C92 36 104 34 116 30" ${P}/>${foglia(98, 30)}${foglia(112, 26)}
    <rect x="92" y="38" width="5" height="12" rx="2.5" fill="#2f7d32"/>
    <line x1="120" y1="22" x2="120" y2="38" stroke="#d9342b" stroke-width="2.4"/><text x="92" y="16" font-size="7.5" fill="#d9342b">via dopo 2 foglie</text>`),
  zucchina: svg(`
    <line x1="84" y1="84" x2="84" y2="14" ${T}/>
    <path d="M78 84 C76 64 80 44 78 22" stroke="#2f7d32" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M78 30 C62 24 50 22 40 16" ${P}/><ellipse cx="34" cy="14" rx="10" ry="7" fill="#4caf50"/>
    <path d="M78 34 C96 26 110 22 120 16" ${P}/><ellipse cx="126" cy="14" rx="10" ry="7" fill="#4caf50"/>
    <path d="M78 70 C60 70 46 72 36 76" stroke="#b9a25a" stroke-width="2.2" fill="none"/><ellipse cx="30" cy="77" rx="9" ry="5" fill="#c9b458"/>
    <line x1="60" y1="62" x2="68" y2="78" stroke="#d9342b" stroke-width="2.4"/>
    <rect x="86" y="50" width="22" height="7" rx="3.5" fill="#2f7d32"/>
    <text x="4" y="58" font-size="7.5" fill="#d9342b">foglia vecchia: via</text>`),
  rincalzo: svg(`
    <path d="M50 84 C62 84 70 62 80 62 C90 62 98 84 110 84 Z" fill="#b08a5a"/>
    <line x1="80" y1="70" x2="80" y2="20" stroke="#2f7d32" stroke-width="4" stroke-linecap="round"/>
    ${foglia(68, 30, 8)}${foglia(92, 30, 8)}${foglia(68, 46, 8)}${foglia(92, 46, 8)}
    <path d="M24 78 C34 70 42 70 52 76" stroke="#555" stroke-width="1.4" fill="none"/>
    <path d="M136 78 C126 70 118 70 108 76" stroke="#555" stroke-width="1.4" fill="none"/>
    <text x="6" y="66" font-size="7.5" fill="#555">terra verso</text><text x="6" y="74" font-size="7.5" fill="#555">il piede</text>`),
  cavolfiore: svg(`
    <ellipse cx="80" cy="56" rx="20" ry="14" fill="#f3efe0" stroke="#cfc8ad"/>
    <path d="M80 84 C56 80 40 60 44 34" stroke="#4caf50" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M80 84 C104 80 120 60 116 34" stroke="#4caf50" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M62 60 C66 40 78 36 96 44" stroke="#2f7d32" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M98 60 C94 42 82 38 66 46" stroke="#2f7d32" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>
    <text x="4" y="14" font-size="7.5" fill="#2f7d32">foglie piegate sopra la testa</text>`),
  scapo: svg(`
    <ellipse cx="80" cy="82" rx="9" ry="7" fill="#f0e6d8" stroke="#c9b8a0"/>
    <path d="M80 76 C74 56 66 40 56 24" ${P}/><path d="M80 76 C86 56 94 40 104 24" ${P}/>
    <path d="M80 76 C80 50 80 34 84 22 C90 8 104 10 100 22 C97 30 88 26 92 20" stroke="#7cc47f" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <line x1="72" y1="42" x2="90" y2="42" stroke="#d9342b" stroke-width="2.4"/>
    <text x="96" y="46" font-size="7.5" fill="#d9342b">taglia lo scapo</text>`),
  stoloni: svg(`
    <path d="M40 84 C34 70 30 62 24 56" ${P}/><path d="M40 84 C42 70 44 60 48 52" ${P}/><path d="M40 84 C50 74 56 68 62 64" ${P}/>
    ${foglia(22, 54, 7)}${foglia(48, 50, 7)}${foglia(64, 62, 7)}${frutto(34, 78)}
    <path d="M46 80 C70 70 92 70 116 80" stroke="#c98a2b" stroke-width="1.8" fill="none"/>
    <path d="M116 82 C114 74 112 70 108 66" ${P}/><path d="M116 82 C120 74 122 70 126 66" ${P}/>${foglia(106, 64, 5)}${foglia(128, 64, 5)}
    <line x1="72" y1="64" x2="84" y2="80" stroke="#d9342b" stroke-width="2.4"/>
    <text x="52" y="40" font-size="7.5" fill="#d9342b">stolone: taglia</text><text x="100" y="56" font-size="7.5" fill="#555">piantina nuova</text>`),
  asparago: svg(`
    ${[50, 80, 110].map((x, i) => `<line x1="${x}" y1="84" x2="${x}" y2="${[40, 30, 52][i]}" stroke="#5a9e3a" stroke-width="5" stroke-linecap="round"/>
      <path d="M${x - 3} ${[40, 30, 52][i] + 4} L${x} ${[40, 30, 52][i] - 6} L${x + 3} ${[40, 30, 52][i] + 4} Z" fill="#3d7a28"/>`).join('')}
    <line x1="70" y1="86" x2="90" y2="86" stroke="#d9342b" stroke-width="2.4"/>
    <text x="4" y="16" font-size="7.5" fill="#555">turioni alti 15–20 cm: taglio a filo terra</text>`),
  carducci: svg(`
    <path d="M80 84 C76 60 74 40 78 20" stroke="#2f7d32" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M80 84 C70 66 58 52 46 44" stroke="#4caf50" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M80 84 C92 66 104 54 116 46" stroke="#4caf50" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M80 84 C60 80 44 74 30 70" stroke="#9ccc9c" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M80 84 C100 80 116 76 132 72" stroke="#9ccc9c" stroke-width="4" fill="none" stroke-linecap="round"/>
    <line x1="48" y1="68" x2="56" y2="84" stroke="#d9342b" stroke-width="2.4"/><line x1="112" y1="70" x2="106" y2="84" stroke="#d9342b" stroke-width="2.4"/>
    <text x="4" y="14" font-size="7.5" fill="#2f7d32">ne restano 2–3 robusti</text><text x="96" y="14" font-size="7.5" fill="#d9342b">gli altri: via</text>`),
  dirado: svg(`
    ${[20, 34, 48, 62, 76, 90, 104, 118, 132].map((x, i) => `<line x1="${x}" y1="84" x2="${x}" y2="64" stroke="${i % 3 === 1 ? '#2f7d32' : '#9ccc9c'}" stroke-width="2.4"/>
      <ellipse cx="${x - 4}" cy="62" rx="4" ry="2.4" fill="${i % 3 === 1 ? '#4caf50' : '#bfe0bf'}"/><ellipse cx="${x + 4}" cy="62" rx="4" ry="2.4" fill="${i % 3 === 1 ? '#4caf50' : '#bfe0bf'}"/>
      ${i % 3 === 1 ? '' : `<line x1="${x - 4}" y1="68" x2="${x + 4}" y2="78" stroke="#d9342b" stroke-width="1.8"/>`}`).join('')}
    <text x="4" y="20" font-size="7.5" fill="#555">resta una piantina ogni tanto:</text><text x="4" y="30" font-size="7.5" fill="#555">le altre si tagliano al piede</text>`),
  melone: `<svg viewBox="0 0 160 110" class="disegno" role="img" aria-hidden="true">
    <circle cx="14" cy="56" r="5" fill="#8a5a2b"/>
    <line x1="14" y1="56" x2="78" y2="56" stroke="#2f7d32" stroke-width="4" stroke-linecap="round"/>
    ${[30, 46, 62, 76].map((x, i) => `<ellipse cx="${x}" cy="${i % 2 ? 66 : 46}" rx="6" ry="4" fill="#4caf50"/>`).join('')}
    <line x1="80" y1="48" x2="80" y2="64" stroke="#d9342b" stroke-width="2.6"/>
    <text x="84" y="60" font-size="8" fill="#d9342b">1</text>
    <path d="M46 56 C60 36 84 26 120 22" stroke="#2f7d32" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M62 56 C76 78 96 88 124 90" stroke="#2f7d32" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${[[70, 38], [86, 30], [102, 25]].map(([x, y]) => `<ellipse cx="${x}" cy="${y - 6}" rx="5" ry="3.4" fill="#4caf50"/>`).join('')}
    ${[[78, 76], [92, 84]].map(([x, y]) => `<ellipse cx="${x}" cy="${y + 7}" rx="5" ry="3.4" fill="#4caf50"/>`).join('')}
    <line x1="122" y1="14" x2="122" y2="30" stroke="#d9342b" stroke-width="2.6"/><text x="126" y="20" font-size="8" fill="#d9342b">2</text>
    <path d="M102 88 C108 78 116 72 124 70" stroke="#7cc47f" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <circle cx="112" cy="70" r="6.5" fill="#e2c35a" stroke="#b8962e"/>
    <ellipse cx="121" cy="64" rx="4.5" ry="3" fill="#4caf50"/><ellipse cx="130" cy="64" rx="4.5" ry="3" fill="#4caf50"/>
    <line x1="137" y1="62" x2="137" y2="78" stroke="#d9342b" stroke-width="2.6"/><text x="141" y="74" font-size="8" fill="#d9342b">3</text>
    <text x="4" y="104" font-size="8" fill="#555">dall'alto · in rosso i tre tagli</text></svg>`,
};

// ---------- Tecniche generali ----------
export const TECNICHE = [
  { id: 'goccia', titolo: '💧 Impianto a goccia', voci: [
    { id: 'vena', video: 'impianto irrigazione a goccia orto tubo principale ala gocciolante', nome: 'Vena principale e stacchi per ogni filare',
      foto: [['irrigazione-vena.jpg', 'La vena corre sul bordo del lotto: da lì parte una linea per ogni filare.'], ['irrigazione-ala.jpg', 'L\'ala gocciolante stesa lungo il filare, accanto alle piantine.']],
      cosa: 'Un tubo più grosso (la vena) corre lungo un bordo del lotto. Da lì parte uno stacco per ogni filare, con la sua ala gocciolante: il tubo sottile con un gocciolatore ogni tanto.',
      come: ['Stendi la vena sul bordo del lotto, dal lato del rubinetto, e chiudila in fondo con un tappo.',
        'Se il rubinetto è a metà lotto, le vene sono due: una per parte, ognuna con il suo tappo in fondo.',
        'Segna sulla vena dove passa ogni filare: nello schema del lotto trovi la distanza di ogni stacco dal rubinetto.',
        'A ogni segno fora la vena e innesta un raccordo: meglio con il suo rubinettino, così chiudi i filari vuoti.',
        'Stendi l\'ala gocciolante lungo il filare, con i gocciolatori verso l\'alto, e chiudila in fondo.',
        'Se usi il telo, l\'ala va stesa prima, sotto il telo.',
        'Apri l\'acqua con i fondi aperti per far uscire la terra, poi chiudi e controlla che ogni gocciolatore goccioli.'],
      pro: 'Bagna solo al piede, consuma poca acqua e si può comandare con una centralina.',
      contro: 'I gocciolatori si otturano: serve un filtro all\'inizio e ogni tanto vanno controllati.' },
  ] },
  { id: 'impianto', titolo: '🌱 Metodi di piantagione', voci: [
    { id: 'file', video: 'semina a file orto come fare', nome: 'Semina diretta a file',
      cosa: 'Il seme va direttamente in campo, in un solco dritto. Per carote, ravanelli, spinaci, rucola, piselli, fave, fagiolini.',
      come: ['Tira uno spago e apri un solchetto: la profondità giusta è 2–3 volte la grandezza del seme.',
        'Semina rado, copri con terra fine e premi leggermente con il palmo.',
        'Bagna a pioggia fine e tieni umido fino alla nascita.',
        'Quando le piantine hanno 2–3 foglie, dirada lasciando la distanza giusta: è il passaggio che si salta più spesso.'] },
    { id: 'dirado', video: 'diradamento piantine carote orto', nome: 'Diradamento delle piantine', disegno: 'dirado',
      cosa: 'Dopo una semina diretta le piantine nascono troppo fitte. Se restano tutte, nessuna ingrossa.',
      adatto: 'Carota, ravanello, bietola, spinacio, rucola, cime di rapa, prezzemolo, finocchio seminato, cipolla da seme.',
      come: ['Dirada quando le piantine hanno 2–4 foglie vere, a terreno umido.',
        'Taglia al piede con una forbicina, oppure sfila tenendo ferma la terra con due dita: non smuovere le radici di quelle che restano.',
        'Distanze finali indicative: ravanello 3–4 cm, carota 4–5 cm, spinacio e rucola 5–8 cm, bietola 20–25 cm.',
        'Bagna leggero subito dopo. Le piantine tolte di bietola, lattuga e spinacio si mangiano in insalata.'] },
    { id: 'postarelle', video: 'semina a postarelle orto', nome: 'Semina a postarelle',
      cosa: 'Buchette distanziate con 2–3 semi ciascuna. Per zucchine, zucche, meloni, angurie, cetrioli, fagioli, mais.',
      come: ['Fai una buchetta, metti 2–3 semi a qualche centimetro l\'uno dall\'altro.',
        'Alla nascita tieni solo la piantina più robusta e taglia le altre con le forbici (non strapparle: rovini le radici di quella che resta).'] },
    { id: 'spaglio', video: 'semina a spaglio orto', nome: 'Semina a spaglio',
      cosa: 'Il seme si sparge a mano su tutta la superficie. Per insalate da taglio, rucola, sovescio.',
      come: ['Mescola il seme con sabbia asciutta per distribuirlo meglio.',
        'Rastrella leggero per interrarlo appena e bagna a pioggia.'] },
    { id: 'semenzaio', video: 'semenzaio alveoli orto come fare', nome: 'Semenzaio e alveoli',
      cosa: 'Si semina in vasetti al riparo e si trapianta dopo. Fa guadagnare settimane e protegge dal freddo.',
      come: ['Un seme per alveolo (due per le specie difficili), terriccio da semina, luce piena.',
        'Bagna da sotto o a nebbia: il terriccio deve restare umido, mai fradicio.',
        'Una settimana prima del trapianto abitua le piantine all\'aperto, qualche ora al giorno.'] },
    { id: 'trapianto', video: 'come trapiantare piantine orto', nome: 'Trapianto della piantina',
      cosa: 'La piantina con il pane di terra passa in campo. È il metodo più sicuro per pomodori, peperoni, melanzane, cavoli, insalate.',
      come: ['Trapianta la sera o con cielo coperto; bagna il pane di terra prima.',
        'Il colletto va a filo terra. Fa eccezione il pomodoro: si interra fino alle prime foglie vere, perché il fusto emette nuove radici.',
        'Premi la terra intorno e bagna subito al piede, anche se il terreno è umido.',
        'Sul telo pacciamante: l\'ala gocciolante va stesa prima, sotto il telo, con i fori verso l\'alto. Poi taglia una croce nel telo sopra ogni gocciolatore e pianta lì.'] },
    { id: 'innestata', video: 'piantine innestate orto trapianto', nome: 'Piantina innestata',
      cosa: 'Pianta saldata su un piede più forte: resiste alle malattie del terreno e produce di più. Costa di più.',
      come: ['Il punto d\'innesto (il rigonfiamento sul fusto) deve restare 2–3 cm sopra la terra: se lo interri perdi il vantaggio.',
        'Non interrare in profondità, nemmeno il pomodoro innestato.',
        'Togli i germogli che nascono sotto l\'innesto: sono del portinnesto.'] },
    { id: 'bulbi', video: 'come piantare aglio e cipolle', nome: 'Bulbi e tuberi',
      cosa: 'Aglio, cipolle da bulbillo e patate si piantano così come sono.',
      come: ['Aglio e bulbilli di cipolla: punta in su, appena coperti (2–4 cm).',
        'Patate: tuberi pregermogliati a circa 10 cm di profondità, germogli in alto.',
        'Terreno sciolto e senza ristagni: nel bagnato marciscono.'] },
    { id: 'rincalzo', video: 'rincalzatura orto come fare', nome: 'Rincalzatura', disegno: 'rincalzo',
      cosa: 'Si accumula terra alla base della pianta. Serve a patate, fave, piselli, mais, cavoli, finocchi, sedano.',
      come: ['Con la zappa porta terra dai lati verso il piede, per 10–15 cm.',
        'Rende la pianta più stabile al vento; nelle patate tiene i tuberi al buio; nel finocchio imbianca il grumolo.'] },
  ] },
  { id: 'sostegni', titolo: '🎋 Sostegni: capanna, filare e gli altri', voci: [
    { id: 'capanna', video: 'sostegni pomodori a capanna canne', nome: 'A capanna', disegno: 'capanna',
      cosa: 'Due file di canne inclinate che si incrociano in alto, legate a una canna orizzontale. È il sostegno classico dell\'orto.',
      adatto: 'Pomodori a crescita alta, fagioli e fagiolini rampicanti, cetrioli.',
      come: ['Canne da 2–2,2 m, una per pianta, piantate 30 cm nel terreno e inclinate verso la fila di fronte.',
        'Incrociale a circa 1,6–1,8 m e appoggia sopra l\'incrocio una canna orizzontale; lega ogni incrocio.',
        'Chiudi le due teste della capanna con un tirante o una canna obliqua.'],
      pro: 'Molto stabile al vento, si fa con materiale povero.',
      contro: 'L\'interno resta ombreggiato e poco arieggiato: più umidità e più peronospora. Più scomodo raccogliere e sfemminellare.' },
    { id: 'filare', video: 'sostegni pomodori pali e fili filare', nome: 'A filare (pali e fili)', disegno: 'filare',
      cosa: 'Pali robusti in testa e lungo la fila, con fili orizzontali tesi. Le piante salgono dritte in una sola parete.',
      adatto: 'Pomodori, cetrioli, piselli, fagioli rampicanti, more e lamponi.',
      come: ['Pali ogni 3–4 m, piantati almeno 50 cm; quelli di testa inclinati verso l\'esterno o controventati.',
        'Tre o quattro fili orizzontali a 40, 80, 120 e 160 cm.',
        'Ogni pianta si lega ai fili man mano che cresce, oppure ha la sua canna legata ai fili.'],
      pro: 'Aria e sole su tutta la pianta, lavori e raccolta comodi, trattamenti più efficaci.',
      contro: 'Servono pali solidi: con il libeccio una parete piena di piante fa vela.' },
    { id: 'tutore', video: 'tutori pomodori come metterli', nome: 'Tutore singolo', disegno: 'tutore',
      cosa: 'Una canna o un paletto per ogni pianta.',
      adatto: 'Pomodori, peperoni, melanzane; poche piante o filari corti.',
      come: ['Metti il tutore al momento del trapianto: dopo rischi di tagliare le radici.',
        'Piantalo 30–40 cm nel terreno, a 5–8 cm dal fusto, dal lato da cui arriva il vento.',
        'Altezza fuori terra: 1,8 m per i pomodori alti, 80–100 cm per peperoni e melanzane.'],
      pro: 'Semplice e veloce.',
      contro: 'Da solo regge poco con piante cariche: meglio unire le teste dei tutori con un filo o una canna.' },
    { id: 'spago', video: 'pomodori allevati a spago verticale', nome: 'A spago verticale', disegno: 'spago',
      cosa: 'Un filo alto teso tra due pali; da lì scende uno spago per ogni pianta. La pianta si avvolge allo spago.',
      adatto: 'Pomodori a un solo fusto, cetrioli; è il sistema delle serre.',
      come: ['Filo portante a 2 m, ben teso su pali solidi.',
        'Lega lo spago alla base della pianta con un cappio largo (non al fusto stretto) o fermalo a terra con un picchetto.',
        'Ogni settimana gira la cima attorno allo spago, sempre nello stesso verso.'],
      pro: 'Niente legature, velocissimo, piante ordinate.',
      contro: 'Richiede di togliere tutte le femminelle con regolarità.' },
    { id: 'rete', video: 'rete per piselli cetrioli rampicanti orto', nome: 'A rete', disegno: 'rete',
      cosa: 'Una rete a maglie larghe (15–20 cm) tesa tra pali.',
      adatto: 'Piselli, cetrioli, fagioli rampicanti, zucchine rampicanti.',
      come: ['Tendi la rete prima della semina, alta 1,5–2 m secondo la varietà.',
        'Fissala in basso a un filo o a picchetti perché non sventoli.',
        'Le piante con i viticci si attaccano da sole: basta indirizzarle all\'inizio.'],
      pro: 'Nessuna legatura.',
      contro: 'A fine coltura è noioso liberarla dai residui.' },
    { id: 'rete_inclinata', video: 'cetrioli su rete inclinata struttura orto', nome: 'A rete inclinata (cetrioli sospesi)', disegno: 'reteInclinata',
      cosa: 'Una capanna di cinque pali con la rete tesa su un lato solo. La pianta sale sopra la rete e i cetrioli pendono sotto; nello spazio in ombra, sotto la rete, ci sta una fila di lattuga.',
      adatto: 'Cetrioli. Anche fagiolini rampicanti e zucchine rampicanti.',
      come: ['Servono cinque pali da 2,10–2,40 m (plastificati o canne robuste) e una rete per rampicanti alta 2 m, con maglia di almeno 10 cm, meglio 15: nella maglia stretta i frutti si incastrano e la mano non passa.',
        'Pianta due coppie di pali a 2 m una dall\'altra, interrate 40 cm e incrociate a circa 1,7 m da terra. Appoggia il quinto palo sui due incroci e lega stretto.',
        'Tendi la rete su un lato solo, dal palo in alto fino a terra. In basso fermala con picchetti o con un filo, perché non sventoli.',
        'Metti le piante al piede della rete, una ogni 50 cm: in 2 m ce ne stanno 4. I primi tralci si legano alla rete con un legaccio lento, poi salgono da soli.',
        'Montala lungo il filare, così il vento di mare la prende di taglio, e aggiungi un tirante legato a un picchetto: in piena estate la rete coperta di foglie pesa e fa vela.',
        'Se puoi scegliere, tieni il lato basso verso ponente: sotto arriva il sole del mattino e nel pomeriggio c\'è ombra.',
        'Trapianta la lattuga lì sotto quando la rete comincia a coprirsi di foglie. Le serve un suo tubo a goccia, oppure l\'acqua a mano.',
        'Finché sono piccoli, gira verso il basso i frutti che crescono dentro la maglia. Raccogli ogni due giorni.'],
      pro: 'Cetrioli dritti e puliti, raccolti stando in piedi; più aria tra le foglie; lo stesso spazio dà anche la lattuga.',
      contro: 'Va montata bene prima del trapianto: una rete carica spinge forte sui pali quando tira vento.' },
    { id: 'recinto', video: 'sostegno peperoni melanzane canne spago', nome: 'A recinto (tre canne e spago)', disegno: 'recinto',
      cosa: 'Tre o quattro canne attorno alla pianta, con due giri di spago che la contengono.',
      adatto: 'Peperoni, melanzane, pomodori a cespuglio (determinati), fave.',
      come: ['Canne da 1 m piantate attorno alla pianta o lungo i due lati della fila.',
        'Un giro di spago a 30–40 cm e uno a 60–70 cm.',
        'La pianta non è legata: i rami si appoggiano allo spago quando si caricano di frutti.'],
      pro: 'Non strozza i rami, regge il carico dei frutti.',
      contro: 'Poco adatto a piante molto alte.' },
  ] },
  { id: 'legature', titolo: '🪢 Come si lega', voci: [
    { id: 'otto', video: 'legatura pomodori nodo a otto', nome: 'Legatura a otto', disegno: 'nodo',
      cosa: 'Il legaccio fa un otto: un occhiello attorno alla canna, l\'incrocio in mezzo, un occhiello attorno al fusto.',
      come: ['Passa il legaccio attorno al fusto, incrocialo tra fusto e canna, poi annoda sulla canna.',
        'L\'incrocio fa da cuscinetto: il fusto non sfrega sulla canna e ha spazio per ingrossare.',
        'Nell\'occhiello del fusto deve passare un dito.'] },
    { id: 'dove', video: 'come legare i pomodori', nome: 'Dove e ogni quanto',
      cosa: 'Una legatura ogni 25–30 cm di crescita.',
      come: ['Lega subito sotto un palco di foglie o sotto un grappolo: lì il fusto regge meglio il peso.',
        'Mai sopra un grappolo e mai sul picciolo delle foglie.',
        'Prima legatura a 20–30 cm da terra, poco dopo il trapianto.',
        'Ricontrolla dopo ogni giornata di vento forte.'] },
    { id: 'materiali', video: 'legacci per pomodori quale usare', nome: 'Con che cosa',
      cosa: 'Serve un materiale morbido, che non tagli il fusto.',
      come: ['Rafia o spago di juta: economici, si buttano nel compost a fine stagione.',
        'Tubetto morbido in plastica o legaccio elastico: si allarga quando il fusto cresce, si riusa.',
        'Clip da pomodoro: velocissime con lo spago verticale.',
        'Da evitare: fil di ferro nudo, fascette da elettricista strette, spago sottile di nylon (tagliano la corteccia).'] },
    { id: 'quando', video: 'come legare i pomodori', nome: 'Quando legare',
      cosa: 'A pianta asciutta e nelle ore calde.',
      come: ['Nel primo mattino i fusti sono turgidi e si spezzano facilmente: meglio tarda mattinata o pomeriggio.',
        'Non lavorare sulle piante bagnate: passando da una all\'altra si trasportano le malattie.'] },
  ] },
  { id: 'tagli', titolo: '✂️ Tagli e potature verdi', voci: [
    { id: 'femminelle', video: 'sfemminellatura pomodori come fare', nome: 'Sfemminellatura', disegno: 'femminella',
      cosa: 'Le femminelle sono i germogli che nascono all\'ascella, tra il fusto e la foglia. Tolte, la pianta mette forza nei frutti.',
      come: ['Toglile quando sono lunghe 3–5 cm, con le dita, piegandole di lato: la ferita è piccola e asciuga subito.',
        'Se sono già grosse, taglia con forbici pulite lasciando un mozzicone di 1 cm.',
        'Passa una volta a settimana, con tempo asciutto.',
        'Non confondere la femminella con il grappolo dei fiori: il grappolo nasce dal fusto, non dall\'ascella della foglia.'] },
    { id: 'fusti', video: 'pomodoro a due fusti allevamento', nome: 'A uno o a due fusti',
      cosa: 'Si decide quanti fusti portano i frutti.',
      come: ['Un fusto: togli tutte le femminelle. Frutti più grossi e precoci, piante più vicine.',
        'Due fusti: lascia crescere la femminella subito sotto il primo grappolo di fiori, è la più vigorosa. Più frutti per pianta, serve più spazio e un sostegno per fusto.'] },
    { id: 'cimatura', video: 'cimatura pomodori come e quando', nome: 'Cimatura',
      cosa: 'Si taglia la punta della pianta per fermarne la crescita in altezza.',
      come: ['Nei pomodori alti: a fine estate, sopra il 5°–6° grappolo, lasciando due foglie sopra l\'ultimo. I frutti già presenti maturano prima del freddo.',
        'Nelle fave: quando sono in piena fioritura, togli gli ultimi 10 cm. Allontana gli afidi neri e aiuta i baccelli.',
        'Nel basilico: cima sopra una coppia di foglie per farlo ramificare e ritardare il fiore.'] },
    { id: 'sfogliatura', video: 'sfogliatura pomodori', nome: 'Sfogliatura',
      cosa: 'Si tolgono le foglie basse, vecchie o malate.',
      come: ['Elimina le foglie che toccano terra e quelle sotto il primo grappolo, quando questo inizia a colorarsi.',
        'Mai più di due o tre foglie per volta, e non scoprire i frutti in piena estate: si scottano.',
        'Le foglie malate vanno portate via, non lasciate a terra né messe nel compost.'] },
    { id: 'cimatura_melone', video: 'cimatura melone come fare', nome: 'Cimatura del melone (i tre tagli)', disegno: 'melone',
      cosa: 'Nel melone le "femminelle" non si tolgono: sono proprio i tralci laterali a portare i fiori femminili e quindi i frutti. Si taglia invece la punta, per farne nascere di più e prima.',
      adatto: 'Melone. Vale in modo simile per cetriolo a terra e zucca; l\'anguria di solito non si pota.',
      come: ['Primo taglio: quando la piantina ha 4–5 foglie vere, taglia la punta del fusto sopra la 4ª foglia. Dalle ascelle nascono 3–4 tralci laterali: tieni i più robusti.',
        'Secondo taglio: quando questi tralci hanno 6–8 foglie, taglia la punta anche a loro. Nascono i tralci di terzo ordine, quelli con i fiori femminili (si riconoscono dal piccolo rigonfiamento sotto il fiore).',
        'Terzo taglio: quando i frutticini sono grandi come una noce, scegli 3–4 frutti per pianta e taglia il tralcio due foglie oltre ogni frutto. Elimina i frutti in più e quelli deformi.',
        'Da lì in poi togli solo i nuovi germogli che allungano la pianta senza portare frutto.'],
      pro: 'Frutti più grossi, più dolci e che maturano insieme.',
      contro: 'Taglia sempre con tempo asciutto e lama pulita: i tralci del melone si ammalano facilmente dalle ferite. Le foglie non si toccano: proteggono i frutti dal sole e fanno lo zucchero.' },
    { id: 'biforcazione', video: 'potatura peperoni melanzane primo fiore', nome: 'Peperone e melanzana: pulizia sotto la biforcazione', disegno: 'biforcazione',
      cosa: 'Queste piante si dividono da sole in due o tre rami: la "biforcazione". Sotto quel punto non deve crescere niente, sopra si lascia fare.',
      come: ['Togli con le dita tutti i germogli che nascono sul fusto sotto la biforcazione, appena compaiono.',
        'Togli il primo fiore, quello che nasce proprio nella biforcazione: la pianta cresce di più prima di caricarsi di frutti.',
        'Sopra la biforcazione non si sfemminella. Nella melanzana tieni 3–4 rami portanti ed elimina quelli deboli rivolti verso l\'interno.',
        'Da metà estate togli le foglie basse ingiallite.'],
      pro: 'Pianta più robusta, più aria alla base, frutti più grossi.' },
    { id: 'punta', video: 'cimatura fave come fare', nome: 'Taglio della punta (fave, basilico, cime di rapa, broccolo)', disegno: 'punta',
      cosa: 'Tagliando la punta la pianta smette di allungarsi e mette forza nei germogli laterali o nei baccelli.',
      come: ['Taglia sempre subito sopra una coppia di foglie: da lì ripartono due germogli.',
        'Fave: in piena fioritura, via gli ultimi 10 cm. È lì che si mettono gli afidi neri.',
        'Basilico: ogni volta che raccogli, e sempre prima che apra il fiore.',
        'Cime di rapa e broccolo: tagliata la cima centrale, nascono cime laterali più piccole da raccogliere per settimane.'] },
    { id: 'cuore', video: 'raccolta bietola a foglie', nome: 'Raccolta a foglie, lasciando il cuore', disegno: 'cuore',
      cosa: 'Negli ortaggi da foglia il taglio è la raccolta stessa: fatta bene, la pianta ricaccia e produce per mesi.',
      adatto: 'Bietola, spinacio, lattuga da taglio, rucola, prezzemolo, sedano, cavolo nero, catalogna.',
      come: ['Raccolta a foglie: stacca o taglia le foglie esterne alla base e lascia intatte le 4–5 più giovani al centro.',
        'Raccolta a taglio (rucola, lattughino, spinacio): taglia tutto a 2–3 cm da terra, sopra il colletto. Se tagli più basso non ricaccia.',
        'Cespi interi (lattuga da cespo, radicchio, verza): taglio netto al piede con il coltello, la mattina presto.',
        'Dopo ogni taglio una bagnata aiuta la ripresa.'] },
    { id: 'scarducciatura', video: 'scarducciatura carciofo', nome: 'Scarducciatura del carciofo', disegno: 'carducci',
      cosa: 'Il carciofo emette ogni anno molti germogli alla base, i carducci. Lasciati tutti, danno tanti capolini piccoli.',
      come: ['A fine estate, alla ripresa dopo le prime piogge, e di nuovo a fine inverno, scalza un po\' di terra attorno alla ceppaia.',
        'Tieni i 2–3 carducci più robusti e ben distanziati; stacca gli altri con un coltello o una vanghetta, il più in basso possibile.',
        'I carducci tolti, se hanno un po\' di radici, si possono ripiantare per fare nuove piante.',
        'Dopo la raccolta taglia alla base gli steli che hanno prodotto.'] },
    { id: 'cetriolo_verticale', video: 'potatura cetriolo in verticale', nome: 'Cetriolo in verticale: cosa togliere', disegno: 'cetriolo',
      cosa: 'Allevato su rete o spago, il cetriolo si tiene a un fusto principale con laterali corti.',
      come: ['Fino a 40–50 cm da terra togli tutto: germogli laterali, fiori e frutticini. La pianta fa prima le radici e il fusto.',
        'Più in alto lascia crescere i laterali, ma tagliali dopo la seconda foglia: ognuno porta uno o due frutti.',
        'Quando il fusto arriva in cima al sostegno, taglia la punta oppure lascialo ricadere verso il basso.',
        'Togli le foglie vecchie e macchiate in basso, poche per volta.'],
      pro: 'Frutti dritti e puliti, meno oidio, raccolta comoda.' },
    { id: 'zucchina_pulizia', video: 'zucchine togliere le foglie vecchie', nome: 'Zucchina: pulizia delle foglie', disegno: 'zucchina',
      cosa: 'La zucchina non si pota e non si cima. Si tengono solo pulite la base e il centro della pianta.',
      come: ['Taglia le foglie vecchie, rotte, a terra o coperte di bianco (oidio): un taglio netto sul picciolo, a 2–3 cm dal fusto.',
        'Non più di 2–3 foglie per volta, e mai quelle giovani in alto.',
        'Se vuoi tenerla sollevata, lega il fusto a un paletto man mano che si allunga: occupa meno spazio e prende più aria.',
        'Raccogli le zucchine tagliando il picciolo con il coltello, senza torcere.'] },
    { id: 'anguria_tagli', video: 'anguria potatura si o no', nome: 'Anguria: pochi tagli',
      cosa: 'L\'anguria fruttifica sul fusto principale e sui primi laterali: potarla come il melone la danneggia.',
      come: ['Lascia crescere liberamente fusto e tralci.',
        'Facoltativo: sulle piante molto vigorose, taglia la punta dei tralci a fine luglio, quando i frutti sono già formati.',
        'Tieni 2–3 frutti per pianta e togli quelli nati tardi.',
        'Non spostare e non girare i frutti: il picciolo è fragile.'] },
    { id: 'testa_cavolfiore', video: 'cavolfiore coprire la testa foglie', nome: 'Cavolfiore: coprire la testa', disegno: 'cavolfiore',
      cosa: 'La testa esposta al sole ingiallisce e diventa granulosa. Va tenuta al buio.',
      come: ['Quando la testa è grande come un pugno, piega due o tre foglie interne sopra di essa spezzando appena la nervatura.',
        'In alternativa raccogli le foglie esterne verso l\'alto e legale con uno spago o un elastico largo.',
        'Controlla ogni 3–4 giorni: si raccoglie tagliando sotto la testa, quando è ancora compatta.',
        'Le varietà "autocoprenti" lo fanno da sole. Broccolo e romanesco non si coprono.'] },
    { id: 'scapo', video: 'taglio scapo fiorale aglio', nome: 'Aglio e cipolla: taglio dello scapo fiorale', disegno: 'scapo',
      cosa: 'Lo scapo è lo stelo tondo e pieno che porta il fiore. Se resta, il bulbo rimane piccolo.',
      come: ['Aglio: taglia lo scapo appena fa il ricciolo, più in basso che puoi senza toccare le foglie. È buono da mangiare.',
        'Cipolla: se una pianta va a fiore, taglia lo scapo e consuma presto quel bulbo, perché non si conserva.',
        'Le foglie non si tagliano e non si piegano: nutrono il bulbo fino all\'ultimo.'] },
    { id: 'stoloni', video: 'fragole tagliare gli stoloni', nome: 'Fragola: stoloni e foglie vecchie', disegno: 'stoloni',
      cosa: 'Gli stoloni sono i fili che partono dalla pianta e fanno nuove piantine. Tolgono forza ai frutti.',
      come: ['Durante la produzione taglia gli stoloni alla base appena compaiono.',
        'Se vuoi piante nuove, dopo il raccolto lascia due stoloni per pianta e fai radicare la prima piantina di ciascuno.',
        'A fine inverno togli le foglie secche e macchiate, senza toccare il cuore.',
        'Ogni 3 anni conviene rinnovare le piante con quelle nate dagli stoloni.'] },
    { id: 'asparago_tagli', video: 'raccolta asparagi taglio turioni', nome: 'Asparago: raccolta e taglio autunnale', disegno: 'asparago',
      cosa: 'Si raccolgono i turioni (i germogli) in primavera; il resto dell\'anno la pianta deve crescere libera.',
      come: ['Primi due anni: nessuna raccolta. Dal terzo, raccogli per 6–8 settimane.',
        'Taglia il turione alto 15–20 cm a filo terra o poco sotto, con un coltello, senza ferire quelli vicini.',
        'Finita la raccolta lascia crescere tutta la vegetazione: ricarica le radici per l\'anno dopo.',
        'In autunno, quando è gialla e secca, tagliala a 5 cm da terra e portala via.'] },
    { id: 'imbianchimento', video: 'imbianchimento sedano finocchio', nome: 'Sedano, finocchio, cardo: imbianchimento',
      cosa: 'Tenendo al buio la parte che si mangia, resta bianca, tenera e meno amara.',
      come: ['Sedano: due o tre settimane prima della raccolta lega le coste con rafia e fasciale con cartone, oppure rincalza fino alle foglie.',
        'Finocchio: rincalza quando il grumolo è grande come un uovo, e di nuovo dopo dieci giorni.',
        'Fallo con pianta asciutta, altrimenti marcisce.'] },
    { id: 'sfalcio', video: 'sovescio sfalcio interramento', nome: 'Sovescio: sfalcio e interramento',
      cosa: 'Il sovescio non si raccoglie: si taglia e si interra per nutrire il terreno.',
      come: ['Falcia prima della fioritura, quando vedi i primi boccioli ancora chiusi: la pianta è tenera e non ha ancora speso l\'azoto per fare fiori e semi.',
        'Trincia o taglia a pezzi, lascia appassire due giorni sul terreno.',
        'Interra nei primi 10–15 cm, non più sotto: per trasformarsi gli serve aria.',
        'Aspetta circa un mese prima di piantare. Dosi dei semi, date e promemoria sono in "Compost, concimi e semi", alla voce Sovescio.'] },
    { id: 'diradamento', video: 'diradamento frutti melone anguria', nome: 'Diradamento dei frutti',
      cosa: 'Meno frutti, ma più grossi e maturi.',
      come: ['Melone: 3–4 frutti per pianta. Anguria: 2–3. Zucca grande: 2–3.',
        'Togli quelli deformi o nati per ultimi, quando sono grandi come una noce.'] },
    { id: 'igiene', video: 'disinfettare forbici potatura orto', nome: 'Regole per ogni taglio',
      cosa: 'Ogni taglio è una ferita da cui possono entrare le malattie.',
      come: ['Lama affilata e pulita: passala con alcol quando cambi fila o dopo una pianta malata.',
        'Taglia con tempo asciutto, mai prima della pioggia.',
        'Taglio netto e leggermente inclinato, senza sfilacciare.'] },
  ] },
];

// ---------- Guida per coltura ----------
// sostegno: elenco di [id della tecnica, nota]. Le voci vuote non vengono mostrate.
export const GUIDA = {
  pomodoro: {
    impianto: ['Trapianto di piantine alte 15–20 cm, quando le notti restano sopra i 10–12 °C.',
      'Interra il fusto fino alle prime foglie vere: emette radici e la pianta diventa più forte. Non farlo con le piantine innestate.',
      'Varietà alte (indeterminate: cuore di bue, San Marzano, ciliegino): hanno bisogno di sostegno e sfemminellatura. Varietà a cespuglio (determinate: molte da salsa): restano basse e non si sfemminellano.'],
    sostegno: [['filare', 'La scelta migliore per il nostro terreno: aria e sole su tutta la pianta, meno peronospora. I pali di testa vanno fatti robusti per il libeccio.'],
      ['capanna', 'La più stabile al vento e la più economica. Tieni le due file della capanna ad almeno 70–80 cm per far girare l\'aria.'],
      ['tutore', 'Per poche piante. Unisci le teste delle canne con un filo.'],
      ['spago', 'Solo per piante allevate a un fusto.'],
      ['recinto', 'Per le varietà a cespuglio.']],
    legatura: ['Legatura a otto ogni 25–30 cm, sempre sotto un grappolo.',
      'I grappoli pesanti (cuore di bue) si possono sostenere con un legaccio a parte, largo, attorno al peduncolo.'],
    taglio: ['Sfemminellatura ogni settimana sulle varietà alte.',
      'Allevamento a uno o due fusti: due fusti vanno bene per ciliegini e datterini, uno per le varietà a frutto grosso.',
      'Sfogliatura bassa quando il primo grappolo inizia a colorarsi.',
      'Cimatura a fine agosto sopra il 5°–6° grappolo.',
      'Varietà a cespuglio: nessuna sfemminellatura, solo le foglie che toccano terra.',
      'Tieni pulito il piede: nei primi 10 cm da terra niente foglie né getti, così gli schizzi di terra non portano malattie.',
      'Le femminelle servono anche a regolare la pianta: toglierle tutte la spinge a salire, lasciarne una la rallenta e la allarga.',
      'Se una pianta ancora piccola fa già i primi frutti, toglili: prima deve irrobustirsi.'],
    tecniche: ['femminelle', 'fusti', 'sfogliatura', 'cimatura'],
    attenzione: ['Bagna al piede, mai sulle foglie.', 'Sbalzi d\'acqua provocano spaccature e marciume apicale (il fondo nero del frutto).'] },
  peperone: {
    tecniche: ['biforcazione'],
    impianto: ['Trapianto a caldo stabile: soffre sotto i 12–13 °C più del pomodoro.', 'Colletto a filo terra, senza interrare il fusto.'],
    sostegno: [['recinto', 'Il più adatto: i rami sono fragili e si spezzano con il carico.'], ['tutore', 'Canna da 80–100 cm, una legatura sotto la prima biforcazione.']],
    legatura: ['Una o due legature morbide sul fusto principale; i rami carichi si appoggiano allo spago del recinto.'],
    taglio: ['Togli il primo fiore, quello alla prima biforcazione: la pianta cresce di più prima di caricarsi.',
      'Elimina i germogli sotto la prima biforcazione.', 'Non serve altro: non si sfemminella come il pomodoro.'],
    attenzione: ['Raccogli tagliando il peduncolo con le forbici: tirando si spezza il ramo.'] },
  melanzana: {
    tecniche: ['biforcazione', 'sfogliatura'],
    impianto: ['Trapianto a caldo stabile, come il peperone.', 'Le piantine innestate reggono meglio i terreni stanchi.',
      'Concime nella buca, meglio un paio di settimane prima del trapianto: due pugni di stallatico e due di pollina per pianta, oppure un pugno di concime minerale completo (NPK).',
      'Dopo il trapianto: nel primo mese stallatico macerato ogni 10 giorni circa, poi una volta al mese.',
      'Acqua: poca nel primo mese (una o due volte a settimana), poi sempre di più man mano che la pianta cresce. In produzione ne vuole tanta, ma senza ristagni.'],
    sostegno: [['tutore', 'Canna robusta da 1 m: a pieno carico la pianta si corica.'], ['recinto', 'Utile lungo la fila, con due giri di spago.']],
    legatura: ['Lega il fusto principale e poi i due o tre rami portanti, con legacci larghi.'],
    taglio: ['Togli i germogli e le foglie sotto la prima biforcazione.', 'Tieni 3–4 rami principali.',
      'A metà estate elimina le foglie vecchie e ingiallite alla base.'],
    attenzione: ['Raccogli con le forbici quando la buccia è lucida e tesa: è il momento giusto. Si può raccogliere anche un poco prima, mentre ingrossa. Se la buccia diventa opaca è troppo matura: raccoglila subito, sennò frena la pianta.'] },
  zucchina: {
    tecniche: ['zucchina_pulizia'],
    impianto: ['Semina a postarelle o trapianto di piantine giovani (2–3 foglie vere): le radici non amano essere disturbate.', 'Una pianta occupa quasi un metro quadrato.'],
    sostegno: [['tutore', 'Facoltativo: un paletto a cui legare il fusto man mano che si allunga tiene la pianta sollevata e più sana.']],
    taglio: ['Nessuna cimatura.', 'Togli le foglie vecchie, rotte o con il bianco (oidio), tagliando il picciolo vicino al fusto.',
      'Raccogli spesso: una zucchina lasciata ingrossare ferma la produzione.'],
    attenzione: ['Raccogli con il coltello, lasciando un pezzetto di picciolo.'] },
  cetriolo: {
    tecniche: ['cetriolo_verticale'],
    impianto: ['Semina a postarelle o trapianto di piantine giovani.', 'In verticale occupa poco spazio e i frutti restano dritti e puliti.'],
    sostegno: [['rete', 'La soluzione più comoda: si attacca da solo con i viticci.'], ['rete_inclinata', 'I cetrioli pendono sotto la rete e si raccolgono in piedi; sotto, all\'ombra, ci sta la lattuga.'], ['spago', 'Come in serra, girando la cima attorno allo spago.'], ['capanna', 'Va bene con canne ravvicinate.']],
    legatura: ['All\'inizio indirizza i tralci verso il sostegno con un legaccio lento; poi fanno da soli.'],
    taglio: ['Togli i germogli laterali e i fiori fino a 40–50 cm da terra.', 'Più in alto accorcia i laterali dopo due foglie.', 'Cima il fusto quando arriva in cima al sostegno.'] },
  melone: {
    tecniche: ['cimatura_melone', 'diradamento'],
    impianto: ['Semina a postarelle o trapianto di piantine giovani, a terreno caldo.', 'Sul telo pacciamante matura prima e i frutti restano puliti.'],
    taglio: ['Prima cimatura sopra la 4ª–5ª foglia: nascono i tralci laterali, che portano i frutti.',
      'Cima i laterali quando hanno 6–8 foglie.',
      'Quando i frutti sono grandi come una noce, lasciane 3–4 per pianta e cima il tralcio due foglie oltre il frutto.'],
    attenzione: ['Riduci l\'acqua nelle ultime due settimane: il melone diventa più dolce.', 'Metti una tavoletta o della paglia sotto i frutti se non c\'è il telo.'] },
  anguria: {
    tecniche: ['anguria_tagli', 'diradamento'],
    impianto: ['Come il melone, ma con più spazio: almeno 1,5–2 m tra le piante.'],
    taglio: ['Di norma non si pota.', 'Si può cimare il fusto principale dopo la 5ª foglia per stimolare i tralci laterali.', 'Lascia 2–3 frutti per pianta.'],
    attenzione: ['È matura quando il viticcio vicino al frutto è secco e la macchia a terra è gialla.'] },
  zucca: {
    tecniche: ['cimatura_melone', 'diradamento'],
    impianto: ['Semina a postarelle a terreno caldo. Vuole molto spazio e molto compost.'],
    taglio: ['Cima il fusto dopo 4–5 foglie per avere 2–3 tralci.', 'Dopo che hanno allegato 2–3 frutti per pianta, cima i tralci tre foglie oltre l\'ultimo frutto.'],
    attenzione: ['Raccogli con il picciolo lungo e secco: si conserva per mesi.'] },
  fagiolino: {
    impianto: ['Semina diretta a file o a postarelle (3–4 semi) a terreno caldo, sopra i 12 °C.', 'Varietà nane: nessun sostegno. Varietà rampicanti: sostegno alto 2 m.'],
    sostegno: [['capanna', 'Classica per i rampicanti: una canna ogni postarella.'], ['rete', 'In alternativa, rete alta 2 m.'], ['filare', 'Con spaghi verticali tra il filo basso e quello alto.']],
    legatura: ['Non si lega: il fusto si avvolge da solo. All\'inizio accompagnalo attorno alla canna (gira in senso antiorario visto dall\'alto).'],
    taglio: ['Nessuna potatura.', 'Raccogli ogni 2–3 giorni: se i baccelli ingrossano la pianta smette di fiorire.'] },
  fagiolo: {
    tecniche: ['rincalzo'],
    impianto: ['Semina diretta a postarelle a terreno caldo.', 'Rincalza leggermente quando le piante sono alte 15–20 cm.'],
    sostegno: [['capanna', 'Per le varietà rampicanti (borlotto, Spagna).'], ['rete', 'Rete alta 2 m.']],
    legatura: ['Non si lega: si avvolge da solo.'],
    taglio: ['Nessuna potatura.'] },
  fava: {
    tecniche: ['punta', 'rincalzo'],
    impianto: ['Semina diretta in autunno a postarelle di 2 semi o a file, a 5 cm di profondità.', 'Rincalza a fine inverno: la pianta regge meglio il vento.'],
    sostegno: [['recinto', 'Lungo i due lati della fila: paletti ogni 2 m e due giri di spago. Evita che il libeccio corichi le piante cariche.']],
    taglio: ['Cimatura in piena fioritura: togli gli ultimi 10 cm. Allontana gli afidi neri, che si mettono sulle punte tenere.'],
    attenzione: ['A fine raccolto taglia la pianta al piede e lascia le radici nel terreno: sono ricche di azoto.'] },
  pisello: {
    tecniche: ['rincalzo'],
    impianto: ['Semina diretta a file doppie in autunno o a fine inverno, a 3–4 cm di profondità.', 'Rincalza leggermente alla base.'],
    sostegno: [['rete', 'Tesa in mezzo alla fila doppia: alta 60–80 cm per le varietà nane, 1,5–2 m per le rampicanti.'], ['filare', 'Fili orizzontali ogni 20 cm, o rami secchi piantati lungo la fila.']],
    legatura: ['Non si lega: si attacca con i viticci. Se cade di lato, contienilo con un giro di spago.'],
    taglio: ['Nessuna potatura.'] },
  patata: {
    tecniche: ['rincalzo'],
    impianto: ['Tuberi pregermogliati a 10 cm di profondità, germogli in alto.', 'I tuberi grossi si possono tagliare a pezzi con almeno due germogli, lasciandoli asciugare un giorno.'],
    taglio: ['Nessuna potatura.', 'Rincalzatura quando le piante sono alte 15–20 cm, da ripetere dopo due o tre settimane: i tuberi devono restare al buio.'],
    attenzione: ['I tuberi diventati verdi alla luce non si mangiano.', 'Si raccoglie quando la pianta è secca.'] },
  aglio: {
    tecniche: ['scapo'],
    impianto: ['Spicchi sani con la punta in su, coperti da 3–4 cm di terra.', 'Terreno sciolto e senza ristagni; nessuna concimazione fresca.'],
    taglio: ['Nelle varietà che fanno lo scapo fiorale (il "tallo"), taglialo appena si arriccia: il bulbo ingrossa di più.'],
    attenzione: ['Sospendi l\'acqua nell\'ultimo mese.', 'Si raccoglie quando metà delle foglie è secca.'] },
  cipolla: {
    tecniche: ['scapo'],
    impianto: ['Bulbilli con la punta appena fuori terra, oppure piantine trapiantate a 2–3 cm di profondità.'],
    taglio: ['Nessuna potatura. Togli gli scapi fiorali se compaiono.', 'Non piegare le foglie per forza: aspetta che si corichino da sole.'],
    attenzione: ['Sospendi l\'acqua quando le foglie si piegano; lascia asciugare i bulbi qualche giorno prima di riporli.'] },
  porro: {
    tecniche: [],
    impianto: ['Piantine grosse come una matita. Fai un buco profondo 10–15 cm con un bastone, cala la piantina e bagna: la terra scende da sola.', 'Si possono accorciare un po\' radici e foglie prima di piantare.'],
    taglio: ['Nessuna potatura.', 'Rincalza due o tre volte durante la crescita: la parte coperta di terra resta bianca.'],
    attenzione: ['Acqua regolare d\'estate. Togli lo scapo fiorale se compare.'] },
  scalogno: {
    tecniche: ['scapo'],
    impianto: ['Bulbilli con la punta in su, appena coperti, uno ogni 15 cm.'],
    taglio: ['Nessuna potatura. Togli gli scapi fiorali se compaiono.'],
    attenzione: ['Poca acqua, niente negli ultimi 15 giorni. Si raccoglie quando le foglie ingialliscono e si fa asciugare all\'ombra.'] },
  lattuga: {
    tecniche: ['cuore'],
    impianto: ['Trapianto di piantine con il colletto a filo terra: se lo interri marcisce.', 'Trapianti scalari ogni due o tre settimane per raccogliere sempre.'],
    taglio: ['Lattughe da cespo: si taglia tutta la pianta al piede.', 'Lattughe da taglio: taglia a 3 cm da terra e ricacciano.'],
    attenzione: ['D\'estate va in seme con il caldo: scegli varietà estive e mezz\'ombra.'] },
  catalogna: {
    tecniche: ['cuore'],
    impianto: ['Trapianto a fine estate con il colletto a filo terra.'],
    taglio: ['Si raccoglie tagliando il cespo al piede quando si formano i germogli centrali (le puntarelle).'] },
  radicchio: {
    tecniche: ['cuore', 'dirado'],
    impianto: ['Trapianto a fine estate, o semina diretta e diradamento.'],
    taglio: ['Si taglia il cespo al colletto; alcune varietà ricacciano se lasci la radice.'] },
  bietola: {
    tecniche: ['cuore', 'dirado'],
    impianto: ['Semina a file o trapianto. Ogni "seme" è un glomerulo con più semi: dirada a una pianta.'],
    taglio: ['Raccogli le foglie esterne staccandole alla base e lascia il cuore: produce per mesi.'] },
  spinacio: {
    tecniche: ['cuore', 'dirado'],
    impianto: ['Semina diretta a file in autunno o fine inverno.'],
    taglio: ['Raccogli le foglie esterne, oppure taglia tutta la pianta sopra il colletto: ricaccia una volta.'],
    attenzione: ['Con il caldo e le giornate lunghe va a seme.'] },
  rucola: {
    tecniche: ['cuore', 'dirado'],
    impianto: ['Semina diretta a file fitte o a spaglio.'],
    taglio: ['Taglia a 2–3 cm da terra: ricaccia più volte.'] },
  ravanello: {
    tecniche: ['dirado'],
    impianto: ['Semina diretta a file, rado. Dirada a 3–4 cm.'],
    taglio: ['Nessun taglio: si raccoglie tirando tutta la pianta.'],
    attenzione: ['Pronto in un mese: se aspetti diventa cavo e piccante.'] },
  carota: {
    tecniche: ['dirado'],
    impianto: ['Solo semina diretta a file: non sopporta il trapianto.', 'Terreno fine e senza sassi, tenuto umido fino alla nascita (lenta: due o tre settimane).'],
    taglio: ['Dirada a 4–5 cm quando ha 3–4 foglie.'],
    attenzione: ['Tieni coperto di terra il colletto: alla luce diventa verde.'] },
  finocchio: {
    tecniche: ['rincalzo', 'imbianchimento'],
    impianto: ['Trapianto a fine estate con il colletto a filo terra.'],
    taglio: ['Rincalzatura quando il grumolo è grande come un uovo: resta bianco e tenero.'],
    attenzione: ['Acqua regolare: con gli sbalzi va a seme.'] },
  cavolfiore: {
    tecniche: ['testa_cavolfiore', 'rincalzo'],
    impianto: ['Trapianto estivo, interrando il fusto fino alle prime foglie.', 'Rincalza dopo tre settimane.'],
    taglio: ['Quando la testa è formata, piega o lega sopra di essa due o tre foglie: resta bianca.'] },
  broccolo: {
    tecniche: ['punta', 'rincalzo'],
    impianto: ['Trapianto estivo, interrando il fusto fino alle prime foglie. Rincalza dopo tre settimane.'],
    taglio: ['Taglia la testa centrale con 10 cm di gambo quando è compatta. Molte varietà ricacciano germogli laterali.'] },
  cavolo: {
    tecniche: ['cuore', 'rincalzo'],
    impianto: ['Trapianto estivo, interrando il fusto fino alle prime foglie. Rincalza: le piante alte soffrono il vento.'],
    sostegno: [['tutore', 'Solo per il cavolo nero e le varietà alte, nei punti più esposti.']],
    taglio: ['Cavolo nero: raccogli le foglie dal basso verso l\'alto, lasciando il ciuffo in cima.', 'Verza e cappuccio: si taglia la testa al piede.'] },
  cime_di_rapa: {
    tecniche: ['punta', 'dirado'],
    impianto: ['Semina diretta a file a fine estate, poi diradamento.'],
    taglio: ['Taglia il germoglio centrale prima che i fiori si aprano: nascono cime laterali.'] },
  sedano: {
    tecniche: ['cuore', 'imbianchimento'],
    impianto: ['Trapianto con il colletto a filo terra. Vuole molta acqua.'],
    legatura: ['Per imbianchirlo: lega le coste insieme con rafia e rincalza o fascia con cartone per due o tre settimane.'],
    taglio: ['Si possono staccare le coste esterne una alla volta.'] },
  mais: {
    tecniche: ['rincalzo'],
    impianto: ['Semina a postarelle a terreno caldo, in blocchi di almeno 3–4 file: l\'impollinazione avviene con il vento.'],
    taglio: ['Nessuna potatura. Rincalza quando è alto 30–40 cm.'],
    attenzione: ['Può fare da sostegno vivo ai fagioli rampicanti.'] },
  basilico: {
    tecniche: ['punta'],
    impianto: ['Trapianto a caldo stabile; le vaschette con tante piantine vanno divise in ciuffi di 3–4.'],
    taglio: ['Cima sopra una coppia di foglie, non staccare le foglie una a una: la pianta ramifica.', 'Togli le spighe dei fiori appena compaiono.'],
    attenzione: ['Bagna al piede, la mattina.'] },
  prezzemolo: {
    tecniche: ['cuore', 'dirado'],
    impianto: ['Semina diretta a file: nasce lento, anche tre o quattro settimane.'],
    taglio: ['Taglia i gambi esterni alla base, lasciando il cuore.'] },
  carciofo: {
    tecniche: ['scarducciatura'],
    impianto: ['Si piantano i carducci (i germogli laterali con radici) in autunno o a fine inverno, a 1 m di distanza.', 'È una coltura che dura anni: scegli un posto fisso.'],
    taglio: ['Scarducciatura: a fine estate e a fine inverno lascia 2–3 germogli per ceppaia e togli gli altri.', 'Dopo il raccolto taglia il fusto alla base.',
      'Raccogli prima il capolino centrale (la "mammola"), poi i laterali.'] },
  fragola: {
    tecniche: ['stoloni'],
    impianto: ['Trapianto con il colletto esattamente a filo terra: né interrato né scoperto.', 'Ideale sul telo pacciamante: frutti puliti e meno marciumi.'],
    taglio: ['Togli gli stoloni (i fili che partono dalla pianta) durante la produzione, se non vuoi nuove piantine.', 'A fine stagione elimina le foglie vecchie e secche.'] },
  asparago: {
    tecniche: ['asparago_tagli'],
    impianto: ['Si piantano le "zampe" in solchi profondi 20–25 cm, allargando le radici. Coltura che dura 10–15 anni.'],
    taglio: ['Nei primi due anni non si raccoglie.', 'In autunno taglia la vegetazione secca a filo terra.'] },
  olivo: {
    tecniche: ['igiene'],
    impianto: ['Buca larga e profonda il doppio del vaso, terra smossa sul fondo, pianta alla stessa profondità che aveva nel vaso.', 'Tutore piantato prima della pianta, dal lato del vento. Una bagnata abbondante subito.'],
    taglio: ['Nei primi 2–3 anni quasi niente: si lascia formare la chioma su 3–4 rami principali.', 'Poi ogni anno a fine inverno: via i succhioni dritti, i rami che si incrociano e quelli rivolti verso il centro.', 'I polloni alla base del tronco si tolgono quando compaiono.'],
    attenzione: ['Mai potare prima delle gelate o con il legno bagnato.', 'Ristagni d\'acqua: l\'olivo li soffre più della siccità.'] },
  sovescio: {
    tecniche: ['sfalcio'],
    impianto: ['Semina a spaglio da ottobre a fine gennaio sulle parti libere, coprendo i semi con il rastrello (3–4 cm).', 'Miscuglio classico: favino, veccia e avena. In agraria si trova già pronto.'],
    taglio: ['In primavera, ai primi boccioli ancora chiusi, falcia, lascia appassire due giorni e interra a 10–15 cm.'],
    attenzione: ['Aspetta circa un mese prima di piantare sopra.', 'Non interrare più sotto di 15 cm: senza aria non si trasforma, soprattutto nell\'argilla.'] },
};

GUIDA.peperoncino = { tecniche: [], impianto: ['Trapianto a caldo stabile, come il peperone.', 'Colletto a filo terra, senza interrare il fusto.', 'In vaso: 15% di sabbia grossa o perlite nel terriccio e cocci sul fondo.'], pronto: 'Frutto del suo colore finale e ben sodo; molti si usano anche verdi.' };
export function tecnica(id) {
  for (const s of TECNICHE) { const v = s.voci.find((x) => x.id === id); if (v) return v; }
  return null;
}
