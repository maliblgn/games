# Gravity Type

Masaüstü tarayıcıda oynanan Türkçe ve İngilizce kelime oyunu.

## Çalıştırma

Node.js 22.12+ ve npm ile proje kökünde `npm ci`, ardından `npm run dev` çalıştırıp terminaldeki adresi açın. Testler için `npm test`, üretim derlemesi için `npm run build` kullanın.

## Oynanış

Dili seçin ve Enter'a basın veya Başla'ya tıklayın. İlk harf hedefi kilitler. Kelimeyi tamamlayarak kapsülü patlatın. Esc veya Backspace kilidi bırakır. Yanlış harf komboyu sıfırlar. Kaçan her kapsül bir can götürür ve komboyu bozar. Üç can bitince Enter ile yeniden oynayın.

Puan, harf sayısı × 10 × kombo × risk olarak hesaplanır ve en yakın tam sayıya yuvarlanır. Kombo çarpanı ×1 ile başlar, her kelimede 0,25 artarak ×3'e ulaşır. Kapsül alt kenara yaklaştıkça risk ×1'den ×3'e çıkar. WPM, tamamlanan kelimelerdeki her beş harfi bir kelime sayar. Rekor bu tarayıcıda saklanır.
