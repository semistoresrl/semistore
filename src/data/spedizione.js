// Spedizione con Poste Delivery Business (tramite Sendcloud), aggiornato il 30/11/2026.
// Prezzo al cliente per fascia di peso, IVA inclusa. Stesso file per sito, carrello, checkout, feed
// (Google, Meta, Trovaprezzi) e app: un solo posto da cambiare. Importi in centesimi.
export const CORRIERE = 'Poste Delivery Business';
export const FASCE = [
  { max: 2, prezzo: 932 },
  { max: 5, prezzo: 1049 },
  { max: 10, prezzo: 1301 },
  { max: 20, prezzo: 1538 },
  { max: 30, prezzo: 1870 },
  { max: 50, prezzo: 6905 },
  { max: 70, prezzo: 7642 },
  { max: 100, prezzo: 8380 },
];
export const GRATIS_DA = 9900; // spedizione gratuita da 99 € di prodotti…
export const GRATIS_MAX_KG = 30; // …per pacchi fino a 30 kg (oltre, il corriere costa troppo e si paga sempre)
export const GIORNI = '2–4';

// peso del pacco stimato (kg) per un prodotto: peso dichiarato + imballo; se manca, valore tipico della categoria
const TIPICO = {
  'Punte e inserti': 0.5, 'Lame, dischi e abrasivi': 1, 'Accessori per elettroutensili': 1, 'Chiodatrici e fissaggio': 4,
  'Trapani e avvitatori': 3, 'Giardino': 8, 'Misura e laser': 1.5, 'Seghe e troncatrici': 8, 'Altri utensili': 3,
  'Smerigliatrici e levigatrici': 3, 'Contenitori e organizzazione': 4, 'Tassellatori e demolitori': 6,
  'Aspirazione e pulizia': 10, 'Batterie e caricabatterie': 1.5, 'Utensili manuali': 1, 'Kit': 10, 'Compressori e aria compressa': 12,
};
export function pesoSped(p) {
  if (!p) return 2;
  if (Number(p.pesoSped) > 0) return Number(p.pesoSped);
  const t = JSON.stringify(p.caratteristiche || []);
  const m = t.match(/[Pp]eso([^"]{0,30}?):?\s*(\d+(?:[.,]\d+)?)\s*(kg|g)\b/);
  let kg = 0;
  if (m) {
    kg = Number(m[2].replace(',', '.')) / (m[3] === 'g' ? 1000 : 1);
    const kit = /(P|D|M|E|H|L|X|T)\d(T|X)?(-|$)/.test(String(p.modello || '').toUpperCase());
    if (/solo corpo|senza batteria/i.test(m[1]) && kit) kg += 2.5; // batterie, caricabatterie e valigetta
    kg = kg * 1.15 + 0.5; // imballo
  }
  if (!(kg > 0)) {
    kg = TIPICO[p.categoria] ?? 3;
    // macchine grandi senza peso dichiarato (troncatrici, banchi, generatori…): meglio stare larghi
    if (Number(p.prezzo) >= 50000 && ['Seghe e troncatrici', 'Giardino', 'Aspirazione e pulizia', 'Compressori e aria compressa', 'Altri utensili', 'Tassellatori e demolitori'].includes(p.categoria)) kg = Math.max(kg, 18);
  }
  return Math.round(kg * 10) / 10;
}
export function fascia(kg) {
  return FASCE.find((f) => kg <= f.max) || FASCE[FASCE.length - 1];
}
// costo della spedizione per un carrello: kg = peso totale stimato, sub = totale prodotti (centesimi)
export function costoSpedizione(kg, sub) {
  if (sub >= GRATIS_DA && kg <= GRATIS_MAX_KG) return 0;
  return fascia(kg).prezzo;
}
export const PREZZO_MINIMO = FASCE[0].prezzo;
