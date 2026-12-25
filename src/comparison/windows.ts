import { z } from 'zod'
import type { NormalisedOffer } from '../offer.ts'
import {
  chargeBound,
  exportBound,
  scenario,
  unavailable,
  type ScenarioDay,
} from '../opportunities/bounds.ts'
import { checkDayInputs } from '../opportunities/day.ts'
import { screenOffer } from '../opportunities/screen.ts'
import { splitDaily, timingFor } from '../opportunities/window.ts'
import { profile, type Profile } from '../profile.ts'
import { evidence, screening } from './evidence.ts'
import {
  identity,
  study,
  resolveWindow,
  type Question,
  type WindowStudy,
} from './window-evidence.ts'

export type { WindowStudy }
export type WindowCandidate = { offer: NormalisedOffer; capture: z.infer<typeof identity> }
type Input = { at: string; date: string; profile: unknown; day: ScenarioDay }

function hardware(home: Profile, day: ScenarioDay, selling: boolean, minutes: number) {
  const { battery, site } = home
  if (!battery) return unavailable('No battery')
  if (!selling) return chargeBound(site, battery, day.charge, 'uncapped', minutes)
  const net = day.export.netLoadW
  if (
    net !== null &&
    ((site.exportLimitW !== null && -net > site.exportLimitW) ||
      (site.totalInverterW != null && -net > site.totalInverterW))
  )
    return unavailable('Existing solar exports exceed a site limit')
  return exportBound(site, battery, day.export, 'uncapped', minutes)
}

// Keep the physical experiment independent of enrolment and willingness.
// No result from this module can be used as a dispatch permission.
function assess(
  offer: NormalisedOffer,
  home: Profile,
  day: ScenarioDay,
  date: string,
  screen: ReturnType<typeof screening>,
  q: Question,
  clock: WindowStudy['clocks'][number],
  end: WindowStudy['windowEnd'],
) {
  const selling = q.kind !== 'charge'
  const prefs = home.operatingPreferences
  const action = {
    enabled: (selling ? home.battery?.exportEnabled : home.battery?.gridChargingEnabled) ?? false,
    consent: prefs?.[selling ? 'batteryExport' : 'gridCharging'] ?? 'ask',
    scheduled: prefs?.willingness.includes('scheduled') ?? null,
    permission: null,
  }
  const source = resolveWindow(offer.interpretation, q, date, clock, end)
  const timing = source && timingFor(date, clock, home.site.timeZone, source)
  const context = { ...q, clock, action, source, timing }
  const held = (reason: string) => ({
    ...context,
    status: 'held' as const,
    reason,
    hardware: null,
    block: null,
    totalWh: null,
    fairUse: null,
  })
  if (!source || !timing) return held('No matching single window on this date and clock')
  const { effectiveFrom, effectiveTo } = offer.constraints
  if (
    !effectiveFrom ||
    Date.parse(timing.dayStart) < Date.parse(effectiveFrom) ||
    effectiveTo === 'invalid' ||
    (effectiveTo && Date.parse(timing.nextDayStart) > Date.parse(effectiveTo))
  )
    return held('Contract day outside confirmed revision dates')
  if (screen.status === 'excluded') return held('Offer excluded')
  if (
    screen.benefits.some(
      (b) =>
        b.status === 'ineligible' &&
        [q.path, source.tail?.path].some((p) => p?.startsWith(b.path + '/')),
    )
  )
    return held('Benefit excluded')
  const bound = hardware(home, day, selling, timing.minutes)
  if (bound.status !== 'bounded') return held(bound.reasons.join('. '))
  const baseW = selling ? Math.max(0, -day.export.netLoadW!) : day.charge.houseImportW!
  const wattMinutes = BigInt(baseW) * BigInt(timing.minutes)
  const existingWh = Number(wattMinutes / 60n)
  const totalWh =
    wattMinutes % 60n === 0n && Number.isSafeInteger(existingWh + bound.wh)
      ? existingWh + bound.wh
      : null
  const threshold = q.kind === 'inclusive-export' ? undefined : q.fairUseWh
  const fairUse =
    threshold === undefined || totalWh === null
      ? null
      : totalWh > threshold
        ? ('above' as const)
        : totalWh === threshold
          ? ('at' as const)
          : ('below' as const)
  const result = { ...context, hardware: bound, totalWh, fairUse }
  const physical = (reason: string) => ({
    ...result,
    status: 'hardware-only' as const,
    reason,
    block: null,
  })
  if (!action.enabled || action.consent !== 'allow' || !action.scheduled)
    return physical('Scheduled battery action disabled, declined or unconfirmed')
  if (totalWh === null) return physical('Volume split requires safe whole Wh')
  if (source.dailyWh === null) return physical('No unambiguous daily allowance hypothesis')
  return {
    ...result,
    status: 'conditional' as const,
    reason: 'Confirm clock, eligibility, control, energy origin and benefit terms',
    block: splitDaily(source.dailyWh, existingWh, bound.wh),
  }
}

export function compareWindows(
  input: Input,
  candidates: readonly WindowCandidate[],
  questions: readonly WindowStudy[],
) {
  const home = profile.parse(input.profile)
  const day = scenario.parse(input.day)
  const at = z.iso.datetime({ offset: true }).parse(input.at)
  const date = z.iso.date().parse(input.date)
  checkDayInputs(home, day)
  const studies = study.array().parse(questions)
  const rows = candidates.map(({ offer, capture }) => {
    const { endpoint, sha256 } = identity.parse(capture)
    const facts = evidence(offer)
    const screen = screening(
      screenOffer(offer, home, at, { retailerControl: null, requiredOperation: null }),
    )
    const matches = studies.filter(
      (s) =>
        s.endpoint === endpoint &&
        s.planId === facts.planId &&
        s.lastUpdated === facts.lastUpdated &&
        s.sha256 === sha256 &&
        s.distributor === home.site.distributor,
    )
    const match = matches.length === 1 ? matches[0] : undefined
    return {
      capture: { endpoint, sha256 },
      evidence: facts,
      screen,
      study: match
        ? { reference: match.reference, distributor: match.distributor, windowEnd: match.windowEnd }
        : null,
      windows: match
        ? match.clocks.flatMap((clock) =>
            match.questions.map((q) =>
              assess(offer, home, day, date, screen, q, clock, match.windowEnd),
            ),
          )
        : [],
    }
  })
  return { at, date, timeZone: home.site.timeZone, day, rows }
}
