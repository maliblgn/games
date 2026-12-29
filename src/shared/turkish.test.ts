import { expect, test } from 'vitest'
import { ids, info } from '../games/catalog'
import { withSuffix } from './turkish'

test('every game says where something happened the way it is spoken', () => {
  expect(ids.map(id => withSuffix(info(id).name, 'in'))).toEqual([
    "Gravity Type'ta", "Glitch Matrix'te", "Orbit Pulse'ta", "Atılım'da", "Yankı'da", "Balyoz'da", "Ayna'da", "Kutup'ta",
    "Tug-of-Type'ta", "Neon Sumo'da", "Lazer Hokeyi'nde", "Quick-Draw'da", "Duvar Düellosu'nda", "Kule'de", "Topak'ta", "Seksek'te",
    "Tuğla'da", "Kıvrım'da", "Yerleştir'de", "Katla'da", "Mayın'da", "Şişe'de", "Beş Harf'te", "Dört Taş'ta", "Kutu Kapmaca'da", "Çevir'de", "Pastane'de", "Gardırop'ta", "Buket'te", "Eş Kart'ta", "Aynı Kafa'da",
  ])
})

test.each([
  ['Kule', "Kule'yi", "Kule'ye"], ['Atılım', "Atılım'ı", "Atılım'a"], ['Neon Sumo', "Neon Sumo'yu", "Neon Sumo'ya"],
  ['Duvar Düellosu', "Duvar Düellosu'nu", "Duvar Düellosu'na"], ['Lazer Hokeyi', "Lazer Hokeyi'ni", "Lazer Hokeyi'ne"],
  ['ada', "ada'yı", "ada'ya"], ['deniz', "deniz'i", "deniz'e"], ['umut', "umut'u", "umut'a"],
  ['bora_7', "bora_7'yi", "bora_7'ye"], ['bora6', "bora6'yı", "bora6'ya"], ['x10', "x10'u", "x10'a"], ['x40', "x40'ı", "x40'a"], ['x100', "x100'ü", "x100'e"],
  ['x2000', "x2000'i", "x2000'e"], ['x00', "x00'ı", "x00'a"], ['ece__', "ece__'yi", "ece__'ye"], ['krl', "krl'yi", "krl'ye"], ['___', "___'yi", "___'ye"],
])('%s takes its object and direction suffix', (name, object, to) => {
  expect([withSuffix(name, 'object'), withSuffix(name, 'to')]).toEqual([object, to])
})
