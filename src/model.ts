export type { Scenario } from './dispatch/scenario.ts'
export type { Profile } from './profile.ts'
export type { Report } from './report/files.ts'

// Internal schedule types. No compiled schedule is accepted from a file.
type MonthDay = string // MM-DD
type Day = 1 | 2 | 3 | 4 | 5 | 6 | 7 // Monday = 1
type DecimalAUD = string // signed base-ten decimal, no exponent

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
