// Il terreno in 3D, con il sole che si muove nel cielo secondo la posizione e l'orientamento veri del terreno.
// Niente librerie: un piccolo motore di disegno su <canvas>.
// Coordinate locali del terreno, in metri: a = dal muro verso la rete (0–31), l = dal cancello verso il fondo (0–93), z = altezza.
import * as Sole from './sole.js';

const LARGO = 31; const LUNGO = 93;
const rad = (g) => g * Math.PI / 180;

export function creaScena(canvas, opzioni) {
  // opzioni: { lat, lon, rotazione (gradi da nord del lato lungo, dal cancello verso il fondo), altezzaAlberi }
  const st = { yaw: rad(-18), pitch: rad(40), zoom: 1, centro: [LARGO / 2, LUNGO / 2], iso: '', minuti: 720, lotti: [], righe: [], lottoMio: null, vento: null, ...opzioni };
  const ctx = canvas.getContext('2d');
  const rot = rad(st.rotazione);
  // basi del terreno nel mondo (est, nord): lungo = verso il fondo, largo = verso la rete (90° più a destra)
  const eL = [Math.sin(rot), Math.cos(rot)]; const eA = [Math.sin(rot + Math.PI / 2), Math.cos(rot + Math.PI / 2)];

  let W = 0; let H = 0; let scala = 1;
  const misura = () => { const r = canvas.getBoundingClientRect(); const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    W = Math.max(280, r.width); H = Math.max(240, r.height); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };

  // punto locale (a, l, z) → schermo
  const proietta = (a, l, z = 0) => {
    const x0 = a - st.centro[0]; const y0 = l - st.centro[1];
    const X = x0 * eA[0] + y0 * eL[0]; const Y = x0 * eA[1] + y0 * eL[1]; // est, nord
    const c = Math.cos(st.yaw); const s = Math.sin(st.yaw);
    const xr = X * c - Y * s; const yr = X * s + Y * c; // ruoto attorno alla verticale
    const sp = Math.sin(st.pitch); const cp = Math.cos(st.pitch);
    return [W / 2 + xr * scala, H * 0.56 - (yr * sp + z * cp) * scala, yr * cp - z * sp]; // x, y, profondità (grande = lontano)
  };
  // direzione nel mondo (est, nord, su) → schermo (per il sole sulla cupola)
  const proiettaDir = (dx, dy, dz, R) => { const c = Math.cos(st.yaw); const s = Math.sin(st.yaw); const xr = dx * c - dy * s; const yr = dx * s + dy * c;
    const sp = Math.sin(st.pitch); const cp = Math.cos(st.pitch); const Rp = Math.min(W, H) * R; return [W / 2 + xr * Rp, H * 0.56 - (yr * sp + dz * cp) * Rp, yr * cp - dz * sp]; }; // R = frazione del lato corto: il sole resta sempre nel riquadro

  const mix = (c1, c2, t) => { const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const a1 = h(c1); const a2 = h(c2); t = Math.max(0, Math.min(1, t));
    return '#' + a1.map((v, i) => Math.round(v + (a2[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const poligono = (pts, colore, bordo) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
    if (colore) { ctx.fillStyle = colore; ctx.fill(); } if (bordo) { ctx.strokeStyle = bordo; ctx.lineWidth = 1; ctx.stroke(); } };
  const scafo = (pts) => { // contorno convesso
    const p = pts.slice().sort((u, v) => u[0] - v[0] || u[1] - v[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const giu = []; for (const q of p) { while (giu.length >= 2 && cr(giu[giu.length - 2], giu[giu.length - 1], q) <= 0) giu.pop(); giu.push(q); }
    const su = []; for (const q of p.slice().reverse()) { while (su.length >= 2 && cr(su[su.length - 2], su[su.length - 1], q) <= 0) su.pop(); su.push(q); }
    return giu.slice(0, -1).concat(su.slice(0, -1)); };

  function scatole() {
    const b = [];
    b.push({ a0: -0.35, a1: 0, l0: 0, l1: LUNGO, h: 2, col: '#b9a48a', tipo: 'muro' });
    b.push({ a0: 0.9, a1: 7.1, l0: 13, l1: 21, h: 3, col: '#c0623a', tipo: 'casetta' });
    for (let k = 0; k < 16; k++) { const l = 4 + k * 5.7; const r = 1.7 + (k % 3) * 0.25; b.push({ a0: -2.8 - r, a1: -2.8 + r, l0: l - r, l1: l + r, h: st.altezzaAlberi || 8, tipo: 'albero', r }); }
    for (const r of st.righe) for (const t of r.tratti) b.push({ a0: r.a - 0.22, a1: r.a + 0.22, l0: Math.min(t.l0, t.l1), l1: Math.max(t.l0, t.l1), h: Math.max(0.12, t.h), col: t.colore, tipo: 'coltura' });
    return b;
  }

  function disegna() {
    misura();
    const lat = st.lat; const lon = st.lon;
    const { az, alt } = Sole.posizioneSole(st.iso, st.minuti, lat, lon);
    const luce = Math.max(0, Math.min(1, (alt + 4) / 14));
    // scala: tutto il terreno oppure zoom sul lotto
    // con tutto il terreno: la scala che lo fa stare nel riquadro, qualunque sia la vista
    scala = 1; const ang = [[-6, -8, 0], [LARGO + 6, -8, 0], [LARGO + 6, LUNGO + 6, 0], [-6, LUNGO + 6, 0], [-6, LUNGO, 8]].map(([a, l, z]) => proietta(a, l, z));
    const lx = Math.max(...ang.map((q) => q[0])) - Math.min(...ang.map((q) => q[0])); const ly = Math.max(...ang.map((q) => q[1])) - Math.min(...ang.map((q) => q[1]));
    scala = Math.min((W * 0.94) / lx, (H * 0.9) / ly) * st.zoom;

    // --- cielo
    let alto; let basso;
    if (alt <= -8) { alto = '#0a1633'; basso = '#1b2a55'; }
    else if (alt <= 0) { const t = (alt + 8) / 8; alto = mix('#0a1633', '#3b4f8f', t); basso = mix('#1b2a55', '#f2925a', t); }
    else if (alt <= 12) { const t = alt / 12; alto = mix('#3b4f8f', '#3f9be6', t); basso = mix('#f2925a', '#d6ecfb', t); }
    else { alto = '#3f9be6'; basso = '#d6ecfb'; }
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, alto); g.addColorStop(1, basso); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (alt < -4) { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 40; i++) { const x = (i * 97.3) % W; const y = (i * 53.7) % (H * 0.5); ctx.fillRect(x, y, i % 3 ? 1 : 1.6, i % 3 ? 1 : 1.6); } }

    // direzione del sole: mondo (est, nord, su) e locale (largo, lungo)
    const sE = Math.sin(rad(az)) * Math.cos(rad(alt)); const sN = Math.cos(rad(az)) * Math.cos(rad(alt)); const sZ = Math.sin(rad(alt));
    const sA = sE * eA[0] + sN * eA[1]; const sL = sE * eL[0] + sN * eL[1];
    const R = 0.44;

    // --- percorso del sole nel cielo (dietro al terreno se è lontano)
    const at = Sole.albaTramonto(st.iso, lat, lon);
    const puntoSole = (m) => { const p = Sole.posizioneSole(st.iso, m, lat, lon); return proiettaDir(Math.sin(rad(p.az)) * Math.cos(rad(p.alt)), Math.cos(rad(p.az)) * Math.cos(rad(p.alt)), Math.sin(rad(p.alt)), R); };
    const disegnaArco = (davanti) => { ctx.setLineDash([2, 5]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,216,74,.95)'; ctx.beginPath(); let aperto = false;
      for (let m = at.alba; m <= at.tramonto; m += 8) { const p = puntoSole(m); if ((p[2] < 0) === davanti) { if (!aperto) { ctx.moveTo(p[0], p[1]); aperto = true; } else ctx.lineTo(p[0], p[1]); } else aperto = false; }
      ctx.stroke(); ctx.setLineDash([]);
      ctx.font = '700 10px system-ui, sans-serif'; ctx.textAlign = 'center';
      for (let h = Math.ceil(at.alba / 60); h * 60 <= at.tramonto; h++) { if (h % 2) continue; const p = puntoSole(h * 60); if ((p[2] < 0) !== davanti) continue;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p[0], p[1], 2.2, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2.5; ctx.strokeText(String(h), p[0], p[1] - 6); ctx.fillText(String(h), p[0], p[1] - 6); } };
    const pS = proiettaDir(sE, sN, sZ, R);
    const soleDisco = () => { if (alt <= -1) return; const gr = ctx.createRadialGradient(pS[0], pS[1], 2, pS[0], pS[1], 30); gr.addColorStop(0, 'rgba(255,246,200,.95)'); gr.addColorStop(0.4, 'rgba(255,210,74,.55)'); gr.addColorStop(1, 'rgba(255,210,74,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(pS[0], pS[1], 30, 0, 7); ctx.fill(); ctx.fillStyle = alt < 8 ? '#ffb347' : '#ffe066'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pS[0], pS[1], 10, 0, 7); ctx.fill(); ctx.stroke(); };
    disegnaArco(false); if (pS[2] >= 0) soleDisco();

    // --- prato attorno e terreno
    const piano = (a0, l0, a1, l1) => [proietta(a0, l0), proietta(a1, l0), proietta(a1, l1), proietta(a0, l1)];
    poligono(piano(-14, -12, LARGO + 12, LUNGO + 12), mix('#1c3320', '#7fb069', luce));
    poligono(piano(0, 0, LARGO, LUNGO), mix('#3a2f22', '#dcc09a', luce), 'rgba(0,0,0,.25)');
    poligono(piano(25.6, 0.6, 30.4, LUNGO - 0.6), mix('#34322e', '#cfcabd', luce)); // vialetto
    poligono(piano(9, 2, 24, 13), mix('#33302a', '#c9c2b3', luce)); // parcheggio
    for (const lt of st.lotti) {
      const mio = st.lottoMio && lt.id === st.lottoMio;
      poligono(piano(5, lt.l0 + 0.15, 15, lt.l1 - 0.15), mix('#1f3323', lt.libero ? '#cfe6cc' : '#b5d8b1', luce));
      poligono(piano(15, lt.l0 + 0.15, 25, lt.l1 - 0.15), mix('#3a3122', lt.libero ? '#f9e9c6' : '#f2d8a0', luce));
      poligono(piano(5, lt.l0 + 0.15, 25, lt.l1 - 0.15), null, mio ? '#e08a00' : 'rgba(47,125,50,.9)');
      if (mio) { ctx.lineWidth = 2.5; ctx.strokeStyle = '#e08a00'; ctx.stroke(); }
    }

    // --- ombre a terra
    const tutte = scatole();
    if (alt > 1.2) {
      const k = 1 / Math.tan(rad(alt)); const n = Math.hypot(sA, sL) || 1; const dA = -sA / n; const dL = -sL / n;
      ctx.save(); ctx.beginPath(); piano(-14, -12, LARGO + 12, LUNGO + 12).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.clip();
      for (const b of tutte) { if (b.h < 0.3) continue; const lung = Math.min(140, b.h * k);
        const base = [[b.a0, b.l0], [b.a1, b.l0], [b.a1, b.l1], [b.a0, b.l1]];
        const pts = scafo([...base, ...base.map(([a, l]) => [a + dA * lung, l + dL * lung])]).map(([a, l]) => proietta(a, l));
        poligono(pts, `rgba(12,20,36,${b.tipo === 'albero' ? 0.2 : 0.28})`); }
      ctx.restore();
    }

    // --- scritte a terra
    ctx.textAlign = 'center'; ctx.font = '600 11px system-ui, sans-serif';
    const scritta = (t, a, l, col = 'rgba(40,40,40,.85)', f = '600 11px system-ui, sans-serif') => { const p = proietta(a, l); ctx.font = f; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.strokeText(t, p[0], p[1]); ctx.fillStyle = col; ctx.fillText(t, p[0], p[1]); };
    if (luce > 0.2) { for (const lt of st.lotti) if (!(st.lottoMio === lt.id && st.righe.length)) scritta(scala < 7 ? lt.nome.replace(/^Lotto\s*/, '') : lt.nome, 15, (lt.l0 + lt.l1) / 2, '#1b4d1f', '700 11px system-ui, sans-serif');
      scritta('cancello', 8, -3); scritta('fondo', 15, LUNGO + 5); scritta('rete', LARGO + 4, 46); scritta('muro e alberi', -9, 46); }

    // --- oggetti, dal più lontano al più vicino
    const ombra = (col, n) => { // luce sulla faccia: n = normale locale [a, l, z]
      const d = alt > 0 ? Math.max(0, n[0] * sA + n[1] * sL + n[2] * sZ) : 0; return mix(mix('#101418', col, 0.35 + 0.25 * luce), col, 0.25 + 0.75 * d * luce + 0.1 * luce); };
    const facce = [];
    for (const b of tutte) {
      if (b.tipo === 'albero') { const c0 = proietta((b.a0 + b.a1) / 2, (b.l0 + b.l1) / 2, 0); const c1 = proietta((b.a0 + b.a1) / 2, (b.l0 + b.l1) / 2, b.h * 0.62); facce.push({ d: c1[2], albero: true, c0, c1, r: b.r * 1.5 * scala }); continue; }
      const P = (a, l, z) => proietta(a, l, z);
      const f = [
        { n: [0, 0, 1], p: [P(b.a0, b.l0, b.h), P(b.a1, b.l0, b.h), P(b.a1, b.l1, b.h), P(b.a0, b.l1, b.h)] },
        { n: [-1, 0, 0], p: [P(b.a0, b.l0, 0), P(b.a0, b.l1, 0), P(b.a0, b.l1, b.h), P(b.a0, b.l0, b.h)] },
        { n: [1, 0, 0], p: [P(b.a1, b.l0, 0), P(b.a1, b.l1, 0), P(b.a1, b.l1, b.h), P(b.a1, b.l0, b.h)] },
        { n: [0, -1, 0], p: [P(b.a0, b.l0, 0), P(b.a1, b.l0, 0), P(b.a1, b.l0, b.h), P(b.a0, b.l0, b.h)] },
        { n: [0, 1, 0], p: [P(b.a0, b.l1, 0), P(b.a1, b.l1, 0), P(b.a1, b.l1, b.h), P(b.a0, b.l1, b.h)] },
      ];
      for (const x of f) facce.push({ d: x.p.reduce((t, q) => t + q[2], 0) / 4 - (x.n[2] ? 0.01 : 0), p: x.p, col: ombra(b.col, x.n) });
    }
    facce.sort((u, v) => v.d - u.d);
    for (const f of facce) {
      if (f.albero) { ctx.strokeStyle = mix('#1a1410', '#6b4a2b', luce); ctx.lineWidth = Math.max(1.5, 0.35 * scala); ctx.beginPath(); ctx.moveTo(f.c0[0], f.c0[1]); ctx.lineTo(f.c1[0], f.c1[1]); ctx.stroke();
        ctx.fillStyle = mix('#0e2012', '#2f7d32', luce); ctx.beginPath(); ctx.arc(f.c1[0], f.c1[1], f.r, 0, 7); ctx.fill();
        ctx.fillStyle = mix('#12281a', '#4c9a4f', luce); ctx.beginPath(); ctx.arc(f.c1[0] - f.r * 0.25, f.c1[1] - f.r * 0.3, f.r * 0.6, 0, 7); ctx.fill(); continue; }
      poligono(f.p, f.col, 'rgba(0,0,0,.12)');
    }

    // --- rosa dei venti: freccia del nord a terra, vicino al cancello
    const centroN = [LARGO + 8, -4]; const lungN = 7;
    const nA = eA[1]; const nL = eL[1]; // nord espresso in (largo, lungo)
    const p0 = proietta(centroN[0], centroN[1]); const p1 = proietta(centroN[0] + nA * lungN, centroN[1] + nL * lungN);
    ctx.strokeStyle = '#c62828'; ctx.fillStyle = '#c62828'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
    ctx.beginPath(); ctx.arc(p1[0], p1[1], 4, 0, 7); ctx.fill(); ctx.font = '800 12px system-ui, sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.strokeText('N', p1[0], p1[1] - 8); ctx.fillText('N', p1[0], p1[1] - 8);

    // --- vento: una freccia che attraversa il terreno
    if (st.vento && st.vento.dir != null) { const d = rad(st.vento.dir + 180); const vE = Math.sin(d); const vN = Math.cos(d); const vA = vE * eA[0] + vN * eA[1]; const vL = vE * eL[0] + vN * eL[1];
      const c = [LARGO / 2, LUNGO * 0.36]; const m = 9; const q0 = proietta(c[0] - vA * m, c[1] - vL * m, 6); const q1 = proietta(c[0] + vA * m, c[1] + vL * m, 6);
      ctx.strokeStyle = 'rgba(30,110,200,.9)'; ctx.fillStyle = 'rgba(30,110,200,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); ctx.stroke();
      const ang = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]); ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q1[0] - 10 * Math.cos(ang - 0.4), q1[1] - 10 * Math.sin(ang - 0.4)); ctx.lineTo(q1[0] - 10 * Math.cos(ang + 0.4), q1[1] - 10 * Math.sin(ang + 0.4)); ctx.closePath(); ctx.fill();
      ctx.font = '700 11px system-ui, sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.85)'; const tx = `vento ${Math.round(st.vento.v)} km/h`; ctx.strokeText(tx, (q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2 - 8); ctx.fillText(tx, (q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2 - 8); }

    // --- sole e arco davanti al terreno
    disegnaArco(true); if (pS[2] < 0) soleDisco();
    // raggio dal sole al centro del terreno
    if (alt > 1.2) { const c = proietta(st.centro[0], st.centro[1]); ctx.setLineDash([4, 5]); ctx.strokeStyle = 'rgba(255,216,74,.75)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(pS[0], pS[1]); ctx.lineTo(c[0], c[1]); ctx.stroke(); ctx.setLineDash([]); }
    if (alt <= 0) { ctx.fillStyle = 'rgba(8,14,34,.25)'; ctx.fillRect(0, 0, W, H); }
    // punti cardinali sull'orizzonte
    ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    for (const [t, a2] of [['N', 0], ['E', 90], ['S', 180], ['O', 270]]) { const p = proiettaDir(Math.sin(rad(a2)), Math.cos(rad(a2)), 0, R + 0.035); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.strokeText(t, p[0], p[1]); ctx.fillStyle = '#fff'; ctx.fillText(t, p[0], p[1]); }
  }

  // --- trascinare per girare la vista
  let presa = null;
  canvas.addEventListener('pointerdown', (e) => { presa = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!presa) return; st.yaw = presa.yaw + (e.clientX - presa.x) * 0.008; st.pitch = Math.max(rad(12), Math.min(rad(89), presa.pitch + (e.clientY - presa.y) * 0.006)); disegna(); });
  const lascia = () => { presa = null; }; canvas.addEventListener('pointerup', lascia); canvas.addEventListener('pointercancel', lascia);

  return {
    aggiorna(nuovo) { Object.assign(st, nuovo); disegna(); },
    vista(nome, lotto) {
      if (nome === 'alto') { st.yaw = rot; st.pitch = rad(89); }
      else if (nome === 'cancello') { st.yaw = rot; st.pitch = rad(30); } // dal cancello guardando verso il fondo
      else if (nome === 'sud') { st.yaw = 0; st.pitch = rad(32); } // da sud guardando a nord
      else { st.yaw = rad(-18); st.pitch = rad(40); }
      if (lotto) { st.centro = [15, (lotto.l0 + lotto.l1) / 2]; st.zoom = 3.4; } else { st.centro = [LARGO / 2, LUNGO / 2]; st.zoom = 1; }
      disegna();
    },
    zoom(lotto) { if (lotto) { st.centro = [15, (lotto.l0 + lotto.l1) / 2]; st.zoom = 3.4; } else { st.centro = [LARGO / 2, LUNGO / 2]; st.zoom = 1; } disegna(); },
    stato: st,
  };
}
