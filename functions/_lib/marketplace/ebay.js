// eBay (Sell Fulfillment API). eBay Italia non dà etichette via API: evadere = etichetta col nostro corriere
// + "Aggiungi tracciamento / Segna come spedito" su eBay (shipping_fulfillment). Gli ordini pagati entrano da soli in Ordini online.
// Conto (Impostazioni → Marketplace e spedizioni): clientId, clientSecret, refreshToken (OAuth utente semistore_srl).
import { chiamaJson, eur } from './comune.js';
import { creaEtichetta } from './corriere.js';

const API = 'https://api.ebay.com';
// permessi chiesti al collegamento: ordini, inventario (quantità e prezzi) e base (Trading API)
export const SCOPE = ['https://api.ebay.com/oauth/api_scope', 'https://api.ebay.com/oauth/api_scope/sell.fulfillment', 'https://api.ebay.com/oauth/api_scope/sell.inventory'].join(' ');
export const info = { id: 'ebay', nome: 'eBay', etichettaDalMarketplace: false, pannello: 'https://www.ebay.it/sh/ord' };
export const stato = (c) => (c?.clientId && c?.clientSecret && c?.refreshToken ? { ok: true, testo: 'Collegato: ordini e tracciamento automatici' } : { ok: false, testo: 'Da collegare: servono le chiavi API eBay' });

const cache = new Map();
async function token(c) {
  const k = c.clientId, t = cache.get(k);
  if (t && t.scade > Date.now() + 60000) return t.v;
  const j = await chiamaJson(`${API}/identity/v1/oauth2/token`, { method: 'POST',
    headers: { authorization: 'Basic ' + btoa(`${c.clientId}:${c.clientSecret}`), 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: c.refreshToken, scope: c.scope || SCOPE }) }, 'eBay accesso');
  cache.set(k, { v: j.access_token, scade: Date.now() + (Number(j.expires_in) || 7200) * 1000 });
  return j.access_token;
}
const h = async (c) => ({ authorization: 'Bearer ' + (await token(c)), 'content-type': 'application/json', 'x-ebay-c-marketplace-id': 'EBAY_IT', 'accept-language': 'it-IT' });

function normale(o) {
  const st = o.fulfillmentStartInstructions?.[0]?.shippingStep?.shipTo || {};
  const a = st.contactAddress || {};
  const annullato = o.cancelStatus?.cancelState === 'CANCELED' || o.orderPaymentStatus === 'FULLY_REFUNDED';
  const stato = o.orderFulfillmentStatus === 'FULFILLED' ? 'Spedito' : 'Confermato';
  return {
    canale: 'ebay', canaleNome: 'eBay', rif: o.orderId, at: Date.parse(o.creationDate) || Date.now(), stato, annullato,
    cliente: st.fullName || o.buyer?.username || 'Cliente eBay', tel: st.primaryPhone?.phoneNumber || '', email: st.email || '',
    ind: [a.addressLine1, a.addressLine2].filter(Boolean).join(', '), cap: a.postalCode || '', citta: a.city || '', prov: (a.stateOrProvince || '').slice(0, 2).toUpperCase(), paese: a.countryCode || 'IT',
    righe: (o.lineItems || []).map((li) => ({ codice: li.sku || li.legacyItemId || '', descr: String(li.title || '').slice(0, 160), qty: Number(li.quantity) || 1, prezzo: eur((Number(li.lineItemCost?.value) || 0) / (Number(li.quantity) || 1)), lineId: li.lineItemId })),
    totale: eur(o.pricingSummary?.total?.value), spedizione: eur(o.pricingSummary?.deliveryCost?.value), metodo: 'eBay',
    mp: { utente: o.buyer?.username || '', lineItems: (o.lineItems || []).map((li) => ({ lineItemId: li.lineItemId, quantity: Number(li.quantity) || 1 })), entro: o.lineItems?.[0]?.lineItemFulfillmentInstructions?.shipByDate || '' },
  };
}

// ordini pagati degli ultimi giorni (o dalla data indicata)
export async function ordini(env, c, dal) {
  if (!stato(c).ok) return [];
  const da = new Date(dal || Date.now() - 30 * 864e5).toISOString();
  const out = []; let url = `${API}/sell/fulfillment/v1/order?limit=50&filter=${encodeURIComponent(`creationdate:[${da}..]`)}`;
  for (let i = 0; url && i < 10; i++) {
    const j = await chiamaJson(url, { headers: await h(c) }, 'eBay ordini');
    for (const o of j.orders || []) if (o.orderPaymentStatus !== 'PENDING' && o.orderPaymentStatus !== 'FAILED') out.push(normale(o));
    url = j.next || '';
  }
  return out;
}

// codici corriere accettati da eBay (ShippingCarrierCodeType); per gli altri si usa il nome
const CODICI = { BRT: 'BRT', GLS: 'GLS', SDA: 'SDA', Poste: 'PosteItaliane', DHL: 'DHL', UPS: 'UPS', TNT: 'TNT', InPost: 'InPost', FedEx: 'FedEx' };

export async function evadi(env, ordine, opz = {}) {
  const c = opz.conti?.ebay;
  if (!stato(c).ok) throw new Error('eBay non collegato: inserisci le chiavi API in Impostazioni → Marketplace e spedizioni');
  const j = await chiamaJson(`${API}/sell/fulfillment/v1/order/${encodeURIComponent(ordine.rif)}`, { headers: await h(c) }, 'eBay ordine');
  if (j.cancelStatus?.cancelState === 'CANCELED') throw new Error('ordine annullato su eBay: non spedire');
  if (j.cancelStatus?.cancelRequests?.length) throw new Error('il cliente ha chiesto l\'annullamento: decidi prima su eBay');
  if (j.orderFulfillmentStatus === 'FULFILLED' && !opz.ristampa) throw new Error('già segnato come spedito su eBay: usa Ristampa');
  const et = opz.etichetta || (await creaEtichetta(env, opz.conti?.corriere, ordine, opz));
  if (et.indirizzo && !opz.tracking) return { ...et, daConfermare: true, nota: 'Scrivi il tracking: lo mando io a eBay' };
  const trk = opz.tracking || et.tracking, cor = opz.corriere || et.corriere;
  await chiamaJson(`${API}/sell/fulfillment/v1/order/${encodeURIComponent(ordine.rif)}/shipping_fulfillment`, { method: 'POST', headers: await h(c),
    body: JSON.stringify({ lineItems: (j.lineItems || []).map((li) => ({ lineItemId: li.lineItemId, quantity: Number(li.quantity) || 1 })),
      shippedDate: new Date().toISOString(), shippingCarrierCode: CODICI[cor] || cor || 'Other', trackingNumber: String(trk).split(' ')[0] }) }, 'eBay spedizione');
  return { ...et, tracking: trk, corriere: cor, nota: ['Tracciamento inviato a eBay, ordine segnato come spedito', et.nota].filter(Boolean).join(' · '), evaso: { marketplace: true } };
}

// ---------- collegamento (OAuth) ----------
// L'amministratore inserisce Client ID, Client Secret e RuName (developer.ebay.com) in Impostazioni; poi "Collega eBay"
// apre il consenso di eBay e il ritorno salva il refresh token (valido 18 mesi). Nessun segreto passa dall'app.
export const urlConsenso = (c, stato) => `https://auth.ebay.com/oauth2/authorize?client_id=${encodeURIComponent(c.clientId)}&response_type=code&redirect_uri=${encodeURIComponent(c.ruName)}&scope=${encodeURIComponent(SCOPE)}&state=${encodeURIComponent(stato)}&locale=it-IT`;
export async function scambiaCodice(c, code) {
  const j = await chiamaJson(`${API}/identity/v1/oauth2/token`, { method: 'POST',
    headers: { authorization: 'Basic ' + btoa(`${c.clientId}:${c.clientSecret}`), 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: c.ruName }) }, 'eBay collegamento');
  if (!j.refresh_token) throw new Error('eBay non ha restituito il refresh token');
  return { refreshToken: j.refresh_token, scope: SCOPE, collegatoAt: Date.now() };
}

// ---------- Trading API (inserzioni create da file) ----------
const xmlv = (x, tag) => { const m = String(x).match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`)); return m ? m[1] : ''; };
const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
async function trading(c, call, corpo) {
  const r = await fetch(`${API}/ws/api.dll`, { method: 'POST', headers: {
    'X-EBAY-API-IAF-TOKEN': await token(c), 'X-EBAY-API-CALL-NAME': call, 'X-EBAY-API-SITEID': '101', 'X-EBAY-API-COMPATIBILITY-LEVEL': '1193', 'content-type': 'text/xml' },
    body: `<?xml version="1.0" encoding="utf-8"?><${call}Request xmlns="urn:ebay:apis:eBLBaseComponents"><ErrorLanguage>it_IT</ErrorLanguage>${corpo}</${call}Request>` });
  const t = await r.text();
  if (!r.ok || /<Ack>Failure<\/Ack>/.test(t)) throw new Error(`eBay ${call}: ${xmlv(t, 'LongMessage') || xmlv(t, 'ShortMessage') || 'HTTP ' + r.status}`);
  return t;
}

// inserzioni attive: [{ id, sku, qty (disponibile), prezzo (centesimi) }]
export async function inserzioniAttive(c) {
  const out = [];
  for (let pag = 1; pag <= 20; pag++) {
    const t = await trading(c, 'GetMyeBaySelling', `<ActiveList><Include>true</Include><Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>${pag}</PageNumber></Pagination></ActiveList><DetailLevel>ReturnAll</DetailLevel>`);
    const items = String(t).match(/<Item>[\s\S]*?<\/Item>/g) || [];
    for (const it of items) {
      const venduti = Number(xmlv(xmlv(it, 'SellingStatus'), 'QuantitySold')) || 0;
      out.push({ id: xmlv(it, 'ItemID'), sku: xmlv(it, 'SKU'), qty: (Number(xmlv(it, 'Quantity')) || 0) - venduti, disp: Number(xmlv(it, 'QuantityAvailable')) || null,
        prezzo: Math.round(Number(xmlv(xmlv(it, 'SellingStatus'), 'CurrentPrice') || xmlv(it, 'CurrentPrice') || 0) * 100),
        cat: xmlv(xmlv(it, 'PrimaryCategory'), 'CategoryID') || '' });
    }
    const tot = Number(xmlv(xmlv(t, 'PaginationResult'), 'TotalNumberOfPages')) || 1;
    if (pag >= tot) break;
  }
  return out;
}

// porta su eBay le giacenze e i prezzi dell'app. voluti: { SKU normalizzato: { qty, prezzo } }.
// Con quantità 0 l'inserzione resta (esaurita) e torna visibile quando rientra la merce.
// Prezzo eBay = stesso netto del sito (regola marketplace del 25/11, ripristinata il 05/12):
//   netto sito = prezzo − 1,5% − 0,25 € (Stripe); eBay trattiene commissione + 0,35% (adeguamento normativo)
//   anche sulla spedizione pagata dal cliente, più 0,35 € a ordine. Commissione: 6,5% macchine elettriche, 12% giardino, 11% il resto.
const CAT_ELETTRICI = new Set(['168134', '184655', '184654', '177000', '42275', '42284', '632']);
const CAT_GIARDINO = new Set(['71278', '71268', '85915']);
export function prezzoEbay(centSito, cat, spedCent = 0) {
  if (!(centSito > 0)) return 0;
  const f = (CAT_ELETTRICI.has(String(cat)) ? 0.065 : CAT_GIARDINO.has(String(cat)) ? 0.12 : 0.11) + 0.0035;
  const netto = centSito - 0.015 * centSito - 25;
  return Math.max(centSito, Math.ceil((netto + 35 + f * (spedCent || 0)) / (1 - f) - 1e-6));
}

export async function allineaInventario(env, c, voluti, norm) {
  if (!stato(c).ok) return { saltato: 'eBay non collegato' };
  try { await trading(c, 'SetUserPreferences', '<OutOfStockControlPreference>true</OutOfStockControlPreference>'); } catch (e) { /* già attivo o non disponibile */ }
  const attive = await inserzioniAttive(c);
  const cambi = [];
  for (const a of attive) {
    const v = voluti[norm(a.sku)];
    if (!v) continue;
    const qty = Math.max(0, Math.floor(v.qty || 0));
    const disp = a.disp ?? a.qty;
    const prezzo = v.prezzo > 0 ? prezzoEbay(v.prezzo, a.cat, v.sped) : 0;
    if (qty !== disp || (prezzo && Math.abs(prezzo - a.prezzo) >= 1)) cambi.push({ id: a.id, qty, prezzo: prezzo && Math.abs(prezzo - a.prezzo) >= 1 ? prezzo : 0, prima: disp });
  }
  const errori = [];
  for (let i = 0; i < cambi.length; i += 4) {
    const blocco = cambi.slice(i, i + 4).map((x) => `<InventoryStatus><ItemID>${esc(x.id)}</ItemID><Quantity>${x.qty}</Quantity>${x.prezzo ? `<StartPrice>${(x.prezzo / 100).toFixed(2)}</StartPrice>` : ''}</InventoryStatus>`).join('');
    try { await trading(c, 'ReviseInventoryStatus', blocco); } catch (e) { errori.push(e.message); }
  }
  return { attive: attive.length, aggiornate: cambi.length - errori.length * 0, cambi: cambi.slice(0, 50), errori: errori.slice(0, 10), senzaCodice: attive.filter((a) => !voluti[norm(a.sku)]).map((a) => a.sku || a.id).slice(0, 50) };
}
