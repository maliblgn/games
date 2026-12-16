# Yankı — ilk oynanabilir sürüm (2026-12-17)

Kendi geçmiş hareketlerin düşmana dönüşür.

## Oyun
- Oyuncu imleci (ya da parmağı) sınırlı hızla takip eder; ok tuşları / WASD da çalışır.
- Tur: arenada sırayla beliren 5 enerji çekirdeğini topla. Tur bitince o turda izlediğin yol, sonraki turlarda aynı zamanlamayla tekrar oynayan bir hayalet olur (yol bitince başa sarar).
- Hayalete değmek oyunu bitirir. En çok 8 hayalet; fazlasında en eskisi söner.
- Haksız ölüm olmaz: tur başında kısa bir süre ve hayalet oyuncunun üstünde belirirse ayrılana kadar zararsızdır; zararsız hayalet soluk çizilir.
- Çekirdek hayaletin ya da oyuncunun tam üstünde belirmez.
- Puan: çekirdek x 10 x tur. HUD: tur, hayalet sayısı, puan.

## Ortak sözleşme
- Oyunun tamamı `src/games/yanki/` altında; `index.tsx` varsayılan olarak `function Game({ onExit }: { onExit: () => void })` dışa verir.
- Giriş ekranı (ad, iki cümlelik anlatım, rekor, Başla), oyun içi HUD, oyun sonu ekranı. Enter ile başla ve tekrar oyna; giriş ve sonuç ekranında "Ana ekran" düğmesi ve Esc onExit çağırır; oyun sırasında Esc giriş ekranına döner.
- Rekor anahtarı `yanki:record`; localStorage kapalıysa oyun yine çalışır.
- Canvas 2D, ekranı doldurur; pencere boyutu değişince bozulmaz. CSS sınıfları `yk-` önekli, genel seçici yok. Arayüz Türkçe, koyu neon tema.
- Unmount olunca döngü, dinleyici ve zamanlayıcı kalmaz. Sekme arka plandayken oyun durur. Döngü sabit zaman adımlıdır.
- Kısa parçacık ve sarsıntı geri bildirimi; `prefers-reduced-motion` sarsıntıyı kapatır. Yoğun yanıp sönme yok.
- İlk saniyelerde kuralı gösteren kısa öğretici yazı.
- Kurallar çizimden ayrı saf fonksiyonlardır ve testlidir. Yeni bağımlılık yok. Ses yok.
