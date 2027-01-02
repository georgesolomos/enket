import { z } from 'zod'
import { track, type Period } from '../national/schedule.ts'
import { inSeason } from '../rates.ts'
import { priceUnits } from '../billing/money.ts'

// EnergyPlanTariffPeriodV2 and EnergyPlanSolarFeedInTariffV3.
// https://consumerdatastandardsaustralia.github.io/standards/ (1 January 2027).
// KWH and P1Y are defaults for omitted fields only. P1Y cannot justify
// resetting a stepped allowance every day.
const money = z.string().regex(/^\d{1,12}(?:\.\d{1,18})?$/)
const unit = z.strictObject({
  unitPrice: money,
  measureUnit: z.literal('KWH').default('KWH'),
  volume: z.number().nonnegative().optional(),
})
const weekdays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const
const window = z.object({
  days: z.array(z.enum(weekdays)).min(1),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
})
const block = z.object({
  rates: z.array(unit).min(1).max(2),
  period: z.string().default('P1Y'),
  generalUnitPrice: z.never().optional(),
  timeOfUse: z.array(window).min(1).optional(),
  timeVariations: z.array(window).min(1).optional(),
  description: z.string().optional(),
})
type Block = z.infer<typeof block>
const monthDay = z.string().refine((x) => z.iso.date().safeParse('2000-' + x).success)
const tariff = z.object({
  startDate: monthDay,
  endDate: monthDay,
  rateBlockUType: z.enum(['singleRate', 'timeOfUseRates']),
  singleRate: block.optional(),
  timeOfUseRates: z.array(block).min(1).optional(),
  timeZone: z.enum(['LOCAL', 'AEST']).optional(),
})
const year = Array.from({ length: 366 }, (_, i) =>
  new Date(Date.UTC(2000, 0, 1 + i)).toISOString().slice(5, 10),
)
const reject = (reason: string): never => {
  throw new RangeError(reason)
}
const seasonOf = (t: z.infer<typeof tariff>) => ({ from: t.startDate, through: t.endDate })
const daily = { days: 'daily' as const, from: '00:00', until: '24:00' }

function charge(b: Block, buy: boolean): Pick<Period, 'price' | 'allowance' | 'pool'> {
  const [first, tail] = b.rates
  const price = first!.unitPrice
  if (!tail) {
    if (first!.volume !== undefined) return reject('missing excess')
    if (buy && priceUnits(price) === 0n) return { price, allowance: null }
    return { price }
  }
  const third = b.rates[2]
  if (!buy && third && first!.volume && tail.volume && b.period === 'P1D') {
    return {
      price,
      allowance: {
        firstKWh: first!.volume,
        excess: tail.unitPrice,
        second: { nextKWh: tail.volume, tail: third.unitPrice },
      },
    }
  }
  if (!first!.volume || tail.volume !== undefined) return reject('tier order')
  if (priceUnits(price) === priceUnits(tail.unitPrice) && priceUnits(price) !== 0n) return { price }
  if (
    !['P1D', 'day'].includes(b.period) ||
    /billing period|average over/i.test(b.description ?? '')
  )
    return reject('tier reset')
  return { price, allowance: { firstKWh: first!.volume, excess: tail.unitPrice } }
}

function minute(value: string) {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(value)) return reject('time')
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3))
}
const wall = (t: number) =>
  String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0')
type Span = { start: number; end: number; charge: ReturnType<typeof charge> }
function spans(w: z.infer<typeof window>, rate: Span['charge'], buy: boolean) {
  if (buy && (!w.startTime || !w.endTime)) return reject('missing time')
  const start = minute(w.startTime ?? '00:00')
  let end = minute(w.endTime ?? '24:00')
  // Midnight to midnight can only fill a complete day. The weekly
  // coverage proof below rejects any other use on that day.
  if (start === 0 && end === 0) end = 1440
  if (start === end || start === 1440) return reject('ambiguous time')
  if (end % 30 === 29) end++
  else if (end % 30 !== 0) return reject('end minute')
  if (start % 30 !== 0) return reject('start minute')
  const parts =
    start < end
      ? [[start, end]]
      : [
          [start, 1440],
          [0, end],
        ]
  if (rate.allowance && parts.length > 1 && parts.every(([a, b]) => a !== b))
    return reject('crossing tier')
  return parts.filter(([a, b]) => a !== b).map(([a, b]) => ({ start: a!, end: b!, charge: rate }))
}
function week(blocks: Block[], buy: boolean, offset = 0) {
  const days = weekdays.map(() => [] as Span[])
  for (const [i, b] of blocks.entries()) {
    const rate = charge(b, buy)
    const windows = buy ? b.timeOfUse : b.timeVariations
    if (!windows) return reject('missing windows')
    const used = new Set<string>()
    for (const w of windows) {
      const parts = spans(w, rate, buy)
      for (const d of w.days) {
        if (rate.allowance && used.has(d)) {
          if (!buy) return reject('shared allowance')
          rate.pool = offset + i
        }
        used.add(d)
        days[weekdays.indexOf(d)]!.push(...parts)
      }
    }
  }
  const encoded = days.map((day) => {
    day.sort((a, b) => a.start - b.start)
    let cursor = 0
    for (const span of day) {
      if (span.start !== cursor) return reject('gap or overlap')
      cursor = span.end
    }
    if (cursor !== 1440) return reject('missing hours')
    return JSON.stringify(day)
  })
  if (encoded.some((v, i) => v !== encoded[i < 5 ? 0 : 5])) return reject('day-specific')
  const periods: Period[] = []
  for (const i of encoded[0] === encoded[5] ? [0] : [0, 5]) {
    const group = encoded[0] === encoded[5] ? 'daily' : i === 0 ? 'weekdays' : 'weekends'
    for (const s of days[i]!) {
      const rate = { ...s.charge }
      if (rate.pool !== undefined) rate.pool = rate.pool * 2 + Number(i === 5)
      periods.push({ ...rate, days: group, from: wall(s.start), until: wall(s.end) })
    }
  }
  return periods
}

// A default is a compression of an independently complete calendar only.
function encode(periods: Period[]) {
  const ordinary = periods.find((p) => p.allowance === undefined)?.price ?? null
  return track.parse({
    default: ordinary,
    periods: periods.filter((p) => p.price !== ordinary || p.allowance !== undefined),
  })
}
function attempt<T>(run: () => T) {
  try {
    return { value: run(), gap: null }
  } catch (e) {
    if (e instanceof z.ZodError) return { value: null, gap: 'structure or units' }
    if (e instanceof RangeError) return { value: null, gap: e.message }
    throw e
  }
}

function threeHourLimit(
  start: string | undefined,
  end: string | undefined,
  v: number,
  words: string,
  b: Block,
) {
  const threeHours =
    (start === '11:00' && ['13:59', '14:00'].includes(end ?? '')) ||
    (start === '12:00' && ['14:59', '15:00'].includes(end ?? ''))
  return (
    threeHours &&
    v === 24 &&
    (/reasonable use cap of 24kWh\/day/i.test(words) ||
      (/3 hour free primary load electricity usage period daily up to 24kWh from 11am to 2pm/i.test(
        words,
      ) &&
        start === '11:00') ||
      (/11am-2pm all days for up to 24kwh per day, shoulder rates thereafter/i.test(
        b.description ?? '',
      ) &&
        start === '11:00'))
  )
}
// January v3 details sometimes put the card period (or its P1Y
// default) on a free window. Interpret only an explicit daily quantity
// for this exact local period, never a generic free-hours claim.
function dailyReset(b: Block, words: string, solarSharer: boolean): Block {
  const [first, tail] = b.rates
  if (
    b.period !== 'P1Y' ||
    !first?.volume ||
    !tail ||
    tail.volume !== undefined ||
    priceUnits(first.unitPrice) !== 0n ||
    b.timeOfUse?.length !== 1
  )
    return b
  const w = b.timeOfUse[0]!
  if (new Set(w.days).size !== 7) return b
  const start = w.startTime,
    end = w.endTime
  const v = first.volume
  // DMO 8 (2026–27), Solar Sharer, 24 kWh per local day.
  // Only the named free block may override Dodo's card-wide P1Y.
  if (
    solarSharer &&
    v === 24 &&
    start === '11:00' &&
    end === '13:59' &&
    /^(?:11am to 2pm Everyday \()?Solar Sharer Offer Free Period\)?$/.test(b.description ?? '')
  )
    return { ...b, period: 'P1D' }
  const explicit = threeHourLimit(start, end, v, words, b)
  const fiveHours =
    v === 15 &&
    start === '11:00' &&
    end === '16:00' &&
    /5 hour free primary load electricity usage period daily \(up to 15kWh\) between 11am and 4pm/i.test(
      words,
    )
  return explicit || fiveHours ? { ...b, period: 'P1D' } : b
}

/** Compile one complete v3 general circuit, including daily steps.
 * Return the contract clock and pre-GST AUD/kWh. A gap holds purchases
 * independently of daily fees, separate circuits, and direct credits. */
export function purchaseTrack(
  value: unknown,
  model: unknown,
  zone: unknown,
  dailyTerms = '',
  solarSharer = false,
) {
  return attempt(() => {
    const periods = z.array(tariff).min(1).max(24).parse(value)
    const clock = z.enum(['LOCAL', 'AEST']).default('AEST').parse(zone)
    const clocks = new Set(periods.map((p) => p.timeZone ?? clock))
    if (clocks.size !== 1) return reject('mixed clocks')
    const kind = z
      .enum(['SINGLE_RATE', 'TIME_OF_USE', 'FLEXIBLE'])
      .parse(typeof model === 'string' ? model.replace(/_CONT_LOAD$/, '') : model)
    const seasons = periods.map(seasonOf)
    if (year.some((date) => seasons.filter((s) => inSeason(s, date)).length !== 1))
      return reject('season coverage')
    const bands = periods.flatMap((p, i) => {
      const flat = p.rateBlockUType === 'singleRate'
      if (kind !== 'FLEXIBLE' && flat !== (kind === 'SINGLE_RATE')) return reject('pricing model')
      if (flat !== !!p.singleRate || flat === !!p.timeOfUseRates) return reject('mixed blocks')
      const rows = flat
        ? [{ ...daily, ...charge(p.singleRate!, true) }]
        : week(
            p.timeOfUseRates!.map((b) =>
              (p.timeZone ?? clock) === 'LOCAL' && dailyTerms
                ? dailyReset(b, dailyTerms, solarSharer)
                : b,
            ),
            true,
            i * 1000,
          )
      return periods.length === 1 ? rows : rows.map((r) => ({ ...r, season: seasons[i]! }))
    })
    return { clock: periods[0]!.timeZone ?? clock, buy: encode(bands) }
  })
}
const fit = z.object({
  payerType: z.enum(['RETAILER', 'GOVERNMENT']),
  scheme: z.enum(['CURRENT', 'OTHER', 'VARIABLE', 'PREMIUM']),
  tariffUType: z.enum(['singleTariff', 'timeVaryingTariffs']),
  singleTariff: block.optional(),
  timeVaryingTariffs: z.array(block).min(1).optional(),
  startDate: z.iso.date().optional(),
  endDate: z.iso.date().optional(),
  description: z.string().optional(),
})
type Fit = z.infer<typeof fit>
function nextRate(a: Fit, b: Fit, first: Block) {
  const tail = b.timeVaryingTariffs?.[0]
  const prose = [a.description, b.description].join(' ')
  const additional =
    a.description === b.description &&
    a.description ===
      'Flow Power offers 35 cents per kWh for the first 15kWh exported each day between 5:30PM and 9:30PM and 10 cents per kWh for additional exports during the same time window. Flow Power offers 0 cents per kWh exported all other times. All amounts are GST-inclusive.' &&
    first.rates[0]?.volume === 15 &&
    first.rates[0].unitPrice === '0.35' &&
    tail?.rates[0]?.unitPrice === '0.10' &&
    first.timeVariations?.length === 1 &&
    first.timeVariations[0]?.startTime === '17:30' &&
    first.timeVariations[0].endTime === '21:29'
  const daily = first.period === 'P1D' || /first [\d.]+\s*kwh\/day/i.test(prose)
  if (
    !daily ||
    /average|billing period/i.test(prose) ||
    a.scheme !== b.scheme ||
    b.timeVaryingTariffs?.length !== 1 ||
    !tail ||
    tail.rates.length !== 1 ||
    JSON.stringify(first.timeVariations) !== JSON.stringify(tail.timeVariations) ||
    (!additional && !/balance|thereafter|export over|kwh\+|next |above /i.test(prose))
  )
    return reject('missing excess')
  return tail.rates[0]!
}
function thirdRate(
  a: Fit,
  b: Fit,
  c: Fit | undefined,
  first: Block,
  volume: number,
  second: number,
) {
  const last = c?.timeVaryingTariffs?.[0]
  if (
    !c ||
    !last ||
    a.scheme !== c.scheme ||
    c.timeVaryingTariffs?.length !== 1 ||
    JSON.stringify(first.timeVariations) !== JSON.stringify(last.timeVariations) ||
    last.rates.length !== 1 ||
    last.rates[0]!.volume !== undefined ||
    !b.description?.includes('Next ' + second + ' kWh') ||
    !c.description?.includes('above ' + (volume + second) + ' kWh')
  )
    return reject('missing excess')
  return last.rates[0]!
}
// January GloBird EASYEV and FOUR4FREE. The last entry covers
// “all other time” but only enumerates 23:00–24:00. Complete its
// complement only for the stated seven-day evening window. The
// normal week and tier checks still reject overlaps and missing rates.
function otherHours(entries: Fit[], blocks: Block[]) {
  const [peak, rest] = blocks
  const evening = peak?.timeVariations?.[0]
  const late = rest?.timeVariations?.[0]
  if (
    blocks.length !== 2 ||
    !peak ||
    !rest ||
    !evening ||
    !late ||
    peak.timeVariations?.length !== 1 ||
    rest.timeVariations?.length !== 1 ||
    evening.startTime !== '16:00' ||
    evening.endTime !== '22:59' ||
    late.startTime !== '23:00' ||
    late.endTime !== '23:59' ||
    new Set(evening.days).size !== 7 ||
    new Set(late.days).size !== 7 ||
    rest.rates.length !== 1 ||
    rest.rates[0]?.unitPrice !== '0.00' ||
    !/^GloBird feed-in (?:for the first 30kwh\/day )?between 4pm and 11pm \(incl\. GST if any\)\.$/.test(
      entries[0]?.description ?? '',
    ) ||
    entries.at(-1)?.description !== 'GloBird feed-in for all other time (incl. GST if any).'
  )
    return
  rest.timeVariations.push({ ...late, startTime: '00:00', endTime: '15:59' })
}

// AER also publishes a single metered step as adjoining retailer
// entries with identical hours. Require explicit correspondence. Never
// infer an excess from an unrelated flat price or an incomplete week.
function timedCredits(entries: Fit[]) {
  const blocks: Block[] = []
  for (let i = 0; i < entries.length; i++) {
    const a = entries[i]!,
      b = entries[i + 1]
    const single = a.timeVaryingTariffs ?? reject('timed credit')
    const first = single[0]!
    const volume = first.rates[0]?.volume
    if (!b || !volume || first.rates.length !== 1 || single.length !== 1) {
      blocks.push(...single)
      continue
    }
    const next = nextRate(a, b, first)
    if (next.volume !== undefined) {
      const last = thirdRate(a, b, entries[i + 2], first, volume, next.volume)
      blocks.push({ ...first, period: 'P1D', rates: [first.rates[0]!, next, last] })
      i += 2
    } else {
      blocks.push({ ...first, period: 'P1D', rates: [first.rates[0]!, next] })
      i++
    }
  }
  otherHours(entries, blocks)
  return week(blocks, false)
}

function salePeriods(entries: Fit[], interpretDaily: boolean) {
  const single = entries.filter((e) => e.tariffUType === 'singleTariff')
  const timed = entries.filter((e) => e.tariffUType === 'timeVaryingTariffs')
  if (entries.some((e) => e.scheme === 'PREMIUM' || !!e.singleTariff === !!e.timeVaryingTariffs))
    return reject('scheme')
  if (!single.length) return timedCredits(timed)
  if (single.length === 2 && !timed.length) {
    const [a, b] = single as [Fit, Fit]
    const first = a.singleTariff,
      tail = b.singleTariff
    const prose = [a.description, b.description].join(' ')
    if (
      first &&
      tail &&
      (interpretDaily || (first.period === 'P1D' && tail.period === 'P1D')) &&
      first.rates.length === 1 &&
      tail.rates.length === 1 &&
      a.startDate === b.startDate &&
      a.endDate === b.endDate &&
      a.scheme === b.scheme &&
      (interpretDaily || !/average|billing period/i.test(prose)) &&
      first.rates[0]?.volume &&
      (tail.rates[0]?.volume === undefined ||
        (interpretDaily && tail.rates[0]?.volume === 0 && /thereafter/i.test(prose)))
    )
      return [
        {
          ...daily,
          ...charge(
            {
              ...first,
              period: 'P1D',
              rates: [...first.rates, { ...tail.rates[0]!, volume: undefined }],
            },
            false,
          ),
        },
      ]
  }
  if (single.length !== 1 || !single[0]!.singleTariff) return reject('scheme or tier choice')
  const b = single[0]!.singleTariff
  if (timed.length && !/option a|network tariff configuration/i.test(single[0]!.description ?? ''))
    return reject('mixed credits')
  return [{ ...daily, ...charge({ ...b, description: single[0]!.description }, false) }]
}

/** Compile a retailer-only direct export illustration. Government schemes
 * are outside this scenario. No storage or VPP permission is inferred. */
export function exportTrack(value: unknown, interpretDaily = false) {
  return attempt(() => {
    const entries = z
      .array(fit)
      .min(1)
      .parse(value)
      .filter((e) => e.payerType === 'RETAILER')
    if (!entries.length) return reject('no retailer credit')
    const single = entries.find((e) => e.tariffUType === 'singleTariff')
    const { startDate: from, endDate: through } = single ?? entries[0]!
    if (!single && entries.some((e) => e.startDate !== from || e.endDate !== through))
      return reject('mixed credit dates')
    if (!!from !== !!through || (from && through && from > through)) return reject('credit dates')
    const creditDates = from && through ? { from, through } : ('revision' as const)
    return { sell: encode(salePeriods(entries, interpretDaily)), creditDates }
  })
}
