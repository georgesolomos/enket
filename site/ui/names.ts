// Directory keys stay unchanged for selection and catalogue matching.
// Record brand spellings that cannot be recovered from word boundaries.
const brands = new Map([
  ['actewagl', 'ActewAGL'],
  ['agl', 'AGL'],
  ['arc-energy', 'ARC Energy'],
  ['blue-nrg', 'Blue NRG'],
  ['cleanco', 'CleanCo'],
  ['cleanpeak', 'CleanPeak'],
  ['covau', 'CovaU'],
  ['cpe-mascot', 'CPE Mascot'],
  ['ea-connect', 'EA Connect'],
  ['energyaustralia', 'EnergyAustralia'],
  ['engie', 'ENGIE'],
  ['erc-energy', 'ERC Energy'],
  ['gee-energy', 'GEE Energy'],
  ['globird', 'GloBird'],
  ['ovo-energy', 'OVO Energy'],
  ['winconnect', 'WINconnect'],
  ['zen-energy', 'ZEN Energy'],
])

export function retailerName(endpoint: string) {
  return (
    brands.get(endpoint) ??
    endpoint.replaceAll('-', ' ').replace(/\b[a-z]/g, (c) => c.toUpperCase())
  )
}

export function tidyName(name: string) {
  return name.trim().replace(/\s+/g, ' ').replace(/ +\)/g, ')')
}

/** Only remove a complete, separate network suffix for this supply.
 * Keep internal network references, dates, tariff terms, and product casing. */
export function friendlyName({ name, distributor }: { name: string; distributor: string }) {
  const title = tidyName(name)
  const network = tidyName(distributor)
  if (!network || !title.toLowerCase().endsWith(network.toLowerCase())) return title
  const prefix = title.slice(0, -network.length)
  if (!/[ –—-]$/.test(prefix)) return title
  return (
    prefix
      .trimEnd()
      .replace(/[–—-]$/, '')
      .trimEnd() || title
  )
}
