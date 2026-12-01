// =====================================================================
//  CONFIGURAZIONE — l'unico file da modificare per collegare il sito
//  (vedi la guida, passo 3)
// =====================================================================
export const CONFIG = {
  // Supabase > Project Settings > API Keys / Data API
  supabaseUrl: 'https://dpmjnvqvjcxinvymmfxx.supabase.co',
  supabaseKey: 'sb_publishable_ZGTZn-yPpbouRxdykvc3bQ_GorA2oBp', // la "Publishable key" (sicura da mettere nel sito)

  // Coordinate del terreno per il meteo (centro dei lotti)
  latitudine: 41.6246,
  longitudine: 12.4764,

  // Distanza standard tra i fori dell'ala gocciolante, in cm (ognuno può cambiarla nel suo lotto)
  passoCm: 50,

  // Altezza stimata degli alberi del vicino lungo il muro, in metri (serve per l'ombra nella simulazione del sole)
  altezzaAlberiM: 8,

  nomeSito: 'Orto Torvaianica',
  emailContatto: 'simonecasagrande86@gmail.com', // compare nell'informativa privacy
};
