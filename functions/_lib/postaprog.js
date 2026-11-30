// Email programmate (30/11): si scrive adesso e si sceglie quando partire. Solo caselle @semistore.it (Cloudflare + Resend).
// Tabella pmail_prog: una riga per email (attesa → invio → inviata | errore | annullata); il contenuto (testo e allegati) in pmail_prog_parti a pezzi da 900 KB.
// Le email inviate subito con un riferimento (es. avviso o sollecito di una fattura) restano qui come "inviata": è lo storico dei solleciti.
// Chi le fa partire: il Worker semistore-posta ogni 5 minuti (cron) chiama /api/posta/programmate; anche l'app aperta in Posta.
import { cdb, inviaResend, salvaInviata, testoInHtml, DOMINIO } from './postacf.js';
import { indirizzi } from './posta.js';

export const FIRMA = "SEMI STORE · SE.M.I. S.R.L.\nConcessionario DEWALT Lazio, Campania, Molise\nCentro assistenza autorizzato DEWALT · STANLEY · BLACK+DECKER\n\nPunto vendita e laboratorio: Viale G. Marconi 225, 80020 Casavatore (NA)\nTel. 081 553 6604 · WhatsApp +39 375 626 6947 · info@semistore.it\nLun–Ven 8:30–13:00 / 14:30–18:00\n\nNegozio online: https://semistore.it\nAssistenza e stato riparazione: https://semistore.it/assistenza/\nTi siamo stati utili? Lasciaci una recensione: https://search.google.com/local/writereview?placeid=ChIJpQmSJREIOxMRsHBGmNErdn0\nInstagram e TikTok @semistore.it\n\nSE.M.I. S.R.L. – Sede legale: Centro Direzionale Isola E7, 80143 Napoli (NA)\nP.IVA e C.F. 07149740636 – REA NA-583904 – Capitale sociale € 49.000,00 i.v.\nPEC: semi@pec.it\n\nQuesta email e gli eventuali allegati sono riservati e destinati solo alle persone indicate. Se l'hai ricevuta per errore, avvisaci rispondendo e cancellala: è vietato usarla, copiarla o inoltrarla. I dati personali sono trattati secondo il Regolamento UE 2016/679 (GDPR); informativa: https://semistore.it/privacy/";
const PEZZO = 900_000;
let pronto = false;
export async function progDb(env) {
  const d = await cdb(env);
  if (!pronto) {
    try { await d.batch([
      d.prepare(`CREATE TABLE IF NOT EXISTS pmail_prog (id TEXT PRIMARY KEY, casella TEXT, quando INTEGER, stato TEXT, creato INTEGER, chi TEXT, a TEXT, oggetto TEXT, rif TEXT, errore TEXT, inviataAt INTEGER, allegati INTEGER)`),
      d.prepare('CREATE INDEX IF NOT EXISTS pp_stato ON pmail_prog(stato, quando)'),
      d.prepare('CREATE TABLE IF NOT EXISTS pmail_prog_parti (id TEXT, n INTEGER, dati TEXT, PRIMARY KEY (id, n))'),
    ]); } catch (e) { if (!/write limit|read.?only/i.test(String(e && e.message))) throw e; return d; }
    pronto = true;
  }
  return d;
}

// invio vero da una casella @semistore.it: firma, copia in Inviati, "risposto" sull'email a cui si risponde
export async function inviaDaCasella(env, dc, ind, body) {
  const cc = await dc.prepare('SELECT * FROM pcaselle WHERE indirizzo=?').bind(ind).first();
  if (!cc) throw Object.assign(new Error('casella non trovata'), { s: 404 });
  const a = indirizzi(body.a), cc2 = indirizzi(body.cc);
  if (!a.length) throw Object.assign(new Error('scrivi almeno un destinatario'), { s: 400 });
  const allegati = (body.allegati || []).slice(0, 10);
  if (allegati.reduce((s2, x) => s2 + (x.b64 || '').length * 0.75, 0) > 15e6) throw Object.assign(new Error('allegati troppo grandi (max 15 MB in tutto)'), { s: 413 });
  const firma = cc.firma || FIRMA;
  const testo = String(body.testo || '') + (firma ? '\n\n-- \n' + firma : '') + (body.citazione ? '\n\n' + String(body.citazione).split('\n').map((l) => '> ' + l).join('\n') : '');
  const html = testoInHtml(String(body.testo || '')) + (firma ? `<br><div style="font-family:Arial,sans-serif;font-size:12px;color:#555;border-top:1px solid #ddd;padding-top:8px;margin-top:8px">${testoInHtml(firma).replace(/font-size:14px/, 'font-size:12px')}</div>` : '') +
    (body.citazione ? `<br><blockquote style="margin:0 0 0 .8ex;border-left:2px solid #ccc;padding-left:1ex;color:#555">${testoInHtml(String(body.citazione))}</blockquote>` : '');
  const rif = body.rispondi?.messageId ? { 'In-Reply-To': body.rispondi.messageId, References: [body.rispondi.riferimenti, body.rispondi.messageId].filter(Boolean).join(' ') } : {};
  const r = await inviaResend(env, { da: { nome: cc.nome, email: `${ind}@${DOMINIO}` }, a, cc: cc2, oggetto: String(body.oggetto || ''), testo, html, intestazioni: rif, allegati });
  await salvaInviata(dc, { casella: ind, a, cc: cc2, oggetto: String(body.oggetto || ''), testo, html, mid: r.mid, inReplyTo: rif['In-Reply-To'] || '', riferimenti: rif.References || '', allegati });
  if (body.rispondi?.uid) await dc.prepare('UPDATE pmail SET risposto=1 WHERE id=?').bind(String(body.rispondi.uid)).run();
  return { ok: true, copia: 'salvata in Inviati' };
}

const rifTesto = (rif) => (rif && typeof rif === 'object' ? JSON.stringify(rif).slice(0, 2000) : '');
// registra un'email (programmata o già inviata) con il suo riferimento
export async function registra(env, { ind, body, quando, chi, stato }) {
  const d = await progDb(env), id = crypto.randomUUID(), now = Date.now();
  const st = [d.prepare('INSERT INTO pmail_prog (id,casella,quando,stato,creato,chi,a,oggetto,rif,errore,inviataAt,allegati) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(id, ind, quando || now, stato, now, chi || '', String(body.a || '').slice(0, 500), String(body.oggetto || '').slice(0, 300), rifTesto(body.rif), '', stato === 'inviata' ? now : null, (body.allegati || []).length)];
  if (stato === 'attesa') {
    const js = JSON.stringify({ a: body.a, cc: body.cc, oggetto: body.oggetto, testo: body.testo, citazione: body.citazione || '', rispondi: body.rispondi || null, allegati: body.allegati || [] });
    for (let i = 0, n = 0; i < js.length; i += PEZZO, n++) st.push(d.prepare('INSERT INTO pmail_prog_parti (id,n,dati) VALUES (?,?,?)').bind(id, n, js.slice(i, i + PEZZO)));
  }
  for (let i = 0; i < st.length; i += 20) await d.batch(st.slice(i, i + 20));
  return id;
}

export async function elenco(env, { cli, tutte } = {}) {
  const d = await progDb(env);
  const w = cli ? "rif LIKE ?" : tutte ? '1=1' : "(stato IN ('attesa','invio','errore') OR (stato='inviata' AND inviataAt > ?))";
  const b = cli ? ['%"cli":"' + String(cli).replace(/[%_"]/g, '') + '"%'] : tutte ? [] : [Date.now() - 7 * 864e5];
  const r = (await d.prepare(`SELECT id,casella,quando,stato,creato,chi,a,oggetto,rif,errore,inviataAt,allegati FROM pmail_prog WHERE ${w} ORDER BY CASE WHEN stato='attesa' THEN 0 ELSE 1 END, quando DESC LIMIT 300`).bind(...b).all()).results || [];
  return r.map((x) => ({ ...x, rif: x.rif ? JSON.parse(x.rif) : null }));
}

export async function cambia(env, id, azione, quando) {
  const d = await progDb(env);
  const x = await d.prepare('SELECT stato FROM pmail_prog WHERE id=?').bind(id).first();
  if (!x) throw Object.assign(new Error('email programmata non trovata'), { s: 404 });
  if (azione === 'annulla') {
    if (x.stato !== 'attesa' && x.stato !== 'errore') throw Object.assign(new Error('è già partita'), { s: 409 });
    await d.batch([d.prepare("UPDATE pmail_prog SET stato='annullata' WHERE id=?").bind(id), d.prepare('DELETE FROM pmail_prog_parti WHERE id=?').bind(id)]);
  } else if (azione === 'sposta' || azione === 'ora') {
    if (x.stato !== 'attesa' && x.stato !== 'errore') throw Object.assign(new Error('è già partita'), { s: 409 });
    const q = azione === 'ora' ? Date.now() - 1000 : Number(quando);
    if (!q) throw Object.assign(new Error('data mancante'), { s: 400 });
    await d.prepare("UPDATE pmail_prog SET quando=?, stato='attesa', errore='' WHERE id=?").bind(q, id).run();
    if (azione === 'ora') await esegui(env, 5);
  } else throw Object.assign(new Error('azione non valida'), { s: 400 });
  return { ok: true };
}

// manda quelle arrivate all'ora (al massimo `max` per volta); un'email presa da un giro non la riprende un altro (stato 'invio')
export async function esegui(env, max = 10) {
  const d = await progDb(env), now = Date.now();
  // invii rimasti a metà da più di 15 minuti: non si rimandano da soli (potrebbero essere partiti), si segnano da controllare
  await d.prepare("UPDATE pmail_prog SET stato='errore', errore='invio interrotto: controlla in Inviati se è partita, poi rimandala o annullala' WHERE stato='invio' AND inviataAt < ?").bind(now - 15 * 60000).run().catch(() => {});
  const due = (await d.prepare("SELECT id,casella FROM pmail_prog WHERE stato='attesa' AND quando<=? ORDER BY quando LIMIT ?").bind(now, max).all()).results || [];
  let ok = 0, ko = 0;
  for (const x of due) {
    const pr = await d.prepare("UPDATE pmail_prog SET stato='invio', inviataAt=? WHERE id=? AND stato='attesa'").bind(Date.now(), x.id).run();
    if (!pr.meta || !pr.meta.changes) continue;
    try {
      const parti = (await d.prepare('SELECT dati FROM pmail_prog_parti WHERE id=? ORDER BY n').bind(x.id).all()).results || [];
      const body = JSON.parse(parti.map((p) => p.dati).join(''));
      await inviaDaCasella(env, d, x.casella, body);
      await d.batch([d.prepare("UPDATE pmail_prog SET stato='inviata', inviataAt=?, errore='' WHERE id=?").bind(Date.now(), x.id), d.prepare('DELETE FROM pmail_prog_parti WHERE id=?').bind(x.id)]);
      ok++;
    } catch (e) {
      await d.prepare("UPDATE pmail_prog SET stato='errore', errore=? WHERE id=?").bind(String(e.message || e).slice(0, 300), x.id).run();
      ko++;
    }
  }
  return { inviate: ok, errori: ko, inCoda: due.length };
}
