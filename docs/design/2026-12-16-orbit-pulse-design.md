# Orbit Pulse — ilk oynanabilir sürüm (2026-12-16)

Kaynak: kullanıcının briefi. Boşluk bırakılan noktalardaki kararlar koordinasyonundur.

## Oyun
Tek tuşlu ritim ve yörünge refleks oyunu. Küre bir çember üzerinde sabit açısal hızla döner; Space, tıklama ya da dokunma ile merkezden dışa doğru düz fırlar ve sıradaki yörüngeye yerleşmeye çalışır.

## Kurallar
- Yörüngeler eşmerkezli değil, zincirdir: sıradaki çember rastgele bir yönde, öncekiyle çakışmadan durur. Fırlayan küre merkezden dışa düz gider ve sıradaki çembere ilk değdiği noktada değerlendirilir.
- Sıradaki çemberde parlayan bir hedef yayı vardır ve mevcut yörüngeden her zaman vurulabilir olmalıdır.
- Yayın orta kısmı "Mükemmel": şok dalgası, hafif sarsıntı, kombo artar, ek puan. Kenarlar normal geçiş: kombo korunur. Yay dışı ya da boşluk: küre parçalanır, oyun biter.
- Her geçiş 1 puan, mükemmel 2 puan, kombo çarpanıyla.
- Hız puanla artar (üst sınırı olur), yay kısalır (alt sınırı olur). Dönüş yönü atlayışlarda değişebilir.
- Skor 10'dan sonra yörüngelerde dönen kırmızı dikenler; hedef her zaman ulaşılabilir kalır.
- Kamera yeni aktif yörüngeyi yaylı hareketle merkeze taşır.

## Görsel ve ses
- Arka plan `#050508`, küre `#38bdf8`, hedef `#10b981`, diken `#f43f5e`, mükemmel `#facc15`.
- Canvas: ışık izi, şok dalgası, düşük opaklıkta nabız atan halkalar. UI geçişleri framer-motion, ikonlar lucide-react.
- Web Audio: her atlayışta pentatonik dizide bir üst nota, mükemmel çınlaması, çarpışma bası. Sesi aç/kapa, tercih saklanır. Ses ya da görsel dosyası yok.
- `prefers-reduced-motion` sarsıntıyı kapatır. Yoğun yanıp sönme yok.

## Arayüz
- Başlangıç: dönen yörünge arka planı, başlık, ses ikonu, "Oynamak için tıkla veya SPACE'e bas", en yüksek skor.
- HUD: büyük saydam skor, altında kombo.
- Oyun sonu: skor, en yüksek kombo, mükemmel sayısı, anında yeniden başlatma (yanlışlıkla atlanmasın diye en fazla 250 ms tuş yok sayılabilir).
- Arayüz Türkçe. Dokunmatik çalışır.

## Kabul
Başla, atla, mükemmel, dikenler, oyun sonu, tekrar akışı hatasız; konsol temiz; kurallar testli; `npm test` ve `npm run build` geçer.
