import type { LinkedVersion } from './terms.ts'
import { localWindow } from './calendar.ts'
import type { Settings } from './day.ts'
import { chargingDay, diversion } from './midday.ts'
import { salePowerKW, storedSaleHold, surplusKWh } from './surplus.ts'

// Each case compares the same solar input. The quantities for an unavailable
// stored route must not become a proposed export, even at a zero price.
function saleCases(v: LinkedVersion, stored: boolean) {
  const { audPerKWh } = v.retailer
  function credit(direct: string | null, later: Parameters<typeof surplusKWh>[1]) {
    const sale = surplusKWh(direct, stored ? later : null)
    return {
      directKWh: sale.directKWh,
      storedExportKWh: stored ? sale.storedExportKWh : null,
      directCreditAUD: sale.directCreditAUD,
      storedCreditAUD: sale.storedCreditAUD,
      shiftGainAUD: sale.shiftGainAUD,
      directHold: direct === null ? 'rate' : null,
      storedHold: stored && sale.storedCreditAUD === null ? 'rate' : null,
    }
  }
  if (v.endpoint === 'agl') {
    const directAUDPerKWh = v.retailer.outsideAUDPerKWh
    return [
      {
        directAUDPerKWh,
        remainingWh: null,
        ...credit(directAUDPerKWh, audPerKWh === null ? null : { sampleAUDPerKWh: audPerKWh }),
      },
    ]
  }
  // No default price or fresh midnight allowance. The 3c excess is only
  // a hypothesis, separate from the two competing outside prices.
  const { listedOutsideAUDPerKWh, describedOutsideAndExcessAUDPerKWh: tailAUDPerKWh } = v.retailer
  // Vary the premium balance from a full example input to none.
  const remainingBalancesWh = [1000, 500, 0]
  return [listedOutsideAUDPerKWh, tailAUDPerKWh].flatMap((directAUDPerKWh) =>
    (stored ? remainingBalancesWh : [null]).map((remainingWh) => ({
      directAUDPerKWh,
      remainingWh,
      ...credit(
        directAUDPerKWh,
        remainingWh === null ? null : { remainingWh, firstAUDPerKWh: audPerKWh, tailAUDPerKWh },
      ),
    })),
  )
}

function spareSale(v: LinkedVersion, settings: Settings) {
  if (settings.solarKW < salePowerKW || settings.inverterOperatingKW < salePowerKW)
    return {
      status: 'inapplicable' as const,
      reason: settings.solarKW ? 'power-limit' : 'no-solar',
    }
  const storedHold = storedSaleHold(settings)
  const cases = saleCases(v, !storedHold)
  const supported = cases.some((c) => c.directCreditAUD !== null || c.storedCreditAUD !== null)
  return {
    ...(supported
      ? { status: 'indicative' as const }
      : { status: 'held' as const, reason: 'rate' }),
    assumption: 'spare-solar-after-use-and-reserve',
    storedHold,
    cases,
  }
}

/**
 * Keep the sale of spare solar separate from diverting solar reserved for the home. Only
 * the latter needs a replacement refill, so disputed free hours need not prevent a
 * spare-solar comparison.
 */
export function linkedExample(v: LinkedVersion, settings: Settings, date: string) {
  const w = v.freeWindow
  if (!localWindow(v, date, w) || !localWindow(v, date, v.retailer))
    return { date, status: 'held' as const, reason: 'revision' as const }
  const assumedDailyKWh = w.hoursHold ? null : (w.listedBlockKWh ?? w.reviewedDailyKWh)
  const hours = { from: w.from, until: w.until, assumedDailyKWh }
  const charging = chargingDay(settings, hours, 6)
  const flows = diversion(settings, hours)
  const reason = w.hoursHold?.reason ?? flows.reason
  return {
    date,
    status: 'example' as const,
    retailerBatteryCharging: 'product-guidance' as const,
    charging: {
      ...charging,
      ...(w.hoursHold
        ? { status: 'held' as const, reason: w.hoursHold.reason, hoursBasis: 'listed-only' }
        : { status: 'indicative' as const, assumption: 'shared-daily-house-first' }),
    },
    directWindow: { from: '09:00', until: '11:00' },
    storedAt: '20:30',
    ...(v.endpoint === 'agl'
      ? { balance: 'one-sale-only' as const }
      : {
          balance: 'billing-period-average-10kWh-per-day' as const,
          assumedTailAUDPerKWh: v.retailer.describedOutsideAndExcessAUDPerKWh,
        }),
    spareSale: spareSale(v, settings),
    alternatives: {
      ...flows,
      reason,
      status: flows.direct ? ('indicative' as const) : ('held' as const),
      cases: flows.direct ? saleCases(v, !!flows.evening) : [],
    },
  }
}

/**
 * List the confirmations still needed before acting on a linked refill and sale. The
 * applicable checks depend on the circuit, retailer and solar ownership.
 */
export function linkedChecks(v: LinkedVersion, settings: Settings) {
  return [
    'smart-meter',
    'network-tariff',
    'fees',
    'shared-free-window',
    'grid-charging',
    'export-origin',
    'direct-solar-rights',
    'stored-solar-rights',
    'export-limits',
    ...(v.controlledLoad ? ['controlled-load'] : []),
    ...(v.freeWindow.hoursHold ? ['conflicting-hours'] : []),
    ...(v.endpoint === 'agl'
      ? ['confirm-sa-hours', 'qualifying-generator', 'inverter-or-export-limit-per-phase']
      : [
          'net-metering',
          'no-government-feed-in',
          'battery-export-setup',
          'billing-period-balance',
          'conflicting-outside-rate',
          'excess-export-rate',
          ...(!settings.solarKW ? ['access-without-solar'] : []),
        ]),
  ]
}
