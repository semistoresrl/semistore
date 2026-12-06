# Reel 1080x1920 "Utensili nel furgone d'inverno: 4 errori" (06/12/2026)
# Solo grafica (niente video negozio): 6 schermate a tagli veloci con leggero zoom, montate con ffmpeg.
# Stesso stile di reel_batterie_inverno.py. Prima: copiare qui logo.svg e le foto scontornate dcd996nt, dcf922nt, dch273nt, dcs573nt, dcd805nt (.webp) da public/img/hero/
import subprocess, pathlib
exec(open(pathlib.Path(__file__).resolve().parent.joinpath('gen.py')).read().split('# ---------- 1.')[0])
W, H = 1080, 1920

def frame(n, tot, num, titolo, testo, img, iw, ix, iy):
    bar = ''.join(f'<div style="flex:1;height:10px;border-radius:5px;background:{"#f5b800" if k <= n else "#3a3d42"}"></div>' for k in range(tot))
    tag = f'<div style="display:inline-block;background:#f5b800;color:#15171a;font-weight:900;font-size:46px;padding:8px 26px;border-radius:12px;transform:skewX(-8deg)">ERRORE N° {num}</div>' if num else ''
    return f"""<div style="position:absolute;left:70px;right:70px;top:110px;display:flex;gap:12px">{bar}</div>
<div style="position:absolute;left:70px;top:170px">{wm(58)}</div>
<img src="{img}" style="position:absolute;left:{ix}px;top:{iy}px;width:{iw}px;filter:drop-shadow(0 30px 50px rgba(0,0,0,.6))">
<div style="position:absolute;left:70px;right:70px;bottom:450px">
 {tag}
 <div style="font-weight:900;font-size:96px;line-height:.98;letter-spacing:-.01em;margin-top:30px">{titolo}</div>
 <div style="font-weight:700;font-size:50px;line-height:1.15;color:#d6d7d9;margin-top:34px">{testo}</div>
</div>
<div style="position:absolute;left:70px;right:70px;bottom:350px;font-size:32px;font-weight:600;color:#9a9ca1">Centro assistenza autorizzato DEWALT · Casavatore (NA)</div>"""

scene = [
 (0, "Lasci gli utensili<br>nel <span class=y>furgone</span><br>d'inverno?", "4 errori che li fanno arrugginire.<br>Il n° 3 lo fanno quasi tutti 👇", 'dcd996nt.webp', 560, 260, 250),
 (1, "Lasciarli nel<br>furgone <span class=y>di notte</span>", "Freddo e umidità fanno condensa<br>su motore e contatti. La sera<br>portali dentro, almeno i più cari.", 'dch273nt.webp', 500, 290, 250),
 (2, "Riporli <span class=y>bagnati</span><br>nella valigetta", "Pioggia o fango chiusi dentro<br>= ruggine su mandrino e viti.<br>Prima asciugali con un panno.", 'dcf922nt.webp', 440, 320, 250),
 (3, "Dal gelo al caldo<br>e li <span class=y>accendi subito</span>", "Si forma condensa anche dentro.<br>Lasciali ambientare<br>una ventina di minuti.", 'dcd805nt.webp', 500, 290, 250),
 (4, "Lame e punte<br><span class=y>sfuse</span> nel cassone", "Umidità e urti le rovinano.<br>Custodia chiusa, un velo d'olio<br>e una bustina antiumidità.", 'dcs573nt.webp', 760, 160, 330),
]
for i, (num, t, s, img, iw, ix, iy) in enumerate(scene):
    page(f'reel06-s{i}', W, H, frame(i, 6, num, t, s, img, iw, ix, iy))

page('reel06-s5', W, H, f"""<div style="position:absolute;left:70px;right:70px;top:110px;display:flex;gap:12px">{''.join('<div style="flex:1;height:10px;border-radius:5px;background:#f5b800"></div>' for _ in range(6))}</div>
<div style="position:absolute;left:70px;top:170px">{wm(58)}</div>
<div style="position:absolute;left:70px;right:70px;top:360px">
 <div style="font-weight:900;font-size:104px;line-height:.98">📌 <span class=y>Salva</span> il video</div>
 <div style="font-weight:800;font-size:66px;line-height:1.08;margin-top:40px">e mandalo al collega che <span class=y>il furgone lo usa come magazzino</span></div>
</div>
<img src="dcd996nt.webp" style="position:absolute;left:600px;top:720px;width:340px;transform:rotate(-8deg);filter:drop-shadow(0 30px 50px rgba(0,0,0,.6))">
<div style="position:absolute;left:70px;right:70px;bottom:450px;border-top:4px solid #f5b800;padding-top:44px">
 <div style="font-weight:800;font-size:52px;line-height:1.15">Utensile che non parte<br>o fa rumori strani? <span class=y>Scrivici.</span></div>
 <div style="font-weight:700;font-size:44px;color:#d6d7d9;margin-top:26px">WhatsApp 375 626 6947<br>📍 Viale Marconi 225, Casavatore</div>
</div>
<div style="position:absolute;left:70px;right:70px;bottom:350px;font-size:32px;font-weight:600;color:#9a9ca1">Assistenza autorizzata dal 1997 · semistore.it</div>""")

# montaggio: tagli secchi, zoom lento su ogni schermata, traccia audio muta
dur = [2.8, 3.0, 2.8, 2.8, 2.8, 3.4]
args, filt = [], []
for i, d in enumerate(dur):
    args += ['-loop', '1', '-t', str(d), '-i', str(OUT / f'reel06-s{i}.png')]
    fr = int(d * 30)
    filt.append(f"[{i}:v]scale=2160:3840,zoompan=z='1+0.035*on/{fr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={fr}:s={W}x{H}:fps=30,setsar=1[v{i}]")
filt.append(''.join(f'[v{i}]' for i in range(len(dur))) + f'concat=n={len(dur)}:v=1:a=0[v]')
dest = D.parents[1] / 'public/social/2026-12-06'; dest.mkdir(parents=True, exist_ok=True)
subprocess.run(['ffmpeg', '-y', *args, '-f', 'lavfi', '-t', str(sum(dur)), '-i', 'anullsrc=r=44100:cl=stereo',
                '-filter_complex', ';'.join(filt), '-map', '[v]', '-map', f'{len(dur)}:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
                '-profile:v', 'high', '-crf', '20', '-c:a', 'aac', '-shortest', '-movflags', '+faststart',
                str(dest / 'reel-furgone-inverno.mp4')], check=True, capture_output=True)
subprocess.run(['ffmpeg', '-y', '-i', str(OUT / 'reel06-s0.png'), '-q:v', '3', str(dest / 'reel-copertina.jpg')], check=True, capture_output=True)
print('ok')
