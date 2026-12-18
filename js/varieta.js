// Tipi e varietà: per ogni coltura, i gruppi che si coltivano in modo diverso.
// dist = distanza sulla fila in cm (se cambia rispetto a quella generale); esempi = nomi che si trovano in vivaio.

import { catalogoDi } from './catalogo.js';

export const VARIETA = {
  pomodoro: [
    { id: 'grosso', acqua: 'alta', acquaNota: 'Tanta e soprattutto costante: gli sbalzi spaccano i frutti e provocano il culo nero.', nome: 'A frutto grosso (insalataro)', esempi: ['Cuore di bue', 'Costoluto', 'Marmande', 'Pantano romanesco'], dist: 60,
      cambia: ['Pianta alta, a crescita continua: serve un sostegno robusto (filare o capanna) alto 1,8–2 m.', 'Si alleva a un solo fusto, togliendo tutte le femminelle: i frutti pesano anche mezzo chilo.',
        'Sostieni i grappoli con un legaccio a parte, altrimenti piegano il ramo.', 'È il tipo più soggetto a spaccature e marciume apicale: acqua molto regolare.', 'Lascia 4–5 grappoli e cima a fine agosto.'] },
    { id: 'allungato', acqua: 'alta', acquaNota: 'Regolare, senza mai far asciugare il terreno: è il tipo più soggetto al culo nero.', nome: 'Allungato da salsa (alto)', esempi: ['San Marzano', 'Roma VF', 'Corbarino'], dist: 50,
      cambia: ['Pianta alta: sostegno e sfemminellatura come per i frutti grossi.', 'Si può tenere a due fusti.', 'È il più sensibile al "culo nero": goccia regolare e pacciamatura sono indispensabili.', 'I frutti maturano a scalare lungo il grappolo.'] },
    { id: 'ciliegino', acqua: 'bassa', acquaNota: 'Meno acqua degli altri: con poca è più dolce, con troppa si spacca. Riduci quando i grappoli colorano.', nome: 'Ciliegino e datterino', esempi: ['Ciliegino', 'Datterino', 'Pachino', 'Piccadilly'], dist: 50,
      cambia: ['Pianta molto vigorosa e alta: sostegno alto 2 m.', 'Rende bene a due fusti (lascia la femminella sotto il primo grappolo); anche tre, se c\'è spazio.',
        'Sfemminellatura comunque ogni settimana, altrimenti diventa un cespuglio.', 'Più rustico e precoce degli altri; si spacca dopo le piogge, raccogli prima.', 'Produce fino all\'autunno.'] },
    { id: 'determinato', acqua: 'media', acquaNota: 'Regolare finché i frutti ingrossano, poi riduci: matura meglio e tutto insieme.', senza: ['Sfemminellare', 'legatura'], nome: 'A cespuglio (determinato)', esempi: ['Da industria', 'Rio Grande', 'Tondo da conserva', 'Principe Borghese'], dist: 40, togli: ['femminelle', 'tutore', 'legatura'],
      cambia: ['Resta bassa (60–100 cm) e smette di crescere da sola.', 'Non si sfemminella e non si cima: toglieresti i fiori.', 'Basta un recinto di canne e spago, o niente sostegno con paglia sotto i frutti.',
        'Matura quasi tutto insieme in 2–3 settimane: ideale per fare la conserva.', 'Togli solo le foglie che toccano terra.'] },
  ],
  peperone: [
    { id: 'quadrato', acqua: 'alta', acquaNota: 'Frutti grossi e polposi: acqua frequente, mai sete.', nome: 'Quadrato e a campana', esempi: ['Quadrato d\'Asti', 'California Wonder', 'Giallo di Cuneo'], dist: 50,
      cambia: ['Frutti grossi e pesanti: recinto di canne e spago, i rami si spezzano.', 'Togli il primo fiore alla biforcazione.', 'Per averli rossi o gialli aspetta 2–3 settimane dopo la piena grandezza.', 'È il tipo che si scotta di più al sole: non sfogliare.'] },
    { id: 'corno', nome: 'A corno', esempi: ['Corno di toro', 'Marconi', 'Lamuyo'], dist: 45,
      cambia: ['Pianta più alta e produttiva: un tutore da 1 m.', 'Matura prima del quadrato.', 'Soggetto al marciume apicale sulla punta: acqua regolare.'] },
    { id: 'friggitello', acqua: 'media', acquaNota: 'Regolare.', nome: 'Friggitelli e piccoli dolci', esempi: ['Friggitello', 'Lombardo', 'Topepo'], dist: 40, togli: ['primo fiore'],
      cambia: ['Si raccolgono verdi e piccoli, ogni 3–4 giorni: più raccogli, più produce.', 'Pianta leggera, basta un tutore corto.', 'Non serve togliere il primo fiore.'] },
    { id: 'piccante', acqua: 'bassa', acquaNota: 'Poca: un po\' di sete aumenta il piccante. Bagna solo quando le foglie si afflosciano appena.', nome: 'Peperoncini piccanti', esempi: ['Diavolicchio', 'Cayenna', 'Habanero', 'Jalapeño'], dist: 40,
      cambia: ['Piante più piccole, anche in vaso.', 'Vogliono più caldo e meno acqua: un po\' di sete aumenta il piccante.', 'Ciclo lungo: trapianta presto e raccogli fino all\'autunno.'] },
  ],
  peperoncino: [
    { id: 'dolce', acqua: 'media', acquaNota: 'Regolare, lasciando asciugare la superficie.', nome: 'Poco piccanti (1–3 su 9)', esempi: ['Bishop Crown', 'Aji Amarillo', 'Cayenna lungo', 'Tondo da acciuga'], dist: 40,
      cambia: ['I più adatti per ripieni, sott\'olio e uso fresco.', 'Piante produttive, basta un tutore corto.'] },
    { id: 'medio', acqua: 'bassa', acquaNota: 'Poca: un po\' di sete aumenta il piccante.', nome: 'Medi (4–5 su 9)', esempi: ['Jalapeño', 'Cayenna corto', 'Tabasco', 'Diavolicchio calabrese'], dist: 40,
      cambia: ['Quelli da cucina di tutti i giorni, freschi o essiccati.', 'Molti stanno bene anche in vaso.'] },
    { id: 'forte', acqua: 'bassa', acquaNota: 'Poca: bagna solo quando la terra è asciutta.', nome: 'Molto piccanti ed estremi (6–9 su 9)', esempi: ['Habanero', 'Naga Morich', 'Scorpion', 'Carolina Reaper'], dist: 50,
      cambia: ['Ciclo lungo e bisogno di caldo: trapianta presto e raccogli fino all\'autunno.', 'Solo con i guanti, e lontano dai bambini.', 'Rendono meglio in vaso grande al riparo.'] },
  ],
  melanzana: [
    { id: 'tonda', acqua: 'alta', acquaNota: 'Molta acqua quando ingrossano i frutti, altrimenti diventano amari.', nome: 'Tonda', esempi: ['Violetta di Firenze', 'Black Beauty', 'Tonda di Napoli'], dist: 70,
      cambia: ['Frutti grossi: 5–6 per pianta, togli quelli in più per farli ingrossare.', 'Tutore robusto e legatura dei rami portanti.'] },
    { id: 'lunga', nome: 'Lunga', esempi: ['Violetta lunga', 'Lunga di Napoli', 'Perlina'], dist: 60,
      cambia: ['Più produttiva e precoce: tanti frutti più piccoli.', 'Raccogli spesso, quando sono lucidi.'] },
    { id: 'bianca', nome: 'Bianca e striata', esempi: ['Bianca', 'Rotonda bianca sfumata di rosa', 'Zebrina'], dist: 60,
      cambia: ['Buccia delicata: si macchia e si scotta facilmente, lascia le foglie a fare ombra.', 'Va raccolta giovane, prima che ingiallisca.'] },
  ],
  patata: [
    { id: 'precoce', acqua: 'media', acquaNota: 'Di solito bastano le piogge di primavera; bagna solo se non piove per due settimane.', nome: 'Precoce (novella)', esempi: ['Spunta', 'Primura', 'Monalisa'], dist: 30,
      cambia: ['Pronta in 70–90 giorni: si raccoglie a fine fioritura, con la pianta ancora verde.', 'Sfugge in buona parte a peronospora e caldo.', 'Non si conserva a lungo: consumala entro poche settimane.'] },
    { id: 'tardiva', acqua: 'alta', acquaNota: 'Acqua regolare dalla fioritura in poi, quando ingrossano i tuberi; sospendi quando la pianta ingiallisce.', nome: 'Tardiva (da conservare)', esempi: ['Kennebec', 'Désirée', 'Agria', 'Majestic'], dist: 35,
      cambia: ['Ciclo di 110–140 giorni: si raccoglie a pianta secca.', 'Più esposta a peronospora e dorifora: controlli settimanali.', 'Rincalza due volte.', 'Si conserva per mesi al buio e al fresco.'] },
    { id: 'colorata', nome: 'A buccia rossa o pasta viola', esempi: ['Désirée', 'Vitelotte', 'Blue Star'], dist: 30,
      cambia: ['Tuberi più piccoli e resa minore.', 'Coltivazione uguale alle altre.'] },
  ],
  zucchina: [
    { id: 'cespuglio', nome: 'A cespuglio', esempi: ['Romanesco', 'Nero di Milano', 'Genovese', 'Tonda di Nizza'], dist: 100,
      cambia: ['Resta raccolta al centro: un metro per pianta.', 'Nessun sostegno, nessuna cimatura.', 'Il romanesco è costoluto e si raccoglie con il fiore.'] },
    { id: 'rampicante', acqua: 'alta', acquaNota: 'Molta: pianta grande e produzione lunga.', nome: 'Rampicante', esempi: ['Trombetta d\'Albenga', 'Tromboncino', 'Serpente di Sicilia'], dist: 100,
      cambia: ['Fa tralci di 3–4 metri: serve una rete o un pergolato robusto.', 'Lega i tralci all\'inizio, poi si aggrappa con i viticci.', 'I frutti appesi crescono dritti.', 'Produce più a lungo e resiste meglio all\'oidio.'] },
  ],
  cetriolo: [
    { id: 'lungo', nome: 'Lungo da insalata', esempi: ['Marketmore', 'Lungo verde degli ortolani', 'Olandese'], dist: 50,
      cambia: ['Va fatto salire su rete o spago: a terra i frutti si incurvano e ingialliscono.', 'Potatura dei laterali dopo due foglie.'] },
    { id: 'corto', nome: 'Corto e cetriolini', esempi: ['Piccolo di Parigi', 'Carosello', 'Tortarello'], dist: 50, togli: ['rete', '40–50 cm'],
      cambia: ['Si può lasciare a terra su pacciamatura.', 'Cetriolini da sottaceto: raccogli ogni giorno, a 5–8 cm.', 'Carosello e tortarello sono meloni che si mangiano acerbi: si coltivano come il melone, senza i tre tagli.'] },
  ],
  melone: [
    { id: 'retato', acqua: 'media', acquaNota: 'Regolare fino a frutto formato, poi riduci: diventa più dolce.', nome: 'Retato e cantalupo', esempi: ['Retato degli ortolani', 'Cantalupo di Charentais'], dist: 100,
      cambia: ['Fai i tre tagli di cimatura.', 'È maturo quando profuma e il picciolo si stacca da solo.', 'Non si conserva: va mangiato in pochi giorni.'] },
    { id: 'inverno', acqua: 'bassa', acquaNota: 'Poca: tradizionalmente si coltiva quasi in asciutto dopo l\'attecchimento.', nome: 'Giallo e d\'inverno', esempi: ['Giallo canario', 'Purceddu', 'Piel de sapo'], dist: 120,
      cambia: ['Ciclo più lungo e pianta più vigorosa: più spazio.', 'Non profuma e non si stacca: è maturo quando la buccia cambia colore e il viticcio vicino è secco.', 'Si conserva per settimane, alcuni fino a Natale.'] },
  ],
  anguria: [
    { id: 'grande', nome: 'A frutto grande', esempi: ['Crimson Sweet', 'Charleston Gray'], dist: 200,
      cambia: ['Vuole molto spazio e una stagione lunga.', '2 frutti per pianta.'] },
    { id: 'mini', acqua: 'media', acquaNota: 'Regolare; riduci nell\'ultima settimana.', nome: 'Mini (baby)', esempi: ['Sugar Baby', 'Mini senza semi'], dist: 120,
      cambia: ['Più precoce e adatta ai lotti piccoli.', '3–4 frutti per pianta.', 'Le varietà senza semi vanno piantate vicino a una normale, che fa da impollinatore.'] },
  ],
  zucca: [
    { id: 'inverno', nome: 'Da inverno', esempi: ['Delica', 'Butternut', 'Marina di Chioggia', 'Lunga di Napoli'], dist: 150,
      cambia: ['Tralci lunghi: molto spazio.', 'Cima dopo che hanno allegato 2–3 frutti.', 'Raccogli a buccia dura e picciolo secco: si conserva per mesi.'] },
    { id: 'ornamentale', nome: 'Piccole e ornamentali', esempi: ['Hokkaido', 'Jack Be Little'], dist: 100,
      cambia: ['Si possono far salire su una rete robusta.', 'Più frutti per pianta, nessun diradamento.'] },
  ],
  fagiolino: [
    { id: 'nano', acqua: 'media', acquaNota: 'Regolare, soprattutto in fioritura.', senza: ['legatura'], nome: 'Nano', esempi: ['Bobis', 'Contender', 'Burro di Rocquencourt'], dist: 10,
      cambia: ['Alto 40–50 cm: nessun sostegno.', 'Produce tutto in 2–3 settimane: semina ogni 20 giorni per raccogliere a lungo.', 'Rincalza un po\' per tenerlo dritto.'] },
    { id: 'rampicante', acqua: 'alta', acquaNota: 'Più acqua del nano: tanta foglia e produzione lunga.', nome: 'Rampicante', esempi: ['Stortino di Trento', 'Meraviglia di Venezia', 'Blue Lake'], dist: 15,
      cambia: ['Sale fino a 2–2,5 m: capanna di canne o rete, da montare prima della semina.', 'Produce per due mesi.', 'A postarelle di 3–4 semi ai piedi di ogni canna.'] },
  ],
  fagiolo: [
    { id: 'nano', senza: ['legatura'], nome: 'Nano', esempi: ['Borlotto nano', 'Cannellino'], dist: 10, cambia: ['Nessun sostegno.', 'Matura tutto insieme: comodo da seccare.'] },
    { id: 'rampicante', nome: 'Rampicante', esempi: ['Borlotto Lingua di fuoco', 'Fagiolo di Spagna', 'Lamon'], dist: 15, cambia: ['Canne o rete alte 2–2,5 m.', 'Resa più alta e raccolta scalare.'] },
  ],
  fava: [
    { id: 'lunga', nome: 'A baccello lungo', esempi: ['Aguadulce Supersimonia', 'Lunga delle cascine'], dist: 20, cambia: ['Pianta alta oltre 1 m: paletti e spago ai lati della fila.', 'Cimatura in fioritura.'] },
    { id: 'favino', nome: 'Favino (per il sovescio)', esempi: ['Favino'], dist: 10, cambia: ['Si semina fitto e non si raccoglie: si falcia in fioritura e si interra.'] },
  ],
  pisello: [
    { id: 'nano', senza: [], nome: 'Nano', esempi: ['Meraviglia d\'Italia', 'Piccolo provenzale'], dist: 5, cambia: ['Alto 50–70 cm: bastano rami secchi o una rete bassa.', 'Precoce.'] },
    { id: 'rampicante', nome: 'Rampicante', esempi: ['Telefono', 'Senatore'], dist: 5, cambia: ['Sale a 1,5–2 m: rete alta.', 'Più produttivo, più tardivo.'] },
    { id: 'taccola', nome: 'Taccola (mangiatutto)', esempi: ['Taccola gigante svizzera', 'Carouby'], dist: 5, cambia: ['Si mangia il baccello intero: raccogli quando è piatto, prima che i semi si gonfino.', 'Quasi tutte rampicanti.'] },
  ],
  aglio: [
    { id: 'bianco', nome: 'Bianco', esempi: ['Bianco piacentino', 'Bianco polesano'], dist: 12, cambia: ['Non fa lo scapo fiorale.', 'È quello che si conserva più a lungo, anche in trecce.'] },
    { id: 'rosso', nome: 'Rosso e rosa', esempi: ['Rosso di Sulmona', 'Rosso di Nubia'], dist: 12, cambia: ['Fa lo scapo fiorale ("tallo"): taglialo appena si arriccia, è buono da mangiare.', 'Più precoce e saporito, si conserva meno.'] },
  ],
  cipolla: [
    { id: 'fresca', acqua: 'media', acquaNota: 'Regolare fino alla raccolta.', nome: 'Da consumo fresco', esempi: ['Tropea', 'Bianca di maggio', 'Cipollotto'], dist: 12, cambia: ['Si trapianta in autunno o a fine inverno e si raccoglie in primavera-estate.', 'Non si conserva: va consumata in poche settimane.', 'I cipollotti si raccolgono prima che il bulbo ingrossi.'] },
    { id: 'serbo', acqua: 'bassa', acquaNota: 'Poca, e niente nelle ultime 3–4 settimane: altrimenti non si conserva.', nome: 'Da serbo', esempi: ['Dorata di Parma', 'Ramata di Milano', 'Rossa di Firenze'], dist: 15, cambia: ['Si pianta a fine inverno e si raccoglie in estate, a foglie piegate.', 'Lasciala asciugare bene: si conserva tutto l\'inverno.'] },
  ],
  lattuga: [
    { id: 'cespo', nome: 'A cappuccio e romana', esempi: ['Trocadero', 'Regina di maggio', 'Romana', 'Canasta'], dist: 30, cambia: ['Si raccoglie il cespo intero quando è chiuso e sodo.', 'La romana è la più resistente al caldo.'] },
    { id: 'taglio', nome: 'Da taglio', esempi: ['Lollo', 'Foglia di quercia', 'Biscia rossa', 'Lattughino'], dist: 20, cambia: ['Semina fitta in fila o trapianto ravvicinato.', 'Si taglia a 3 cm da terra e ricaccia 2–3 volte.', 'Pronta in 30–40 giorni.'] },
    { id: 'iceberg', acqua: 'alta', acquaNota: 'Molta e costante.', nome: 'Iceberg e croccanti', esempi: ['Iceberg', 'Batavia'], dist: 35, cambia: ['Ciclo più lungo e più spazio.', 'Vuole acqua regolare: con gli sbalzi il cuore annerisce.'] },
  ],
  catalogna: [
    { id: 'foglia', nome: 'Da foglia', esempi: ['Catalogna a foglia frastagliata'], dist: 30, cambia: ['Si raccoglie tutto il cespo o le foglie esterne.'] },
    { id: 'puntarelle', nome: 'Da puntarelle', esempi: ['Catalogna di Galatina', 'Puntarelle di Gaeta'], dist: 35, cambia: ['Si aspetta che al centro si formino i germogli gonfi: quelli sono le puntarelle.', 'Vuole il freddo per formarle bene.'] },
  ],
  radicchio: [
    { id: 'palla', nome: 'A palla', esempi: ['Rosso di Chioggia', 'Palla rossa'], dist: 30, cambia: ['Chiude il cespo da solo in campo.', 'Varietà precoci e tardive: guarda la bustina.'] },
    { id: 'lungo', nome: 'Allungato', esempi: ['Rosso di Treviso precoce', 'Variegato di Castelfranco', 'Rosso di Verona'], dist: 30, cambia: ['Per chiudere e imbiancare, lega le foglie insieme due settimane prima della raccolta.', 'Il colore arriva con i primi freddi.'] },
    { id: 'taglio', nome: 'Da taglio', esempi: ['Cicorino', 'Zuccherina di Trieste', 'Spadona'], dist: 5, cambia: ['Semina fitta a file, si taglia più volte.'] },
  ],
  bietola: [
    { id: 'costa', nome: 'Da costa', esempi: ['Costa bianca', 'Bright Lights', 'Verde a costa larga'], dist: 30, cambia: ['Piante distanziate: si raccolgono le foglie esterne con la costa.'] },
    { id: 'taglio', nome: 'Da taglio (erbette)', esempi: ['Erbette', 'Bietola liscia verde'], dist: 5, togli: ['Dirada'], cambia: ['Semina fitta in fila, senza diradare troppo.', 'Si taglia a 3 cm da terra e ricaccia.'] },
  ],
  carota: [
    { id: 'lunga', nome: 'Lunga', esempi: ['Nantese', 'Berlicum', 'Flakkee'], dist: 5, cambia: ['Vuole terreno sciolto e profondo almeno 30 cm, senza sassi: altrimenti si biforca.'] },
    { id: 'corta', nome: 'Corta e tonda', esempi: ['Parigina', 'Chantenay'], dist: 5, cambia: ['Adatta ai terreni pesanti o poco profondi.', 'Più precoce.'] },
  ],
  finocchio: [
    { id: 'precoce', nome: 'Precoce (estivo-autunnale)', esempi: ['Romanesco', 'Montebianco'], dist: 25, cambia: ['Trapianto a luglio-agosto, raccolta in autunno.', 'Molta acqua nelle prime settimane.'] },
    { id: 'tardivo', nome: 'Tardivo (invernale)', esempi: ['Di Parma', 'Mantovano', 'Wallenstein'], dist: 25, cambia: ['Trapianto a fine agosto-settembre, raccolta in inverno.', 'Rincalza bene: protegge il grumolo dal freddo.'] },
  ],
  cavolfiore: [
    { id: 'bianco', nome: 'Bianco', esempi: ['Palla di neve', 'Gigante di Napoli'], dist: 60, cambia: ['La testa va coperta con le foglie per restare bianca.', 'Scegli la varietà in base al mese di raccolta (precoce, medio, tardivo).'] },
    { id: 'colorato', nome: 'Verde e violetto', esempi: ['Verde di Macerata', 'Violetto di Sicilia'], dist: 60, cambia: ['Non serve coprire la testa.', 'Più rustico del bianco.'] },
  ],
  broccolo: [
    { id: 'romanesco', nome: 'Romanesco', esempi: ['Romanesco natalino'], dist: 60, cambia: ['Una sola testa a punte: si raccoglie una volta.', 'Ciclo lungo, vuole spazio e acqua.'] },
    { id: 'calabrese', nome: 'Calabrese (a getti)', esempi: ['Calabrese', 'Ramoso'], dist: 50, cambia: ['Dopo la testa centrale fa tanti germogli laterali: si raccoglie per settimane.'] },
  ],
  cavolo: [
    { id: 'cappuccio', nome: 'Cappuccio e verza', esempi: ['Cuore di bue', 'Verza di Milano', 'Cappuccio rosso'], dist: 50, cambia: ['Si raccoglie la testa quando è dura.', 'Dopo piogge abbondanti la testa può scoppiare: raccogli subito.'] },
    { id: 'nero', acqua: 'media', acquaNota: 'Meno esigente di verza e cavolfiore.', nome: 'Cavolo nero e riccio', esempi: ['Nero di Toscana', 'Kale'], dist: 50, togli: [], cambia: ['Non fa la testa: si raccolgono le foglie dal basso, per tutto l\'inverno.', 'Diventa alto: nei punti ventosi un tutore.', 'Migliora dopo le prime gelate.'] },
    { id: 'bruxelles', nome: 'Di Bruxelles e cavolo rapa', esempi: ['Cavolini di Bruxelles', 'Cavolo rapa'], dist: 50, cambia: ['Bruxelles: ciclo molto lungo, si raccolgono i cavolini dal basso; rincalza bene.', 'Cavolo rapa: veloce, si raccoglie quando è grande come un\'arancia.'] },
  ],
  cime_di_rapa: [
    { id: 'precoce', nome: 'Precoci', esempi: ['Quarantina', 'Sessantina'], dist: 20, cambia: ['Pronte in 40–60 giorni: semina a fine estate.', 'Piante più piccole, più fitte.'] },
    { id: 'tardiva', nome: 'Tardive', esempi: ['Novantina', 'Centoventina'], dist: 30, cambia: ['Pronte in 3–4 mesi, in pieno inverno.', 'Piante grandi con più ricacci laterali.'] },
  ],
  sedano: [
    { id: 'coste', nome: 'Da coste', esempi: ['Dorato d\'Asti', 'Verde Pascal'], dist: 30, cambia: ['Le varietà verdi vanno imbianchite; quelle dorate si imbiancano da sole.'] },
    { id: 'rapa', acqua: 'alta', acquaNota: 'Molta, tutto l\'estate.', nome: 'Sedano rapa', esempi: ['Di Verona', 'Gigante di Praga'], dist: 35, togli: ['bianco'], cambia: ['Si mangia la radice ingrossata: non rincalzare, anzi scoprila un po\'.', 'Togli le foglie esterne basse per farla ingrossare.', 'Ciclo lungo, raccolta in autunno.'] },
  ],
  spinacio: [
    { id: 'invernale', nome: 'Autunno-invernale', esempi: ['Gigante d\'inverno', 'Viroflay'], dist: 10, cambia: ['Semina da fine estate: resiste al freddo.'] },
    { id: 'primaverile', nome: 'Lento a montare', esempi: ['Matador', 'America'], dist: 10, cambia: ['Per le semine di primavera: va a seme più tardi.'] },
  ],
  ravanello: [
    { id: 'tondo', nome: 'Tondo', esempi: ['Saxa', 'Cherry Belle'], dist: 4, cambia: ['Pronto in 25–30 giorni.'] },
    { id: 'lungo', nome: 'Lungo e d\'inverno', esempi: ['Candela di ghiaccio', 'Daikon', 'Nero tondo d\'inverno'], dist: 8, cambia: ['Terreno sciolto e profondo.', 'Ciclo di 50–70 giorni; quelli d\'inverno si seminano a fine estate.'] },
  ],
  mais: [
    { id: 'dolce', nome: 'Dolce', esempi: ['Golden Bantam', 'Zuccherino'], dist: 30, cambia: ['Si raccoglie a chicco lattiginoso e si mangia subito.', 'Tienilo lontano da altri tipi di mais: l\'impollinazione incrociata lo rende farinoso.'] },
    { id: 'popcorn', nome: 'Da popcorn e da polenta', esempi: ['Pop corn', 'Marano', 'Otto file'], dist: 30, cambia: ['Si lascia seccare sulla pianta.', 'Ciclo più lungo.'] },
  ],
  basilico: [
    { id: 'genovese', nome: 'Genovese', esempi: ['Genovese', 'Italiano classico'], dist: 25, cambia: ['Per il pesto: raccogli le cime giovani.', 'Sensibile alla peronospora: bagna al piede.'] },
    { id: 'grande', nome: 'A foglia grande', esempi: ['Napoletano', 'Foglia di lattuga'], dist: 30, cambia: ['Pianta più grande, più spazio.'] },
    { id: 'piccolo', nome: 'A foglia piccola', esempi: ['Greco a palla', 'Fino verde'], dist: 20, cambia: ['Cespuglio compatto, anche in vaso; più resistente alle malattie.'] },
  ],
  prezzemolo: [
    { id: 'liscio', nome: 'Liscio', esempi: ['Comune', 'Gigante d\'Italia'], dist: 15, cambia: ['Il più profumato.'] },
    { id: 'riccio', nome: 'Riccio', esempi: ['Riccio verde scuro'], dist: 15, cambia: ['Più decorativo e resistente al freddo, meno profumato.'] },
  ],
  rucola: [
    { id: 'coltivata', nome: 'Coltivata', esempi: ['Rucola coltivata'], dist: 5, cambia: ['Foglia larga, veloce: 30 giorni. Va riseminata spesso.'] },
    { id: 'selvatica', acqua: 'bassa', acquaNota: 'Poca: è una pianta rustica.', nome: 'Selvatica', esempi: ['Rucola selvatica'], dist: 8, cambia: ['Foglia stretta e più piccante, nasce lenta.', 'Dura più anni e ricaccia tante volte.'] },
  ],
  carciofo: [
    { id: 'romanesco', nome: 'Romanesco (primaverile)', esempi: ['Romanesco C3', 'Castellammare'], dist: 100, cambia: ['Produce una volta, da marzo a maggio.', 'Capolino grosso e tondo, senza spine: la "mammola".'] },
    { id: 'rifiorente', acqua: 'alta', acquaNota: 'Va irrigato da metà estate per farlo ripartire.', nome: 'Rifiorente (autunnale)', esempi: ['Violetto di Provenza', 'Spinoso sardo', 'Catanese'], dist: 100, cambia: ['Produce dall\'autunno alla primavera.', 'Va "risvegliato" con l\'irrigazione a metà estate.', 'Più sensibile al gelo.'] },
  ],
  fragola: [
    { id: 'unifera', nome: 'Unifera', esempi: ['Gorella', 'Marmolada', 'Clery'], dist: 30, cambia: ['Un solo raccolto abbondante, in maggio-giugno.', 'Togli gli stoloni durante la produzione.'] },
    { id: 'rifiorente', acqua: 'alta', acquaNota: 'Regolare per tutta l\'estate: produce fino all\'autunno.', nome: 'Rifiorente', esempi: ['Mara des Bois', 'Albion', 'Quattro stagioni'], dist: 30, cambia: ['Produce a ondate da maggio all\'autunno.', 'Vuole più acqua e più nutrimento, tutto l\'estate.'] },
    { id: 'bosco', nome: 'Di bosco', esempi: ['Fragolina di bosco', 'Alpina'], dist: 25, cambia: ['Frutti piccoli e molto profumati.', 'Ama la mezz\'ombra; molte non fanno stoloni.'] },
  ],
  aromatiche: [
    { id: 'asciutte', acqua: 'bassa', acquaNota: 'Pochissima: una volta attecchite, in piena terra si bagnano solo se non piove per settimane.', nome: 'Mediterranee, da terreno asciutto', esempi: ['Rosmarino', 'Salvia', 'Timo', 'Origano', 'Lavanda', 'Maggiorana', 'Alloro', 'Santoreggia', 'Elicriso'], dist: 50,
      cambia: ['Pieno sole e terreno che sgronda bene: temono il ristagno più del secco.', 'Niente concime: nel terreno magro profumano di più.', 'Una spuntata dopo la fioritura le tiene compatte.'] },
    { id: 'fresche', acqua: 'media', acquaNota: 'Regolare: sono erbe da foglia, con la sete induriscono e vanno a seme.', nome: 'Da foglia fresca', esempi: ['Menta', 'Erba cipollina', 'Melissa', 'Coriandolo', 'Aneto', 'Cerfoglio', 'Dragoncello', 'Nepetella', 'Borragine'], dist: 30,
      cambia: ['Stanno bene anche a mezz\'ombra, soprattutto d\'estate.', 'Taglia spesso: più raccogli, più ricacciano tenere.', 'Menta e melissa invadono: tienile in vaso interrato.'] },
    { id: 'radice', acqua: 'media', acquaNota: 'Regolare d\'estate, senza ristagni.', nome: 'Da radice e particolari', esempi: ['Zenzero', 'Curcuma', 'Cren', 'Liquirizia', 'Topinambur', 'Zafferano', 'Cappero', 'Stevia', 'Rabarbaro'], dist: 40,
      cambia: ['Zenzero e curcuma vogliono caldo: da noi rendono meglio in vaso, al riparo.', 'Il topinambur diventa alto e invadente: mettilo sul bordo.', 'Lo zafferano fiorisce a ottobre e non teme il gelo.'] },
  ],
  olivo: [
    { id: 'olio', nome: 'Da olio', esempi: ['Leccino', 'Frantoio', 'Canino', 'Moraiolo'], dist: 500, cambia: ['Il Leccino regge bene freddo e vento ma vuole un\'altra varietà vicino per impollinarsi, per esempio il Frantoio.', 'Il Canino è la varietà tipica del Lazio.'] },
    { id: 'mensa', nome: 'Da tavola', esempi: ['Itrana (oliva di Gaeta)', 'Ascolana tenera', 'Bella di Cerignola'], dist: 600, cambia: ['L\'Itrana va bene sia da tavola sia da olio.', 'Le olive da tavola si raccolgono a mano, senza batterle.'] },
  ],
  asparago: [
    { id: 'verde', nome: 'Verde', esempi: ['Precoce d\'Argenteuil', 'Mary Washington'], dist: 40, cambia: ['Si raccoglie quando il turione è fuori terra di 15–20 cm.'] },
    { id: 'bianco', nome: 'Bianco e violetto', esempi: ['Bianco di Bassano', 'Violetto d\'Albenga'], dist: 40, cambia: ['Il bianco è lo stesso asparago tenuto al buio: va rincalzato con un cumulo di 25–30 cm e tagliato sotto terra appena spunta.'] },
  ],
};

export const tipiDi = (specie) => VARIETA[specie] || [];
export const tipo = (specie, id) => tipiDi(specie).find((x) => x.id === id) || null;
// tutti i nomi di varietà di una coltura, per i suggerimenti nel modulo
export const esempiDi = (specie) => [...new Set([...catalogoDi(specie).map((x) => x.n), ...tipiDi(specie).flatMap((x) => x.esempi)])];
// dato il nome scritto dall'utente, prova a riconoscere il tipo
export function riconosci(specie, testo) {
  const t = (testo || '').toLowerCase().trim(); if (!t) return null;
  // prima le varietà del catalogo Orto Mio: il nome dice già di che tipo è
  const cat = catalogoDi(specie).find((x) => { const a = x.n.toLowerCase(); return t.includes(a) || (t.length >= 5 && a.includes(t)); });
  if (cat) return (cat.t && tipiDi(specie).find((x) => x.id === cat.t)) || null;
  return tipiDi(specie).find((x) => x.esempi.some((e) => { const a = e.toLowerCase(); return a.includes(t) || t.includes(a); }) || x.nome.toLowerCase().includes(t)) || null;
}

// ---------- Bisogno d'acqua ----------
// Livello generale per coltura; alcuni tipi lo cambiano (campo "acqua" qui sopra).
const ACQUA_SPECIE = {
  alta: ['zucchina', 'cetriolo', 'melanzana', 'peperone', 'sedano', 'finocchio', 'cavolfiore', 'broccolo', 'cavolo', 'lattuga', 'fragola', 'mais', 'zucca', 'bietola', 'spinacio', 'catalogna', 'radicchio', 'basilico', 'fagiolino'],
  media: ['pomodoro', 'patata', 'carota', 'pisello', 'fagiolo', 'prezzemolo', 'ravanello', 'rucola', 'cime_di_rapa', 'carciofo', 'asparago', 'melone', 'anguria'],
  bassa: ['olivo', 'aglio', 'cipolla', 'porro', 'scalogno', 'fava', 'sovescio', 'aromatiche'],
};
const NOTE_ACQUA = {
  alta: 'Ha bisogno di molta acqua: il terreno non deve mai asciugare del tutto.',
  media: 'Acqua regolare, senza eccessi.',
  bassa: 'Poca acqua: soffre più il ristagno che la sete.',
};
export const ETICHETTA_ACQUA = { alta: '💧💧💧 molta', media: '💧💧 media', bassa: '💧 poca' };
export function bisognoAcqua(specie, varieta) {
  const t = riconosci(specie, varieta);
  const base = Object.keys(ACQUA_SPECIE).find((k) => ACQUA_SPECIE[k].includes(specie)) || 'media';
  const livello = (t && t.acqua) || base;
  return { livello, nota: (t && t.acquaNota) || NOTE_ACQUA[livello], tipo: t };
}
export function acquaDelTipo(specie, t) {
  const base = Object.keys(ACQUA_SPECIE).find((k) => ACQUA_SPECIE[k].includes(specie)) || 'media';
  const livello = (t && t.acqua) || base;
  return { livello, nota: (t && t.acquaNota) || NOTE_ACQUA[livello] };
}
