# Reel 1080x1920 "Idraulico? Se nel furgone ti manca uno di questi 3, lavori il doppio" (07/12/2026)
# Stesso stile di reel_muratore_cantiere.py (prezzi solo in chiusura).
# Prezzi ONSITE dal sito (src/data/prodotti.json, 07/12): DCD703NT 202 €, DCS369NT 233 €, DCV517N 181 € solo corpo.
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

TRA = 'dewalt-trapano-avvitatore-multitesta-12v-xr-dcd703nt-800.webp'
SEG = 'dewalt-sega-universale-compatta-18v-motore-brushless-dcs369nt-800.webp'
ASP = 'dewalt-aspiratore-compatto-xr-dcv517n-800.webp'
page('id-s0', W, H, bar(0) + LOGO + card(TRA, 60, 340, 310, -6) + card(SEG, 385, 300, 310, 3) + card(ASP, 710, 350, 310, 7) + """
<div style="position:absolute;left:70px;right:70px;bottom:450px">
 <div style="display:inline-block;background:#f5b800;color:#15171a;font-weight:900;font-size:48px;padding:8px 26px;border-radius:12px;transform:skewX(-8deg)">PER IDRAULICI</div>
 <div style="font-weight:900;font-size:100px;line-height:.96;margin-top:28px">Se nel furgone<br>ti manca uno<br>di questi <span class=y>3</span>…</div>
 <div style="font-weight:800;font-size:56px;line-height:1.1;margin-top:30px;color:#d6d7d9">…stai lavorando il <span class=y>doppio</span> 👇</div>
</div>""" + FOOT)
page('id-s1', W, H, scheda(1, 'N° 1 · MULTITESTA 12V DCD703', 'Sotto il lavello<br><span class=y>ci arrivi</span>', 'Trapano avvitatore a teste<br>intercambiabili: fori e viti dove<br>il trapano normale non entra.', TRA))
page('id-s2', W, H, scheda(2, 'N° 2 · GATTUCCIO DCS369', 'Tubi tagliati<br><span class=y>con una mano</span>', 'Sega universale compatta 18V,<br>1,4 kg: metallo e plastica<br>anche nei punti più stretti.', SEG))
page('id-s3', W, H, scheda(3, 'N° 3 · ASPIRATORE DCV517', 'L\'acqua nei tubi?<br><span class=y>Non più a terra</span>', 'Aspira polveri e liquidi,<br>a batteria 18V XR:<br>lasci il bagno pulito.', ASP))
page('id-s4', W, H, bar(4) + LOGO + """
<div style="position:absolute;left:70px;right:70px;top:330px;font-size:230px;line-height:1">💧</div>
<div style="position:absolute;left:70px;right:70px;bottom:450px">
 <div style="display:inline-block;background:#f5b800;color:#15171a;font-weight:900;font-size:44px;padding:8px 26px;border-radius:12px;transform:skewX(-8deg)">REGOLA DA CANTIERE</div>
 <div style="font-weight:900;font-size:84px;line-height:1;margin-top:28px">Prima di forare,<br>sai cosa passa<br>dentro quel <span class=y>muro</span>?</div>
 <div style="font-weight:700;font-size:48px;line-height:1.18;color:#d6d7d9;margin-top:30px">Controlla tubi e cavi prima del foro.<br><b style="color:#fff">Un buco sbagliato</b> = un allagamento<br>e un cliente che non ti richiama.</div>
</div>""" + FOOT)
page('id-s5', W, H, bar(5) + LOGO + """
<div style="position:absolute;left:70px;right:70px;top:320px">
 <div style="font-weight:900;font-size:96px;line-height:.98">💬 <span class=y>Commenta</span></div>
 <div style="font-weight:800;font-size:62px;line-height:1.1;margin-top:30px">Quale ti manca?<br>1, 2 o 3</div>
 <div style="font-weight:700;font-size:46px;color:#d6d7d9;margin-top:26px">🔧 Tagga l'idraulico che sotto il lavello ci lascia la schiena</div>
</div>
<div style="position:absolute;left:70px;right:70px;bottom:450px;border-top:4px solid #f5b800;padding-top:40px">
 <div style="font-weight:800;font-size:44px;line-height:1.35">Multitesta <span class=y>202 €</span> · Gattuccio <span class=y>233 €</span><br>Aspiratore <span class=y>181 €</span> <span style="font-size:34px;color:#d6d7d9">(solo corpo)</span></div>
 <div style="font-weight:700;font-size:40px;color:#d6d7d9;margin-top:22px">IVA inclusa su semistore.it<br>WhatsApp 375 626 6947<br>📍 Viale Marconi 225, Casavatore</div>
</div>
<div style="position:absolute;left:70px;right:70px;bottom:350px;font-size:32px;font-weight:600;color:#9a9ca1">Concessionario DEWALT · Assistenza autorizzata dal 1997</div>""")
dur = [2.6, 2.7, 2.7, 2.7, 3.0, 3.6]
args, filt = [], []
for i, d in enumerate(dur):
    args += ['-loop', '1', '-t', str(d), '-i', str(OUT / f'id-s{i}.png')]
    fr = int(d * 30)
    filt.append(f"[{i}:v]scale=2160:3840,zoompan=z='1+0.035*on/{fr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={fr}:s={W}x{H}:fps=30,setsar=1[v{i}]")
filt.append(''.join(f'[v{i}]' for i in range(len(dur))) + f'concat=n={len(dur)}:v=1:a=0[v]')
dest = D.parents[1] / 'public/social/2026-12-07'; dest.mkdir(parents=True, exist_ok=True)
subprocess.run(['ffmpeg', '-y', *args, '-f', 'lavfi', '-t', str(sum(dur)), '-i', 'anullsrc=r=44100:cl=stereo',
                '-filter_complex', ';'.join(filt), '-map', '[v]', '-map', f'{len(dur)}:a', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p',
                '-profile:v', 'high', '-crf', '24', '-c:a', 'aac', '-shortest', '-movflags', '+faststart',
                str(dest / 'reel-idraulico-furgone.mp4')], check=True, capture_output=True)
subprocess.run(['ffmpeg', '-y', '-i', str(OUT / 'id-s0.png'), '-q:v', '3', str(dest / 'reel-copertina.jpg')], check=True, capture_output=True)
print('ok')
