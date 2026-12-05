// Schede prodotto Amazon (solo amministratore).
//  POST {azione:"schema", tipo}                         → attributi obbligatori del tipo di prodotto
//  POST {azione:"crea", sku, tipo, attributi, verifica?} → crea o aggiorna la scheda (verifica: solo controllo, non pubblica)
import { json } from '../../_lib/db.js';
import { autorizzato } from '../../_lib/gestione.js';
import { conti } from '../../_lib/marketplace/comune.js';
import { schemaTipo, creaScheda } from '../../_lib/marketplace/amazon.js';

export async function onRequestPost({ request, env }) {
  const u = await autorizzato(request, env);
  if (!u || u.ruolo !== 'admin') return json({ error: "solo per l'amministratore" }, 403);
  const b = await request.json().catch(() => ({}));
  const c = (await conti(env)).amazon;
  try {
    if (b.azione === 'schema') return json({ ok: true, ...(await schemaTipo(c, b.tipo)) });
    if (b.azione === 'crea') return json({ ok: true, esito: await creaScheda(c, b.sku, b.tipo, b.attributi || {}, !!b.verifica) });
    return json({ error: 'azione non valida' }, 400);
  } catch (e) { return json({ error: e.message, dati: e.dati }, 422); }
}
