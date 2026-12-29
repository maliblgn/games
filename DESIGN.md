# OynaMali tasarım kuralları

Site bir kâğıt tiyatrosudur. Her oyun, üst üste dizilmiş kesik kâğıtlardan kurulu bir sahnedir ve sahnenin bir lambası vardır. İmleç lambayı taşır; yakın kâğıtlar uzaktakilerden çok kayar, gölgeler lambadan uzağa düşer.

## Sahne

`src/stage/sets/<oyun>.tsx` o oyunun sahnesini 1600×1000'lik tahtada katman katman tanımlar; `scenes.tsx` sahneleri istenince yükler. Minyatürler derlemede aynı sahneden SVG dosyasına yazılır. `z` 0 en arkadaki, 1 izleyiciye en yakın kâğıttır. Kahraman sahnenin sağında, x 1050 dolayında durur; solu perde örter ve yazı perdenin üstüne gelir. Perde oyunun zemin rengindedir, bu yüzden yazı her sahnede okunur.

Oyun sürerken `playing` ile yalnız düz dekor kalır ve karşıtlığı düşer. Oyun parçasıyla karışabilecek hiçbir şey dekorda durmaz.

Her perdede (`act`) renk tonu döner, açıklık aynı kalır. Böylece parçaların okunurluğu değişmez.

## Kâğıt

- Parçaların kenarı temizdir, dolgusu düzdür. Üst kenarda ince bir ışık, altta gölge vardır.
- Canvas'ta `paper()` kullanılır. Gölge yönünü `lamp` verir. `shadowBlur` telefonda yavaş olduğu için kullanılmaz.
- Sahnenin bulanık gölgeleri ayrı katmandır ve bir kez resme alınır (`shadow.ts`). Hareket eden katmana CSS `filter` konmaz, her karede yeniden hesaplanır. Hareket yalnız `transform` ile yapılır.
- Bilgi, kâğıt bilet ve etiketlerle gösterilir (`solo.css`).

## Renk

Oyun renkleri yalnız `src/games/catalog.ts` içindedir: `field` zemin, `on` zemindeki yazı, `main` ve `counter` şekiller. Ara tonlar `shade()` ile türetilir. Ortak krem `#fffdf6`, ortak mürekkep `#15191e`.

İki kişilik oyunlarda 1. oyuncu mavi (`--p1`), 2. oyuncu kırmızıdır (`--p2`). Anlam yalnız renge bırakılmaz; biçim, işaret ya da konum da ayrılır. Yazıda en az 4,5:1, büyük yazı ve oyun parçalarında en az 3:1 karşıtlık aranır.

## Yazı

Tek aile Archivo. Başlıklar `.title` (geniş ve kalın), canvas'ta `face(boyut, kalınlık)`. Site adı `Brand` bileşeniyle yazılır.

## Bileşenler

- `Solo` tek kişilik her oyunun kabuğudur; `GameMenu`, HUD, duraklatma, ikinci şans ve sonuç ondan gelir.
- `TurnMatch` sıra tabanlı iki kişilik oyunların kabuğudur.
- Düğmeler `.btn`, ana eylem `.btn .btn-main`. Dokunma alanı en az 44 piksel.

## Paylaşım kartı

Oyuncunun götürdüğü resim sahnenin kendi kâğıtlarından çizilir, oyunun adını ve site adını taşır. Oyuncu adı yalnız odada oynanan oyunda yazılır. Resim `giveCard` ile verilir: telefonda paylaşılır, bilgisayarda dosya olarak iner.

## Sıralama

İlk üç kâğıt basamaklarda durur: genel sıralamada kırmızı perdenin, oyun sıralamasında o oyunun minyatürünün önünde. Birincinin basamağı sarıdır; sıra ayrıca rakamla ve yükseklikle anlatılır. İsimler her zaman krem etikettedir, sahnenin üstüne çıplak yazı gelmez. Kendi satırın mürekkep zeminlidir ve ekranda değilken altta durur.

`TopThree` yerini ilk çizimde ayırır ve Başla düğmesinden sonra gelir. Rozetler (`Badges`) isim yanında yuvarlak damga, profilde yazılı etikettir.

## Yönetim

Sahne arkasıdır: üstte ana ekrandaki koyu ön kenar bölümleri taşır, iş düz kâğıt zeminde durur. Süs yalnız “şu an sitede” bölümündedir; oradakiler bulundukları oyunun sahnesinde görünür. Grafikte miktar tek renktir (`--p1`), seçili gün mürekkeptir, yoğunluk aynı mavinin beş açıklığıdır. Ölçüsü farklı sayılar aynı eksene konmaz. Telefonda oyuncu listesi iki satırlık kayıtlara döner. Geri alınamayan işler ve hesap işlemleri pencerede onaylanır.

## Hareket

Sahne değişince kâğıtlar arkadan öne sırayla girer. Vuruşta parça yırtılır (`tear`). "Hareketi azalt" ayarı ve işletim sistemi tercihi ışığı, kaymayı, kırpıntıyı ve sarsıntıyı durdurur; sahne aynı görünür.
