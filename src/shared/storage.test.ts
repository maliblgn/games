import { afterEach, expect, it, vi } from 'vitest'
import { readRecord, resetRecords, saveRecord } from './records'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

it('keeps settings and records in memory when storage is blocked', async () => {
  const blocked = () => { throw new Error('blocked') }
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked })
  const { getSettings, updateSettings } = await import('./settings')
  updateSettings({ sound: false })
  expect(getSettings().sound).toBe(false)
  expect(saveRecord('atilim:record', 12)).toEqual({ record: 12, isNew: true })
  expect(saveRecord('atilim:record', 12).isNew).toBe(false)
  expect(saveRecord('atilim:record', 8).record).toBe(12)
  expect(resetRecords()).toBe(false)
  expect(readRecord('atilim:record')).toBe(0)
})

it('keeps preferences and unrelated keys when resetting every record', async () => {
  const data = new Map([['salon:settings', '{"sound":"bad","reducedMotion":true}'],
    ['orbit-pulse:muted', 'true'], ['other:record', '5'], ['glitch-matrix:ordered', '4']])
  const removeItem = vi.fn((key: string) => data.delete(key))
  vi.stubGlobal('localStorage', { getItem: data.get.bind(data), setItem: data.set.bind(data), removeItem })
  const { getSettings, updateSettings } = await import('./settings')
  expect(getSettings()).toEqual({ picture: 'auto', sound: false, music: true, reducedMotion: true, vibration: true })
  updateSettings({ sound: true })
  expect(resetRecords()).toBe(true)
  expect(removeItem).toHaveBeenCalledTimes(19)
  expect(data.has('glitch-matrix:ordered')).toBe(false)
  expect(data.get('other:record')).toBe('5')
  expect(JSON.parse(data.get('salon:settings')!).sound).toBe(true)
})
