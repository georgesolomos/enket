import type { Profile } from './profile.ts'
export type { Profile } from './profile.ts'

// JSON contracts for the first residential, single-meter comparison.
type Instant = string // ISO 8601 UTC
type MonthDay = string // MM-DD
type Day = 1 | 2 | 3 | 4 | 5 | 6 | 7 // Monday = 1
type DecimalAUD = string // signed base-ten decimal, no exponent

export interface Source {
  retailerBaseUri: string
  planId: string
  fetchedAt: Instant
  lastUpdated: Instant
  detailVersion: number
  rawSha256: string
}

export interface Window {
  from: MonthDay // annual, inclusive, may wrap across New Year
  through: MonthDay
  days: Day[]
  startMinute: number // [0, 1440), split overnight at midnight
  endMinute: number // exclusive, <= 1440
}

export interface Rate {
  window: Window
  unitPrice: DecimalAUD // import cost or export credit, signed
}

export interface ExportOption {
  id: string
  label: string
  payer: string
  conditions: string[]
  rates: Rate[]
}

// Provisional output for compiled schedules. See offer.ts for pre-billing evidence.
export interface Offer {
  source: Source
  retailer: string
  name: string
  effectiveFrom: Instant
  effectiveTo: Instant | null
  geography: {
    distributors: string[] | null
    includedPostcodes: string[] | null
    excludedPostcodes: string[] | null
  }
  conditions: string[]
  priceTerms: { fixed: boolean | null; variation: string | null }
  clock: 'LOCAL' | 'AEST' | null
  supply: { from: MonthDay; through: MonthDay; dailyAUD: DecimalAUD }[]
  imports: Rate[]
  exports: ExportOption[] // alternatives until combination rules are verified
  issues: { path: string; reason: string; severity: 'warning' | 'blocksCost' }[]
}

export interface Catalogue {
  format: 'enket.catalogue'
  version: 1
  snapshotId: string
  generatedAt: Instant
  adapterVersion: string
  coverage: { retailerBaseUri: string; lastSuccess: Instant | null; error: string | null }[]
  offers: Offer[]
}

export interface Scenario {
  id: string
  label: string
  start: Instant
  intervalMinutes: number
  // Equal-length AC-side traces before battery dispatch, indexed from start.
  loadWh: number[]
  solarWh: number[]
  initialBatteryWh: number
  terminalMinimumWh: number
  provenance: string
}

export type Assessment = {
  planId: string
  retailerBaseUri: string
  scenarioId: string
  assumptions: string[]
} & (
  | { status: 'ineligible' | 'unresolved'; reasons: string[] }
  | {
      status: 'modelled'
      exportOptionId: string | null // null only for explicitly disabled exports
      policy: string
      importedWh: number
      exportedWh: number
      freeGridChargeWh: number
      minimumBatteryWh: number
      finalBatteryWh: number
      supplyAUD: DecimalAUD
      importAUD: DecimalAUD
      exportCreditAUD: DecimalAUD
    }
)

export interface Report {
  format: 'enket.report'
  version: 1
  engineVersion: string
  generatedAt: Instant
  profile: Profile
  scenarios: Scenario[]
  catalogue: Catalogue // selected offers only, portable even after expiry
  assessments: Assessment[]
}
