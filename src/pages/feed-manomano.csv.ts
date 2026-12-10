// Catalogo per ManoMano (colonne del modello "products_price_stock_shipment" di ManoMano).
// Solo articoli in negozio (giacenza > 0) con EAN. Prezzo = stesso incasso netto del sito con la commissione
// ManoMano (15%, 12% sulle 5 referenze concordate), mai sotto il prezzo del sito. Spedizione = tariffa Sendcloud del sito.
// Si aggiorna da solo a ogni build (giacenze e prezzi dall'app). Indirizzo: https://semistore.it/feed-manomano.csv
import { pubblicabili } from '../lib/feed';
import foto from '../data/foto.json';
import { pesoSped, costoSpedizione } from '../data/spedizione.js';

const BASE = (import.meta.env.PUBLIC_SITO_URL || 'https://semistore.it').replace(/\/$/, '');
const f = foto as Record<string, boolean | string>;
const TOP = new Set(['DCV584L', 'DCS438N', 'DT6940', 'DWE6423', 'DWE4237']);
const c = (s: unknown) => {
  const v = String(s ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  return /[;"]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
};
const eur = (cent: number) => (cent / 100).toFixed(2);

const COLONNE = ['sku', 'ean', 'sku_manufacturer', 'brand', 'manufacturer', 'merchant_category', 'title', 'description', 'product_url', 'image_1',
  'weight', 'weight_unit', 'product_price_vat_inc', 'retail_price_vat_inc', 'quantity', 'shipping_price_vat_inc', 'carrier_grid_1', 'shipping_time_carrier_grid_1'];

export const GET = () => {
  const lista = pubblicabili().filter((p: any) => p.disponibilita !== 'conferma' && Number(p.giacenza) > 0 && p.ean);
  const righe = lista.map((p: any) => {
    const img = f[p.slug] === true ? `${BASE}/img/prodotti/${p.slug}-800.webp` : String(f[p.slug]);
    const netto = p.prezzo - p.prezzo * 0.015 - 25;
    const com = TOP.has(String(p.modello || '').toUpperCase()) ? 0.12 : 0.15;
    const prezzo = Math.max(p.prezzo, Math.ceil(netto / (1 - com)));
    const kg = pesoSped(p);
    const sped = costoSpedizione(kg, prezzo);
    const desc = [p.sottotitolo, p.descrizione, ...(p.caratteristiche || [])].filter(Boolean).join(' · ');
    return [p.codice || p.modello, p.ean, p.modello, p.marca, p.marca, p.categoria, `${p.marca} ${p.nome}`, desc.slice(0, 3000),
      `${BASE}/prodotti/${p.slug}/`, img, kg, 'kg', eur(prezzo), eur(Math.max(p.prezzoListino || 0, p.prezzo)),
      Math.floor(Number(p.giacenza) || 0), eur(sped), 'Poste Italiane', 2].map(c).join(';');
  });
  const csv = '﻿' + COLONNE.join(';') + '\n' + righe.join('\n') + '\n';
  return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8' } });
};
