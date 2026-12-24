// Schede prodotto Amazon (solo amministratore).
//  POST {azione:"schema", tipo}                         → attributi obbligatori del tipo di prodotto
//  POST {azione:"offerte"} → tutte le offerte con prezzo, modello di spedizione, quantità e problemi
//  POST {azione:"offerta", sku, tipo, prezzo?, spedizione?} → cambia prezzo (IVA inclusa) e/o modello di spedizione
//  POST {azione:"leggi", sku} · {azione:"modifica", sku, tipo, patches} → leggere o correggere singoli attributi
//  POST {azione:"crea", sku, tipo, attributi, verifica?, requisiti?} → (requisiti "LISTING_OFFER_ONLY": sola offerta su una scheda che esiste già) crea o aggiorna la scheda (verifica: solo controllo, non pubblica)
import { json } from '../../_lib/db.js';
import { autorizzato } from '../../_lib/gestione.js';
import { conti } from '../../_lib/marketplace/comune.js';
import { schemaTipo, creaScheda, offerteDettaglio, impostaOfferta, leggiScheda, modificaScheda, cercaCatalogo, voceCatalogo } from '../../_lib/marketplace/amazon.js';

export async function onRequestPost({ request, env }) {
  const u = await autorizzato(request, env);
  if (!u || u.ruolo !== 'admin') return json({ error: "solo per l'amministratore" }, 403);
  const b = await request.json().catch(() => ({}));
  const c = (await conti(env)).amazon;
  try {
    if (b.azione === 'schema') return json({ ok: true, ...(await schemaTipo(c, b.tipo)) });
    if (b.azione === 'crea') return json({ ok: true, esito: await creaScheda(c, b.sku, b.tipo, b.attributi || {}, !!b.verifica, b.requisiti) });
    if (b.azione === 'leggi') return json({ ok: true, scheda: await leggiScheda(c, b.sku) });
    if (b.azione === 'modifica') return json({ ok: true, esito: await modificaScheda(c, b.sku, b.tipo, b.patches || []) });
    if (b.azione === 'catalogo') return json({ ok: true, risultati: await cercaCatalogo(c, b) });
    if (b.azione === 'voce') return json({ ok: true, voce: await voceCatalogo(c, b.asin) });
    if (b.azione === 'offerte') return json({ ok: true, offerte: await offerteDettaglio(c) });
    if (b.azione === 'offerta') return json({ ok: true, esito: await impostaOfferta(c, b.sku, b.tipo, { prezzo: b.prezzo, spedizione: b.spedizione }) });
    return json({ error: 'azione non valida' }, 400);
  } catch (e) { return json({ error: e.message, dati: e.dati }, 422); }
}
