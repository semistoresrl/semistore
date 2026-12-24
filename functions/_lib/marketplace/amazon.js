// Amazon (Selling Partner API, ordini spediti dal venditore - MFN). Evadere = etichetta col nostro corriere
// + conferma di spedizione con tracking su Amazon (confirmShipment). Gli ordini "Non spediti" entrano da soli in Ordini online.
// Conto: clientId, clientSecret, refreshToken (app SP-API autorizzata dal negozio "SemiStore Casavatore").
// Per nome e indirizzo del cliente Amazon chiede il ruolo "Direct-to-Consumer Shipping": senza, l'ordine entra con città e CAP
// e l'indirizzo completo resta in Seller Central.
import { chiamaJson, eur, attendi } from './comune.js';
import { creaEtichetta } from './corriere.js';

const SP = 'https://sellingpartnerapi-eu.amazon.com';
const IT = 'APJ6JRA9NG5V4';
export const info = { id: 'amazon', nome: 'Amazon', etichettaDalMarketplace: false, pannello: 'https://sellercentral.amazon.it/orders-v3' };
export const stato = (c) => (c?.clientId && c?.clientSecret && c?.refreshToken ? { ok: true, testo: 'Collegato: ordini e conferma spedizione automatici' } : { ok: false, testo: 'Da collegare: in attesa dell\'approvazione del negozio e delle chiavi SP-API' });

const cache = new Map();
async function token(c) {
  const t = cache.get(c.clientId);
  if (t && t.scade > Date.now() + 60000) return t.v;
  const j = await chiamaJson('https://api.amazon.com/auth/o2/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: c.refreshToken, client_id: c.clientId, client_secret: c.clientSecret }) }, 'Amazon accesso');
  cache.set(c.clientId, { v: j.access_token, scade: Date.now() + (Number(j.expires_in) || 3600) * 1000 });
  return j.access_token;
}
async function sp(c, metodo, path, body, tok) {
  for (let i = 0; i < 4; i++) {
    try {
      return await chiamaJson(SP + path, { method: metodo, headers: { 'x-amz-access-token': tok || (await token(c)), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }, 'Amazon');
    } catch (e) { if (e.status === 429 && i < 3) { await attendi(1500 * (i + 1)); continue; } throw e; }
  }
}
// token per i dati del cliente (nome, indirizzo, telefono): se il ruolo non c'è si va avanti senza
async function rdt(c, path) {
  try {
    const j = await sp(c, 'POST', '/tokens/2021-03-01/restrictedDataToken', { restrictedResources: [{ method: 'GET', path, dataElements: ['buyerInfo', 'shippingAddress'] }] });
    return j.restrictedDataToken;
  } catch { return null; }
}

// la provincia arriva a volte come sigla (NA), a volte per esteso (Cuneo): sempre la sigla
const PROV = (() => { const m = {}; for (const x of "AG:agrigento,AL:alessandria,AN:ancona,AO:aosta|valle d'aosta,AR:arezzo,AP:ascoli piceno,AT:asti,AV:avellino,BA:bari,BT:barletta-andria-trani|barletta andria trani,BL:belluno,BN:benevento,BG:bergamo,BI:biella,BO:bologna,BZ:bolzano|bozen,BS:brescia,BR:brindisi,CA:cagliari,CL:caltanissetta,CB:campobasso,CE:caserta,CT:catania,CZ:catanzaro,CH:chieti,CO:como,CS:cosenza,CR:cremona,KR:crotone,CN:cuneo,EN:enna,FM:fermo,FE:ferrara,FI:firenze,FG:foggia,FC:forli-cesena|forlì-cesena|forli cesena,FR:frosinone,GE:genova,GO:gorizia,GR:grosseto,IM:imperia,IS:isernia,SP:la spezia,AQ:l'aquila|aquila,LT:latina,LE:lecce,LC:lecco,LI:livorno,LO:lodi,LU:lucca,MC:macerata,MN:mantova,MS:massa-carrara|massa carrara|massa,MT:matera,ME:messina,MI:milano,MO:modena,MB:monza e della brianza|monza e brianza|monza,NA:napoli,NO:novara,NU:nuoro,OR:oristano,PD:padova,PA:palermo,PR:parma,PV:pavia,PG:perugia,PU:pesaro e urbino|pesaro urbino|pesaro,PE:pescara,PC:piacenza,PI:pisa,PT:pistoia,PN:pordenone,PZ:potenza,PO:prato,RG:ragusa,RA:ravenna,RC:reggio calabria|reggio di calabria,RE:reggio emilia|reggio nell'emilia,RI:rieti,RN:rimini,RM:roma,RO:rovigo,SA:salerno,SS:sassari,SV:savona,SI:siena,SR:siracusa,SO:sondrio,SU:sud sardegna,TA:taranto,TE:teramo,TR:terni,TO:torino,TP:trapani,TN:trento,TV:treviso,TS:trieste,UD:udine,VA:varese,VE:venezia,VB:verbano-cusio-ossola|verbano cusio ossola,VC:vercelli,VR:verona,VV:vibo valentia,VI:vicenza,VT:viterbo".split(',')) { const [k, v] = x.split(':'); for (const n of v.split('|')) m[n] = k; } return m; })();
function siglaProv(s) {
  const t = String(s || '').trim(); if (/^[A-Za-z]{2}$/.test(t)) return t.toUpperCase();
  const n = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(provincia di|prov\.?|citta metropolitana di)\s+/, '').trim();
  return PROV[n] || PROV[t.toLowerCase()] || t.slice(0, 2).toUpperCase();
}

function normale(o, righe) {
  const a = o.ShippingAddress || {};
  const st = o.OrderStatus;
  return {
    canale: 'amazon', canaleNome: 'Amazon', rif: o.AmazonOrderId, at: Date.parse(o.PurchaseDate) || Date.now(),
    stato: st === 'Shipped' ? 'Spedito' : st === 'Pending' ? 'Da confermare' : 'Confermato', annullato: st === 'Canceled',
    cliente: a.Name || o.BuyerInfo?.BuyerName || 'Cliente Amazon', tel: a.Phone || '', email: o.BuyerInfo?.BuyerEmail || '',
    ind: [a.AddressLine1, a.AddressLine2, a.AddressLine3].filter(Boolean).join(', '), cap: a.PostalCode || '', citta: a.City || '', prov: siglaProv(a.StateOrRegion), paese: a.CountryCode || 'IT',
    righe: righe.map((r) => ({ codice: r.SellerSKU || r.ASIN, descr: String(r.Title || '').slice(0, 160), qty: Number(r.QuantityOrdered) || 1, prezzo: eur((Number(r.ItemPrice?.Amount) || 0) / (Number(r.QuantityOrdered) || 1)), lineId: r.OrderItemId })),
    totale: eur(o.OrderTotal?.Amount), spedizione: eur(righe.reduce((s, r) => s + (Number(r.ShippingPrice?.Amount) || 0), 0)), metodo: 'Amazon',
    mp: { righe: righe.map((r) => ({ orderItemId: r.OrderItemId, quantity: Number(r.QuantityOrdered) || 1 })), entro: o.LatestShipDate || '', prime: !!o.IsPrime },
  };
}

export async function ordini(env, c, dal) {
  if (!stato(c).ok) return [];
  const da = new Date(dal || Date.now() - 30 * 864e5).toISOString();
  const base = `/orders/v0/orders?MarketplaceIds=${IT}&FulfillmentChannels=MFN&CreatedAfter=${encodeURIComponent(da)}&OrderStatuses=Unshipped,PartiallyShipped,Shipped,Canceled`;
  const tok = await rdt(c, '/orders/v0/orders');
  const out = []; let next = '';
  for (let i = 0; i < 10; i++) {
    const j = await sp(c, 'GET', base + (next ? '&NextToken=' + encodeURIComponent(next) : ''), null, tok);
    for (const o of j.payload?.Orders || []) {
      const it = await sp(c, 'GET', `/orders/v0/orders/${o.AmazonOrderId}/orderItems`);
      out.push(normale(o, it.payload?.OrderItems || []));
    }
    next = j.payload?.NextToken; if (!next) break;
  }
  return out;
}

const CODICI = { BRT: 'BRT', GLS: 'GLS', SDA: 'SDA', Poste: 'Poste Italiane', DHL: 'DHL', UPS: 'UPS', TNT: 'TNT', InPost: 'InPost', FedEx: 'FedEx' };

export async function evadi(env, ordine, opz = {}) {
  const c = opz.conti?.amazon;
  if (!stato(c).ok) throw new Error('Amazon non collegato: inserisci le chiavi SP-API in Impostazioni → Marketplace e spedizioni');
  await opz.traccia?.('amazon: leggo ordine');
  const j = await sp(c, 'GET', `/orders/v0/orders/${encodeURIComponent(ordine.rif)}`);
  const st = j.payload?.OrderStatus;
  await opz.traccia?.('amazon: stato ' + st);
  if (st === 'Canceled') throw new Error('ordine annullato su Amazon: non spedire');
  if (st === 'Pending') throw new Error('Amazon non ha ancora confermato il pagamento: aspetta');
  if (st === 'Shipped' && !opz.ristampa) throw new Error('già confermato come spedito su Amazon: usa Ristampa');
  const et = opz.etichetta || (await creaEtichetta(env, opz.conti?.corriere, ordine, opz));
  await opz.traccia?.('etichetta: ' + (et.tracking || (et.indirizzo ? 'indirizzo' : '?')));
  if (et.indirizzo && !opz.tracking) return { ...et, daConfermare: true, nota: 'Scrivi il tracking: lo mando io ad Amazon' };
  const trk = opz.tracking || et.tracking, cor = opz.corriere || et.corriere;
  let righe = ordine.mp?.righe;
  if (!righe?.length) righe = ((await sp(c, 'GET', `/orders/v0/orders/${ordine.rif}/orderItems`)).payload?.OrderItems || []).map((r) => ({ orderItemId: r.OrderItemId, quantity: Number(r.QuantityOrdered) || 1 }));
  try { await sp(c, 'POST', `/orders/v0/orders/${encodeURIComponent(ordine.rif)}/shipmentConfirmation`, {
    marketplaceId: IT, packageDetail: { packageReferenceId: '1', carrierCode: CODICI[cor] || cor || 'Other', ...(CODICI[cor] ? {} : { carrierName: cor || 'Corriere' }),
      trackingNumber: String(trk).split(' ')[0], shipDate: new Date().toISOString(), orderItems: righe } }); }
  catch (e) {
    // l'etichetta è già comprata: si salva comunque e il tracking ad Amazon si rimanda con «Scrivi tracking»
    if (et.pdfs?.length || et.pdf) return { ...et, tracking: trk, corriere: cor, daConfermare: true, nota: ['Etichetta creata, ma Amazon non ha accettato il tracciamento (' + String(e.message || e).slice(0, 120) + '): riprova con «Scrivi tracking»', et.nota].filter(Boolean).join(' · ') };
    throw e;
  }
  return { ...et, tracking: trk, corriere: cor, nota: ['Spedizione confermata su Amazon con il tracciamento', et.nota].filter(Boolean).join(' · '), evaso: { marketplace: true } };
}

// ---------- quantità (Listings Items API) ----------
// Porta su Amazon la giacenza dell'app per ogni SKU (lo SKU Amazon è il codice articolo). Il prezzo non si tocca:
// su Amazon vale la regola netto ÷ 0,85 decisa a parte. Serve il ruolo "Product Listing" dell'app SP-API.
const VENDITORE = 'ACW2DE554ENYF';
export async function offerte(c) {
  const out = []; let tok = '';
  for (let i = 0; i < 20; i++) {
    const q = new URLSearchParams({ marketplaceIds: IT, includedData: 'summaries,fulfillmentAvailability,issues', pageSize: '20' });
    if (tok) q.set('pageToken', tok);
    const j = await sp(c, 'GET', `/listings/2021-08-01/items/${c.sellerId || VENDITORE}?${q}`);
    for (const it of j.items || []) {
      const s = (it.summaries || [])[0] || {};
      const fa = (it.fulfillmentAvailability || []).find((f) => f.fulfillmentChannelCode === 'DEFAULT') || {};
      out.push({ sku: it.sku, asin: s.asin, tipo: s.productType, stato: s.status || [], qty: Number(fa.quantity ?? -1), problemi: (it.issues || []).map((x) => `${x.severity}: ${x.message}`).slice(0, 3) });
    }
    tok = j.pagination?.nextToken || ''; if (!tok) break;
  }
  return out;
}
export async function allineaQuantita(env, c, voluti, norm) {
  if (!stato(c).ok) return { saltato: 'Amazon non collegato' };
  const lista = await offerte(c);
  const cambi = [], errori = [];
  for (const o of lista) {
    const v = voluti[norm(o.sku)];
    if (!v || !o.tipo) continue;
    const qty = Math.max(0, Math.floor(v.qty || 0));
    if (qty === o.qty) continue;
    try {
      await sp(c, 'PATCH', `/listings/2021-08-01/items/${c.sellerId || VENDITORE}/${encodeURIComponent(o.sku)}?marketplaceIds=${IT}`,
        { productType: o.tipo, patches: [{ op: 'replace', path: '/attributes/fulfillment_availability', value: [{ fulfillment_channel_code: 'DEFAULT', quantity: qty }] }] });
      cambi.push({ sku: o.sku, prima: o.qty, ora: qty });
    } catch (e) { errori.push(`${o.sku}: ${e.message}`); }
  }
  return { offerte: lista.length, cambi, errori: errori.slice(0, 10), problemi: lista.filter((o) => o.problemi.length).map((o) => ({ sku: o.sku, stato: o.stato, problemi: o.problemi })) };
}

// 05/12: elenco con prezzo, modello di spedizione e quantità, per il controllo generale
export async function offerteDettaglio(c) {
  const out = []; let tok = '';
  for (let i = 0; i < 20; i++) {
    const q = new URLSearchParams({ marketplaceIds: IT, includedData: 'summaries,attributes,fulfillmentAvailability,issues', pageSize: '20' });
    if (tok) q.set('pageToken', tok);
    const j = await sp(c, 'GET', `/listings/2021-08-01/items/${c.sellerId || VENDITORE}?${q}`);
    for (const it of j.items || []) {
      const s = (it.summaries || [])[0] || {}, a = it.attributes || {};
      const fa = (it.fulfillmentAvailability || []).find((f) => f.fulfillmentChannelCode === 'DEFAULT') || {};
      const po = (a.purchasable_offer || [])[0] || {};
      out.push({ sku: it.sku, asin: s.asin, tipo: s.productType, stato: s.status || [], qty: Number(fa.quantity ?? -1),
        prezzo: po.our_price?.[0]?.schedule?.[0]?.value_with_tax ?? null, spedizione: a.merchant_shipping_group?.[0]?.value ?? null,
        problemi: (it.issues || []).map((x) => `${x.severity}: ${x.message}`).slice(0, 3) });
    }
    tok = j.pagination?.nextToken || ''; if (!tok) break;
  }
  return out;
}
export async function impostaOfferta(c, sku, tipo, { prezzo, spedizione } = {}) {
  const patches = [];
  if (prezzo != null) patches.push({ op: 'replace', path: '/attributes/purchasable_offer', value: [{ marketplace_id: IT, currency: 'EUR', our_price: [{ schedule: [{ value_with_tax: Number(prezzo) }] }] }] });
  if (spedizione) patches.push({ op: 'replace', path: '/attributes/merchant_shipping_group', value: [{ marketplace_id: IT, value: spedizione }] });
  if (!patches.length) return { saltato: true };
  return sp(c, 'PATCH', `/listings/2021-08-01/items/${c.sellerId || VENDITORE}/${encodeURIComponent(sku)}?marketplaceIds=${IT}&issueLocale=it_IT`, { productType: tipo, patches });
}

export async function leggiScheda(c, sku) {
  return sp(c, 'GET', `/listings/2021-08-01/items/${c.sellerId || VENDITORE}/${encodeURIComponent(sku)}?marketplaceIds=${IT}&includedData=summaries,attributes,issues&issueLocale=it_IT`);
}
export async function modificaScheda(c, sku, tipo, patches) {
  return sp(c, 'PATCH', `/listings/2021-08-01/items/${c.sellerId || VENDITORE}/${encodeURIComponent(sku)}?marketplaceIds=${IT}&issueLocale=it_IT`, { productType: tipo, patches });
}

// ---------- nuove schede prodotto (Listings Items API) ----------
export async function schemaTipo(c, tipo) {
  const j = await sp(c, 'GET', `/definitions/2020-09-01/productTypes/${encodeURIComponent(tipo)}?marketplaceIds=${IT}&requirements=LISTING&locale=it_IT&sellerId=${c.sellerId || VENDITORE}`);
  const s = await chiamaJson(j.schema.link.resource, {}, 'Amazon schema');
  return { obbligatori: s.required || [], proprieta: Object.keys(s.properties || {}) };
}
export async function creaScheda(c, sku, tipo, attributi, soloVerifica = false, requisiti = 'LISTING') {
  const q = new URLSearchParams({ marketplaceIds: IT, issueLocale: 'it_IT' }); if (soloVerifica) q.set('mode', 'VALIDATION_PREVIEW');
  return sp(c, 'PUT', `/listings/2021-08-01/items/${c.sellerId || VENDITORE}/${encodeURIComponent(sku)}?${q}`, { productType: tipo, requirements: requisiti === 'LISTING_OFFER_ONLY' ? 'LISTING_OFFER_ONLY' : 'LISTING', attributes: attributi });
}

// 12/12: catalogo Amazon (Catalog Items API) per trovare l'ASIN di un articolo e leggere marca e produttore della scheda
export async function cercaCatalogo(c, { ean, parole, marca } = {}) {
  const q = new URLSearchParams({ marketplaceIds: IT, includedData: 'summaries,identifiers', pageSize: '10', locale: 'it_IT' });
  if (ean) { q.set('identifiers', String(ean)); q.set('identifiersType', 'EAN'); }
  else { q.set('keywords', String(parole || '')); if (marca) q.set('brandNames', marca); }
  const j = await sp(c, 'GET', `/catalog/2022-04-01/items?${q}`);
  return (j.items || []).map((x) => { const s = (x.summaries || [])[0] || {}; return { asin: x.asin, nome: s.itemName, marca: s.brand, produttore: s.manufacturer, modello: s.modelNumber, tipo: (x.productTypes || [])[0]?.productType }; });
}
export async function voceCatalogo(c, asin) {
  const q = new URLSearchParams({ marketplaceIds: IT, includedData: 'summaries,attributes,identifiers,productTypes,images', locale: 'it_IT' });
  return sp(c, 'GET', `/catalog/2022-04-01/items/${encodeURIComponent(asin)}?${q}`);
}
