# Ortak oyun parçaları

Örnekler: canvas oyunu için `src/games/kule/`, büyük canvas oyunu için `src/games/atilim/`.

## Tek kişilik oyun

Her tek kişilik oyun `Solo.tsx` kabuğunda çalışır. Menü, sahne, can ve puan biletleri, duraklatma, perde duyurusu, ikinci şans, sonuç, rekor, müzik ve tur raporu kabuğundur; oyun bunları çizmez.

```tsx
<Solo game="kule" engine={play} onExit={onExit}/>          // canvas
<Solo game="katla" view={Board} onExit={onExit}/>          // React
```

- `engine(canvas, host)` `{ setPaused, stop, revive }` döner. Canvas saydamdır, zemini boyama; arkada sahne var. Üstteki biletler canvas'ın dışındadır.
- `view` bileşeni `{ host, paused, revived }` alır. `revived` artınca ikinci şans kullanılmıştır: son hatayı geri al.
- `host.random()` dışında rastgelelik kullanma (görsel kırıntılar hariç). Günlük oyunda herkese aynı tohumu verir.
- `host.hud({ score, lives, note })` her karede çağrılabilir. Süresi ve canı olmayan oyunlarda `lives` verme.
- `host.act(n, 'yenilik')` yeni perdeyi duyurur, sahnenin rengini değiştirir.
- `host.over(stats)` turu bitirir. Kabuk ikinci şansı kendisi sunar ve `revive()` çağırır; `revive` turu gerçekten oynanır duruma getirmeli. İkinci şansın anlamı yoksa ikinci değere `true` ver.

`acts.ts`: `createActs()` süreye bağlı perde sayar. `tick(dt)` yeni perdede `true` döner, `level` 0 ile 1 arası baskıdır, `hurt()` 8 saniye yumuşatır. Zorluk her zaman `level` ve `act` ile hesaplanır, puanla değil. Süre yerine bölümle ilerleyen oyun `createActs(Infinity)` ve `next()` kullanır. Yeni perdede bir can geri verilir.

## Görünüm

- `stage/paper.ts`: `paper(c, path, x, y, { fill, turn, sx, sy, depth })` canvas'a gölgeli, kenarı ışıklı kâğıt parça basar. `circle`, `slab`, `tear`, `moveScraps`, `drawScraps` yardımcıdır. `shadowBlur` kullanma, telefonda yavaştır. `Path2D` nesnelerini her karede yeniden kurma.
- `stage/Stage.tsx`: `<Stage game act playing/>` sahnenin kendisi. DOM parçalarında aynı yönlü gölge için `lamp` değerlerini ya da `solo.css` içindeki bilet gölgesini kullan.
- Renkler `catalog.ts` içindeki `field, on, main, counter` ve `#fffdf6` ile sınırlı kalır; türev için `stage/color.ts` `shade(hex, açıklık, ton)`.
- Yazı canvas'ta `face(boyut, kalınlık)` ile. Oyun alanında 14 pikselden küçük yazı yok.

## Diğer

- `quality.ts`: yavaş cihazda görüntüyü kademeli hafifletir. Canvas oranını `devicePixelRatio` yerine `pixelRatio()` ile al ve her karede yokla; oran değişince yalnız canvas'ın piksel sayısı değişir, oyun ölçüsü değişmez. `createLoop` bunu kendisi yapar.
- `feedback.ts`: `sound('start' | 'hit' | 'error' | 'score' | 'end' | 'record')`, `vibrate('hit' | 'error')`. Ayarı kendileri kontrol eder.
- `records.ts`: Rekor anahtarı `<oyun>:record`; kaydı kabuk yapar.
- `screens.tsx`: iki kişilik oyunlarda `PauseControl` ve `VersusResult`.
- `ScreenKeyboard.tsx`: Türkçe ekran klavyesi. Harf yazılan oyunda `Solo`'ya `typing` ver.

- `TopThree.tsx`: menüde ve odada ilk üç. `GameMenu` kendisi koyar; birden çok tablosu olan oyun `board` verir.
- `pulse.ts`: sekme görünürken ve bağlantı varken yinelenen iş. Kendi `setInterval`'ını kurma.
- `turkish.ts`: özel ada ek (`withSuffix('Kule', 'in')` → Kule'de). Yazıldığı gibi okunmayan yeni oyun adını buradaki listeye ekle.

## Telefon

- `back.ts`: geri tuşu ve kenar kaydırması. Geri basışını dinleyecek katman `useBack(onBack, armed, active)` kullanır; en son açılan katman ilk cevap verir. Sayfadan çıkarken `location.hash` yazma, `leave('#/')` çağır; geçmiş böyle şişmez. `<dialog>` için `openDialog(dialog)`.
- `wake.ts`: tur sürerken ekran kararmaz. `PauseControl` bunu ve geri tuşunu kendisi bağlar.
- `audio.ts`: tek `AudioContext`. Yeni bir tane açma; iOS'ta kesintiden sonra yenilenen budur.
- `typing.ts`: ekran klavyesi açıkken kökte `data-typing` vardır; görünen alan `--seen` ve `--seen-top` ile ölçülür.
- `device.ts`: `isTouch`, `canVibrate`, `copyText`, yükleme önerisi. Uygulama içi tarayıcıda pano olmayabilir, `navigator.clipboard` yerine `copyText` kullan.
- `:hover` kuralı her zaman `@media (hover:hover)` içinde durur, yanında `:active` karşılığı olur. Aynı anda birden çok parmak gelen düğmede `isPrimary` süzgeci koyma.
