import type { Schedule } from '../billing/schedule.ts'
import { priceUnits } from '../billing/money.ts'
import { minuteMs } from '../billing/clock.ts'
import type { Profile } from '../profile.ts'
import { durationWh } from '../opportunities/bounds.ts'
import type { OpportunityTerms } from '../opportunities/day.ts'
import type { Policy, Scenario } from './scenario.ts'
import { storage } from './storage.ts'

type Segment = Schedule['segments'][number]

function controller(policy: Policy, terms: OpportunityTerms, segment: Segment) {
  const buying = priceUnits(segment.imports!.unitPrice)!
  const selling = segment.exports ? priceUnits(segment.exports.unitPrice)! : 0n
  const selected = selling > 0n && segment.exports?.path === terms.export.ratePath
  const keep = policy.kind === 'selective-export' && selected ? policy.keepWh : null
  const charge = policy.kind === 'self-consumption' ? null : policy.charge
  // A selected sale takes precedence over a simultaneous cheap import.
  const affordable = charge && buying <= priceUnits(charge.maxAUDPerKWh)!
  const target = keep === null && affordable ? charge.targetWh : null
  return { keep, target, free: buying === 0n, selected, sellSolar: selling > 0n }
}

// Callers have already rejected unknown limits for active free or
// premium windows. Inactive windows never spend their counter.
function remaining(allowance: OpportunityTerms['charge']['dailyWh']) {
  return typeof allowance === 'number' ? allowance : Infinity
}

// Commercial decisions for this interval, before physical limits. The
// first priorityWh of sales can displace PV storage or come from the battery.
// Any further paid PV surplus may still be exported up to sellWh.
type Mode = {
  target: number | null
  cheapWh: number
  keep: number | null
  priorityWh: number
  sellWh: number
}

function checkInterval(load: number, solar: number, mode: Mode) {
  if (mode.target !== null && mode.keep !== null) throw Error('Conflicting charge and sale targets')
  if (!Number.isSafeInteger(load) || !Number.isSafeInteger(solar) || load < 0 || solar < 0)
    throw Error('Invalid plant flow')
  for (const limit of [mode.cheapWh, mode.priorityWh, mode.sellWh]) {
    if (limit !== Infinity && (!Number.isSafeInteger(limit) || limit < 0))
      throw Error('Invalid interval allowance')
  }
}

/**
 * Create fresh battery state for one validated scenario. Each step consumes
 * whole Wh and shares site limits across solar and storage. Call finish after
 * the last interval to check the terminal minimum. Require known import and
 * inverter limits. An absent export limit permits no sales.
 */
export function createPlant(home: Profile, scenario: Scenario) {
  const { site, battery } = home
  const { intervalMinutes: minutes, initialBatteryWh } = scenario
  const energy = (watts: number) => durationWh(watts, minutes)
  if (site.totalInverterW == null || site.importLimitW == null) throw Error('Missing site limit')
  const inverter = energy(site.totalInverterW)
  const importLimit = energy(site.importLimitW)
  const exportLimit = energy(site.exportLimitW ?? 0)
  const charger = energy(battery?.maxChargeW ?? 0)
  const discharger = energy(battery?.maxDischargeW ?? 0)
  const store = storage(battery, initialBatteryWh)

  function step(load: number, solar: number, mode: Mode) {
    checkInterval(load, solar, mode)
    const pv = Math.min(inverter, solar)
    const solarToLoad = Math.min(load, pv)
    const demand = load - solarToLoad
    const surplus = pv - solarToLoad
    const sellLimit = Math.min(exportLimit, mode.sellWh)

    // Only a priority sale may displace solar storage. Passive sales use the surplus left
    // after charging.
    const prioritySale = Math.min(surplus, sellLimit, mode.priorityWh)
    const solarToBattery = Math.min(surplus - prioritySale, charger, store.room())
    const solarToGrid = Math.min(surplus - solarToBattery, sellLimit)
    const solarUsed = solarToLoad + solarToGrid + solarToBattery
    const curtailedWh = solar - solarUsed
    const spare = inverter - solarUsed

    // Using the available cheap imports for the home preserves stored energy for later
    // intervals. The battery can still cover demand above that limit.
    const cheapImport = Math.min(mode.cheapWh, importLimit)
    const requested = mode.target === null ? demand : Math.max(0, demand - cheapImport)
    const batteryToLoad = Math.min(requested, discharger, spare, store.available())
    const gridToLoad = demand - batteryToLoad
    if (gridToLoad > importLimit)
      return {
        status: 'infeasible' as const,
        reason: 'Cannot meet load within import and discharge limits',
        shortfallWh: gridToLoad - importLimit,
      }

    // Avoid charging while discharging and importing while exporting.
    // The house has first use of both cheap imports and inverter power.
    let gridToBattery = 0
    if (mode.target !== null && !batteryToLoad && !solarToGrid) {
      const targetRoom = Math.max(0, store.room(mode.target) - solarToBattery)
      const cheapLeft = Math.max(0, cheapImport - gridToLoad)
      gridToBattery = Math.min(
        charger - solarToBattery,
        spare,
        importLimit - gridToLoad,
        targetRoom,
        cheapLeft,
      )
    }

    let batteryToGrid = 0
    if (mode.keep !== null && !gridToLoad && !solarToBattery) {
      const priorityLimit = Math.min(sellLimit, mode.priorityWh)
      const saleRoom = Math.max(0, priorityLimit - solarToGrid)
      const aboveFloor = Math.max(0, store.available(mode.keep) - batteryToLoad)
      batteryToGrid = Math.min(
        discharger - batteryToLoad,
        spare - batteryToLoad,
        saleRoom,
        aboveFloor,
      )
    }

    const charging = solarToBattery + gridToBattery
    const discharging = batteryToLoad + batteryToGrid
    const imported = gridToLoad + gridToBattery
    const exported = solarToGrid + batteryToGrid

    const opposingFlows = imported > 0 && exported > 0
    const connectionExceeded = imported > importLimit || exported > exportLimit
    const batteryExceeded = charging > charger || discharging > discharger
    const inverterExceeded = solarUsed + gridToBattery + discharging > inverter
    const balanced = imported + solarUsed + discharging === load + charging + exported
    if (opposingFlows || connectionExceeded || batteryExceeded || inverterExceeded || !balanced)
      throw Error('Interval energy invariant failed')

    const batteryWh = store.step(charging, discharging)
    return {
      status: 'served' as const,
      flow: {
        solarToLoad,
        solarToBattery,
        solarToGrid,
        gridToLoad,
        gridToBattery,
        batteryToLoad,
        batteryToGrid,
        curtailedWh,
        batteryWh,
        wholeBatteryWh: store.wholeWh(),
      },
    }
  }
  return { step, finish: () => store.finish(scenario.terminalMinimumWh) }
}

/**
 * Apply the policy on aligned meter intervals. Carry stored energy across
 * contract days, resetting only the daily import and export allowances.
 */
export function simulate(
  home: Profile,
  schedule: Schedule,
  terms: OpportunityTerms,
  scenario: Scenario,
  policy: Policy,
) {
  const { intervalMinutes: minutes, loadWh, solarWh } = scenario
  const plant = createPlant(home, scenario)
  const start = Date.parse(scenario.start)
  const intervals = []
  const importWh: number[] = []
  const exportWh: number[] = []
  let freeGridChargeWh = 0
  let freeHouseholdWh = 0
  let selectedExport: {
    path: string
    unitPrice: string
    solarWh: number
    batteryWh: number
  } | null = null
  let date = ''
  let freeLeft = 0
  let premiumLeft = 0

  for (const segment of schedule.segments) {
    const first = (Date.parse(segment.start) - start) / minuteMs / minutes
    const end = (Date.parse(segment.end) - start) / minuteMs / minutes
    if (!Number.isInteger(first) || !Number.isInteger(end))
      return {
        status: 'unresolved' as const,
        reason:
          'Use finer intervals aligned to the schedule boundary at ' +
          (Number.isInteger(first) ? segment.end : segment.start),
      }

    if (date !== segment.date) {
      date = segment.date
      freeLeft = remaining(terms.charge.dailyWh)
      premiumLeft = remaining(terms.export.dailyWh)
    }

    const mode = controller(policy, terms, segment)
    // The selected band can also receive passive solar exports. Track
    // those even when the policy never discharges to the grid.
    if (mode.selected && !selectedExport)
      selectedExport = { ...segment.exports!, solarWh: 0, batteryWh: 0 }
    for (let i = first; i < end; i++) {
      const saleLimit = mode.selected ? premiumLeft : Infinity
      const sellWh = mode.sellSolar ? saleLimit : 0
      const result = plant.step(loadWh[i]!, solarWh[i]!, {
        keep: mode.keep,
        target: mode.target,
        cheapWh: mode.free ? freeLeft : Infinity,
        priorityWh: mode.keep === null ? 0 : sellWh,
        sellWh,
      })
      if (result.status === 'infeasible') return { ...result, interval: i }
      const { gridToLoad, gridToBattery, solarToGrid, batteryToGrid } = result.flow
      const imported = gridToLoad + gridToBattery
      const exported = solarToGrid + batteryToGrid

      if (mode.free) {
        freeHouseholdWh += Math.min(freeLeft, gridToLoad)
        freeLeft = Math.max(0, freeLeft - imported)
        freeGridChargeWh += gridToBattery
      }
      if (mode.selected && selectedExport) {
        selectedExport.solarWh += solarToGrid
        selectedExport.batteryWh += batteryToGrid
        premiumLeft -= exported
      }
      importWh.push(imported)
      exportWh.push(exported)
      intervals.push(result.flow)
    }
  }
  return {
    status: 'simulated' as const,
    intervals,
    freeGridChargeWh,
    freeHouseholdWh,
    selectedExport,
    trace: { intervalMinutes: minutes, importWh, exportWh },
    finish: plant.finish(),
  }
}
