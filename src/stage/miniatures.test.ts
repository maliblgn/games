import { expect, test } from 'vitest'
import { ids } from '../games/catalog'
import { miniatures } from './miniatures'

test('every game has a picture that needs nothing from the page', () => {
  const pictures = miniatures()
  expect(Object.keys(pictures)).toEqual(ids)
  for (const source of Object.values(pictures)) {
    expect(source).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
    expect(source).toContain('.mini-shadow{')
    expect(source).not.toMatch(/url\((?!data:)|href="(?!#)/)
  }
})

test('the cut-down fonts hold every letter the sets spell', () => {
  const spelled = new Set(Object.values(miniatures()).flatMap(source => [...source.matchAll(/<text[^>]*>([^<]*)/g)].flatMap(m => [...m[1]])))
  // A new letter needs src/stage/mini-*.woff2 cut again with it (fontTools subset, wght 850, wdth 125).
  for (const letter of spelled) expect('123468AIKNOTYĞacegimrtuyz', letter).toContain(letter)
})
