// Allinea su eBay quantità e prezzi delle inserzioni con le giacenze dell'app (stessa fonte del sito).
// Lo chiamano: il cron ogni 5 minuti (al massimo una volta ogni 30 minuti), il salvataggio delle giacenze e il pulsante nell'app.
import prodotti from '../../src/data/prodotti.json';
import { db, getImp, setImp } from './db.js';
import { conti } from './marketplace/comune.js';
import { allineaInventario, stato } from './marketplace/ebay.js';
import { allineaQuantita as amazonQuantita } from './marketplace/amazon.js';
import { pesoSped, costoSpedizione } from '../../src/data/spedizione.js';

export const norm = (c) => String(c || '').toUpperCase().replace(/-[A-Z]{2}$/, '').replace(/ 10$/, '').replace(/[^A-Z0-9]/g, '');
const PER_SLUG = {};
for (const p of prodotti) PER_SLUG[p.slug] = p;

export async function allineaEbay(env, { forza = false } = {}) {
  const tutti = await conti(env), c = tutti.ebay;
  const ultimo = (await getImp(env, 'ebay_sync')) || {};
  if (!forza && ultimo.at && Date.now() - ultimo.at < 30 * 60000) return { saltato: 'fatto da poco', ultimo };
  const d = await db(env);
  const righe = (await d.prepare('SELECT slug, qty, prezzo, dati FROM giacenze').all()).results;
  const voluti = {};
  for (const r of righe) {
    let dati = {}; try { dati = r.dati ? JSON.parse(r.dati) : {}; } catch {}
    const p = PER_SLUG[r.slug] || {};
    const prezzo = Number(r.prezzo) > 0 ? Number(r.prezzo) : Number(p.prezzo) || 0;
    const sped = prezzo > 0 ? costoSpedizione(pesoSped({ ...p, ...dati, prezzo }), prezzo) : 0; // spedizione pagata dal cliente (per la commissione eBay)
    for (const cod of [p.codice, p.modello, dati.codice, dati.modello]) if (cod) voluti[norm(cod)] = { qty: Number(r.qty) || 0, prezzo, sped };
  }
  const esito = stato(c).ok ? await allineaInventario(env, c, voluti, norm) : { saltato: 'eBay non collegato' };
  let amazon = {};
  try { amazon = await amazonQuantita(env, tutti.amazon, voluti, norm); } catch (e) { amazon = { errore: e.message }; }
  await setImp(env, 'ebay_sync', { at: Date.now(), ...esito, cambi: (esito.cambi || []).length, amazon });
  return { ...esito, amazon };
}
