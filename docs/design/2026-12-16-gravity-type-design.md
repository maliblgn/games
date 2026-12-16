# Gravity Type — ilk oynanabilir sürüm (2026-12-16)

## Amaç
Ekranın altından fırlayan kelime kapsüllerini yere düşmeden klavyeyle yazıp patlatmak. Tek oyuncu, masaüstü tarayıcı, sunucu yok. Kaynak: kullanıcının brifi; aşağıdaki kararlar koordinasyonundur.

İlk hedefin sorusu tek: fırlatma, yazma ve patlatma döngüsü keyif veriyor mu?

## Kapsam
- Başlangıç ekranı: ad, Enter veya tıkla başla, dil seçimi (Türkçe varsayılan / İngilizce), en yüksek skor (localStorage).
- Fizik: matter-js ile yerçekimi, rastgele noktadan ve açıyla fırlatma, yan duvardan sekme. Fırlatma hızı ekran yüksekliğinden hesaplanır; kapsül üstten çıkmaz.
- Çarpışma yumuşak olacak: kapsüller üst üste okunmaz kalmayacak, biri diğerini aşağı çakmayacak. Sabit bir anahtarla kapatılabilir.
- Yazma: window keydown. İlk harfle kelime kilitlenir, Esc veya Backspace kilidi bırakır. Yanlış tuş kilitli kapsülü titretir ve komboyu sıfırlar.
- Havadaki kelimelerin ilk harfleri her zaman birbirinden farklıdır.
- Türkçe: I/ı ve İ/i dönüşümü doğru çalışır (`toLocaleLowerCase('tr')`); ç ğ ö ş ü yazılabilir.
- 3 can. Yazılmadan alttan çıkan kelime 1 can götürür.
- Puan: harf sayısı x 10 x kombo çarpanı x risk çarpanı. Risk çarpanı kapsül alt kenara ne kadar yakınken patlarsa o kadar büyür (x1–x3) ve patlama anında ekranda gösterilir.
- Zorluk: skorla fırlatma aralığı kısalır, kelimeler 3-4 harften 8+ harfe uzar.
- Oyun sonu: skor, en yüksek kombo, WPM, Enter ile tekrar.
- Görsel: koyu neon tema, kilit çerçevesi, diğerlerinin soluklaşması, sade patlama animasyonu.

## Kapsam dışı (sonraki tur)
Ses, parçacık efektleri, ekran sarsıntısı, altın ve bomba kapsülleri, kombo arka planı, mobil, çevrimiçi skor tablosu.

## Teknik
- Vite, React, TypeScript, Tailwind CSS, matter-js. Test için Vitest.
- framer-motion, howler ve canvas-confetti bu turda eklenmez; ihtiyaç doğunca.
- Kapsül konumları React state'inden geçmez; her karede DOM transform'una doğrudan yazılır.
- Sekme arka plana alınınca oyun durur; dönüşte fizik sıçraması olmaz.
- Oyun kuralları (kilitlenme, puan, kelime seçimi, harf dönüşümü) React'tan ve fizikten ayrı saf fonksiyonlardır ve testlidir.

## Yaklaşımlar
1. DOM kapsülleri + matter-js (seçilen): brife uyar, metin net, stil Tailwind ile kolay; birkaç düzine nesne için yeterli.
2. Tek canvas'a çizim: parçacıkta güçlü ama metin ve animasyon elle yapılır.
3. Oyun motoru (Phaser): hazır araç çok, React arayüzüyle iki dünya olur.

## Kabul ölçütü
- `npm run dev` ile açılır; başla, patlat, can kaybet, oyun sonu, tekrar oyna akışı hatasız döner.
- Konsolda hata yok; `npm test` ve `npm run build` geçer.
