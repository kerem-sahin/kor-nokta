# kör nokta: tasarım dili, riso doku kuralları (taslak, 3 Aralık 2026)

Bu dosya tasarım yenilemesinin durumunu ve kurallarını tutar. Web ve iOS aynı kurallara uyar.

## Nereden geldik
- Denetim: `docs/tasarim-denetimi.md` (19 sorun).
- Tahta yorumları (`docs/tahta-yorumlari.html`): defter / fener / kroki. **Fener reddedildi** (Kerem: "sarmadı").
- "Dosya" tarzı maketi (`docs/tarz-dosya.html`): Kerem "tam olmamış" dedi; asıl sevdiği şey **riso / pastel boya dokusu**.
- Riso doku denemesi (`docs/riso-doku.html`, sürgüde 40 iyi bulundu), palet denemesi (`docs/riso-renkleri.html`).
- Gerçek siteye giydirilmiş önizleme: `docs/onizleme-riso.html` (yerel dosya, commit edilmedi).
- Kerem'in hükmü: doku "süper", ama **her yere uygulanınca göz yoruyor**. Hedef: kullanıcı "vay" demeli, "göz yoruyor, saçma" dememeli.

## Kararlar
- **Doku:** risograf baskı hissi (taneli mürekkep, kâğıt arasından görünür). Fener yok.
- **Palet (aday, Kerem'in ilgisini çeken):** avcı yeşili + riso turuncusu.
  - kâğıt `#efe9da`, kart/düğme zemini `#f8f4ea`
  - ana mürekkep (yazı, polis, şüpheli, tahta) avcı yeşili `#407060` (kâğıt üstünde kontrast 4,7)
  - vurgu (kurban, katil, damga, büyük başlık kelimesi) riso turuncusu `#ff6c2f` (kontrast 2,3: **küçük yazıda kullanılmaz**)
  - küçük turuncu yazı (etiket, hata, süre) yanık turuncu `#b8431a` (kontrast 4,5)
  - uzun okunan yazı (paragraf) daha koyu yeşil `#2c4a3f`; ikincil yazı `#5b6f66`
  - koyu tema (B · is kâğıdı, Kerem seçti 3 Aralık): zemin `#1c1a17` (sıcak kömür), kart `#282521`, yeşil `#84b9a0`, yazı krem `#efe9da`, turuncu `#ff7a40`, küçük turuncu `#ff9a6c`; üst üste baskı multiply yerine screen.
- **Paylaşım özeti:** emoji yok, yalnız yazı (index.html'de yapıldı, commit edilmedi).
- **Düğmeler:** dokusuz, dolu zemin, net çerçeve, alt gölge, basınca çöker; pasifken kesik çerçeve (index.html'de yapıldı, commit edilmedi).

## Doku kuralları
1. **Bakılan şey dokulu, dokunulan şey net.** Düğme, sekme, giriş alanı, dokunulan her şey dokusuz.
2. **Okunan yazıda doku yok.** Paragraf, etiket, durum satırı, ipucu ve hata metni temiz.
3. **Doku yalnızca büyük, dolu alanlarda:** ana sayfa başlığı, wordmark, "DOSYA KAPANDI" damgası, illüstrasyonlar, vaka başlığı (büyük boy).
4. **Oyun tahtası en sakin yer:** ızgara ve görüş çizgileri temiz; polis ve kurban gibi dolu şekillerde çok hafif tane. Oyuncu dakikalarca tahtaya bakıyor.
5. **Kâğıt zemini düz kalır** ya da neredeyse fark edilmeyen bir lif dokusu taşır. Ekranın tamamına kumlu bir katman yok.
6. **Riso'yu riso yapan iki şey, ölçülü:**
   - kayma: vurgu rengi ana renkten 1-2 px kayık (yalnız büyük başlık ve damgada);
   - raster: açık tonlar şeffaflıkla değil nokta deseniyle (yalnız illüstrasyon ve büyük alanlarda).
7. **"Vay" anları hareketle gelir, sürekli dokuyla değil:** damga basılınca mürekkep oturur; vaka açılırken renk katmanları kayık başlayıp yerine oturur. Hareket kısa (<400 ms) ve `prefers-reduced-motion` ile kapanır.
8. **Teknik:** tarayıcı filtresi (SVG feTurbulence) yerine hazır doku görselleri (mask-image). Her tarayıcıda aynı, hızlı, iOS'ta aynı dosyalar kullanılır.

## Sıradaki adımlar
1. ~~Kurallar~~ (bu dosya).
2. ~~Doku görselleri~~: `tools/doku.js` üretir → `doku/tane.png` (başlık, damga; %8 benek + mürekkep incelmesi), `doku/tane-hafif.png` (tahta taşları), `doku/raster-30.png`, `doku/raster-55.png` (45° nokta), `doku/kagit.png` (lif). Hepsi döşenebilir; mask-image ile 256 px (raster 120 px) boyda kullanılır. Kayma görsel değil, CSS ile 1,5 px ötelemedir.
   - Not: mask-image görselleri sayfayla aynı adresten gelmeli (başka adresten gelen maske tarayıcıda engellenir).
3. ~~Doku kataloğu~~: `doku/index.html` (yerel önizleme: `docs/onizleme-doku.html`, görseller gömülü). Sitede `/doku/` adresine konacak, Kerem iPhone Safari'de bakacak.
4. Onaydan sonra ana siteye uygula; iOS tasarım dili bölümünü buna göre yaz.
