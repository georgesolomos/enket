type Window = { startTime?: string; endTime?: string; days?: string[] }
type Rate = { unitPrice: string; volume?: number }
type Band = { rates?: Rate[]; timeOfUse?: Window[]; timeVariations?: Window[] }
type Wording = {
  [field: string]: unknown
  displayName?: string
  information?: string
  description?: string
  eligibility?: string
}
const channels = ['incentives', 'eligibility', 'discounts'] as const
type Channel = (typeof channels)[number]

// Only fields read by the historical discovery audit. This is not a pricing schema.
type Contract = Partial<Record<Channel, Wording[]>> & {
  pricingModel?: string
  terms?: string
  variation?: string
  controlledLoad?: unknown[]
  tariffPeriod?: {
    rateBlockUType?: string
    startDate?: string
    endDate?: string
    demandCharges?: unknown[]
    timeOfUseRates?: Band[]
    singleRate?: Band
  }[]
  solarFeedInTariff?: {
    tariffUType?: string
    singleTariff?: Band
    timeVaryingTariffs?: Band[]
  }[]
}

// Presence tests only. Keep prices as source strings outside this audit.
const unique = (xs: (string | undefined)[]) => [...new Set(xs)].sort()
const price = (rate: Rate) =>
  /^-?\d+(\.\d+)?$/.test(rate.unitPrice) ? Number(rate.unitPrice) : NaN
const windows = (xs?: Window[]) => xs?.some((w) => w.startTime && w.endTime && w.days?.length)
const tiers = (b: Band) => (b.rates?.length ?? 0) > 1 || b.rates?.some((r) => r.volume != null)
export function wording(c: Contract, channel: Channel) {
  return (c[channel] ?? [])
    .map((item) =>
      [item.displayName, item.information, item.description, item.eligibility]
        .filter(Boolean)
        .join(' ')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' '),
    )
    .filter(Boolean)
}

export function inspect(c: Contract) {
  const periods = c.tariffPeriod ?? []
  const imports = periods.flatMap((t) => t.timeOfUseRates ?? [])
  const timed = imports.filter((b) => windows(b.timeOfUse))
  const free = timed.filter((b) => b.rates?.some((r) => price(r) === 0))
  const fits = c.solarFeedInTariff ?? []
  const exports = fits
    .flatMap((f) => f.timeVaryingTariffs ?? [])
    .filter((b) => windows(b.timeVariations))
  const exportPrices = exports.flatMap((b) => b.rates?.map(price) ?? []).filter(Number.isFinite)
  const text = [c.terms, c.variation, ...channels.flatMap((k) => wording(c, k))].join('\n')
  const features = {
    timedImport: timed.length > 0,
    zeroImportWindow: free.length > 0,
    zeroTierWithVolume: free.some((b) => b.rates?.some((r) => price(r) === 0 && r.volume != null)),
    nearZeroImport: timed.some((b) => b.rates?.some((r) => price(r) > 0 && price(r) <= 0.000001)),
    subMicroImport: timed.some((b) => b.rates?.some((r) => /\.\d{6}\d*[1-9]/.test(r.unitPrice))),
    timedExport: exports.length > 0,
    differingTimedExportPrices: new Set(exportPrices).size > 1,
    exportVolume: fits.some((f) =>
      [f.singleTariff, ...(f.timeVaryingTariffs ?? [])].some((b) =>
        b?.rates?.some((r) => r.volume != null),
      ),
    ),
    demand: periods.some((t) => t.demandCharges?.length),
    controlledLoad: !!c.controlledLoad?.length,
    freeText:
      /\bfree (?:electricity|usage|power|charging|energy)|(?:\$0\.00|\b0c\/kwh) (?:for|between)|hours? (?:of )?free\b/i.test(
        text,
      ),
    premiumText:
      /(?:super|peak|bonus|premium|evening|extra|critical peak)[ -](?:solar |feed.in )?(?:export|fit\b|feed.in)|export (?:credit|bonus|reward)/i.test(
        text,
      ),
    avoidanceText:
      /(?:avoid|zero|low|no) (?:grid )?import|imports? (?:are |is )?(?:less|below|0\.)/i.test(text),
    vppText: /\bvpp\b|virtual power plant/i.test(text),
    eventText: /critical peak|dispatch event|peak event/i.test(text),
    wholesaleReview: /wholesale (?:market|electricity|energy|price)|spot price/i.test(text),
  }
  const shape = JSON.stringify({
    pricing: c.pricingModel,
    blocks: unique(periods.map((t) => t.rateBlockUType)),
    tiered: [...imports, ...periods.map((t) => t.singleRate)].some((b) => b && tiers(b)),
    seasonal: unique(periods.map((t) => [t.startDate, t.endDate].join('/'))).length > 1,
    demand: features.demand,
    controlledLoad: features.controlledLoad,
    fitTypes: unique(fits.map((f) => f.tariffUType)),
    exportVolume: features.exportVolume,
  })
  return { features, shape }
}
