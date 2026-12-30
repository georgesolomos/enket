import type { Row } from '../site/model.ts'
import { energy } from '../site/format.ts'
import { describeCost } from '../site/ui/costs.ts'
import type { DetailHome, PlanGuide } from '../site/ui/details.ts'
import { defaultPayment, type Payment, type Routine } from '../site/ui/preferences.ts'
import { otherRoutine } from './routines.ts'
import { examples, features, simpleVersions } from './generated/cases.ts'

// Editorial copy belongs to these fictional versions only. Use the exact
// same offer and home for the alternative routine, never the annual pick.
function routineCosts(
  row: Row,
  scenario: 'solar' | 'winter',
  strategy: Routine,
  alternative: Row | undefined,
): PlanGuide['routines'] {
  const other = strategy === 'custom' ? 'custom' : otherRoutine(strategy)
  const labels = {
    balanced: 'Balanced',
    custom: 'Custom',
    'set-and-forget': 'Set and forget',
    'maximise-earnings': 'Maximise earnings',
  }
  const current = describeCost(row.annualAUD)
  if (!alternative || alternative.facts.key !== row.facts.key) return
  const comparison = describeCost(alternative.annualAUD)
  if (current.kind === 'missing' || comparison.kind === 'missing') return
  function action(plan: Row) {
    if (scenario === 'winter') {
      if (!plan.winter?.effort.includes('free-refill'))
        return plan.winter?.effort.includes('paid-refill') ? 'Early timer only' : 'No timers'
      return plan.winter.effort.includes('paid-refill') ? 'Two timers' : 'Midday timer only'
    }
    const actions = [...(plan.summer?.effort ?? []), ...(plan.winter?.effort ?? [])]
    if (actions.includes('stored-sale')) return 'Evening sales'
    if (actions.includes('paid-refill')) return 'Paid top-ups'
    return 'No evening sales'
  }
  if (action(row) === action(alternative)) return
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

function winterGuide(row: Row, strategy: Routine, alternative: Row | undefined): PlanGuide {
  const day = row.winter!
  const tier = row.timeline
    .find((t) => t.period === 'winter')
    ?.bands.find((b) => b.action === 'allowance')?.tier
  if (!tier?.firstKWh) throw Error('Missing daily allowance in winter example')
  const steady = row.facts.planId === 'Steady'
  return {
    feature: steady ? 'Free midday charging' : 'Low rate until 06:00',
    condition: steady ? 'Same evening and overnight rate' : 'Higher rate from 16:00 to 20:00',
    household:
      day.netAUD.status === 'held' && day.netAUD.reasons.includes('import-limit')
        ? [{ label: 'Winter home use', value: 'Demand exceeds import limit' }]
        : [
            {
              label: 'Winter home use',
              value: energy(day.freeHouseKWh) + ' of ' + tier.firstKWh + ' kWh shared',
            },
            { label: 'Evening imports', value: energy(day.peakKWh) + ' per winter day' },
          ],
    routines: steady ? undefined : routineCosts(row, 'winter', strategy, alternative),
  }
}

function solarGuide(
  row: Row,
  strategy: Routine,
  alternative: Row | undefined,
  salesOff: boolean,
): PlanGuide {
  const summer = row.summer!
  const noSale = salesOff ? 'Evening sales are off' : 'No stored solar sold'
  if (row.facts.kind === 'recurring' && !row.facts.schedule?.stored && !row.facts.sale)
    return {
      feature: 'Credit for direct solar',
      condition: 'Same credit at all hours',
      household: [
        { label: 'Summer exports', value: energy(summer.directSolarKWh) + '/day from panels' },
      ],
    }
  return {
    feature: 'Evening export boost',
    condition: 'Stored solar only · daily cap',
    household: [
      {
        label: 'Summer exports',
        value: summer.effort.includes('stored-sale')
          ? energy(summer.storedSolarKWh) + '/day from battery'
          : noSale,
      },
    ],
    routines: routineCosts(row, 'solar', strategy, alternative),
  }
}

const additional: Record<string, PlanGuide> = {
  Flat: {
    feature: 'Lower rates outside 16:00–20:00',
    condition: 'No feed-in rate listed',
    household: [{ label: 'Solar exports', value: 'Credit unknown for spare solar' }],
    question: 'Which feed-in rate applies to my system and when does it end?',
  },
  'MANAGED1@EME': {
    feature: 'Retailer-managed battery',
    condition: 'Retailer chooses when to use stored power',
    household: [{ label: 'Monthly allowance', value: 'Amount unknown' }],
    question: 'What is the monthly allowance and the rate above it?',
  },
  'REWARD1@EME': {
    feature: 'Daily reward',
    condition: 'No evening grid purchases',
    household: [{ label: 'Battery priority', value: 'Keep enough for evening use before selling' }],
  },
}

// Copy for the two 5% terms on the fictional DISCOUNT1 revision only.
// Leave all money, including the daily deduction, to the national comparison.
export function discountGuide(payment: Payment): PlanGuide {
  const feature = 'Two payment discounts'
  if (!payment.payOnTime)
    return {
      feature,
      condition: 'No payment discount. Both discounts require on-time payment.',
      household: [{ label: 'Payment assumption', value: 'No on-time discount' }],
    }
  if (!payment.directDebit)
    return {
      feature,
      condition: '5% off purchases and supply for paying on time.',
      household: [{ label: 'Payment assumption', value: 'On-time payment only' }],
      question: 'Can I get the 5% on-time discount without direct debit?',
    }
  return {
    feature,
    condition: '10% off purchases and supply if both discounts apply.',
    household: [{ label: 'Payment assumption', value: 'On-time payment and direct debit' }],
    question: 'Can I get both discounts together?',
  }
}

export function guideFor(
  row: Row,
  home: DetailHome,
  strategy: Routine,
  alternative: Row | undefined,
  salesOff = strategy === 'set-and-forget',
  payment = defaultPayment,
): PlanGuide {
  const key = row.facts.key
  if (row.exclusions.length)
    return {
      feature: 'Requires solar and a battery',
      condition: 'For inspection only',
      household: [{ label: 'Missing equipment', value: row.exclusions.join(' and ') }],
    }
  if (examples.winter.balanced.versions[key]) return winterGuide(row, strategy, alternative)
  if (examples.solar.balanced.versions[key]) return solarGuide(row, strategy, alternative, salesOff)
  if (examples.payment.versions[key]) {
    if (row.facts.kind === 'recurring' && row.facts.payment)
      return {
        ...discountGuide(payment),
        routines: routineCosts(row, 'solar', strategy, alternative),
      }
    if (home.solar) return solarGuide(row, strategy, alternative, salesOff)
  }
  if (examples.filters.versions[key]) {
    const known = additional[row.facts.planId]
    if (known) return known
    if (row.facts.enrolment !== 'conditional')
      return {
        feature: 'Evening stored solar rate',
        condition: 'Purchase rates unavailable',
        household: [{ label: 'Switching', value: 'For inspection only' }],
      }
    if (row.facts.controlledLoad)
      return {
        feature: 'Free midday window',
        condition: 'Daily allowance unknown',
        household: [{ label: 'Separate circuit', value: 'Whole-home estimate unavailable' }],
        question: 'What daily allowance and separate circuit prices apply?',
      }
    if (!home.solar && row.summer && row.winter)
      return {
        feature: 'Free midday window',
        condition: 'Daily allowance applies',
        household: [
          {
            label: 'Home in free hours',
            value:
              energy(row.summer.freeHouseKWh) +
              ' in summer · ' +
              energy(row.winter.freeHouseKWh) +
              ' in winter',
          },
        ],
      }
    return solarGuide(row, strategy, alternative, salesOff)
  }
  const timer = row.datedExamples?.june
  if (
    examples.disputed.versions[key] &&
    timer?.status === 'physical-only' &&
    row.facts.kind === 'dated'
  )
    return {
      feature: 'Advertised free hours',
      condition: 'Price disputed · ' + row.facts.listedPrice + ' without a unit',
      household: [
        {
          label: new Date(timer.date).toLocaleDateString('en-AU', {
            dateStyle: 'medium',
            timeZone: 'UTC',
          }),
          value: energy(timer.charging.usefulInputKWh) + ' physical room only',
        },
      ],
      question: 'What is the price per kWh and the shared daily limit?',
    }
  const guide = additional[row.facts.planId]
  if (guide && (simpleVersions[key] || features.rows.some((r) => r.facts.key === key))) return guide
  throw Error('Missing plan guide for the example version')
}
