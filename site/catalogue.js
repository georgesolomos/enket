// Only the loopback review server marks its HTML. Links and household settings cannot change this.
export const realPlans =
  typeof document !== 'undefined' && document.documentElement.dataset['catalogue'] === 'private'
export const catalogueLabel = realPlans ? 'Private sample of real plans' : 'Fictional example'
