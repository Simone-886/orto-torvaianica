// Disegni grandi delle piante: una per ogni coltura, intera, con la terra, le ombre e i frutti.
// Sono tutti disegni originali fatti a codice (nessuna immagine presa da altri). Si usano in cima alle schede.
// Uso: pianta('pomodoro') restituisce un <svg> pronto; haPianta('pomodoro') dice se il disegno c'è.

const f = (n) => Math.round(n * 10) / 10;
const G = (x, y, rot, s, dentro) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${s})">${dentro}</g>`;
const grad = (id, tipo, attr, stops) => `<${tipo}Gradient id="${id}" ${attr}>${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</${tipo}Gradient>`;
const R3 = 'cx="35%" cy="30%" r="75%"'; const GIU = 'x1="0" y1="0" x2="0" y2="1"'; const LATO = 'x1="0" y1="0" x2="1" y2="0"'; const DIAG = 'x1="0" y1="0" x2="1" y2="1"';
const DEFS = `<defs>${[
  grad('pR', 'radial', R3, [[0, '#ff8a6e'], [.45, '#e23b2b'], [1, '#a81c12']]), grad('pA', 'radial', R3, [[0, '#ffc56b'], [.5, '#f08a24'], [1, '#c25e0c']]),
  grad('pG', 'radial', R3, [[0, '#fff2a0'], [.5, '#f3c52c'], [1, '#c99310']]), grad('pVf', 'radial', R3, [[0, '#cfe58a'], [.6, '#8fbf4a'], [1, '#5f9431']]),
  grad('pVs', 'linear', GIU, [[0, '#5da646'], [.5, '#2f7a33'], [1, '#1f5a27']]), grad('pVi', 'radial', R3, [[0, '#9b6bd0'], [.5, '#5b2a86'], [1, '#34134f']]),
  grad('pT', 'linear', GIU, [[0, '#8a5a3a'], [1, '#5c3a22']]), grad('pTs', 'linear', GIU, [[0, '#a87850'], [.25, '#8a5a3a'], [1, '#5c3a22']]),
  grad('pC', 'linear', LATO, [[0, '#b98d52'], [.5, '#e2c084'], [1, '#a87c45']]), grad('pCa', 'linear', LATO, [[0, '#d9650f'], [.45, '#ff9a3c'], [1, '#d9650f']]),
  grad('pF', 'linear', DIAG, [[0, '#5fae4a'], [1, '#2f7a33']]), grad('pFc', 'linear', DIAG, [[0, '#9fd46a'], [1, '#58a23e']]),
  grad('pFb', 'linear', DIAG, [[0, '#8fc3a0'], [1, '#3f7f62']]), grad('pFg', 'linear', DIAG, [[0, '#c3d3b4'], [1, '#7f9a78']]),
  grad('pB', 'radial', R3, [[0, '#ffffff'], [.6, '#f3efdf'], [1, '#d6cfb6']]), grad('pRo', 'radial', R3, [[0, '#ff9fb4'], [.5, '#e23a5f'], [1, '#a81c3d']]),
  grad('pPa', 'radial', R3, [[0, '#ecd2a0'], [.6, '#c9a066'], [1, '#9a7442']]), grad('pCi', 'radial', R3, [[0, '#f6d38a'], [.55, '#d79a3a'], [1, '#9c6417']]),
  grad('pMe', 'radial', R3, [[0, '#f3e6b8'], [.6, '#d9c07c'], [1, '#a88f4a']]), grad('pRa', 'radial', 'cx="50%" cy="40%" r="65%"', [[0, '#c4456e'], [.6, '#8e1f4a'], [1, '#5a0f2e']]),
  grad('pBi', 'linear', LATO, [[0, '#e9efe2'], [.5, '#ffffff'], [1, '#dfe7d6']]), grad('pSe', 'linear', LATO, [[0, '#9fca7a'], [.5, '#d4ebb4'], [1, '#8fbf6a']]),
  grad('pTr', 'linear', LATO, [[0, '#7a6a5a'], [.5, '#a8988a'], [1, '#6a5a4c']]), grad('pZ', 'linear', LATO, [[0, '#3f8f3a'], [.45, '#9bd874'], [1, '#3f8f3a']]),
].join('')}</defs>`;

// ---- terra ----
const terra = (cx = 60, cy = 136, rx = 46, ry = 9) => `<ellipse cx="${cx}" cy="${f(cy + ry * .55)}" rx="${f(rx * 1.05)}" ry="${f(ry * .5)}" fill="#000" opacity=".12"/>
  <path d="M${cx - rx} ${cy} C${f(cx - rx * .7)} ${f(cy - ry * 1.5)} ${f(cx + rx * .7)} ${f(cy - ry * 1.5)} ${cx + rx} ${cy} C${f(cx + rx * .6)} ${cy + ry} ${f(cx - rx * .6)} ${cy + ry} ${cx - rx} ${cy} Z" fill="url(#pT)"/>
  ${[[-.55, -.25], [-.2, -.55], [.25, -.4], [.6, -.15], [0, .1], [-.4, .2], [.4, .25]].map(([a, b]) => `<ellipse cx="${f(cx + a * rx)}" cy="${f(cy + b * ry)}" rx="2.2" ry="1.2" fill="#a9754d" opacity=".7"/>`).join('')}`;
// terra "in sezione": si vede cosa c'è sotto (bulbi, radici, tuberi)
const sezione = (y = 92) => `<path d="M8 ${y} H112 V138 Q112 146 104 146 H16 Q8 146 8 138 Z" fill="url(#pTs)"/>
  <path d="M8 ${y} H112" stroke="#6b4a2c" stroke-width="2.4"/>
  ${[[18, 12], [34, 30], [52, 44], [78, 38], [96, 16], [102, 42], [24, 46], [66, 20]].map(([x, d]) => `<ellipse cx="${x}" cy="${y + d}" rx="2.4" ry="1.3" fill="#b98a60" opacity=".55"/>`).join('')}`;
const radici = (x, y, n = 5, lung = 10) => Array.from({ length: n }, (_, i) => { const a = (i - (n - 1) / 2) * 0.32; return `<path d="M${f(x + a * 6)} ${y} q${f(a * 14)} ${f(lung * .5)} ${f(a * 22)} ${lung}" stroke="#e8dcc0" stroke-width=".9" fill="none" stroke-linecap="round" opacity=".85"/>`; }).join('');
const canna = (x = 64, y1 = 8, y2 = 136) => `<rect x="${x}" y="${y1}" width="5" height="${y2 - y1}" rx="2.5" fill="url(#pC)"/>${[.18, .4, .62, .82].map((k) => `<path d="M${x} ${f(y1 + (y2 - y1) * k)} h5" stroke="#8c6636" stroke-width="1"/>`).join('')}`;
const lega = (x, y) => `<path d="M${x - 5} ${y} q6 -3 12 0" stroke="#d8c39a" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
const stelo = (d, w = 4, col = '#3f8a35') => `<path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

// ---- foglie (tutte nascono in 0,0 e puntano in su; si mettono al posto con G) ----
const lama = (lung, larg, fill = 'url(#pF)', vena = '#1f5a27') => `<path d="M0 0 C${f(larg)} ${f(-lung * .25)} ${f(larg * .9)} ${f(-lung * .75)} 0 ${f(-lung)} C${f(-larg * .9)} ${f(-lung * .75)} ${f(-larg)} ${f(-lung * .25)} 0 0 Z" fill="${fill}"/><path d="M0 ${f(-lung * .08)} L0 ${f(-lung * .9)}" stroke="${vena}" stroke-width=".7" opacity=".5" fill="none"/>`;
const ovale = (lung, larg, fill = 'url(#pF)', vena = '#1f5a27') => `<path d="M0 0 C${f(larg * 1.25)} ${f(-lung * .12)} ${f(larg * 1.1)} ${f(-lung * .7)} 0 ${f(-lung)} C${f(-larg * 1.1)} ${f(-lung * .7)} ${f(-larg * 1.25)} ${f(-lung * .12)} 0 0 Z" fill="${fill}"/>
  <path d="M0 ${f(-lung * .05)} L0 ${f(-lung * .92)}" stroke="${vena}" stroke-width=".8" opacity=".5" fill="none"/>
  ${[.28, .5, .7].map((k) => `<path d="M0 ${f(-lung * k)} l${f(larg * .62)} ${f(-lung * .13)} M0 ${f(-lung * k)} l${f(-larg * .62)} ${f(-lung * .13)}" stroke="${vena}" stroke-width=".5" opacity=".4" fill="none"/>`).join('')}`;
// foglia grande a lobi (zucchina, zucca, melone, cetriolo); "taglio" più alto = lobi più profondi (anguria)
const lobata = (r, fill = 'url(#pF)', taglio = .18, lobi = 5) => { let d = ''; const n = 60;
  for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 2; const giu = Math.exp(-(((t - Math.PI / 2) / .34) ** 2));
    const k = (1 - taglio + taglio * Math.cos(lobi * (t + Math.PI / 2))) * (1 - .42 * giu); d += `${i ? 'L' : 'M'}${f(Math.cos(t) * r * k)} ${f(-r * .78 + Math.sin(t) * r * k)} `; }
  const vene = Array.from({ length: lobi }, (_, i) => { const t = -Math.PI / 2 + (i * 2 * Math.PI) / lobi; return `<path d="M0 ${f(-r * .3)} L${f(Math.cos(t) * r * .82)} ${f(-r * .78 + Math.sin(t) * r * .82)}" stroke="#d9efc0" stroke-width=".8" opacity=".55" fill="none"/>`; }).join('');
  return `<path d="${d}Z" fill="${fill}"/>${vene}`; };
const trifoglio = (lung, larg, fill = 'url(#pF)') => `<path d="M0 0 L0 ${f(-lung * .5)}" stroke="#3f8a35" stroke-width="1.3" fill="none"/>${G(0, -lung * .45, 0, 1, ovale(lung, larg, fill))}${G(0, -lung * .4, -62, .85, ovale(lung, larg, fill))}${G(0, -lung * .4, 62, .85, ovale(lung, larg, fill))}`;
// foglia lunga e stretta (aglio, porro, mais, cipolla): "piega" la porta di lato in punta
const nastro = (lung, larg, piega = 0, fill = 'url(#pF)') => `<path d="M${f(-larg)} 0 Q${f(-larg + piega * .25)} ${f(-lung * .55)} ${f(piega)} ${f(-lung)} Q${f(larg + piega * .55)} ${f(-lung * .5)} ${f(larg)} 0 Z" fill="${fill}"/>
  <path d="M0 0 Q${f(piega * .4)} ${f(-lung * .55)} ${f(piega)} ${f(-lung * .96)}" stroke="#e3f3c8" stroke-width=".7" opacity=".45" fill="none"/>`;
const ondulata = (cx, cy, rx, ry, onde, amp, fase = 0) => { const n = onde * 8; let d = '';
  for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 2; const k = 1 + Math.sin(t * onde + fase) * amp; d += `${i ? 'L' : 'M'}${f(cx + Math.cos(t) * rx * k)} ${f(cy + Math.sin(t) * ry * k)} `; } return d + 'Z'; };
const raggi = (cx, cy, rx, ry, angoli, col = '#e3f3bf') => angoli.map((a) => { const t = (a * Math.PI) / 180; return `<path d="M${cx} ${f(cy + ry * .15)} Q${f(cx + Math.cos(t) * rx * .5)} ${f(cy + Math.sin(t) * ry * .45)} ${f(cx + Math.cos(t) * rx * .9)} ${f(cy + Math.sin(t) * ry * .88)}" stroke="${col}" stroke-width="1" fill="none" opacity=".6"/>`; }).join('');
// rametto piumoso (carota, finocchio, asparago)
const fronda = (lung = 44, col1 = '#4f9f3f', col2 = '#63b24c') => `<path d="M0 0 C1 ${f(-lung * .32)} -1 ${f(-lung * .64)} 0 ${-lung}" stroke="#3f8a35" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  ${[.18, .34, .5, .66, .82].map((k, i) => { const d = lung * k; const l = lung * (.25 - i * .03); return `<path d="M0 ${f(-d)} q${f(-l * .6)} ${f(-l * .2)} ${f(-l)} ${f(-l * .9)}" stroke="${col1}" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M0 ${f(-d)} q${f(l * .6)} ${f(-l * .2)} ${f(l)} ${f(-l * .9)}" stroke="${col2}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    <path d="M${f(-l * .55)} ${f(-d - l * .35)} l${f(-l * .35)} ${f(l * .05)} M${f(l * .55)} ${f(-d - l * .35)} l${f(l * .35)} ${f(l * .05)}" stroke="${col2}" stroke-width="1.1" stroke-linecap="round"/>`; }).join('')}
  <path d="M0 ${-lung} l-3 -5 M0 ${-lung} l3 -5 M0 ${-lung} l0 -6" stroke="${col2}" stroke-width="1.3" stroke-linecap="round"/>`;
const viticcio = (x, y, rot = 0, s = 1) => G(x, y, rot, s, '<path d="M0 0 c4 -6 10 -4 9 1 c-1 4 -6 3 -5 -1 c1 -3 5 -2 4 1" stroke="#63b24c" stroke-width="1.1" fill="none" stroke-linecap="round"/>');

// ---- frutti e fiori ----
const luce = (x, y, rx, ry, rot = -30) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="#fff" opacity=".35" transform="rotate(${rot} ${f(x)} ${f(y)})"/>`;
const calice = (x, y, r) => `<path d="${[0, 72, 144, 216, 288].map((a, i) => { const t = ((a - 90) * Math.PI) / 180; const t2 = ((a - 54) * Math.PI) / 180; return `${i ? 'L' : 'M'}${f(x + Math.cos(t) * r * .62)} ${f(y + Math.sin(t) * r * .5)} L${f(x + Math.cos(t2) * r * .18)} ${f(y + Math.sin(t2) * r * .14)}`; }).join(' ')} Z" fill="#2f7a33"/>`;
const tondo = (x, y, r, g = 'pR', conCalice = true) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${g})"/>${luce(x - r * .35, y - r * .4, r * .22, r * .34)}${conCalice ? calice(x, y - r * .78, r) : ''}`;
// frutto lungo che pende da 0,0 (zucchina, cetriolo, peperoncino): "curva" lo piega
const lungo = (lung, larg, g = 'pVs', curva = 0, punta = .55) => `<path d="M${f(-larg)} ${f(larg * .6)} Q${f(-larg)} 0 0 0 Q${f(larg)} 0 ${f(larg)} ${f(larg * .6)} Q${f(larg + curva * .6)} ${f(lung * .6)} ${f(curva + larg * punta)} ${f(lung - larg * .5)} Q${f(curva)} ${f(lung + larg * .2)} ${f(curva - larg * punta)} ${f(lung - larg * .5)} Q${f(-larg + curva * .4)} ${f(lung * .6)} ${f(-larg)} ${f(larg * .6)} Z" fill="url(#${g})"/>
  <path d="M${f(-larg * .45)} ${f(larg)} Q${f(-larg * .5 + curva * .45)} ${f(lung * .55)} ${f(curva - larg * .2)} ${f(lung - larg)}" stroke="#fff" stroke-width="${f(larg * .32)}" opacity=".28" fill="none" stroke-linecap="round"/>`;
const peperoneF = (h, w, g = 'pR') => `<path d="M${f(-w)} ${f(h * .22)} C${f(-w * 1.05)} ${f(-h * .02)} ${f(-w * .35)} ${f(-h * .04)} ${f(-w * .18)} ${f(h * .1)} C${f(-w * .08)} ${f(-h * .03)} ${f(w * .08)} ${f(-h * .03)} ${f(w * .18)} ${f(h * .1)} C${f(w * .35)} ${f(-h * .04)} ${f(w * 1.05)} ${f(-h * .02)} ${f(w)} ${f(h * .22)} C${f(w * 1.1)} ${f(h * .6)} ${f(w * .8)} ${f(h)} ${f(w * .42)} ${f(h)} C${f(w * .2)} ${f(h)} ${f(w * .15)} ${f(h * .92)} 0 ${f(h * .92)} C${f(-w * .15)} ${f(h * .92)} ${f(-w * .2)} ${f(h)} ${f(-w * .42)} ${f(h)} C${f(-w * .8)} ${f(h)} ${f(-w * 1.1)} ${f(h * .6)} ${f(-w)} ${f(h * .22)} Z" fill="url(#${g})"/>
  <path d="M0 ${f(h * .14)} L0 ${f(h * .86)}" stroke="#000" stroke-width=".8" opacity=".14"/>${luce(-w * .5, h * .4, w * .16, h * .24, 6)}<path d="M-1.6 ${f(h * .08)} L-1 -5 L2 -5 L1.8 ${f(h * .08)} Z" fill="#2f7a33"/>`;
const melanzanaF = (lung, larg) => `<path d="M0 0 C${f(larg * .5)} ${f(lung * .1)} ${f(larg * 1.25)} ${f(lung * .45)} ${f(larg)} ${f(lung * .78)} C${f(larg * .8)} ${f(lung * 1.04)} ${f(-larg * .8)} ${f(lung * 1.04)} ${f(-larg)} ${f(lung * .78)} C${f(-larg * 1.25)} ${f(lung * .45)} ${f(-larg * .5)} ${f(lung * .1)} 0 0 Z" fill="url(#pVi)"/>${luce(-larg * .45, lung * .6, larg * .18, lung * .2, 8)}
  <path d="M0 -4 L-1.5 0 L${f(-larg * .75)} ${f(lung * .2)} L${f(-larg * .2)} ${f(lung * .12)} L0 ${f(lung * .26)} L${f(larg * .2)} ${f(lung * .12)} L${f(larg * .75)} ${f(lung * .2)} L1.5 0 Z" fill="#3f8a35"/>`;
const baccello = (lung, larg, fill = '#6fb24a', bozzi = 0, curva = 0) => `<path d="M0 0 Q${f(larg * 1.4 + curva * .5)} ${f(lung * .5)} ${f(curva)} ${lung} Q${f(-larg * 1.4 + curva * .5)} ${f(lung * .5)} 0 0 Z" fill="${fill}"/>
  <path d="M0 2 Q${f(curva * .5 - larg * .3)} ${f(lung * .5)} ${f(curva)} ${f(lung - 2)}" stroke="#fff" stroke-width=".8" opacity=".35" fill="none"/>
  ${Array.from({ length: bozzi }, (_, i) => `<circle cx="${f(curva * ((i + 1) / (bozzi + 1)))}" cy="${f((lung * (i + 1)) / (bozzi + 1))}" r="${f(larg * .5)}" fill="#fff" opacity=".16"/>`).join('')}`;
const fiore = (x, y, r = 4, petalo = '#f6c62f', centro = '#e08a12', n = 5) => `${Array.from({ length: n }, (_, i) => { const t = (i * 2 * Math.PI) / n - Math.PI / 2; return `<ellipse cx="${f(x + Math.cos(t) * r * .62)}" cy="${f(y + Math.sin(t) * r * .62)}" rx="${f(r * .55)}" ry="${f(r * .38)}" fill="${petalo}" transform="rotate(${f((t * 180) / Math.PI)} ${f(x + Math.cos(t) * r * .62)} ${f(y + Math.sin(t) * r * .62)})"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="${f(r * .3)}" fill="${centro}"/>`;
// foglia composta del pomodoro e della patata
const composta = (s = 1, chiara = false, lung = 24) => { const fl = chiara ? 'url(#pFc)' : 'url(#pF)'; const k = lung / 24;
  return `<path d="M0 0 C${2 * k} ${-8 * k} ${2 * k} ${-16 * k} 0 ${-24 * k}" stroke="#3b7d34" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    ${G(0, -7 * k, -62, k, lama(11, 4.2, fl))}${G(0, -8 * k, 62, k, lama(11, 4.2, fl))}${G(1 * k, -15 * k, -52, k, lama(12, 4.6, fl))}${G(1 * k, -16 * k, 52, k, lama(12, 4.6, fl))}${G(0, -22 * k, 0, k, lama(14, 5.2, fl))}`; };
// fiore della fava e del favino: bianco, a farfalla, con la macchia scura sull'ala
const fioreFava = (x, y, rot = 0, s = 1) => G(x, y, rot, s, '<path d="M0 0 C-6 -1 -6 -9 0 -10.5 C6 -9 6 -1 0 0 Z" fill="#ffffff" stroke="#cfc6e0" stroke-width=".5"/><path d="M-1.1 -1.6 L0 -7.4 L1.1 -1.6 Z" fill="#5a3a72"/><path d="M-3.2 -.6 C-3 -2.8 3 -2.8 3.2 -.6 C2.2 1.2 -2.2 1.2 -3.2 -.6 Z" fill="#efe9fb"/>');
const foglie = (lista, disegno) => lista.map(([x, y, rot, s = 1, chiara = false]) => G(x, y, rot, s, disegno(chiara))).join('');

// ---- le piante ----
const P = {};
const FUSTO = 'M60 134 C56 110 62 92 58 70 C55 52 61 36 59 18';

P.pomodoro = () => terra() + canna() + stelo(FUSTO, 4.2) +
  foglie([[58, 118, -78, 1.05], [60, 104, 74, 1.05], [59, 86, -70, 1.1], [58, 70, 66, 1.05, true], [57, 54, -64, 1], [59, 40, 58, .95, true], [59, 26, -40, .85, true], [59, 20, 18, .8, true]], (c) => composta(1, c)) +
  stelo('M59 110 C50 112 44 112 38 116', 1.6) + tondo(34, 122, 9) + tondo(45, 119, 7.5) + tondo(39, 108, 6.5, 'pA') +
  stelo('M59 80 C70 82 78 84 84 88', 1.6) + tondo(88, 94, 8.5) + tondo(77, 92, 7) + tondo(84, 82, 6, 'pVf') +
  stelo('M58 52 C50 54 46 56 42 60', 1.4) + tondo(38, 65, 7, 'pA') + tondo(47, 62, 5.5, 'pVf') + lega(63, 100) + lega(63, 64) + lega(63, 34);

// pianta a cespuglio con il fusto che si apre a Y (peperone, peperoncino, melanzana)
const cespuglio = (foglia, scala = 1) => stelo('M60 134 C59 118 61 104 60 92', 4) + stelo('M60 94 C52 82 44 70 38 52', 3) + stelo('M60 94 C68 82 76 72 82 54', 3) + stelo('M60 96 C60 80 59 62 60 44', 2.6) +
  foglie([[58, 112, -70, .9], [62, 108, 72, .9], [50, 80, -58, 1], [44, 66, 40, .9, true], [38, 54, -30, 1, true], [70, 80, 60, 1], [77, 68, -36, .9, true], [82, 56, 30, 1, true], [60, 62, -52, .9], [60, 50, 50, .9, true], [60, 44, 0, .95, true], [34, 58, -72, .8], [86, 60, 74, .8]].map(([x, y, r, s, c]) => [x, y, r, s * scala, c]), foglia);
P.peperone = () => terra() + cespuglio((c) => ovale(22, 7.5, c ? 'url(#pFc)' : 'url(#pF)')) +
  G(44, 78, 6, 1, peperoneF(26, 9.5)) + G(74, 82, -5, 1, peperoneF(24, 9, 'pG')) + G(59, 100, 2, .85, peperoneF(22, 8.5, 'pVf')) + fiore(66, 58, 3.2, '#ffffff', '#f3c52c');
P.peperoncino = () => terra() + cespuglio((c) => lama(20, 5.5, c ? 'url(#pFc)' : 'url(#pF)'), .95) +
  [[40, 64, 12, 'pR', 5], [48, 84, -8, 'pR', -4], [56, 70, 6, 'pA', 4], [66, 88, -10, 'pR', 5], [76, 70, 8, 'pR', -5], [84, 62, -12, 'pVf', 4], [60, 104, 0, 'pR', 3], [34, 76, 16, 'pVf', 4]].map(([x, y, r, g, cu]) =>
    `<path d="M${x} ${y - 5} L${x} ${y}" stroke="#2f7a33" stroke-width="1.6" stroke-linecap="round"/>` + G(x, y, r, 1, lungo(20, 3, g, cu, .15))).join('');
P.melanzana = () => terra() + cespuglio((c) => ovale(24, 9, c ? 'url(#pFc)' : 'url(#pF)', '#5b2a86')) +
  stelo('M46 76 L44 82', 1.8) + G(44, 82, 8, 1, melanzanaF(34, 9.5)) + stelo('M74 78 L76 84', 1.8) + G(76, 84, -8, .9, melanzanaF(32, 9)) + fiore(60, 74, 4.5, '#b79be0', '#f3c52c') + fiore(84, 50, 3.4, '#b79be0', '#f3c52c');
P.patata = () => sezione(90) + stelo('M60 90 C59 76 61 62 60 40', 3.6) + stelo('M58 88 C50 74 44 62 38 50', 2.6) + stelo('M62 88 C70 74 76 64 82 50', 2.6) +
  foglie([[52, 78, -70, .9], [44, 64, 44, .85, true], [38, 52, -28, 1, true], [68, 78, 70, .9], [76, 64, -40, .85, true], [82, 52, 26, 1, true], [60, 62, -58, .85], [60, 52, 56, .85], [60, 40, 0, 1, true], [32, 58, -74, .75], [88, 58, 76, .75]], (c) => composta(1, c, 20)) +
  fiore(52, 34, 4, '#ffffff', '#f3c52c') + fiore(66, 30, 4, '#ffffff', '#f3c52c') + fiore(59, 24, 3.4, '#f2e6ff', '#f3c52c') +
  ['M60 92 C52 100 40 102 32 110', 'M60 92 C66 102 78 104 86 112', 'M60 92 C58 106 56 116 54 126', 'M60 92 C70 100 80 100 96 98'].map((d) => stelo(d, 1.2, '#e8dcc0')).join('') +
  [[30, 114, 13, 9, -14], [86, 116, 12, 8.5, 12], [54, 130, 14, 9.5, 4], [98, 100, 8, 6, -8], [70, 124, 7, 5, 20]].map(([x, y, rx, ry, r]) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#pPa)" transform="rotate(${r} ${x} ${y})"/>${luce(x - rx * .35, y - ry * .35, rx * .25, ry * .2, -20)}<circle cx="${x + rx * .3}" cy="${y + ry * .1}" r="1" fill="#8f6a41"/><circle cx="${x - rx * .2}" cy="${y + ry * .35}" r=".9" fill="#8f6a41"/>`).join('');

// pianta che corre a terra o a cespo largo, con le foglie grandi su lunghi piccioli
const piccioli = (lista, fill, taglio = .18) => lista.map(([x, y, rot, r, chiara]) => stelo(`M60 126 Q${f((60 + x) / 2)} ${f((126 + y) / 2 - 6)} ${x} ${y}`, 2.2, '#5a9a44') + G(x, y, rot, 1, lobata(r, chiara ? 'url(#pFc)' : fill, taglio))).join('');
P.zucchina = () => terra(60, 136, 50, 9) + piccioli([[24, 92, -58, 19], [96, 92, 58, 19], [40, 62, -24, 21, true], [82, 60, 26, 21], [60, 46, 0, 20, true], [18, 116, -84, 14], [102, 116, 84, 14, true]], 'url(#pF)') +
  G(46, 122, -78, 1, lungo(40, 7, 'pZ', 2, .7)) + fiore(5, 128, 4.5) + G(76, 127, 76, .95, lungo(36, 6.5, 'pZ', -2, .7)) + fiore(112, 128, 4) + fiore(52, 108, 6.5) + fiore(66, 100, 5);
P.cetriolo = () => terra() + canna(58, 6, 136) + stelo('M61 134 C70 116 50 102 62 86 C72 72 50 58 62 42 C68 32 58 24 61 12', 2.6) +
  [[66, 118, 62, 13], [54, 102, -58, 13, true], [67, 84, 60, 13], [54, 66, -62, 12, true], [66, 50, 58, 12], [56, 34, -54, 11, true], [63, 20, 30, 10, true]].map(([x, y, r, s, c]) => G(x, y, r, 1, lobata(s, c ? 'url(#pFc)' : 'url(#pF)', .14))).join('') +
  [[46, 88, 6, 30], [78, 70, -5, 28], [44, 52, 4, 22]].map(([x, y, r, l]) => `<path d="M${x} ${y - 6} L${x} ${y}" stroke="#3f8a35" stroke-width="1.4"/>` + G(x, y, r, 1, lungo(l, 5, 'pZ', 1, .7) + [.2, .4, .6, .8].map((k) => `<circle cx="${k > .5 ? 1.6 : -1.8}" cy="${f(l * k)}" r=".8" fill="#1f5a27" opacity=".6"/>`).join(''))).join('') +
  fiore(74, 104, 4) + fiore(48, 40, 3.6) + viticcio(70, 96, -20) + viticcio(50, 76, 200) + viticcio(70, 30, -10);
const melo = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#pMe)"/>${[-.6, -.2, .2, .6].map((k) => `<path d="M${f(x + k * r)} ${f(y - r * Math.sqrt(1 - k * k) * .98)} Q${f(x + k * r * 1.35)} ${y} ${f(x + k * r)} ${f(y + r * Math.sqrt(1 - k * k) * .98)}" stroke="#8a7440" stroke-width=".8" fill="none" opacity=".55"/>`).join('')}${[-.5, 0, .5].map((k) => `<path d="M${f(x - r * Math.sqrt(1 - k * k) * .96)} ${f(y + k * r)} Q${x} ${f(y + k * r * 1.3)} ${f(x + r * Math.sqrt(1 - k * k) * .96)} ${f(y + k * r)}" stroke="#fffbe8" stroke-width=".7" fill="none" opacity=".5"/>`).join('')}${luce(x - r * .4, y - r * .45, r * .2, r * .3)}<path d="M${x} ${y - r} q1 -5 6 -6" stroke="#6b8e23" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
P.melone = () => terra(60, 136, 50, 9) + piccioli([[22, 96, -62, 16], [98, 98, 62, 16, true], [38, 70, -30, 18, true], [80, 68, 30, 18], [60, 56, 0, 17, true]], 'url(#pF)', .12) + melo(64, 114, 21) + fiore(30, 118, 4.5) + fiore(94, 120, 4) + viticcio(96, 84, -30) + viticcio(20, 82, 190);
P.anguria = () => terra(60, 136, 52, 9) + piccioli([[20, 94, -64, 17], [100, 96, 64, 17, true], [36, 66, -30, 19, true], [82, 64, 30, 19], [60, 52, 0, 18, true]], 'url(#pF)', .34) +
  `<ellipse cx="62" cy="114" rx="30" ry="21" fill="url(#pVs)"/>${[-22, -11, 0, 11, 22].map((dx) => `<path d="M${62 + dx} ${f(114 - 21 * Math.sqrt(1 - (dx / 30) ** 2))} q${f(dx * .18 + 2)} ${f(10)} ${f(-1)} ${f(21 * Math.sqrt(1 - (dx / 30) ** 2))} q${f(-2)} ${f(10)} ${f(1 - dx * .05)} ${f(21 * Math.sqrt(1 - (dx / 30) ** 2))}" stroke="#153f1c" stroke-width="3" fill="none" opacity=".55" stroke-linecap="round"/>`).join('')}${luce(48, 104, 6, 9)}` + viticcio(98, 82, -30) + fiore(26, 118, 4);
P.zucca = () => terra(60, 136, 52, 9) + piccioli([[20, 92, -64, 18], [100, 94, 64, 18, true], [36, 62, -30, 20, true], [84, 62, 30, 20], [60, 48, 0, 19, true]], 'url(#pF)') +
  [[-20, 12], [20, 12], [-11, 16], [11, 16], [0, 17]].map(([dx, rx]) => `<ellipse cx="${62 + dx}" cy="114" rx="${rx}" ry="20" fill="url(#pA)" stroke="#b5530a" stroke-width=".6" stroke-opacity=".5"/>`).join('') + luce(50, 104, 4, 8, -10) +
  '<path d="M60 96 q-2 -8 4 -12 l4 3 q-4 3 -3 9 Z" fill="#6b8e23"/>' + viticcio(100, 80, -30) + fiore(24, 116, 5);

// legumi rampicanti o a cespuglio
const rampicante = (foglia) => stelo('M60 134 C68 116 52 102 62 86 C70 72 52 58 61 42 C66 32 58 22 61 12', 2.4) +
  [[64, 120, 60, 1], [55, 104, -58, 1, true], [65, 86, 60, 1], [55, 68, -60, .95, true], [65, 52, 58, .95], [56, 36, -54, .9, true], [62, 22, 24, .85, true], [60, 14, -10, .8, true]].map(([x, y, r, s, c]) => G(x, y, r, s, foglia(c))).join('');
P.fagiolino = () => terra() + canna(58, 6, 136) + rampicante((c) => trifoglio(15, 6, c ? 'url(#pFc)' : 'url(#pF)')) +
  [[44, 96, 8, 30, 3], [50, 100, -4, 26, -2], [76, 78, -8, 30, -3], [72, 82, 6, 24, 2], [46, 58, 6, 24, 2], [78, 44, -6, 20, -2]].map(([x, y, r, l, cu]) => G(x, y, r, 1, baccello(l, 1.9, '#5fa843', 0, cu))).join('') +
  fiore(70, 100, 3, '#ffffff', '#e6d9ff') + fiore(50, 46, 3, '#ffffff', '#e6d9ff') + viticcio(70, 64, -20) + viticcio(50, 28, 200);
P.fagiolo = () => terra() + canna(58, 6, 136) + rampicante((c) => trifoglio(16, 6.5, c ? 'url(#pFc)' : 'url(#pF)')) +
  [[44, 94, 8, 28, 3], [52, 100, -4, 24, -2], [76, 76, -8, 28, -3], [46, 56, 6, 22, 2], [76, 44, -6, 20, -2]].map(([x, y, r, l, cu]) => G(x, y, r, 1, baccello(l, 3.1, '#f1e3b8', 5, cu) +
    Array.from({ length: 6 }, (_, i) => `<path d="M${f(cu * (i / 6) + (i % 2 ? 1 : -1.2))} ${f(3 + (l - 6) * (i / 6))} l${i % 2 ? -1.4 : 1.6} 2.6" stroke="#c0392b" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>`).join(''))).join('') +
  fiore(70, 98, 3.2, '#f4b6c8', '#ffffff') + fiore(50, 44, 3, '#f4b6c8', '#ffffff') + viticcio(70, 62, -20);
P.fava = () => terra() + [[46, 0], [60, -8], [74, 2]].map(([x, dy]) => stelo(`M${x} 134 C${x - 1} 110 ${x + 2} 80 ${x} ${30 + dy}`, 3.4, '#6fa05a') +
  [118, 98, 78, 58, 40 + dy].map((y, i) => G(x, y, i % 2 ? 58 : -58, 1, `<path d="M0 0 L0 -12" stroke="#6fa05a" stroke-width="1.2"/>${G(0, -4, -48, 1, ovale(11, 4.6, 'url(#pFb)'))}${G(0, -4, 48, 1, ovale(11, 4.6, 'url(#pFb)'))}${G(0, -10, 0, 1, ovale(12, 5, 'url(#pFb)'))}`)).join('') +
  [104, 84, 64].map((y, i) => G(x + (i % 2 ? 4 : -4), y, i % 2 ? 150 : -150, 1, baccello(17, 3.2, '#79b257', 4, i % 2 ? -2 : 2))).join('') +
  [50 + dy, 36 + dy].map((y, i) => fioreFava(x + (i ? -4 : 4), y, i ? -50 : 50, .9)).join('')).join('');
P.pisello = () => terra() + [44, 60, 76].map((x) => `<path d="M${x} 136 V10" stroke="#c9b48a" stroke-width="1.2"/>`).join('') + [30, 58, 86, 114].map((y) => `<path d="M40 ${y} H80" stroke="#c9b48a" stroke-width="1"/>`).join('') +
  stelo('M60 134 C66 116 54 102 61 86 C68 72 54 58 60 42 C64 32 58 22 60 14', 2.2, '#63a84c') +
  [[63, 118, 62], [56, 102, -60], [63, 84, 62], [56, 66, -62], [62, 50, 60], [57, 34, -58], [60, 18, 0]].map(([x, y, r], i) => G(x, y, r, 1, `<path d="M0 0 L0 -12" stroke="#63a84c" stroke-width="1.1"/>${G(0, -3, -70, 1, ovale(9, 5.4, i % 2 ? 'url(#pFc)' : 'url(#pF)'))}${G(0, -3, 70, 1, ovale(9, 5.4, i % 2 ? 'url(#pFc)' : 'url(#pF)'))}${G(0, -9, -60, .9, ovale(8, 4.8, 'url(#pFc)'))}${G(0, -9, 60, .9, ovale(8, 4.8, 'url(#pFc)'))}`) + viticcio(x + (r > 0 ? 12 : -12), y - 8, r > 0 ? -20 : 200, .9)).join('') +
  [[46, 92, 10, 22, 2], [76, 74, -10, 22, -2], [46, 56, 8, 18, 2], [74, 40, -8, 16, -2]].map(([x, y, r, l, cu]) => G(x, y, r, 1, baccello(l, 3.6, '#74bb4e', 5, cu))).join('') + fiore(72, 100, 3.4, '#ffffff', '#dfead0') + fiore(50, 42, 3.2, '#ffffff', '#dfead0');

// bulbi: la terra in sezione fa vedere cosa c'è sotto
P.aglio = () => sezione(84) + [[-20, 56, -10], [-9, 66, -4], [2, 72, 3], [12, 62, 9], [22, 50, 14]].map(([r, l, p]) => G(60, 90, r, 1, nastro(l, 3.4, p, 'url(#pFb)'))).join('') +
  '<path d="M60 84 C52 90 40 98 40 112 C40 126 52 132 60 132 C68 132 80 126 80 112 C80 98 68 90 60 84 Z" fill="url(#pB)"/>' +
  ['M60 86 C56 98 54 114 58 131', 'M60 86 C64 98 66 114 62 131', 'M52 94 C46 104 44 118 50 128', 'M68 94 C74 104 76 118 70 128'].map((d) => `<path d="${d}" stroke="#b9a98a" stroke-width=".9" fill="none" opacity=".7"/>`).join('') +
  '<path d="M46 104 C46 116 50 124 56 128" stroke="#c9a0d8" stroke-width="2.4" fill="none" opacity=".35" stroke-linecap="round"/>' + radici(60, 132, 7, 11);
P.cipolla = () => sezione(96) + [[-16, 64, -8], [-6, 74, -3], [4, 78, 4], [14, 66, 10]].map(([r, l, p]) => G(60, 92, r, 1, nastro(l, 3.8, p, 'url(#pF)'))).join('') +
  '<path d="M60 80 C56 86 40 92 40 108 C40 124 52 130 60 130 C68 130 80 124 80 108 C80 92 64 86 60 80 Z" fill="url(#pCi)"/>' +
  ['M60 82 C54 94 50 112 56 129', 'M60 82 C66 94 70 112 64 129', 'M54 90 C46 100 44 116 50 126', 'M66 90 C74 100 76 116 70 126'].map((d) => `<path d="${d}" stroke="#8a5512" stroke-width=".8" fill="none" opacity=".5"/>`).join('') + luce(50, 100, 3.5, 8, 10) + radici(60, 130, 7, 10);
P.porro = () => sezione(100) + '<path d="M53 136 Q53 140 60 140 Q67 140 67 136 L66 60 L54 60 Z" fill="url(#pBi)"/><path d="M54 84 L66 84 L66 60 L54 60 Z" fill="url(#pSe)" opacity=".75"/>' +
  [[-46, 50, -16], [-26, 58, -10], [-8, 64, -3], [8, 64, 3], [26, 58, 10], [46, 50, 16]].map(([r, l, p]) => G(60, 64, r, 1, nastro(l, 5, p, 'url(#pFb)'))).join('') + ['M57 136 V104', 'M63 136 V104'].map((d) => `<path d="${d}" stroke="#cfd8c4" stroke-width=".7" opacity=".7"/>`).join('') + radici(60, 140, 7, 6);
P.scalogno = () => sezione(98) + [[40, -10], [60, 0], [80, 10]].map(([x, r]) => [[-10, 44, -5], [2, 52, 2], [12, 42, 6]].map(([rr, l, p]) => G(x, 100, r + rr, 1, nastro(l, 2.6, p, 'url(#pF)'))).join('') +
  G(x, 96, r, 1, '<path d="M0 0 C-5 6 -11 14 -10 26 C-9 34 -4 38 0 38 C4 38 9 34 10 26 C11 14 5 6 0 0 Z" fill="url(#pCi)"/><path d="M0 2 C-3 14 -3 26 -1 37 M0 2 C3 14 3 26 1 37" stroke="#7a3f1a" stroke-width=".8" fill="none" opacity=".45"/><path d="M-5 14 C-6 22 -5 28 -3 32" stroke="#fff" stroke-width="2" opacity=".3" fill="none" stroke-linecap="round"/>') + radici(x + r * .6, 134, 5, 7)).join('');

// cespi e rosette
P.lattuga = () => `${grad('xL1', 'radial', 'cx="50%" cy="45%" r="60%"', [[0, '#6fb24a'], [1, '#2f7a33']])}${grad('xL2', 'radial', 'cx="50%" cy="45%" r="60%"', [[0, '#9ed05f'], [1, '#4f9a3a']])}${grad('xL3', 'radial', 'cx="50%" cy="45%" r="60%"', [[0, '#d3ec8f'], [1, '#86c250']])}${grad('xL4', 'radial', 'cx="50%" cy="45%" r="60%"', [[0, '#f1f7b8'], [1, '#bfe07a']])}` + terra(60, 122, 50, 10) +
  `<path d="${ondulata(60, 96, 50, 30, 9, .07)}" fill="url(#xL1)"/>${raggi(60, 96, 50, 30, [-160, -130, -100, -80, -50, -20, 200, 230, 310, 340], '#cfe9a6')}
  <path d="${ondulata(60, 88, 40, 27, 8, .08, 1)}" fill="url(#xL2)"/>${raggi(60, 88, 40, 27, [-150, -115, -90, -60, -30, 215, 325])}
  <path d="${ondulata(60, 80, 29, 22, 7, .09, 2)}" fill="url(#xL3)"/>${raggi(60, 80, 29, 22, [-140, -100, -70, -35], '#f4fbd8')}
  <path d="${ondulata(60, 74, 17, 14, 6, .1, 3)}" fill="url(#xL4)"/><path d="M60 80 C56 74 57 68 60 64 C63 68 64 74 60 80 Z" fill="#fbfde0" opacity=".8"/>`;
P.radicchio = () => terra(60, 124, 46, 9) + `<path d="${ondulata(60, 100, 44, 26, 8, .07)}" fill="url(#pF)"/>${raggi(60, 100, 44, 26, [-160, -120, -60, -20, 200, 340], '#d9efc0')}
  <path d="${ondulata(60, 86, 32, 30, 7, .05, 1)}" fill="url(#pRa)"/>` +
  ['M60 112 C44 100 36 84 40 68', 'M60 112 C52 96 50 78 54 60', 'M60 112 C60 94 60 76 61 58', 'M60 112 C68 96 70 78 67 60', 'M60 112 C76 100 84 84 80 68'].map((d) => `<path d="${d}" stroke="#ffffff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".92"/>`).join('') +
  ['M46 84 l-6 -4', 'M50 74 l-5 -6', 'M72 74 l5 -6', 'M76 84 l6 -4', 'M56 70 l-3 -7', 'M66 70 l3 -7'].map((d) => `<path d="${d}" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>`).join('');
// foglie lunghe in piedi con la costa chiara (bietola, catalogna, sedano)
const costa = (lung, larg, fill, colCosta = '#ffffff', seghe = 0) => { let d = `M0 0 C${f(larg * .5)} ${f(-lung * .2)} ${f(larg)} ${f(-lung * .5)} ${f(larg * .8)} ${f(-lung * .8)} `;
  if (seghe) { d = 'M0 0 '; for (let i = 1; i <= seghe; i++) { const y = -lung * (i / (seghe + 1)); const w = larg * Math.sin((i / (seghe + 1)) * Math.PI) * 1.1 + 1.2; d += `L${f(w * .45)} ${f(y + lung * .03)} L${f(w)} ${f(y - lung * .02)} `; } d += `L0 ${-lung} `;
    for (let i = seghe; i >= 1; i--) { const y = -lung * (i / (seghe + 1)); const w = larg * Math.sin((i / (seghe + 1)) * Math.PI) * 1.1 + 1.2; d += `L${f(-w)} ${f(y - lung * .02)} L${f(-w * .45)} ${f(y + lung * .03)} `; } d += 'Z';
  } else d += `C${f(larg * .6)} ${f(-lung * .98)} ${f(-larg * .6)} ${f(-lung * .98)} ${f(-larg * .8)} ${f(-lung * .8)} C${f(-larg)} ${f(-lung * .5)} ${f(-larg * .5)} ${f(-lung * .2)} 0 0 Z`;
  return `<path d="${d}" fill="${fill}"/><path d="M0 2 L0 ${f(-lung * .9)}" stroke="${colCosta}" stroke-width="${f(Math.max(1.4, larg * .28))}" stroke-linecap="round" opacity=".95"/>${seghe ? '' : [.35, .55, .72].map((k) => `<path d="M0 ${f(-lung * k)} l${f(larg * .6)} ${f(-lung * .1)} M0 ${f(-lung * k)} l${f(-larg * .6)} ${f(-lung * .1)}" stroke="${colCosta}" stroke-width=".7" opacity=".6"/>`).join('')}`; };
P.bietola = () => terra(60, 136, 44, 9) + [[-44, 56, 12], [44, 56, 12], [-24, 72, 13], [24, 72, 13], [-8, 84, 13], [9, 80, 13]].map(([r, l, w]) => G(60, 132, r, 1, costa(l, w, 'url(#pF)'))).join('') +
  G(60, 132, 0, 1, costa(66, 12, 'url(#pFc)'));
P.catalogna = () => terra(60, 136, 42, 9) + [[-36, 70], [36, 70], [-22, 84], [22, 84], [-10, 96], [10, 96], [0, 104]].map(([r, l], i) => G(60, 134, r, 1, costa(l, 7, i % 2 ? 'url(#pFc)' : 'url(#pF)', '#f4f8ec', 7))).join('');
P.sedano = () => terra(60, 136, 40, 9) + [[-14, 84], [14, 84], [-7, 92], [7, 92], [0, 96]].map(([r, l]) => G(60, 134, r, 1, `<path d="M-4 0 L-3 ${-l * .62} L3 ${-l * .62} L4 0 Z" fill="url(#pSe)"/><path d="M-1.4 0 V${-l * .6} M1.4 0 V${-l * .6}" stroke="#7fae5e" stroke-width=".7" opacity=".7"/>` +
  G(0, -l * .6, 0, 1, stelo(`M0 0 V${-l * .3}`, 1.6, '#7fb35a') + [[-40, .06], [40, .1], [-30, .2], [30, .24], [0, .3]].map(([rr, k]) => G(0, -l * k, rr, 1, ovale(11, 5.5, 'url(#pFc)'))).join('')))).join('');
P.spinacio = () => terra(60, 130, 46, 9) + [[-78, 34], [78, 34], [-52, 40], [52, 40], [-26, 44], [26, 44], [0, 46]].map(([r, l], i) => G(60, 128, r, 1, `<path d="M0 0 L0 ${-l * .45}" stroke="#4f9a3a" stroke-width="2" stroke-linecap="round"/>` +
  G(0, -l * .4, 0, 1, `<path d="M0 0 C${f(l * .42)} 2 ${f(l * .4)} ${f(-l * .45)} 0 ${f(-l * .75)} C${f(-l * .4)} ${f(-l * .45)} ${f(-l * .42)} 2 0 0 Z" fill="${i % 2 ? 'url(#pFc)' : 'url(#pVs)'}"/><path d="M0 -1 L0 ${f(-l * .66)} M0 ${f(-l * .25)} l${f(l * .2)} ${f(-l * .12)} M0 ${f(-l * .25)} l${f(-l * .2)} ${f(-l * .12)} M0 ${f(-l * .45)} l${f(l * .14)} ${f(-l * .1)} M0 ${f(-l * .45)} l${f(-l * .14)} ${f(-l * .1)}" stroke="#d9efc0" stroke-width=".7" opacity=".55" fill="none"/>`))).join('');
P.rucola = () => terra(60, 130, 44, 9) + [[-70, 44], [70, 44], [-48, 52], [48, 52], [-24, 58], [24, 58], [0, 62]].map(([r, l], i) => G(60, 128, r, 1, `<path d="M0 0 L-1.4 ${f(-l * .2)} L-5 ${f(-l * .24)} L-1.6 ${f(-l * .3)} L-2 ${f(-l * .42)} L-6.5 ${f(-l * .48)} L-2.2 ${f(-l * .55)} C-9 ${f(-l * .62)} -7 ${f(-l * .95)} 0 ${-l} C7 ${f(-l * .95)} 9 ${f(-l * .62)} 2.2 ${f(-l * .55)} L6.5 ${f(-l * .48)} L2 ${f(-l * .42)} L1.6 ${f(-l * .3)} L5 ${f(-l * .24)} L1.4 ${f(-l * .2)} Z" fill="${i % 2 ? 'url(#pFc)' : 'url(#pF)'}"/><path d="M0 -2 L0 ${f(-l * .92)}" stroke="#e3f3c8" stroke-width=".8" opacity=".6"/>`)).join('');
P.ravanello = () => sezione(96) + [[36, -8, 15], [62, 0, 18], [88, 8, 14]].map(([x, r, rad]) => [[-32, 34], [30, 34], [-10, 44], [12, 42]].map(([rr, l], i) => G(x, 94, r + rr, 1, `<path d="M0 0 L0 ${f(-l * .3)}" stroke="#c0395a" stroke-width="1.6"/>` + G(0, -l * .25, 0, 1, ovale(l * .75, l * .22, i % 2 ? 'url(#pFc)' : 'url(#pF)')))).join('') +
  `<circle cx="${x}" cy="${96 + rad * .75}" r="${rad}" fill="url(#pRo)"/>${luce(x - rad * .35, 96 + rad * .45, rad * .2, rad * .32)}<path d="M${x - rad * .55} ${f(96 + rad * 1.55)} Q${x} ${f(96 + rad * 2.05)} ${x + rad * .55} ${f(96 + rad * 1.55)} Q${x} ${f(96 + rad * 1.75)} ${x - rad * .55} ${f(96 + rad * 1.55)} Z" fill="#fff" opacity=".85"/><path d="M${x} ${f(96 + rad * 1.78)} q1 5 -1 9" stroke="#f1e6d2" stroke-width="1.1" fill="none" stroke-linecap="round"/>`).join('');
P.carota = () => sezione(70) + [[-26, 1], [24, 1.02], [-9, 1.12], [9, 1.1], [-42, .85], [40, .85]].map(([r, s]) => G(60, 70, r, s, fronda(44))).join('') +
  '<path d="M46 74 C46 66 74 66 74 74 C74 94 68 122 60 140 C52 122 46 94 46 74 Z" fill="url(#pCa)"/><ellipse cx="60" cy="71" rx="13.5" ry="4.5" fill="#c25e0c"/><ellipse cx="60" cy="70.2" rx="6" ry="2" fill="#4f9f3f"/>' +
  [[82, 50, 64], [92, 57, 68], [102, 52, 62], [112, 58, 66], [122, 55, 62]].map(([y, a, b]) => `<path d="M${a} ${y} q${(b - a) / 2} 2.2 ${b - a} 0" stroke="#b5530a" stroke-width="1.1" fill="none" stroke-linecap="round" opacity=".75"/>`).join('') +
  '<path d="M51 78 C50 96 54 114 58 130" stroke="#ffd09a" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".55"/><path d="M60 140 q1 3 -1 5" stroke="#e8c9a0" stroke-width="1.2" fill="none" stroke-linecap="round"/>';
P.finocchio = () => terra(60, 136, 42, 9) + [[-30, .9, 40], [30, .9, 40], [-12, 1, 46], [12, 1, 46], [0, 1.05, 48]].map(([r, s, l]) => G(60, 96, r, s, stelo(`M0 0 V${-l * .5}`, 3.4, '#8fc06a') + G(0, -l * .45, 0, 1, fronda(l * .8, '#6fb24a', '#86c45e')))).join('') +
  '<path d="M60 132 C40 132 34 116 38 102 C41 92 50 88 60 88 C70 88 79 92 82 102 C86 116 80 132 60 132 Z" fill="url(#pB)"/>' +
  ['M44 100 C46 112 52 124 58 130', 'M76 100 C74 112 68 124 62 130', 'M52 92 C52 106 56 120 60 130', 'M68 92 C68 106 64 120 60 130'].map((d) => `<path d="${d}" stroke="#b7c9a0" stroke-width="1" fill="none" opacity=".8"/>`).join('') + '<path d="M44 104 C43 114 46 122 52 127" stroke="#fff" stroke-width="2.6" fill="none" opacity=".6" stroke-linecap="round"/>';
const foglioneCavolo = (lista, fill = 'url(#pFb)') => lista.map(([r, l, w, cx = 60, cy = 124]) => G(cx, cy, r, 1, `<path d="M0 0 C${f(w * 1.3)} ${f(-l * .1)} ${f(w * 1.5)} ${f(-l * .75)} 0 ${-l} C${f(-w * 1.5)} ${f(-l * .75)} ${f(-w * 1.3)} ${f(-l * .1)} 0 0 Z" fill="${fill}"/><path d="M0 0 L0 ${f(-l * .9)}" stroke="#eaf5e6" stroke-width="2" stroke-linecap="round" opacity=".8"/>${[.3, .5, .7].map((k) => `<path d="M0 ${f(-l * k)} q${f(w * .5)} ${f(-l * .05)} ${f(w * .9)} ${f(-l * .16)} M0 ${f(-l * k)} q${f(-w * .5)} ${f(-l * .05)} ${f(-w * .9)} ${f(-l * .16)}" stroke="#eaf5e6" stroke-width=".8" fill="none" opacity=".6"/>`).join('')}`)).join('');
P.cavolfiore = () => terra(60, 132, 48, 9) + foglioneCavolo([[-72, 52, 15], [72, 52, 15], [-46, 60, 16], [46, 60, 16], [-20, 64, 15], [20, 64, 15]]) +
  [[60, 92, 13], [46, 98, 11], [74, 98, 11], [52, 86, 10], [68, 86, 10], [60, 104, 12], [40, 106, 8], [80, 106, 8], [60, 80, 8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#pB)"/>`).join('') +
  [[54, 90], [64, 94], [48, 100], [72, 100], [58, 102], [66, 84], [56, 82]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#d9d2ba" opacity=".55"/>`).join('') + foglioneCavolo([[-58, 34, 12, 44, 128], [58, 34, 12, 76, 128]]);
P.broccolo = () => terra(60, 132, 48, 9) + foglioneCavolo([[-72, 52, 14], [72, 52, 14], [-46, 62, 15], [46, 62, 15], [-20, 66, 14], [20, 66, 14]]) +
  [[60, 112, 20, 26], [44, 112, 12, 16], [76, 112, 12, 16], [52, 100, 10, 14], [68, 100, 10, 14], [60, 92, 9, 14]].map(([x, y, w, h]) => `<path d="M${x - w} ${y} Q${x - w * .3} ${y - h * .7} ${x} ${y - h} Q${x + w * .3} ${y - h * .7} ${x + w} ${y} Z" fill="url(#pVf)"/>` +
    [.25, .5, .75].map((k) => `<path d="M${f(x - w * (1 - k))} ${f(y - h * k * .9)} q${f(w * (1 - k))} ${f(-3)} ${f(w * (1 - k) * 2)} 0" stroke="#4f8a2a" stroke-width=".8" fill="none" opacity=".5"/>`).join('')).join('') + foglioneCavolo([[-58, 32, 12, 42, 128], [58, 32, 12, 78, 128]]);
P.cavolo = () => terra(60, 130, 48, 9) + foglioneCavolo([[-78, 50, 16], [78, 50, 16], [-50, 56, 17], [50, 56, 17], [-22, 58, 16], [22, 58, 16]]) +
  `<circle cx="60" cy="96" r="27" fill="url(#pFb)"/><path d="M60 122 C44 112 38 96 44 78" stroke="#eaf5e6" stroke-width="1.6" fill="none" opacity=".75"/><path d="M60 122 C56 106 56 88 60 70" stroke="#eaf5e6" stroke-width="2" fill="none" opacity=".8"/><path d="M60 122 C76 112 82 96 76 78" stroke="#eaf5e6" stroke-width="1.6" fill="none" opacity=".75"/>
  <path d="M36 98 C40 80 52 70 66 70 C56 76 50 88 52 104 C48 110 40 108 36 98 Z" fill="#a9d4b6" opacity=".55"/><path d="M84 98 C82 84 76 76 68 72 C74 82 74 94 70 106 C76 108 82 104 84 98 Z" fill="#2f6f55" opacity=".3"/>${luce(48, 84, 5, 9)}`;
P.cime_di_rapa = () => terra(60, 136, 44, 9) + [[-40, 64], [40, 64], [-20, 78], [20, 78], [0, 86]].map(([r, l], i) => G(60, 134, r, 1, stelo(`M0 0 V${-l}`, 2.6, '#7fb35a') + G(0, -l * .3, r < 0 ? -50 : 50, 1, costa(24, 7, 'url(#pF)', '#d9efc0', 4)) + G(0, -l * .55, r < 0 ? 46 : -46, .9, costa(22, 6, 'url(#pFc)', '#d9efc0', 4)) +
  [[0, -l, 5], [-4, -l + 3, 3.6], [4, -l + 3, 3.6]].map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="#4f8a2a"/><circle cx="${x - 1}" cy="${y - 1}" r="${rr * .5}" fill="#86b84a" opacity=".8"/>`).join('') + (i % 2 ? '' : fiore(3, -l - 6, 2.6)))).join('');
P.mais = () => terra(60, 138, 40, 8) + '<path d="M57 136 L58 22 L62 22 L63 136 Z" fill="url(#pSe)"/>' + [112, 88, 64, 42].map((y) => `<path d="M57.5 ${y} h5" stroke="#6f9a4a" stroke-width="1"/>`).join('') +
  [[58, 118, -52, 50, -26], [62, 104, 52, 52, 28], [58, 86, -46, 50, -26], [62, 68, 46, 46, 26], [58, 50, -38, 40, -20], [62, 38, 34, 34, 16]].map(([x, y, r, l, p]) => G(x, y, r, 1, nastro(l, 4.6, p, 'url(#pF)'))).join('') +
  G(64, 94, 24, 1, '<path d="M0 0 C7 -8 8 -24 2 -32 C-5 -24 -6 -8 0 0 Z" fill="#8fc06a"/><path d="M1 -6 C5 -12 5 -22 2 -28 C-2 -22 -2 -12 1 -6 Z" fill="url(#pG)"/>' + [-10, -15, -20, -25].map((y) => `<path d="M-1.6 ${y} h5.4" stroke="#c99310" stroke-width=".7" opacity=".7"/>`).join('') + '<path d="M2 -32 q-2 -7 2 -12 M2 -32 q3 -6 7 -8 M2 -32 q0 -8 -4 -11" stroke="#c98a4a" stroke-width=".9" fill="none"/>') +
  [[-24, 20], [-10, 24], [0, 26], [10, 24], [24, 20]].map(([r, l]) => G(60, 24, r, 1, `<path d="M0 0 V${-l}" stroke="#c9b060" stroke-width="1.2" stroke-linecap="round"/>${[.3, .5, .7, .9].map((k) => `<ellipse cx="${k * 2 % 2 ? 1.6 : -1.6}" cy="${f(-l * k)}" rx="1.4" ry="2.4" fill="#d9c070"/>`).join('')}`)).join('');
P.basilico = () => terra(60, 136, 40, 9) + stelo('M60 134 V52', 3) + stelo('M60 112 C50 104 44 98 40 90', 2) + stelo('M60 112 C70 104 76 98 80 90', 2) +
  [[60, 120, -78, 15, 8], [60, 120, 78, 15, 8], [60, 100, -66, 18, 9, 1], [60, 100, 66, 18, 9, 1], [60, 80, -58, 18, 9], [60, 80, 58, 18, 9], [60, 62, -46, 16, 8, 1], [60, 62, 46, 16, 8, 1], [60, 52, -14, 13, 6.5, 1], [60, 52, 14, 13, 6.5, 1], [40, 92, -40, 15, 7.5], [40, 92, 20, 14, 7, 1], [80, 92, 40, 15, 7.5], [80, 92, -20, 14, 7, 1]].map(([x, y, r, l, w, c]) => G(x, y, r, 1, ovale(l, w, c ? 'url(#pFc)' : 'url(#pF)') + luce(-w * .3, -l * .55, w * .16, l * .16, 0))).join('');
P.prezzemolo = () => terra(60, 136, 40, 9) + [[-34, 62], [34, 62], [-18, 76], [18, 76], [-6, 86], [8, 84]].map(([r, l], i) => G(60, 134, r, 1, stelo(`M0 0 V${-l}`, 1.6, '#63a84c') +
  [[0, -l, 0], [0, -l * .72, -58], [0, -l * .72, 58]].map(([x, y, rr]) => G(x, y, rr, 1, [-40, 0, 40].map((a) => G(0, 0, a, 1, `<path d="M0 0 C5 -3 6 -9 3 -12 L1.5 -10 L0 -14 L-1.5 -10 L-3 -12 C-6 -9 -5 -3 0 0 Z" fill="${i % 2 ? 'url(#pFc)' : 'url(#pF)'}"/>`)).join(''))).join(''))).join('');
P.carciofo = () => terra(60, 136, 48, 9) + [[-70, 56], [70, 56], [-46, 66], [46, 66], [-24, 60], [24, 60]].map(([r, l]) => G(60, 132, r, 1, costa(l, 9, 'url(#pFb)', '#eef3e6', 6))).join('') + stelo('M60 132 V66', 4.4, '#7f9a78') +
  `<path d="M60 18 C44 26 38 44 42 58 C46 68 54 70 60 70 C66 70 74 68 78 58 C82 44 76 26 60 18 Z" fill="#6f9a6a"/>` +
  [[60, 64, 9, 0], [48, 60, 8, -14], [72, 60, 8, 14], [54, 50, 8, -8], [66, 50, 8, 8], [60, 40, 8, 0], [48, 44, 7, -18], [72, 44, 7, 18], [55, 32, 6.5, -8], [65, 32, 6.5, 8], [60, 24, 6, 0]].map(([x, y, r, rot], i) => G(x, y, rot, 1, `<path d="M${-r} 0 Q${-r} ${-r * 1.3} 0 ${-r * 1.7} Q${r} ${-r * 1.3} ${r} 0 Q0 ${r * .5} ${-r} 0 Z" fill="${i % 3 === 0 ? '#86a86e' : i % 3 === 1 ? '#7a9f74' : '#8d7aa8'}" stroke="#4f6f4a" stroke-width=".6"/><path d="M0 ${-r * 1.5} L0 ${-r * .3}" stroke="#fff" stroke-width=".7" opacity=".3"/>`)).join('');
P.fragola = () => terra(60, 132, 48, 9) + [[-62, 40], [62, 40], [-34, 50], [34, 50], [0, 54]].map(([r, l], i) => G(60, 128, r, 1, stelo(`M0 0 V${-l}`, 1.6, '#63a84c') + G(0, -l, 0, 1, [-70, 0, 70].map((a) => G(0, 0, a, 1, `<path d="M0 0 C9 -2 11 -14 0 -18 C-11 -14 -9 -2 0 0 Z" fill="${i % 2 ? 'url(#pFc)' : 'url(#pF)'}"/><path d="M0 -1 V-16 M0 -6 l5 -3 M0 -6 l-5 -3 M0 -11 l4 -3 M0 -11 l-4 -3" stroke="#d9efc0" stroke-width=".6" opacity=".6" fill="none"/>`)).join('')))).join('') +
  [[34, 116, 9, -10], [58, 122, 10, 4], [84, 116, 8.5, 12]].map(([x, y, r, rot]) => `<path d="M${x} ${y - r * 1.5} q${rot * .3} -6 ${60 - x > 0 ? 6 : -6} -10" stroke="#63a84c" stroke-width="1.3" fill="none"/>` + G(x, y, rot, 1, `<path d="M0 ${-r * 1.1} C${r * 1.2} ${-r * 1.2} ${r * 1.1} ${r * .2} 0 ${r * 1.2} C${-r * 1.1} ${r * .2} ${-r * 1.2} ${-r * 1.2} 0 ${-r * 1.1} Z" fill="url(#pR)"/>${luce(-r * .4, -r * .4, r * .2, r * .3)}${[[-.4, -.2], [.3, -.4], [0, .2], [.45, .1], [-.3, .5], [.15, .7], [-.55, .15]].map(([a, b]) => `<ellipse cx="${f(a * r)}" cy="${f(b * r)}" rx=".7" ry="1" fill="#ffe9a8"/>`).join('')}<path d="M0 ${-r * 1.05} l-5 -2 l3 3 l-5 1 l5 1 l2 2 l2 -2 l5 -1 l-5 -1 l3 -3 Z" fill="#3f8a35"/>`)).join('') +
  fiore(46, 88, 4.5, '#ffffff', '#f3c52c') + fiore(76, 92, 4, '#ffffff', '#f3c52c');
P.asparago = () => sezione(108) + G(96, 108, 6, 1.2, fronda(56, '#6fb24a', '#86c45e')) + G(20, 108, -6, 1, fronda(46, '#6fb24a', '#86c45e')) +
  [[38, 44, 0], [56, 64, -2], [74, 52, 2], [88, 30, 3]].map(([x, h, r]) => G(x, 112, r, 1, `<path d="M-4.2 26 L-4.2 ${-h + 8} Q-4.2 ${-h} 0 ${-h - 6} Q4.2 ${-h} 4.2 ${-h + 8} L4.2 26 Z" fill="url(#pSe)"/><path d="M-4.2 26 L-4.2 6 L4.2 6 L4.2 26 Z" fill="#f3eedc" opacity=".8"/>` +
    [.2, .42, .62].map((k, i) => `<path d="M${i % 2 ? 4 : -4} ${f(-h * k)} l${i % 2 ? -4 : 4} -5 l${i % 2 ? 3.6 : -3.6} -1 Z" fill="#6f9a4a"/>`).join('') + `<path d="M-3.4 ${-h + 7} Q0 ${-h - 7} 3.4 ${-h + 7} Q0 ${-h + 3} -3.4 ${-h + 7} Z" fill="#7a5a8a" opacity=".75"/><path d="M-2 ${-h + 16} V12" stroke="#fff" stroke-width="1.4" opacity=".3" stroke-linecap="round"/>`) + radici(x, 138, 3, 6)).join('');
P.olivo = () => terra(60, 138, 44, 8) + '<path d="M52 136 C54 118 50 106 54 92 C50 84 48 76 50 70 L58 78 L62 66 L66 80 L74 70 C74 80 70 88 66 94 C70 108 66 120 70 136 Z" fill="url(#pTr)"/><path d="M58 132 C60 118 56 106 60 94 M64 130 C64 118 62 108 64 98" stroke="#4f4238" stroke-width=".9" fill="none" opacity=".6"/>' +
  [[60, 50, 36, 26], [36, 60, 22, 18], [84, 60, 22, 18], [48, 34, 20, 16], [72, 34, 20, 16]].map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#pFg)"/>`).join('') +
  Array.from({ length: 70 }, (_, i) => { const caso = (n) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
    const [cx, cy, rx, ry] = [[60, 50, 36, 26], [36, 60, 22, 18], [84, 60, 22, 18], [48, 34, 20, 16], [72, 34, 20, 16]][i % 5];
    const a = caso(1) * Math.PI * 2; const rr = Math.sqrt(caso(2)) * .92; return G(cx + Math.cos(a) * rx * rr, cy + Math.sin(a) * ry * rr, caso(3) * 360, 1, `<path d="M0 0 C2.2 -3 2 -8 0 -11 C-2 -8 -2.2 -3 0 0 Z" fill="${['#5f8a5a', '#7fa474', '#dfe9d4', '#4f7a50'][i % 4]}"/>`); }).join('') +
  [[40, 64], [52, 72], [70, 70], [84, 58], [62, 44], [46, 46], [76, 42]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="3.4" fill="${i % 3 ? '#4a6b2a' : '#2b2233'}"/><ellipse cx="${x - .8}" cy="${y - 1}" rx=".7" ry="1.1" fill="#fff" opacity=".4"/>`).join('');
P.aromatiche = () => terra(60, 136, 50, 9) +
  // rosmarino a sinistra
  [[-14, 70], [0, 82], [14, 68]].map(([r, l]) => G(30, 134, r, 1, stelo(`M0 0 V${-l}`, 2, '#6a5a42') + Array.from({ length: 12 }, (_, i) => { const y = -l * (.16 + i * .07); return `<path d="M0 ${f(y)} l-6 -5 M0 ${f(y)} l6 -5" stroke="${i % 2 ? '#3f7a4a' : '#5f9a66'}" stroke-width="1.5" stroke-linecap="round"/>`; }).join('') + fiore(0, -l - 2, 2.4, '#9db4f0', '#ffffff'))).join('') +
  // salvia al centro
  [[-40, 40], [40, 40], [-16, 52], [16, 52], [0, 58]].map(([r, l]) => G(62, 134, r, 1, stelo(`M0 0 V${-l * .5}`, 1.8, '#8fa882') + G(0, -l * .45, 0, 1, ovale(l * .6, l * .17, 'url(#pFg)', '#5f7a5a')))).join('') +
  // lavanda a destra
  [[-12, 74], [2, 86], [14, 72]].map(([r, l]) => G(92, 134, r, 1, stelo(`M0 0 V${-l}`, 1.4, '#7fa070') + [-40, 40].map((a) => G(0, -l * .2, a, 1, nastro(16, 1.6, 0, 'url(#pFg)'))).join('') + Array.from({ length: 6 }, (_, i) => `<ellipse cx="${i % 2 ? 1.8 : -1.8}" cy="${f(-l + i * 3.6)}" rx="2.4" ry="2" fill="${i % 2 ? '#8a6fd0' : '#a58be6'}"/>`).join(''))).join('');
P.sovescio = () => terra(60, 136, 52, 9) +
  // avena dietro
  [[22, -6, 96], [100, 6, 100], [64, 2, 108]].map(([x, r, l]) => G(x, 134, r, 1, stelo(`M0 0 V${-l}`, 1.4, '#9ab86a') + G(0, -l * .3, -30, 1, nastro(34, 1.8, -10, 'url(#pFc)')) + G(0, -l * .5, 28, 1, nastro(30, 1.6, 10, 'url(#pFc)')) +
    [[-6, 0], [6, 2], [-9, 8], [9, 10], [-5, 16], [5, 18], [0, -4]].map(([dx, dy]) => `<path d="M0 ${f(-l + dy)} q${dx * .5} -2 ${dx} 3" stroke="#b7a86a" stroke-width=".8" fill="none"/><ellipse cx="${dx}" cy="${f(-l + dy + 5)}" rx="1.5" ry="3" fill="#d9c98a"/>`).join(''))).join('') +
  // favino al centro
  [[42, -4, 78], [78, 4, 74]].map(([x, r, l]) => G(x, 134, r, 1, stelo(`M0 0 V${-l}`, 3, '#6fa05a') + [.25, .45, .65, .85].map((k, i) => G(0, -l * k, i % 2 ? 56 : -56, 1, `${G(0, -2, -46, 1, ovale(10, 4.2, 'url(#pFb)'))}${G(0, -2, 46, 1, ovale(10, 4.2, 'url(#pFb)'))}${G(0, -8, 0, 1, ovale(11, 4.6, 'url(#pFb)'))}`)).join('') +
    [.55, .75, .95].map((k, i) => fioreFava(i % 2 ? -3.5 : 3.5, -l * k, i % 2 ? -55 : 55, .8)).join(''))).join('') +
  // veccia davanti, con i fiori viola
  [[58, -10, 56], [88, 12, 50], [30, -14, 48]].map(([x, r, l]) => G(x, 134, r, 1, stelo(`M0 0 Q4 ${-l * .5} 0 ${-l}`, 1.3, '#63a84c') + [.3, .5, .7].map((k, i) => G(2, -l * k, i % 2 ? 60 : -60, 1, '<path d="M0 0 V-13" stroke="#63a84c" stroke-width=".9"/>' + [3, 6, 9, 12].map((y) => `<ellipse cx="-2.6" cy="${-y}" rx="2.6" ry="1.1" fill="#6fb24a" transform="rotate(-24 -2.6 ${-y})"/><ellipse cx="2.6" cy="${-y}" rx="2.6" ry="1.1" fill="#86c45e" transform="rotate(24 2.6 ${-y})"/>`).join(''))).join('') +
    [0, 4, 8].map((d) => `<ellipse cx="${d % 8 ? 2 : -2}" cy="${f(-l + d)}" rx="2.2" ry="3" fill="${d === 4 ? '#a06fd6' : '#7d4fc0'}"/>`).join('') + viticcio(0, -l, -30, .8))).join('');

// Piante basse: da dove parte il disegno (il vuoto sopra si taglia)
const CIMA = { lattuga: 52, radicchio: 50, spinacio: 64, rucola: 58, cavolo: 56, cavolfiore: 50, broccolo: 54, fragola: 56, bietola: 46, ravanello: 40, finocchio: 24, patata: 12, zucchina: 14, melone: 26, anguria: 22, zucca: 18,
  aglio: 18, cipolla: 12, porro: 6, scalogno: 44, catalogna: 24, sedano: 32, cime_di_rapa: 36, basilico: 34, prezzemolo: 40, asparago: 26, olivo: 12, aromatiche: 38, carota: 16, sovescio: 14, carciofo: 8 };
/** Il disegno grande della pianta. classe: la classe CSS da dare all'svg. intera: tiene tutta l'altezza (per le griglie, così le piante poggiano tutte alla stessa riga). */
export function pianta(specie, classe = 'img-pianta', intera = false) {
  const d = P[specie]; if (!d) return '';
  const su = intera ? 0 : CIMA[specie] || 0;
  return `<svg viewBox="0 ${su} 120 ${150 - su}" class="${classe}" preserveAspectRatio="xMidYMax meet" role="img" aria-hidden="true">${DEFS}${d()}</svg>`;
}
export const haPianta = (specie) => !!P[specie];
export const PIANTE = Object.keys(P);
