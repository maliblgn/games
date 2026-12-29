# OynaMali

Tarayıcıda oynanan 31 oyun: 21'i tek kişilik, 10'u iki kişilik. Yayın adresi https://games.muhammedalibilgin.com

Oynamak için kullanıcı adı ve şifreyle bir hesap açılır. Giriş yapmış bir cihazda tek kişilik oyunlar internet yokken de oynanır.

Ana ekranda oklarla ya da imleçle bir oyun seçin, Enter ile açın. Esc her yerde bir adım geri götürür, oyun içinde duraklatır.

## Çalıştırma

Node.js 22.12+ ile proje kökünde `npm ci`, ardından `npm run dev`. Testler `npm test`, üretim derlemesi `npm run build`.

## Oyunlar

| Tür | Oyunlar |
|---|---|
| Aksiyon | Atılım, Yankı, Balyoz, Seksek, Tuğla, Kıvrım |
| Refleks | Orbit Pulse, Ayna, Kutup, Kule |
| Zekâ | Glitch Matrix, Topak, Yerleştir, Katla, Mayın, Şişe |
| Kelime | Gravity Type, Beş Harf |
| Keyif | Pastane, Gardırop, Buket |
| İki kişilik | Tug-of-Type, Neon Sumo, Lazer Hokeyi, Quick-Draw, Duvar Düellosu, Dört Taş, Kutu Kapmaca, Çevir, Eş Kart, Aynı Kafa |

Her oyunun açıklaması ve tuşları `src/games/catalog.ts` içindedir ve menüsünde görünür. İki kişilik oyunlar iki cihazdan oda kurularak ya da aynı cihazda oynanır; çoğunda bot da vardır. Aynı Kafa birlikte oynanır: kazananı ve sıralaması yoktur (`together`).

## Turlar

Tek kişilik turlar perdelere bölünür. Zorluk puana değil geçen süreye ve perdeye bağlıdır. Yeni perde biraz daha sakin başlar, canlı oyunlarda bir can geri verir ve yeni bir öğe getirir. Her turda bir kez ikinci şans kullanılabilir.

`node scripts/balance.mjs` sekiz eski oyunun tur sürelerini botlarla ölçer ve ilk sürümle karşılaştırır. Yanına oyun adı yazılırsa yalnız onu ölçer. Keyif oyunlarınınki `node scripts/balance-keyif.mjs`.

Günün Programı'na yeni bir oyun, `src/salon/program.ts` ve `daily_pool` tablosuna aynı başlangıç günüyle eklenir. Böylece o günden önceki programlar değişmez.

## Sıralama ve yönetim

`#/siralama` genel puanı, haftanın aktiflerini ve düello galibiyetlerini, `#/siralama/<oyun>` tek bir oyunu gösterir. İlk üç, oyunun menüsünde ve odasında da durur.

`#/yonetim` yalnız `staff` tablosundaki hesaba açılır: kim nerede, oyuncu hareketleri, hesap işlemleri, görüşler ve duyuru. Ayrı bir pakettir, oyuncular indirmez. Yetkiyi sunucu denetler; istemci yalnız neyi göstereceğine karar verir.

Sunucuda bu işlevler yokken oyunlar ve eski skor tabloları çalışmayı sürdürür, yeni bölümler kendini gizler ya da henüz açılmadığını yazar.

## Hız

`node scripts/size.mjs` derlemeden sonra ilk yüklenen kodun ve en büyük oyunun sınırı aşmadığını denetler; CI da çalıştırır. `scripts/measure.js` açılışı ve kare hızını, `scripts/measure-gpu.js` çizim maliyetini Playwright içinde ölçer. Değerler yalnız aynı bilgisayardaki önce ve sonra kıyası içindir.

Kodla kurulan odada iki cihaz WebRTC ile doğrudan bağlanır, kurulamazsa maç sunucudan sürer. Hızlı eşleşme her zaman sunucudan geçer.

## Klasörler

- `src/games/<ad>/`: bir oyun. Kurallar `rules.ts` ya da `world.ts` içinde çizimden ayrı ve testlidir.
- `src/shared/`: ortak kabuk, menü, ekranlar, ses, ayarlar. Yeni oyun eklemek için `src/shared/README.md`.
- `src/stage/`: kâğıt sahne, ışık ve müzik.
- `src/online/`: hesap, oda, sıralama.
- `src/admin/`: yönetim sayfaları. Hareketleri cümleye çeviren `words.ts` testlidir.
- `supabase/`: veritabanı değişiklikleri ve kayıt işlevi.

Görünüm kuralları `DESIGN.md` dosyasındadır.
