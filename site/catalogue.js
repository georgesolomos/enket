// Only static HTML identifies the catalogue. A bookmark cannot select a label,
// supply files, or approve a release. Unmarked builds use fictional examples.
const marker =
  typeof document === 'undefined' ? undefined : document.documentElement.dataset['catalogue']

function label() {
  if (marker === 'private') return 'Real plans for local use'
  if (marker === 'beta') return 'Enket beta · Selected plans only'
  return 'Fictional example'
}

export const realPlans = marker === 'private' || marker === 'beta'
export const catalogueLabel = label()
export const availability = 'Plan availability depends on your address, meter, and network tariff.'
export const entryNotice = realPlans
  ? catalogueLabel + '. Estimates can change.'
  : 'Fictional plans only.'
