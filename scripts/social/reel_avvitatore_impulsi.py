# Reel 1080x1920 "Avvitatore a impulsi: 4 errori che fanno quasi tutti" (14/12/2026)
# Copia di reel_pioggia_cantiere.py: foto prodotto (fondo bianco) su riquadro bianco arrotondato.
# Prima: copiare qui logo.svg e le foto da public/img/prodotti come f1..f6.webp (file *-800.webp):
# f1 dcf850nt, f2 inserto impact torsion pz2 57 dt7391t, f3 dcf887n, f4 bussola magnetica dt70547t,
# f5 chiave a impulsi 1/2 dcf922nt, f6 inserto flextorq dt70569t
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
 (0, "<span class=y>Avvitatore<br>a impulsi:</span><br>4 errori comuni", "Il n° 4 lo fanno<br>quasi tutti 👇", 'f1.webp'),
 (1, "Inserti normali<br><span class=y>sull'impulsi</span>", "I colpi li spaccano in un giorno.<br>Usa inserti e bussole per<br>avvitatori a impulsi (IMPACT).", 'f2.webp'),
 (2, "Sempre<br><span class=y>al massimo</span>", "Viti spanate, teste rovinate,<br>legno spaccato. Per le viti<br>piccole scegli la velocità bassa.", 'f3.webp'),
 (3, "Battere sulla vite<br><span class=y>già stretta</span>", "Rovini la testa e spezzi la vite,<br>e l'utensile si scalda per niente.<br>Quando la vite è giù: stop.", 'f6.webp'),
 (4, "Serraggio finale<br><span class=y>col solo impulsi</span>", "Non sai con che forza stringi.<br>Bulloni delle ruote: chiudili<br>sempre con la dinamometrica.", 'f5.webp'),
]
for i, (num, t, s, img) in enumerate(scene):
    page(f'reel14-s{i}', W, H, frame(i, 6, num, t, s, img))

page('reel14-s5', W, H, f"""<div style="position:absolute;left:70px;right:70px;top:110px;display:flex;gap:12px">{''.join('<div style="flex:1;height:10px;border-radius:5px;background:#f5b800"></div>' for _ in range(6))}</div>
<div style="position:absolute;left:70px;top:170px">{wm(58)}</div>
<div style="position:absolute;left:70px;right:70px;top:360px">
 <div style="font-weight:900;font-size:104px;line-height:.98">📌 <span class=y>Salva</span> il video</div>
 <div style="font-weight:800;font-size:66px;line-height:1.08;margin-top:40px">e dimmi nei commenti:<br>le viti le metti col<br><span class=y>TRAPANO</span> o con<br>l'<span class=y>IMPULSI</span>? 👇</div>
</div>
{card('f4.webp', 340, 270, 620, 850, -6)}
<div style="position:absolute;left:70px;right:70px;bottom:450px;border-top:4px solid #f5b800;padding-top:44px">
 <div style="font-weight:800;font-size:52px;line-height:1.15">Batte a vuoto o perde colpi?<br><span class=y>Lo ripariamo noi.</span></div>
 <div style="font-weight:700;font-size:44px;color:#d6d7d9;margin-top:26px">WhatsApp 375 626 6947<br>📍 Viale Marconi 225, Casavatore</div>
</div>
<div style="position:absolute;left:70px;right:70px;bottom:350px;font-size:32px;font-weight:600;color:#9a9ca1">Assistenza autorizzata dal 1997 · semistore.it</div>""")

dur = [2.8, 3.0, 3.0, 2.8, 2.8, 3.4]
args, filt = [], []
for i, d in enumerate(dur):
    args += ['-loop', '1', '-t', str(d), '-i', str(OUT / f'reel14-s{i}.png')]
    fr = int(d * 30)
    filt.append(f"[{i}:v]scale=2160:3840,zoompan=z='1+0.035*on/{fr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={fr}:s={W}x{H}:fps=30,setsar=1[v{i}]")
filt.append(''.join(f'[v{i}]' for i in range(len(dur))) + f'concat=n={len(dur)}:v=1:a=0[v]')
dest = D.parents[1] / 'public/social/2026-12-14'; dest.mkdir(parents=True, exist_ok=True)
subprocess.run(['ffmpeg', '-y', *args, '-f', 'lavfi', '-t', str(sum(dur)), '-i', 'anullsrc=r=44100:cl=stereo',
                '-filter_complex', ';'.join(filt), '-map', '[v]', '-map', f'{len(dur)}:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
                '-profile:v', 'high', '-crf', '20', '-c:a', 'aac', '-shortest', '-movflags', '+faststart',
                str(dest / 'reel-avvitatore-impulsi.mp4')], check=True, capture_output=True)
subprocess.run(['ffmpeg', '-y', '-i', str(OUT / 'reel14-s0.png'), '-q:v', '3', str(dest / 'reel-copertina.jpg')], check=True, capture_output=True)
print('ok')
