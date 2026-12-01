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
- `cases.js`: vakalar (otomatik üretildi)
- `solver.js`: çözücü, ipucu ve kontrol motoru (oyun ve üretici birlikte kullanır)
- `tools/generate.js`: vaka üretici. her vakanın gerçek kurala göre tek çözümü olduğunu ve çözücünün tahmin etmeden bitirebildiğini kontrol eder; zorluğu deneme ve sayım adımlarıyla ölçer. `node tools/generate.js` ile yeniden üretilir.
- `tools/serve.js`: yerel önizleme sunucusu (`node tools/serve.js`)

deneme sürümü.
