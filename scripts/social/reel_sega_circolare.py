# Reel 1080x1920 "Sega circolare: 4 errori che fanno quasi tutti" (10/12/2026)
# Copia di reel_cavi_freddo.py: foto prodotto (fondo bianco) su riquadro bianco arrotondato.
# Prima: copiare qui logo.svg e le foto da public/img/prodotti come f1..f6.webp:
# f1 dcs573nt, f2 dcs570n, f3 dwe576k, f4 dcs391m2, f5 dwe560, f6 dcs579t2 (file *-800.webp)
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
 (0, "<span class=y>Sega circolare</span>:<br>4 errori che fanno<br>quasi tutti", "Il n° 3 è quello che fa<br>tornare indietro la sega 👇", 'f1.webp'),
 (1, "Una lama sola<br><span class=y>per tutto</span>", "Legno, pannelli, alluminio: ognuno<br>ha la sua lama. Più denti = taglio<br>pulito, meno denti = taglio veloce.", 'f2.webp'),
 (2, "Lama che esce<br><span class=y>troppo sotto</span>", "Regola la profondità: sotto il pezzo<br>deve sporgere solo un dente.<br>Meno attrito, meno rischi.", 'f3.webp'),
 (3, "Il pezzo che<br><span class=y>chiude la lama</span>", "Se il taglio si stringe la lama si blocca<br>e la sega torna indietro. Sostieni<br>il pezzo e non stare dietro la lama.", 'f4.webp'),
 (4, "Lama impastata<br><span class=y>di resina</span>", "Brucia il legno e fa sforzare il motore.<br>Puliscila con un prodotto apposito<br>o falla affilare.", 'f5.webp'),
]
for i, (num, t, s, img) in enumerate(scene):
    page(f'reel10-s{i}', W, H, frame(i, 6, num, t, s, img))

page('reel10-s5', W, H, f"""<div style="position:absolute;left:70px;right:70px;top:110px;display:flex;gap:12px">{''.join('<div style="flex:1;height:10px;border-radius:5px;background:#f5b800"></div>' for _ in range(6))}</div>
<div style="position:absolute;left:70px;top:170px">{wm(58)}</div>
<div style="position:absolute;left:70px;right:70px;top:360px">
 <div style="font-weight:900;font-size:104px;line-height:.98">📌 <span class=y>Salva</span> il video</div>
 <div style="font-weight:800;font-size:66px;line-height:1.08;margin-top:40px">e mandalo al collega che<br>taglia con la lama <span class=y>nera<br>di resina</span> 🪚</div>
</div>
{card('f6.webp', 380, 300, 580, 760, -6)}
<div style="position:absolute;left:70px;right:70px;bottom:450px;border-top:4px solid #f5b800;padding-top:44px">
 <div style="font-weight:800;font-size:52px;line-height:1.15">Sega che fuma o perde colpi?<br><span class=y>La controlliamo noi.</span></div>
 <div style="font-weight:700;font-size:44px;color:#d6d7d9;margin-top:26px">WhatsApp 375 626 6947<br>📍 Viale Marconi 225, Casavatore</div>
</div>
<div style="position:absolute;left:70px;right:70px;bottom:350px;font-size:32px;font-weight:600;color:#9a9ca1">Assistenza autorizzata dal 1997 · semistore.it</div>""")

dur = [2.8, 3.0, 3.0, 2.8, 2.8, 3.4]
args, filt = [], []
for i, d in enumerate(dur):
    args += ['-loop', '1', '-t', str(d), '-i', str(OUT / f'reel10-s{i}.png')]
    fr = int(d * 30)
    filt.append(f"[{i}:v]scale=2160:3840,zoompan=z='1+0.035*on/{fr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={fr}:s={W}x{H}:fps=30,setsar=1[v{i}]")
filt.append(''.join(f'[v{i}]' for i in range(len(dur))) + f'concat=n={len(dur)}:v=1:a=0[v]')
dest = D.parents[1] / 'public/social/2026-12-10'; dest.mkdir(parents=True, exist_ok=True)
subprocess.run(['ffmpeg', '-y', *args, '-f', 'lavfi', '-t', str(sum(dur)), '-i', 'anullsrc=r=44100:cl=stereo',
                '-filter_complex', ';'.join(filt), '-map', '[v]', '-map', f'{len(dur)}:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
                '-profile:v', 'high', '-crf', '20', '-c:a', 'aac', '-shortest', '-movflags', '+faststart',
                str(dest / 'reel-sega-circolare.mp4')], check=True, capture_output=True)
subprocess.run(['ffmpeg', '-y', '-i', str(OUT / 'reel10-s0.png'), '-q:v', '3', str(dest / 'reel-copertina.jpg')], check=True, capture_output=True)
print('ok')
