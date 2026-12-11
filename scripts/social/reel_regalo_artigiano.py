# Reel 1080x1920 "Regalo per chi lavora con gli utensili: 4 errori" (11/12/2026)
# Copia di reel_sega_circolare.py: foto prodotto (fondo bianco) su riquadro bianco arrotondato.
# Prima: copiare qui logo.svg e le foto da public/img/prodotti (file *-800.webp) come:
# f1 dcf850nt, f2 dcb184, f3 dcd805nt, f4 dwst83344-1 (TSTAK I), f5 dt70712, f6 dcg405nt
import subprocess, pathlib
exec(open(pathlib.Path(__file__).resolve().parent.joinpath('gen.py')).read().split('# ---------- 1.')[0])
W, H = 1080, 1920

def card(img, w, h, left, top, rot=0):
    return (f'<div style="position:absolute;left:{left}px;top:{top}px;width:{w}px;height:{h}px;background:#fff;border-radius:36px;'
            f'transform:rotate({rot}deg);box-shadow:0 30px 60px rgba(0,0,0,.55);display:grid;place-items:center;overflow:hidden">'
            f'<img src="{img}" style="max-width:88%;max-height:88%;mix-blend-mode:multiply"></div>')

def frame(n, tot, num, titolo, testo, img):
    bar = ''.join(f'<div style="flex:1;height:10px;border-radius:5px;background:{"#f5b800" if k <= n else "#3a3d42"}"></div>' for k in range(tot))
    tag = f'<div style="display:inline-block;background:#f5b800;color:#15171a;font-weight:900;font-size:46px;padding:8px 26px;border-radius:12px;transform:skewX(-8deg)">ERRORE N° {num}</div>' if num else ''
    return f"""<div style="position:absolute;left:70px;right:70px;top:110px;display:flex;gap:12px">{bar}</div>
<div style="position:absolute;left:70px;top:170px">{wm(58)}</div>
{card(img, 680, 530, 200, 290, -2)}
<div style="position:absolute;left:70px;right:70px;bottom:450px">
 {tag}
 <div style="font-weight:900;font-size:96px;line-height:.98;letter-spacing:-.01em;margin-top:30px">{titolo}</div>
 <div style="font-weight:700;font-size:50px;line-height:1.15;color:#d6d7d9;margin-top:34px">{testo}</div>
</div>
<div style="position:absolute;left:70px;right:70px;bottom:350px;font-size:32px;font-weight:600;color:#9a9ca1">Centro assistenza autorizzato DEWALT · Casavatore (NA)</div>"""

scene = [
 (0, "Devi fare un <span class=y>regalo</span><br>a chi lavora con<br>gli utensili?", "4 errori che fanno quasi tutti.<br>Mandalo a chi te lo deve fare 🎁👇", 'f1.webp'),
 (1, "Sbagliare<br><span class=y>la batteria</span>", "Prima scopri che batterie usa.<br>Ha DEWALT 18V XR? Prendi 18V XR:<br>stesse batterie, niente doppioni.", 'f2.webp'),
 (2, "Prendere il kit<br><span class=y>che non serve</span>", "Se le batterie le ha già, scegli<br>il \"solo corpo\": costa meno<br>e gli dai l'utensile che gli manca.", 'f3.webp'),
 (3, "L'attrezzo<br><span class=y>da hobby</span>", "Chi ci lavora tutti i giorni ha bisogno<br>di un utensile professionale,<br>con ricambi e assistenza.", 'f6.webp'),
 (4, "Pensare che serva<br><span class=y>spendere tanto</span>", "Punte, inserti, una valigetta:<br>cose che finisce o perde sempre.<br>Le usa dal giorno dopo.", 'f5.webp'),
]
for i, (num, t, s, img) in enumerate(scene):
    page(f'reel11-s{i}', W, H, frame(i, 6, num, t, s, img))

def riga(nome, prezzo):
    return (f'<div style="display:flex;justify-content:space-between;align-items:baseline;gap:20px;padding:14px 0;border-bottom:2px solid #33363b">'
            f'<span style="font-weight:700;font-size:42px;line-height:1.1">{nome}</span>'
            f'<span style="font-weight:900;font-size:52px;color:#f5b800;white-space:nowrap">{prezzo}</span></div>')

page('reel11-s5', W, H, f"""<div style="position:absolute;left:70px;right:70px;top:110px;display:flex;gap:12px">{''.join('<div style="flex:1;height:10px;border-radius:5px;background:#f5b800"></div>' for _ in range(6))}</div>
<div style="position:absolute;left:70px;top:170px">{wm(58)}</div>
<div style="position:absolute;left:70px;right:70px;top:300px">
 <div style="font-weight:900;font-size:84px;line-height:1">Idee <span class=y>che usa<br>davvero</span> 🎁</div>
</div>
<div style="position:absolute;left:70px;right:70px;top:520px">
 {riga('Set 19 pz forare/avvitare muratura', '37 €')}
 {riga('Valigetta TSTAK I', '55 €')}
 {riga('Batteria 18V XR 5 Ah', '155 €')}
 {riga('Avvitatore a impulsi DCF850<br><span style="font-size:32px;color:#9a9ca1">solo corpo</span>', '213 €')}
 <div style="font-size:30px;font-weight:600;color:#9a9ca1;margin-top:14px">Prezzi IVA inclusa su semistore.it e in negozio</div>
</div>
{card('f4.webp', 330, 260, 640, 1010, -6)}
<div style="position:absolute;left:70px;right:470px;top:1040px;font-weight:800;font-size:50px;line-height:1.1">📤 <span class=y>Mandalo</span> a chi ti fa il regalo</div>
<div style="position:absolute;left:70px;right:70px;bottom:450px;border-top:4px solid #f5b800;padding-top:30px">
 <div style="font-weight:800;font-size:44px;line-height:1.15">Non sai cosa scegliere? <span class=y>Chiedi a noi.</span></div>
 <div style="font-weight:700;font-size:40px;color:#d6d7d9;margin-top:16px">WhatsApp 375 626 6947<br>📍 Viale Marconi 225, Casavatore</div>
</div>
<div style="position:absolute;left:70px;right:70px;bottom:350px;font-size:32px;font-weight:600;color:#9a9ca1">Concessionario DEWALT · assistenza autorizzata dal 1997</div>""")

dur = [3.0, 3.0, 3.0, 2.8, 2.8, 4.2]
args, filt = [], []
for i, d in enumerate(dur):
    args += ['-loop', '1', '-t', str(d), '-i', str(OUT / f'reel11-s{i}.png')]
    fr = int(d * 30)
    filt.append(f"[{i}:v]scale=2160:3840,zoompan=z='1+0.035*on/{fr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={fr}:s={W}x{H}:fps=30,setsar=1[v{i}]")
filt.append(''.join(f'[v{i}]' for i in range(len(dur))) + f'concat=n={len(dur)}:v=1:a=0[v]')
dest = D.parents[1] / 'public/social/2026-12-11'; dest.mkdir(parents=True, exist_ok=True)
subprocess.run(['ffmpeg', '-y', *args, '-f', 'lavfi', '-t', str(sum(dur)), '-i', 'anullsrc=r=44100:cl=stereo',
                '-filter_complex', ';'.join(filt), '-map', '[v]', '-map', f'{len(dur)}:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
                '-profile:v', 'high', '-crf', '20', '-c:a', 'aac', '-shortest', '-movflags', '+faststart',
                str(dest / 'reel-regalo-artigiano.mp4')], check=True, capture_output=True)
subprocess.run(['ffmpeg', '-y', '-i', str(OUT / 'reel11-s0.png'), '-q:v', '3', str(dest / 'reel-copertina.jpg')], check=True, capture_output=True)
print('ok')
