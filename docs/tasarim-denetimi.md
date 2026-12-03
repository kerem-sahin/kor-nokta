# kör nokta: tasarım denetimi (3 Aralık 2026)

Canlı site (`2b51b1c`) telefon (375 px), masaüstü, açık ve koyu temada gezildi: ana sayfa, nasıl oynanır, giriş rehberi, oyun ortası, ipucu, yanlış cevap, bitiş, hakkında.

## Korunacaklar
- Wordmark (kör • nokta) ve ana sayfa başlığı: güçlü, kendine ait.
- Kısıtlı renk: kâğıt, mürekkep, tek kırmızı.
- Kerem'in üç simgesi: ■ polis, ▲ şüpheli, ● kurban.
- Hata mesajlarının açıklığı ("bir polis D şüphelisini görüyor. katili kimse görmedi.").
- Giriş rehberinin vurgu fikri (kesik kırmızı çerçeve).

## Sorunlar (önem sırasıyla)

### A. Tahta: oyunun kalbi
1. **Tahta "dedektif defteri" kimliğini taşımıyor.** Düz gri ızgara ve ince çizgili simgeler; ekran görüntüsünde herhangi bir ızgara bulmacasından ayırt edilmiyor. Kimlik ana sayfada var, oyunda kayboluyor.
2. **Görüş çizgisi, oyunun asıl mekaniği, ekrandaki en zayıf öğe.** İnce gri çizgiler polislerin ağırlığı yanında kayboluyor. Polis siyah dolu kare, şüpheli ince üçgen: ağırlıklar dengesiz.
3. **Görüş çizgileri tahta kenarında çerçevenin dışına taşıyor** (küçük çizim hatası).
4. **Notlar zayıf okunuyor.** Masum notu (soluk + ince çapraz) zor seçiliyor. Oyuncunun "katil" notu ile çözümdeki katil aynı görünüyor (kırmızı dolu üçgen).
5. **İpucu ve hata aynı görsel dili kullanıyor** (kesik kırmızı kutu). İpucu "buraya bak", hata "bu yanlış" demeli; ikisi ayrışmalı.

### B. Oyun ekranının düzeni
6. **Alt kısım kalabalık.** Durum satırı, dört düğme ve açıklama kutusu (legend) ekranın üçte birini kaplıyor; açıklama kutusu 7. vakada hâlâ görünüyor.
7. **Pasif "kontrol et" ağır gri bir blok.** Pasif durum dikkat çekmemeli.
8. **Süre:** sayarken kırmızı (kırmızı oyunda hata ve kurban rengi), rakamlar arasında garip boşluk ("0 : 00").
9. **Açılış anı sönük.** "dosyayı aç" düğmesi boş ızgaranın üstünde, arkasında gri bir kutu. Bir dosya kapağının açılması gibi bir an olabilir.

### C. Bitiş anı
10. **En güzel an görünmüyor.** "DOSYA KAPANDI" damgası basılır basılmaz alt sayfa tahtanın üstünü kapatıyor ve damga soluyor.
11. **Paylaşım metni karışık emoji kullanıyor** (⬛ 🔺 ❌). Tutarsız; ❌ sert duruyor.
12. **"sonraki vaka" düğmesinde otomatik kırmızı odak halkası** hata gibi görünüyor. Koyu temada aynı düğme pasif gibi görünüyor.

### D. Ana sayfa
13. **Üç giriş noktası yarışıyor:** günün vakası kartı, "ilk vakayı aç", "nasıl oynanır". Yeni gelen için tek net yol, dönen oyuncu için günün vakası olmalı.
14. **Tanıtım tahtasının yanındaki adımlar soluk ve küçük;** zor okunuyor.
15. **Vaka listesi düz bir tablo:** 14 satır, her satırda "aç →". İlerleme hissi zayıf.
16. **Günün vakası kartı** (yuvarlak gri kutu) sitenin düz, kâğıt diliyle uyumsuz.

### E. Genel
17. **Yazılı bir tasarım dili yok.** Renkler tanımlı, ama yazı ölçüleri, boşluklar ve köşe yuvarlaklıkları tutarsız (düğmeler tam yuvarlak, kartlar 14-18 px, tahta 6 px).
18. **Dokunuşa tepki yok.** Polis konunca, not düşülünce küçük bir hareket ya da his yok (iOS'ta titreşim planlı; web'de hafif animasyon olabilir).
19. **Masaüstünde dar sütun:** tahta büyük ekranda bile küçük kalıyor.

## Önerilen sıra
1. Tasarım dili belgesi: yazı ölçeği, boşluk birimi, köşe yuvarlaklıkları, renk rolleri (kırmızı yalnızca kurban, katil ve hata için).
2. Tahta: 2-3 farklı yorum yan yana (taşlar, görüş çizgisi, notlar, ipucu/hata vurgusu). Kerem seçer.
3. Oyun ekranı düzeni ve bitiş anı.
4. Ana sayfa ve liste.
