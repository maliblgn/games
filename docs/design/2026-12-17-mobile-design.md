# Mobil uyarlama (2026-12-17)

## Amaç
Sekiz oyun ve ana ekran telefonda rahat oynanır. Masaüstü davranışı değişmez.

## Ortak kurallar
- Hedef: dikey telefon (360x640 - 430x932); yatayda da bozulmaz (en küçük 640x360). Dokunmatik cihaz `(pointer: coarse)` ile anlaşılır.
- Yükseklik `100dvh`; çentik ve alt çubuk için `env(safe-area-inset-*)`.
- Oyun alanında sayfa kaymaz, yakınlaşmaz, uzun basınca seçim ya da menü açılmaz (`touch-action: none`, `user-select: none`). Menü ve sonuç ekranları sığmıyorsa kaydırılabilir.
- Telefonda Esc ve Enter yoktur: oyun sırasında sağ üstte ya da sol üstte en az 44x44 bir çıkış düğmesi bulunur (oyunun giriş ekranına döner). Düğme HUD ile çakışmaz.
- Tüm dokunma hedefleri en az 44x44.
- Dokunmatikte yazılar klavye tuşu anmaz ("Boşluk", "Enter", "imleç" yerine "dokun", "sürükle"); klavye rozetleri gizlenir.
- Dar ekranda oyun dünyası ölçeklenir: hiçbir hedef ya da tehdit ekran dışında kalmaz, parmak oyuncuyu kapatmaz.
- Pointer Events kullanılır; `pointercancel` ve parmağın kalkması girdiyi temiz bırakır. İkinci parmak oyunu bozmaz.

## Oyun başına
- Gravity Type: dokunmatikte sistem klavyesi yerine oyun içi ekran klavyesi (Türkçe seçiliyken ç ğ ı i ö ş ü dahil Q dizilimi, İngilizce seçiliyken İngilizce), altta sabit; kelimeler klavyenin üstünde oynar. Kilit bırakma tuşu vardır. Kapsül ve yazı boyutu dar ekrana göre küçülür, aynı anda üst üste binmez.
- Glitch Matrix: 6x6 ızgara 360 px genişliğe sığar, HUD ve durum yazısı birlikte görünür.
- Orbit Pulse: ekranın her yerine dokunmak atlar; kamera dar ekranda hedef çemberi her zaman tümüyle gösterir.
- Atılım: dokunduğun yöne anında atılırsın. Varlık boyutları ve menzil küçük ekrana ölçeklenir.
- Yankı ve Balyoz: göreli sürükleme (parmağın hareketi oyuncuyu aynı yönde taşır, parmak ekranın neresinde olursa olsun). Fare davranışı aynı kalır.
- Ayna: sürüklemek yalnız kalkanı döndürür; ayrı büyük "SEKTİR" düğmesi (ikinci parmakla basılabilir) sektirir. Sürükleme bekleme cezası tetiklemez. Taret halkası dar ekrana sığar.
- Kutup: dokunmak kutbu değiştirir; koridor ve HUD dar ekrana sığar.
- Ana ekran: dar ekranda iki sütun kompakt kartlar, sayfa kaydırılır; klavye ipuçları gizlenir. Gravity Type kartı telefonda da oynanabilir.

## Teknik
Yeni bağımlılık yok. Mevcut testler geçer; yeni kural (ölçek, göreli sürükleme, dokunma eşlemesi) saf fonksiyonsa testlenir.
