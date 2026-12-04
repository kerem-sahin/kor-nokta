# kör nokta

polisin görmediği yerde bir cinayet işlendi. polisleri yerleştir, katili saf mantıkla bul.

**oyna:** https://kerem-sahin.github.io/kor-nokta/

## kurallar

polisin görmediği yerde bir cinayet işlendi. bu gece birkaç polis devriyedeydi ama nerede durduklarını bilmiyoruz.

1. **polis** bulunduğu satır ve sütun boyunca görür; görüşü önüne çıkan ilk kişide durur.
2. katil dışındaki her şüpheliyi en az bir polis gördü.
3. katili de kurbanı da hiçbir polis görmedi. katil kurbanın hemen yanındadır (çapraz dahil).

polisleri yerleştir, katili bul.

## dosyalar

- `index.html`: oyunun kendisi
- `cases.js`: 14 eğitim ve dosya vakası (otomatik üretildi). cevaplar dosyada yok; oyun açılınca çözücü bulur.
- `daily.js`: günün vakası, bir yıllık (otomatik üretildi). zorluk haftanın gününe göre: pazartesi kolay, pazar en zor. herkes aynı gün aynı vakayı oynar.
- `solver.js`: çözücü, ipucu ve kontrol motoru (oyun ve üretici birlikte kullanır)
- `tools/generate.js`: vaka üretici. her vakanın gerçek kurala göre tek çözümü olduğunu ve çözücünün tahmin etmeden bitirebildiğini kontrol eder; zorluğu deneme ve sayım adımlarıyla ölçer. `node tools/generate.js` ile yeniden üretilir.
- `tools/daily.js`, `tools/daily-merge.js`: günlük vaka üretici. `node tools/daily.js 2026-12-03 365` ile üretilir; uzun üretimi parçalara bölüp `daily-merge.js` ile birleştirebilirsin.
- `tools/serve.js`: yerel önizleme sunucusu (`node tools/serve.js`)

iOS sürümü App Store incelemesinde.
