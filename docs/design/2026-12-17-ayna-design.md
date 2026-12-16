# Ayna — ilk oynanabilir sürüm (2026-12-17)

Ateş edemezsin; gelen mermiyi doğru anda sektirip sahibine yollarsın.

## Oyun
- Oyuncu ortada sabittir. Kalkan bir yaydır ve imlecin yönüne döner; sol/sağ ok da döndürür.
- Çevrede taretler belirir, ateşlemeden önce görünür uyarı verir ve merkeze mermi yollar.
- Kalkana çarpan mermi durur. Çarpmadan hemen önce (150 ms pencere) tıklanır ya da Boşluk'a basılırsa "tam sektirme": mermi büyüyüp sahibine döner ve tareti yok eder. Erken ya da boş basış kısa bir bekleme cezası verir, böylece tuşa sürekli basmak işe yaramaz.
- İleri dalgalarda hızlı mermi ve zırhlı taret (iki tam sektirme).
- 3 can. Art arda tam sektirme kombo çarpanını büyütür. İlk dalga tek ve yavaş mermiyle öğretir.

## Ortak sözleşme
- Oyunun tamamı `src/games/ayna/` altında; `index.tsx` varsayılan olarak `function Game({ onExit }: { onExit: () => void })` dışa verir.
- Giriş ekranı (ad, iki cümlelik anlatım, rekor, Başla), oyun içi HUD, oyun sonu ekranı. Enter ile başla ve tekrar oyna; giriş ve sonuç ekranında "Ana ekran" düğmesi ve Esc onExit çağırır; oyun sırasında Esc giriş ekranına döner.
- Rekor anahtarı `ayna:record`; localStorage kapalıysa oyun yine çalışır.
- Canvas 2D, ekranı doldurur; pencere boyutu değişince bozulmaz. CSS sınıfları `ay-` önekli, genel seçici yok. Arayüz Türkçe, koyu neon tema.
- Unmount olunca döngü, dinleyici ve zamanlayıcı kalmaz. Sekme arka plandayken oyun durur. Döngü sabit zaman adımlıdır.
- Kısa parçacık ve sarsıntı geri bildirimi; `prefers-reduced-motion` sarsıntıyı kapatır. Yoğun yanıp sönme yok.
- İlk saniyelerde kuralı gösteren kısa öğretici yazı.
- Kurallar çizimden ayrı saf fonksiyonlardır ve testlidir. Yeni bağımlılık yok. Ses yok.
