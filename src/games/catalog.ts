import type { CSSProperties } from 'react'

export type Control = { keys: string, touch: string, does: string }
type Entry = {
  name: string, players: 1 | 2, line: string, how: string, controls: Control[],
  // field: the flat ground, on: text on it, main and counter: the two shape colours.
  field: string, on: string, main: string, counter: string,
  modes?: string,
}

const ink = '#15191e'
const p1 = '#1f4fd1'
const p2 = '#cc3018'

export const catalog = {
  'gravity-type': {
    name: 'Gravity Type', players: 1, line: 'Kelimeleri yere düşmeden yaz.',
    how: 'İlk harf bir kelimeye kilitlenir. Kelime yere ne kadar yakınsa o kadar çok puan verir.',
    controls: [{ keys: 'Harfler', touch: 'Ekran klavyesi', does: 'yaz' }, { keys: 'Backspace', touch: 'Alttaki uzun tuş', does: 'kilidi bırak' }],
    field: '#2b3fd6', on: '#ffffff', main: '#ffffff', counter: '#ffc933',
  },
  'glitch-matrix': {
    name: 'Glitch Matrix', players: 1, line: 'Yanan kareleri aklında tut.',
    how: 'Yanan kareleri ezberle. Izgara kapanınca aynı kareleri seç.',
    controls: [{ keys: 'Tıkla', touch: 'Dokun', does: 'kare seç' }],
    field: '#f58fb4', on: '#1b1e4b', main: '#1b1e4b', counter: '#ffffff',
  },
  'orbit-pulse': {
    name: 'Orbit Pulse', players: 1, line: 'Doğru anda yörüngeden yörüngeye atla.',
    how: 'Sıradaki halkanın renkli yayına denk gelince atla. Yayın ortası daha çok puan verir.',
    controls: [{ keys: 'Boşluk veya tık', touch: 'Dokun', does: 'atla' }],
    field: '#12343b', on: '#f2f5f3', main: '#f2f5f3', counter: '#ff8a3d',
  },
  'atilim': {
    name: 'Atılım', players: 1, line: 'Tek silahın hızın. Düşmanların içinden geç.',
    how: 'İsabet edersen hemen yeniden atılırsın. Iskalarsan 0,8 saniye beklersin.',
    controls: [{ keys: 'İmleç', touch: 'Basılı tutup sürükle', does: 'nişan al' }, { keys: 'Tık veya Boşluk', touch: 'Bırak', does: 'atıl' }],
    field: '#c9e23c', on: ink, main: ink, counter: '#d0281e',
  },
  'yanki': {
    name: 'Yankı', players: 1, line: 'Kendi geçmişinden kaç.',
    how: 'Her turda beş çekirdek topla. Önceki turlarda çizdiğin yollar peşine düşer.',
    controls: [{ keys: 'İmleç, WASD veya oklar', touch: 'Sürükle', does: 'hareket et' }],
    field: '#8fd3e8', on: '#0f2f57', main: '#0f2f57', counter: '#c4261c',
  },
  'balyoz': {
    name: 'Balyoz', players: 1, line: 'Zincirli topu savur, hızıyla ez.',
    how: 'Daire çizip topu hızlandır. Yalnız hızlı top düşmanı devirir.',
    controls: [{ keys: 'İmleç, WASD veya oklar', touch: 'Sürükle', does: 'hareket et' }],
    field: '#f2a31b', on: '#2a1a10', main: '#2a1a10', counter: '#b3201f',
  },
  'ayna': {
    name: 'Ayna', players: 1, line: 'Mermiyi tam anında sahibine yolla.',
    how: 'Kalkanı mermiye çevir. Çarpmadan hemen önce bas, mermi geri döner.',
    controls: [{ keys: 'İmleç veya ← →', touch: 'Sürükle', does: 'kalkanı çevir' }, { keys: 'Tık veya Boşluk', touch: 'SEKTİR düğmesi', does: 'mermiyi geri yolla' }],
    field: '#0b6b58', on: '#ffffff', main: '#ffffff', counter: '#ffd23f',
  },
  'kutup': {
    name: 'Kutup', players: 1, line: 'Kutbunu değiştir, dikenlerin arasından süzül.',
    how: 'Rengin hangi duvarınsa ona çekilirsin. Dikenlerden kaç, küreleri topla.',
    controls: [{ keys: 'Boşluk veya tık', touch: 'Dokun', does: 'kutup değiştir' }],
    field: '#f6f8f9', on: ink, main: p1, counter: p2,
  },
  'tug-of-type': {
    name: 'Tug-of-Type', players: 2, line: 'Kelimeni yaz, küreyi rakibe it.',
    how: 'Uzun kelime daha güçlü iter. Üç hatasız kelimeden sonraki itiş ikiye katlanır.',
    controls: [{ keys: 'Klavyenin sol yarısı', touch: 'Klavyenin sol yarısı', does: '1. oyuncu' }, { keys: 'Klavyenin sağ yarısı', touch: 'Klavyenin sağ yarısı', does: '2. oyuncu' }],
    field: '#f6c3d3', on: ink, main: p1, counter: p2, modes: '2 cihaz veya aynı klavye',
  },
  'neon-sumo': {
    name: 'Neon Sumo', players: 2, line: 'Atıl, çarp, rakibi çemberin dışına it.',
    how: 'Ok rakibini gösterirken atıl. Her atılışta dönüş yönün değişir, çember 10 saniye sonra daralır.',
    controls: [{ keys: 'W', touch: 'Alt ya da sol yarı', does: '1. oyuncu' }, { keys: '↑', touch: 'Üst ya da sağ yarı', does: '2. oyuncu' }],
    field: '#f5cf2b', on: ink, main: p1, counter: p2, modes: '2 cihaz veya aynı ekran',
  },
  'lazer-hokeyi': {
    name: 'Lazer Hokeyi', players: 2, line: 'Falsolu vuruşlarla yedi gole ulaş.',
    how: 'Raket hareket ederken vurursan top falso alır. Yedi gol atan kazanır.',
    controls: [{ keys: 'W / S', touch: 'Kendi yarında sürükle', does: '1. oyuncu' }, { keys: '↑ / ↓', touch: 'Kendi yarında sürükle', does: '2. oyuncu' }],
    field: '#cfe6ef', on: ink, main: p1, counter: p2, modes: '2 cihaz, aynı ekran veya bilgisayara karşı',
  },
  'quick-draw': {
    name: 'Quick-Draw', players: 2, line: 'Sahte uyarıya kanma, ilk sen ateş et.',
    how: 'Yalnız ATEŞ! yazınca bas. Erken basarsan puan rakibine gider.',
    controls: [{ keys: 'Q veya Boşluk', touch: 'Sol yarı', does: '1. oyuncu' }, { keys: 'P veya Enter', touch: 'Sağ yarı', does: '2. oyuncu' }],
    field: '#f7d79b', on: ink, main: p1, counter: p2, modes: '2 cihaz veya aynı ekran',
  },
  'duvar-duellosu': {
    name: 'Duvar Düellosu', players: 2, line: 'Duvar ör, yolu uzat, karşıya ilk sen geç.',
    how: 'Her turda ya bir adım at ya da duvar koy. Rakibe her zaman bir yol bırakmalısın.',
    controls: [{ keys: 'Tıkla', touch: 'Dokun', does: 'ilerle veya duvar koy' }],
    field: '#c4deb0', on: ink, main: p1, counter: p2, modes: '2 cihaz, aynı ekran veya bota karşı',
  },
} satisfies Record<string, Entry>

export type GameId = keyof typeof catalog
export const ids = Object.keys(catalog) as GameId[]
export const isGame = (id: string): id is GameId => Object.hasOwn(catalog, id)
export const info = (id: GameId): Entry => catalog[id]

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
