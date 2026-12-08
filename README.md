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
- `devriye.js`, `sefler.js`, `duvarlar.js`: ek dosya paketleri (devriye, şef kuralı, duvar kuralı). `tools/generate-sefler.js` ve `tools/generate-duvar.js` üretir.
- `daily.js`: günün vakası, bir yıllık (otomatik üretildi). zorluk haftanın gününe göre: pazartesi kolay, pazar en zor. herkes aynı gün aynı vakayı oynar.
- `solver.js`: çözücü, ipucu ve kontrol motoru (oyun ve üretici birlikte kullanır)
- `score.js`: puan formülü (`tools/score.test.js` ile test edilir)
- `lider.js`: isteğe bağlı sıralama ve hesap (Firebase giriş, Firestore, App Check). yalnızca sıralamaya bakan ya da katılan oyuncuda yüklenir.
- `firestore.rules`: sıralama veritabanının kuralları; Firebase konsolundan yayımlanır. `tools/rules-test` içinde `npm test` ile emülatörde denenir (Java gerekir).
- `gizlilik/`: gizlilik metni (web ve iPhone uygulaması için)
- `doku/tane.png`: "dosya kapandı" damgasının mürekkep dokusu (`tools/doku.js` üretir)
- `tools/generate.js`: vaka üretici. her vakanın gerçek kurala göre tek çözümü olduğunu ve çözücünün tahmin etmeden bitirebildiğini kontrol eder; zorluğu deneme ve sayım adımlarıyla ölçer. `node tools/generate.js` ile yeniden üretilir.
- `tools/daily.js`, `tools/daily-merge.js`: günlük vaka üretici. `node tools/daily.js 2026-12-03 365` ile üretilir; uzun üretimi parçalara bölüp `daily-merge.js` ile birleştirebilirsin.
- yerel önizleme: klasörde `python3 -m http.server 8770`, sonra http://localhost:8770 (sıralama yalnızca bu adreste ve canlı sitede çalışır)

iPhone sürümü App Store'da: https://apps.apple.com/tr/app/id6842653676
