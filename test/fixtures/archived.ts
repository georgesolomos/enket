// Worked regulatory revisions only. The supplementary AGL quote has no capture.
import { input } from './catalogue.ts'
import { anytime, versions } from './pilot.ts'
import { aglStanding } from './offers/agl-standing.ts'
import { dailyFixtures, dailyOffer, discoveryDailyFixtures, freeLunch } from './offers/daily.ts'
import { evMax } from './offers/evmax.ts'
import { radian } from './offers/radian.ts'
import { dodo } from './offers/dodo.ts'
import { flowVersions } from './offers/flow.ts'
import { four4free } from './offers/four4free.ts'
import { originVersions } from './offers/origin.ts'
import { amberStanding, originStanding, solarSharer } from './offers/solar-sharer.ts'
import { solarMax } from './offers/solarmax.ts'
import { subscriptionOffer } from './offers/subscription.ts'
import { seasonalStanding } from './offers/timer.ts'
import { zerohero } from './offers/zerohero.ts'

export const studyAt = '2026-12-26T05:17:18.132Z'

export function archivedInputs() {
  return [
    ...versions(),
    anytime(),
    ...flowVersions(),
    zerohero(),
    zerohero({ controlledLoad: true }),
    four4free(),
    four4free({ controlledLoad: true }),
    solarMax(),
    dodo(),
    dodo({ controlledLoad: true }),
    aglStanding(),
    ...originVersions(),
  ].map(input)
}

// Freeze the nine discovery examples independently of later SA additions.
export function datedInputs() {
  return [
    radian(),
    radian({ controlledLoad: true }),
    ...Object.values(discoveryDailyFixtures).map(dailyOffer),
    evMax(),
  ].map(input)
}

export function studyDatedInputs() {
  return [
    ...datedInputs(),
    input(dailyOffer(dailyFixtures.lumoSR)),
    input(dailyOffer(dailyFixtures.globirdGeneral)),
    input(freeLunch()),
    input(dailyOffer(dailyFixtures.alintaGeneral)),
    input(dailyOffer(dailyFixtures.powershopGeneral)),
    input(dailyOffer(dailyFixtures.lumoSRCL)),
    input(dailyOffer(dailyFixtures.lumoTUCL)),
    input(dailyOffer(dailyFixtures.firstEnergyGeneral)),
    input(dailyOffer(dailyFixtures.firstEnergyControlled)),
    input(solarSharer('agl')),
    input(solarSharer('aglSingle')),
    input(solarSharer('aglTimed')),
    input(solarSharer('ovo')),
    input(solarSharer('ovoSingle')),
    input(originStanding()),
    input(amberStanding()),
    input(seasonalStanding()),
    input(seasonalStanding({ controlledLoad: true })),
  ]
}

export function studySubscriptionInputs() {
  return [subscriptionOffer(), subscriptionOffer({ controlledLoad: true })].map(input)
}
