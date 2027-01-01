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

// A separated edition month is common on Nectr plans. Keep tariff hours,
// standalone numbers, and dates in conditions such as "join before May 2027".
const edition =
  / +[-–—] +(?:\d{1,2} )?(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?) (?:20\d{2})$/i

/** Drop a trailing edition and a separate network suffix for this supply. */
export function friendlyName({ name, distributor }: { name: string; distributor: string }) {
  const original = tidyName(name)
  const title = original.replace(edition, '') || original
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

// Some retailers use just the distinctive part of their brand on bills.
const shortBrands = new Map([
  ['1st-energy', '1st'],
  ['blue-nrg', 'Blue'],
  ['flow-power', 'Flow'],
  ['gee-energy', 'GEE'],
  ['ovo-energy', 'OVO'],
  ['red-energy', 'Red'],
  ['sumo-power', 'Sumo'],
])

/** Keep the listed wording when the first words already identify the seller. */
export function withRetailer(title: string, endpoint: string) {
  const brand = retailerName(endpoint)
  const words = (text: string) =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim() + ' '
  const short = shortBrands.get(endpoint)
  const name = words(title)
  if (name.startsWith(words(brand)) || (short && name.startsWith(words(short)))) return title
  return brand + ' · ' + title
}
