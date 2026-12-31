// Only static HTML identifies the catalogue. A bookmark cannot select a label,
// supply files, or approve a release. Unmarked builds use fictional examples.
const marker =
  typeof document === 'undefined' ? undefined : document.documentElement.dataset['catalogue']

function label() {
  if (marker === 'private') return 'Private sample of real plans'
  if (marker === 'beta') return 'Enket beta · Selected plans only'
  return 'Fictional example'
}

export const catalogueLabel = label()
export const entryNotice =
  marker === 'private' || marker === 'beta'
    ? catalogueLabel + '. Check eligibility and rates with the retailer. Estimates can change.'
    : 'Private preview · Fictional plans only.'
