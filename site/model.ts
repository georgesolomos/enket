import type { Response } from '../src/national/worker.ts'

type Result = NonNullable<Response['result']>
export type Model = Result['comparison']
export type Row = Model['versions'][string]
export type Band = Row['timeline'][number]['bands'][number]
export type Day = NonNullable<Row['summer']>
export type Season = 'summer' | 'winter'

export type TableOrder = { sort: 'name' | Season | 'annual'; descending: boolean }

export const exampleSizes = { solar: 10, battery: 32 } as const

/** Only installed equipment can contribute a size. Blank sizes use the worker defaults. */
export type EntryHome = Pick<
  import('../src/national/request.ts').HomeRequest['home'],
  'postcode' | 'solar' | 'battery' | 'solarKW' | 'usableKWh'
>
