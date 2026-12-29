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
