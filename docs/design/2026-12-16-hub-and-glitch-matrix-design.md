# Ana ekran ve Glitch Matrix — ilk oynanabilir sürüm (2026-12-16)

## Amaç
Uygulama tek oyundan iki oyunluk bir salona dönüşür. Açılışta oyun seçilir, seçilen oyunun kendi giriş ekranına gidilir. İkinci oyun, kullanıcının briefindeki görsel hafıza oyunu Glitch Matrix. Brief'in boş bıraktığı noktalardaki kararlar koordinasyonundur.

## Ana ekran: Neon Salon
- İki büyük oyun kartı: ad, tek cümlelik anlatım, nasıl oynandığı (klavye / fare-dokunma), o oyunun rekoru, küçük hareketli önizleme.
- Seçim tıklamayla, 1/2 tuşlarıyla ya da ok tuşları + Enter ile.
- Adresler: `#/` salon, `#/gravity-type`, `#/glitch-matrix`. Tarayıcının geri tuşu çalışır. Yönlendirme kütüphanesi eklenmez.
- Oyunların giriş ve sonuç ekranlarında "Ana ekran" düğmesi ve Esc salona döner.

## Glitch Matrix
### Döngü
Gözlem (hedefler yanar) → glitch geçişi (ızgara kapanır) → geri çağırma (oyuncu işaretler) → seviye tamam (konfeti) → sonraki seviye. HUD'da durum yazısı: "DESENİ İZLE", "SİSTEM BOZULUYOR...", "VERİYİ GERİ YÜKLE".

### Kurallar
- Izgara: seviye 1-2 3x3, 3-4 4x4, 5-7 5x5, 8+ 6x6. Hedef sayısı seviyeyle 3'ten başlayıp artar, ızgaranın yarısını geçmez.
- Gösterim süresi 1600 ms'den başlar, seviyeyle kısalır, 700 ms altına inmez.
- Klasik mod: sıra önemsiz. Sıralı mod: hedefler gözlemde tek tek yanar, aynı sırayla seçilir; sıra dışı seçim hatadır.
- Seviye 5+: kırmızı tuzak kareler gözlemde gösterilir; seçilirse can gider.
- Seviye 8+: glitch sırasında matris 90 derece döner. Dönüş görünür biçimde canlandırılır; doğru cevap dönmüş konumlardır.
- 3 can. Hatalı seçim 1 can götürür ve komboyu sıfırlar; bulunan kareler kalır, seviye devam eder. Aynı kare ikinci kez ceza vermez.
- Gözlem ve glitch sırasında tıklama yok sayılır.
- Puan: doğru kare x 100 x kombo çarpanı; hatasız seviye ek ödül.
- Oyun sonu: en yüksek seviye, doğruluk %, skor, tek tıkla yeniden başlat. Rekor seviye mod başına localStorage'da.

### Görsel ve ses
- Arka plan `#09090b`, cyan `#06b6d4`, magenta `#d946ef`, hata `#ef4444`.
- Glitch: clip-path, skew, RGB gölge kayması (gsap zaman çizelgesi). Seçilen kare yay fiziğiyle 3D döner (framer-motion). Hatada kısa sarsıntı ve kırmızı parazit. Seviye sonunda canvas-confetti.
- Sesler Web Audio API ile kodda üretilir; aç/kapa düğmesi, tercih saklanır. Ses dosyası ve görsel dosyası yok. İkonlar lucide-react.
- Glitch kısa olur, saniyede üçten fazla yanıp sönme yoktur; `prefers-reduced-motion` sarsıntı ve parazit hareketini sadeleştirir.
- Dokunmatik çalışır, 6x6 küçük ekrana sığar.
- Arayüz Türkçe.

## Kapsam dışı
Çevrimiçi skor, ek modlar. Gravity Type'ın oynanışı değişmez.

## Teknik
- Yeni bağımlılıklar yalnız: framer-motion, gsap, canvas-confetti (ve tipi), lucide-react.
- Yapı: `src/hub/`, `src/games/gravity-type/`, `src/games/glitch-matrix/`.
- Gravity Type'ın genel CSS seçicileri (main, header, h1, button, p, kbd, section) kendi kapsamına alınır.
- Oyundan çıkınca döngü, zamanlayıcı, gsap zaman çizelgesi, ses bağlamı ve dinleyiciler temizlenir.
- Kurallar (seviye ayarı, hedef seçimi, döndürme, seçim sonucu, puan) arayüzden ayrı saf fonksiyonlardır ve testlidir.
- Sekme arka plandayken gözlem süresi işlemez.
- `gravity-type:record` anahtarı korunur.

## Yaklaşımlar
1. Tek uygulama, hash ile yönlendirme (seçilen): yeni yönlendirme bağımlılığı yok, ortak tema.
2. Oyun başına ayrı HTML girişi: yalıtım iyi, geçişte sayfa yenilenir.
3. Yönlendirme kütüphanesi: üç adres için gereksiz.

## Kabul ölçütü
- Salondan iki oyuna girilip dönülebilir; Gravity Type eskisi gibi oynanır.
- Glitch Matrix: iki modda başla, seviye geç, hata yap, oyun sonu, tekrar akışı hatasız.
- Konsol temiz; `npm test` ve `npm run build` geçer.
