import { canonical, hash } from './store.ts'
import type { Period } from '../national/schedule.ts'
import type { Recurring } from '../national/terms.ts'

// ENGIE Extra, 2 January 2027. One digest per exact revision and network,
// including the source bytes, dates, and circuit. See audit/market/subscriptions.md.
const reviewed = new Set([
  'b7d6204dbb2c187f503b783f57d2b57f3b14536ad3da424c8bf15f6c0fdbd8f5',
  'c4fc9f02bf07c9d6e01934fc35103ed5fcc5a64f226ce6d4398970af909121de',
  '471d97ca85c434c9b612d033829b5f04426bd65c073715d7ba81368ed31ff7c2',
  '2747393ac33f99ee3651e2faddb1210fc6cea27a1636c75ef2ade3618a1cc718',
  '9787ad734dfc97ee145d9e45af42bd3cba03371ecdd5c05d0b581532261ab3bb',
  '3cac3b03ef1201a51634d86c26f5a42e9db6be2ceef9123d214707ba3e1b40c2',
  '7eca3b1deb5bd2d624bb5a5810c000466e306915ad240c47cd47446578514c10',
  '713edae9bc83d56ec2a461d79a504e7f3a1c56ec42f0fd4663d4a3cf4141b018',
  '49a27d51700a93c192c274799d51ada481278113e15e9e72b96b0b1c5c99d033',
  'dc78031e5f1c61e1af9f5a396a7719e6cb230f1d9a1fb33404e4f2ddebbda95c',
  '66bba0121263660a4a036a6895d5c7e813dd4799890e13bd646bfa87588e50f4',
  'c2da7ec4149e2c9f79b9995c8d8d6dd0487befe8f45aa8db9aa62b188fa0c90b',
  'bbae2bc9d3e2f1e234368f0bcd7c5fdedcd6fe828c00737e31c87fd65d416141',
  '5b450dec3e307dd5f7610740cc1fc51b1af7f5048e7cf9c58f15670898fe719a',
  '3baeb312025a88d99c62dba4f0d2fca49ff5bc76a9478a515b34b6207fa9a7ef',
  'd2f02ce665a776fdf420acb0bce43b5eb48ccfe9c5cc556f575858366a6194d6',
  '5174ac6ce6d49ec11bac67068cdec6f6fc4d52fe1779e4dabd254a3c70689103',
  '6f396fa1a5b25677748c9f7228cbdb4d98d66c98dfddf985a0bc14df0b568458',
  '4455ab520f696e8adbf81f01707bf8dd9cab5eb8e41c97c11adb486458ef0496',
  'e826584d4a34ce6768a4a265704cbdeff54f24c2165dab2af8156e13775ecd23',
  'e622f666684d870d951009c826992931543e188649acfe3de5b701cdc52e7190',
  '3db247d8307d4abcc6342c2315a431385b9133290c7980cb3defb562c962156b',
  '2d1a3c7b7bc8e7403ca0a2338478cfaf8933a505e6f94c2c801cfb4820c972f9',
  'ddadfb521a864db650f5cf14f806e2a401059c13b63ec05d2784c9ce467e566c',
  '7265a8531752a915c6483a9296c0f8f3fc8ac093cc8afe2b39e41d603f3843f7',
  'd82f923d4657e47fb5123f69b31f3a9cd924b1793ea6b379b7d6fdabeb52228e',
  '2924b246bc3f75434d96108dd9fb7632573854491c6e6a5adb71d06847c8d76d',
  'fcb06f68608324c938f96b967faf78f75cf95b637a92d7f24e5d69ea3616cc60',
  'a13e68d5ac26c1854320508785302cfcefccf09e2b11152f910ce3bcae854d87',
  '3df048bebd36e09b69243a8a913d4809a4b2ecc6eccbd252627c23652d2fcfe6',
  'cff9454982222c49758325dbdd89d471a05b686e03ea4b42b177aa184ed5cf83',
  '7a4af2fe502b0d5496bf0a59cf7b68cd1be3823fb45dc000511320fd577e00d4',
  '86e1e527c44fb528d1c48a505b36e9e90abb04316ad6cfc25a5056bf208a3d77',
  'd03f2574f8ee6a9e0e46cf1fe89736a1fe6f997077f3c0fee0db8b55fa6db1dd',
  '68b3c5fe3cc577aaa6c67d810b8dbff3b1109e46c94befff3fa3cc467f841492',
  'eef836b05baec56f5a67586b72291b4476efc186a0cc89f3e337f7e5891829b6',
  '57421df6f76a23a02b1a45c8b3b3f251f9a7809588db3ea3ae5fdc448b85f6fe',
  '77e43023255f5d2f054071deaa1268f18479ab824c55784b3ffb4fa37cae6a48',
  '52faa25f3590d633761b7764f6f4c3139521afd23cc83cc2f0d0bac9894dc6fc',
  'dfadc6c2ae9d1f31b6b9b7d89102a69741bc0a1ac1c661ada2af9aae207000aa',
  'a246776298d4c90551807c4ae3d80e0b9614b9399eee86926b1d54c6d746002f',
  '27d4e89d0180c576436f3f52ea9f91d45fd1aa5824bf4ebd45aa05684464cc3a',
  'e08837793ca8584441986f7f2b7575b25bc853f717669e5269bf0088db7bd0fb',
  '498aa75d7ebdaebc7bb7960072b4791f7fa35b37016e62674c5203505ffa0925',
  'a2df5bdde55fa3da32379c123baaefc13b6439103f4ecdf08cff22dfc7af0790',
  'eed1078485da6b9e5aa633e706e28124923d8e857eba08dc6452ec3966056c3d',
  'dd1d2c297c7b6326d7df2d85bb7ec1aa169df358949cb9a74b775d78c229561c',
  '5128cc8a981a4e2ccaf3d47294ac9034cdbcc9ed3eac2904048c0e9ef737139e',
  '7898f3b035618a693805854e0538d33098b448a764024e5cbdc5946edb4bd2ba',
  '9490a46ca454461238c7d9b06d54787d7deb6b85db9a28530f0effd3a4728304',
  '5d7ebd19d3785b133b890b45a2975d7341bb537558b0ad74a297b9df1b438995',
  '0d3e2f35a8d99a827b1eece5244850b55686a3169a720ef17c649140f3e57b45',
  'f9c712a47f915cc62eb975c044afbf6ba7a2e2c68508faaabf155838e8065f5c',
  '10de5f4f8eaad34ad729ace1477ec0136e4ac766b0a99779fff6169b435ad63f',
  'bdf6af8ecad3923f387a34a78b8c47b195065ccfda3a41337effaffb6c734e11',
])

function confirmed(row: Recurring) {
  if (!(Date.parse(row.reviewedAt) >= Date.parse('2027-01-02T00:00:00Z'))) return false
  const scope = [
    row.endpoint,
    row.planId,
    row.sha256,
    row.lastUpdated,
    row.distributor,
    row.offerType,
    row.effectiveFrom,
    row.effectiveTo,
    row.controlledLoad,
  ]
  return reviewed.has(hash(canonical(scope)))
}

function paidBand({ price, allowance }: Period) {
  if (Number(price)) return true
  if (!allowance || allowance === 'uncapped') return false
  return Number(allowance.excess) > 0 || Number(allowance.second?.tail) > 0
}

/** Remove all-zero general rates from charging and free-hour comparisons.
 * Keep the raw schedule in the processing report. Only reviewed subscriptions
 * establish control, a monthly allowance, or a weekly fee. */
export function holdSubscription(row: Recurring) {
  const schedule = row.schedule
  if (!schedule || !row.automatic) return
  const buy = schedule.buy
  if (Number(buy.default) || buy.periods.some(paidBand)) return
  if (buy.default === null && !buy.periods.some((p) => p.price !== null)) return

  schedule.buy = { default: null, periods: [] }
  row.checks = row.checks.filter(
    (check) =>
      ![
        'confirm daily allowance and battery access',
        'confirm free allowance and excess rate',
      ].includes(check),
  )
  if (!confirmed(row)) {
    row.automatic.holds.push('confirm subscription allowance and battery control')
    return
  }

  row.vpp = 'required'
  row.retailerControl = 'required'
  row.automatic.holds.push('monthly-allowance-and-retailer-control')
  addChecks(row)
}

function addChecks(row: Recurring) {
  const sa = row.distributor === 'SA Power Networks'
  // Clause 2 in the PDF conflicts with the feed. The HTML omits this exclusion.
  if (row.controlledLoad) {
    row.enrolment = 'disputed'
    row.checks.push(
      'ENGIE’s PDF excludes controlled load, but its online terms omit that exclusion. Confirm eligibility before switching.',
    )
  }
  row.checks.push(
    sa
      ? 'Extra is advertised at $30 a week in SA. Confirm the fee and whether it replaces the listed daily charge.'
      : 'Extra is advertised at $23 a week in NSW. Confirm the fee and whether it replaces the listed daily charge.',
    'Check availability and homeowner eligibility. Life support and membership of another VPP rule out this plan.',
    sa
      ? 'Check monthly limits of 150 kWh in summer, 400 in autumn, 654 in winter, and 130 in spring.'
      : 'Check monthly limits of 200 kWh in summer, 475 in autumn, 484 in winter, and 175 in spring.',
    'ENGIE controls charging and exports. Grid charging counts towards the limit. Unused allowance expires on the anniversary.',
    'Check your balance and any excess cost. Going more than 20% over can trigger a reminder. Three reminders could mean a plan change.',
    'Confirm inverter size, battery compatibility, backup reserve, and permission to export at full power (at least 5 kW).',
  )
}
