# P11a · Adelaide release review

## Before migration

At `684a18c` a battery-only household could see a conditional 3.9 kWh June refill on a reviewed local noon tier. A familiar new ID could not supply that example through the release loader. [Daily tests](../../test/integration/offers/daily.test.ts) reject unknown general and controlled versions. A changed ID must never inherit an earlier entitlement.

The minified regional loader contained **82** distinct full plan IDs. The shared engine and parity harness had one more in scenario eligibility. Count full IDs only. The dated validator also contains the pattern suffix `SRE2@EME`.

| Source at baseline | Variable evidence | Rules to retain independently |
| --- | --- | --- |
| daily.ts, 45 IDs | Exact scope, bounds, class, meters, circuit blocks and dates, clock, season, excess, named band, primary load, conflict, fixed screen, access checks, daily versus averaged guidance and reviewed local time | Unique exact match, all-week noon shape, positive excess, hold conflicts and incomplete tiers, dated regulatory floor, local conversion and house-first allocation |
| access.ts, 11 IDs | Six adjusted reviews, eight sale reviews with three shared IDs, import model, EV and closed enrolment, product, dates and sale prices | Separate equipment from consent, reject incompatible products, reset periods and attempted fixed purchase prices |
| catalogue.ts, 26 IDs | Dodo 2, AGL Standing 1, Origin Battery Earner 3, Radian 2, EV Max 1, EASYEV 2, ENGIE timers 8, linked AGL and Origin 5, subscriptions 2. Revision-specific class, meter, circuit, SOHO, hours conflict, exemptions, rates and dates | Keep circuit exclusion, equal annual blocks, weekend and seasonal partitions, unsupported gaps, disputed rates and managed control holds |
| Other household terms | Quote identity and prices, Free 4, Anytime, SolarMax, FOUR4FREE and ZEROHERO terms, VPP participation, credits and incentives | Supported schedules, unit, order, discount, reward and tier models, checks by family. Quote has no archive revision. Keep 5000 and SAPN as the scope of the Adelaide model |
| eligibility.ts, one ID | Solar Savers inverter and government scheme wording in trace scenarios | Preserve exact scenario match. Household releases cannot authorise a scenario. Private offer and VPP interpretation stay outside the browser |

Ran the [regional benchmark](../../test/benchmarks/region.ts) on Node 26.15.1, Apple M1 Pro. The [bundle](../../test/helpers/bundle.ts) settings were also applied directly to src/home/regions.ts. The 257 focused daily, access, regional and ingestion cases passed. The existing [browser negatives](../../test/worker/parity.mjs) cover twelve invalid projections and four invalid requests.

Compared canonical inner results at 2026-12-29T00:00:00Z for each served postcode (first candidate), four ownership combinations, then each active archive key as current and starred with full-ID lookup for both systems. Include the test correction and supplementary quote. The 119-result JSON line including newline had SHA-256 `138071ba322423a97a7f20ff41415b37e79ec58a05dcbf36dcb039d070eb4f5a`. The benchmark separately omits quote and correction. All inputs are reduced fixtures.

## Acceptance at 1b51f21

**P11a passed for the local regional contract.** With 10 kW solar and 32 kWh usable, a household maximising earnings could change its annual pick after a supply revision even when the hours and export prices stay the same. The [synthetic exercise](../../test/worker/adelaide-refresh.mjs) starts with the quote ahead by $1.89. Cutting the archived-style daily charge by 20¢ saves another $80.30 over 365 days with the illustrative 10% uplift. The revised SolarMax example leads by $78.41. Its summer crossover moves from 10.29 to 11.71 kWh. Eligibility, usable solar and actual export rights still need confirmation. These changes exercise the engine and admit no real offer.

| [Criterion](../../ROADMAP.md#p11a-data-driven-regional-catalogues) | Evidence |
| --- | --- |
| Reviewed membership and geography can change without a rebuild | The [regional worker](../../test/worker/region-worker.mjs) and [loader](../../src/home/regions.ts) bundle without pilot tables, full plan IDs, trace eligibility or private adapters. A new endpoint can supply the supported noon shape. A new Flow EV reference keeps its equipment and enrolment restrictions. The [postcode exercise](../../test/worker/regional-refresh.mjs) changes routing with identical tariff bytes. |
| Add, revise, reject and withdraw offline | Seven Adelaide steps and five dated steps ran in the same offline Chromium worker. They cover the 3.9 kWh battery-only refill, revised annual choice, failed refresh with earlier age, stale filter edits, Sydney visit, return and removal. [Full sequence](../../test/plan-comparison.md#regional-household-mapping). |
| Preserve exact choices | Same-ID lookup can find the successor while the old reference reports `missing-revision`. A kept or starred version stays unavailable. Explicit export pairs stay held until reselected. The [quote test](../../test/integration/home/adelaide.test.ts) checks a new content key and a $73 change for 20¢ a day including GST. At 2250 the household must still choose between both distributors. |
| Independent validation and incompatible inputs | The [negative cases](../../test/integration/home/regions.test.ts) recompute both transport and catalogue hashes. The trusted expectation still rejects a plausible price, usage classification, business condition or limit change. Independent [term](../../src/home/terms.test.ts), [profile](../../src/home/adelaide.test.ts) and [lookup](../../src/home/daily.test.ts) rules reject unsupported combinations even before matching the commitment. [Manifest tests](../../src/home/regions.test.ts) reject earlier schemas and unknown rules. |
| Preserve pilot and household outcomes | Direct `home-39` retains its historical guards, including unknown noon revisions. The synthetic addition first failed in the old loader at `pilot.versions[0]`. All 119 [whole inner results](../../test/integration/home/region-results.mjs) now match the baseline byte for byte, including withheld reasons and ordering. The outer schema, file digests and manifest changed. The [four ownership cases](../../test/integration/home/regions.test.ts) also match the direct pilot. |
| Preserve independent studies and privacy | The [private replays](../../TESTING.md#private-replays) passed. Discovery, frozen study, expanded replay and historical join remain distinct. An extra local in-memory check used the 19 selected recurring inputs plus 73 additional study inputs, without corrections or quote. All four ownership results for those 92 captures matched the direct pilot. This checks transport and composition only. No raw data, journal, approval, household input or private report enters the release. |

### What remains in the worker

The [direct compatibility graph](../../ARCHITECTURE.md#remaining-worker-dependencies) includes the historical pins because its caller supplies only a catalogue and a request. The regional graph requires a trusted manifest and uses [separate release evidence](../../src/home/regional.md#adelaide-evidence). Old private adapters can remain exact to their historical revisions. For a new familiar record, independently check the listing, detail and public projection and use the explicit assembly path. The worker cannot reconcile private evidence, authenticate a replacement manifest or identify a missing neighbour. Changing the trusted commitment and supplying matching supported facts constitutes another release. The local rehearsal includes no live review or measured operator effort.

[Terms](../../src/home/terms.ts) accept reviewed prices and quantities where the existing arithmetic applies. The following limits are intentional.

- A family identifies a calculation and the [questions](../../src/home/access.ts) and [actions](../../src/home/actions.ts) that accompany it. Keep the 5000 SAPN model, relevant product endpoints, supported bands, units, eligibility combinations, export gaps, VPP treatments and controlled circuit shapes. A new tariff structure or new access model needs independent review and potentially code. A daily endpoint needs no name table in this graph.
- The shared noon hypothesis is specifically a 24 kWh class. Keep the [dated minimum](../../src/home/solar-sharer.ts) separate from verified higher daily quantities and billing averages. The Free 4 quantity is an example. The ENGIE comparison retains its conflicting 24 kWh timer shape. The zero import and missing export treatments remain distinct.
- Keep the supported 28-day ZEROHERO conflict and conservative hourly reward condition, Flow's [15 kWh balance examples](../../src/home/flow-sale.ts) and Origin's [10 kWh daily billing average](../../src/home/linked.ts). Different reset or balance assumptions change the meaning of these outputs. The only quote fingerprint retained is the immutable compatibility alias. A changed quote must have a new key.
- Staleness reports age. The worker cannot learn about a withdrawal while disconnected. The caller replaces a verified pair and keeps the previous pair after failure. Independent expiry and June–July rollover rehearsals belong to P11b. Publication trust, live coverage and national performance remain open.

### Local measurements

Same machine and fixtures as the baseline. The [benchmark](../../test/benchmarks/region.ts) discards five warmups and takes the lower median of 30 runs. Timings are local Node observations in milliseconds. Recalculation alternates 5 and 10 kW solar. The echo worker measures message round trips separately.

| Measurement | 684a18c | 1b51f21 |
| --- | ---: | ---: |
| Regional loader, raw / gzip bytes | 557,585 / 123,732 | 543,839 / 121,093 |
| Combined engine, raw / gzip bytes | 613,768 / 142,554 | 623,607 / 144,759 |
| Manifest bytes | 941 | 1,022 |
| SA file, raw / gzip bytes | 78,545 / 9,596 | 108,374 / 15,121 |
| SA result bytes | 364,255 | 364,255 |
| SA parse / open | 0.187 / 5.711 | 0.248 / 6.496 |
| SA edit / result round trip | 47.351 / 3.638 | 41.631 / 3.305 |
| Request round trip | 0.016 | 0.015 |
| Ausgrid open / edit | 0.232 / 1.496 | 0.195 / 1.334 |
| Energex open / edit | 0.109 / 0.581 | 0.081 / 0.552 |
| AusNet open / edit | 0.171 / 0.871 | 0.112 / 0.862 |

The regional loader saved 2,639 compressed bytes. SA evidence cost 5,525 more, a combined increase of 2,886 bytes before the manifest. The loader checks the projection once and copies it on edits. The combined engine grows because it also supports the frozen contract. The original combined parity harness was 628,828 bytes (149,063 gzip). The separate regional harness is 544,890 (121,483 gzip), and the direct and research harness is 632,801 (149,753 gzip). Harnesses perform different work. Timing variation and a single development machine preclude a browser performance claim.

### Checks

Node 26.15.1 passed `check` and coverage with 1,324 tests, 99.00% lines and 97.33% branches. Changed regional validation modules had full line coverage. Focused tests cover the high-risk eligibility, clock, tier, zero, digest and hold paths. Coverage does not prove source accuracy. The final readability report was clear after separating equipment from sale schedules and the fixed-price exception from class and clock validation.

Seed 47 passed 966 household and ingestion tests each in UTC, Adelaide, Brisbane, Melbourne and Sydney. [Chromium parity](../../test/worker/parity.mjs) included 169 direct household comparisons, 24 regional visits, 15 timers and the two refresh sequences. Phone and desktop prototype journeys and the separate credit experiment passed. Inspected both first-visit layouts. Two dated sample builds produced identical manifest and object digests, with manifest SHA-256 `bb859bced47aa2762a9e03134fe7ac7033c5e9e2fba00d30e96671bfa19c36b4`. The local sample command builds only the three dated files. Adelaide exercises stay in memory.
