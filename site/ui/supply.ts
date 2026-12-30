import type { Response, Visit } from '../../src/national/worker.ts'

export type SupplyPrompt = Extract<Response['route'], { status: 'choose-network' }>
export type SupplyAnswer = NonNullable<Visit['staticVisit']['choice']>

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
