// Worked regulatory revisions only. The supplementary AGL quote has no capture.
import { input } from './catalogue.ts'
import { anytime, versions } from './pilot.ts'
import { aglStanding } from './offers/agl-standing.ts'
import {
  dailyFixtures,
  dailyOffer,
  discoveryDailyFixtures,
  freeLunch,
  lunchFixtures,
  marketFixtures,
  marketOffer,
} from './offers/daily.ts'
import { linkedFixtures, linkedOffer } from './offers/linked.ts'
import { easyEV } from './offers/easyev.ts'
import { evMax } from './offers/evmax.ts'
import { radian } from './offers/radian.ts'
import { dodo } from './offers/dodo.ts'
import { flowVersions, flowSaleOffer, saleFixtures } from './offers/flow.ts'
import { four4free } from './offers/four4free.ts'
import { originVersions } from './offers/origin.ts'
import { amberStanding, originStanding, solarSharerOffers } from './offers/solar-sharer.ts'
import { solarMax } from './offers/solarmax.ts'
import { subscriptionOffer } from './offers/subscription.ts'
import { moreTimers, seasonalStanding, timerOffer } from './offers/timer.ts'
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

// Keep the expanded replay order explicit. The ordered projection
// contributes to the catalogue ID.
function standing(...keys: (keyof typeof dailyFixtures)[]) {
  return keys.map((key) => input(dailyOffer(dailyFixtures[key])))
}

export function studyDatedInputs() {
  return [
    ...datedInputs(),
    ...standing('lumoSR', 'globirdGeneral'),
    input(freeLunch()),
    ...standing(
      'alintaGeneral',
      'powershopGeneral',
      'lumoSRCL',
      'lumoTUCL',
      'firstEnergyGeneral',
      'firstEnergyControlled',
    ),
    ...solarSharerOffers().map(input),
    input(originStanding()),
    input(amberStanding()),
    input(seasonalStanding()),
    input(seasonalStanding({ controlledLoad: true })),
    ...standing('covauControlled', 'diamondGeneral', 'diamondControlled'),
    ...standing('energyAustraliaGeneral', 'energyAustraliaControlled'),
    ...standing('redSR', 'redTU', 'redSRCL', 'redTUCL'),
    ...standing('sumoGeneral', 'sumoControlled'),
    ...standing('tangoGeneral', 'tangoControlled'),
    ...standing('flowStanding'),
    ...marketFixtures.map(marketOffer).map(input),
    ...lunchFixtures.slice(1).map(freeLunch).map(input),
    input(easyEV()),
    input(easyEV({ controlledLoad: true })),
    ...linkedFixtures.map(linkedOffer).map(input),
    ...moreTimers.map(timerOffer).map(input),
    ...saleFixtures.map(flowSaleOffer).map(input),
  ]
}

export function studySubscriptionInputs() {
  return [subscriptionOffer(), subscriptionOffer({ controlledLoad: true })].map(input)
}
