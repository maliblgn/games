# Balyoz — ilk oynanabilir sürüm (2026-12-17)

Silahın, zincirin ucundaki ağır top; yalnız savurarak hasar verirsin.

## Oyun
- Oyuncu imleci (ya da parmağı) sınırlı hızla takip eder; ok tuşları / WASD da çalışır.
- Top zincire bağlıdır ve ağırlık hissi verir (basit kendi fiziği). Daireler çizince hızlanır.
- Top yalnız eşik hızının üstündeyken öldürür; bu durumda belirgin parlar ve iz bırakır. Yavaş top düşmana zarar vermez.
- Düşmanlar kenardan uyarıyla gelir: hafif (takip eder) ve ağır (500 puandan sonra, daha yüksek top hızı ister).
- 3 can, hasardan sonra kısa dokunulmazlık. Tek savurmada art arda öldürme zincir çarpanını büyütür. Zorluk puanla artar.

## Ortak sözleşme
- Oyunun tamamı `src/games/balyoz/` altında; `index.tsx` varsayılan olarak `function Game({ onExit }: { onExit: () => void })` dışa verir.
- Giriş ekranı (ad, iki cümlelik anlatım, rekor, Başla), oyun içi HUD, oyun sonu ekranı. Enter ile başla ve tekrar oyna; giriş ve sonuç ekranında "Ana ekran" düğmesi ve Esc onExit çağırır; oyun sırasında Esc giriş ekranına döner.
- Rekor anahtarı `balyoz:record`; localStorage kapalıysa oyun yine çalışır.
- Canvas 2D, ekranı doldurur; pencere boyutu değişince bozulmaz. CSS sınıfları `by-` önekli, genel seçici yok. Arayüz Türkçe, koyu neon tema.
- Unmount olunca döngü, dinleyici ve zamanlayıcı kalmaz. Sekme arka plandayken oyun durur. Döngü sabit zaman adımlıdır.
- Kısa parçacık ve sarsıntı geri bildirimi; `prefers-reduced-motion` sarsıntıyı kapatır. Yoğun yanıp sönme yok.
- İlk saniyelerde kuralı gösteren kısa öğretici yazı.
- Kurallar çizimden ayrı saf fonksiyonlardır ve testlidir. Yeni bağımlılık yok. Ses yok.
