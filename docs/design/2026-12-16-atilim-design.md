# Atılım — ilk oynanabilir sürüm (2026-12-16)

Saldırmak ile hareket etmenin aynı şey olduğu soluksuz bir arena oyunu. Kararlar koordinasyonundur.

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

## Teknik
- Yeni bağımlılık yok, canvas 2D.
- Rekor anahtarı `atilim:record`.
- Kurallar (isabet, zincir, puan, dolum, zorluk) çizimden ayrı saf fonksiyonlardır ve testlidir.
- İsabet, atılımın başlangıç-bitiş doğru parçasına göre hesaplanır.
- Sekme arka plandayken oyun durur.

## Kapsam dışı
Ses, güçlendirmeler, yükseltme seçimi, mobil, çevrimiçi skor.

## Kabul
Başla, vur, ıskala, can kaybet, oyun sonu, tekrar akışı hatasız; konsol temiz; `npm test` ve `npm run build` geçer.
