# Ana ekran ve Atılım — ilk oynanabilir sürüm (2026-12-16)

## Amaç
Uygulama tek oyundan iki oyunluk bir salona dönüşür. Açılışta oyun seçilir, seçilen oyunun kendi giriş ekranına gidilir. İkinci oyun Atılım: saldırmak ile hareket etmenin aynı şey olduğu soluksuz bir arena oyunu. Kararlar koordinasyonundur.

## Ana ekran: Neon Salon
- İki büyük oyun kartı: ad, tek cümlelik anlatım, nasıl oynandığı (klavye / fare), o oyunun rekoru, küçük bir hareketli önizleme.
- Seçim tıklamayla, 1/2 tuşlarıyla ya da ok tuşları + Enter ile.
- Adresler: `#/` salon, `#/gravity-type`, `#/atilim`. Tarayıcının geri tuşu çalışır. Yönlendirme kütüphanesi eklenmez.
- Oyunların giriş ve sonuç ekranlarında "Ana ekran" düğmesi ve Esc salona döner.
- Ortak neon tema; her kartın kendi vurgu rengi.

## Atılım
- Arena ekranı doldurur; canvas 2D.
- Oyuncu yürümez. Tıklayınca (ya da Boşluk) imleç yönüne sabit menzilli, çok hızlı atılır. Atılım yolu üstündeki düşmanlar ölür. İmlece doğru menzili gösteren ince bir nişan çizgisi vardır.
- Atılım sırasında dokunulmazsın. En az bir düşman vurduysan atılım anında yeniden hazır olur; ıskaladıysan 0,8 saniye dolum beklersin ve savunmasızsın. Dolum oyuncunun üstünde görünür.
- Zincir: arka arkaya isabetli her atılım zinciri bir artırır; ıska ya da hasar sıfırlar. Puan = vurulan düşman x 10 x zincir çarpanı; tek atılımda birden çok düşman ek ödül verir. Zincir büyüdükçe arka plan rengi ve oyun hızı hafifçe artar.
- Düşmanlar kenardan, belirme uyarısıyla gelir. İki tür: takipçi (sana yavaşça yaklaşır) ve 400 puandan sonra koşucu (kısa durup o anki yerine doğru hızla atılır).
- 3 can. Düşman değerse can gider, kısa dokunulmazlık olur. Zorluk puanla artar.
- İlk saniyeler öğretici: tek düşman ve "Tıkla: içinden geç" yazısı.
- Giriş ekranı, oyun sonu (puan, en uzun zincir, hayatta kalma süresi), Enter ile tekrar, rekor localStorage'da.
- İsabette kısa duraklama, parçacık ve hafif sarsıntı; `prefers-reduced-motion` sarsıntıyı kapatır.
- Arayüz Türkçe.

## Kapsam dışı
Ses, güçlendirmeler, yükseltme seçimi, mobil, çevrimiçi skor. Gravity Type'ın oynanışı değişmez.

## Teknik
- Yeni bağımlılık yok.
- Yapı: `src/hub/`, `src/games/gravity-type/`, `src/games/atilim/`.
- Gravity Type'ın genel CSS seçicileri (main, header, h1, button, p, kbd, section) kendi kapsamına alınır; diğer ekranlara sızmaz.
- Oyundan çıkınca döngü, dinleyiciler ve zamanlayıcılar tamamen temizlenir; gidip gelince çift döngü oluşmaz.
- Atılım kuralları (isabet, zincir, puan, dolum, zorluk) çizimden ayrı saf fonksiyonlardır ve testlidir.
- Hızlı atılımda isabet, başlangıç-bitiş doğru parçasına göre hesaplanır; kare atlayınca düşman delinip geçilmez.
- Sekme arka plandayken oyun durur.
- Mevcut Gravity Type rekoru (`gravity-type:record`) korunur.

## Yaklaşımlar
1. Tek uygulama, hash ile yönlendirme (seçilen): yeni bağımlılık yok, oyunlar aynı temayı paylaşır.
2. Oyun başına ayrı HTML girişi: yalıtım iyi, geçişte sayfa yenilenir.
3. Yönlendirme kütüphanesi: üç adres için gereksiz.

## Kabul ölçütü
- Salondan iki oyuna girilip dönülebilir; Gravity Type eskisi gibi oynanır.
- Atılım: başla, vur, ıskala, can kaybet, oyun sonu, tekrar akışı hatasız.
- Konsol temiz; `npm test` ve `npm run build` geçer.
