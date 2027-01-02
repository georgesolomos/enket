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

test('Queensland daily use applies without solar and resets offline after a reversal', async ({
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
  await expect(page.getByText(/QLD estimates/)).toBeVisible()
  await expect(page.getByRole('slider')).toHaveCount(2)
  const summer = page.getByRole('slider', { name: 'Summer consumption' })
  const winter = page.getByRole('slider', { name: 'Winter consumption' })
  const field = page.getByRole('textbox', { name: /Winter consumption/ })
  await expect(summer).toHaveValue('15.9')
  await expect(winter).toHaveValue('15.2')
  await field.fill('101')
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await expect(winter).toHaveValue('15.2')
  await field.fill('36.5')
  await field.press('Enter')
  await expect(winter).toHaveValue('36.5')
  await expect(summer).toHaveValue('15.9')
  await expect(annual).toContainText('Free hours')
  await button(page, 'Reset usage').click()
  await expect(field).toHaveValue('15.2')
  await expect(annual).toContainText('Plain')
  await summer.fill('0')
  await expect(page.getByRole('textbox', { name: /Summer consumption/ })).toHaveValue('0')
  await button(page, 'Change home').click()
  await button(page, 'Compare plans').click()
  await expect(summer).toHaveValue('0')
  await expect(winter).toHaveValue('15.2')
})

test('a household can check an hourly reward offline without opting into remote control', async ({
  page,
  site,
}) => {
  const area = { postcode: '5000', distributor: 'SA Power Networks' }
  const row = recurring(area, 'SELF1@EME')
  row.name = 'Evening saver'
  row.vpp = 'optional'
  row.retailerControl = 'optional'
  row.signUp = ['solar and battery', 'VPP consent']
  row.requires = ['solar', 'battery']
  row.imports = null
  row.directAUDPerKWh = null
  row.creditDates = 'revision'
  row.schedule = {
    clock: 'LOCAL',
    buy: {
      default: '0.3',
      periods: [
        {
          from: '12:00',
          until: '15:00',
          days: 'daily',
          price: '0',
          allowance: { firstKWh: 30, excess: '0.1' },
        },
      ],
    },
    sell: { default: '0.01', periods: [] },
  }
  row.reward = { noEveningImportsAUD: '1', examplePercent: 100, hourly: 'under-0.03-local-18-21' }
  const files = edition(
    await buildRegionalRelease({
      ...dates,
      locations: [{ postcode: '5000', networks: [area.distributor] }],
      networks: [
        network({
          distributor: area.distributor,
          rows: [row],
          notices: [],
          sites: [
            {
              postcode: '5000',
              zone: 'Australia/Adelaide',
              usageRegion: 'SA',
              solarCity: 'Adelaide',
              solarYield: [...sunlight.Adelaide.daily],
            },
          ],
        }),
      ],
    }),
  )
  for (const [path, body] of await files) site.catalogue.set(path, body)
  await enter(page, '5000')
  await expect(button(page, 'No required VPP')).toBeVisible()
  await page.context().setOffline(true)
  await button(page, 'No required VPP').click()
  await button(page, 'Evening saver').click()
  const plan = page.getByRole('article', { name: 'Evening saver' })
  await expect(plan).toContainText('VPP consent required at sign-up')
  await expect(plan.locator('.rates')).toContainText('below 0.03 kWh in each hour')
  await expect(plan.locator('.rates')).toContainText('$365.00 included for the year')
  await button(page, 'Household settings').click()
  const use = page.getByRole('textbox', { name: /Winter consumption/ })
  await use.fill('90')
  await use.press('Enter')
  await expect(plan.locator('.rates')).toContainText('$182.00 included for the year')
  await button(page, 'Reset usage').click()
  await expect(plan.locator('.rates')).toContainText('$365.00 included for the year')
})
