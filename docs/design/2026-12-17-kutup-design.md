# Kutup — ilk oynanabilir sürüm (2026-12-17)

Tek tuşla kutbunu değiştir; duvarların çekmesi ve itmesiyle dikenlerin arasından süzül.

## Oyun
- Dikey koridor, oyuncu sürekli yukarı ilerler (ekran aşağı kayar). Sol ve sağ duvar zıt kutuplu ve iki renklidir.
- Space, tıklama ya da dokunma kutbu değiştirir: oyuncu bir duvara çekilir, diğerinden itilir. Hareket ivmelidir, anında ışınlanma yok. Renk, hangi duvara gittiğini açıkça gösterir.
- Duvara değmek zararsız; duvar dikenleri ve ortadaki engeller öldürür. Aradaki enerji küreleri ek puan.
- Engel üretimi her zaman geçilebilir olmalıdır (fizik sınırlarına göre; testle doğrulanır).
- Puan: gidilen mesafe + küre. Hız ve sıklık mesafeyle artar, üst sınırı vardır. Ölünce anında tekrar.

## Ortak sözleşme
- Oyunun tamamı `src/games/kutup/` altında; `index.tsx` varsayılan olarak `function Game({ onExit }: { onExit: () => void })` dışa verir.
- Giriş ekranı (ad, iki cümlelik anlatım, rekor, Başla), oyun içi HUD, oyun sonu ekranı. Enter ile başla ve tekrar oyna; giriş ve sonuç ekranında "Ana ekran" düğmesi ve Esc onExit çağırır; oyun sırasında Esc giriş ekranına döner.
- Rekor anahtarı `kutup:record`; localStorage kapalıysa oyun yine çalışır.
- Canvas 2D, ekranı doldurur; pencere boyutu değişince bozulmaz. CSS sınıfları `kt-` önekli, genel seçici yok. Arayüz Türkçe, koyu neon tema.
- Unmount olunca döngü, dinleyici ve zamanlayıcı kalmaz. Sekme arka plandayken oyun durur. Döngü sabit zaman adımlıdır.
- Kısa parçacık ve sarsıntı geri bildirimi; `prefers-reduced-motion` sarsıntıyı kapatır. Yoğun yanıp sönme yok.
- İlk saniyelerde kuralı gösteren kısa öğretici yazı.
- Kurallar çizimden ayrı saf fonksiyonlardır ve testlidir. Yeni bağımlılık yok. Ses yok.
