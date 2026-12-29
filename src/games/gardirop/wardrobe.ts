export const slots = { ust: 'üst', alt: 'alt', elbise: 'tek parça', dis: 'dış giyim', ayak: 'ayakkabı', aks: 'aksesuar' } as const
export type Slot = keyof typeof slots
export const scenes = { spor: 'Spor', doga: 'Açık hava', is: 'Ciddi ortam', gece: 'Gece', sokak: 'Şehir' } as const
export type SceneTag = keyof typeof scenes
// Where an accessory sits: two in one place get in each other's way.
export type Place = 'baş' | 'yüz' | 'boyun' | 'el' | 'sırt'
// formal: 0 at home to 3 black tie. warm: how much cold it keeps out. dry: holds off the rain.
export type Item = { id: string, slot: Slot, name: string, shape: string, color: string, formal: number, warm: number, fits: SceneTag[], dry: boolean, place?: Place }

type Row = [name: string, shape: string, color: string, formal: number, warm: number, fits: string, more?: string]
const rows: Record<Slot, Row[]> = {
  ust: [
    ['Beyaz tişört', 'tisort', '#fffdf6', 1, 0, 'sokak spor'],
    ['Lacivert tişört', 'tisort', '#24406e', 1, 0, 'sokak'],
    ['Çizgili tişört', 'cizgili', '#c4362f', 1, 0, 'sokak doga'],
    ['Konser tişörtü', 'baski', '#2a2730', 0, 0, 'gece sokak'],
    ['Kırmızı forma', 'forma', '#d9472f', 0, 0, 'spor'],
    ['Mavi antrenman üstü', 'forma', '#3aa0c8', 0, 0, 'spor doga'],
    ['Keten gömlek', 'gomlek', '#e9d8b4', 2, 0, 'doga is sokak'],
    ['Beyaz gömlek', 'gomlek', '#fffdf6', 3, 1, 'is gece'],
    ['Mavi gömlek', 'gomlek', '#8fb8e6', 2, 1, 'is sokak'],
    ['Oduncu gömleği', 'kareli', '#b3402e', 1, 2, 'doga sokak'],
    ['Bordo saten bluz', 'bluz', '#7c2740', 3, 1, 'gece is'],
    ['Yeşil polo', 'polo', '#2f7d5b', 2, 0, 'is sokak'],
    ['Siyah balıkçı yaka', 'bogazli', '#2a2730', 2, 2, 'is gece'],
    ['Krem kazak', 'kazak', '#efe0c2', 1, 2, 'sokak doga'],
    ['Hardal kazak', 'kazak', '#d99a26', 1, 2, 'sokak doga'],
    ['Gri kapüşonlu', 'kapson', '#7d8791', 0, 2, 'spor sokak'],
    ['Mor kapüşonlu', 'kapson', '#6a4aa5', 0, 2, 'sokak gece'],
  ],
  alt: [
    ['Kot pantolon', 'kot', '#3d6391', 1, 1, 'sokak doga'],
    ['Siyah kot', 'kot', '#2a2730', 1, 1, 'gece sokak'],
    ['Gri kumaş pantolon', 'kumas', '#4a5260', 3, 1, 'is gece'],
    ['Bej kumaş pantolon', 'kumas', '#cdb58c', 2, 1, 'is sokak'],
    ['Lacivert kumaş pantolon', 'kumas', '#24406e', 3, 1, 'is gece'],
    ['Gri eşofman altı', 'jogger', '#5c6570', 0, 1, 'spor'],
    ['Siyah tayt', 'tayt', '#2a2730', 0, 1, 'spor doga'],
    ['Kargo pantolon', 'kargo', '#6b7346', 0, 1, 'doga sokak'],
    ['Keten pantolon', 'genis', '#eadfc8', 1, 0, 'doga sokak'],
    ['Bordo pileli etek', 'etek', '#7c2740', 2, 0, 'is gece'],
    ['Kot etek', 'etek', '#4f78a8', 1, 0, 'sokak'],
    ['Kadife pantolon', 'kadife', '#7a4a2b', 2, 2, 'is sokak'],
  ],
  elbise: [
    ['Mavi gömlek elbise', 'gomlekelbise', '#3a7ca5', 2, 1, 'is sokak'],
    ['Çiçekli elbise', 'cicekli', '#2f7d5b', 1, 1, 'doga sokak'],
    ['Siyah uzun elbise', 'uzun', '#2a2730', 3, 1, 'gece'],
    ['Bordo uzun elbise', 'uzun', '#7c2740', 3, 2, 'gece'],
    ['Gri örgü elbise', 'orgu', '#8a8f98', 2, 3, 'is sokak'],
    ['Kot tulum', 'tulum', '#3d6391', 1, 2, 'sokak doga'],
    ['Gri takım', 'takim', '#4a5260', 3, 3, 'is gece'],
    ['Lacivert takım', 'takim', '#24406e', 3, 2, 'is gece'],
    ['Kırmızı eşofman takımı', 'sportakim', '#c4362f', 0, 2, 'spor doga'],
  ],
  dis: [
    ['Kot ceket', 'kotceket', '#4f78a8', 1, 1, 'sokak'],
    ['Deri ceket', 'deri', '#2a2730', 1, 2, 'gece sokak'],
    ['Gri blazer', 'blazer', '#4a5260', 3, 1, 'is gece'],
    ['Krem blazer', 'blazer', '#eadfc8', 2, 1, 'is gece'],
    ['Trençkot', 'trenc', '#cdae7b', 2, 2, 'is sokak', 'dry'],
    ['Sarı yağmurluk', 'yagmurluk', '#e8b923', 1, 1, 'doga sokak', 'dry'],
    ['Mavi rüzgârlık', 'yagmurluk', '#3aa0c8', 0, 1, 'spor doga', 'dry'],
    ['Şişme mont', 'mont', '#c4362f', 0, 3, 'doga spor'],
    ['Yün kaban', 'kaban', '#6d5a49', 3, 3, 'is gece'],
    ['Gül hırka', 'hirka', '#a9627a', 1, 2, 'sokak is'],
    ['Yeşil polar', 'polar', '#2f7d5b', 0, 2, 'doga spor'],
  ],
  ayak: [
    ['Beyaz spor ayakkabı', 'sneaker', '#fffdf6', 1, 0, 'sokak gece'],
    ['Koşu ayakkabısı', 'kosu', '#d9472f', 0, 0, 'spor'],
    ['Lacivert bez ayakkabı', 'sneaker', '#24406e', 1, 0, 'sokak spor'],
    ['Kahve klasik ayakkabı', 'klasik', '#5a3423', 3, 0, 'is gece'],
    ['Siyah loafer', 'klasik', '#2a2730', 2, 0, 'is gece'],
    ['Süet bot', 'bot', '#a8794a', 2, 1, 'sokak is'],
    ['Yürüyüş botu', 'bot', '#6b4b2c', 0, 1, 'doga', 'dry'],
    ['Lastik çizme', 'cizme', '#2f7d5b', 0, 1, 'doga', 'dry'],
    ['Deri sandalet', 'sandalet', '#a8794a', 1, 0, 'doga sokak'],
    ['Ev terliği', 'terlik', '#a9627a', 0, 0, ''],
  ],
  aks: [
    ['Hardal bere', 'bere', '#d99a26', 1, 1, 'doga sokak', 'baş'],
    ['Hasır şapka', 'sapka', '#e3c58a', 1, 0, 'doga', 'baş'],
    ['Lacivert kep', 'kep', '#24406e', 0, 0, 'spor sokak', 'baş'],
    ['Güneş gözlüğü', 'gozluk', '#2a2730', 1, 0, 'doga sokak', 'yüz'],
    ['Kırmızı atkı', 'atki', '#c4362f', 1, 1, 'sokak doga', 'boyun'],
    ['Mavi fular', 'fular', '#3a7ca5', 2, 0, 'is gece', 'boyun'],
    ['Bordo kravat', 'kravat', '#7c2740', 3, 0, 'is', 'boyun'],
    ['Siyah papyon', 'papyon', '#2a2730', 3, 0, 'gece', 'boyun'],
    ['İnci kolye', 'kolye', '#fffdf6', 3, 0, 'gece is', 'boyun'],
    ['Spor havlusu', 'havlu', '#3aa0c8', 0, 0, 'spor', 'boyun'],
    ['Şemsiye', 'semsiye', '#4a5260', 2, 0, 'is sokak', 'el dry'],
    ['Bez çanta', 'canta', '#eadfc8', 1, 0, 'sokak doga', 'el'],
    ['Deri çanta', 'canta', '#5a3423', 3, 0, 'is gece', 'el'],
    ['Sırt çantası', 'sirt', '#6b7346', 0, 0, 'doga spor sokak', 'sırt'],
  ],
}
export const items: readonly Item[] = (Object.keys(rows) as Slot[]).flatMap(slot =>
  rows[slot].map(([name, shape, color, formal, warm, fits, more = '']) => ({
    id: slot + ':' + name, slot, name, shape, color, formal, warm, dry: more.includes('dry'),
    fits: fits.split(' ').filter(Boolean) as SceneTag[], place: slot === 'aks' ? more.split(' ')[0] as Place : undefined,
  })))

export const airs = ['Sıcak', 'Ilık', 'Serin', 'Soğuk'] as const
export const manners = ['Rahat', 'Günlük', 'Özenli', 'Resmî'] as const
export type Invite = { title: string, text: string, air: 0 | 1 | 2 | 3, wet: boolean, formal: 0 | 1 | 2 | 3, scene: SceneTag }
type Call = [title: string, text: string, air: Invite['air'], formal: Invite['formal'], scene: SceneTag, wet?: true]
export const invites: readonly Invite[] = ([
  ['Tez savunması', 'Jüri beş kişi, klima bozuk, sorular hazır.', 1, 3, 'is'],
  ['Staj görüşmesi', 'Plaza lobisinde saat dokuzda, biraz erken gel.', 2, 3, 'is'],
  ['Mezuniyet balosu', 'Dört yılın sonu, bol fotoğraf çekilecek.', 1, 3, 'gece'],
  ['Kampüs koşusu', 'Beş kilometre, bitişte muz veriyorlar.', 1, 0, 'spor'],
  ['Sahilde kahvaltı', 'Simit bizden, çay termosta.', 0, 1, 'doga'],
  ['Kar yürüyüşü', 'Dağcılık kulübü zirveyi değil çorbayı hedefliyor.', 3, 0, 'doga'],
  ['Vapurda buluşma', 'Güvertede oturacağız, rüzgâr bedava.', 2, 1, 'sokak'],
  ['Yağmurda müze turu', 'Müze sıcak ama kuyruk dışarıda.', 2, 1, 'sokak', true],
  ['Kütüphane nöbeti', 'Final haftası, sabaha kadar aynı sandalye.', 1, 1, 'sokak'],
  ['Hocayla akşam yemeği', 'Danışmanın ısmarlıyor, menü uzun.', 2, 2, 'gece'],
  ['Tiyatro galası', 'Kulübün ilk oyunu, ön sıra senin.', 2, 3, 'gece'],
  ['Halı saha maçı', 'Bir kişi eksiğiz, kaleye geçersin.', 2, 0, 'spor'],
  ['Kariyer günü', 'Yirmi stant, kırk el sıkışma.', 1, 2, 'is'],
  ['Bahar şenliği', 'Çimlerde konser, güneş tepede.', 0, 0, 'doga'],
  ['Kafede grup ödevi', 'Herkes geç gelecek, sen yine de gel.', 1, 1, 'sokak'],
  ['Kuzenin düğünü', 'Halay başı aranıyor, salon kalabalık.', 1, 3, 'gece'],
  ['Kamp gecesi', 'Çadır kuruldu, ateş yakıldı, gece ayaz.', 3, 0, 'doga'],
  ['Yağmurlu pazar', 'Taze sebze için erken kalkıldı.', 2, 0, 'doga', true],
  ['Sergi açılışı', 'Herkes resme bakar gibi yapıp ikrama gidiyor.', 2, 2, 'gece'],
  ['Rektörlük töreni', 'Plaket var, protokol var, uzun konuşma var.', 3, 3, 'is'],
  ['Spor salonunda ilk gün', 'Üyelik aldın, bari bir kez gidelim.', 1, 0, 'spor'],
  ['Kordon’da akşam yürüyüşü', 'Çekirdek alındı, bank kapıldı.', 1, 1, 'sokak'],
  ['Yağmurda iş toplantısı', 'Metrodan ofise on dakika yürünüyor.', 2, 3, 'is', true],
  ['Kışın konser kuyruğu', 'Kapı açılışı sekizde, kuyruk beşte.', 3, 1, 'gece'],
  ['Bisiklet turu', 'Rota düz diyorlar, inanma.', 0, 0, 'spor'],
  ['Yazlık sinema', 'Minder getirme, sandalye var.', 0, 1, 'gece'],
  ['Asistanlık mülakatı', 'Kapıda adın yazıyor, geri dönüş yok.', 0, 2, 'is'],
  ['Pazar kahvaltısı', 'Ev sahibi menemene soğan koyuyor.', 1, 1, 'sokak'],
  ['Kayıt sırası', 'Öğrenci işleri dışarı taştı, hava ayaz.', 3, 1, 'sokak'],
  ['Sağanakta doğa yürüyüşü', 'İptal etmedik, çamur dahil.', 2, 0, 'doga', true],
  ['Yılbaşı yemeği', 'Çekiliş var, hediye bütçesi iki kahve.', 3, 2, 'gece'],
  ['Açık havada panel', 'Konuşmacı ünlü, gölge az.', 0, 2, 'is'],
] satisfies Call[] as Call[]).map(([title, text, air, formal, scene, wet = false]) => ({ title, text, air, wet, formal, scene }))
