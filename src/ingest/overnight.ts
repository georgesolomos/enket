import type { Listing } from '../national/regions.ts'

// SM26 and EVM26, section 1.2, reviewed 1 January 2027.
// See audit/market/eligibility.md for the state terms and feed revisions.
// Smart metering and general residential supply still need checking.
const reviewed: [string, string, string, string[]][] = [
  [
    'COV1117607MRE3@EME',
    '279a615cde8f4df876698e6f627019f27d309daa788eed7ded0f98344296faf8',
    '2026-09-30T14:05:34.058Z',
    ['Ausgrid'],
  ],
  [
    'COV1117608MRE3@EME',
    'a4cfd4b3a14d9cceb3c029589035ed1307887c4ce462d19db9c49695704f6f97',
    '2026-09-30T14:05:27.036Z',
    ['Endeavour'],
  ],
  [
    'COV1117609MRE3@EME',
    'df9c83c0852ec23ef18a81f3bded47e2d4d310b065b9fdbfb3ba4dab9e955144',
    '2026-09-30T14:05:46.832Z',
    ['Essential Energy Far West', 'Essential Energy Standard', 'Essential Energy'],
  ],
  [
    'COV1117610MRE3@EME',
    '2915fc48433589362bad72fb34f85a1775d83f176936ce4522c6c56375026e38',
    '2026-09-30T14:05:27.676Z',
    ['Ausgrid'],
  ],
  [
    'COV1117611MRE3@EME',
    'ac09e268fcd1e5e3ce8c778bbfd4e1b6e57ef214d139655a3d780f3982f4a60d',
    '2026-09-30T14:05:28.580Z',
    ['Endeavour'],
  ],
  [
    'COV1117612MRE3@EME',
    'f3bc1088dba26cbebe18e090d9996aef8cae912051ddd6c0777073a0d52a5fd9',
    '2026-09-30T14:05:33.313Z',
    ['Essential Energy Far West', 'Essential Energy Standard', 'Essential Energy'],
  ],
  [
    'COV1117613MRE3@EME',
    '2439838a589a37935efaf9943bad7c9a83e18cf99fedde3da3e2fa1d37f2c047',
    '2026-09-30T14:05:28.192Z',
    ['Energex'],
  ],
  [
    'COV1117614MRE3@EME',
    'c915acf7871aa4121f7109dd98937eb8fe79cff790305be1d0b47c77e2d1fc7a',
    '2026-09-30T14:05:27.396Z',
    ['Energex'],
  ],
  [
    'COV1117615MRE3@EME',
    'a3c29fddb8f1275a931a76a7ade2b5305fed34650beb5b1fd539d32595f98158',
    '2026-09-30T14:08:00.190Z',
    ['SA Power Networks'],
  ],
  [
    'COV1117616MRE3@EME',
    '41a16e063a20cabbc80d9b6f413afa8376d1df9ecb839a18fcc50a7814273025',
    '2026-09-30T14:05:31.090Z',
    ['SA Power Networks'],
  ],
  [
    'COV803332MR@VEC',
    '2224e484201965795b5513803912b515a83093ccac95cd892ba60035cd5c093f',
    '2026-09-29T01:45:33Z',
    ['AusNet Services (electricity)'],
  ],
  [
    'COV803333MR@VEC',
    '9baebbf6b09ebe5da0ea505e75a9448b6c62ef2891386a37bb2123ef407c2c7b',
    '2026-09-29T01:45:33Z',
    ['Citipower'],
  ],
  [
    'COV803334MR@VEC',
    '7b59baa717a4965e4005b80038f1992e5b63a0d9ffe8e02f12e2428808b21a5e',
    '2026-09-29T01:45:33Z',
    ['Jemena'],
  ],
  [
    'COV803335MR@VEC',
    '298fa4f8101acd286957c65cce2c11d2467f144761dbd7510ae8c7a20c60b8ac',
    '2026-09-29T01:45:33Z',
    ['Powercor'],
  ],
  [
    'COV803336MR@VEC',
    '000762dde0e09e28c1ea75849924a9c1b1154061f4ad48de199c2e4842fef366',
    '2026-09-29T01:45:33Z',
    ['United Energy'],
  ],
  [
    'COV803337MR@VEC',
    'c5e7fbdff936c46eb4459eab1d176ce068f5309e65ac9994e627b389dcbb108b',
    '2026-09-29T01:45:33Z',
    ['AusNet Services (electricity)'],
  ],
  [
    'COV803338MR@VEC',
    '408969f66fe00a381bceaf0310bbaba2b41e74566adc61b06551893415c815c7',
    '2026-09-29T01:45:33Z',
    ['Citipower'],
  ],
  [
    'COV803339MR@VEC',
    '4883d168f36eecd374dd236d1554b3227cb50878e7f38f8da8ffca77952ef940',
    '2026-09-29T01:45:33Z',
    ['Jemena'],
  ],
  [
    'COV803340MR@VEC',
    '0dadcc1b5efa8cc374f7dfa1567a085ca5081a80eaa17ef9319aede39896bf3c',
    '2026-09-29T01:45:34Z',
    ['Powercor'],
  ],
  [
    'COV803341MR@VEC',
    'c39cec1338a911c886a220d3531e785664906485f8a085ee5f7bbdd9e8ca07eb',
    '2026-09-29T01:45:34Z',
    ['United Energy'],
  ],
]
/** Only the reviewed general market revisions price the EV-labelled
 * window for all imports. A new source or network needs another review. */
export function allUsage(offer: Listing, distributor: string, reviewedAt: string) {
  return (
    offer.offerType === 'MARKET' &&
    offer.endpoint === 'covau' &&
    !offer.controlledLoad &&
    Date.parse(reviewedAt) >= Date.parse('2027-01-01T05:35:33Z') &&
    reviewed.some(
      ([id, sha, updated, areas]) =>
        offer.planId === id &&
        offer.sha256 === sha &&
        offer.lastUpdated === updated &&
        areas.includes(distributor),
    )
  )
}
