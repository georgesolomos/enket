import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export const root = 'audit/raw/discovery'
export const endpoints = readFileSync('audit/discovery/endpoints.txt','utf8').trim().split('\n')
export const digest = s => createHash('sha256').update(s).digest('hex')
export const clean = s => (s ?? '').trim().toLowerCase().replace(/\s+/g,' ')
export const network = p => [...(p.geography?.distributors ?? [])].sort().join('|')
export const deferred = p => p.endpoint === 'amber' || /wholesale|wholesave|spot price|variable prices.*estimate/i.test(p.displayName)
export const key = p => p.endpoint + '/' + p.planId
export const label = p => [p.endpoint,clean(p.brand),p.type,clean(p.displayName)].join('|')

export function family(p) {
  // A grouping hypothesis only. Preserve brand, offer type and product qualifiers.
  const name = clean(p.displayName)
    .replace(/^(?:nsw|act|qld|sa|vic|tas|essential|endeavour|ausgrid)\b\s*-?\s*/,'')
    .replace(/\s*-?\s*\b(?:sapn|energex|ausgrid|endeavour|essential|ausnet services \(electricity\)|citipower|jemena|powercor|united energy)$/,'')
    .replace(/\s*-\s*(?:january|february|march|april|may|june|july|august|september|october|november|december) 20\d\d$/,'')
    .replace(/\s*\((?:(?:[57] day )?tou|flat|flexible|single|two|time of use|general|peak|demand|controlled load|no exit fee)\b[^()]*\)$/,'')
    .replace(/\s*\+\s*(?:controlled load|cl)\s*\(?\d*\)?(?:\s*&\s*(?:cl)?\(?\d+\)?)?$/,'')
    .replace(/\s+-?\s*(?:demand )?(?:[57] day )?(?:single rate|single|time[ -]of[ -]use|flat rate|tou|two rate|anytime|no exit fee)$/,'')
    .replace(/\s*-\s*/g,'-').trim()
  return [p.endpoint,clean(p.brand),p.type,name || clean(p.displayName) || p.planId].join('|')
}

export function catalogue() {
  const offers = [], coverage = []
  for (const endpoint of endpoints) {
    const read = page => JSON.parse(readFileSync(root+'/'+endpoint+'.'+page+'.json'))
    const first = read(1)
    const rows = [...first.data.plans]
    for(let page=2;page<=first.meta.totalPages;page++) rows.push(...read(page).data.plans)
    const plans = new Map()
    for(const p of rows) {
      if(!p.planId) throw Error('Missing plan ID: '+endpoint)
      if(p.customerType === 'RESIDENTIAL' && p.fuelType === 'ELECTRICITY')
        plans.set(p.planId,{...p,endpoint})
    }
    coverage.push({endpoint,expected:first.meta.totalRecords,received:rows.length,
      duplicateIds:rows.length-new Set(rows.map(p=>p.planId)).size,residential:plans.size})
    offers.push(...plans.values())
  }
  return {offers,coverage}
}

// Stratify by apparent family, with a second network for wording comparisons.
export function select(offers) {
  const groups = Object.values(Object.groupBy(offers.filter(p=>!deferred(p)),family))
  const rank = p=>digest(key(p))
  const order = (a,b)=>rank(a).localeCompare(rank(b))
  const pairs = groups.map(g=>{
    g.sort(order)
    return [g[0],g.find(p=>network(p) && network(g[0]) && network(p)!==network(g[0]))]
  })
  const chosen = pairs.map(([p])=>p)
  const variants = pairs.filter(([,q])=>q).sort(([a],[b])=>order(a,b))
  return chosen.concat(variants.slice(0,120).map(([,q])=>q))
}
