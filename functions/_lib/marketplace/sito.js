// Ordini pagati sul sito (Stripe) → "Ordini online" dell'app, come quelli dei marketplace (collezione ordiniWeb, id "sito-<payment intent>").
// Le giacenze del sito le scala già il webhook Stripe al pagamento: qui non si toccano (noGiacenze).
// Il magazzino dell'app si scala alla stampa dell'etichetta (Pronto), come per gli altri canali.
import { ordineMpInApp } from './comune.js';
import { gdb } from '../gestione.js';
import { db } from '../db.js';
import { dbc } from '../clienti.js';

const cent = (c) => Math.round(Number(c) || 0) / 100;

// s = sessione Checkout di Stripe, righe = line_items con price.product espanso
// prima = { slug: quantità disponibile prima della vendita } (dal webhook); senza, conta solo se l'articolo è tra quelli a magazzino
export async function sitoInApp(env, s, righe, prima = null) {
  const md = s.metadata || {};
  const cd = s.customer_details || {};
  const a = s.shipping_details?.address || cd.address || {};
  const slugs = righe.map((li) => li.price?.product?.metadata?.slug).filter(Boolean);
  const cod = new Map();
  if (slugs.length) {
    const r = await (await db(env)).prepare(`SELECT slug, codice, qty FROM giacenze WHERE slug IN (${slugs.map(() => '?').join(',')})`).bind(...slugs).all();
    for (const x of r.results || []) cod.set(x.slug, x.codice);
  }
  // merce disponibile? sì solo se ogni articolo era a magazzino in quantità sufficiente; altrimenti l'ordine va confermato a mano
  const disponibile = righe.length > 0 && righe.every((li) => {
    const slug = li.price?.product?.metadata?.slug; const q = Number(li.quantity) || 1;
    if (!slug || !cod.has(slug)) return false;
    return prima ? Number(prima[slug] || 0) >= q : true;
  });
  const ritiro = /RITIRO/i.test(md.consegna || '');
  const fattura = md.fattura === 'SI';
  const codice = s.id.slice(-8).toUpperCase();
  const x = {
    canale: 'sito', canaleNome: 'Sito', rif: s.payment_intent || s.id, at: (Number(s.created) || 0) * 1000 || Date.now(), stato: disponibile ? 'Confermato' : 'Da confermare',
    cliente: (fattura && md.ragione_sociale) || cd.name || 'Cliente sito', tel: cd.phone || '', email: String(cd.email || s.customer_email || '').toLowerCase(),
    ind: [a.line1, a.line2].filter(Boolean).join(' '), cap: a.postal_code || '', citta: a.city || '', prov: a.state || '', paese: a.country || 'IT',
    righe: righe.map((li) => {
      const slug = li.price?.product?.metadata?.slug;
      const q = Number(li.quantity) || 1;
      const dalNome = (String(li.price?.product?.description || '').match(/Codice\s+(\S+)/) || [])[1];
      return { codice: li.price?.product?.metadata?.codice || cod.get(slug) || dalNome || slug || '', descr: String(li.description || '').slice(0, 160), qty: q, prezzo: cent(li.amount_total / q) };
    }),
    totale: cent(s.amount_total), spedizione: cent(s.total_details?.amount_shipping), metodo: md.pagato_con_buono_regalo ? 'Carta + buono regalo' : 'Carta (Stripe)',
    consegna: ritiro ? 'ritiro' : 'spedizione', noGiacenze: true,
    nota: [`Ordine dal sito ${codice} (pagato con Stripe).`, disponibile ? '' : 'MERCE NON A MAGAZZINO (o non abbastanza): da confermare con il cliente dopo aver verificato la disponibilità con DEWALT.',
      fattura ? `FATTURA ELETTRONICA DA EMETTERE: ${md.ragione_sociale || ''}, P.IVA ${md.piva || ''}, SDI ${md.sdi || ''}${md.pec ? ', PEC ' + md.pec : ''}, sede ${md.sede || ''}.` : 'Cliente privato: niente fattura.',
      md.codice_sconto ? `Codice sconto gioco ${md.codice_sconto} (−${md.sconto_gioco} €).` : '',
      md.sconto_buono_punti ? `Buono punti −${md.sconto_buono_punti} €.` : '',
      md.pagato_con_buono_regalo ? `Pagato in parte con buono regalo: ${md.pagato_con_buono_regalo} €.` : '',
      s.custom_fields?.[0]?.text?.value ? `Note del cliente: ${s.custom_fields[0].text.value}` : ''].filter(Boolean).join(' '),
    extra: fattura ? { piva: md.piva || '', sdi: md.sdi || '', pec: md.pec || '', fatturaRichiesta: true } : {},
    mp: { stripe: s.id, codice },
  };
  return ordineMpInApp(env, x);
}

// Recupero: gli ordini del sito degli ultimi giorni che non sono ancora nell'app (letti da Stripe)
export async function ordiniSitoMancanti(env, dal) {
  if (!env.STRIPE_SECRET_KEY) return { letti: 0, nuovi: 0 };
  const d = await dbc(env), g = await gdb(env);
  const l = (await d.prepare('SELECT sessione FROM ordini WHERE quando>=? ORDER BY quando').bind(new Date(dal).toISOString()).all()).results || [];
  let nuovi = 0;
  for (const o of l) {
    const id = 'sito-' + String(o.sessione).replace(/[^\w.-]/g, '_');
    const c = await g.prepare("SELECT id FROM docs WHERE c='ordiniWeb' AND (id=? OR (json_extract(d,'$.canale')='sito' AND json_extract(d,'$.mp.stripe')=?)) LIMIT 1").bind(id, o.sessione).first();
    if (c) continue;
    const h = { authorization: `Bearer ${env.STRIPE_SECRET_KEY}` };
    const s = await (await fetch(`https://api.stripe.com/v1/checkout/sessions/${o.sessione}`, { headers: h })).json();
    if (!s?.id) continue;
    const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${o.sessione}/line_items?limit=100&expand[]=data.price.product`, { headers: h });
    if (!r.ok) continue;
    const x = await sitoInApp(env, s, (await r.json()).data || []);
    if (x?.nuovo) nuovi++;
  }
  return { letti: l.length, nuovi };
}
