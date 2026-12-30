import { energy, type Row } from '../site/html.ts'
import { describeCost } from '../site/ui/costs.ts'
import type { PlanGuide } from '../site/ui/details.ts'
import { cents } from '../site/ui/prices.ts'
import type { Query } from '../src/national/request.ts'
import { examples, features, simpleVersions } from './generated/cases.ts'

// Editorial copy belongs to these fictional versions only. Use the exact
// same offer and home for the alternative routine, never the annual pick.
function routineCosts(
  row: Row,
  scenario: 'solar' | 'winter',
  strategy: Query['strategy'],
): PlanGuide['routines'] {
  const other = strategy === 'set-and-forget' ? 'balanced' : 'set-and-forget'
  const alternative = examples[scenario][other].versions[row.facts.key]
  const labels = {
    balanced: 'Balanced',
    'set-and-forget': 'Set and forget',
    'maximise-earnings': 'Maximise earnings',
  }
  const current = describeCost(row.annualAUD)
  if (!alternative) return
  const comparison = describeCost(alternative.annualAUD)
  if (current.kind === 'missing' || comparison.kind === 'missing') return
  function action(plan: Row) {
    if (scenario === 'winter')
      return plan.winter?.effort.includes('paid-refill') ? 'Two timers' : 'Midday timer only'
    return plan.summer?.effort.includes('stored-sale') ? 'Evening sales' : 'No evening sales'
  }
  return [
    { routine: labels[strategy], value: current.text, kind: current.kind, action: action(row) },
    {
      routine: labels[other],
      value: comparison.text,
      kind: comparison.kind,
      action: action(alternative),
    },
  ]
}

function winterGuide(row: Row, strategy: Query['strategy']): PlanGuide {
  const day = row.winter!
  const tier = row.timeline
    .find((t) => t.period === 'winter')
    ?.bands.find((b) => b.action === 'allowance')?.tier
  if (!tier?.firstKWh) throw Error('Missing daily allowance in winter example')
  const allowance =
    'Your home uses ' +
    energy(day.freeHouseKWh) +
    ' of the shared ' +
    tier.firstKWh +
    ' kWh on a winter day. That leaves ' +
    energy(day.freeChargeKWh) +
    ' for the battery.'
  const question = 'What do I pay after the shared daily allowance runs out?'
  if (row.facts.planId === 'Steady')
    return {
      headline: 'One midday timer and a steady evening rate',
      offer:
        'Evening and overnight purchases cost the same. Charging early at the overnight price would cost extra because the battery loses some energy.',
      fit: allowance + ' You still buy ' + energy(day.peakKWh) + ' in the evening.',
      question,
    }
  const evening = day.effort.includes('paid-refill')
    ? ' The early top-up covers the rest of your evening needs.'
    : ' With only the midday timer, you buy ' + energy(day.peakKWh) + ' at the evening rate.'
  return {
    headline: 'An early top-up can avoid expensive evenings',
    offer:
      'The low overnight rate continues until 06:00. A second battery timer can cover what the free midday hours miss in winter.',
    fit: allowance + evening,
    routines: routineCosts(row, 'winter', strategy),
    question,
  }
}

function solarGuide(row: Row, strategy: Query['strategy']): PlanGuide {
  const summer = row.summer!
  if (row.facts.planId === 'Sun Saver')
    return {
      headline: 'A steady credit for spare solar',
      offer:
        'The export rate stays the same all day. You can earn it as the panels generate power, without setting an evening sale timer.',
      fit:
        'On a summer day you export ' +
        energy(summer.directSolarKWh) +
        ' directly. In winter the battery takes ' +
        energy(row.winter!.freeChargeKWh) +
        ' from the grid during free hours.',
      question: 'Does the feed-in rate apply to my system size and export limit?',
    }
  const schedule = row.facts.kind === 'recurring' ? row.facts.schedule : undefined
  const band = schedule?.stored?.periods[0]
  if (!band || !schedule || !band.allowance || band.allowance === 'uncapped')
    throw Error('Missing stored solar example')
  const sale = summer.effort.includes('stored-sale')
    ? 'The battery sells ' +
      energy(summer.storedSolarKWh) +
      ' on an average summer day after setting aside energy for your home.'
    : 'Evening sales are off. Spare solar earns only the direct export rate.'
  return {
    headline: 'A higher evening rate for stored solar',
    offer: `If you can schedule battery exports, you could earn ${cents(band.price)}/kWh for the first ${band.allowance.firstKWh} kWh of stored solar each evening. After that you get ${cents(band.allowance.excess ?? null)}/kWh. Direct exports earn ${cents(schedule.sell.default)}/kWh even during the boost.`,
    fit: sale,
    routines: routineCosts(row, 'solar', strategy),
    question:
      'Can I earn the higher rate with my battery and export agreement, and who controls the sale?',
  }
}

const additional: Record<string, PlanGuide> = {
  Flat: {
    headline: 'Lower prices outside the evening peak',
    offer: 'Buying power costs more from 16:00 to 20:00. The plan lists no solar feed-in price.',
    fit: 'Your home exports spare solar. Without the credit we can show purchase rates but cannot estimate the bill.',
    question: 'Which feed-in rate applies to my system and when does it end?',
  },
  'MANAGED1@EME': {
    headline: 'The retailer needs control of your battery',
    offer:
      'Joining the virtual power plant is compulsory. The retailer can manage your battery as part of a group of connected homes.',
    fit: 'The monthly allowance is unclear. We can’t tell how much of your usage it would cover or estimate a yearly cost.',
    question:
      'How often can you draw from my battery, what reserve can I keep and what happens if I leave?',
  },
  'REWARD1@EME': {
    headline: 'A reward for avoiding evening purchases',
    offer:
      'You need both solar and a battery. You can choose whether to join the virtual power plant.',
    fit: 'Even a brief grid purchase in the evening could cost you the reward for that day. Keeping energy for the house may matter more than selling it.',
    question: 'Which hours count, and does even a small grid purchase cancel the reward?',
  },
  'DISCOUNT1@EME': {
    headline: 'A discount that depends on how you pay',
    offer:
      'Paying on time earns the first discount. You need direct debit as well to get the second.',
    fit: 'This estimate includes both discounts. A late payment could remove both even if your usage stays the same.',
    question: 'What happens to my discount if a direct debit fails?',
  },
}

export function guideFor(row: Row, strategy: Query['strategy']): PlanGuide {
  const key = row.facts.key
  if (examples.winter.balanced.versions[key]) return winterGuide(row, strategy)
  if (examples.solar.balanced.versions[key]) return solarGuide(row, strategy)
  const timer = row.datedExamples?.june
  if (
    examples.disputed.versions[key] &&
    timer?.status === 'physical-only' &&
    row.facts.kind === 'dated'
  )
    return {
      headline: 'The advertised free hours need checking',
      offer:
        'The listing says ' +
        row.facts.listedPrice +
        ' without a unit. That conflicts with the free-hours claim.',
      fit:
        'On ' +
        new Date(timer.date).toLocaleDateString('en-AU', { dateStyle: 'long', timeZone: 'UTC' }) +
        ' there is room for ' +
        energy(timer.charging.usefulInputKWh) +
        ' of charging after household use. This is physical capacity only. There is no confirmed free allowance.',
      question:
        'What is the price per kWh in this window, and how much can my home and battery use together?',
    }
  const guide = additional[row.facts.planId]
  if (guide && (simpleVersions[key] || features.rows.some((r) => r.facts.key === key))) return guide
  throw Error('Missing plan guide for the example version')
}
