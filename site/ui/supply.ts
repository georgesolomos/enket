import type { Response, Visit } from '../../src/national/worker.ts'

export type SupplyPrompt = Extract<Response['route'], { status: 'choose-network' }>
export type CoverageGap = Extract<
  Response['route'],
  { status: 'unsupported' | 'no-reviewed-plans' }
>
export type SupplyAnswer = NonNullable<Visit['staticVisit']['choice']>

/** A missing result alone cannot tell the household whether its supply is covered. */
export function isSupplyFollowUp(route: Response['route']): route is SupplyPrompt | CoverageGap {
  return (
    route.status === 'choose-network' ||
    route.status === 'unsupported' ||
    route.status === 'no-reviewed-plans'
  )
}

/** Only the displayed distributor and the exact area the household confirmed can be submitted. */
export function supplyAnswer(
  { networks, confirmArea }: SupplyPrompt,
  selected: string | undefined,
  confirmed: boolean,
): SupplyAnswer | undefined {
  const distributor = networks.length === 1 ? networks[0] : selected
  if (!distributor || !networks.includes(distributor)) return
  if (!confirmArea) return distributor
  if (confirmed) return { distributor, confirmArea }
  return undefined
}
