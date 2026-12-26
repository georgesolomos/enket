// Offline projection of a fixed research sample. No retailer prose in the output.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const cases = [
  ['alinta', 'ALI1164926MRE1', 'flat'],
  ['globird', 'GLO1221589MRE1', 'time-of-use'],
  ['agl', 'AGL1175228MRE2', 'free-window'],
  ['agl', 'AGL1067273MRE3', 'tiered-export'],
  ['globird', 'GLO1127666MRE2', 'vpp'],
  ['alinta', 'ALI1115536MRE8', 'demand'],
  ['amber', 'AMB1202043MRE3', 'wholesale'],
]

export function extract() {
  return cases.map(([brand, id, example]) => {
    const raw = readFileSync(new URL('./raw/' + id + '.json', import.meta.url))
    const d = JSON.parse(raw).data
    assert.equal(d.planId, id + '@EME')
    assert.equal(d.brand.trim(), brand)
    assert.equal(d.customerType, 'RESIDENTIAL')
    assert.equal(d.fuelType, 'ELECTRICITY')
    assert.ok(d.geography.distributors.includes('SA Power Networks'))
    assert.ok(d.geography.includedPostcodes.includes('5000'))
    assert.ok(!d.geography.excludedPostcodes?.includes('5000'))
    const c = d.electricityContract
    const { tariffPeriod, solarFeedInTariff, timeZone, pricingModel, isFixed } = c
    return {
      example,
      url: 'https://cdr.energymadeeasy.gov.au/' + brand + '/cds-au/v1/energy/plans/' + d.planId,
      version: 3,
      sha256: createHash('sha256').update(raw).digest('hex'),
      brand: d.brand,
      planId: d.planId,
      lastUpdated: d.lastUpdated,
      effectiveFrom: d.effectiveFrom,
      electricityContract: {
        pricingModel,
        isFixed,
        timeZone,
        tariffPeriod,
        solarFeedInTariff,
        eligibility: c.eligibility?.map(({ type }) => ({ type })),
        discounts: c.discounts?.map(({ category, methodUType, fixedAmount, percentOfBill }) => ({
          category,
          methodUType,
          fixedAmount,
          percentOfBill,
        })),
        incentiveCount: c.incentives?.length ?? 0,
      },
    }
  })
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(
    JSON.stringify(
      extract(),
      (key, value) => (['displayName', 'description'].includes(key) ? undefined : value),
      2,
    ),
  )
}
