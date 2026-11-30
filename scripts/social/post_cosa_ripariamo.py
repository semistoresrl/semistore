import sys; sys.argv = ['x']
exec(open(__import__('os').path.join(__import__('os').path.dirname(__file__),'gen.py')).read().split('# ---------- 1.')[0])  # riusa page(), wm()

# Immagine singola 30/11/2026: assistenza "Lo butti o lo ripari? Questi li ripariamo noi"
# Prima di lanciare: copiare qui public/logo.svg e da public/img/hero/ le foto
# dcd805nt, dcf922nt, dcg405nt, dch273nt, dcs573nt, dcn890n con prefisso h_ (es. h_dcd805nt.webp)
W, H = 1080, 1350
tiles = [('dcd805nt', 'Trapani e<br>avvitatori', 200), ('dcf922nt', 'Avvitatori<br>a impulsi', 150),
         ('dcg405nt', 'Smerigliatrici', 200), ('dch273nt', 'Tassellatori', 220),
         ('dcs573nt', 'Seghe<br>circolari', 200), ('dcn890n', 'Chiodatrici', 220)]
cells = ''.join(f'''<div style="background:#23262b;border-radius:22px;position:relative;overflow:hidden">
 <div style="position:absolute;left:0;right:0;top:22px;height:165px;display:grid;place-items:center">
  <img src="h_{n}.webp" style="max-width:{w}px;max-height:150px;filter:drop-shadow(0 14px 18px rgba(0,0,0,.55))"></div>
 <div style="position:absolute;left:0;right:0;bottom:16px;text-align:center;font-weight:800;font-size:28px;line-height:1.05">{t}</div>
 <div class=badge style="position:absolute;right:14px;top:14px;width:40px;height:40px;font-size:26px">✓</div>
</div>''' for n, t, w in tiles)
b = f"""
<div style="position:absolute;left:60px;top:50px">{wm(58)}</div>
<div style="position:absolute;right:60px;top:66px;font-size:24px;font-weight:700;color:#b9bbbf;text-align:right;line-height:1.25">Centro assistenza<br><span class=y>autorizzato dal 1997</span></div>
<div style="position:absolute;left:60px;top:190px;width:960px">
 <div style="font-weight:900;font-size:92px;line-height:.95">Lo butti<br>o lo <span class=y>ripari?</span></div>
 <div style="font-size:36px;font-weight:600;color:#d6d7d9;margin-top:18px">Prima di comprarne uno nuovo, <b style="color:#fff">fallo vedere a noi.</b></div>
</div>
<div style="position:absolute;left:60px;top:448px;font-size:32px;font-weight:800">Questi <span class=y>li ripariamo noi</span> 👇</div>
<div style="position:absolute;left:60px;right:60px;top:505px;height:555px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 1fr;gap:20px">{cells}</div>
<div style="position:absolute;left:60px;right:60px;top:1080px;font-size:25px;font-weight:600;color:#d6d7d9;text-align:center;white-space:nowrap">
 DEWALT · STANLEY · BLACK+DECKER &nbsp;·&nbsp; <span class=y>ricambi originali</span> &nbsp;·&nbsp; preventivo prima</div>
<div style="position:absolute;left:40px;right:40px;bottom:46px;background:#f5b800;color:#15171a;border-radius:22px;padding:22px 34px;display:flex;align-items:center;justify-content:space-between">
 <div><div style="font-size:28px;font-weight:700">Foto e modello su WhatsApp</div>
 <div style="font-size:52px;font-weight:900">375 626 6947</div></div>
 <div style="text-align:right;font-size:25px;font-weight:700;line-height:1.3">Oppure portalo in negozio<br>Viale Marconi 225, Casavatore</div>
</div>"""
page('cosa-ripariamo', W, H, b)
print('ok')
