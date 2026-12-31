import { exampleSizes, type EntryHome } from './model.ts'

/** Only this allowlist belongs in a bookmark. Zero means the equipment is absent. */
export function homeFragment(home: EntryHome) {
  const solar = home.solar ? (home.solarKW ?? exampleSizes.solar) : 0
  const battery = home.battery ? (home.usableKWh ?? exampleSizes.battery) : 0
  return '#postcode=' + home.postcode + '&solar=' + solar + '&battery=' + battery
}

function capacity(text: string | null) {
  if (!text || !/^\d{1,3}(?:\.\d{1,2})?$/.test(text)) return
  const size = Number(text)
  return size <= 100 ? size : undefined
}

/** Read a complete home or leave the form blank. A link never confirms a supply. */
export function readHome(fragment: string): EntryHome | undefined {
  if (!fragment.startsWith('#') || fragment.length > 128) return
  const fields = new URLSearchParams(fragment.slice(1))
  if (fields.size !== 3 || fields.toString() !== fragment.slice(1)) return
  const postcode = fields.get('postcode')
  if (!postcode || !/^\d{4}$/.test(postcode)) return
  const solarKW = capacity(fields.get('solar'))
  const usableKWh = capacity(fields.get('battery'))
  if (solarKW === undefined || usableKWh === undefined) return
  return {
    postcode,
    solar: solarKW > 0,
    battery: usableKWh > 0,
    ...(solarKW > 0 && { solarKW }),
    ...(usableKWh > 0 && { usableKWh }),
  }
}
