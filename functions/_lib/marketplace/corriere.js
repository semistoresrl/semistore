// Corriere di Semi per gli ordini che spediamo noi (sito, WhatsApp, telefono, e i marketplace che non danno l'etichetta).
// Due modi, scelti in Impostazioni → Marketplace e spedizioni:
//  - "sendcloud": un solo account per BRT, GLS, Poste, SDA, InPost… L'etichetta vera, con tracking, la crea Sendcloud.
//  - "indirizzo": nessun contratto collegato. L'app stampa un'etichetta mittente/destinatario e il tracking si scrive a mano.
import { chiamaJson, viaCivico, pesoOrdine } from './comune.js';
import { getImp, setImp } from '../db.js';

const SC = 'https://panel.sendcloud.sc/api/v2';
const auth = (c) => 'Basic ' + btoa(`${c.publicKey}:${c.secretKey}`);

export const nomeCorriere = (c) => (c?.tipo === 'sendcloud' ? 'Sendcloud' : 'Etichetta indirizzo (senza corriere collegato)');
export function statoCorriere(c) {
  if (c?.tipo === 'sendcloud') return c.publicKey && c.secretKey ? { ok: true, testo: 'Sendcloud collegato' + (c.metodoNome ? ' · ' + c.metodoNome : '') } : { ok: false, testo: 'Sendcloud: mancano le chiavi' };
  return { ok: true, testo: 'Stampa etichetta indirizzo, tracking a mano' };
}

// metodi di spedizione disponibili su Sendcloud per l'Italia (per la tendina delle impostazioni)
export async function metodi(c) {
  if (c?.tipo !== 'sendcloud') return [];
  const j = await chiamaJson(`${SC}/shipping_methods${c.mittente ? '?sender_address=' + encodeURIComponent(c.mittente) : ''}`, { headers: { authorization: auth(c) } }, 'Sendcloud');
  return (j.shipping_methods || []).filter((m) => (m.countries || []).some((x) => x.iso_2 === 'IT'))
    .map((m) => ({ id: m.id, nome: m.name, corriere: m.carrier, min: Number(m.min_weight) || 0, max: Number(m.max_weight) || 0, prezzo: (m.countries || []).find((x) => x.iso_2 === 'IT')?.price ?? null }));
}
export async function mittenti(c) {
  if (c?.tipo !== 'sendcloud') return [];
  const j = await chiamaJson(`${SC}/user/addresses/sender`, { headers: { authorization: auth(c) } }, 'Sendcloud');
  return (j.sender_addresses || []).map((a) => ({ id: a.id, nome: [a.company_name, a.street, a.house_number, a.city].filter(Boolean).join(' ') }));
}


// Sendcloud ha un servizio per ogni fascia di peso (es. "Poste … Domicilio 0-2kg", "2-5kg"…): scelto il servizio
// predefinito, per ogni pacco si usa quello della stessa famiglia adatto al peso. Se non si trova, resta quello scelto.
const famiglia = (n) => String(n || '').replace(/\s*\d+(?:[.,]\d+)?\s*-\s*\d+(?:[.,]\d+)?\s*kg\s*$/i, '').trim().toLowerCase();
export async function metodoPerPeso(c, metodo, pesoKg) {
  try {
    const tutti = await metodi(c); const scelto = tutti.find((m) => String(m.id) === String(metodo));
    if (!scelto || (pesoKg > scelto.min - 0.0005 && pesoKg <= scelto.max)) return metodo;
    const f = famiglia(scelto.nome);
    const adatto = tutti.filter((m) => famiglia(m.nome) === f && pesoKg > m.min - 0.0005 && pesoKg <= m.max).sort((a, b) => a.max - b.max)[0];
    return adatto ? adatto.id : metodo;
  } catch { return metodo; }
}

const CORR = { brt: 'BRT', bartolini: 'BRT', gls: 'GLS', gls_it: 'GLS', poste: 'Poste', poste_italiane: 'Poste', sda: 'SDA', dhl: 'DHL', ups: 'UPS', inpost: 'InPost', fedex: 'FedEx', tnt: 'TNT' };
const nomeCor = (code) => { const k = String(code || '').toLowerCase(); return CORR[k] || Object.entries(CORR).find(([x]) => k.includes(x))?.[1] || String(code || '').toUpperCase(); };

// Crea la spedizione e restituisce { pdf, tracking, corriere, trackUrl, rifCorriere } (pdf = Uint8Array, formato A6 10×15)
// oppure { indirizzo:true } se l'etichetta la disegna l'app.
export async function creaEtichetta(env, c, o, opz = {}) {
  if (c?.tipo !== 'sendcloud') return { indirizzo: true };
  if (!c.publicKey || !c.secretKey) throw new Error('Sendcloud non collegato: inserisci le chiavi in Impostazioni → Marketplace e spedizioni');
  let metodo = opz.metodo || c.metodo;
  if (!metodo) throw new Error('Sendcloud: scegli il servizio di spedizione predefinito in Impostazioni → Marketplace e spedizioni');
  for (const [k, t] of [['cliente', 'nome del destinatario'], ['ind', 'indirizzo'], ['cap', 'CAP'], ['citta', 'città']]) if (!String(o[k] || '').trim()) throw new Error('manca ' + t);
  const [via, civ] = viaCivico(o.ind);
  await opz.traccia?.('sendcloud: peso');
  const peso = Number(opz.pesoKg) || (await pesoOrdine(env, o, Number(c.pesoKg) || 2));
  await opz.traccia?.('sendcloud: peso ' + peso);
  const colli = Math.max(1, Math.min(10, parseInt(opz.colli) || 1));
  const totale = (o.righe || []).reduce((a, r) => a + (Number(r.qty) || 0) * (Number(r.prezzo) || 0), 0);
  const parcel = {
    name: String(o.cliente).slice(0, 75), company_name: o.azienda || '', address: via, house_number: civ || 'snc', address_2: o.ind2 || '',
    city: o.citta, postal_code: String(o.cap).trim(), country: o.paese || 'IT', telephone: o.tel || '', email: o.email || '',
    ...(o.prov && (o.paese || 'IT') === 'IT' ? { to_state: String(o.prov).toUpperCase() } : {}),
    weight: (peso / colli).toFixed(3), order_number: o.num || o.rif || '', request_label: true, shipment: { id: Number(metodo) },
    total_order_value_currency: 'EUR', total_order_value: totale.toFixed(2), quantity: colli,
    ...(c.mittente ? { sender_address: Number(c.mittente) } : {}),
  };
  // l'etichetta già creata per lo stesso ordine la ritrova Sendcloud stesso (external_reference_id, risposta 409)
  let pacchi = [];
  if (!pacchi.length) {
    // 01/12: l'account Sendcloud accetta solo l'API v3 (la v2 risponde 403 alla creazione)
    const v3 = await creaV3(c, o, parcel, peso, colli, opz, env);
    if (v3.pdfs) return v3;
    pacchi = v3.pacchi;
  }
  if (!pacchi.length) throw new Error('Sendcloud non ha restituito la spedizione');
  await opz.traccia?.('sendcloud: creata ' + pacchi.map((p) => p.id).join(','));
  const pdfs = [];
  for (const p of pacchi) {
    const url = p.label?.label_printer || (p.documents || []).find((x) => x.type === 'label')?.link;
    if (!url) throw new Error('Sendcloud: etichetta non pronta per la spedizione ' + p.id);
    const r = await fetch(url, { headers: { authorization: auth(c) } });
    if (!r.ok) throw new Error('Sendcloud: etichetta non scaricabile (HTTP ' + r.status + ')');
    pdfs.push(new Uint8Array(await r.arrayBuffer()));
  }
  const p0 = pacchi[0];
  return { pdfs, tracking: pacchi.map((p) => p.tracking_number).filter(Boolean).join(' '), corriere: nomeCor(p0.carrier?.code || p0.carrier),
    trackUrl: p0.tracking_url || '', rifCorriere: pacchi.map((p) => p.id).join(','), pesoKg: peso, colli };
}


// ---------- Sendcloud API v3: sceglie il servizio (stesso corriere di quello predefinito, il più economico) e crea la spedizione ----------
const SC3 = 'https://panel.sendcloud.sc/api/v3';
async function v3json(c, path, corpo, opz, nome) {
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 25000);
  let r, t;
  try {
    r = await fetch(SC3 + path, { method: corpo ? 'POST' : 'GET', headers: { authorization: auth(c), 'content-type': 'application/json', accept: 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined, signal: ctl.signal });
    t = await r.text();
  } catch (e) { await opz.traccia?.(nome + ': nessuna risposta'); throw new Error('Sendcloud non risponde: riprova tra poco'); }
  finally { clearTimeout(timer); }
  await opz.traccia?.(nome + ': ' + r.status + ' ' + t.slice(0, r.ok ? 250 : 1200));
  let j = null; try { j = JSON.parse(t); } catch {}
  return { status: r.status, ok: r.ok, j: j || {}, t };
}
const errV3 = (x) => (x.j?.errors || []).map((e) => [e.title, e.detail, e.source?.pointer && e.source.pointer !== 'non_field_errors' ? '(' + e.source.pointer + ')' : ''].filter(Boolean).join(' ')).join(' · ') || x.j?.message || x.t.slice(0, 200);

async function creaV3(c, o, p, peso, colli, opz, env) {
  const to = { name: p.name, address_line_1: [p.address, p.house_number !== 'snc' ? p.house_number : ''].filter(Boolean).join(' '), house_number: p.house_number !== 'snc' ? p.house_number : undefined,
    address_line_2: p.address_2 || undefined, postal_code: p.postal_code, city: p.city, country_code: p.country,
    ...(p.to_state ? { state_province_code: (p.country === 'IT' ? 'IT-' : '') + p.to_state } : {}), ...(p.telephone ? { phone_number: p.telephone } : {}), ...(p.email ? { email: p.email } : {}), ...(p.company_name ? { company_name: p.company_name } : {}) };
  const pesoCollo = (peso / colli).toFixed(3);
  // misure del collo (alcuni corrieri le vogliono, es. Poste): da quelle scritte nell'evasione o standard per fascia di peso
  const kgC = peso / colli;
  const [L, W, H] = opz.misure || (kgC <= 2 ? [30, 20, 12] : kgC <= 5 ? [40, 30, 20] : kgC <= 10 ? [50, 40, 30] : kgC <= 20 ? [60, 40, 40] : kgC <= 30 ? [80, 50, 40] : [100, 60, 50]);
  const misure = { length: String(L), width: String(W), height: String(H), unit: 'cm' };
  // servizio: si cerca tra le opzioni v3 per questo pacco, stesso corriere del servizio scelto nelle impostazioni, il più economico
  const so = await v3json(c, '/shipping-options', { from_address: { country_code: 'IT', postal_code: '80020' }, to_address: { country_code: to.country_code, postal_code: to.postal_code, city: to.city },
    parcels: Array.from({ length: colli }, () => ({ weight: { value: pesoCollo, unit: 'kg' }, dimensions: misure })), calculate_quotes: true }, opz, 'sendcloud opzioni');
  if (!so.ok) throw new Error('Sendcloud (servizi): ' + errV3(so));
  const tutte = so.j.data || [];
  await opz.traccia?.('sendcloud: servizi ' + tutte.map((x) => x.code + ' ' + (x.quotes?.[0]?.price?.total?.value ?? '?') + (x.requirements?.is_service_point_required ? ' SP' : '')).join(' | ').slice(0, 1500));
  // solo pacchi ritirati da noi e consegnati a domicilio: niente lettere, punti di ritiro, uffici postali o consegna allo sportello (dropoff)
  const opzioni = tutte.filter((x) => String(x.carrier?.code || '') !== 'sendcloud' && !/letter/i.test(x.code) && !x.requirements?.is_service_point_required
    && !/service_point|shop2shop|locker|dropoff|puntoposte|postoffice|test_carrier/i.test(x.code));
  if (!opzioni.length) throw new Error('Sendcloud: nessun servizio a domicilio disponibile per questo pacco (' + pesoCollo + ' kg)');
  const voluto = String(c.metodoNome || '').toLowerCase();
  const corr = (x) => String(x.carrier?.code || '').toLowerCase();
  const stessoCorriere = opzioni.filter((x) => voluto && (voluto.includes(corr(x).split('_')[0]) || voluto.includes(String(x.carrier?.name || '').toLowerCase().split(' ')[0])));
  // stesso corriere e, se c'è, stesso prodotto (es. "business standard") del servizio scelto nelle impostazioni
  const parole = voluto.replace(/\d.*$/, '').split(/\s+/).filter((w) => w.length > 3);
  const somiglia = (x) => parole.filter((w) => (String(x.name || '') + ' ' + x.code).toLowerCase().includes(w)).length;
  const prezzo = (x) => Number(x.quotes?.[0]?.price?.total?.value ?? 1e9);
  if (voluto && !stessoCorriere.length) throw new Error('Sendcloud: il corriere scelto nelle impostazioni (' + c.metodoNome + ') non ha servizi a domicilio per questo pacco');
  const scelta = (stessoCorriere.length ? stessoCorriere : opzioni).sort((a, b) => somiglia(b) - somiglia(a) || prezzo(a) - prezzo(b))[0];
  await opz.traccia?.('sendcloud: servizio ' + scelta.code + ' (' + (scelta.name || '') + ') ' + (prezzo(scelta) < 1e9 ? prezzo(scelta) + ' €' : ''));
  const corpo = {
    label_details: { mime_type: 'application/pdf', dpi: 72 },
    from_address: c.mittente ? { sender_address_id: Number(c.mittente) } : { name: 'SE.M.I. S.R.L.', company_name: 'Semi Store', address_line_1: 'Viale G. Marconi 225', house_number: '225', postal_code: '80020', city: 'Casavatore', country_code: 'IT', phone_number: '+390815536604', email: 'info@semistore.it' },
    to_address: to,
    ship_with: { type: 'shipping_option_code', properties: { shipping_option_code: scelta.code, ...(scelta.contract?.id ? { contract_id: scelta.contract.id } : {}) } },
    order_number: p.order_number || undefined, external_reference_id: 'semi-' + (o.id || p.order_number),
    total_order_price: { currency: 'EUR', value: p.total_order_value },
    parcels: Array.from({ length: colli }, () => ({ weight: { value: pesoCollo, unit: 'kg' }, dimensions: misure })),
  };
  const r = await v3json(c, '/shipments/announce', corpo, opz, 'sendcloud crea');
  if (!r.ok && r.status !== 409) throw new Error('Sendcloud: ' + errV3(r));
  const d = r.j.data || {};
  const pacchi = d.parcels || [];
  if (!pacchi.length) throw new Error('Sendcloud non ha restituito la spedizione');
  const pdfs = [];
  for (const x of pacchi) {
    if (x.label_file) { pdfs.push(Uint8Array.from(atob(x.label_file), (ch) => ch.charCodeAt(0))); continue; }
    const link = (x.documents || []).find((z) => z.type === 'label')?.link;
    if (!link) throw new Error('Sendcloud: etichetta non pronta per la spedizione ' + x.id);
    const lr = await fetch(link, { headers: { authorization: auth(c), accept: 'application/pdf' } });
    if (!lr.ok) throw new Error('Sendcloud: etichetta non scaricabile (HTTP ' + lr.status + ')');
    pdfs.push(new Uint8Array(await lr.arrayBuffer()));
  }
  const p0 = pacchi[0];
  // ritiro automatico del corriere: uno al giorno per corriere, prenotato alla prima etichetta
  let ritiro = '';
  try { ritiro = await prenotaRitiro(env, c, d.carrier?.code || scelta.carrier?.code, scelta.contract?.id, colli, peso, { ...opz, tracking: pacchi.map((x) => x.tracking_number).filter(Boolean)[0] }); } catch (e) { ritiro = 'Ritiro non prenotato: ' + String(e.message || e).slice(0, 140); }
  return { pdfs, tracking: pacchi.map((x) => x.tracking_number).filter(Boolean).join(' '), corriere: nomeCor(d.carrier?.code || scelta.carrier?.code), trackUrl: p0.tracking_url || '',
    rifCorriere: pacchi.map((x) => x.id).join(','), pesoKg: peso, colli, nota: ritiro };
}


// ---------- Ritiro automatico (Sendcloud API v3 /pickups) ----------
// Alla prima etichetta di un corriere si prenota il ritiro in negozio: oggi pomeriggio se l'etichetta è fatta entro le 12
// di un giorno feriale, altrimenti il primo giorno feriale dopo. Un ritiro per corriere e per giorno: il corriere prende tutti i pacchi.
const RITIRO_CODICE = (cod) => { const k = String(cod || '').toLowerCase(); if (k.startsWith('poste')) return 'poste_it_delivery'; if (k.startsWith('brt') || k.includes('bartolini')) return 'brt'; if (k.startsWith('gls')) return 'gls_it'; if (k.startsWith('ups')) return 'ups'; if (k.startsWith('dhl_express')) return 'dhl_express'; if (k.startsWith('dhl')) return 'dhl'; if (k.startsWith('fedex')) return 'fedex'; return ''; };
function roma(t = Date.now()) { const d = new Date(new Date(t).toLocaleString('en-US', { timeZone: 'Europe/Rome' })); return d; }
function offsetRoma(giorno) { const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', hourCycle: 'h23' }).format(new Date(giorno + 'T12:00:00Z'))) - 12; return (h >= 0 ? '+' : '-') + String(Math.abs(h)).padStart(2, '0') + ':00'; }
const FESTE = ['01-01', '01-06', '04-25', '05-01', '06-02', '08-15', '11-01', '12-08', '12-25', '12-26'];
function giornoRitiro() {
  let d = roma(), ora = d.getHours() * 60 + d.getMinutes();
  const feriale = (x) => x.getDay() !== 0 && x.getDay() !== 6 && !FESTE.includes(String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'));
  if (feriale(d) && ora < 12 * 60) return { giorno: d.toISOString().slice(0, 10).replace(/.*/, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`), oggi: true };
  do { d = new Date(d.getTime() + 864e5); } while (!feriale(d));
  return { giorno: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, oggi: false };
}
export async function prenotaRitiro(env, c, carrier, contratto, colli, peso, opz = {}) {
  if (c?.ritiroAuto === false) return '';
  const cod = RITIRO_CODICE(carrier); if (!cod) return 'Ritiro: questo corriere non si prenota in automatico, portalo al punto di consegna';
  const { giorno, oggi } = giornoRitiro(); const chiave = giorno + ':' + cod;
  const reg = (await getImp(env, 'ritiri')) || {};
  for (const k of Object.keys(reg)) if (k.slice(0, 10) < giorno) delete reg[k]; // si tengono solo i ritiri da oggi in poi
  if (reg[chiave]?.id && reg[chiave].stato !== 'FAILED') { reg[chiave].colli = (reg[chiave].colli || 0) + colli; await setImp(env, 'ritiri', reg); return `Ritiro ${nomeCor(cod)} già prenotato per ${giorno.split('-').reverse().join('/')}: il pacco va con gli altri`; }
  const off = offsetRoma(giorno);
  const fasce = oggi ? [[`${giorno}T14:00:00${off}`, `${giorno}T18:00:00${off}`]] : ['brt', 'gls_it', 'ups'].includes(cod) ? [[`${giorno}T09:00:00${off}`, `${giorno}T13:00:00${off}`], [`${giorno}T14:30:00${off}`, `${giorno}T18:00:00${off}`]] : [[`${giorno}T09:00:00${off}`, `${giorno}T18:00:00${off}`]];
  const corpo = { carrier_code: cod, ...(contratto ? { contract_id: Number(contratto) } : {}), reference: opz.tracking || 'SEMI-' + giorno, // Poste vuole il tracking come riferimento per il ritiro di un pacco
    address: { name: 'SE.M.I. S.R.L.', company_name: 'Semi Store', address_line_1: 'Viale Guglielmo Marconi', house_number: '225', postal_code: '80020', city: 'Casavatore', country_code: 'IT', state_province_code: 'IT-NA', phone_number: '+390815536604', email: 'info@semistore.it' },
    time_slots: fasce.map(([a, b]) => ({ start_at: a, end_at: b })),
    items: [{ quantity: Math.max(1, colli), container_type: 'parcel', total_weight: { value: Math.max(0.1, peso).toFixed(2), unit: 'kg' } }],
    special_instructions: 'Semi Store, Viale Marconi 225. Orari 8:30-13 / 14:30-18' };
  const r = await v3json(c, '/pickups', corpo, opz, 'sendcloud ritiro');
  if (!r.ok) throw new Error(errV3(r));
  reg[chiave] = { id: r.j.data?.id, stato: r.j.data?.status, colli, at: Date.now() };
  await setImp(env, 'ritiri', reg);
  return `Ritiro ${nomeCor(cod)} prenotato in automatico per ${oggi ? 'oggi pomeriggio' : giorno.split('-').reverse().join('/')}`;
}

// stato di un ritiro prenotato (ANNOUNCING → CREATED/ACCEPTED, oppure FAILED con il motivo)
export async function statoRitiro(c, id) {
  const r = await v3json(c, '/pickups/' + encodeURIComponent(id), null, {}, 'sendcloud ritiro stato');
  if (!r.ok) throw new Error(errV3(r));
  const d = r.j.data || {};
  return { id: d.id, stato: d.status, motivo: d.status_details || d.error || d.errors || null, fasce: d.time_slots, corriere: d.carrier_code, numero: d.tracking_number || d.carrier_reference || '' };
}
