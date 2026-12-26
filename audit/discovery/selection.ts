import { createHash } from 'node:crypto'

type Offer = {
  endpoint: string
  planId: string
  displayName: string
  brand: string
  type: string
  geography?: { distributors?: string[] }
}

export const digest = (s: string | Buffer) => createHash('sha256').update(s).digest('hex')
export const clean = (s?: string) => (s ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
export const network = (p: Offer) => [...(p.geography?.distributors ?? [])].sort().join('|')
export const deferred = (p: Offer) =>
  p.endpoint === 'amber' ||
  /wholesale|wholesave|spot price|variable prices.*estimate/i.test(p.displayName)
export const key = (p: Offer) => p.endpoint + '/' + p.planId
export const label = (p: Offer) =>
  [p.endpoint, clean(p.brand), p.type, clean(p.displayName)].join('|')

export function family(p: Offer) {
  // A grouping hypothesis only. Preserve brand, offer type and product qualifiers.
  const name = clean(p.displayName)
    .replace(/^(?:nsw|act|qld|sa|vic|tas|essential|endeavour|ausgrid)\b\s*-?\s*/, '')
    .replace(
      /\s*-?\s*\b(?:sapn|energex|ausgrid|endeavour|essential|ausnet services \(electricity\)|citipower|jemena|powercor|united energy)$/,
      '',
    )
    .replace(
      /\s*-\s*(?:january|february|march|april|may|june|july|august|september|october|november|december) 20\d\d$/,
      '',
    )
    .replace(
      /\s*\((?:(?:[57] day )?tou|flat|flexible|single|two|time of use|general|peak|demand|controlled load|no exit fee)\b[^()]*\)$/,
      '',
    )
    .replace(/\s*\+\s*(?:controlled load|cl)\s*\(?\d*\)?(?:\s*&\s*(?:cl)?\(?\d+\)?)?$/, '')
    .replace(
      /\s+-?\s*(?:demand )?(?:[57] day )?(?:single rate|single|time[ -]of[ -]use|flat rate|tou|two rate|anytime|no exit fee)$/,
      '',
    )
    .replace(/\s*-\s*/g, '-')
    .trim()
  return [p.endpoint, clean(p.brand), p.type, name || clean(p.displayName) || p.planId].join('|')
}

// Stratify by apparent family, with a second network for wording comparisons.
export function select<T extends Offer>(offers: readonly T[]) {
  const groups = Object.groupBy(
    offers.filter((p) => !deferred(p)),
    family,
  )
  const rank = (p: Offer) => digest(key(p))
  const order = (a: Offer, b: Offer) => rank(a).localeCompare(rank(b))
  const chosen: T[] = []
  const variants: { first: T; other: T }[] = []
  for (const group of Object.values(groups)) {
    if (!group) continue
    const [first] = group.sort(order)
    if (!first) continue
    chosen.push(first)
    const base = network(first)
    const other = base && group.find((p) => network(p) && network(p) !== base)
    if (other) variants.push({ first, other })
  }
  variants.sort((a, b) => order(a.first, b.first))
  return chosen.concat(variants.slice(0, 120).map(({ other }) => other))
}
