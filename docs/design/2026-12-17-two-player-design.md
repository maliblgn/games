# İki kişilik oyunlar (2026-12-17)

Kaynak: kullanıcının briefleri. Aşağıdakiler koordinasyonun kararlarıdır ve briefle çelişirse geçerlidir.

## Ortak kurallar
- Adlar: Tug-of-Type, Neon Sumo, Lazer Hokeyi, Cyber Quick-Draw, Duvar Düellosu. Başkasının marka adı kullanılmaz; görseller özgün.
- Her oyun `src/games/<klasör>/` altında; `index.tsx` varsayılan olarak `Game({ onExit })` dışa verir. CSS sınıfları oyuna özel önekli, genel seçici yok.
- `src/shared` kullanılır: sesler, titreşim, duraklatma (düğme, Esc, P, 3-2-1), `VersusResult`, hareketi azalt. P tuşunu oyuncu tuşu olarak kullanan oyunda P duraklatmaz (bkz. Quick-Draw, Tug-of-Type).
- Başlangıç ekranı: kısa kural, kontroller, seçenekler, başlat, "Ana ekran". Esc salona döner (oyun sırasında duraklatır).
- Arayüz Türkçe. Telefonda dokunmatik çalışır, taşma olmaz; dokunma hedefleri en az 44px.
- Yeni bağımlılık yok (framer-motion, gsap, canvas-confetti, matter-js, lucide-react kurulu).
- Unmount olunca döngü, zamanlayıcı, dinleyici kalmaz. Kurallar saf fonksiyon ve testli.

## Oyun başına kararlar
- tug-of-type: sol oyuncu `qwertasdfgzxcvb`; sağ oyuncu `yuıophjklnm` ve Türkçe `ğüşiöç`. İki oyuncunun kelimeleri yalnız kendi harflerinden oluşur (testle doğrulanır). Aynı anda basılan tuşlar karışmaz. Telefonda "Bu oyun klavye ister" bilgisi gösterilir.
- neon-sumo: W ve Yukarı Ok; telefonda sol ve sağ yarıya dokunma (dikeyde alt ve üst yarı, iki kişi karşılıklı tutabilsin). Atılmanın kısa bir dolum süresi vardır.
- lazer-hokeyi: W/S ve Ok tuşları; telefonda her oyuncu kendi yarısında sürükler. Tek kişi için bilgisayar rakip (kolay, orta, zor); yenilebilir olmalı. Güçlendirmeler açılıp kapatılabilir. 7 gol.
- quick-draw: Q ya da Space; P ya da Enter; dokunmatikte iki yarı. Aynı karede iki basış beraberliktir. Sahte uyarılar saniyede üçten fazla yanıp sönmez. Basılı tutulan tuş sayılmaz.
- duvar-duellosu: 9x9, 10'ar duvar, briefteki hareket ve atlama kuralları; yüz yüze durumda rakibin arkası kapalıysa yana atlanabilir (standart kural). Her duvar için iki oyuncunun da yolu BFS ile doğrulanır. İki kişi ya da bot (kolay, orta, zor). Hamle süresi 30 sn (kapatılabilir). Telefonda duvar önizlemesi dokun-onayla çalışır. Ağır hesap arayüzü dondurmaz.
