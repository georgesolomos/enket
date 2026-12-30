import type { Response } from '../src/national/worker.ts'

type Result = NonNullable<Response['result']>
export type Model = Result['comparison']
export type Row = Model['versions'][string]
export type Band = Row['timeline'][number]['bands'][number]
export type Day = NonNullable<Row['summer']>
export type Season = 'summer' | 'winter'

export type TableOrder = { sort: 'name' | Season | 'annual'; descending: boolean }
