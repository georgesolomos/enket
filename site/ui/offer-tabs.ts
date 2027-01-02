import type { Row } from '../model.ts'

export const tabs = ['Matches', 'Restricted', 'Unpriced'] as const
export type Tab = (typeof tabs)[number]

// Apply only after matching supply and circuit. An example, an inactive
// review, or a demand above the import limit holds a price, not enrolment.
export function switchingBarriers(blocks: string[]) {
  return blocks.filter(
    (reason) => !['example-only', 'review-inactive', 'import-limit'].includes(reason),
  )
}

export function offerTab(row: Pick<Row, 'blocks' | 'annualAUD'>): Tab {
  if (switchingBarriers(row.blocks).length) return 'Restricted'
  return row.annualAUD.status === 'held' ? 'Unpriced' : 'Matches'
}
