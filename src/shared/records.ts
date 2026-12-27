import { read, write } from './storage'

const keys = [
  'gravity-type:record', 'glitch-matrix:classic', 'glitch-matrix:ordered',
  'orbit-pulse:record', 'atilim:record', 'yanki:record', 'balyoz:record',
  'ayna:record', 'kutup:record', 'kule:record', 'topak:record', 'seksek:record',
  'tugla:record', 'kivrim:record', 'yerlestir:record', 'katla:record', 'mayin:record',
  'sise:record', 'bes-harf:record',
] as const
export type RecordKey = typeof keys[number]

// Each account has its own records on a shared device. The ones made before accounts were
// required go to the first account that signs in; the originals stay where they are.
let owner = ''
const own = (key: RecordKey) => owner ? key + ':' + owner : key
export function setRecordOwner(name: string) {
  owner = name
  if (!name || read('salon:records-given')) return
  write('salon:records-given', name)
  for (const key of keys) if (read(key) && !read(own(key))) write(own(key), read(key))
}

export function readRecord(key: RecordKey) {
  const value = Number(read(own(key)))
  return Number.isFinite(value) && value > 0 ? value : 0
}

export function saveRecord(key: RecordKey, score: number) {
  const previous = readRecord(key)
  const isNew = Number.isFinite(score) && score > previous
  if (isNew) write(own(key), String(score))
  return { record: isNew ? score : previous, isNew }
}

export function resetRecords() {
  let saved = true
  for (const key of keys) {
    if (!write(own(key), null)) saved = false
  }
  return saved
}
