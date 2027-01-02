# Historical regional files and replay

Use this guide for `regional-5`. The [national worker](../national/README.md)
uses `regional-8`. A historical file can reproduce what a household saw
on a specific supply. It cannot establish present access.

For an old comparison, check the route and
[worker update](#static-updates-in-a-worker)
before inspecting the [strategy](#national-strategy-examples) or
[regulatory period](#regulatory-rollover). For a rebuild, use the
[sample procedure](#build-the-local-sample) and check the
[Adelaide commitment](#adelaide-evidence) independently.

## Static regional sample

The
[household mapping](../../test/historical-comparisons.md#regional-household-mapping)
covers four networks. The [portable release](../../test/fixtures/regions.ts)
exercises the P11a local contract. Only the clock, postcode, and ownership are
required for a first comparison on a unique network. Supply the decision
instant from the application. Run the following in a secure worker with a
trusted application manifest and cached UTF-8 JSON text.

```ts
const route = resolveRegion(manifest, input.home.postcode, chosenDistributor)
if (route.status === 'available') {
  const compare = await openRegion(manifest, localFiles.get(route.sha256))
  const result = compare(input, chosenDistributor)
}
```

Resolve again after changes. An absent postcode yields `unsupported`. For
`choose-network` show all exact candidates and ask the household to check the
distributor on its bill. Clear an incompatible choice on `network-mismatch`.
For `no-reviewed-plans` the network is listed but the sample has no file.
Neither status means zero available tariffs.

See [national gaps](../../audit/discovery/national.md). Never send the inputs
or consult a retailer. Use only the opaque digest to request a regional file if
needed. Create the replacement comparison function before retiring an earlier
one. A failed open must leave the last good comparison available with its own
dates.

- **Manifest** · Require `regional-5` and `strategies-1+timers-2+adelaide-39`,
  generation and later review instants, unique four-digit postcodes, nonempty
  distinct candidate networks, and unique distributor and SHA-256 descriptors. A
  trusted mapping may change independently of the files. Check all seven sample
  candidate sets against [discovery](../../audit/discovery/regional.mjs). The
  worker can detect an unreachable file or scope. Only the review can establish
  that a neighbour such as Endeavour is present. See
  [release authority](../../DECISIONS.md#regional-sample-compatibility).
- **Files** · Match schema, rules, generation, distributor, and UTF-8 text
  digest. Reject earlier schemas in either position and keep the previous
  compatible pair. SA carries the Adelaide projection in `pilot` with matching
  observation and recomputed catalogue ID. See
  [Adelaide evidence](#adelaide-evidence). Dated files contain nonempty
  `reviews` with [strict facts](regional-review.ts) and postcode keys. Each key
  binds endpoint, full ID, update, distributor, postcode, and original source
  digest. One revision carries all its scopes. Reject competing source bytes
  for that revision. Removing a scope withdraws that exact example. Removing
  the last review withdraws the file while preserving network choices.
- **Dates** · Check the update against observation and the UTC review day.
  Observation and the review day must be no later than generation. Evaluate the
  inclusive effective start and exclusive end separately. Require a complete,
  nonoverlapping season calendar. Never extend an entitlement because a file is
  fresh.
- **Result** · Always partial coverage. Show observation and generation dates.
  Use `sources[key]` for each exact capture’s time, elapsed milliseconds, and
  known collection failure. A newer neighbour cannot reset an older
  observation. The network observation bounds all its source times. Supply
  explicit `observations` for all keys in mixed runs, including quotes.
  Omitting the map asserts that all captures share their file’s observation and
  none failed. The historical manifest retains `reviewAfter` as metadata. A
  decision before the observation sets `beforeObservation` and
  `freshness.stale`. Neither changes effective dates. Sample dates exercise
  behaviour only. Reuse the closure for offline edits. A different network
  requires its own file.
- **Comparison** · The inner SA result uses the pilot response shape. For
  `comparison.coverage === 'dated'` inspect `versions` even with an empty
  recurring shortlist. Check `emptyReason`, exact reference, checks,
  permissions, city, and source facts. January and June show the
  [reviewed choices](../../audit/discovery/regional.md). Display `listedLocal`
  separately from the applicable window. For `indicative` show the conditional
  house and refill quantities, plus the shorter timer starting at noon. For
  `physical-only` the conflicting price leaves the split null. Keep the
  advertised incentive separate from the listed price. A
  `listedExportUnitPrice` with null `exportAUDPerKWh` lacks a supported unit.
  For dated credits show `exportDates`. Neither field grants sale rights. For
  `held` explain the reason. Never add a dated comparison to annual picks.
  Retention and filter results apply only to recurring suggestions.

### Static updates in a worker

Use [createStaticCatalogue](snapshot.ts) in a secure same-origin worker served
over HTTPS. Keep the instance inside the worker. The
[manual path](../../audit/regional/publication.md#manual-release-procedure)
owns the pointer. Its hosting origin must be trusted. No arbitrary endpoint or
manifest from household input.

```ts
const catalogue = createStaticCatalogue()
const route = await catalogue.refresh(input.home.postcode, choice)
const { sequence, snapshot, attribution, coverage, freshness, result } = catalogue.compare(input, choice)
```

Start without a distributor. Pass the same confirmed choice to both calls,
including exact town wording where required. Use the
[shared refresh and fallback rules](../national/README.md#what-happens-if-an-update-stalls).
Here the caller invokes `compare` directly after a rejection. Keep the original
dates and sequence on fallback, preserve source dates on rollback, and show a
withdrawn pin or star as unavailable. See the
[browser exercise](../../test/worker/static-refresh.mjs).

### National strategy examples

Run `await buildRegionalRelease(nationalSample)` with the
[builder](../ingest/regional-release.ts) and
[local inputs](../ingest/national-sample.ts). This produces three dated and
twelve strategy files in memory. The
[private replay](../../audit/discovery/nationwide.mjs) adds Adelaide with 90
real source bindings. Keep this distinct from the smaller portable regression
exercise below. No test approval or quote enters this national comparison. See
the [evidence and worked prices](../../audit/regional/tariffs.md).

Use `resolveRegion` first. At 2250 ask about Ausgrid or Endeavour. At 2537
check the actual Essential service label. Only Standard has a comparison. When
`choose-network` includes `confirmArea`, show that condition even for one
candidate. At 6725 require confirmation of Broome town supply before passing
Horizon Power as the choice. Outside the verified area show unsupported. Never
silently select the first network.

For `comparison.coverage === 'strategy'`, read each version's checks,
eligibility, timing, and `day`. The example stays visible past an internal
review reminder. A query before review cannot use future evidence. An expired
offer leaves current choices. The
[maintenance policy](../../DECISIONS.md#catalogue-maintenance) preserves the
source dates.

The [example](strategy-day.ts) holds residual usage fixed. Local hours
partition the day at 09:00, 15:00, and 21:00. The three bands are comparison
intervals even on flat tariffs. Display separate options for moving appliances,
grid charging, and using additional spare solar. A null action means the home
cannot run the full example under its settings.

A null amount means the relevant price is unsupported. No exports are valued.
Use `priceBasis` before showing indicative daily purchases. Never turn these
into seasonal costs, annual savings, permission, or a switching recommendation.

### Regulatory rollover

For a current standing timer, read `regulation[key]` separately from the
historical `datedExamples`. The [worker](rollover.ts) checks the local decision
date, the whole effective day, and the exact standing review. Missing entries
offer no regulated entitlement. A held entry supplies a reason and null window.
A conditional window supplies shared kWh and local hours. Confirm eligibility,
remaining allowance, battery permission, and any excess price independently.

After June 2027, `historicalExamples` marks the earlier period. An open-ended
offer alone cannot renew it. The
[controlled rehearsal](../../test/worker/regional-refresh.mjs) supplies a synthetic
`successors` entry for one exact key. This shape supports only the July 2027 to
June 2028 period, the matching instrument, the same local hours, and an
explicitly reviewed daily quantity of at least 24 kWh.

It requires a complete first day, a recorded review, and coverage by the
regulatory period. Other structures need review before support. The local
sample has no successor. The exercise establishes no real benefit.

### Build the local sample

Run `mise exec -- node audit/discovery/build-regions.mjs` from the root. The
[reviewed sample](../ingest/regional-reviews.ts) uses fixed exercise dates. The
[builder](../ingest/regional-release.ts) validates all files with the consumer
and writes immutable `objects/<sha256>` under `.enket/p11a/sample/` before
replacing `manifest.json`.

Repeating the same inputs reuses verified bytes. The command builds only the
three dated files. It never reads a household request, the journal, test
approvals, or a private capture. It cannot certify the source. Run the
[private checks](../../TESTING.md#private-replays) before accepting changed
evidence.

For the four-network exercise, `await sampleRelease(pilot)` passes the existing
Adelaide projection to the same builder in memory. Keep corrections and the
separate quote explicit in tests. For an addition within a supported shape,
review the exact listing and detail, retain the original digest and add its
projection with each authorised postcode key. Review geography separately. A
code change is still needed for a new calculation or unsupported source shape.

### Adelaide evidence

Supply the [builder](../ingest/regional-release.ts) with the exact ordered
Adelaide projection, one original detail SHA-256 per version in `sources`, and
one [daily profile](adelaide.ts) per `daily-24kWh` version in `daily`. Exclude
the supplementary quote from both arrays. Each archive key must equal SHA-256
of canonical JSON for `[scope, sourceDigest]` including endpoint, full ID,
update, distributor, and postcode. Keep source bytes and private decisions
outside these inputs.

Supply `termsSha256` independently from the reviewed expectation. It is SHA-256
of canonical JSON for `[catalogueId, daily]`, where `catalogueId` hashes the
ordered catalogue excluding that field. With bounded credit reviews use
`[catalogueId, daily, creditReviews]` instead. With SA successors use
`[catalogueId, daily, creditReviews, successors]`, including an empty credit
array if needed.

Freeze the expectation after source reconciliation. Never refresh it
automatically from an incoming file. It binds even a withheld rate and all
checks. The builder copies this commitment to the trusted manifest and
separately hashes the UTF-8 transport bytes. The [consumer](adelaide.ts) checks
both, source keys and chronology, then reconciles exact daily evidence with the
household facts. Replacing both trust inputs can assert a different review. See
[compatibility](../../DECISIONS.md#adelaide-compatibility).

The [synthetic addition](../../test/integration/home/adelaide.test.ts)
preserves the general circuit and a 24 kWh conditional shared tier. Unknown
noon revisions still fail the [direct pilot](compare.ts), which uses
[frozen daily reviews](pilot-daily.ts). Both paths share the
[household comparison](household.ts).

The [private preview](../ingest/managed.ts) supplies `releaseEvidence` for
inspection. After reconciliation, include the exact `sources`, `observations`,
and `creditReviews` alongside the reviewed catalogue. Each correction needs one
key, inclusive start, exclusive end, and uncorrected credit. Known revocation or
replacement can shorten the period.

A later release must carry any replacement. The [resolver](validity.ts)
restores the listing before filtering, pricing, and selection outside that
period. Annual estimates assume current terms continue. A review deadline does
not establish a contractual end. `catalogueId` identifies the input projection.
Keep file digest and decision time with the result. Replaying the inner pilot
alone loses these bounds.

Use `assembleAdelaide(observedAt, rows, quote)` for familiar additions,
revisions, and withdrawals. Supply a fresh ordered array of
`{ version, sourceSha256, daily? }` after checking the exact public projection.
Omit withdrawn rows. Change the full key on a new scope or source.

The returned object plus the separately reviewed `termsSha256` can be spread
into the [regional builder](../ingest/regional-release.ts). Omit all SA inputs
after withdrawing the last item. The `pilot` field retains the original
catalogue shape and content identity for comparisons. Its extended membership
is valid only inside the new envelope. Do not feed it to the direct pilot.

The [shared schemas](terms.ts) describe supported combinations. The original
full Battery Rewards quote keeps its existing alias. For a revised or
incomplete supplementary quote use SHA-256 of canonical JSON for its public
terms excluding `key`. There is no source array entry or invented regulatory
ID. [Worked revision](../../test/integration/home/adelaide.test.ts) · another
20¢ a day including GST adds $73 over 365 days. A saved original quote becomes
unavailable.

A daily endpoint may be new. Supply an exact review even for familiar hours.
The [daily checks](daily.ts) match the full revision before checking meters,
dates, circuit count, charge window, and excess. The
[regional evidence schema](adelaide.ts) separates standing terms from market
hypotheses, requires an explicit local clock review for fixed AEST, and confines
the Type 0 pricing exception to the supported Amber shape.

Preserve conflicts even when an incentive disappears. The
[frozen pilot](catalogue.ts) additionally checks its historic endpoint list.

Only use reviewed values within the [supported shapes](terms.ts). For example,
a revised allowance can replace the Radian quantity but cannot change the
weekend schedule. A larger verified Dodo daily quantity survives the regulated
minimum. A controlled Dodo circuit cannot acquire an inline general allowance.
Changed annual blocks still require identical prices before using one flat
rate. Keep the original evidence privately and check example results before
accepting the commitment.

### Historical format changes

**Superseded regional formats.** Only matching loaders and files can work together. Reject mixed generations and incompatible replacements. Keep the last compatible pair and its own age on failure.

| Change | Why the previous approach fell short | Replacement and cost |
| --- | --- | --- |
| P9 embedded tables → `regional-2` | At `77b5572` even a synthetic new standing revision failed `reviewedKeys` after rebinding its digest. Each addition needed a new worker. | Move completeness checks to [release review](../../audit/discovery/regional.md) with `timers-1+adelaide-39`. Keep [loader checks](regions.test.ts) for the data boundary. |
| P11a → `regional-3` | Adelaide needed source bindings and daily reviews. | Bind reviewed terms including holds separately from transport bytes. [Review both inputs](#adelaide-evidence) and preserve the inner result. |
| P11b → `regional-4` | A file date hid older details and could outlive a correction. | Store per-key observations, credit bounds, and fallbacks with `timers-2` and unchanged `adelaide-39`. Extra bytes let [offline edits](../../test/integration/ingest/managed.test.ts) warn on age, enforce cutoff and retain a pin until removal. |
| P11c → `regional-5` | [Broome and Darwin](../../audit/regional/tariffs.md#household-choices) needed town confirmation and manual schedules. | A new loader supports [small timing comparisons](#national-strategy-examples) under their own evidence and deadlines. Missing units permit energy differences only. Annual coverage stayed unchanged. |

### Historical allowance boundaries

The regional terms admit smaller daily tiers than the frozen pilot. With four
identical 1 kWh heating hours and no battery, a 3 kWh FOUR4FREE tier leaves 1
kWh at the verified excess rate. At 17¢ this adds $0.187 including uplift. For
ZEROHERO, only the three hours from noon enter that split, and only under the
daily hypothesis. A 2 kWh tier leaves 1 kWh.

Without its excess price the hold is `unknown-excess`. Without the daily tier
it is `daily-tier-unconfirmed`. [SolarMax](solarmax.test.ts) prices the
uncovered quantity on the selected clock. These are boundary examples, not
revised retailer evidence.

The [Dodo adapter](../ingest/dodo.ts) supplies 24 kWh or null. The controlled
circuit already holds a whole-home year. A smaller
[regional tier](../../test/integration/home/regions.test.ts) can depend on the
regulatory uplift after June. Hold that year as `solar-sharer-end` when a later
sample uses more than the listed tier.

Keep the seasonal examples on the decision date. Both reviewed circuit keys now
appear separately in [regulation](rollover.ts). A reviewed successor updates
only that dated timer, never the recurring prices or the other circuit.

A [partial export curve](crossover.ts) preserves priced points through the last
supported tier with `active: null` when the selected sale would need an unknown
tail. It supplies no price at that sale. A zero cap permits zero free charging
on direct calculation. The frozen adjusted-offer schema still requires positive
reviewed quantities or null.
