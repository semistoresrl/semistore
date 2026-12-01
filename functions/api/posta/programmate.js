// Fa partire le email programmate arrivate all'ora. Lo chiama il Worker semistore-posta ogni 5 minuti (cron).
// Non serve accesso: manda solo email già programmate dall'amministratore e solo quando è arrivata la loro ora.
import { esegui } from '../../_lib/postaprog.js';
import { pulisciDatiClienti } from '../../_lib/marketplace/comune.js';
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export async function onRequest({ env, waitUntil }) {
  // una volta al giorno: via i dati personali dei clienti dei marketplace 30 giorni dopo la spedizione (piano di sicurezza)
  try { const p = pulisciDatiClienti(env).catch((e) => console.log('pulizia', e.message)); if (waitUntil) waitUntil(p); else await p; } catch (e) {}
  if (!env.DB) return json({ error: 'archivio non configurato' }, 503);
  try { return json(await esegui(env, 10)); } catch (e) { return json({ error: e.message }, 500); }
}
