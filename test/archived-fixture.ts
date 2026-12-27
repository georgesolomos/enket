// Worked regulatory revisions only. The supplementary AGL quote has no capture.
import { input, anytime, versions } from './home-fixture.ts'
import { aglStanding } from './agl-standing-fixture.ts'
import { dodo } from './dodo-fixture.ts'
import { flowVersions } from './flow-fixture.ts'
import { four4free } from './four4free-fixture.ts'
import { originVersions } from './origin-fixture.ts'
import { solarMax } from './solarmax-home-fixture.ts'
import { zerohero } from './zerohero-fixture.ts'

export const studyAt = '2026-12-26T05:17:18.132Z'

export function archivedInputs() {
  return [
    ...versions(),
    anytime(),
    ...flowVersions(),
    zerohero(),
    zerohero(true),
    four4free(),
    four4free(true),
    solarMax(),
    dodo(),
    dodo(true),
    aglStanding(),
    ...originVersions(),
  ].map(input)
}
