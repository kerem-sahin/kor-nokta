# kör nokta: iOS yol haritası

Bu dosyayı okuyan Claude oturumu için yazıldı. Önceki konuşmayı görmüyorsun; ihtiyacın olan her şey burada ve bu klasördeki dosyalarda.

## 1. Durum (3 Aralık 2026)

- **Oyun:** Web'de canlı: https://kerem-sahin.github.io/kor-nokta/
  - Repo: `kerem-sahin/kor-nokta` (GitHub Pages)
  - Yerel kopya: `~/Developer/KEREM/kor-nokta`
- **Kurallar ("gizli polis"):**
  - Tahtada şüpheliler ▲ ve kurban ● görünür.
  - Oyuncu k polisi ■ boş karelere yerleştirir ve katili seçer.
  - Polis satırı ve sütunu boyunca görür. Görüşü önüne çıkan ilk kişide durur (şüpheli, kurban ya da başka bir polis).
  - Katil dışındaki her şüpheliyi en az bir polis görür.
  - Katili ve kurbanı hiçbir polis görmez.
  - Katil kurbanın hemen yanındadır (çapraz dahil).
  - Her vakanın tek çözümü vardır ve tahmin gerektirmez.
- **Testi geçti:** Kerem ve 3 arkadaşı oynadı ve sevdi. Öncesinde reddedilen sürümler oldu (çok kurbanlı v4: "çok karışık"). **Kuralları değiştirme, yeni mekanik ekleme.** Kerem karışık, üst üste kural yığan fikirleri sevmiyor.
- **İçerik:**
  - 14 sabit vaka (5×5 → 9×9).
  - 366 günlük günün vakası (2 Aralık 2026'dan başlıyor).
  - Zorluk haftanın gününe göre: pazartesi 6×6, pazar 8×8 (en çok varsayım isteyen gün). Günlük vakalarda 9×9 yok (3 Aralık 2026 kararı).
  - **Geçmiş günlerin vakaları asla değiştirilmez;** yalnızca sona yeni gün eklenir. Gelecek günler değişecekse `tools/daily-replace.js` kullanılır (geçmişe dokunmaz).

## 2. Mevcut dosyalar (iOS'ta yeniden kullanılacak)

| Dosya | Ne işe yarar | iOS'ta |
|---|---|---|
| `solver.js` (~300 satır) | Çözücü (`solve`), zorluk ölçümü (`grade`), ipucu (`hint`), kural kontrolü (`check`), görüş (`sightOf`) | Swift'e taşı (bkz. 4. adım) |
| `cases.js` | 14 vaka: `{no,title,N,k,S,V,intro,steps,trials}`. Cevap dosyada yok. | JSON olarak pakete koy |
| `daily.js` | `{start, cases:[…]}`, 366 gün | JSON; sunucudan da güncellenebilsin |
| `tools/generate.js`, `tools/daily.js` | Node ile vaka üretici; tek çözümü kesin kontrolle doğrular | Aynen kalır, içerik buradan üretilir |
| `index.html` | Web oyunu: arayüz, ipucu akışı, paylaşım metni, seri | Tasarım ve metin kaynağı |

Tasarım dili: **riso baskı** (3 Aralık 2026'da yenilendi, canlıda). Kurallar: `docs/doku-kurallari.md`. Renklerin kaynağı `index.html`'in başındaki CSS token'ları; iOS'ta Asset Catalog renk çiftleri olarak aynen kullanılır.
- Açık: kâğıt `#efe9da`, kâğıt-2 `#e7e0cc`, kart `#f8f4ea`, yazı `#2c4a3f`, ikincil yazı `#4a6158`, kurşun `#7b877f`, çizgi `#cfcdb9`, şekil yeşili `#407060`, riso turuncusu `#ff6c2f` (yalnız büyük dolgu), küçük turuncu yazı `#b8431a`.
- Koyu ("is kâğıdı"): kâğıt `#1c1a17`, kâğıt-2 `#23201c`, kart `#282521`, yazı `#efe9da`, ikincil `#c8c2b1`, kurşun `#8f897c`, çizgi `#38342d`, yeşil `#84b9a0`, turuncu `#ff7a40`, küçük turuncu `#ff9a6c`.
- Doku: `doku/tane.png` ve `doku/tane-hafif.png` alfa maskeleri. Ana sayfa başlığında, vaka başlığında, damgada ve tahtadaki dolu taşlarda var; okunan yazıda ve dokunulan şeyde (düğme, sekme) yok. Kural: "bakılan şey dokulu, dokunulan şey net".
- Yazı tipi Schibsted Grotesk (pakete gömülür, OFL); wordmark "kör • nokta", ortasında turuncu nokta.
- Arayüz metinleri küçük harf ve Türkçe. Paylaşım özeti emojisiz (zorluk ●●○ biçiminde).
- Web tasarımı Kerem tarafından onaylandı ve donduruldu. iOS onu birebir izler; tasarımı yeniden tartışma.

## 3. Ürün kararları (Kerem'le konuşuldu)

- **Para modeli:** ücretsiz giriş ve tek seferlik kilit açma. Abonelik yok (bulmaca oyuncuları ödeme duvarından ve reklamdan nefret ediyor). Reklam da yok.
  - **Ücretsiz:** günün vakası, giriş vakaları (1–3) ve birkaç ana vaka, seri.
  - **"Tam sürüm" (non-consumable, 2–4 $):**
    - geçmiş günlerin arşivi (kaçırdığın günler);
    - tüm vaka paketleri;
    - istatistikler.
- **Önce web'de doğrulama:** Kerem 2–3 hafta web'de günlük vakayı yayıp insanların geri gelip gelmediğine bakacak. iOS hazırlığı bu sırada başlıyor, App Store'a gönderim doğrulamadan sonra.
- **Dil:** Önce Türkçe. Metinleri ilk günden `Localizable.xcstrings` içine koy; İngilizce sonra eklenir.
- **Hesap yok, kişisel veri yok.** Seri iCloud (NSUbiquitousKeyValueStore) ve Game Center ile taşınır.

## 4. Yol haritası

### Aşama 0: Hazırlık (yarım gün)
- Xcode projesi: `~/Developer/KEREM/kor-nokta-ios/`, SwiftUI, iOS 17+.
- `cases.js` ve `daily.js` içeriğini JSON'a çeviren küçük bir node betiği (`tools/export-json.js`, web reposunda). Çıktı: `cases.json`, `daily.json`.
- Uygulama adı kontrolü: App Store'da "kör nokta" adı müsait mi?
  - Yedek adlar: "Kör Nokta: Dedektif Bulmacası", "kör nokta · katili bul".
  - Bundle ID'yi Kerem'e sor.

### Aşama 1: Motor (Swift'te çözücü), en kritik adım
- `solver.js`'i birebir Swift'e taşı: `Engine.swift`.
  - Şunlar aynı mantıkla çalışmalı: `sightOf`, `check`, `solve`, `hint` (iki seviyeli ipucu), `grade`.
- **Doğrulama testi (şart):** JS çözücüsünün çıktısını referans olarak üret.
  - Node betiği her vaka için `solve` sonucunu ve birkaç ara durumdaki `hint` / `check` çıktısını `fixtures.json`'a yazsın.
  - Swift testleri bu dosyayla birebir karşılaştırsın: 14 vaka ve 366 günün hepsi.
  - Bu testler geçmeden arayüze geçme.
- Alternatif (yalnızca taşıma takılırsa): `solver.js`'i JavaScriptCore ile çalıştırmak. Daha hızlı biter ama Swift'te test etmek ve bakımı zorlaşır. Önerilen yol Swift'e taşımak.

### Aşama 2: Oyun ekranı
- Tahta: SwiftUI `Canvas` veya `Grid`.
  - Dokunma döngüsü web'deki gibi:
    - boş kare: polis → × → boş;
    - şüpheli: katil → masum → boş.
  - Görüş çizgileri canlı çizilir.
  - Hafif haptik geri bildirim.
- Üst bilgi satırı: vaka adı, N×N, k polis, süre (süre "dosyayı aç" ile başlar).
- "kontrol et": yanlışta hangi kuralın bozulduğunu söyler (`check` metinleri web'dekiyle aynı).
- İpucu: iki seviye; hak zorluğa göre (kolay 2, orta 3, zor 4, giriş vakalarında sınırsız), aynı duruma ikinci basış bedava; hak bitince vaka atlanabilir. Vurgu bir sonraki hamleye kadar kalır.
- Çözünce "dosya kapandı" damgası, istatistik, paylaşım metni. Paylaşım metni web'dekiyle aynı (emojisiz), cevap vermez.
- Erişilebilirlik:
  - VoiceOver her kare için "satır 3, sütun 5, şüpheli B, görüldü" gibi okusun.
  - Dynamic Type desteği olsun.
  - Renk tek bilgi taşıyıcı olmasın.

### Aşama 3: Ana sayfa ve içerik
- Ana sayfada şunlar olsun:
  - kendini oynayan kısa tanıtım tahtası (web'deki 4 adım);
  - günün vakası kartı (tarih, zorluk noktaları, seri);
  - vaka listesi (✓ ve zorluk noktaları).
- İlk açılışta "nasıl oynanır" ekranı: 3 kural, her biri mini tahtayla.
- **Günün vakası:**
  - Yerel tarihle seçilir (`start`tan gün farkı).
  - `daily.json` pakette olsun.
  - Uygulama ayrıca GitHub Pages'ten güncel `daily.json`'u indirmeyi denesin. Böylece yeni yıl için uygulama güncellemesi gerekmez.
  - İnternet yoksa paketteki dosya kullanılır.
- Kayıt: SwiftData ya da basit Codable dosyası (vaka sonucu, süre, ipucu sayısı, seri).
  - Seri NSUbiquitousKeyValueStore ile cihazlar arasında taşınsın.

### Aşama 4: iOS'a özel artılar
- **Bildirim:** "bugünün vakası hazır" (yerel bildirim, saat seçilebilir, varsayılan kapalı; izin ilk çözümden sonra sorulsun).
- **Widget:** günün vakasının mini tahtası ve seri.
- **Game Center:** günlük süre sıralaması (isteğe bağlı).
  - Karar (8 aralık 2026): iOS sıralaması web sıralamasından (Firebase) ayrı kalır, yalnızca Game Center. 1.1'e girmez, sonraki güncellemede gelir. Web sıralamasıyla birleştirme yok: Firebase girişi, sunucu koruması ve hesap silme yükü getirir.

### Aşama 5: Satın alma (StoreKit 2)
- Tek non-consumable ürün: "tam sürüm".
- "Satın alımları geri yükle" düğmesi.
- Kilitli içerikte nazik bir tanıtım ekranı. Oyun ortasında ödeme duvarı yok.
- Test: StoreKit configuration dosyası ve sandbox.
- **Satın alma ve App Store işlemleri yalnızca Kerem'in onayıyla.**

### Aşama 6: Yayın hazırlığı
- Simge: web'deki profil simgesi (`kerem-sahin/kerem-sahin` reposunda `assets/kornokta.png`) bir başlangıç noktası. Kerem'e göster.
- Ekran görüntüleri, App Store metni (Türkçe), gizlilik etiketi ("veri toplanmaz"), destek sayfası (GitHub Pages'te).
- TestFlight: önce Kerem ve 3 arkadaşı.

### Aşama 7: Sonrası
- Yeni vaka paketleri (`tools/generate.js` ile).
- İngilizce.
- Zorluk ayarı (bkz. 5. bölüm).

## 5. Zorluk notu

Zorluk için tahtanın büyümesi gerekmiyor. Asıl kaldıraç varsayım (deneme) adımlarının sayısı: "şuraya polis koyarsam çelişki çıkar mı" diye düşünmek zorunda kalınan anlar. Üretici bunu `grade().trials` ile ölçüyor.

Tahtayı büyütmeden zorluğu artırmanın yolları:
- 7×7'de `tMin:2` ile vaka aramak;
- polis sayısını artırmak (aynı tahtada k=4);
- kurbanı iç karelere koymak (`inner`);
- şüpheli yoğunluğunu ayarlamak.

Büyük tahta (9×9) telefonda küçük ve yorucu. Günlük vakalar artık en fazla 8×8 (pazar vakaları 3 Aralık 2026'da 8×8 olarak yeniden üretildi). Sabit vakalardaki tek 9×9 (14. vaka) için de iOS'ta tahtayı 8×8 ile sınırlayıp zorluğu varsayım adımlarıyla vermek daha iyi olabilir. Bunu önce `tools/generate.js` ile dene: 7×7 ve 8×8'de `tMin:2` vaka üretilebiliyor mu ve kaç saniyede?

## 6. Çalışma kuralları

- Kerem'le Türkçe konuş. Kerem kod yazmıyor; açıklamaları sade tut.
- Commit, push, App Store, TestFlight, ödeme: yalnızca Kerem açıkça isteyince.
- `project.pbxproj` tek yazarlı. Paralel ajanlar yeni dosya eklemesin.
- Simülatörü kullanmadan önce Kerem'e sor; aynı anda tek ajan. Derleme ve testler sırayla.
- Web oyununun kurallarını ve metinlerini değiştirme. iOS sürümü web'le aynı oyunu oynatmalı.
