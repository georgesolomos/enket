import { canonical, hash } from '../src/ingest/store.ts'
import { scopeOf } from '../src/national/regions.ts'
import { buildRegionalRelease } from '../src/national/build.ts'
import { createStaticCatalogue } from '../src/national/snapshot.ts'
import { at, dates, identity, network, recurring } from '../test/fixtures/national.ts'
import { savingsSummary } from '../site/ui/savings.ts'
import { edition } from '../test/helpers/edition.ts'

// Two versions share a bill ID. The older one falls outside the free-hours filter.
export async function lookupExample() {
  const area = { postcode: '5000', distributor: 'Example network' }
  const recent = {
    ...recurring(area),
    ...identity(area, '00124@EME', 'Wattle'),
    name: 'Sun Saver',
    supplyAUD: '1.10',
    purchaseGST: 'included' as const,
  }
  const old = {
    ...recent,
    effectiveFrom: '2026-06-30T14:30:00Z',
    lastUpdated: '2026-06-30T14:30:00Z',
    enrolment: 'closed' as const,
    supplyAUD: '1.25',
    imports: { ...recent.imports!, window: null, midday: '0.29' },
    sha256: hash('earlier version'),
  }
  old.key = hash(canonical([scopeOf(old), old.sha256]))
  const separate = {
    ...recent,
    ...identity(area, '00126@EME', 'Wattle'),
    name: 'Sun Saver Plus',
    controlledLoad: true,
    supplyAUD: '1.48',
  }
  const other = {
    ...recent,
    ...identity(area, '00124@EME', 'Banksia'),
    name: 'Day Break',
    supplyAUD: null,
  }
  const zone = 'Australia/Adelaide'
  const files = edition(
    await buildRegionalRelease({
      ...dates,
      locations: [{ postcode: area.postcode, networks: [area.distributor] }],
      networks: [
        network({
          distributor: area.distributor,
          sites: [{ postcode: area.postcode, zone, solarYield: null }],
          rows: [recent, old, separate, other],
          notices: [],
        }),
      ],
    }),
  )
  const catalogue = createStaticCatalogue(async (path) => files.get(path)!)
  await catalogue.refresh(area.postcode)
  const home = { postcode: area.postcode, solar: false, battery: true }
  const { result } = catalogue.compare({ at, home, freeHoursOnly: true })
  if (!result) throw Error('Missing synthetic versions')
  function switching(current: string, alternative: string, freeHoursOnly: boolean) {
    const model = catalogue.compare({ at, home, current, freeHoursOnly }).result?.comparison
    if (!model) throw Error('Missing version comparison')
    return savingsSummary(model, model.versions[alternative]!)!
  }
  return {
    earlier: switching(old.key, recent.key, true),
    closed: switching(recent.key, old.key, false),
    area,
    versions: result.comparison.versions,
    zone,
    recent: recent.key,
    old: old.key,
    other: other.key,
  }
}
