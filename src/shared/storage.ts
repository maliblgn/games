const fallback = new Map<string, string>()

export function read(key: string) {
  if (fallback.has(key)) return fallback.get(key) ?? null
  try { return localStorage.getItem(key) }
  catch { return null }
}

export function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
    fallback.delete(key)
    return true
  } catch {
    if (value === null) fallback.delete(key)
    else fallback.set(key, value)
    return false
  }
}
