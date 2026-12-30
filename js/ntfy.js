// Controllo delle notifiche: dopo una notifica di prova chiede al servizio ntfy se il messaggio gli è arrivato.
// Serve a capire dove si ferma: se al servizio è arrivato, il problema è sul telefono (app ntfy o permessi).

// true = arrivato al servizio · false = non arrivato · null = non si riesce a controllare
export async function arrivata(canale, secondi = 90) {
  if (!canale) return null;
  try {
    const r = await fetch(`https://ntfy.sh/${encodeURIComponent(canale)}/json?poll=1&since=${secondi}s`, { cache: 'no-store' });
    if (!r.ok) return null;
    const righe = (await r.text()).split('\n').filter(Boolean);
    return righe.some((x) => { try { return JSON.parse(x).event === 'message'; } catch { return false; } });
  } catch { return null; }
}

// Il nome del canale va bene per ntfy? Solo lettere, numeri, trattino e trattino basso, al massimo 64 caratteri.
export const canaleValido = (canale) => /^[-_A-Za-z0-9]{1,64}$/.test(String(canale || ''));
