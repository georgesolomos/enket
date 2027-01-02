import { canonical, hash } from './store.ts'
import type { Recurring } from '../national/terms.ts'

// Owner-approved 1 January 2027. OVO's pricing table links these SA
// base IDs and matches the import and supply charges. The feed's
// 2023–24 dates predate both revisions. See audit/market/ovo-ev.md.
// Each digest includes the full source geography and contract.
const reviewed = [
  {
    id: 'OVO723748MRE23@EME',
    updated: '2026-09-30T14:07:54.770Z',
    digest: 'ad2579967da93659102191e41264242beca3923cf5619e4f1ceb64535ddf9b7e',
  },
  {
    id: 'OVO723777MRE23@EME',
    updated: '2026-09-30T14:07:55.315Z',
    digest: '29bd235e27e32783d619859ceb88160aeef9b0b6f021233da79eb5283fbad720',
  },
]

// 2 January 2027 owner approval. Each digest binds the full source,
// revision, network, controlled circuit, main daily charge, and credit.
// See audit/market/ovo-ev.md for the independent pricing-table check.
const october = new Set([
  'f418e08ff4d4b13dba2e6e92488069a65af03f072fcfbad394f427f1458ae271', // OVO704442MRE26@EME
  '545259f7b419488ba4d7e1e2edb6be4c3e91f233e12135902e90531b3479c812', // OVO704444MRE26@EME
  'b92a6a6a670a981171887b0319c3b904bea290d9637fe26463aa13f4b231ad4c', // OVO704449MRE26@EME
  '6d0ed2508ad463b3623e3cee330c324c6d0ee00accb6187a0719c5647508efd5', // OVO704452MRE25@EME
  '9508bf0df24a4746283cbb3f93f2917e4751ee46569a5ef21a21b0994dca4a43', // OVO704453MRE25@EME
  '013b29da810b2cedd94729a7cd757108ee65921b68352752ba0c361ae7423257', // OVO704454MRE25@EME
  'c1383bb82698091b6d80c5f344861e0b7c8e1318ae2e0c0f0b2c219c5985b15f', // OVO704455MRE25@EME
  '3e449390c3efd7a865dd4c7d28931a43d4af1f492421da44b6997892541948b3', // OVO704456MRE25@EME
  'b124cfebe5aeb26045ff04fcba78a9280db81d24c8e481d9160a18524e86d3a8', // OVO704457MRE25@EME
  '958171689dae1b70d69d31a3d207e03cc7c006a0e2dc09d10af3baf2cf9dfb4e', // OVO704460MRE26@EME
  '21b747c229de77b373e1178caef20d81356caf026117ac279ca5abaa6a321e5c', // OVO704462MRE26@EME
  '7b7f7b87cfaca418957528c3f4a54d0d87ff05666ea06eca7cb47a6f5c747bf4', // OVO704466MRE26@EME
  'eb4d997b8581c5ce4aef1529a136a87c5904807cf040b43558a94f872ed08576', // OVO704467MRE26@EME
  '0175bb9bd3c19af3f5b21f8ae153758c8fbf3ea134c71450387656af945d9084', // OVO704468MRE26@EME
  '119722af12fb328e93a83fab4f87369abfc2153552564044c47a2e03d7059d71', // OVO704469MRE26@EME
  '3761ecacd03c83c91f7c2728bddb07ce0d22885945fed1c33f06d36dc384eba4', // OVO704473MRE26@EME
  '0470d84d2eb159e2175090787eaa97380b3f1159168fb1d5665911fc39caa074', // OVO704474MRE26@EME
  'd1af10574e066b5f2ecdbb84c319a3c3e41d7e5537a35f24c22da830271818f8', // OVO704475MRE26@EME
  'c02aed2c5077b30ba6c8aa94552293d8b69830ddb84cb5b13e4422273a1b6aa8', // OVO704476MRE26@EME
  'cfa4c970ae6f06e2fcbdda1ffea3ad0835a5cab83b9ca1111f43b9e03aa929fd', // OVO704477MRE25@EME
  '34674160cedf751c1dcde71b200f27083a46b027627ac0a943611eaa9c4c4cfd', // OVO704478MRE25@EME
  '4ea61dcea10e9f5cd283c94dd39469964a0bea6bbe8f08fa4cb80f7e0c7fbad2', // OVO704479MRE25@EME
  'ae96328936bb1b57b8a27468ec688a40972e37bb4d7be34751ef48a0eba2250e', // OVO704483MRE25@EME
  '45472ef039f4157d42a74f996f81958abb6c7027b6b7be52f1e67ee2203f09a1', // OVO704484MRE25@EME
  '21f9453f8ae002edb5cd8da0f51a1003c480146eb2d4cf00e4e6484b6c64a16b', // OVO704485MRE25@EME
  'f82d2370504d34a8a84b4ba658e45b18c2b4208e51edf61fb54f2c0b6e90f601', // OVO704492MRE24@EME
  'cf7ba4a2db6a5e92406406ae3e63367499007bb41281b35fb5af1d7f7d9ec8c6', // OVO704493MRE24@EME
  'c571a7a9a0a23e24d72484d69cf1887794b083f28ed0dcaa24252cacb9bae570', // OVO704494MRE24@EME
  'fb91a4f47eeb8ca14db9663060df5b3e35d2dd1ebdaab88279aa2a00f8ca594b', // OVO704495MRE24@EME
  '874a8287e6553a8262c9c66976123c9c4271364d44ba2be45f069cdbb8c37ef7', // OVO704496MRE24@EME
  '3dd33c5461eb262bff2e514165d493a742eb9e1109f2a23b84c9a1a1d258b9b8', // OVO704497MRE24@EME
  '38c5daf2cb3853ccfc9a75ec061fab960560be9e9413e11ac552ba9f6158f21b', // OVO704504MRE25@EME
  'b08932ddefc2df68f4c58a16aa3b151e4c765263bad2be728f94fb90108d9bf8', // OVO704505MRE25@EME
  '1d3a1f749582f5ae8d8e54e00faeda38445512608ea5396e6b89b1aa0c39cf3d', // OVO704506MRE25@EME
  '06925bd756f896b8a87dcc6aec73c182cb82d18101d97fc3dfe8533a20a1c833', // OVO704507MRE25@EME
  '4a5c981d06c60127c9d4ff20bdecdb791dce9530e3bbd1e1f71684c6a2b566ac', // OVO704508MRE25@EME
  '294459794d83ebe6626ce64c886081c00b6aab2a532d2134161554b3f76bbe46', // OVO704509MRE25@EME
  '660357836880a60f8a188bfa91076f0542cc025cfbf97a7353d5895460d031a4', // OVO704510MRE24@EME
  '03c7b5aa9fe978d447b2f76dbc467b17d50d9bd0ad7744b97302004e19845245', // OVO704511MRE24@EME
  '62ca756a56afc15b906be2c1cbad86c54f9648ced93c41949cf5fdec39b705ef', // OVO704512MRE24@EME
  'aeab3873d4500e6d7a2cccab0dfcf1368940d3b54da02354ac3c918c7504bb32', // OVO704516MRE25@EME
  'e3d725b1c4fd4702708033d4d57a140d9ecd90631f8fdc21f8d2d018cc0536d7', // OVO704517MRE25@EME
  'a744b0ec4e71a845384b8d572dc5c933666467f00157104d67708fdb420e9d6c', // OVO704518MRE25@EME
  '665fe50d83fab28795f221738dc8a2831b752542e01ef8548294265a289841eb', // OVO704519MRE25@EME
  'aba4c526e6b0cd9a09568229cbf56d9286d514a7972d66248a5de4db4f6d831d', // OVO723742MRE22@EME
  'f36dd800eb29aa89ccdb8e767c3b9b3c7f879c3384eaaf86b6b7123b19cee881', // OVO723747MRE23@EME
  '2581bdedad62a0b3dbc3bda213651bb181f8081833cdc4d02a2cd6fbd08e5b2d', // OVO723753MRE22@EME
  'dce43317f10859400cb53e8f89d10a0ca2c83b02960a3d4167f8c8abbb0a618e', // OVO723754MRE22@EME
  '018c3146d7dda3b50c8188ef4624b230a65ec12d8bd002bac9d31f1d8a93d83b', // OVO723762MRE22@EME
  'e8e9661c1e47d5c451fdbcdabf9495afe2ccc10aab9a9088837d8791537eb8ec', // OVO723765MRE22@EME
  '472ae9966f9dde774565a47a2f36f2e5753bb73d81396d63e5e229454431b319', // OVO723768MRE23@EME
  'efa25cc8f092309e24b2fb6cbcaa12336a1ae19038dafc923a245c3fba554205', // OVO723773MRE23@EME
  '1cafc164eb5961f3b9464b178513e444baba0a178cc098caf4cec398983ba0bd', // OVO723776MRE23@EME
  '9bc4f18ddb874400c97b3660e09dd68cd0a965cb7d3d6468d2ce6e46adbb9da6', // OVO723780MRE23@EME
  '6d8cd3b2b91c2ef724e77a80b7d7bcbae9c1f65939df72774260834676472cb6', // OVO723783MRE22@EME
  'cb6e7febbb5224c6c9ae226df92c8f8ff73aa181ef2a94222e9184e2c4d13caa', // OVO723786MRE23@EME
  'd06008c54b71fea0f920e111d151c61b8953937a510c178844469f980a9ed693', // OVO723790MRE23@EME
  '05faf05305e695cb20ca615e6ee4ca9f9bc7fbfe5dd986f1552ee36a97f749f0', // OVO723792MRE22@EME
  'b2ba6574471e34a32b8af4136ba6319fa4fce17001e5939c6bf3ebdd0e0c6471', // OVO723799MRE22@EME
  '246bd9402db78b7b5c7d3fd4777d29a40b1d2df2c143802ec108d2f06f073168', // OVO723810MRE22@EME
  'bb06c3ca186f68328b68381edd652e779d9b2109fcc5a7d96e20859c81672447', // OVO723814MRE23@EME
  '778ad86be2adda73a5ada5dc58a49d081e3162704de942770f960d20e8b970ba', // OVO932456MRE10@EME
  '6998b2cd768986b2659f12b6a782a95d5965f62c0976b65889c59da0e22b62e8', // OVO932457MRE10@EME
  '741b1c5a2274d00a624708eb778090d70659e02a9f3685df014255844bbed691', // OVO932458MRE10@EME
  '63e51ba2c17c8aa8a8d60fb8ba0a83bd316de16276950454fcc78e568fbbb2fd', // OVO932459MRE9@EME
  '2d1cd055a7ec7c6bcd0a096b4c10e4b651a70ae507ebdfb2b88eac637fb5d64d', // OVO932460MRE10@EME
  '43cd07240f06d70d0acf8a9f47c01094493aadb77f5134c642d98b7a500991c6', // OVO932461MRE9@EME
  '171038c988f327eb522b409a31ecc9c2af319e86043ee6aa18d3c0ff41260893', // OVO932463MRE9@EME
  '95f7928768870e6db258f74a0ab2ac53c96f1ffa9b873d1f5a423479899c8cc5', // OVO932465MRE10@EME
  '8454572ec509dc26ae56b5cb8d6bd2b3df05984bf77d12776005e5a323ebff39', // OVO932467MRE10@EME
])

function confirmed(row: Recurring, rate: string) {
  const pin = reviewed.find(({ id }) => id === row.planId)
  if (pin) {
    return row.distributor === 'SA Power Networks' &&
      !row.controlledLoad &&
      row.lastUpdated === pin.updated &&
      row.sha256 === pin.digest &&
      rate === '0.01' &&
      Date.parse(row.reviewedAt) >= Date.parse('2027-01-01T12:11:15Z')
      ? '1 Jan 2027'
      : null
  }
  if (!(Date.parse(row.reviewedAt) >= Date.parse('2027-01-02T04:13:00Z'))) return null
  const scope = [
    row.planId,
    row.sha256,
    row.lastUpdated,
    row.distributor,
    row.controlledLoad,
    row.supplyAUD,
    rate,
  ]
  return october.has(hash(canonical(scope))) ? '2 Jan 2027' : null
}

/** Apply the verified direct solar AUD/kWh for matching October 2026
 * market revisions. Keep source dates in the archive. No new eligibility,
 * government premium, or permission to export stored energy. */
export function applyOvoCredit(row: Recurring) {
  if (
    row.endpoint !== 'ovo-energy' ||
    row.offerType !== 'MARKET' ||
    row.effectiveFrom !== '2026-10-01T00:00:00.000Z' ||
    row.effectiveTo !== null
  )
    return
  const dates = row.creditDates
  const sell = row.schedule?.sell
  if (
    !dates ||
    dates === 'revision' ||
    dates.from !== '2023-07-01' ||
    dates.through !== '2024-06-30' ||
    !sell?.default ||
    sell.periods.length ||
    row.schedule?.stored ||
    row.sale
  )
    return
  const when = confirmed(row, sell.default)
  if (!when) return
  row.creditDates = 'revision'
  row.checks.push(
    `OVO confirmed ${Number(sell.default) * 100}¢/kWh for direct solar on ${when} despite older feed dates`,
  )
}
