// Collegamento eBay (OAuth). Solo amministratore dell'app.
//  GET /api/ebay/collega            → apre la pagina di consenso di eBay (servono Client ID, Client Secret e RuName in Impostazioni)
//  GET /api/ebay/collega?code=…     → ritorno da eBay: salva il refresh token e torna all'app
//  POST /api/ebay/collega {azione:"allinea"} → porta subito su eBay quantità e prezzi dell'app
import { json, getImp, setImp } from '../../_lib/db.js';
import { autorizzato } from '../../_lib/gestione.js';
import { conti, salvaConti } from '../../_lib/marketplace/comune.js';
import { urlConsenso, scambiaCodice } from '../../_lib/marketplace/ebay.js';
import { allineaEbay } from '../../_lib/ebaysync.js';

const torna = (msg) => Response.redirect(`https://semistore.it/gestione/#canali?ebay=${encodeURIComponent(msg)}`, 302);

export async function onRequestGet({ request, env }) {
  const u = await autorizzato(request, env);
  if (!u || u.ruolo !== 'admin') return json({ error: "solo per l'amministratore: entra nell'app e riprova" }, 403);
  const q = new URL(request.url).searchParams;
  const tutti = await conti(env), c = tutti.ebay || {};
  if (!c.clientId || !c.clientSecret || !c.ruName) return torna('mancano Client ID, Client Secret o RuName in Impostazioni');
  if (!q.get('code')) {
    if (q.get('error')) return torna('consenso non dato su eBay');
    const st = crypto.randomUUID();
    await setImp(env, 'ebay_oauth_state', { st, at: Date.now() });
    return Response.redirect(urlConsenso(c, st), 302);
  }
  const atteso = await getImp(env, 'ebay_oauth_state');
  if (!atteso || atteso.st !== q.get('state') || Date.now() - atteso.at > 15 * 60000) return torna('collegamento scaduto, riprova');
  try {
    const nuovo = await scambiaCodice(c, q.get('code'));
    tutti.ebay = { ...c, ...nuovo };
    await salvaConti(env, tutti);
    await setImp(env, 'ebay_oauth_state', null);
    try { await allineaEbay(env, { forza: true }); } catch (e) {}
    return torna('collegato');
  } catch (e) { return torna(e.message); }
}

export async function onRequestPost({ request, env }) {
  const u = await autorizzato(request, env);
  if (!u || u.ruolo !== 'admin') return json({ error: "solo per l'amministratore" }, 403);
  const b = await request.json().catch(() => ({}));
  if (b.azione === 'allinea') { try { return json({ ok: true, esito: await allineaEbay(env, { forza: true }) }); } catch (e) { return json({ error: e.message }, 422); } }
  if (b.azione === 'stato') return json({ ok: true, ultimo: await getImp(env, 'ebay_sync') });
  return json({ error: 'azione non valida' }, 400);
}
