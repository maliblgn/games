import { read, write } from './storage'

const keys = [
  'gravity-type:record', 'glitch-matrix:classic', 'glitch-matrix:ordered',
  'orbit-pulse:record', 'atilim:record', 'yanki:record', 'balyoz:record',
  'ayna:record', 'kutup:record', 'kule:record', 'topak:record', 'seksek:record',
  'tugla:record', 'kivrim:record', 'yerlestir:record', 'katla:record', 'mayin:record',
  'sise:record', 'bes-harf:record',
] as const
export type RecordKey = typeof keys[number]

// Every finished run passes through saveRecord, so the online leaderboard listens here.
let listener: ((key: RecordKey, score: number) => void) | undefined
export const onScore = (next: typeof listener) => { listener = next }

export function readRecord(key: RecordKey) {
  const value = Number(read(key))
  return Number.isFinite(value) && value > 0 ? value : 0
}

export function saveRecord(key: RecordKey, score: number) {
  listener?.(key, score)
  const previous = readRecord(key)
  const isNew = Number.isFinite(score) && score > previous
  if (isNew) write(key, String(score))
  return { record: isNew ? score : previous, isNew }
}

export function resetRecords() {
  let saved = true
  for (const key of keys) {
    if (!write(key, null)) saved = false
  }
  return saved
}
