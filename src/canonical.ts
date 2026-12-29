/** Stable object key order for catalogue identity. Keep array order and JSON encoding. */
export const canonical = (value: unknown) =>
  JSON.stringify(value, (_, item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return item
    const entries = Object.entries(item)
    entries.sort(([left], [right]) => {
      if (left === right) return 0
      return left < right ? -1 : 1
    })
    return Object.fromEntries(entries)
  })

/** Hash UTF-8 release text or canonical public facts in a secure context. */
export async function sha256Of(raw: string) {
  const bytes = new TextEncoder().encode(raw)
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('')
}
