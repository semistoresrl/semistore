# Reel 1080x1920 "Cartongessista? Se nel furgone ti manca uno di questi 3, lavori il doppio" (21/12/2026)
# Stesso stile di reel_idraulico_furgone.py (prezzi solo in chiusura).
# Prezzi ONSITE dal sito (src/data/prodotti.json, 21/12): DCF620NT 233 €, DCN890N 752 €, DCE089NG18 642 € solo corpo.
# Prima: copiare qui logo.svg e le 3 foto prodotto -800.webp da public/img/prodotti/
import subprocess, pathlib
exec(open(pathlib.Path(__file__).resolve().parent.joinpath('gen.py')).read().split('# ---------- 1.')[0])
W, H = 1080, 1920
TOT = 6
def bar(n): return f'<div style="position:absolute;left:70px;right:70px;top:110px;display:flex;gap:12px">' + ''.join(f'<div style="flex:1;height:10px;border-radius:5px;background:{"#f5b800" if k <= n else "#3a3d42"}"></div>' for k in range(TOT)) + '</div>'
FOOT = '<div style="position:absolute;left:70px;right:70px;bottom:350px;font-size:32px;font-weight:600;color:#9a9ca1">Centro assistenza autorizzato DEWALT · Casavatore (NA)</div>'
LOGO = f'<div style="position:absolute;left:70px;top:170px">{wm(58)}</div>'
def card(img, left, top, size, rot=0):
    return f'<div style="position:absolute;left:{left}px;top:{top}px;width:{size}px;height:{size}px;border-radius:36px;background:#fff;overflow:hidden;box-shadow:0 30px 60px rgba(0,0,0,.5);transform:rotate({rot}deg)"><img src="{img}" style="width:100%;height:100%;object-fit:contain"></div>'
def scheda(n, tag, titolo, testo, img):
    return bar(n) + LOGO + card(img, (W-560)//2, 300, 560) + f"""
<div style="position:absolute;left:70px;right:70px;bottom:450px">
 <div style="display:inline-block;background:#f5b800;color:#15171a;font-weight:900;font-size:44px;padding:8px 26px;border-radius:12px;transform:skewX(-8deg)">{tag}</div>
 <div style="font-weight:900;font-size:92px;line-height:.98;margin-top:28px">{titolo}</div>
 <div style="font-weight:700;font-size:48px;line-height:1.18;color:#d6d7d9;margin-top:30px">{testo}</div>
</div>""" + FOOT

AVV = 'dewalt-avvitatore-per-cartongesso-18v-dcf620nt-800.webp'
CHI = 'dewalt-chiodatrice-per-cemento-18v-brushless-dcn890n-800.webp'
LAS = 'dewalt-laser-multilinea-con-raggio-verde-proietta-tre-linee-a-360-2-vertica-dce089ng18-800.webp'
page('cg-s0', W, H, bar(0) + LOGO + card(AVV, 60, 340, 310, -6) + card(CHI, 385, 300, 310, 3) + card(LAS, 710, 350, 310, 7) + """
<div style="position:absolute;left:70px;right:70px;bottom:450px">
 <div style="display:inline-block;background:#f5b800;color:#15171a;font-weight:900;font-size:48px;padding:8px 26px;border-radius:12px;transform:skewX(-8deg)">PER CARTONGESSISTI</div>
 <div style="font-weight:900;font-size:100px;line-height:.96;margin-top:28px">Se nel furgone<br>ti manca uno<br>di questi <span class=y>3</span>…</div>
 <div style="font-weight:800;font-size:56px;line-height:1.1;margin-top:30px;color:#d6d7d9">…stai lavorando il <span class=y>doppio</span> 👇</div>
</div>""" + FOOT)
page('cg-s1', W, H, scheda(1, 'N° 1 · AVVITATORE DCF620', 'Ogni vite<br><span class=y>a filo</span>', 'Battuta di profondità regolabile:<br>la vite non sfonda la carta<br>e non resta fuori. Meno stucco.', AVV))
page('cg-s2', W, H, scheda(2, 'N° 2 · CHIODATRICE DCN890', 'Guide fissate<br><span class=y>senza tasselli</span>', 'Su cemento e acciaio, a batteria:<br>niente foro, niente tassello.<br>Un colpo e la guida è ferma.', CHI))
page('cg-s3', W, H, scheda(3, 'N° 3 · LASER VERDE DCE089', 'Pareti a piombo<br><span class=y>al primo colpo</span>', '3 linee a 360°: tracci guide<br>a pavimento e soffitto<br>in un attimo, anche da solo.', LAS))
page('cg-s4', W, H, bar(4) + LOGO + """
<div style="position:absolute;left:70px;right:70px;top:330px;font-size:230px;line-height:1">📏</div>
<div style="position:absolute;left:70px;right:70px;bottom:450px">
 <div style="display:inline-block;background:#f5b800;color:#15171a;font-weight:900;font-size:44px;padding:8px 26px;border-radius:12px;transform:skewX(-8deg)">REGOLA DA CANTIERE</div>
 <div style="font-weight:900;font-size:84px;line-height:1;margin-top:28px">La vite giusta<br>sul profilo <span class=y>giusto</span></div>
 <div style="font-weight:700;font-size:48px;line-height:1.18;color:#d6d7d9;margin-top:30px">Profili sottili: vite <b style="color:#fff">punta ago</b>.<br>Profili spessi: <b style="color:#fff">punta trapano</b>.<br>Vite sbagliata = gira a vuoto<br>e la lastra balla.</div>
</div>""" + FOOT)
page('cg-s5', W, H, bar(5) + LOGO + """
<div style="position:absolute;left:70px;right:70px;top:320px">
 <div style="font-weight:900;font-size:96px;line-height:.98">💬 <span class=y>Commenta</span></div>
 <div style="font-weight:800;font-size:62px;line-height:1.1;margin-top:30px">Quale ti manca?<br>1, 2 o 3</div>
 <div style="font-weight:700;font-size:46px;color:#d6d7d9;margin-top:26px">🔧 Tagga il collega che fissa ancora le guide col tassello</div>
</div>
<div style="position:absolute;left:70px;right:70px;bottom:450px;border-top:4px solid #f5b800;padding-top:40px">
 <div style="font-weight:800;font-size:44px;line-height:1.35">Avvitatore <span class=y>233 €</span> · Laser <span class=y>642 €</span><br>Chiodatrice <span class=y>752 €</span> <span style="font-size:34px;color:#d6d7d9">(solo corpo)</span></div>
 <div style="font-weight:700;font-size:40px;color:#d6d7d9;margin-top:22px">IVA inclusa su semistore.it<br>WhatsApp 375 626 6947<br>📍 Viale Marconi 225, Casavatore</div>
</div>
<div style="position:absolute;left:70px;right:70px;bottom:350px;font-size:32px;font-weight:600;color:#9a9ca1">Concessionario DEWALT · Assistenza autorizzata dal 1997</div>""")
dur = [2.6, 2.7, 2.7, 2.7, 3.0, 3.6]
args, filt = [], []
for i, d in enumerate(dur):
    args += ['-loop', '1', '-t', str(d), '-i', str(OUT / f'cg-s{i}.png')]
    fr = int(d * 30)
    filt.append(f"[{i}:v]scale=2160:3840,zoompan=z='1+0.035*on/{fr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={fr}:s={W}x{H}:fps=30,setsar=1[v{i}]")
filt.append(''.join(f'[v{i}]' for i in range(len(dur))) + f'concat=n={len(dur)}:v=1:a=0[v]')
dest = D.parents[1] / 'public/social/2026-12-21'; dest.mkdir(parents=True, exist_ok=True)
subprocess.run(['ffmpeg', '-y', *args, '-f', 'lavfi', '-t', str(sum(dur)), '-i', 'anullsrc=r=44100:cl=stereo',
                '-filter_complex', ';'.join(filt), '-map', '[v]', '-map', f'{len(dur)}:a', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p',
                '-profile:v', 'high', '-crf', '24', '-c:a', 'aac', '-shortest', '-movflags', '+faststart',
                str(dest / 'reel-cartongessista.mp4')], check=True, capture_output=True)
subprocess.run(['ffmpeg', '-y', '-i', str(OUT / 'cg-s0.png'), '-q:v', '3', str(dest / 'reel-copertina.jpg')], check=True, capture_output=True)
print('ok')
