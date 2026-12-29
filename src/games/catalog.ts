import type { CSSProperties } from 'react'

export type Control = { keys: string, touch: string, does: string }
export const genres = { keyif: 'Keyif', aksiyon: 'Aksiyon', refleks: 'Refleks', zeka: 'Zekâ', kelime: 'Kelime' } as const
export type Genre = keyof typeof genres
type Entry = {
  name: string, players: 1 | 2, genre: Genre, line: string, how: string, controls: Control[],
  // field: the flat ground, on: text on it, main and counter: the two shape colours.
  field: string, on: string, main: string, counter: string,
  modes?: string,
  // Played side by side: nobody wins, so there is no table for it.
  together?: true,
}

const ink = '#15191e'
const p1 = '#1f4fd1'
const p2 = '#cc3018'

export const catalog = {
  'gravity-type': {
    name: 'Gravity Type', players: 1, genre: 'kelime', line: 'Kelimeleri yere düşmeden yaz.',
    how: 'İlk harf bir kelimeye kilitlenir. Kelime yere ne kadar yakınsa o kadar çok puan verir.',
    controls: [{ keys: 'Harfler', touch: 'Ekran klavyesi', does: 'yaz' }, { keys: 'Backspace', touch: 'Alttaki uzun tuş', does: 'kilidi bırak' }],
    field: '#2b3fd6', on: '#ffffff', main: '#ffffff', counter: '#ffc933',
  },
  'glitch-matrix': {
    name: 'Glitch Matrix', players: 1, genre: 'zeka', line: 'Yanan kareleri aklında tut.',
    how: 'Yanan kareleri ezberle. Izgara kapanınca aynı kareleri seç.',
    controls: [{ keys: 'Tıkla', touch: 'Dokun', does: 'kare seç' }],
    field: '#f58fb4', on: '#1b1e4b', main: '#1b1e4b', counter: '#ffffff',
  },
  'orbit-pulse': {
    name: 'Orbit Pulse', players: 1, genre: 'refleks', line: 'Doğru anda yörüngeden yörüngeye atla.',
    how: 'Sıradaki halkanın renkli yayına denk gelince atla. Yayın ortası daha çok puan verir.',
    controls: [{ keys: 'Boşluk veya tık', touch: 'Dokun', does: 'atla' }],
    field: '#12343b', on: '#f2f5f3', main: '#f2f5f3', counter: '#ff8a3d',
  },
  'atilim': {
    name: 'Atılım', players: 1, genre: 'aksiyon', line: 'Tek silahın hızın. Düşmanların içinden geç.',
    how: 'İsabet edersen hemen yeniden atılırsın. Iskalarsan 0,6 saniye beklersin.',
    controls: [{ keys: 'İmleç', touch: 'Basılı tutup sürükle', does: 'nişan al' }, { keys: 'Tık veya Boşluk', touch: 'Bırak', does: 'atıl' }],
    field: '#c9e23c', on: ink, main: ink, counter: '#d0281e',
  },
  'yanki': {
    name: 'Yankı', players: 1, genre: 'aksiyon', line: 'Kendi geçmişinden kaç.',
    how: 'Her turda beş çekirdek topla. Önceki turlarda çizdiğin yollar peşine düşer.',
    controls: [{ keys: 'İmleç, WASD veya oklar', touch: 'Sürükle', does: 'hareket et' }],
    field: '#8fd3e8', on: '#0f2f57', main: '#0f2f57', counter: '#c4261c',
  },
  'balyoz': {
    name: 'Balyoz', players: 1, genre: 'aksiyon', line: 'Zincirli topu savur, hızıyla ez.',
    how: 'Daire çizip topu hızlandır. Yalnız hızlı top düşmanı devirir.',
    controls: [{ keys: 'İmleç, WASD veya oklar', touch: 'Sürükle', does: 'hareket et' }],
    field: '#f2a31b', on: '#2a1a10', main: '#2a1a10', counter: '#b3201f',
  },
  'ayna': {
    name: 'Ayna', players: 1, genre: 'refleks', line: 'Mermiyi tam anında sahibine yolla.',
    how: 'Kalkanı mermiye çevir. Çarpmadan hemen önce bas, mermi geri döner.',
    controls: [{ keys: 'İmleç veya ← →', touch: 'Sürükle', does: 'kalkanı çevir' }, { keys: 'Tık veya Boşluk', touch: 'SEKTİR düğmesi', does: 'mermiyi geri yolla' }],
    field: '#0b6b58', on: '#ffffff', main: '#ffffff', counter: '#ffd23f',
  },
  'kutup': {
    name: 'Kutup', players: 1, genre: 'refleks', line: 'Kutbunu değiştir, dikenlerin arasından süzül.',
    how: 'Rengin hangi duvarınsa ona çekilirsin. Dikenlerden kaç, küreleri topla.',
    controls: [{ keys: 'Boşluk veya tık', touch: 'Dokun', does: 'kutup değiştir' }],
    field: '#f6f8f9', on: ink, main: p1, counter: p2,
  },
  'tug-of-type': {
    name: 'Tug-of-Type', players: 2, genre: 'kelime', line: 'Kelimeni yaz, küreyi rakibe it.',
    how: 'Uzun kelime daha güçlü iter. Üç hatasız kelimeden sonraki itiş ikiye katlanır.',
    controls: [{ keys: 'Klavyenin sol yarısı', touch: 'Klavyenin sol yarısı', does: '1. oyuncu' }, { keys: 'Klavyenin sağ yarısı', touch: 'Klavyenin sağ yarısı', does: '2. oyuncu' }],
    field: '#f6c3d3', on: ink, main: p1, counter: p2, modes: '2 cihaz veya aynı klavye',
  },
  'neon-sumo': {
    name: 'Neon Sumo', players: 2, genre: 'aksiyon', line: 'Atıl, çarp, rakibi çemberin dışına it.',
    how: 'Ok rakibini gösterirken atıl. Her atılışta dönüş yönün değişir, çember 10 saniye sonra daralır.',
    controls: [{ keys: 'W', touch: 'Alt ya da sol yarı', does: '1. oyuncu' }, { keys: '↑', touch: 'Üst ya da sağ yarı', does: '2. oyuncu' }],
    field: '#f5cf2b', on: ink, main: p1, counter: p2, modes: '2 cihaz veya aynı ekran',
  },
  'lazer-hokeyi': {
    name: 'Lazer Hokeyi', players: 2, genre: 'aksiyon', line: 'Falsolu vuruşlarla yedi gole ulaş.',
    how: 'Raket hareket ederken vurursan top falso alır. Yedi gol atan kazanır.',
    controls: [{ keys: 'W / S', touch: 'Kendi yarında sürükle', does: '1. oyuncu' }, { keys: '↑ / ↓', touch: 'Kendi yarında sürükle', does: '2. oyuncu' }],
    field: '#cfe6ef', on: ink, main: p1, counter: p2, modes: '2 cihaz, aynı ekran veya bilgisayara karşı',
  },
  'quick-draw': {
    name: 'Quick-Draw', players: 2, genre: 'refleks', line: 'Sahte uyarıya kanma, ilk sen ateş et.',
    how: 'Yalnız ATEŞ! yazınca bas. Erken basarsan puan rakibine gider.',
    controls: [{ keys: 'Q veya Boşluk', touch: 'Sol yarı', does: '1. oyuncu' }, { keys: 'P veya Enter', touch: 'Sağ yarı', does: '2. oyuncu' }],
    field: '#f7d79b', on: ink, main: p1, counter: p2, modes: '2 cihaz veya aynı ekran',
  },
  'duvar-duellosu': {
    name: 'Duvar Düellosu', players: 2, genre: 'zeka', line: 'Duvar ör, yolu uzat, karşıya ilk sen geç.',
    how: 'Her turda ya bir adım at ya da duvar koy. Rakibe her zaman bir yol bırakmalısın.',
    controls: [{ keys: 'Tıkla', touch: 'Dokun', does: 'ilerle veya duvar koy' }],
    field: '#c4deb0', on: ink, main: p1, counter: p2, modes: '2 cihaz, aynı ekran veya bota karşı',
  },
  'kule': {
    name: 'Kule', players: 1, genre: 'refleks', line: 'Katı tam üstüne bırak, bulutları geç.',
    how: 'Sallanan kat alttakinin üstüne gelince bırak. Taşan parça kesilir, tam oturan kat kuleyi genişletir.',
    controls: [{ keys: 'Boşluk veya tık', touch: 'Dokun', does: 'katı bırak' }],
    field: '#f2785c', on: '#2a1233', main: '#4a2360', counter: '#ffd84d',
  },
  'topak': {
    name: 'Topak', players: 1, genre: 'zeka', line: 'Aynıları birleştir, kavanozu taşırma.',
    how: 'Topağı bırak. Aynı boydan ikisi değince birleşip büyür. Çizgiyi aşan yığın oyunu bitirir.',
    controls: [{ keys: 'İmleç veya ← →', touch: 'Sürükle', does: 'yer seç' }, { keys: 'Tık veya Boşluk', touch: 'Bırak', does: 'düşür' }],
    field: '#a8dccb', on: '#143a3a', main: '#d9472f', counter: '#ffc93d',
  },
  'seksek': {
    name: 'Seksek', players: 1, genre: 'aksiyon', line: 'Zıpla, tutun, göğün üstüne çık.',
    how: 'Kendiliğinden zıplarsın, sen yalnız yön ver. Kırılan ve kayan basamaklara dikkat et.',
    controls: [{ keys: '← → veya A D', touch: 'Sola ya da sağa bas', does: 'yön ver' }],
    field: '#6db7f2', on: '#10264a', main: '#ffffff', counter: '#f0602c',
  },
  'tugla': {
    name: 'Tuğla', players: 1, genre: 'aksiyon', line: 'Topu kaçırma, duvarı indir.',
    how: 'Topu raketle karşıla ve bütün tuğlaları kır. Düşen güçleri yakala.',
    controls: [{ keys: 'İmleç veya ← →', touch: 'Sürükle', does: 'raketi kaydır' }, { keys: 'Tık veya Boşluk', touch: 'Dokun', does: 'topu yolla' }],
    field: '#c0432e', on: '#ffffff', main: '#ffe0b8', counter: '#1d2b4f',
  },
  'kivrim': {
    name: 'Kıvrım', players: 1, genre: 'aksiyon', line: 'Süzül, topla, kendine dolanma.',
    how: 'Yılan hep ilerler, sen döndürürsün. Meyveler büyütür. Duvardan geçebilirsin, kendi gövdenden geçemezsin.',
    controls: [{ keys: 'İmleç veya ← →', touch: 'Sürükle', does: 'dön' }],
    field: '#2f7d3b', on: '#ffffff', main: '#f4e04d', counter: '#ff8f73',
  },
  'yerlestir': {
    name: 'Yerleştir', players: 1, genre: 'zeka', line: 'Parçaları oturt, satırları temizle.',
    how: 'Üç parçayı tahtaya yerleştir. Dolan satır ve sütun silinir. Süre yok, yer kalmayınca biter.',
    controls: [{ keys: 'Sürükle ve bırak', touch: 'Sürükle ve bırak', does: 'yerleştir' }],
    field: '#f3dfb3', on: '#2b2140', main: '#2b2140', counter: '#c93f28',
  },
  'katla': {
    name: 'Katla', players: 1, genre: 'zeka', line: 'Aynı sayıları üst üste katla.',
    how: 'Kaydırınca bütün karolar gider, aynılar birleşip ikiye katlanır. 2048 yalnız başlangıç.',
    controls: [{ keys: 'Oklar veya WASD', touch: 'Kaydır', does: 'yön seç' }],
    field: '#1c647e', on: '#ffffff', main: '#ffd35c', counter: '#ff9a78',
  },
  'mayin': {
    name: 'Mayın', players: 1, genre: 'zeka', line: 'Sayıları oku, tahmine kalma.',
    how: 'Sayı, çevresindeki mayınları söyler. Her tarla tahminsiz çözülür. Tarla temizlendikçe büyür.',
    controls: [{ keys: 'Tık', touch: 'Dokun', does: 'aç' }, { keys: 'Sağ tık', touch: 'Basılı tut', does: 'bayrak koy' }],
    field: '#b7cf5b', on: '#25301a', main: '#25301a', counter: '#b52218',
  },
  'sise': {
    name: 'Şişe', players: 1, genre: 'zeka', line: 'Renkleri ayır, acele etme.',
    how: 'Bir şişeden diğerine dök. Yalnız aynı rengin ya da boşluğun üstüne dökülür. Her şişe tek renk olunca biter.',
    controls: [{ keys: 'Tık', touch: 'Dokun', does: 'şişe seç ve dök' }],
    field: '#3c2f63', on: '#ffffff', main: '#ff9d7d', counter: '#5ed0b1',
  },
  'bes-harf': {
    name: 'Beş Harf', players: 1, genre: 'kelime', line: 'Altı denemede gizli kelimeyi bul.',
    how: 'Her denemeden sonra harfler işaretlenir: doğru yerde, yanlış yerde ya da yok.',
    controls: [{ keys: 'Klavye', touch: 'Ekran klavyesi', does: 'yaz' }],
    field: '#f6c945', on: ink, main: ink, counter: '#2a62c4',
  },
  'dort-tas': {
    name: 'Dört Taş', players: 2, genre: 'zeka', line: 'Dört taşı yan yana ilk sen diz.',
    how: 'Sütun seç, taşın en alta düşer. Yatay, dikey ya da çapraz dört taş kazanır.',
    controls: [{ keys: 'Tık veya 1-7', touch: 'Dokun', does: 'taş bırak' }],
    field: '#9ec9f5', on: ink, main: p1, counter: p2, modes: '2 cihaz, aynı ekran veya bota karşı',
  },
  'kutu-kapmaca': {
    name: 'Kutu Kapmaca', players: 2, genre: 'zeka', line: 'Son çizgiyi çeken kutuyu kapar.',
    how: 'Sırayla iki nokta arasına çizgi çek. Kutuyu kapatan puan alır ve bir daha oynar.',
    controls: [{ keys: 'Tık', touch: 'Dokun', does: 'çizgi çek' }],
    field: '#ffcfb4', on: ink, main: p1, counter: p2, modes: '2 cihaz, aynı ekran veya bota karşı',
  },
  'cevir': {
    name: 'Çevir', players: 2, genre: 'zeka', line: 'Rakibin taşlarını araya al, kendine çevir.',
    how: 'Taşın, iki ucu arasındaki rakip taşları senin yapar. Tahta dolunca çok taşı olan kazanır.',
    controls: [{ keys: 'Tık', touch: 'Dokun', does: 'taş koy' }],
    field: '#8ccf9f', on: ink, main: p1, counter: p2, modes: '2 cihaz, aynı ekran veya bota karşı',
  },
  'pastane': {
    name: 'Pastane', players: 1, genre: 'keyif', line: 'Siparişi oku, pastayı kur, kuyruğu erit.',
    how: 'Fişteki katı, kremayı ve süsü sırayla koy, sabır bitmeden teslim et. Üç müşteri küserse dükkân kapanır.',
    controls: [{ keys: 'Tık veya 1-0', touch: 'Dokun', does: 'malzeme koy' }, { keys: '← →', touch: 'Müşteriye dokun', does: 'müşteri seç' }, { keys: 'Enter', touch: 'Teslim et düğmesi', does: 'teslim et' }],
    field: '#f4b183', on: '#3a1a22', main: '#6b2437', counter: '#fff3dc',
  },
  'gardirop': {
    name: 'Gardırop', players: 1, genre: 'keyif', line: 'Davete göre giyin, jüriyi ikna et.',
    how: 'Askıdan parça seçip kombin kur. Jüri davete uygunluğa, renklere ve bütünlüğe bakar. Süre yok.',
    controls: [{ keys: 'Tık veya oklar', touch: 'Dokun', does: 'parça seç' }, { keys: 'Enter', touch: 'Jüriye çık düğmesi', does: 'jüriye çık' }],
    field: '#3f6f73', on: '#ffffff', main: '#f6d9a8', counter: '#ff9f86',
  },
  'buket': {
    name: 'Buket', players: 1, genre: 'keyif', line: 'Çiçekleri üçle, buketi tamamla.',
    how: 'Komşu iki çiçeğin yerini değiştirip en az üçünü yan yana getir. Hamlen bitmeden siparişi topla.',
    controls: [{ keys: 'Tık veya oklar', touch: 'Kaydır ya da iki çiçeğe dokun', does: 'çiçek değiştir' }],
    field: '#d9c7ee', on: '#2d1f4a', main: '#5b3a91', counter: '#c4362f',
  },
  'es-kart': {
    name: 'Eş Kart', players: 2, genre: 'zeka', line: 'Kartları aklında tut, çiftleri kap.',
    how: 'Sırayla iki kart aç. Çift bulursan senin olur ve bir daha oynarsın. Çok çift toplayan kazanır.',
    controls: [{ keys: 'Tık veya oklar + Enter', touch: 'Dokun', does: 'kart aç' }],
    field: '#f3d06b', on: ink, main: p1, counter: p2, modes: '2 cihaz, aynı ekran veya bota karşı',
  },
  'ayni-kafa': {
    name: 'Aynı Kafa', players: 2, genre: 'keyif', line: 'On soruda ne kadar aynı kafadasınız?',
    how: 'Bazen ikiniz aynı şeyi seçmeye çalışırsınız, bazen biriniz ötekini tahmin eder. Rakip yok, puan ortak.',
    controls: [{ keys: 'Tık veya 1-4', touch: 'Dokun', does: 'cevap seç' }],
    field: '#9fd6d2', on: ink, main: p1, counter: p2, modes: '2 cihaz veya aynı telefon', together: true,
  },
} satisfies Record<string, Entry>

export type GameId = keyof typeof catalog
export const ids = Object.keys(catalog) as GameId[]
export const isGame = (id: string): id is GameId => Object.hasOwn(catalog, id)
export const info = (id: GameId): Entry => catalog[id]

// Glitch Matrix keeps a table for each of its two modes; everything else is known by its own name.
export function gameName(key: string) {
  if (key === 'glitch-matrix-classic') return 'Glitch Matrix (klasik)'
  if (key === 'glitch-matrix-ordered') return 'Glitch Matrix (sıralı)'
  return isGame(key) ? info(key).name : key
}
export const gameOf = (key: string) => key.replace(/^(glitch-matrix)-.*/, '$1')

export function theme(id: GameId) {
  const { field, on, main, counter } = catalog[id]
  return { '--field': field, '--on': on, '--main': main, '--counter': counter } as CSSProperties
}

const recent = 'salon:last'
export function lastPlayed(players: 1 | 2) {
  try {
    const id = localStorage.getItem(recent + players) ?? ''
    if (isGame(id) && catalog[id].players === players) return id
  } catch { /* Fall back to the first game. */ }
}
export function markPlayed(id: GameId) {
  try { localStorage.setItem(recent + catalog[id].players, id) }
  catch { /* The large poster just stays the same. */ }
}
