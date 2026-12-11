// eBay – Marketplace Account Deletion (obbligatorio per le chiavi di produzione).
//  GET  /api/ebay/eliminazione?challenge_code=…  → risposta di verifica: sha256(challengeCode + token + endpoint)
//  POST /api/ebay/eliminazione                   → notifica "account eBay cancellato": togliamo i dati personali
//                                                   di quell'utente dagli ordini eBay dell'app e rispondiamo 200.
// Il token di verifica sta nelle impostazioni dell'app (chiave 'ebay_eliminazione'), mai nel codice.
import { json, getImp } from '../../_lib/db.js';
import { gdb } from '../../_lib/gestione.js';

export const ENDPOINT = 'https://semistore.it/api/ebay/eliminazione';

const hex = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
  .map((b) => b.toString(16).padStart(2, '0')).join('');

export async function onRequestGet({ request, env }) {
  const code = new URL(request.url).searchParams.get('challenge_code');
  const cfg = await getImp(env, 'ebay_eliminazione');
  if (!code || !cfg?.token) return json({ error: 'non configurato' }, 400);
  return json({ challengeResponse: await hex(code + cfg.token + ENDPOINT) });
}

export async function onRequestPost({ request, env }) {
  const b = await request.json().catch(() => null);
  const utente = String(b?.notification?.data?.username || '').trim();
  const idUtente = String(b?.notification?.data?.userId || '').trim();
  if (utente || idUtente) {
    try {
      const d = await gdb(env);
      const righe = (await d.prepare("SELECT id, d FROM docs WHERE c='ordiniWeb' AND json_extract(d,'$.canale')='ebay'").all()).results || [];
      const now = Date.now();
      for (const r of righe) {
        let o; try { o = JSON.parse(r.d); } catch { continue; }
        if (!o?.mp || (o.mp.utente !== utente && o.mp.utente !== idUtente)) continue;
        // restano solo i dati che servono per la contabilità (numero, righe, importi); via contatti e indirizzo
        const anon = { ...o, tel: '', email: '', ind: '', indirizzo: '', cap: '', citta: '', prov: '', note: '',
          cliente: 'Cliente eBay (account cancellato)', mp: { ...o.mp, utente: '' }, anonimizzato: now };
        await d.prepare('UPDATE docs SET d=?, u=? WHERE c=? AND id=?').bind(JSON.stringify(anon), now, 'ordiniWeb', r.id).run();
      }
    } catch (e) { /* rispondiamo comunque 200: eBay riprova solo in caso di errore di consegna */ }
  }
  return new Response(null, { status: 204 });
}
