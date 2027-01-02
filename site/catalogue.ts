// Only static HTML identifies the catalogue. A bookmark cannot select a label,
// supply files, or approve a release. Unmarked builds use fictional examples.
type CataloguePage = { document?: { documentElement: { dataset: { catalogue?: string } } } }
const marker = (globalThis as CataloguePage).document?.documentElement.dataset.catalogue

function label() {
  if (marker === 'private') return 'Real plans for local use'
  if (marker === 'beta') return 'Enket beta · Electricity offers'
  return 'Fictional example'
}

export const realPlans = marker === 'private' || marker === 'beta'
export const catalogueLabel = label()
export const scope =
  'Listed offers can have missing prices or joining conditions. Wholesale prices are excluded from annual comparisons. In WA and the NT, local suppliers and switching options may be limited.'
export const availability = 'Plan availability depends on your address, meter, and network tariff.'
export const entryNotice = realPlans
  ? catalogueLabel + '. Estimates can change. ' + scope
  : 'Fictional plans only.'
