import { expect } from '@playwright/test'
import { button, enter, test } from './fixture.ts'
import { buildRegionalRelease } from '../../src/national/build.ts'
import { sunlight } from '../../src/national/sunlight.ts'
import { dates, network, recurring } from '../fixtures/national.ts'
import { edition } from '../helpers/edition.ts'

async function queensland() {
  const area = { postcode: '4000', distributor: 'Energex' }
  const flat = recurring(area, 'PLAIN1@EME')
  const free = recurring(area, 'FREE1@EME')
  flat.name = 'Plain'
  free.name = 'Free hours'
  // Every hour needs a reviewed price now, including breakfast.
  for (const plan of [flat, free]) {
    plan.imports = null
    plan.directAUDPerKWh = null
    plan.schedule = {
      clock: 'LOCAL',
      buy: {
        default: '0.30',
        periods: [
          {
            from: '11:00',
            until: '15:00',
            days: 'daily',
            price: plan === flat ? '0.10' : '0',
            allowance: 'uncapped',
          },
        ],
      },
      sell: { default: '0.04', periods: [] },
    }
  }
  free.supplyAUD = '1.50'
  const site = {
    postcode: area.postcode,
    zone: 'Australia/Brisbane',
    solarCity: 'Brisbane',
    solarYield: sunlight.Brisbane.daily,
    usageRegion: 'QLD',
  } as const
  const projection = {
    distributor: area.distributor,
    sites: [site],
    rows: [flat, free],
    notices: [],
  }
  return edition(
    await buildRegionalRelease({
      ...dates,
      locations: [{ postcode: area.postcode, networks: [area.distributor] }],
      networks: [network(projection)],
    }),
  )
}

test('Queensland midday use applies without solar and resets offline after a reversal', async ({
  page,
  site,
}) => {
  for (const [path, body] of await queensland()) site.catalogue.set(path, body)
  await enter(page, '4000', false, false)
  const annual = page.getByRole('region', { name: 'Plan picks' }).getByRole('definition').first()
  // Before GST, 10 cents per midday kWh beats an extra 50 cents a day
  // until average midday demand crosses 5 kWh.
  await expect(annual).toContainText('Plain')
  await page.context().setOffline(true)
  await button(page, 'Household settings').click()
  await expect(page.getByText(/seasonal estimates for QLD/)).toBeVisible()
  await expect(page.getByText('15.9 kWh/day')).toBeVisible()
  await expect(page.getByText('15.2 kWh/day')).toBeVisible()
  const evening = page.getByRole('slider', { name: /Evening/ })
  const overnight = page.getByRole('slider', { name: /Overnight/ })
  await expect(evening).toHaveValue('3.4')
  await expect(overnight).toHaveValue('1.4')
  const summer = page.getByRole('slider', { name: /Summer midday/ })
  const winter = page.getByRole('slider', { name: /Winter midday/ })
  await expect(summer).toHaveValue('3.6')
  await expect(winter).toHaveValue('3.2')
  await winter.fill('8')
  await expect(annual).toContainText('Free hours')
  await evening.fill('0')
  await overnight.fill('0')
  await button(page, 'Reset usage').click()
  await expect(evening).toHaveValue('3.4')
  await expect(overnight).toHaveValue('1.4')
  await expect(winter).toHaveValue('3.2')
  await expect(annual).toContainText('Plain')
  await summer.fill('0')
  await expect(summer).toHaveValue('0')
  await button(page, 'Change home').click()
  await button(page, 'Compare plans').click()
  await expect(summer).toHaveValue('0')
  await expect(winter).toHaveValue('3.2')
})
