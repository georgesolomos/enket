import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import { inspect } from './features.ts'
import {
  hasWindow,
  middayInventory,
  repeatedInventory,
  visibility,
  type DiscoveryCapture,
} from './population.ts'

// Reporting groups only. Neither state boundaries nor aliases for eligibility.
// Keep the three Essential Energy labels separate in the source breakdown.
const areas = {
  ACT: ['Evoenergy'],
  NSW: ['Ausgrid', 'Endeavour', 'Essential Energy'],
  NT: [],
  QLD: ['Energex', 'Ergon'],
  SA: ['SA Power Networks'],
  TAS: ['TasNetworks'],
  VIC: ['AusNet Services (electricity)', 'Citipower', 'Jemena', 'Powercor', 'United Energy'],
  WA: [],
}
const networkNames = Object.values(areas).flat()
const groups = new Map(networkNames.map((name) => [name, name]))
groups.set('Essential Energy Standard', 'Essential Energy')
groups.set('Essential Energy Far West', 'Essential Energy')

type Listing = { endpoint: string; planId: string; lastUpdated: string; geography?: unknown }
const key = ({ endpoint, planId }: Listing) => JSON.stringify([endpoint, planId])
const distributorList = z.array(z.string().trim().min(1)).min(1)
const codes = z.array(z.string().regex(/^\d{4}$/))
const unique = (list: string[] | null) => list && [...new Set(list)].sort()

function geography(value: unknown) {
  const g = z.record(z.string(), z.unknown()).safeParse(value).data
  return {
    distributors: unique(distributorList.safeParse(g?.['distributors']).data ?? null),
    includedPostcodes: unique(codes.min(1).safeParse(g?.['includedPostcodes']).data ?? null),
    excludedPostcodes:
      g?.['excludedPostcodes'] === undefined
        ? []
        : unique(codes.safeParse(g['excludedPostcodes']).data ?? null),
  }
}

function evidence({ offer }: DiscoveryCapture) {
  const { features } = inspect(offer.detail.electricityContract)
  return {
    freeImport: offer.interpretation.freeImport,
    timedExport: offer.interpretation.timedExport,
    sourceTimed: features.timedExport,
    nearZero: features.nearZeroImport,
  }
}

function join(
  listings: readonly Listing[],
  sample: readonly Listing[],
  captures: readonly DiscoveryCapture[],
) {
  // The loader has already reconciled the detail with its own listing. Also
  // require it to match the catalogue and selection used for these totals.
  const indexed = new Map(listings.map((p) => [key(p), p]))
  assert.equal(indexed.size, listings.length, 'Duplicate listing')
  const details = new Map<string, DiscoveryCapture>()
  for (const row of captures) {
    const id = key({ ...row.capture.listing, endpoint: row.capture.endpoint })
    assert(!details.has(id), 'Duplicate capture')
    assert.equal(
      indexed.get(id)?.lastUpdated,
      row.offer.detail.lastUpdated,
      'Unmatched capture revision',
    )
    details.set(id, row)
  }
  const selected = new Set<string>()
  for (const p of sample) {
    const id = key(p)
    assert(!selected.has(id), 'Duplicate selection')
    assert.equal(
      details.get(id)?.offer.detail.lastUpdated,
      p.lastUpdated,
      'Missing sampled revision',
    )
    selected.add(id)
  }
  return listings.map((p) => {
    const id = key(p)
    const detail = details.get(id)
    const g = geography(p.geography)
    if (detail) {
      const c = detail.offer.constraints
      assert(
        isDeepStrictEqual(g, {
          distributors: unique(c.distributors),
          includedPostcodes: unique(c.includedPostcodes),
          excludedPostcodes: unique(c.excludedPostcodes),
        }),
        'Listing and detail geography disagree',
      )
    }
    const labels = g.distributors ?? []
    const networks = new Set(labels.flatMap((label) => groups.get(label) ?? []))
    const excluded = g.excludedPostcodes
    const postcodes =
      excluded === null
        ? []
        : (g.includedPostcodes ?? []).filter((code) => !excluded.includes(code))
    return {
      labels,
      networks,
      postcodes,
      sampled: selected.has(id),
      detail: detail && evidence(detail),
    }
  })
}

type Rows = ReturnType<typeof join>
function measure(rows: Rows) {
  const details = rows.flatMap((r) => r.detail ?? [])
  const sample = rows.flatMap((r) => (r.sampled && r.detail ? r.detail : []))
  const listed = new Set<string>()
  const captured = new Set<string>()
  const windows = new Set<string>()
  for (const { postcodes, detail } of rows) {
    for (const code of postcodes) {
      listed.add(code)
      if (detail) captured.add(code)
      if (detail && hasWindow(detail)) windows.add(code)
    }
  }
  return {
    listings: rows.length,
    withoutDetail: rows.length - details.length,
    postcodes: { listed: listed.size, captured: captured.size, withWindow: windows.size },
    sample: visibility(sample),
    all: visibility(details),
    sampleSourceTimed: sample.filter((d) => d.sourceTimed).length,
    sourceTimed: details.filter((d) => d.sourceTimed).length,
    nearZero: details.filter((d) => d.nearZero).length,
  }
}

export function nationalCoverage(
  listings: readonly Listing[],
  sample: readonly Listing[],
  captures: readonly DiscoveryCapture[],
) {
  const rows = join(listings, sample, captures)
  const networks = networkNames.map((network) => ({
    network,
    ...measure(rows.filter((r) => r.networks.has(network))),
  }))
  const states = Object.entries(areas).map(([state, names]) => ({
    state,
    // An absent source is different from a measured zero.
    counts: names.length ? measure(rows.filter((r) => names.some((n) => r.networks.has(n)))) : null,
  }))
  // Count a postcode once even if several retailers list it on both sides of a boundary.
  const byCode = new Map<string, Set<string>>()
  for (const { networks, postcodes } of rows) {
    for (const code of postcodes) {
      const seen = byCode.get(code) ?? new Set<string>()
      for (const network of networks) seen.add(network)
      byCode.set(code, seen)
    }
  }
  const combinations = Map.groupBy(
    rows,
    (r) => r.labels.map((l) => (groups.has(l) ? l : '(unknown)')).join(' + ') || '(missing)',
  )
  const labelSets = [...combinations]
    .sort(([a], [b]) => a.localeCompare(b, 'en'))
    .map(([labels, members]) => ({
      labels,
      listings: members.length,
      sample: members.filter((r) => r.sampled).length,
      captures: members.filter((r) => r.detail).length,
    }))
  return {
    national: measure(rows),
    midday: middayInventory(captures),
    repeated: repeatedInventory(captures),
    states,
    networks,
    geography: {
      missingDistributors: rows.filter((r) => !r.labels.length).length,
      unknownDistributor: rows.filter((r) => r.labels.some((l) => !groups.has(l))).length,
      noUsablePostcode: rows.filter((r) => !r.postcodes.length).length,
      multipleLabels: rows.filter((r) => r.labels.length > 1).length,
      multipleNetworks: rows.filter((r) => r.networks.size > 1).length,
      sharedPostcodes: [...byCode.values()].filter((n) => n.size > 1).length,
      unassigned: measure(rows.filter((r) => !r.networks.size)),
    },
    labelSets,
  }
}
