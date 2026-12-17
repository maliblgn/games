# Hesaplar, skor tabloları ve çevrimiçi odalar (2026-12-17)

## Amaç
Herkes ilk girişte hesap açar, skorlar oyun başına ortak tabloda tutulur, iki kişilik oyunlar oda kurularak ayrı cihazlardan oynanır. Aynı cihazda oynama ikinci seçenek olarak kalır.

## Altyapı
Supabase (Frankfurt): kimlik, veritabanı, anlık iletişim. İstemci `@supabase/supabase-js`. Ayrı sunucu kodu yok; kurallar veritabanı işlevlerinde ve satır güvenliğinde.

## Hesap
- İlk girişte zorunlu: kayıt ol ya da giriş yap. Kullanıcı adı benzersiz (3-16 karakter).
- Profil: kullanıcı adı, hazır avatar (simge ve renk), katılma tarihi.
- Ayarlardan çıkış ve hesabı silme. Silme, skorları da siler.
- Kısa aydınlatma metni: ne saklanır, nerede, nasıl silinir. Gereken dışında veri toplanmaz.

## Veri
- `profiles(id, username, avatar, created_at)`
- `scores(id, user_id, game, score, created_at)`
- `rooms(id, code, game, host_id, guest_id, status, created_at)`
- `matches(id, game, winner_id, loser_id, created_at)`
- Her tabloda satır güvenliği açık. Skor ve maç yalnız veritabanı işlevleriyle yazılır; istemci doğrudan yazamaz.

## Skor tabloları
- Her tek kişilik oyun için ayrı: bugün, bu hafta, tüm zamanlar. Oyuncu başına en iyi skor, ilk 50 ve kendi sıran.
- Glitch Matrix'te klasik ve sıralı ayrı tablo.
- Sınır: skor tarayıcıda hesaplandığı için hile tamamen engellenemez. Oyun başına üst sınır, süreyle tutarlılık ve gönderim sıklığı sınırı uygulanır.

## Odalar
- Oda kur: 5 harfli kod ve paylaşılabilir bağlantı. Katıl: kod ya da bağlantı.
- Lobi: iki oyuncu görünür, "hazırım", kurucu başlatır. Rövanş ve odadan çıkma.
- Yalnız odadaki iki oyuncu odanın kanalını okuyup yazabilir.
- Kopma: 10 saniye bekleme, sonra maç iptal.

## Oyun başına eşleme
- Duvar Düellosu: hamleler sırayla gönderilir, iki taraf da aynı kurallarla doğrular.
- Tug-of-Type: her oyuncu kendi klavyesinin tamamını kullanır (telefonda ekran klavyesi); tamamlanan kelime ve hata gönderilir.
- Quick-Draw: sinyal zamanı odaya önceden bildirilir; herkes tepki süresini kendi ekranında ölçer, süreler karşılaştırılır. Gecikme sonucu etkilemez.
- Lazer Hokeyi ve Neon Sumo: kurucunun tarayıcısı fiziği yürütür, konuk girdisini gönderir, durum saniyede 20-30 kez yayınlanır. Konukta hareket yumuşatılır. Gecikme hissedilebilir; gerekirse doğrudan bağlantıya (WebRTC) geçilir.

## Ek özellikler
Profil sayfası (rekorlar, galibiyet ve mağlubiyet, maç geçmişi), avatar, odayı bağlantıyla davet. Sohbet yok (denetim gerektirir).

## Sıra
1. Hesap, profil, giriş kapısı
2. Skor tabloları
3. Oda altyapısı ve Duvar Düellosu
4. Tug-of-Type ve Quick-Draw
5. Lazer Hokeyi ve Neon Sumo
6. Profil sayfası ve maç geçmişi

## Güvenlik ve çalışma düzeni
Yetki ve veri şeması ayrı bir masaya denetletilir; Supabase güvenlik danışmanı temiz olmadan yayınlanmaz. Depoya yalnız herkese açık anahtar girer. Her aşama denemeden sonra onayla yayınlanır.
