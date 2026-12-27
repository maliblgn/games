import { ids, info, isGame } from '../games/catalog'
import { goalOf } from './program'

const general: Record<string, [string, string]> = {
  'ilk-tur': ['Perde açıldı', 'İlk turunu bitir'],
  'on-tur': ['Müdavim', '10 tur oyna'],
  'yuz-tur': ['Demirbaş', '100 tur oyna'],
  'bes-oyun': ['Meraklı', '5 farklı oyun dene'],
  'on-iki-oyun': ['Gezgin', '12 farklı oyun dene'],
  'uzun-soluk': ['Uzun soluk', 'Tek turda 10 dakika dayan'],
  'gunun-uclusu': ['Günün üçlüsü', 'Bir günün üç hedefini de tuttur'],
  'seri-3': ['Üç gün', 'Günün Programı serisini 3 yap'],
  'seri-7': ['Yedi gün', 'Günün Programı serisini 7 yap'],
  'ilk-galibiyet': ['İlk galibiyet', 'İki cihazlı bir maç kazan'],
  'on-galibiyet': ['Rakip tanımaz', '10 maç kazan'],
}
export function describe(id: string): [string, string] {
  if (general[id]) return general[id]
  const [table, kind] = id.split(':')
  // Glitch Matrix keeps a table for each of its two modes.
  const game = table.replace(/^(glitch-matrix)-.*/, '$1')
  if (!isGame(game)) return [id, '']
  const { name } = info(game), goal = goalOf(game) ?? 0
  if (kind === 'perde') return [name + ': üçüncü perde', '3. perdeye ulaş']
  return kind === 'hedef' ? [name + ': hedef', goal.toLocaleString('tr') + ' puan yap'] : [name + ': usta', (goal * 3).toLocaleString('tr') + ' puan yap']
}
export const all = [...Object.keys(general),
  ...ids.filter(id => info(id).players === 1 && goalOf(id)).flatMap(id => [id + ':perde', id + ':hedef', id + ':usta'])]
