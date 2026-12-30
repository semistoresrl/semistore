# Grafiche social Semi Store
- `gen.py`: foto profilo, copertine, copertine storie in evidenza. Funzioni `page()`, `wm()` (logo ufficiale), `products()` riusabili.
- `post1.py`: esempio di carosello 1080x1350 (Offerte Flash 17/11).
- Prima di lanciare: copiare qui `public/logo.svg`, `public/favicon.svg` e le foto prodotto `p_<codice>.webp` da `public/img/prodotti/`.
- Render: Chrome headless (`google-chrome --headless=new --screenshot`).
- Le immagini da pubblicare vanno in `public/social/AAAA-MM-GG/` (commit su main → online su https://semistore.pages.dev/social/...) e da lì si passano a Metricool.
- **Reel grafici (montaggio ffmpeg)**: partire da `reel_furgone_fine_anno.py` (30/12/2026). Ogni schermata PNG va passata a ffmpeg come singolo fotogramma (`-i schermata.png`, **senza** `-loop 1 -t`): è lo `zoompan` con `d=durata*30` a generare i fotogrammi. Con `-loop 1` (script dal 22/11 al 29/12) il video restava fermo sulla prima schermata per tutta la durata. Dopo il montaggio controllare un fotogramma a metà video.
