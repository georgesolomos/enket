export const guidePath = 'how-enket-works.html'

/** Both static pages live in the same directory, including on a subpath. */
export function onGuide(pathname: string) {
  return pathname.endsWith('/' + guidePath)
}
