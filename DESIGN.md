# Oyun OynaMali tasarım kuralları

Her oyun bir afiştir: tek düz zemin rengi, birkaç net geometrik şekil, büyük ve geniş bir başlık. Site sayfaları açık gri zeminde (`--paper`) koyu mürekkeple (`--ink`) yazılır.

## Renk

Oyun renkleri yalnız `src/games/catalog.ts` içinde durur. `theme(id)` bunları `--field` (zemin), `--on` (zemindeki yazı), `--main` ve `--counter` olarak verir. Canvas çizimleri aynı değerleri `catalog[id]` üzerinden okur. Bir sahnede gerekiyorsa en çok iki ek renk, çizim dosyasının başında tanımlanır.

İki kişilik oyunlarda 1. oyuncu hep mavi (`--p1`), 2. oyuncu hep kırmızıdır (`--p2`). Tehlike, ödül ve oyuncu ayrımı yalnız renge bırakılmaz; biçim, işaret ya da konum da farklı olur.

Yazı ile zemin arasında en az 4,5:1, büyük yazıda ve oyun şekillerinde en az 3:1 karşıtlık aranır.

## Kullanılmayanlar

Parlama (`shadowBlur`, `text-shadow`, renkli `box-shadow`), renk geçişi, ızgara ya da noktalı zemin, eğik yazı, tek kenar şeridi, süs için eş aralıklı yazı tipi, simge yerine emoji ya da Unicode işaret.

## Yazı

Tek aile Archivo. Başlıklar `.title` sınıfını alır (geniş ve kalın). Canvas'ta `face(size, weight)` kullanılır. Rakamlar sabit genişliktedir.

## Bileşenler

- `GameMenu` bütün oyunların açılış ekranıdır. Seçenekler içine `Choice` ile konur. Enter başlatır, Esc çıkar.
- `PauseControl`, `ResultScreen` ve `VersusResult` tuşlarını kendileri dinler. Oyunlar menü ya da sonuç için ayrıca Enter ve Esc dinlemez.
- Düğmeler `.btn`, ana eylem `.btn .btn-main`. Dokunma alanı en az 44 piksel.
- Canlar `hearts()` ile çizilir: dolu ve boş kalp.

## Hareket

Vuruş hissi kısa ölçek değişimi ve şekilden kopan düz parçalarla verilir. "Hareketi azalt" ayarı ile işletim sistemi tercihi parçaları, izleri ve sarsıntıyı kapatır.
