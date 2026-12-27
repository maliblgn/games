# Oyun OynaMali

Tarayıcıda oynanan on üç kısa oyun: sekizi tek kişilik, beşi iki kişilik.

Ana ekranda (`#/`) bir afişe tıklayın ya da ok tuşlarıyla seçip Enter'a basın. Rakam tuşları afişleri ekrandaki sırayla açar. Son oynadığınız oyun büyük afişe geçer. Oyunların giriş ve sonuç ekranlarından Ana ekran düğmesi veya Esc ile dönebilirsiniz.

Görünüm kuralları `DESIGN.md`, oyunların adları ve renkleri `src/games/catalog.ts` dosyasındadır.

## Çalıştırma

Node.js 22.12+ ve npm ile proje kökünde `npm ci`, ardından `npm run dev` çalıştırıp terminaldeki adresi açın. Testler için `npm test`, üretim derlemesi için `npm run build` kullanın.

## Gravity Type (`#/gravity-type`)

Dili seçin ve Enter'a basın veya Başla'ya tıklayın. İlk harf hedefi kilitler. Kelimeyi tamamlayarak kapsülü patlatın. Backspace kilidi bırakır, Esc oyunu duraklatır. Yanlış harf komboyu sıfırlar. Kaçan her kapsül bir can götürür ve komboyu bozar. Üç can bitince Enter ile yeniden oynayın.

Puan, harf sayısı × 10 × kombo × risk olarak hesaplanır ve en yakın tam sayıya yuvarlanır. Kombo çarpanı ×1 ile başlar, her kelimede 0,25 artarak ×3'e ulaşır. Kapsül alt kenara yaklaştıkça risk ×1'den ×3'e çıkar. WPM, tamamlanan kelimelerdeki her beş harfi bir kelime sayar. Rekor bu tarayıcıda saklanır.

## Glitch Matrix (`#/glitch-matrix`)

Yanan kareleri izleyin. Izgara kapanınca karelere tıklayın veya dokunun. Klasik modda sıra serbesttir. Sıralı modda kareleri yandıkları sırayla seçin. Sekme arka plandayken gözlem süresi durur.

- Izgara 3×3 başlar, 3, 5 ve 8. seviyelerde birer sıra ve sütun büyür. Hedef sayısı üçten başlar ve her seviyede bir artar, en fazla ızgaranın yarısına ulaşır.
- Gösterim süresi 1600 ms ile başlar ve her seviyede 100 ms kısalarak 700 ms'ye iner. Sıralı modda bu süre her kare için geçerlidir.
- 5. seviyeden itibaren iki kırmızı tuzaktan kaçının. 8. seviyeden itibaren ızgara saat yönünde 90° döner. Karelerin yeni konumlarını seçin.
- Üç canınız var. Hata bir can götürür ve komboyu sıfırlar. Bulunan kareler kalır. Aynı kare bir seviyede yalnızca bir kez can götürür. Erken seçilen hedefi sırası geldiğinde yeniden seçin.
- Doğru seçim 100 × kombo çarpanı kazandırır. Çarpan ×1'den başlar ve art arda her üç doğru seçimden sonra bir artarak ×5'e ulaşır. Hatasız seviye 500 puan daha kazandırır.
- Sonuçta ulaştığınız seviye, doğruluk oranı ve skor görünür. Tekrar oyna aynı modda başlatır. Her modun en yüksek seviyesi ve ses tercihi tarayıcıda saklanır.

## Orbit Pulse (`#/orbit-pulse`)

Küre yörüngede dönerken Space'e basın, tıklayın ya da dokunun. Sıradaki çemberin renkli yayına denk gelirse yerleşir; yayın ortası "Mükemmel" sayılır. Iskalamak oyunu bitirir. Skor 10'dan sonra dikenlerden kaçın.

## Atılım (`#/atilim`)

İmleçle nişan alın, tıklayın ya da Boşluk tuşuna basın. Düşmanların içinden geçerseniz atılım hemen yenilenir; ıskalarsanız 0,8 saniye beklersiniz. Üç canınız var.

## Yankı (`#/yanki`)

İmleç, dokunma ya da WASD ile hareket edip beş enerji çekirdeği toplayın. Her tur bitince o turdaki yolunuz hayalet olarak geri döner. Hayalete değmek oyunu bitirir.

## Balyoz (`#/balyoz`)

Hareket ettikçe zincirli top savrulur. Top yalnız hızlıyken düşmanı ezer; ağır düşman daha yüksek hız ister. Üç canınız var.

## Ayna (`#/ayna`)

Kalkanı imleçle ya da sol-sağ okla mermiye çevirin. Çarpmadan hemen önce tıklarsanız ya da Boşluk'a basarsanız mermi tarete döner. Boşa basmak kısa bir bekleme getirir.

## Kutup (`#/kutup`)

Space, tıklama ya da dokunma kutbu değiştirir ve sizi öbür duvara çeker. Dikenlerden kaçının, küreleri toplayın.

## İki kişilik oyunlar

Ana ekranda "İki kişilik" sekmesinde: Tug-of-Type (`#/tug-of-type`, ortak klavyede kelime düellosu), Neon Sumo (`#/neon-sumo`, W ve yukarı ok), Lazer Hokeyi (`#/lazer-hokeyi`, W/S ve oklar, bilgisayar rakip seçeneği), Quick-Draw (`#/quick-draw`, refleks düellosu) ve Duvar Düellosu (`#/duvar-duellosu`, sıra tabanlı, bot seçeneği).

Her oyunda Esc duraklatır. Ses, titreşim ve hareketi azaltma ayarları ana ekrandadır.

