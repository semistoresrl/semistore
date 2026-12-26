# Reel 1080x1920 "Cartongesso: 4 errori quando avviti" (26/12/2026)
# Copia di reel_troncatrice.py. Prima: copiare qui logo.svg e le foto da public/img/prodotti come f1..f6.webp (*-800.webp):
# f1 avvitatore cartongesso dcf620nt, f2 inserti PH2 dt7994t, f3 kit dcf620d2k con caricatore, f4 caricatore viti a nastro dcf6202,
# f5 avvitatore autoforanti dcf622n, f6 levigatrice cartongesso dce800t2 (non usata)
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
 (0, "<span class=y>Cartongesso:</span><br>4 errori quando<br>avviti le lastre", "Il n° 1 lo fanno quasi tutti 👇", 'f1.webp'),
 (1, "Vite troppo<br><span class=y>a fondo</span>", "Strappa la carta e la lastra<br>non tiene più.<br>Vite appena sotto la superficie:<br>regola la battuta di profondità.", 'f1.webp'),
 (2, "Inserto<br><span class=y>consumato</span>", "La vite scappa, gira a vuoto<br>e rovina la lastra.<br>Inserto PH2 giusto, cambialo spesso.", 'f2.webp'),
 (3, "Troppo vicino<br><span class=y>al bordo</span>", "Il bordo si sbriciola<br>e la vite non tiene.<br>Stai ad almeno 1 cm dal bordo.", 'f5.webp'),
 (4, "Viti troppo<br><span class=y>distanti</span>", "La lastra si muove<br>e i giunti si crepano.<br>Segui il passo indicato<br>dal produttore delle lastre.", 'f3.webp'),
]
for i, (num, t, s, img) in enumerate(scene):
    page(f'reel26-s{i}', W, H, frame(i, 6, num, t, s, img))

page('reel26-s5', W, H, f"""<div style="position:absolute;left:70px;right:70px;top:110px;display:flex;gap:12px">{''.join('<div style="flex:1;height:10px;border-radius:5px;background:#f5b800"></div>' for _ in range(6))}</div>
<div style="position:absolute;left:70px;top:170px">{wm(58)}</div>
<div style="position:absolute;left:70px;right:70px;top:360px">
 <div style="font-weight:900;font-size:104px;line-height:.98">📌 <span class=y>Salva</span> il video</div>
 <div style="font-weight:800;font-size:66px;line-height:1.08;margin-top:40px">e <span class=y>tagga il collega</span><br>che strappa la carta<br>a ogni vite 👇</div>
</div>
{card('f4.webp', 340, 270, 620, 760, -6)}
<div style="position:absolute;left:70px;right:70px;bottom:450px;border-top:4px solid #f5b800;padding-top:44px">
 <div style="font-weight:800;font-size:52px;line-height:1.15">Avvitatore che slitta<br>o perde colpi? <span class=y>Lo ripariamo noi.</span></div>
 <div style="font-weight:700;font-size:44px;color:#d6d7d9;margin-top:26px">WhatsApp 375 626 6947<br>📍 Viale Marconi 225, Casavatore</div>
</div>
<div style="position:absolute;left:70px;right:70px;bottom:350px;font-size:32px;font-weight:600;color:#9a9ca1">Assistenza autorizzata dal 1997 · semistore.it</div>""")

dur = [2.8, 3.0, 3.0, 2.8, 2.8, 3.4]
args, filt = [], []
for i, d in enumerate(dur):
    args += ['-loop', '1', '-t', str(d), '-i', str(OUT / f'reel26-s{i}.png')]
    fr = int(d * 30)
    filt.append(f"[{i}:v]scale=2160:3840,zoompan=z='1+0.035*on/{fr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={fr}:s={W}x{H}:fps=30,setsar=1[v{i}]")
filt.append(''.join(f'[v{i}]' for i in range(len(dur))) + f'concat=n={len(dur)}:v=1:a=0[v]')
dest = D.parents[1] / 'public/social/2026-12-26'; dest.mkdir(parents=True, exist_ok=True)
subprocess.run(['ffmpeg', '-y', *args, '-f', 'lavfi', '-t', str(sum(dur)), '-i', 'anullsrc=r=44100:cl=stereo',
                '-filter_complex', ';'.join(filt), '-map', '[v]', '-map', f'{len(dur)}:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
                '-profile:v', 'high', '-crf', '20', '-c:a', 'aac', '-shortest', '-movflags', '+faststart',
                str(dest / 'reel-cartongesso.mp4')], check=True, capture_output=True)
subprocess.run(['ffmpeg', '-y', '-i', str(OUT / 'reel26-s0.png'), '-q:v', '3', str(dest / 'reel-copertina.jpg')], check=True, capture_output=True)
print('ok')
