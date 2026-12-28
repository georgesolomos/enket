# SA Power Networks coverage on 26 December 2026

**Both Dodo Solar Sharer versions give an indicative $2.26 winter day for general use.** In the [Balanced example](../../src/home/README.md#dodo-solar-sharer), a 6 kW connection can draw at most 18 kWh in the free period. The [verified minimum](#worked-dodo-solar-sharer-revisions) covers that even where the listing omits a volume. The separate controlled-load circuit still needs its own consumption estimate. Both versions give $1.41 on the sunny day.

## Reproduce the study

Run from the repository root. The [tests](../../test/integration/audit/study.test.ts) and [Chromium worker check](../../test/browser.mjs) use portable fixtures. The [offline replay](study.mjs) requires the original private `.enket/p8a3/capture.json` and its object store. Keep detailed JSON local.

```sh
mise exec -- node --test "test/integration/audit/*.test.ts" "src/home/*.test.ts" test/integration/home/dodo.test.ts test/integration/home/flow.test.ts
mise exec -- npm run test:browser
mise exec -- node audit/sapn/study.mjs
mise exec -- node audit/sapn/study.mjs --json
mise exec -- node audit/sapn/study.mjs --dated
```

The [loader](study.ts) checks the pinned manifest digest and reads only the accepted list pages and their SA Power Networks residential electricity details. It verifies object hashes and reconciles each detail with its listing. Rejected pagination attempts stay outside the sample. The original [private verification and report commands](../../TESTING.md#private-replays) provide an independent check.

Count once per endpoint and full plan ID. All **681** details included postcode 5000 and SA Power Networks with no postcode exclusion. At the collection start, `2026-12-26T05:17:18.132Z`, **57** had ended, including eight with windows. The [date check](study.ts) includes the start, excludes the end and accepts an absent end. Missing starts, malformed dates and reversed intervals stay outside the in-date count. The JSON accounts for each omitted record.

| Evidence | All details | Within listed dates |
| --- | ---: | ---: |
| Records | 681 | 624 |
| Timed zero import tier | 84 | 76 |
| Timed export | 27 | 27 |
| Both | 13 | 13 |
| Either | 98 | 90 |

Of 345 in-date time-of-use records, 86 have a window. The remaining four window records are Flow Power single-rate versions with timed exports. A single import price can still leave a reason to shift sales. A timed export can pay zero. A zero import tier can be capped or conditional. These historical figures measure recognised features before any household screen. They say nothing about current availability.

### Collection and filter observations

The original collection covered 76 directory endpoints and returned SAPN details from 27 brands, including 39 details normally deferred by collector selection v2. Origin and Red Energy repeated IDs across pages of 1,000. Retrying with 950 reconciled counts and unique IDs. Keep rejected attempts outside replay. All 71 Adelaide discovery hashes matched. Of the postcodes seen, 332 shared the full set and 5960 omitted 92 ENGIE records. The pilot remains scoped to 5000.

Across the 624 in date, 141 of 283 titles repeated within endpoint, brand and offer type. Even with Type 4 listed and no controlled load, 84 of 90 repeated titles spanned single-rate and time-of-use models. There were 285 records with controlled load, 330 with explicit eligibility, 74 with guaranteed discounts and 51 with conditional discounts. Of 345 time-of-use records, 37 had guaranteed and 32 had conditional discounts. Among the 86 with windows, ten had conditional discounts and none had guaranteed discounts, SENIOR_CARD or LOYALTY_MEMBER. OTHER can still carry membership restrictions such as AGL Velocity.

These are original collection observations. The window count misses Ezi Peak's conditional VPP dispatch because wholesale wording suppresses the export bands. Keep Momentum's two tiny positive prices distinct from zero. The [national study](../discovery/national.md) measures a different population.

## Additional dated coverage

**Expanded selection.** The original study resumes at [What could a home compare?](#what-could-a-home-compare). Later household additions are identified separately from the frozen results.

Run `--dated` to measure the [dated and managed selections](../../test/fixtures/archived.ts) separately from the frozen results below. It uses only the pinned SA archive. The [driver](study.mjs) checks that every selected revision is in the 90, outside the recurring set and present in the household result. It compares the dated outcomes, availability, checks, meters, circuits, controlled-load block counts and charging windows with portable fixtures. Capture keys and unrelated prices differ.

See the [checkpoint](../../PROGRESS.md#current-implementation) for current totals. Count recurring and dated results as household examples. [FREELUNCH](../p9-classification.md#freelunch-hours-review) and the [ENGIE SRE2 pair](#engie-sre2-hours-review) contribute physical examples with the free split held. [Managed subscriptions](../p9-classification.md#managed-subscription-review) count as explained outcomes outside the examples. None of these additions establishes a seasonal or annual amount, a confirmed permission or a priced bill.

Count the [nine exact discovery matches](coverage.md#nine-exact-matches-to-the-26-december-study) once each, then Lumo SR, SRCL and TUCL, FREELUNCH, the general-only GloBird, Alinta and Powershop revisions, the [1st Energy pair](#1st-energy-standing-pair), the [five AGL and OVO revisions](#reviewed-agl-and-ovo-allowances), [Origin Standing](#origin-standing-excess-rate), [Amber](#amber-fixed-offer-in-the-household-comparison), the two ENGIE timer revisions and [CovaU controlled load](#covau-standing-clock). Also include both standing pairs from [Diamond](#diamond-standing-pair) and [EnergyAustralia](#energyaustralia-standing-pair), plus [four Red Energy references](#red-energy-standing-references), the [Sumo pair](#sumo-standing-clock), the [Tango pair](#tango-standing-access-and-clock) and [Flow Standing](#flow-power-standing-offer). The [market batch](#market-noon-offers) adds six agreed tiers and three more FREELUNCH conflicts. [EASYEV](#easyev-sale-timing) adds both circuits to the sale comparison. [AGL and Origin](#linked-sale-reviews) add five independent sales, four with conditional refills. [Six more ENGIE revisions](#engie-home-business-and-meter-variants) complete the eight timers. [Eight Flow sale comparisons](#flow-sale-reviews) complete the 90 window references. The driver compares the expanded dated and managed results on all four first visits and reconciles the IDs with the recurring window set. SR adds an exact reference. SRCL, TUCL and the three general-only additions each give a circuit choice without changing the general-use timer or refill. The [paired tests](../../test/integration/home/daily.test.ts) cover both input orders, swapped circuits and GloBird’s exclusive expiry.

### EASYEV sale timing

**Sell at 4 pm if the kWh is already spare.** [Both market revisions](#evidence-for-the-nine-revisions) list 2¢/kWh from 16:00 through 22:59 every day, Adelaide local time. On 12 January and 12 June 2027, 1 kWh directly earns 2¢ and 0.9025 kWh at 20:30 earns 1.805¢. This [household example](../../src/home/README.md#globird-easyev) needs no price before 16:00. Keep the 960 missing minutes separate from the listed 23:00–23:59 zero. Both P1Y bands omit dates and volumes. Assume the listed rate for this sale within the revision. The [noon sensitivity](#when-to-sell-spare-solar) remains audit-only.

**Checked 28 December 2026** · The [Energy Made Easy feed](https://www.aer.gov.au/energy-product-reference-data) GloBird v1 listing page and both v3 details matched the 26 December capture byte for byte. Both listings and details cover postcode 5000, SA Power Networks, residential market electricity from 30 November 2026 at 00:00 UTC with no listed end. Both list variable rates and Type 4 only.

| Exact ID | Updated UTC, 29 November 2026 | Circuit |
| --- | --- | --- |
| [GLO1221660MRE1@EME](https://www.energymadeeasy.gov.au/plan?id=GLO1221660MRE1&postcode=5000) | 14:05:28.705 | Time of use |
| [GLO1221661MRE1@EME](https://www.energymadeeasy.gov.au/plan?id=GLO1221661MRE1&postcode=5000) | 14:05:28.708 | Time of use plus one separate P1M single rate at $0.26/kWh |

[GloBird](https://www.globirdenergy.com.au/energy-saver/easy-ev/) requires residential access and ownership or regular use of an EV. Both EME contracts require an eligible smart meter and EV charging at the property in `terms`, with no eligibility array. Check both, any fees and export permissions. The listed 8¢ import incentive excludes controlled load. It gives no export price, allowance or battery access.

**Upkeep** · About 40 seconds for source review and roughly 2½ minutes for implementation and verification, excluding handover and commit. Reused the [two private detail reviews](surplus.ts), [sale arithmetic](../../src/home/surplus.ts), vetoes and hardware limits. Added one [projection](../../src/ingest/easyev.ts), strict worker schema, local schedule and checks on the existing surplus route and an invalid worker case. Each circuit needed an exact pin, [reduced input](../../test/fixtures/offers/easyev.ts) and review, selection and [independent expectations](../../test/integration/home/easyev.test.ts). The second adds a circuit choice with the same action. Recheck the full details and retailer eligibility on refresh. Changed terms stop admission. The [expanded replay](study.mjs) checks all three sale references against the independent schedule audit.

### Linked sale reviews

**Checked 28 December 2026** · The [EME feed](https://www.aer.gov.au/energy-product-reference-data) v1 page 1 for AGL and Origin (1,000 and 950 page sizes) and all five v3 details matched the 26 December capture byte for byte. Each [exact review](combined.ts) covers residential market electricity on SA Power Networks including 5000, Type 4 and 4a, local time and no listed end. All starts below are midnight UTC. Retain the [original study](#free-charging-or-keeping-solar-for-evening-exports) separately from the [household implementation](../../src/home/README.md#keeping-or-selling-morning-solar).

| ID before @EME | Updated UTC on start date | Start | Separate circuit |
| --- | --- | --- | --- |
| AGL1175228MRE2 | 04:45:24.881 | 9 Dec 2026 | None |
| AGL1175233MRE2 | 04:45:16.513 | 9 Dec 2026 | Three timed blocks |
| AGL1175234MRE3 | 04:45:16.263 | 9 Dec 2026 | Single rate |
| ORI1202136MRE1 | 05:24:00.017 | 2 Oct 2026 | None |
| ORI1202137MRE2 | 02:10:50.030 | 27 Oct 2026 | Single rate |

**AGL** · [SA guidance](https://www.agl.com.au/discover/home/renters-guide-to-free-elec) separates noon–3 pm in SA from 11 am–2 pm elsewhere. All three schedules and incentives agree on noon. The [product page](https://www.agl.com.au/residential/energy/compare-plans/three-free-plan?cide=dis-C1006139) still illustrates 11 am–2 pm including for battery charging. Neither page identifies the general revision, so preserve [its existing hold](../../src/offer.ts). The controlled references use the listed 24 kWh P1D conditionally. Leave the separate circuit idle and unpriced. One second span in each of two timed blocks lacks its own day list. No circuit schedule follows. Both all-week P1Y export bands run 1 October 2026 through 31 December 9999. Check qualifying solar equipment and the [SA per-phase limit](https://www.agl.com.au/content/dam/digital/agl/documents/terms-and-conditions/energy/agl-solar-feed-in-terms-nsw-qld-sa-010726.pdf#page=4) separately from any household kW setting.

**Origin** · Rechecked the [28 kWh allowance](#zero-tiers-without-a-listed-volume), the [retailer’s charging and export guidance](https://www.originenergy.com.au/solar/battery-plans/origin-battery-charge/) and [SA terms](https://www.originenergy.com.au/terms-and-conditions/origin-battery-charge-terms-and-conditions/). The undated P1Y feed lists 11¢ at 18:00–21:00. Its wording averages the peak limit over the bill. The generic standard rate after 10 kWh resolves neither the 2¢ versus 3¢ discrepancy nor the actual excess price. Keep both readings and the 3¢ excess hypothesis. Confirm eligibility without solar. Check all three OTHER restrictions and separate export scheduling on refresh.

**Upkeep** · About a minute checking sources, then roughly three minutes implementing and verifying the shared decision, excluding documentation and commit. Added one [market projection](../../src/ingest/linked.ts), a strict schema with two price patterns, a shared dated response, two worker rejection cases and replay comparisons. Reused the June allocation and one-kWh arithmetic. Each revision required one scope and circuit entry, a full-detail pin from the independent register, a [reduced input](../../test/fixtures/offers/linked.ts) and review, selection and [independent expectations](../../test/integration/home/linked.test.ts). Recheck the exact details, retailer hours, eligibility, export prices and allowance wording after refresh. Product guidance leaves all site rights unknown.

### Flow sale reviews

**What is the next export worth on an existing plan?** [The household comparison](../../src/home/README.md#flow-sale-comparisons) tests three balances on 12 January and 12 June 2027. After the first 15 kWh of qualifying exports per day, Happy Hour and Plus both give 9.025¢ for 0.9025 kWh. The higher Plus price matters only while a balance remains. These eight examples preserve the earlier exclusions. No linked charging or import price follows.

**Checked 28 December 2026** · The [Energy Made Easy feed](https://www.aer.gov.au/energy-product-reference-data) Flow Power v1 page 1 and eight v3 details matched the 26 December archive byte for byte. Each is residential market electricity on SAPN including 5000, with no controlled load. All end at 00:00 UTC on 31 July 2027. Starts below are midnight UTC. Use the complete IDs, updates and digests in the [six export reviews](surplus.ts) and [two combined reviews](combined.ts).

| Offer | Single rate before @EME | Time of use before @EME | Start | Pilot exclusion |
| --- | --- | --- | --- | --- |
| Happy Hour | FP11199031MRE2 | FP11199034MRE2 | 25 Nov 2026 | Type 0 |
| Happy Hour EV | FP11199061MRE2 | FP11199062MRE2 | 25 Nov 2026 | Market exposure |
| Happy Hour Plus | FP11215332MRE1 | FP11215331MRE1 | 4 Nov 2026 | Type 0 |
| 4Free | — | FP11199364MRE1 | 1 Oct 2026 | Type 0 |
| 4Free EV | — | FP11199377MRE1 | 1 Oct 2026 | Market exposure |

**Enrolment and metering** · Rechecked the [SA index](https://flowpower.com.au/residential/pricing/sa-energy-fact-sheets/), both [exact Plus sheets](#evidence-for-the-nine-revisions) and [trial terms](https://flowpower.com.au/residential/battery-happy-hour/). Keep the closure on both ordinary Happy Hour variants. The Plus sheets include smart meters despite Type 0. Retain the historical exclusion. Both future examples assume joining by 31 December 2026 and scheduling stored solar yourself. Check the two-way network tariff and any charges. The generic pricing model does not settle the exact purchase price. The [EV review](../p9-classification.md#flow-access-review) applies independently to all three Type 4 listings with adjusted purchases.

**Two overlapping prices** · All eight list P1D on the first 15 kWh, zero outside the evening window and a second price during the same four hours. The ordinary non-EV Happy Hour and Plus pairs list P1Y on the second and outside bands. The other four list P1D throughout. Use the reviewed successive prices for this sale only. The [4Free guidance](https://flowpower.com.au/residential/flow-power-4free/) describes separate hourly credits without carry. Neither listed zero import tier is verified for a linked refill. Recheck all eight details, eligibility, enrolment, balances and trial terms after refresh.

**Upkeep** · About 50 seconds on live sources and archive review and about three minutes implementing and verifying, excluding documentation and commit. Added one [projection](../../src/ingest/flow-sale.ts), strict worker validation, a [dated sale result](../../src/home/flow-sale.ts), two worker rejection cases and a four-home expanded replay. Shared existing EV checks, 4Free limits, storage vetoes and one-kWh arithmetic. Each revision needed one [scope and product record](../../src/home/access.ts), one [reduced input and pin](../../test/fixtures/offers/flow.ts), an existing independent archive review, selection and [independent expectations](../../test/integration/home/flow-sale.test.ts). No recurring price changes.

### Review effort for daily additions

Reviewed Lumo SR and GloBird on 27 December 2026, then Alinta, Powershop and Lumo SRCL on 28 December against the pinned study. Each accepted list page matched the corresponding hashed details on all listing fields. Checked residential standing status, SAPN, postcode 5000, dates, meter, circuit, access wording, incentives, fees, credits and all four general-use bands. All versions projected before each addition. Only previously selected versions passed catalogue validation. No live refresh. Recheck listings, bytes and restrictions on refresh.

| Addition and commit | Evidence review | Engineering and checks |
| --- | --- | --- |
| Lumo SR · `00f78e9` | 24 seconds | About four minutes through expanded replay, including separating the [SA selection](../../test/fixtures/archived.ts) from discovery and adding `--dated`. |
| GloBird · `85852c2` | 29 seconds | About a minute through expanded replay, then 50 seconds for remaining checks. Reused the selection, worker suite and replay. |
| Alinta · `93c2c3b` | About 7 seconds | About 30 seconds through the first expanded replay and another 45 seconds through worker parity. Shared the paired tests with GloBird and added availability and controlled-load block counts to the archive comparison. |
| Powershop · `32f5542` | About 6 seconds | About 26 seconds through the first expanded replay and another 28 seconds through worker parity. Reused the paired tests and archive checks. |
| Lumo SRCL · `7c904d2` | About 9 seconds | About 31 seconds through the first expanded replay and another 18 seconds through worker parity. Added separate review pins for the archived and reduced incentives. |

Local agent wall time from first private inspection to the pre-change probe, then from the decision through the stated checks. Excludes handover, commit and later reruns. The [lookup refactor](../../src/home/daily.ts) in `c6c784e` was separate. Each addition took one revision entry, one reduced fixture, one selection, one expectation row and six [daily cases](../../test/integration/home/daily.test.ts). SRCL adds two more cases for a changed incentive and a review borrowed from SR. No calculation, validation logic, routing or response changes. The worker still needs a rebuild. These familiar revisions cannot predict national effort.

- **Lumo** · LUM1116704SRE3@EME (SR) and LUM1116702SRE3@EME (TU) differ only in ID, name and update on 14 December 2026 at 14:05:26.573 and 14:05:26.023 UTC respectively. Both start on 15 December at 00:00 UTC with no listed end. Type 4/4a, general use only, 24 kWh daily noon–3 pm local then $0.17875/kWh. The incentive covers primary load with reasonable use. Confirm the meter clock, qualifying network tariff and charging rights. The labels add an exact reference only. Tests isolate an incentive hold and reject crossed updates.
- **Lumo SRCL** · LUM1116703SRE3@EME was updated on 14 December 2026 at 14:05:25.554 UTC. It shares the start, open end, meter list, general-use bands and [full incentive](../p9-classification.md#lumo-incentive-review) with TU and SR. The contract differs only in pricing model and one single-rate controlled-load block. The distributor sets its hours. Its $0.20227/kWh rate still applies during the free period. Keep that usage outside the 24 kWh primary-load split. All three give the [same conditional 3.9 kWh refill](../../src/home/README.md#daily-24-kwh-windows) in June, when ACST and the local interval-meter clock agree. Confirm the applicable tariff, summer clock and battery charging rights.
- **GloBird** · GLO1128316SRE2@EME and GLO1128317SRE2@EME start on 3 July 2026 at 00:00 UTC with updates at 07:56:30.474 and 07:56:30.462 UTC respectively. Both expire at 00:00 UTC on 30 June 2027. Type 4, 24 kWh daily noon–3 pm local then $0.178756/kWh. Only the pricing model and controlled load differ between contracts. The latter revision adds one $0.20227/kWh circuit. Its consumption stays unpriced. Both July–June schedules leave 3.9 kWh for general-use charging under the [heating assumptions](../../src/home/README.md#daily-24-kwh-windows).
- **Alinta** · ALI1138360SRE2@EME and ALI1138361SRE2@EME start on 9 July 2026 at 00:00 UTC with updates at 05:07:16.348 and 05:07:16.178 UTC respectively. Neither lists an end. Both list Type 4, 4a and 5 and require a compatible smart meter. Confirm network tariff, contract, qualifications, fees and grid charging rights. The January–December general-use bands match every day in local time. The first 24 kWh at noon–3 pm is free, then $0.17876/kWh. The only contract differences are pricing model and three timed controlled-load blocks on ALI1138361SRE2@EME. Its separate 9:30 am–4:30 pm band lists $0.1268/kWh even during the general-use window. Keep that usage separate and unpriced. Both versions leave the [same conditional 3.9 kWh refill](../../src/home/README.md#daily-24-kwh-windows) after heating.
- **Powershop** · PSH1221614SRE1@EME and PSH1221650SRE1@EME share a display name and start on 10 December 2026 at 00:00 UTC with no listed end. Updates were 9 December at 14:05:24.322 and 14:05:25.109 UTC respectively. Both list Type 4, 4a and 5, require an existing smart meter and specify a suitable network tariff and meter configuration with Powershop responsible for supply. The July–June bands match every day in local time. General use is free for the first 24 kWh from noon to 3 pm, then $0.178756/kWh. Only the pricing model and controlled load differ between contracts. PSH1221650SRE1@EME alone adds one single-rate block at $0.20227/kWh. Keep it outside the [conditional refill](../../src/home/README.md#daily-24-kwh-windows). Neither listing establishes grid charging rights.

### Market noon offers

**Which timer can I use?** The Diamond Daylight, Kogan and Powershop market pairs support the same [conditional noon refill](../../src/home/README.md#market-noon-timers) for general use. Choose the correct circuit and check eligibility before switching. The four GloBird references disagree on hours internally. Hold their free quantities. This completes the [38 matching schedules](../p9-classification.md#same-noon-calculation--32-remaining-of-38). Each has an outcome, including the six discovery examples. No new battery action or bill follows from another reference.

**Reviewed 28 December 2026** · The current [Energy Made Easy feed](https://www.aer.gov.au/energy-product-reference-data) matched the private 26 December v1 pages and all ten v3 details byte for byte. Every listing field agreed with its detail. All are variable residential electricity **market** offers on SA Power Networks including 5000. All ten use July–June LOCAL schedules with a P1D general tier of 24 kWh at zero from noon through 14:59 every day, then the listed shoulder price. Each pair differs by pricing model and one undated single-rate controlled load. Times below are UTC. Starts and exclusive ends are at midnight.

| Endpoint and product | General ID and update | With controlled load and update | Offer dates | Excess / separate rate in $/kWh |
| --- | --- | --- | --- | --- |
| diamond · Everyday Daylight | DIA1122059MRE2@EME · 7 Aug 2026 03:51:07.076 | DIA1122060MRE2@EME · 7 Aug 2026 03:51:06.921 | 7 Aug 2026 to 1 Jul 2027 | 0.143915 / 0.1982245 |
| kogan · Kogan Solar Sharer | KOG1221648MRE1@EME · 9 Dec 2026 14:05:23.567 | KOG1221651MRE1@EME · 9 Dec 2026 14:05:24.324 | 10 Dec 2026, no listed end | 0.178756 / 0.20227 |
| powershop · Solar Sharer | PSH1221610MRE1@EME · 9 Dec 2026 14:05:24.268 | PSH1221649MRE1@EME · 9 Dec 2026 14:05:25.189 | 10 Dec 2026, no listed end | 0.178756 / 0.20227 |
| globird · FREELUNCH | GLO1176091MRE2@EME · 30 Sep 2026 14:05:49.564 | GLO1176090MRE2@EME · 30 Sep 2026 14:05:50.185 | 1 Oct 2026 to 30 Jun 2027 | 0.178756 / 0.20227 |
| globird · FREELUNCH | GLO1176091MRE3@EME · 14 Dec 2026 23:32:48.645 | GLO1176090MRE3@EME · 14 Dec 2026 23:32:48.584 | 15 Dec 2026 to 30 Jun 2027 | 0.178756 / 0.20227 |

**Diamond** · The [SA index](https://diamondenergy.com.au/bpid-sapn-home/) separates Daylight market offers from standing Solar Sharer. The [Everyday price sheet](https://diamondenergy.com.au/epfs/resi/market/sapn.pdf) names both base IDs, interval metering, opt-in, local noon–3 pm, daily volume and shoulder excess. Its references to regulated tariffs do not establish a standing contract. The broad shoulder description spans 10 am–4 pm. The structured paid intervals exclude the specific free tier. Check the applicable network tariff and meter configuration. The feed lists Type 4, 5 and 4a in that order. Exclude optional GreenPower and referral or payment discounts from the example.

**Kogan and Powershop** · Both require an existing smart meter and list Type 4, 4a and 5. Confirm configuration, responsible retailer, tariff and sign-up by card or direct debit. Both market terms dated 1 July confirm the SA local window and daily 24 kWh. [Powershop’s market section](https://www.powershop.com.au/customer-terms-and-conditions/energy-offers-terms-and-conditions) uses the cheapest other rate for excess. Check optional GreenPower separately. [Kogan’s terms](https://www.koganenergy.com.au/terms-conditions/) mention the normal off-peak rate. The feed labels $0.319734/kWh off peak, yet the explicit excess tier lists $0.178756/kWh. Preserve that field and flag the discrepancy. A 6 kW connection draws at most 18 kWh over three hours. No excess cost is needed for this refill. Recheck all terms on refresh.

**GloBird** · Each October incentive specifies 11 **pm**–2 pm and each December incentive 11 **am**–2 pm local, excluding controlled load. The [SA tariff index](https://www.globirdenergy.com.au/offers-rates/all-tariffs/all-tariffs-resident/) compares FREELUNCH with Solar Sharer and mentions a conditional discount. It does not reconcile either start with the exact listings. Preserve the 23:00 text as a conflict without inferring an overnight benefit or silently correcting it. The [first review](../p9-classification.md#freelunch-hours-review) covered the December controlled version alone. All four listings overlap in the capture. Confirm the available revision, Type 4 meter, network tariff, hours, reset, battery access and circuit. Leave the 1% on-time direct debit discount unpriced.

**Exports** · Diamond lists a 3.1¢ retailer credit and a 44¢ government OTHER entry. Kogan and Powershop list 1¢ and 49¢ respectively. GloBird lists zero and 44¢ PREMIUM. Keep original fields private, check eligibility and combinations, and leave exports unpriced. [SA guidance](https://www.sa.gov.au/topics/energy-and-environment/energy-bills/solar-feed-in-payments) describes a legacy 44¢ distributor benefit ending on storage installation. It cannot substantiate the 49¢ figures.

**Upkeep** · About 90 seconds reviewing terms and capture differences plus a shared live comparison during the Flow review. About three minutes of engineering through verification, excluding handover and commit. At `1766f48` only GloBird qualified for daily market routing, with one incentive start accepted. [Version 24](../../src/home/README.md#compatibility) selects the class by exact revision. Six [full-detail reviews](study.mjs) enable conditional splits and four scoped incentive reviews explain conflicts. Each added revision needs a [profile](../../src/home/daily.ts), [reduced example and pin](../../test/fixtures/offers/daily.ts), independent expectations and selection. The [market tests](../../test/integration/home/market-noon.test.ts) and [conflict tests](../../test/integration/home/freelunch.test.ts) add twelve cases. The expanded replay checks all six refills against the frozen midday examples. No change to charging arithmetic. Recheck revisions, contracts, clocks, rates, payment and eligibility before renewing reviews.

### Flow Power standing offer

**Can I charge at noon without adjusted import prices?** Yes, subject to opt-in, site permission and a suitable Type 4 smart meter and network tariff. The [SA index](https://flowpower.com.au/residential/pricing/sa-energy-fact-sheets/) links a [fact sheet](https://flowpower.com.au/residential/wp-content/uploads/Flow_Power_SA_SA_Power_Networks_Home_Solar_Sharer_TOU_FP11151067SRE1.pdf) whose printed plan ID is FP11199353SRE1 despite the filename. It confirms fixed prices, noon through 14:59 every day, 24 kWh free and 19.66¢/kWh including GST above that. [Flow’s guidance](https://flowpower.com.au/residential/tips-and-insights/solar-sharer-explained-for-homeowners/) explicitly describes home battery charging during the free period. The [regulated hours](#regulated-solar-sharer-evidence) and July–June LOCAL schedule agree. No extra hour or export credit is established.

**Checked 28 December 2026** · The live [Energy Made Easy feed](https://www.aer.gov.au/energy-product-reference-data) matched the private 26 December `flow-power` v1 page and v3 detail byte for byte. Each listing field agreed with the detail. FP11199353SRE1@EME is a residential electricity standing offer for SA Power Networks including 5000. Updated 30 September 2026 at 14:05:36.076 UTC, effective 1 October 2026 at 00:00 UTC until 30 June 2027 at 00:00 UTC exclusive. The sheet gives dates only. Confirm the changeover before relying on the final day. P1D general use only, excess $0.17875636/kWh before uplift. All 10,080 weekly minutes covered once. No structured eligibility, incentive, controlled load or feed-in credit. Check direct debit, monthly or quarterly billing, variable metering costs and disconnection or reconnection fees.

**Upkeep** · About a minute reviewing evidence through the initial rejection and 80 seconds through verification, excluding documentation and commit. At `92b4c51` the [builder](../../src/ingest/catalogue.ts) reserved Flow for adjusted products. The daily path now admits the [exact standing profile](../../src/home/daily.ts) with published prices. The [full-detail review](solar-sharer.ts), reduced fixed-price fixture, replay selection and [five added cases](../../test/integration/home/daily.test.ts) keep it separate from adjusted market offers. An initial replay caught an unintended change to the reduced Amber field order. Omitting unspecified fixed flags restored the original digest. No arithmetic or result shape change. Recheck terms, dates and battery guidance on refresh.

### Tango standing access and clock

**Can I set the battery to charge at noon as soon as I get a smart meter?** First opt in and confirm your address, meter, tariff and grid charging rights. For both Tango offers the protected general-use window is **noon–3 pm Adelaide time** through 30 June 2027. If a separate circuit draws nothing then, the [June heating example](../../src/home/README.md#daily-24-kwh-windows) leaves 3.9 kWh for charging. A smart meter alone does not switch the household to Solar Sharer.

**Checked 28 December 2026** · The live [Energy Made Easy feed](https://www.aer.gov.au/energy-product-reference-data) matched the private 26 December `tango` v1 listing page and both v3 details byte for byte. All listing fields agreed with their details. Both variable residential electricity standing offers cover SA Power Networks including 5000 from 1 October 2026 at 00:00 UTC with no listed end. Both list Type 4 then Type 4a.

| Full ID | Updated 30 September 2026 UTC | Separate circuit |
| --- | --- | --- |
| TAN1128312SRE2@EME | 14:06:49.659 | None listed |
| TAN1128313SRE2@EME | 14:06:48.548 | Single rate, 1 January–31 December 2026 |

**Two separate reviews** · Both OTHER entries require opt-in, residential service in the relevant distribution area and a smart meter. [Tango’s FAQ](https://www.tangoenergy.com/faqs) confirms the optional standing class and interval metering. The [private reviews](solar-sharer.ts) share a digest of the identical eligibility arrays. The [daily adapter](../../src/ingest/daily.ts) rejects changed or unreviewed access terms even if the full detail digest is renewed. Each revision has its own full-detail review covering the clock wording, rates and circuit. A change to the clock wording alone holds the free split pending review.

**Clock and cap** · Both January–December general schedules cover all 10,080 minutes in a week once each. The daily P1D band from noon through 14:59 inclusive lists the first 24 kWh at zero then $0.178756/kWh. Both set `timeZone` to AEST and describe aggregation on AEST in `additionalFeeInformation`, allowing a possible local adjustment for daylight saving. That caveat gives no reliable conversion for either season. The [standing offer page](https://www.tangoenergy.com/standing-offer-vdo-fact-sheets) gives noon–3 pm for SA. The [Code and AER determination](#regulated-solar-sharer-evidence) establish the local time and daily protection. No additional half hour is verified. The frozen study retains 11:30–14:30 in June. A fixed noon AEST timer would start half an hour early then and half an hour late in January. Confirm the adjustment with Tango before scheduling. Leave other clocks unchanged.

**Prices to confirm** · Section 8.1 of the [standard contract](https://www.tangoenergy.com/sites/default/files/2026-10/Standard%20Retail%20Contract%20SA%20NSW%20QLD_OCT%201_Tango.pdf) refers to published standing prices. The [SA Solar Sharer sheet effective 1 July 2026](https://www.tangoenergy.com/sites/default/files/2026-06/Tango%20Basic%20Plan%20Information%20-%20Solar%20Sharer%20Offer%20SA%202026%20.pdf) identifies both SAPN tariffs without revision IDs. Its GST-inclusive headings say dollars. The figures align with **cents** after the illustrative 10% uplift. For example, $0.178756/kWh becomes 19.66316¢/kWh against the printed 19.663 and the [AER reasonable use tariff cap, section 11](https://www.aer.gov.au/system/files/2026-05/AER%20-%20Final%20determination%20-%20Default%20market%20offer%202026%E2%80%9327.pdf#page=134) of 19.6632¢/kWh. Keep the feed value and check units before pricing. The example connection can import only 18 kWh in three hours.

Only pricing model and controlled load differ between the contracts. The separate rate of $0.126795/kWh ends in December 2026. Confirm its replacement, switching times, simultaneous use, paper bill, dishonour and connection charges. Both versions list P1D credits of zero from the retailer for July 2023–December 2030 and 44¢/kWh from a government OTHER entry for May 2023–June 2028. The [credit adapter](../../src/ingest/credits.ts) supports neither as a flat retailer or government premium credit. [SA guidance](https://www.sa.gov.au/topics/energy-and-environment/energy-bills/solar-feed-in-payments) says installing storage ends the distributor tariff. Check eligibility separately. Exports and separate consumption remain unpriced.

**Upkeep** · About 90 seconds of local evidence review through the initial probes, 30 seconds through the first expanded replay and another 70 seconds through verification, excluding documentation and commit. At `d0ee653` both failed the endpoint list. Adding the endpoint alone left the OTHER condition unreviewed. Each revision needed a [profile](../../src/home/daily.ts), full-detail pin, reduced input and review, independent expectations and replay selection. The [shared fixture](../../test/fixtures/offers/daily.ts) now carries reduced OTHER and adjustment wording. The first type check caught an overly narrow eligibility array. The corrected fixture keeps the description optional. The [16 additional cases](../../test/integration/home/daily.test.ts) include changed access, clock and circuit evidence and a charging veto. Two references add one circuit choice with the same timer. No new calculation, routing or response shape. Rebuild the catalogue and worker together. Recheck access, adjustment wording, prices, dates and any extra benefits on refresh.

### Sumo standing clock

**Should I use the same timer all year?** Use **noon–3 pm Adelaide time** for general use on both offers through 30 June 2027. A timer fixed to noon AEST would run 12:30–15:30 in January and 11:30–14:30 in June. Either way, half an hour falls outside the protected window. With 4.7 kW heating on a 6 kW connection in June, the household could pay for 0.65 kWh of the [3.9 kWh battery input](../../src/home/README.md#daily-24-kwh-windows). Check the timer and meter settings with Sumo before scheduling.

**Verified 28 December 2026** · The live [Energy Made Easy feed](https://www.aer.gov.au/energy-product-reference-data) matched the private 26 December `sumo-power` v1 listing page and both v3 details byte for byte. Each listing agreed with its detail on every field. Both are variable Sumo Solar Sharer residential electricity standing offers on SA Power Networks including 5000. Both start at 00:00 UTC on 18 November 2026 with no listed end. Both require an existing smart meter and list Type 4 then 4a. Confirm opt-in, network tariff, distributor fees and grid charging rights.

| Full ID | Updated 18 November 2026 UTC | Separate circuit |
| --- | --- | --- |
| SUM1125533SRE3@EME | 06:07:50.206 | None listed |
| SUM1125536SRE4@EME | 06:07:50.540 | Three timed blocks, 1 January–31 December 2026 |

**Which clock applies** · Both contracts explicitly set [timeZone](https://consumerdatastandardsaustralia.github.io/standards/#energyplancontractfullv3) to AEST. The January–December general schedule lists 12:00 through 14:59 inclusive every day with a P1D tier of 24 kWh at zero then $0.1787/kWh. [Sumo’s standing index](https://www.sumo.com.au/help-and-support/rates-and-other-charges/standing-offers) links its [regulated Solar Sharer offer](https://www.sumo.com.au/solar-sharer-offer-1st-july-2026), identifying SA hours, smart metering, opt-in and both base IDs. The linked SA sheets are **SRE1** for both. Use the current feed for the exact revisions. Neither the offer page nor the [standard contract](https://www.sumo.com.au/help-and-support/terms-and-conditions/sumo-terms-and-conditions) explains the AEST field.

The [Code and determination](#regulated-solar-sharer-evidence) protect the daily 24 kWh on Adelaide civil time, including daylight saving. No separate evidence extends that benefit into either displaced half hour. As with [CovaU](#covau-standing-clock), keep the listed clock in the facts and the frozen study. Only a matching [full-detail review](solar-sharer.ts) activates local noon for the general-use comparison. Recheck the clock, class, dates, access and allowances on refresh and the determination before extending the window.

**Separate rates** · Only pricing model and controlled load differ between contracts. A weekly check found one applicable band in each of 10,080 minutes for each general schedule and separately for the timed circuit. On the listed clock, the circuit rates are $0.1267/kWh at 09:30–16:30, $0.2612/kWh at 23:30–06:30 and $0.3832/kWh otherwise. Both versions list a zero retailer feed-in credit from 1 April through 31 December 2026. Its P1D period is outside the [flat credit model](../../src/ingest/credits.ts). Neither that zero nor the circuit rates establish June 2027 prices. Check replacement rates, switching times and simultaneous demand. The example assumes no separate draw and prices neither exports nor controlled load.

**Upkeep** · About 100 seconds of local review through the initial probe, 35 seconds through the first expanded replay and a further minute through verification, excluding documentation and commit. At `72dfa1c` both failed the endpoint list. Adding the endpoint alone still failed the smart-meter check. Each revision needed a [profile](../../src/home/daily.ts), archive and reduced review pins, [fixture](../../test/fixtures/offers/daily.ts), independent expectations and replay selection. The shared fixture now accepts an explicit clock. The expanded replay checks both AEST pairs and the [16 additional daily cases](../../test/integration/home/daily.test.ts) cover the April clock change, missing or borrowed reviews, access, dates and circuits. Two references add a circuit choice and share one charging action. No new arithmetic, routing or response shape. Rebuild the catalogue and worker together.

### Red Energy standing references

**Can a home battery share the free period?** [Red’s Solar Sharer FAQ](https://www.redenergy.com.au/billing-and-payments/solar-sharer-offer) explicitly includes home battery charging alongside household use within the daily cap. It identifies this regulated residential standing product, its SA local window, smart meter and opt-in. The [offer page](https://www.redenergy.com.au/plans/solar-sharer-offer) confirms primary load only, with separate supply and controlled-load charges. A household choosing between otherwise similar timers can distinguish this evidence from an assumed refill. Confirm the applicable network tariff, metering, battery settings and any separate control agreement before relying on it. Switching can cost existing market benefits.

**Checked 28 December 2026** · The [Energy Made Easy product feed](https://www.aer.gov.au/energy-product-reference-data) matched the private 26 December Red Energy v1 page 2 (950 per page) and four v3 details byte for byte. Every listing field agreed with its detail, including residential standing electricity on SA Power Networks and coverage of 5000. All start on 15 December 2026 at 00:00 UTC with no listed end. All list Type 4 then Type 4a, variable rates and the same primary-load incentive, including reasonable use and paid controlled load. No structured eligibility array. A detail-only metering charge lists a zero minimum and warns that actual charges vary. Check those and move fees.

| Flexible reference | Full ID | Update on 14 December 2026 UTC | Separate circuit |
| --- | --- | --- | --- |
| SR | RED1116698SRE3@EME | 14:05:46.845 | None listed |
| TU | RED1116701SRE3@EME | 14:05:46.874 | None listed |
| SRCL | RED1116700SRE3@EME | 14:05:46.864 | One distributor-timed rate from 31 October 2024 |
| TUCL | RED1116699SRE3@EME | 14:05:46.819 | Three timed blocks from 1 July 2024 |

**One general-use timer** · SR and TU have identical contracts. SRCL and TUCL differ from them only in pricing model and controlled load. July–June LOCAL schedules give the first 24 kWh daily from noon through 14:59 at zero, then $0.17875/kWh. The wording uses ACST with daylight saving for interval meters. The eligible smart meter follows Adelaide civil time. The [Code and determination](#regulated-solar-sharer-evidence) protect noon–3 pm local daily through 30 June 2027. A timer fixed to ACST would run 1–4 pm during daylight saving. Confirm the timer’s clock before summer.

**Separate demand** · Both controlled options list 9999-12-31 as the end of their circuit dates. SRCL lists $0.20227/kWh. TUCL lists $0.12679/kWh at 9:30 am–4:30 pm, $0.38324/kWh at 6:30–9:30 am and 4:30–11:30 pm, and $0.26125/kWh overnight. Check actual switching and simultaneous use. The [June example](../../src/home/README.md#red-energy-standing-solar-sharer) assumes the circuit is idle and leaves it unpriced. These are four references with one general-use charging action.

**Exports** · All four list a 2¢/kWh retailer credit from 1 July 2025 and a 44¢ government OTHER entry from 1 July 2024, both ending 9999-12-31 in the feed. Check [Red’s feed-in terms](https://www.redenergy.com.au/help/understanding-tariffs/solar-fit) and eligibility separately. [SA guidance](https://www.sa.gov.au/topics/energy-and-environment/energy-bills/solar-feed-in-payments) ends the distributor tariff on installing storage and limits continuing eligible payments to June 2028. The [credit adapter](../../src/ingest/credits.ts) retains the retailer entry and excludes government OTHER from PREMIUM. No exports are valued.

**Upkeep** · About one minute reviewing sources through the endpoint probe. About 50 seconds through the first expanded replay and a further 80 seconds through verification, excluding handover and commit. At `c8e6885` all four failed the endpoint list. Adding the endpoint alone still failed catalogue validation. Each revision took one [profile](../../src/home/daily.ts), [archive review](solar-sharer.ts), reduced fixture and review, replay selection and independent expectations. Each review binds the full detail including the incentive. The similar [Lumo wording](../p9-classification.md#lumo-incentive-review) has its own scope. Recheck the details and FAQ independently on refresh. [Version 23](../../src/home/README.md#compatibility) adds the retailer statement on reviewed windows. The expanded replay counts it separately from permission. Added 25 [daily cases](../../test/integration/home/daily.test.ts). No new charging arithmetic or routing.

### EnergyAustralia standing pair

**Can I skip PowerResponse events and still charge at noon?** Both standing offers support the same [June comparison](../../src/home/README.md#energyaustralia-standing-solar-sharer) without event participation. The optional rebate adds no energy to the example. Confirm grid charging permission and any separate battery agreement.

**Reviewed 28 December 2026** · The current [Energy Made Easy feed](https://www.aer.gov.au/energy-product-reference-data) matched the private 26 December EnergyAustralia v1 page and both v3 details byte for byte. All listing fields agreed with the details. Both are variable residential electricity standing offers for SA Power Networks including 5000, effective from 1 October 2026 at 00:00 UTC with no listed end. Both require an eligible existing smart meter and list Type 4, 4a and 5 in that order. Check the network tariff and opt-in.

| Exact reference | Updated UTC | Separate circuit |
| --- | --- | --- |
| ENE1147744SRE3@EME | 2026-09-30 14:07:41.315 | None listed |
| ENE1147745SRE3@EME | 2026-09-30 14:07:40.874 | Three undated timed blocks |

**What the rebate changes** · Both details carry the same OTHER incentive for possible PowerResponse event rebates. [EnergyAustralia](https://www.energyaustralia.com.au/home/electricity-and-gas/power-response) says events are voluntary and leave the tariff unchanged. Its [FAQ](https://www.energyaustralia.com.au/home/help-and-support/faqs/power-response) describes automatic enrolment for eligible customers, opting out, restrictions on overlapping programs and a separate VPP option. Check enrolment and event terms. This wording establishes no rebate amount, dispatch right or membership requirement for Solar Sharer. The [review pins](solar-sharer.ts) cover the entire response including the incentive. Removing or changing the incentive leaves physical limits visible while the free split and averaging benefit await a new review.

**Daily protection and averaging** · On both July–June LOCAL schedules the structured P1D block runs noon through 14:59 every day. The first 24 kWh cost zero, then the listed price is $0.178756/kWh. [EnergyAustralia’s SA standing rates, page 3](https://www.energyaustralia.com.au/document/sa-sot-elec-rates-updated#page=3) give both Solar Sharer variants from 3 August 2026 with the same hours and 19.66316¢/kWh including GST for excess. The [Solar Sharer explanation](https://www.energyaustralia.com.au/home/electricity-and-gas/compare-electricity-and-gas-plans/standing-offer-solar-sharer) also allows lower-use days to offset higher ones across the bill. On a larger connection, 20 and 28 kWh average 24 kWh/day. With the rest of the bill at 24 kWh/day, the extra 4 kWh can be covered. Do not apply the excess price just because one day exceeds 24 kWh.

The [Code and determination](#regulated-solar-sharer-evidence) protect 24 kWh each day through 30 June 2027. Preserve that minimum and the verified bill average separately. The example connection limits all three-hour draws to 18 kWh. No additional charging or settlement calculation follows. Confirm the bill dates and total usage before relying on extra coverage. Recheck both full details, incentive, terms and determination on refresh.

**Other charges** · The contracts differ only in pricing model and controlled load. The separate 9:30 am–4:30 pm block lists $0.126795/kWh even during general-use free hours. The controlled-load text says CST. Some second intervals omit weekdays and the off-peak join repeats midnight. The rate sheet shows all seven days. Confirm the circuit clock and switching times. Leave separate consumption, GreenPower options, connection, late and paper bill fees outside the refill.

Both list an undated 3¢/kWh retailer credit. Two government OTHER entries refer to different legacy 44¢ schemes, one with a 45 kWh daily limit. The [credit adapter](../../src/ingest/credits.ts) projects only PREMIUM government entries. The comparison flags eligibility and scheme combination and leaves exports unpriced. [SA guidance](https://www.sa.gov.au/topics/energy-and-environment/energy-bills/solar-feed-in-payments) says installing storage ends the 44¢ distributor tariff. Confirm any retailer feed-in agreement separately.

**Upkeep** · About 70 seconds of evidence review through the endpoint probe, then 45 seconds through the first expanded replay and about 75 seconds more through verification, excluding handover and commit. At `724de5e` both failed the endpoint list. Adding the endpoint alone left the smart-meter requirement unreviewed. Each revision needed a [profile](../../src/home/daily.ts), archive and reduced review pins, a [fixture](../../test/fixtures/offers/daily.ts), independent expectations and a replay selection. The shared fixture now accepts incentive text and dated or undated credits. [Version 22](../../src/home/README.md#compatibility) exposes the verified average. The existing full-detail check covers the incentive. No new routing or charging arithmetic. Added 15 [daily cases](../../test/integration/home/daily.test.ts) and one [independent average test](../../src/home/solar-sharer.test.ts).

### Diamond standing pair

**Can I use one timer with or without controlled load?** Use noon–3 pm Adelaide time for both June 2027 general-use examples. Starting at 11 am would put up to 1.3 kWh of the [battery-only refill](../../src/home/README.md#daily-24-kwh-windows) outside the protected period and miss the final hour. Confirm the hours with Diamond before scheduling. A separate circuit adds no free charging. Check its timing and any simultaneous demand on the connection.

**Reviewed 28 December 2026** · The live [Energy Made Easy feed](https://www.aer.gov.au/energy-product-reference-data) matched the private 26 December Diamond v1 list and both v3 details byte for byte. Every listing field matched its detail. Both are variable residential electricity standing offers on SA Power Networks including 5000. [Diamond’s residential index](https://diamondenergy.com.au/bpid-sapn-home/) identifies the two Solar Sharer standing references separately from Everyday Daylight. The index links omit revision numbers. The feed supplies the exact updates below, effective from 7 August 2026 at 00:00 UTC until **1 July 2027 at 00:00 UTC exclusive**. The ongoing agreement wording does not extend these listings.

| Full ID | Updated UTC | Controlled load |
| --- | --- | --- |
| DIA1122061SRE2@EME | 2026-08-07 03:51:07.057 | None listed |
| DIA1122062SRE2@EME | 2026-08-07 03:51:07.082 | One undated single-rate block, distributor hours |

Only the pricing model and controlled load differ between contracts. Meter order is Type 4, Type 5, Type 4a. Neither detail supplies structured eligibility, an incentive or a feed-in credit. Check the interval meter, network tariff, opt-in, connection and other fees, and battery charging rights. Leave exports and separate consumption unpriced. The single-rate block lists $0.20227/kWh. The rate sheet below shows $0.2224/kWh including GST. A 10% uplift would give $0.222497/kWh. Confirm the billed rate.

**Why noon** · Both July–June LOCAL schedules specify every day. The broad 10 am–4 pm shoulder description spans the free period, but the structured shoulder runs 10 am–noon and 3–4 pm. Both the specific wording and the P1D tier give 24 kWh at zero from noon through 14:59, then $0.178756/kWh. [Diamond’s SA standing rates effective 1 July 2026](https://diamondenergy.com.au/efs/business/standing/Standing%20Rates%202026/SA%20PowerNetworks%20Standing%20Rates%20Jul26.pdf) print 11 am–2 pm for Solar Sharer. That overlaps the sheet’s own paid solar soak hour and leaves 2–3 pm unexplained. [Diamond’s SA Solar Sharer guidance](https://diamondenergy.com.au/home-sa/) confirms opt-in, interval metering, the cap and noon–3 pm local time. The [Code and AER determination](#regulated-solar-sharer-evidence) protect that window daily through 30 June 2027. No additional hour is verified. Keep the hours check visible and recheck any changed terms, feed bytes, dates or determination. Neither Daylight market revision inherits this decision.

**Upkeep** · About two minutes reviewing the captures and primary sources through the initial probe, then about 40 seconds through the first expanded replay and a further minute through verification. Local wall time excludes documentation and commit. At `efb449c` both standing offers failed the endpoint list. Adding Diamond alone still failed catalogue validation. The market pair failed the product check throughout. Each standing revision needed a [profile](../../src/home/daily.ts), [archive review](solar-sharer.ts), reduced fixture with its own review, independent expectations and replay selection. Shared changes cover ordered fixture meters, the local clock in the expanded replay and a [hold reason](../../src/home/dated.ts) previously tied to fixed pricing. A present daily quantity with a stale review would have been reported as missing. The [16 additional cases](../../test/integration/home/daily.test.ts) cover the pair, timing, access boundaries and review failures. No new calculation, routing or response shape. Rebuild the worker and catalogue together.

### CovaU standing clock

**Start the June general-use example at noon in Adelaide.** A timer set to the listing’s fixed AEST would start 30 minutes early and miss the last half hour. On a 6 kW connection with 4.7 kW heating, that puts up to 0.65 kWh of battery input outside the verified period. Starting at local noon leaves 3.9 kWh of conditional input over three hours. Confirm the meter and timer settings, available data, smart-meter eligibility, opt-in and grid charging rights. No separate circuit use is assumed during charging.

**Review on 28 December 2026** · The current [Energy Made Easy product feed](https://www.aer.gov.au/energy-product-reference-data) for `covau` matched the private 26 December list v1 page and both v3 details byte for byte. All listing fields agreed with each detail. Both are variable residential electricity standing offers on SA Power Networks including 5000. Times below are UTC. Neither lists an offer end.

| Full ID | Update | Effective from | Circuit |
| --- | --- | --- | --- |
| COV1117999SRE1@EME | 2026-06-30 14:06:51.067 | 2026-07-01 00:00 | General only |
| COV1165753SRE1@EME | 2026-09-08 14:05:21.644 | 2026-09-09 00:00 | General plus timed controlled load |

The contracts agree on all fields except pricing model, separate circuit and feed-in tariff. Both require an existing smart meter and list Type 4 then 4a. Identical January–December general-use schedules cover all seven days. The noon–14:59 inclusive P1D band lists 24 kWh at zero then $0.1787/kWh. Both specify AEST. Only the second lists a retailer credit, zero from 1 January 2026 through 30 June 2030. Keep the first missing. No export valuation follows.

**Why the timer changed** · The earlier example converted the structured clock literally. [CovaU’s standing terms index](https://www.covau.com.au/terms-and-conditions/) links the [Solar Sharer terms, sections 1–3](https://www.covau.com.au/wp-content/uploads/2026/10/CovaU_NonFixed_PricePlan_Onboarding_SSO26-NSWQLDSA.pdf). They identify this regulated product with and without controlled load, specify noon–3 pm in SA, default to premises time unless specified otherwise and charge after 24 kWh daily. Supply and controlled-load charges continue. The terms do not explain the feed clock. For the verified class, the [Code and AER determination](#regulated-solar-sharer-evidence) fix the protected period in local time through 30 June 2027. Nothing verifies an extra half hour. Apply only that local window to the general-use comparison. Leave other rates and clocks untouched, including SolarMax and EVMax.

The [frozen study](midday.ts) retains 11:30–14:30 as a literal June sensitivity. The [household comparison](../../src/home/README.md#daily-24-kwh-windows) requires an [exact review](solar-sharer.ts) before using local hours. Recheck changed bytes, offer class, dates, access and clock, and the next determination before extending the rule.

**Effort** · About 100 seconds of local agent time inspecting both offers, reproducing the pre-change results and checking primary sources. At `90570e1` the general example allowed an AEST split and the controlled variant failed the eligibility gate. About two minutes of engineering through verification for the general clock correction. One reviewed clock option, one safeguard retaining incomplete listings on hold, one archive and one reduced review, five new cases and updated discovery and expanded checks. The two-day calculation already existed. No new battery maths or additional revision in that change.

**Controlled-load addition after `140fa8c`** · COV1165753SRE1@EME adds one circuit choice and no new battery action. A weekly check found exactly one price in each of 10,080 minutes across the three timed blocks, including overnight. All three run from 1 January through 31 December **2026 only**. On the listed clock the daytime block costs $0.1267/kWh from 09:30 to 16:30, the overnight block $0.2612/kWh from 23:30 to 06:30 and the remaining hours $0.3832/kWh. These prices cannot establish a June 2027 hot water cost. Check replacement rates, switching times and simultaneous demand. The [household example](../../src/home/README.md#daily-24-kwh-windows) flags both the circuit and its dates.

The [reduced fixture](../../test/fixtures/offers/daily.ts) preserves the P1D zero credit and dates. The [flat credit model](../../src/ingest/credits.ts) accepts only P1Y. The timed version returns `unsupported-retailer` and the general version `missing-retailer`. No export calculation was needed for the refill decision.

Engineering took about 100 seconds through verification, separate from the joint evidence review above. One [revision](../../src/home/daily.ts), one archive and one reduced review, one [expanded selection](../../test/fixtures/archived.ts), eleven new [daily cases](../../test/integration/home/daily.test.ts) and extended [circuit and credit expectations](../../test/integration/home/solar-sharer.test.ts). No new routing, calculation or response changes. The first replay caught a fixture field reordering that invalidated unrelated review digests. Adding the field only when present restored all prior inputs without changing their pins. The first credit expectation also incorrectly treated P1D as supported. The corrected test protects the existing hold.

### Timed Lumo controlled load

**Does the free period cover hot water on a separate circuit?** The [four Lumo references](../../src/home/README.md#daily-24-kwh-windows) share the same primary-load incentive. Controlled-load charges still apply. TUCL lists a lower daytime rate than SRCL and higher rates at other times. The choice depends on which tariff applies and when the appliance runs. Neither circuit adds to the conditional 3.9 kWh battery refill after heating. Check the meter clock, network tariff, actual switching times, reasonable use and charging rights.

**Evidence review** · On 28 December 2026, about 15 seconds from inspecting the pinned listings through reproducing the rejection. All listing fields matched the hashed details for SAPN 5000. LUM1116705SRE3@EME (TUCL) is residential standing, updated 14 December 2026 at 14:05:25.806 UTC, effective 15 December at 00:00 UTC with no listed end. Type 4/4a, ACST with daylight saving for interval meters. The four general-use bands, fees and full incentive match SRCL. The government feed-in description differs, with the same listed rate and dates. No credit entitlement follows.

All three separate blocks list `2024-07-01` and `9999-12-31` as their date bounds. These fields give no guarantee of future rates. Checking all 10,080 minutes of the weekly schedule found exactly one rate per minute, including across midnight.

| Daily controlled-load hours on the applicable clock | Listed AUD/kWh |
| --- | ---: |
| 6:30–9:30 am and 4:30–11:30 pm | 0.38324 |
| 9:30 am–4:30 pm | 0.12679 |
| 11:30 pm–6:30 am | 0.26125 |

**Engineering** · At `7c904d2`, [dailyTerms](../../src/ingest/daily.ts) expected `singleRate` on all three blocks even with the correct incentive review. The separate refactor in `40c4295` took about two minutes through verification. It checks each block’s declared type against the [exact revision](../../src/home/daily.ts). The worker independently checks circuit presence and count. Private inspection of an unselected shape grants no catalogue admission. The previous 36-version portable catalogue and 108 comparisons matched exactly.

Adding TUCL then took about 35 seconds through the expanded replay and about 15 seconds more through the remaining checks. One revision, one fixture, one selection, independent [incentive reviews](../p9-classification.md#lumo-incentive-review) and ten [portable cases](../../test/integration/home/daily.test.ts). The schedule above is an archive observation. Recheck it on refresh. At that milestone the projection checked block types and count only. [Version 17](#reviewed-agl-and-ovo-allowances) adds common dates. Controlled-load usage stays unpriced.

### 1st Energy standing pair

**Which reference covers a separate hot water circuit?** Only 1ST1166240SRE1@EME. Its single-rate block lists $0.20227/kWh for 1 January through 31 December 2026. Confirm the dates and price before counting on it next winter. It supplies no extra free energy. The June 2027 [heating example](../../src/home/README.md#daily-24-kwh-windows) assumes that circuit draws nothing during the window. Both references leave 3.9 kWh for charging, or zero with a grid veto. The 10 kW solar and 32 kWh battery example needs about 9.3964 kWh of grid input on either.

**Evidence review** · On 28 December 2026, about 13 seconds from inspecting both pinned records through the initial rejection and review of the daily assumptions. Every listing field matched its hashed detail for residential standing electricity on SA Power Networks at 5000. Both list Type 4 and 4a meters. Neither supplies an eligibility array, incentive, extra qualification or offer end. Access and charging rights need confirmation.

| Exact reference | Updated UTC | Effective from UTC | Separate circuit |
| --- | --- | --- | --- |
| 1ST1123336SRE1@EME | 2026-06-30 14:06:55.093 | 2026-07-01 00:00 | None listed |
| 1ST1166240SRE1@EME | 2026-09-08 05:03:22.533 | 2026-09-08 00:00 | One single-rate block |

The contracts differ only in pricing model and the separate block. The January–December bands cover every day in local time. The first 24 kWh from noon to 3 pm is zero, then $0.17875/kWh. The P1D field supports a daily example. No additional wording confirms a shared reset or house-first allocation. Keep both conditional and infer no regulated minimum. The archived rates for general use are $0.17875/kWh at 10 am–noon and 3–4 pm, $0.31973/kWh at midnight–6 am and $0.53492/kWh at 6–10 am and 4 pm–midnight. Supply lists $1.6368/day.

Check connection, disconnection, dishonour, paper bill and possible additional fees. Two retailer feed-in entries describe daily tiers around 5 kWh but both use P1Y and the second lists zero volume. [Credit resolution](../../src/ingest/credits.ts) returns `ambiguous-retailer`. Neither a flat credit nor a bill follows. Recheck all terms on refresh.

**Engineering** · About 45 seconds from the decision through the first expanded replay and another minute through portable and archive verification, excluding handover and commit. At `4bf35c6` both records reached [dailyTerms](../../src/ingest/daily.ts) and failed the [endpoint list](../../src/home/catalogue.ts). Adding `1st-energy` alone let both project privately. Both still failed catalogue validation until the [two exact entries](../../src/home/daily.ts) were added. The controlled entry originally carried a manual `controlled-load-dates` reminder. [Version 17](#reviewed-agl-and-ovo-allowances) derives it from the circuit dates. Keep its dates separate from offer availability.

Two [fixtures](../../test/fixtures/offers/daily.ts), two [study selections](../../test/fixtures/archived.ts) and 13 [portable cases](../../test/integration/home/daily.test.ts) exercise the pair. A January tariff previously implied an existing smart meter condition in the fixture. The two facts now vary independently. A new eligibility condition stops projection and a new incentive holds the split. No new retailer branch, calculation or response field was needed. Rebuild the worker and catalogue together. This result covers a familiar schedule without additional access or incentive terms.

### Reviewed AGL and OVO allowances

**Can the household refill on both weekend days?** The [two-day household result](../../src/home/README.md#reviewed-daily-allowances) now uses the [AGL reset review](#regulated-solar-sharer-evidence) and [OVO volume review](#which-revisions-are-regulated). Count five exact references once each even though each has three individual examples and a Saturday–Sunday comparison. All five give the household the same timer. The new decision is whether Saturday’s use reduces Sunday’s allowance.

**Evidence review** · On 28 December 2026, about 40 seconds from inspecting the five pinned records through checking circuit dates against existing daily examples. This reuses the 27 December primary-source reviews. No live refresh. All listing fields agreed with the corresponding hashed details, [independent review pins](solar-sharer.ts), residential standing class, SAPN and 5000. All list local time and a July–June schedule with no offer end. None supplies structured eligibility. Check access, fees, smart metering and charging rights. Keep separate usage unpriced.

| Revision | Update UTC | Starts at 00:00 UTC | Separate circuit |
| --- | --- | --- | --- |
| AGL1123054SRE3@EME | 2026-12-09 04:45:15.807 | 2026-12-09 | None |
| AGL1175154SRE3@EME | 2026-12-09 04:45:24.748 | 2026-12-09 | Single rate, distributor hours |
| AGL1175153SRE3@EME | 2026-12-09 04:45:16.492 | 2026-12-09 | Three timed blocks |
| OVO1110158SRE3@EME | 2026-06-30 23:13:30.989 | 2026-07-01 | None |
| OVO1110157SRE3@EME | 2026-06-30 23:13:30.896 | 2026-07-01 | Single rate dated 1 July 2023 through 30 June 2024 |

AGL lists Type 4/4a, requires an applicable network tariff and describes reasonable use. The general version also mentions a smart meter and lists a zero export rate. Neither controlled version supplies that credit. The timed circuit has an ambiguous 6:30 am join and some intervals omit weekdays. Its timing and price play no part in the general-use calculation. OVO lists Type 5 before Type 4/4a. Retain the smart meter check and the unknown excess price. Check both retailers’ connection and payment conditions. The only separate dates outside the June examples among the selected daily versions are OVO CL1 and 1st Energy’s 2026 circuit.

**Engineering** · At `5bfd566` the builder routed AGL to the flat offer, neither endpoint passed the daily list and the adapter required P1D. The [daily profiles](../../src/home/daily.ts) now describe period, block, excess, checks and review scope. The [adapter](../../src/ingest/daily.ts) compares the whole detail digest with a trusted selection after listing and scope checks. The worker accepts the review field only for these exact standing revisions. It checks all common circuit dates separately from general availability. Different dates across blocks would require another representation before admission.

The [dated comparison](../../src/home/dated.ts) checks the full local day, season, weekday, clock and [effective rule](../../src/home/solar-sharer.ts) before sharing a tier. Each day gets its own check. The [existing two-day calculation](../../src/home/midday.ts) supplies the quantities. A change even to unrelated detail bytes holds the reviewed split pending another review. This conservative scope matches the existing register. Use the [portable tests](../../test/integration/home/solar-sharer.test.ts) for independent quantities, review withdrawal, vetoes and zero versus absent credits. The [expanded replay](study.mjs) compares the reduced and archived results with the prior audit examples.

About two minutes from the decision to the first expanded replay and another minute through the first full check. Excludes the earlier evidence review, later verification and handover. The production change covers one allowance path, two source shapes, five exact entries and a common circuit date check. Version 17 introduced this comparison. See [current compatibility](../../src/home/README.md#compatibility).

### Origin standing excess rate

**Does an adjacent rate tell the home what it will pay above the allowance?** Only the [reviewed Origin terms](#which-revisions-are-regulated) connect excess use to Solar Soak. The [household example](../../src/home/README.md#origin-standing-solar-sharer) shows the price separately. OVO’s Solar Sponge price stays out. Neither affects the 6 kW connection’s three-hour charging limit.

**Evidence review** · On 28 December 2026, about 40 seconds from inspecting the pinned Origin and OVO general listings and details through the access review. Reused the 27 December reviews without a live refresh. All listing fields matched the hashed details for residential standing electricity on SAPN at 5000. ORI1139976SRE4@EME was updated 30 September at 14:06:48.574 UTC, effective 1 October 2026 at 00:00 UTC without a listed end. Type 4 and 4a, general use only. The single OTHER condition requires smart or digital metering. Confirm area availability. Neither the meter list nor the upgrade option proves access.

The four July–June P1Y bands cover each local day. General use lists $0.31973/kWh at midnight–6 am and $0.53492/kWh at 6–10 am and 4 pm–midnight. The zero rate at noon–3 pm has no listed volume or excess tier. The contract names Solar Soak for use above the daily 24 kWh. That band covers 10 am–noon and 3–4 pm at $0.17875/kWh. Supply lists $1.63682/day. Check connection, payment, paper billing, service and metering charges. Keep GreenPower separate. The listed 2¢ retailer credit depends on eligibility. The government entry grants no entitlement. No sale, bill or annual pick follows.

**Engineering** · At `182cb83` the builder restricted Origin to Battery Earner and the daily adapter rejected the endpoint. The [exact standing profile](../../src/home/daily.ts) now specifies the reviewed OTHER condition and permitted price reference. The [selection](../../src/ingest/catalogue.ts) uses the complete eligibility array digest independently of the Solar Sharer capture digest. Changed or missing access evidence stops projection. The [archive review](solar-sharer.ts) and [reduced fixture](../../test/fixtures/offers/solar-sharer.ts) carry separate pins.

The [daily adapter](../../src/ingest/daily.ts) requires one matching label at the reviewed shoulder hours and a single kWh rate with no listed volume threshold. The price must match the exact revision. It keeps the named price separate from the inline tier. With a valid allowance review and an intact schedule, a missing or duplicate label, wrong hours, changed price, missing unit or tiered shoulder holds the price alone. A missing schedule band still fails validation. Changed bytes need a fresh full review even if the label matches. The [expanded replay](study.mjs) compares the projected rate against the independent [volume study](volume.ts). The [tests](../../test/integration/home/origin-standing.test.ts) check both kinds of withdrawal and prevent transfer to OVO.

About 80 seconds through the first expanded replay and another 100 seconds through verification, excluding handover and commit. Added one reference, one price explanation and no new charging arithmetic. Origin introduced version 18. See [current compatibility](../../src/home/README.md#compatibility).

## What could a home compare?

The measures overlap. Hardware, conditional splits, household examples, permissions and bills answer separate questions. A record counts once per measure, even with several bands or clocks.

| Measure | Of 624 in date | Of 90 with windows |
| --- | ---: | ---: |
| Exact P7 study | 3 | 3 |
| Independent hardware bound | 3 | 3 |
| Conditional volume split | 2 | 2 |
| Recurring P9 household example | 19 | 17 |
| Indicative summer net | 12 | 10 |
| Indicative winter net | 12 | 10 |
| Indicative annual net | 5 | 4 |
| Confirmed battery action permissions | 0 | 0 |
| Priced trace bills | 0 | 0 |

**P7** uses the [pilot home](pilot.ts) with 8 kW solar, 13.5 kWh usable and a Type 4 meter. Among the 90, 78 need confirmation and 12 are excluded by metering or market exposure. The [independent heating and export questions](windows.ts) apply only to the three pinned responses. The trace receives no billing terms.

**P9** uses [compareHome](../../src/home/README.md) with Balanced, 10 kW solar, 32 kWh usable and no corrections. The study start supplies the test catalogue time and the decision instant. Exact membership requires the [worked selection](../../test/fixtures/archived.ts), matching geography, endpoint, ID, revision timestamp and response digest from the pinned manifest. The replay checks the resulting amounts and holds against the portable examples. All nineteen still need eligibility confirmation. The first comparison leaves permissions unknown. In particular, Flow's sales remain visible here even though the P7 home declines market exposure.

| Worked versions with windows | What the household can see |
| --- | --- |
| SolarMax, ZEROHERO, FOUR4FREE and Origin Battery Earner, one general-use version each | Both seasonal nets and an annual estimate, subject to the [household assumptions](../../src/home/README.md). |
| ZEROHERO and FOUR4FREE with controlled load, plus two Origin circuits | General-use days only. Separate circuit consumption is missing from the annual comparison. |
| Two Dodo Solar Sharer versions | Both show general-use days in summer and winter. Retailer credit dates end within the example year. |
| Four OVO Free 4 versions | Conditional charging with a 24 kWh example. Stale retailer credit dates hold the seasonal and annual nets. |
| Flow 4Free and two Happy Hour versions | Conditional sales survive adjusted imports. Net costs stay unpriced. |

The other two examples have flat usage and no recognised window. AGL Standing Offer supplies seasonal and annual estimates. Future X Anytime supplies seasonal nets and ends within the example year. The [AGL Battery Rewards quote](../../src/home/README.md#agl-battery-rewards) has no archived revision and contributes to none of these counts.

**73 window records lack a recurring example in the frozen study.** Throughout the audit below, “unmatched” refers to those 73, including the [dated examples](#additional-dated-coverage). Of these, 57 have only a timed zero tier, nine only timed exports and seven both. The [same shape check](../discovery/population.ts) as the earlier study finds 38 daily 24 kWh noon tiers and two weekend 15 kWh tiers. Another 24 have other import or combined patterns. Matching schedules cannot settle circuit scope, clocks, allowance resets, excess prices or battery rights. The JSON retains these records, their bands and the pilot screen even when the household result is null.

The [13/71 historical replay](coverage.md) keeps its original discovery population and decision instant. The two samples overlap. Never add their counts or interpret the difference as growth in the market.

## Amber Solar Sharer and winter charging

**A household declining wholesale prices can consider this fixed standing offer.** Confirm the smart meter, opt-in and battery charging terms first. Set a local timer on the battery if supported. Amber supplies neither SmartShift nor its app on this plan, and the retailer pays zero for exports. The household would need another way to cover a winter shortfall.

### How dependable is the refill?

Repeat 12 and 13 June 2027 in Adelaide with a 32 kWh usable battery starting at its 2 kWh reserve, 10 kW inverter, 6 kW grid import limit and 95% efficiency each way. The house takes its share first. Assume 4.7 kW of demand from 11 am to 3 pm. Only the last three hours fall within the free period. Keep 8 kWh for the evening and 4 kWh overnight. Use stored solar and free charging only. These are conditional examples for general use, with no paid top-up or assumed permission.

| Each day | House imports in window | Solar into storage | Grid into storage | Demand still to cover later |
| --- | ---: | ---: | ---: | ---: |
| Battery only | 14.1 kWh | 0 | 3.9 kWh | 8.48025 kWh |
| 5 kW solar | 8.25 kWh | 1.95 kWh | 9.75 kWh | 1.44075 kWh |
| 10 kW solar | 2.4 kWh | 3.9 kWh | 9.3964 kWh | 0 |

The connection can import at most 18 kWh in three hours. Without solar, heating leaves (6 − 4.7) × 3 = 3.9 kWh for charging and **6 kWh of the daily allowance goes unused**. The refill delivers 3.51975 kWh later each day. The remaining 8.48025 kWh would need other supply or less demand. A larger battery alone cannot close that gap.

Without solar, covering 12 kWh later requires 12 ÷ 0.95² ≈ 13.2964 kWh into the battery. A steady **1.56 kW** house load in the window leaves enough room. At **1.57 kW** the home falls short by 0.005775 kWh. That boundary illustrates the effect of moving loads, with no allowance for real-world variability. With 10 kW of panels the example June generation suffices. On two sunless days the same system would face the battery-only result. The [two-day calculation](../../src/home/midday.ts) reports each day's gap against the full 12 kWh after stored solar and grid charging losses, even if the battery or inverter is small. [Portable checks](../../test/integration/audit/amber.test.ts).

### Evidence for AMB1127898SRE1@EME

Checked 27 December 2026. [Amber’s fact sheet index](https://www.amber.com.au/factsheets/factsheets) links the SA Power Networks Solar Sharer standing offer by base ID. The current [Energy Made Easy product data](https://www.aer.gov.au/energy-product-reference-data) matched the archived listing field for field and the detail byte for byte using endpoint `amber`, list v1 and detail v3. The [private study](amber.ts) pins the full ID, endpoint, distributor, timestamp and digest. The residential electricity standing revision was updated at `2026-07-01T23:27:23.537Z`, starts at `2026-07-02T00:00:00.000Z` and lists no end.

- **Exposure** · The [original classifier](../../src/interpret/rules.ts) withholds both directions as wholesale at `/brand`. That makes the structured zero tier `verify` and triggers the owner's market veto. Preserve the pilot result. On this exact revision `isFixed` is true and the variation excludes wholesale access. [Amber’s FAQ](https://help.amber.com.au/hc/en-us/articles/47020992588045-Solar-Sharer-3-free-hours-vs-Amber-s-wholesale-offer-what-you-need-to-know) confirms fixed usage rates without wholesale pass-through, no subscription or SmartShift and zero retailer credit. An excess usage charge does not imply market exposure. No wholesale simulation or brand-wide change.
- **Hours and cap** · Both dates fall within the [2026–27 determination](#regulated-solar-sharer-evidence). The LOCAL general-use bands join with an inclusive 14:59 end. The first 24 kWh from noon to 3 pm each day are free. Amber confirms the cap and charges above it. Preserve the source P1D, 0.00 and 0.178756 AUD/kWh excess separately from the flat zero retailer credit. No bill or tax conversion. Recheck after 30 June 2027.
- **Access** · The source lists Type 0 only, excluding the Type 4 pilot independently. [Electricity Retail Code section 11](https://www.legislation.gov.au/F2019L00530/2026-08-08/2026-08-08/text/original/epub/OEBPS/document_1/document_1.html) and Amber describe smart-meter access and affirmative enrolment. Keep the mismatch for verification without remapping meter codes or assuming eligibility. Confirm the applicable tariff, ability to schedule and grid charging rights. The API lists monthly billing while Amber describes quarterly billing for Solar Sharer. Leave billing frequency open.
- **Scope** · The [collector](../../src/ingest/source.ts) still defers Amber. This check uses the separate SA study. A new response needs a fresh review. It supplies no catalogue correction, automatic shortlist entry or pricing approval.

### Amber fixed offer in the household comparison

**Evidence review** · Rechecked on 28 December 2026, about a minute including the pre-change probe. The [sources above](#evidence-for-amb1127898sre1eme) still identify the SA standing offer, fixed usage prices, zero retailer credit, opt-in and loss of automation. Checked sections 11 and 11A of the Electricity Retail Code and table 10.1 of the [2026–27 determination](#regulated-solar-sharer-evidence). The current Energy Made Easy v1 listing matched the archived entry after parsing. The v3 detail matched byte for byte. The archived listing and detail agreed on all listing fields, including SAPN coverage for 5000. The API’s trailing brand space is trimmed by the existing parser. Neither the meter nor billing discrepancy is resolved.

The single July–June general-use schedule has four P1D bands, no separate circuit and no incentive. The flat P1Y retailer entry lists $0.00/kWh with no volume threshold or dates. Direct debit is the only listed payment option. Check dishonour, connection and disconnection fees. Optional GreenPower is outside the example. The source prices retain their original precision. Recheck the full capture and retailer terms on refresh.

**Engineering** · At `e23d843` the daily endpoint list rejected Amber and the [historical interpretation](../../src/interpret/rules.ts) withheld both schedules. The [exact revision](../../src/home/daily.ts) now permits a separate fixed-price review. [Projection](../../src/ingest/daily.ts) requires the historical brand screen in both directions and checks the fixed flag, full variation, credit structure, billing and payment fields. It checks the raw import schedule using the existing daily rules. The reviewed digest is supplied separately for pricing and the allowance. The [expanded replay](study.mjs) uses the [archive review](amber.ts) and cross-checks both days against the independent audit. [Portable inputs](../../test/fixtures/offers/solar-sharer.ts) have their own digest.

One exact reference, one new explanation of exposure and effort, no new timer or calculation. The [worker](../../src/home/catalogue.ts) rejects a substituted meter, inconsistent credit or split without a pricing review. See [withdrawal behaviour](../../src/home/README.md#amber-fixed-standing). The pilot exclusion, automatic collection policy and two frozen selections are unchanged. About 70 seconds through the first expanded replay and another three minutes through checks and review, excluding documentation and commit.

### Coverage of all 73 unmatched records

The [replay](study.ts) counts **57 import only + 9 export only + 7 both = 73**. All have an investigation or an explicit hold. Of 64 with import windows, **60** have physical examples and **55** have conditional splits, including Amber's independent example. Five have conflicting hours. Two ENGIE subscriptions require a monthly balance and retailer control. Two excluded Flow records have independent export comparisons only. All **16** with timed exports have a one-kWh comparison. Five of the seven combined records also appear under resets or missing volumes. Count each record once per measure. The 17 worked window records, historical pilot screens, permissions and bill counts are unchanged.

## Free charging or keeping solar for evening exports

**Can free charging release a morning solar kWh for sale without leaving the home short?** On 12 June 2027 in Adelaide, four of the seven unmatched records with both features support that conditional comparison. With half the panels, only the two Origin versions do. With a smaller battery, selling directly can still work when waiting cannot.

Use the [June heating day](../../src/home/midday.ts), 10 kW solar, 32 kWh usable, a protected 2 kWh, 6 kW import limit and 10 kW inverter and export limit. Start at reserve. The home uses 4.7 kW from 11:00 to 15:00. Keep 8 kWh for 16:00–20:00 and 4 kWh for midnight–04:00. At 95% efficiency each way the battery needs 12 ÷ 0.95² ≈ 13.2964 kWh of AC input for those loads. The house takes its share of the free general-use tier first. Assume separate controlled-load charges and no paid top-up.

| Alternative for the same day | Morning solar for later home use | Free grid charging for later home use | Solar exported |
| --- | ---: | ---: | --- |
| Keep all solar for the home | 3.9 kWh | 9.3964 kWh | None |
| Sell directly | 2.9 kWh | 10.3964 kWh | 1 kWh during 09:00–11:00 |
| Keep that kWh for the evening | 2.9 kWh | 10.3964 kWh | 0.9025 kWh during 20:30–21:00 |

The last route stores one additional solar kWh at the charger. No grid energy is sold. All three routes leave the same reserve after the night. This is a marginal test of scheduling and energy origin, independent of the usual preset sale fraction. It assumes the inverter can schedule the actions and the retailer accepts the origin accounting. Confirm grid charging, export limits, metering, eligibility and direct and stored-solar rights separately. A mixed battery alone cannot prove origin. No credits here include wear or establish a bill.

- **5 kW solar, 32 kWh usable** · The morning produces 1.95 kWh. After heating, 3.25 kW of grid capacity remains. Three hours allow 9.75 kWh. Even keeping all the solar leaves 1.44075 kWh of later use uncovered. Four hours allow 13 kWh, enough for the 12.3464 kWh refill after diverting one kWh. On Origin the house and battery then share 11 + 12.3464 kWh of the 28 kWh allowance.
- **10 kW solar, 15 kWh usable** · Direct sale needs 2 + 12 ÷ 0.95 ≈ 14.632 kWh of capacity. Waiting requires another 0.95 kWh stored before discharge. Preserve reserve and consider direct sale only. A zero direct rate gives no extra credit for taking the additional grid kWh.

### What changes the credit

Assume the kWh is already spare if the charging example is held. These are alternative credits for that one kWh. Compare the evening credit after losses with the forgone morning credit. Use the remaining qualifying export balance after all other sales, including any eligible direct solar. An unknown balance leaves a set of scenarios.

| Earlier qualifying sales | Morning credit | Evening credit | Change from waiting |
| --- | ---: | ---: | ---: |
| AGL Three for Free, quoted rate for this sale only | 0¢ | 13.5375¢ | +13.5375¢ |
| Origin Battery Charge, 1 kWh of peak allowance left | 2¢ or 3¢ | 9.9275¢ | +7.9275¢ or +6.9275¢ |
| Origin, 0.5 kWh left | 2¢ or 3¢ | 6.7075¢ | +4.7075¢ or +3.7075¢ |
| Origin, exhausted | 2¢ or 3¢ | 2.7075¢ | +0.7075¢ or −0.2925¢ |
| Flow 4Free, unused 15 kWh tier | 0¢ | 18.05¢ | +18.05¢ |
| Flow, 14.5 kWh sold | 0¢ | 12.0125¢ | +12.0125¢ |
| Flow, 15 kWh sold | 0¢ | 4.5125¢ | +4.5125¢ |

### Evidence for the seven revisions

Checked 27 December 2026 against the seven public Energy Made Easy listings below at the study postcode. The [adapter](combined.ts) requires the archived SA Power Networks residential market revision, endpoint, update time and digest. The [schedule check](surplus.ts) uses local time, inclusive source ends, the previous day's overnight band and the full June date. Keep the original fields and holds.

- **AGL Three for Free** · [AGL1175228MRE2](https://www.energymadeeasy.gov.au/plan?id=AGL1175228MRE2&postcode=5000), [AGL1175233MRE2](https://www.energymadeeasy.gov.au/plan?id=AGL1175233MRE2&postcode=5000) and [AGL1175234MRE3](https://www.energymadeeasy.gov.au/plan?id=AGL1175234MRE3&postcode=5000). All list noon–15:00, 24 kWh daily and 15¢/kWh at 17:00–21:00. [AGL's SA guidance](https://www.agl.com.au/discover/home/renters-guide-to-free-elec) supports noon while the [product page](https://www.agl.com.au/residential/energy/compare-plans/three-free-plan?cide=dis-C1006139) shows 11:00–14:00. Preserve the [existing hold](#consecutive-winter-days-on-agl) on the first revision. The other two use noon conditionally. Check the [SA feed-in terms, section 1](https://www.agl.com.au/content/dam/digital/agl/documents/terms-and-conditions/energy/agl-solar-feed-in-terms-nsw-qld-sa-010726.pdf#page=4) including the qualifying generator and 10 kVA per phase inverter or export limit. An example in kW cannot establish compliance.
- **Origin Battery Charge** · [ORI1202136MRE1](https://www.energymadeeasy.gov.au/plan?id=ORI1202136MRE1&postcode=5000) and [ORI1202137MRE2](https://www.energymadeeasy.gov.au/plan?id=ORI1202137MRE2&postcode=5000). Use the [reviewed 11:00–15:00 import allowance](#zero-tiers-without-a-listed-volume). [Origin](https://www.originenergy.com.au/solar/battery-plans/origin-battery-charge/) describes 11¢/kWh from 18:00–21:00 and a standard rate after 10 kWh. The exact listings average 10 kWh per day over the bill. Assume a remaining **billing-period** balance without a midnight reset. Both show 2¢ outside in the rate field but 3¢ for outside and excess in the description. Use 3¢ for excess only as a hypothesis. Once the peak balance runs out, the disputed direct rate reverses the choice. Verify both rates and the balance before scheduling. [Battery exports](https://www.originenergy.com.au/terms-and-conditions/origin-battery-charge-terms-and-conditions/) need their own setup even if automatic charging is enabled.
- **Flow 4Free** · [FP11199364MRE1](https://www.energymadeeasy.gov.au/plan?id=FP11199364MRE1&postcode=5000) retains the Type 0 meter exclusion and unresolved imports. [FP11199377MRE1](https://www.energymadeeasy.gov.au/plan?id=FP11199377MRE1&postcode=5000) requires an EV, solar, battery and smart meter. Its adjusted imports trigger the pilot market veto. Both zero tiers need verification. [Flow](https://flowpower.com.au/residential/flow-power-4free/) describes separate 8 kWh hourly credits from 11:00–15:00, no carry and a 32 kWh total. Keep purchases unpriced. For 17:30–21:30 use the first 15 kWh at 20¢/kWh then 5¢, with zero outside. The overlapping bands share one daily tier. The [SA index](https://flowpower.com.au/residential/pricing/sa-energy-fact-sheets/) links other IDs. No meter correction or sign-up conclusion follows.

The [evidence tests](../../test/integration/audit/combined.test.ts), [household tests](../../src/home/midday.test.ts) and worker cover the alternative flows and credits. Inspect `combined.samples` for the two solar sizes and smaller battery and `combined.exportOnly` for the independent price cases. Five of these seven records already appear under `resets` or `volume`. The two Flow exclusions remain outside the charging examples. The seven complete the **16 unmatched timed exports** alongside the [nine below](#when-to-sell-spare-solar). No additional catalogue entries, permissions or priced bills.

## When to sell spare solar

**At 4 pm in Adelaide, the answer changes with the clock.** With one spare kWh in the half hour starting at 16:00, the listed CovaU clock puts a January sale outside the 2¢ period. A June sale already earns 2¢. GloBird's 2¢ period includes that half hour on both days. A solar-only household needs actual surplus during the paying hours. Check late afternoon generation after household demand. The [standard example days](../../design/README.md#suggested-days) have no solar after 16:00, so this is a separate test for a home with later production.

**What would a battery change?** Compare selling that one AC kWh directly with exporting 0.9025 kWh at 20:30 after 95% efficiency each way. Assume room in the battery, sufficient inverter and connection capacity, household needs and reserve already covered, and both routes eligible for the quoted rates for this amount only. No grid refill. The difference is the change in feed-in credit before wear or any additional costs. It says nothing about the value of displacing household purchases or the total bill. If the battery cannot sell, only the direct column matters.

| Offer and number of revisions | Paying hours in Adelaide, end exclusive | Direct at 16:00 | Stored at 20:30 | Change from waiting |
| --- | --- | ---: | ---: | ---: |
| EVMax (1), January | 16:30–23:30 | 0¢ | 1.805¢ | +1.805¢ |
| Same EVMax, June | 15:30–22:30 | 2¢ | 1.805¢ | −0.195¢ |
| EASYEV (2) | 16:00–23:00 | 2¢ | 1.805¢ | −0.195¢ |
| Happy Hour (2) and Battery + Solar + EV (2), first tier available | 17:30–21:30 | 0¢ | 31.5875¢ | +31.5875¢ |
| Happy Hour Plus (2), first tier available | 17:30–21:30 | 0¢ | 36.1¢ | +36.1¢ |
| Same six Flow versions after 15 kWh of qualifying exports | 17:30–21:30 | 0¢ | 9.025¢ | +9.025¢ |

**Earlier exports can use the higher rate.** At 14.5 kWh already sold inside the window, only 0.5 kWh remains in the first tier. The other 0.4025 kWh earns 10¢/kWh. The resulting credit is 21.525¢ on Happy Hour or 24.025¢ on Plus. After 15 kWh the difference between the two rates disappears. Count each qualifying kWh once, including direct solar if it qualifies. A different balance, origin restriction or unconfirmed order can change the answer.

### Evidence for the nine revisions

Checked 27 December 2026. The links below are the exact Energy Made Easy listings viewed for postcode 5000. The [private adapter](surplus.ts) pins the archived SA Power Networks market revisions by endpoint, full ID including `@EME`, update time and response digest. It checks the inclusive end minute, all seven days, previous-day carry, absolute dates and Adelaide conversion on 12 January and 12 June 2027. The same CovaU detail is the sole export-only case among the [earlier thirteen](coverage.md). The seven other unmatched timed exports have zero import tiers too, comprising three AGL, two Origin and two Flow records. They stay outside these nine.

- **[CovaU EVMax](https://www.energymadeeasy.gov.au/plan?id=COV1117615MRE3&postcode=5000)** · COV1117615MRE3. Both P1D bands run from 1 July 2026 through 30 June 2030. The offer starts in October 2026. The clock field says AEST. [CovaU](https://www.covau.com.au/ev-plans/) and the listing describe 4–11 pm and zero otherwise. Confirm the meter clock before setting a timer. If 4 pm means local time, the January result becomes the June result. Check smart metering. The EV charging allowance supplies no export volume.
- **GloBird EASYEV** · [GLO1221660MRE1](https://www.energymadeeasy.gov.au/plan?id=GLO1221660MRE1&postcode=5000) and [GLO1221661MRE1 with controlled load](https://www.energymadeeasy.gov.au/plan?id=GLO1221661MRE1&postcode=5000). The undated P1Y zero band covers only 23:00–23:59. Preserve the 960 missing minutes. Both EME listings explicitly describe 0¢ at all other times. Use that wording only for the separate noon example, which gives a conditional 1.805¢ gain from waiting. The 16:00 comparison needs no gap assumption. Check the smart meter and [EV access](https://www.globirdenergy.com.au/energy-saver/easy-ev/) including charging at home. Separate controlled-load consumption remains outside the example.
- **Flow Happy Hour** · [FP11199031MRE2 single](https://www.energymadeeasy.gov.au/plan?id=FP11199031MRE2&postcode=5000) and [FP11199034MRE2 time of use](https://www.energymadeeasy.gov.au/plan?id=FP11199034MRE2&postcode=5000). The P7 Type 4 pilot excludes both against Type 0. Imports remain unresolved. The [retailer index](https://flowpower.com.au/residential/pricing/sa-energy-fact-sheets/) marks Happy Hour closed to new customers and links earlier revisions. Keep the archived examples for comparison only.
- **Flow Happy Hour Battery + Solar + EV** · [FP11199061MRE2 single](https://www.energymadeeasy.gov.au/plan?id=FP11199061MRE2&postcode=5000) and [FP11199062MRE2 time of use](https://www.energymadeeasy.gov.au/plan?id=FP11199062MRE2&postcode=5000). Also closed to new customers. Require all three systems and a smart meter. A solar-only household cannot use these versions. The P7 owner vetoes market exposure. Both explicitly adjust imports.
- **Flow Happy Hour Plus** · [FP11215332MRE1 single](https://www.energymadeeasy.gov.au/plan?id=FP11215332MRE1&postcode=5000) and [FP11215331MRE1 time of use](https://www.energymadeeasy.gov.au/plan?id=FP11215331MRE1&postcode=5000). The matching [single](https://flowpower.com.au/residential/wp-content/uploads/Flow_Power_SA_SA_Power_Networks_Home_Happy_Hour_Plus_Generally_Available_Single_Rate_FP11215332MRE1.pdf) and [time-of-use](https://flowpower.com.au/residential/wp-content/uploads/Flow_Power_SA_SA_Power_Networks_Home_Happy_Hour_Plus_Generally_Available_TOU_FP11215331MRE1.pdf) fact sheets include smart meters despite Type 0 in both records. Keep the historical meter exclusions reproducible and check access separately. [Flow's trial terms](https://flowpower.com.au/residential/battery-happy-hour/) describe owner-scheduled stored solar, adjusted purchases, a possible two-way network tariff and joining by 31 December 2026. The January and June examples assume earlier enrolment. The July 2027 listed end does not guarantee sign-up until then.

All six Flow records have 240 minutes of overlapping prices. The descriptions support successive rates, first 15 kWh at 35¢ or 40¢, then 10¢, with zero outside. The first block says P1D. The EV pair has P1D throughout. The other four have P1Y on the balance and outside bands. Preserve those periods and test a daily first tier only. Keep the [worked sales rule](../../src/home/sales.ts) and its stricter catalogue checks unchanged. No direct or stored permission, meter correction, whole-plan price or dispatch follows from these examples.

The [portable tests](../../test/integration/audit/surplus.test.ts) compare [surplusKWh](../../src/home/surplus.ts) against the incremental credit from two calls to `eveningSale` and check missing prices, elapsed dates and revision changes. In the private JSON, inspect `surplus`, `exportBands`, `pilotExclusions` and `pilotVetoes` together. All six excluded Flow records remain visible. Both EASYEV records and EVMax still need confirmation.

## Worked Dodo Solar Sharer revisions

Checked 27 December 2026. The current [Energy Made Easy product data](https://www.aer.gov.au/energy-product-reference-data) for endpoint `dodo` matched both 26 December list entries field for field and both detail responses byte for byte. Use list version 1 and detail version 3 with the full IDs below. The [private replay](study.mjs) pins the response digests independently of the [portable examples](../../test/fixtures/offers/dodo.ts). Keep the original responses private.

| SA Power Networks residential standing offer | Updated UTC | Effective from UTC, no listed end | General-use noon tier, before uplift |
| --- | --- | --- | --- |
| DOD1110329SRE1@EME | 2026-06-30T14:07:35.996Z | 2026-07-01T00:00:00Z | 24 kWh daily, then $0.178756/kWh |
| DOD1212809SRE1@EME | 2026-10-20T02:44:24.439Z | 2026-10-20T00:00:00Z | Zero rate, volume and excess price absent |

Both contracts identify standing terms, Type 4 or 4a metering and a specific Solar Sharer free period in the general-use rate description. Each has a daily local schedule covering 12:00 through 14:59 inclusive. [Dodo's standing prices](https://www.dodo.com/price_var) effective 1 July 2026 confirm the SAPN Solar Sharer hours, daily 24 kWh threshold, opt-in requirement and continued controlled-load charges. Supply and the three paid general-use rates on each revision agree with the GST-inclusive table after the illustrative uplift and rounding. [Dodo's residential index](https://www.dodo.com/energy/price-fact-sheet-search?postcode=5000&customerType=res) links only the first base ID. The second revision has its own EME contract and a separate distributor-timed circuit at $0.20227/kWh before uplift from 1 July 2026 through 30 June 2027. Its offer starts in October.

Apply the [Code and AER determination](#regulated-solar-sharer-evidence) to general use on each verified revision. The [private builder](../../src/home/README.md#private-build) requires listing agreement and checks the class, network, pricing model and circuit. The [adapter](../../src/ingest/dodo.ts) then checks the reviewed digest. A changed capture needs a new review. The worker receives the decision separately from the listed quantity and excess price. In the replay, compare `household.solarSharer` with `freeImport` and `importBands`. The controlled version retains both nulls. Its first Wh of household use beyond the guarantee holds the day. Neither the other version's excess price nor the adjacent Solar Sponge band resolves it.

The [household tests](../../test/integration/home/dodo.test.ts) use the Adelaide decision date for both seasonal examples. The minimum expires after 30 June 2027. Only the first revision has an independent listed tier. Fees, opt-in, smart meter configuration, network tariff, charging rights and retailer credit eligibility still need checking. The 1¢ direct solar credit has its own end date of 30 June 2027. No whole-home controlled-load annual amount, battery permission or trace bill follows.

## Winter charging after heating

**A household can run out of connection capacity long before it uses a 24 kWh tier.** With a battery alone, heating at 4.7 kW on a 6 kW connection leaves 1.3 kW for charging. Over three hours that gives **3.9 kWh in and 3.51975 kWh back** at 95% efficiency each way. The house takes 14.1 kWh. Even charging continuously leaves 6 kWh of the tier unreachable. A longer weekend window can leave less for the battery because the house uses the entire smaller tier.

The [private replay](midday.ts) asks a separate question about 40 of the 73 records without an exact household example. It uses the [shared June calculation](../../src/home/midday.ts) and [portable checks](../../test/integration/audit/midday.test.ts). These results sit under `midday` in the study output. They add no catalogue entries, P7 studies, permissions, approvals, prices or bills.

| Evidence on the captured revision | Daily noon | Weekend |
| --- | ---: | ---: |
| Records with a single listed zero tier, P1D and explicit KWH | 38 | 2 |
| Structured LOCAL / fixed AEST | 32 / 6 | 2 / 0 |
| General only / separate controlled load listed | 20 / 18 | 1 / 1 |
| Inclusive end produces continuous Saturday and Monday schedules | 38 | 2 |
| Positive second price with explicit KWH and no further volume | 38 | 2 |
| Daily quantity mentioned in band or incentive wording | 18 | 2 |
| Primary or general usage, or controlled-load exclusion, mentioned in incentive | 12 | 2 |
| Conflicting incentive hours | 4 | 0 |
| Physical example at the structured hours | 38 | 2 |
| Conditional split with household use first | 34 | 2 |
| Zero tier on Monday | 38 | 0 |

**Hours.** Use Saturday 12 June and Monday 14 June 2027, within the revisions' listed dates. The EME source ends at 14:59 or 15:59. Including the final minute joins the adjacent bands without a gap or overlap. The structured daily window is noon–3 pm local or **11:30 am–2:30 pm Adelaide time** under fixed AEST in June. Each leaves an hour of the 11 am–3 pm load outside. Fixed AEST leaves half an hour on each side. Two AEST records mention possible local adjustment. Eight LOCAL records qualify daylight saving by meter type. These notes still need checking before setting a timer. Both weekend windows run 10 am–4 pm local on Saturday and Sunday only.

**How much evidence supports the volume?** All 38 show a 24 kWh first tier. Six repeat a daily quantity in the band description and eight in a primary-load incentive with reasonable-use wording. Four more have incentives with incompatible hours, two starting at 11 am and two at 11 pm. Keep the structured physical question for these four and withhold the split. The other twenty have no matching daily quantity in the checked text. The two weekend records describe 15 kWh per day on general usage. These are narrow checks of the pinned sample. Silence cannot confirm the reset, circuit or battery rights. The second prices remain separate decimal strings in the local output. No price is applied to a volume.

### Which limit matters?

The [P9 monthly day](../../src/home/day.ts) uses 32 kWh usable, 2 kWh reserve, a 10 kW inverter and 12 kWh of later demand. Take grid energy for home use only. Test the first tier as a fresh daily allowance shared across all general usage in the window. Reserve the house's share before considering a refill. A separate controlled load is outside the example. Keep the owner preference at `ask` and permission unknown. The figures below apply only where the split is shown.

| June day · AC kWh | House in window | House outside window | Physical grid input ceiling | Useful first-tier charging | House above tier |
| --- | ---: | ---: | ---: | ---: | ---: |
| Daily, battery only, 1 kW | 3 | 1 | 15 | 13.2964 | 0 |
| Daily, battery only, 4.7 kW | 14.1 | 4.7 | 3.9 | 3.9 | 0 |
| Daily, 10 kW solar, 4.7 kW | 2.4 | 0.8 | 15.6 | 9.3964 | 0 |
| Weekend, battery only, 1 kW | 4 | 0 | 31.5789 | 11 | 0 |
| Weekend, battery only, 4.7 kW | 18.8 | 0 | 17.2 | 0 | 3.8 |
| Weekend, 10 kW solar, 4.7 kW | 3.2 | 0 | 26.8 | 9.3964 | 0 |

- **Battery alone.** At **3.75 kW** for four hours the home uses all 15 kWh on Saturday. Just below that threshold each 0.01 kW reduction releases 0.04 kWh for the battery. Charging earlier could move heating into the second price. It cannot create more first-tier energy. At 1 kW the weekend window has 32 kWh of connection room, but only 30 ÷ 0.95 kWh fits above reserve and only 11 kWh is left in the first tier.
- **With solar.** June production of 19.5 kWh gives 3.9 kW during each heating hour. The home imports 0.8 kW and puts 3.9 kWh of other solar into storage. Each window can cover the remaining 12 ÷ 0.95² − 3.9 ≈ **9.3964 kWh**. Less sun can reverse that result. The example keeps the hour with morning surplus clear of simultaneous grid charging.
- **Conditions.** The ceiling allows for inverter use, connection headroom and storage room after the planned solar charge. Useful input also respects later demand and a charging veto. No paid top-up, chronological allocation, outage promise or saving is inferred. For these two shapes the [national sample](../discovery/national.md#next-comparison-decision) supplies no matching record on another network.

## Seasonal AEST charging

The following audit tests the listed hours as a hypothesis across eight revisions. See the [SRE2 review](#engie-sre2-hours-review) before relying on any hours. The household comparison withholds the free split.

**A battery-only home could get 6.81 kWh back later by following the four-hour window, or 3.52 kWh with one fixed Adelaide timer.** With 10 kW of solar, the shorter timer can cover the whole useful refill in June and July. In May and August it misses the only useful half-hour. These are independent examples on the [same household assumptions](#which-limit-matters). They assume a fresh general-use allowance, household imports first and permission still unknown.

### When to change the timer

All eight [seasonal records](seasonal.ts) use fixed AEST. Their seasons start on the first of the month. Adelaide changes clocks on different dates. Start the year at **11:30–15:30 local**. The [portable tests](../../test/integration/audit/seasonal.test.ts) check UTC instants and Adelaide hours on both sides of each change. Times here exclude the end.

| 2027 dates | Active AEST window | Adelaide timer | Heating outside |
| --- | --- | --- | --- |
| 1 January–3 April | 11:00–15:00 | 11:30–15:30 | 11:00–11:30 |
| 4–30 April | 11:00–15:00 | 10:30–14:30 | 14:30–15:00 |
| 1 May–30 September | 12:00–16:00 | 11:30–15:30 | 11:00–11:30 |
| 1–2 October | 11:00–15:00 | 10:30–14:30 | 14:30–15:00 |
| 3 October–31 December | 11:00–15:00 | 11:30–15:30 | 11:00–11:30 |

A fixed **11:30–14:30** timer fits both windows. Leaving a four-hour local timer unchanged would put one hour outside the listed zero tier when the window moves. The example avoids those purchases. It holds the 11:00–15:00 load at 4.7 kW even on the summer test dates to isolate the timing effect. The lighter case uses 1 kW. Neither is a forecast.

### How much can the battery use?

With no solar, **16.45 kWh** of heating falls inside either window and **2.35 kWh** outside. At the 6 kW connection limit, the charger can take 1.3 kW for 3½ hours and 6 kW for the remaining half-hour. That gives **7.55 kWh** of input and uses the last of the 24 kWh tier. With the shorter timer the house still takes 16.45 kWh from the tier, leaving 3.65 kWh unused after charging. At 1 kW of demand the later 12 kWh load limits useful input to about 13.2964 kWh with either full window.

| 4.7 kW load · AC kWh per example day | Follow window | Fixed three hours | Delivered from grid refill, adjusted / fixed |
| --- | ---: | ---: | ---: |
| Battery only | 7.55 | 3.9 | 6.813875 / 3.51975 |
| With solar, May or August | 3 | 0 | 2.7075 / 0 |
| With solar, June | 9.3964 | 9.3964 | 8.48025 / 8.48025 |
| With solar, July | 8.9964 | 8.9964 | 8.11925 / 8.11925 |
| With solar, April or September | 0 | 0 | 0 / 0 |

The [monthly calculation](../../src/home/midday.ts) uses 95% efficiency each way. It reserves surplus solar for later demand and avoids grid charging while there is surplus generation. In May and August only **15:00–15:30** remains for the grid refill. In June, solar supplies 3.9 kW during heating and provides another 3.9 kWh for storage. The home imports 2.8 kWh in the window and 0.4 kWh outside. Three hours already allow 15.6 kWh of grid input against a need of just 12 ÷ 0.95² − 3.9 ≈ 9.3964 kWh. Less sun or different load timing could change the value of adjusting the timer.

### Evidence and limits

- The eight ENGIE revisions are a subset of the 24 other import or combined records. They remain in that denominator. All eight require a smart meter and four specify home business customers only. Four list a separate controlled load. The calculation covers general use only. Eligibility needs confirmation on all eight.
- The two all-week first tiers each list 24 KWH and P1D. **Only the active season contributes.** Both descriptions and the terms support the AEST reading with inclusive EME end minutes. Neither the descriptions nor an incentive independently establishes a daily reset or battery access. Each second rate has an explicit KWH unit and no further volume. The replay preserves its decimal string without pricing any imports.
- **Overnight hold.** Under the [P3 starting-day convention](../../src/billing/schedule.ts), the October–April 23:00–05:59 band carries into 1 May, overlapping the new rate for six hours. On 1 October there is no carry from September, leaving a six-hour gap. Both start at midnight AEST. Check the retailer's rollover rule before pricing either day. The adjacent daytime bands join across 10:00–17:00 AEST on every sampled date.
- The study JSON keeps these twelve dates per record under `seasonal`, separate from `midday`. All eight support the physical and conditional examples. Together the midday and seasonal checks cover 48 of the 64 unmatched import records physically and 44 conditionally. No additions to the exact household, P7, permission or bill counts. The [national sample](../discovery/national.md#next-comparison-decision) contains no exact seasonal pair.

### ENGIE SRE2 hours review

**Can the extra half-hour after heating be counted as free?** Leave it unpriced. Even the fixed timer begins outside the regulated period. Ask ENGIE which clock it bills on these exact references, whether the four-hour tier applies in addition to the local protection and how any earlier imports count towards the daily cap.

**Evidence review** · 28 December 2026, about two minutes including the initial projection probe. Both residential standing electricity listings matched every corresponding field in their pinned 26 December details, including SA Power Networks and 5000. The live [Energy Made Easy product data](https://www.aer.gov.au/energy-product-reference-data) at endpoint `engie` matched both list v1 entries after parsing and detail v3 responses byte for byte. Both start at `2026-07-02T00:00:00.000Z` with no listed end.

| Exact reference | Updated UTC | Separate controlled load |
| --- | --- | --- |
| ENG1118352SRE2@EME | 2026-07-01 23:13:19.116 | None listed |
| ENG1118351SRE2@EME | 2026-07-01 23:13:19.027 | Three undated time-of-use blocks |

Both list Types 4, 4a, 5 and 6. The explicit eligibility condition requires a remotely read smart meter. Confirm it even if the meter type appears in the list. The same-name ENG1118353SRE1 and ENG1118354SRE1 start 1 July and list only Types 4 and 4a. The four SOHO revisions add a home-business restriction. None of those six inherits this review.

Only the pricing model and separate blocks differ between the SRE2 contracts. The separate circuit lists peak, off-peak and Solar Sponge, each P1D with no start or end date. Solar Sponge lists 0.1267 AUD/kWh at 09:00–17:00 AEST. Leave that circuit out of the general-use comparison. Each general season has a single daily supply charge of 1.6368 AUD and four all-week bands. The zero bands list 24 KWH at 0.00 then 0.1787 AUD/kWh, P1D, 11:00–14:59 October–April and 12:00–15:59 May–September. The descriptions and billing terms agree on AEST. Neither contract lists an incentive explaining the extra time.

**Why the hold remains**

- [ENGIE’s Solar Sharer guide](https://engie.com.au/help-centre/understanding-the-solar-sharer-offer) identifies its regulated residential offer, smart meter and daily 24 kWh cap. It describes at least three hours but also says standard rates apply outside three hours. It does not identify these exact revisions or explain how it would bill the fourth hour.
- The [Code and determination](#regulated-solar-sharer-evidence) protect the first 24 kWh in the **12:00–15:00 local** period on a covered SAPN offer through 30 June 2027. The [joint compliance bulletin](https://www.aer.gov.au/system/files/2026-05/ACCC_AER%20joint%20compliance%20bulletin_%20Electricity%20Retail%20Code%20v2_1.pdf#page=7) confirms the clock. On 4–30 April the listed tier ends at 14:30, missing the last half-hour. When the listed hours surround 12:00–15:00, counting pre-noon use against a single 24 kWh balance could leave less than the protected quantity available at noon.
- Keep that regional minimum visible separately. The name, standing class and longer listing leave the conflict unresolved. Do not merge the hours, stack allowances, treat the excess rate as a price for disputed time or extend the determination into July. The [overnight hold](#evidence-and-limits) also remains. Recheck the complete listings, details, tariff terms and determination on refresh.

**Engineering** · At `11a24fa` both failed the single daily endpoint check. One new [dated timer comparison](../../src/home/README.md#engie-seasonal-timers) now covers two references. It reuses the clock conversion and monthly charging calculation, separating the regional reference from verified membership. The [private builder](../../src/ingest/timer.ts) and [worker validation](../../src/home/catalogue.ts) check the two-season schedule and exact revision scope. The [portable pair](../../test/fixtures/offers/timer.ts) and [expanded replay](study.mjs) have separate full-detail review pins. The replay checks both solar timer options against the audit on all twelve dates, omitting its hypothetical allocation. [Independent household expectations](../../test/integration/home/timer.test.ts) cover both clock changes, tariff changes, circuit choice and the charging veto. No new indicative split, permission or price. About two minutes through the initial expanded replay and a further two through tests and review, excluding handover and commit.

### ENGIE home business and meter variants

**Which timer can I use if I work from home?** Confirm the tariff and customer class first. [ENGIE’s guide](https://engie.com.au/help-centre/understanding-the-solar-sharer-offer) excludes business customers. The four SOHO listings are residential with an additional OTHER requirement restricting them to home businesses. Neither source settles whether a particular home business qualifies. Show both checks and withhold the split. The six added references give the same [physical limits](../../src/home/README.md#engie-seasonal-timers) as the original pair.

**Checked 28 December 2026** · The [Energy Made Easy feed](https://www.aer.gov.au/energy-product-reference-data) ENGIE v1 page 3 and six v3 details matched the capture byte for byte. All six list residential standing electricity on SAPN including 5000 with a smart meter required. Dates below are UTC in 2026. Starts are at midnight with no listed end. The controlled version in each pair has three timed blocks separate from general use.

| General ID and update before @EME | Controlled ID and update | Start | Meters | Home business only |
| --- | --- | --- | --- | --- |
| ENG1118353SRE1 · 30 Jun 14:07:36.481 | ENG1118354SRE1 · 30 Jun 14:07:35.487 | 1 Jul | 4, 4a | No |
| ENG1118355SRE3 · 21 Sep 06:29:48.236 | ENG1118356SRE3 · 21 Sep 06:29:48.046 | 21 Sep | 4, 4a, 5, 6 | Yes |
| ENG1118357SRE2 · 21 Sep 06:29:48.338 | ENG1118358SRE2 · 21 Sep 06:29:48.340 | 21 Sep | 4, 4a | Yes |

Both descriptions, terms, seasons, P1D blocks and prices match the [prior schedule](#engie-sre2-hours-review). ENGIE still describes standard rates outside three hours. The [AER determination](#regulated-solar-sharer-evidence) fixes the SAPN reference at noon–3 pm local through 30 June 2027. No reconciliation of the four AEST hours, cap, battery access or overnight joins was found. Keep the regional reference independent and recheck on refresh.

**Upkeep** · About 30 seconds checking sources and roughly 80 seconds through verification, excluding documentation and commit. One extension to the [private access check](../../src/ingest/timer.ts), meter and SOHO validation, an optional restriction in the response and one invalid worker case. Each addition required exact dates, meters, circuit and access, [reduced data](../../test/fixtures/offers/timer.ts), both review pins, replay selection and [independent expectations](../../test/integration/home/timer.test.ts). No new routing, clock conversion or charging arithmetic. [Expanded replay](study.mjs) checks all 96 dates across eight references.

## Consecutive winter days on AGL

**Yesterday’s use leaves today’s 24 kWh intact on AGL Solar Sharer.** The household and battery share the same general-use allowance from noon to 3 pm each day in Adelaide. On the two June heating days, a battery-only home can put 3.9 kWh into the charger each day and get about 7.04 kWh back in total.

### Regulated Solar Sharer evidence

Checked 27 December 2026. The owner accepted the daily allowance for the three South Australian AGL Solar Sharer standing offers below.

- [Electricity Retail Code, sections 11A and 18](https://www.legislation.gov.au/F2019L00530/2026-08-08/2026-08-08/text/original/epub/OEBPS/document_1/document_1.html) protects the first 24 kWh during each day's free period for the regulated offer. The [ACCC and AER bulletin, pages 6–7](https://www.aer.gov.au/system/files/2026-05/ACCC_AER%20joint%20compliance%20bulletin_%20Electricity%20Retail%20Code%20v2_1.pdf#page=7) explains that a retailer may also waive charges above this quantity. A minimum alone supplies no excess rate.
- The [AER 2026–27 determination, table 10.1](https://www.aer.gov.au/system/files/2026-05/AER%20-%20Final%20determination%20-%20Default%20market%20offer%202026%E2%80%9327.pdf#page=102) sets **12:00–15:00** for SA Power Networks and **11:00–14:00** for Ausgrid, Endeavour Energy, Essential Energy and Energex. Use local wall time at the premises throughout daylight saving. The [shared rule](../../src/home/solar-sharer.ts) covers 1 July 2026 through 30 June 2027. Check the next determination before extending it.
- [AGL's Solar Sharer terms and FAQ](https://www.agl.com.au/residential/energy/solar-sharer-offer?cidi=AGL-B1004591) confirm the daily quantity, SA hours, controlled-load exclusion and charges above 24 kWh. AGL distinguishes this regulated standing offer from Three for Free, its separate market offer.
- All three archived Solar Sharer incentives describe a daily limit. Their structured import fields explicitly contain P1Y. The [CDR time-of-use schema](https://consumerdatastandardsaustralia.github.io/standards/#energyplantariffperiodv2) also defaults an absent period to P1Y. We do not know how the discrepancy arose. Keep the captured value for audit. The earlier experiment with a balance shared between days survives only as a synthetic regression test.

The [reviewed list](solar-sharer.ts) binds these three AGL residential electricity standing offers to endpoint, ID, update time, response digest and network. It uses the verified local archive. A changed revision needs a new match. The [comparison](resets.ts) checks both local days and preserves the source conflict separately from the effective rule. A matching title, noon rate or standing status alone establishes no membership.

### Which records support a daily reset?

All six archived revisions list a zero first tier of 24 kWh from **12:00 through 14:59 LOCAL** every day. The [offline check](resets.ts) confirms that including the last minute joins all general-use bands on Saturday 12 and Sunday 13 June 2027. Both complete Adelaide days fall inside the listed revision dates. The two families differ in the period attached to the import tier.

| Archived AGL plan | General use only | With single-rate controlled load | With timed controlled load | Import period | Excess AUD/kWh |
| --- | --- | --- | --- | --- | ---: |
| Three for Free | AGL1175228MRE2 | AGL1175234MRE3 | AGL1175233MRE2 | P1D | 0.1787 |
| Solar Sharer Offer | AGL1123054SRE3 | AGL1175154SRE3 | AGL1175153SRE3 | P1Y | 0.178756 |

IDs omit the common `@EME` suffix. Each family has one version with no separate circuit, one with a single controlled-load block and one with three timed blocks. All six list Type 4 or 4a metering and need confirmation of the network tariff. The examples assume general use only, with no separate load drawing on connection headroom. The second import rate has an explicit KWH unit and no further volume. No price is applied.

- **Three for Free** has matching daily wording and P1D. The incentive keeps controlled-load charges separate. The [original product-page review](../README.md) found 11:00–14:00 against the listed noon start on **AGL1175228MRE2**. Keep that revision's [hours hold](../../src/offer.ts) and show only the physical question there. The other two get a conditional daily split. The earlier review does not establish a timer for either.
- **Solar Sharer Offer** renews the 24 kWh allowance daily on all three revisions. The incentive rounds the excess rate to 17.88¢. Preserve the full decimal alongside the original period.
- **Exports** remain separate. All three Three for Free versions list 15¢/kWh from 17:00 to 21:00 and zero outside, with dates from 1 October 2026 through 31 December 9999. Keep the two entries and their own P1Y fields. Their interaction and eligibility for stored energy need checking. Solar Sharer lists a flat zero on the general-use version. Its other two versions have no captured export band. Missing export evidence cannot supply a zero rate. The supplementary Battery Rewards quote plays no part.

### What can the household use each day?

Use the [same June assumptions](#which-limit-matters) on both days. Heating runs at 4.7 kW from 11:00 to 15:00. Reserve the house's in-window imports before charging. The allowance counts full AC grid input before losses. Outside-window imports and solar charging consume none of it. The example assumes no paid refill or battery sale. Permission remains unknown.

| Home | Heating imports in window per day | Grid refill on Saturday | Grid refill on Sunday | Unused per day | Delivered later from both grid refills |
| --- | ---: | ---: | ---: | ---: | ---: |
| Battery only | 14.1 | 3.9 | 3.9 | 6 | 7.0395 |
| With 10 kW solar | 2.4 | 9.3964 | 9.3964 | 12.2036 | 16.9605 |

All quantities are AC kWh. Without solar the 6 kW connection limits charging to 1.3 kW after heating. With solar, 3.9 kWh of other generation goes into the battery each day. The remaining useful grid refill is 12 ÷ 0.95² − 3.9 ≈ 9.3964 kWh. The household uses that energy in the evening and overnight. Each new window starts with 24 kWh regardless of yesterday’s use.

The study's `resets` section has six physical examples and five daily splits. Three source discrepancies are resolved by the regulated rule. One Three for Free revision retains the hours hold. The [study checks](../../test/integration/audit/resets.test.ts) and [household tests](../../src/home/midday.test.ts) cover scope drift, missing evidence, charging vetoes and exact arithmetic. Before the [missing-volume review](#zero-tiers-without-a-listed-volume), 54 of 64 unmatched imports had physical examples and 49 had conditional splits. Conflicting hours hold the split on five records. The earlier [national archive](../discovery/national.md) has only seven matching single noon tiers, all P1D without timed exports. No changes to P7, exact household coverage, permissions or bills.

## Zero tiers without a listed volume

**An extra hour can matter more than an extra 4 kWh of allowance.** With 5 kW of solar on the June heating day, starting at 11 am lets the household cover all 12 kWh of later demand. Starting at noon leaves about 1.44 kWh to find elsewhere, even with 6 kWh of the daily allowance unused. With 10 kW of solar either window covers the refill. The earlier start still covers another 0.8 kWh of heating imports.

### Which revisions are regulated?

Checked 27 December 2026 against the private 26 December listings and details. **Three of seven** are residential Solar Sharer standing offers. The [AER describes the opt-in standing class](https://www.aer.gov.au/industry/retail/default-market-offer). The [Code and determination](#regulated-solar-sharer-evidence) establish the daily minimum and SA local hours for 2026–27. Both retailers confirm 24 kWh daily. The four market offers have their own terms.

| SA Power Networks revision at EME | Effective from (UTC date) | Class | Separate controlled load listed | General-use evidence |
| --- | --- | --- | --- | --- |
| OVO1110158SRE3 | 1 July 2026 | Solar Sharer standing | No | 24 kWh daily, noon–15:00 |
| OVO1110157SRE3 | 1 July 2026 | Solar Sharer standing | Yes, dates expired | 24 kWh daily, noon–15:00 |
| ORI1139976SRE4 | 1 October 2026 | Solar Sharer standing | No | 24 kWh daily, noon–15:00 |
| ORI1202136MRE1 | 2 October 2026 | Battery Charge market | No | 28 kWh daily, 11:00–15:00 |
| ORI1202137MRE2 | 27 October 2026 | Battery Charge market | Yes | 28 kWh daily, 11:00–15:00 |
| ENG1230062MRE1 | 16 December 2026 | Battery Set & Forget Extra market | No | Monthly allowance, retailer control |
| ENG1230061MRE1 | 16 December 2026 | Battery Set & Forget Extra market | Yes, timed | Monthly allowance, retailer control |

All seven lack a listed end date. The [standing reviews](solar-sharer.ts) and [market reviews](volume.ts) use [one exact match](revision.ts) including endpoint, full ID with `@EME`, timestamp, digest, offer class and geography. Public product pages corroborate the terms. The archive fixes the version. Changed bytes need a new review. The [replay](study.mjs) retains each original zero rate, null volume, period, clock and circuit count. The separate `volume` result reports the decision. The seven exclude the worked Dodo and Free 4 versions.

- **OVO** · [OVO pricing](https://www.ovoenergy.com.au/pricing) identifies both standing versions, linking to [general](https://www.energymadeeasy.gov.au/plan?id=OVO1110158SRE) and [CL1](https://www.energymadeeasy.gov.au/plan?id=OVO1110157SRE) by base ID. The [Solar Sharer FAQ](https://helpdesk.ovoenergy.com.au/HelpCentre/s/article/What-is-Solar-Sharer-20260930) confirms the smart meter requirement, SA hours and daily quantity. Both P1D bands omit an excess price. OVO warns of potential charges above the allowance. Leave the rate unknown. The nearby Solar Sponge rate and the regulatory ceiling cannot supply it. CL1 ends on 30 June 2024 in the capture. Keep that circuit outside the example and check the meter even though the listings include Type 5.
- **Origin Standing** · The captured terms identify a regulated contract, daily quantity, separate supply and controlled-load charges, and Solar Soak for excess. [Origin's SA schedule](https://www.originenergy.com.au/electricity-gas/plans/origin-standing-solar-sharer/) confirms the local clock, cap and smart meter requirement. The unique Solar Soak band gives **0.17875 AUD/kWh** in the source. Preserve P1Y on the zero band without treating it as a shared annual quantity.
- **Origin Battery Charge** · Both captured contracts describe a fresh daily allowance despite the P1Y band. [Origin confirms the four hours, 28 kWh and overnight excess basis](https://www.originenergy.com.au/solar/battery-plans/origin-battery-charge/). The single off-peak band named Overnight lists **0.4627273 AUD/kWh**. Supply and controlled load remain separate. Check smart metering, eligible network tariff, net-metered solar and government feed-in status. Scheduling and [tariff changes](https://www.originenergy.com.au/terms-and-conditions/origin-battery-charge-terms-and-conditions/) matter. Retain the separate 18:00–21:00 export evidence. Both captures mention averaging the 10 kWh daily peak limit over the billing period. Their 3¢ outside wording conflicts with the 2¢ structured rate. No export earnings follow from this import study.
- **ENGIE** · Three zero bands cover the full AEST day on each version. [ENGIE describes a weekly subscription](https://engie.com.au/residential/energy-efficiency/set-and-forget) with monthly grid use and carry-forward. [Special conditions 2, 4 and 6](https://engie.com.au/set-and-forget-special-conditions) require VPP registration and retailer control, count VPP grid charging, specify a 20% fair-use buffer and clear carry-forward at the anniversary. Check the applicable subscription, balance, equipment, connectivity, export capability and reserve with the household. The listing, product page and special conditions give different inverter ranges. Leave eligibility open. No independent daily timer or split follows from the zero bands. The pilot screen describes the archived fields alone.

### What does the earlier hour buy?

Use [the same 6 kW connection and 32 kWh battery](#which-limit-matters) on 12 June 2027 with 4.7 kW heating. Both examples have solar because Battery Charge specifies net metering. Check a complete tariff day with inclusive EME ends, including the previous day's carry for an overnight band. Use local time for the five daily windows. Reserve general-use house imports first. Assume a configurable charger for this comparison only. Permission, consent, meter eligibility and any separate circuit remain unresolved.

| Solar | Daily window | Heating inside / outside | Physical grid refill ceiling | Useful grid refill | Delivered later from grid refill |
| --- | --- | ---: | ---: | ---: | ---: |
| 10 kW | Noon–15:00 | 2.4 / 0.8 | 15.6 | 9.3964 | 8.48025 |
| 10 kW | 11:00–15:00 | 3.2 / 0 | 20.8 | 9.3964 | 8.48025 |
| 5 kW | Noon–15:00 | 8.25 / 2.75 | 9.75 | 9.75 | 8.799375 |
| 5 kW | 11:00–15:00 | 11 / 0 | 13 | 11.3464 | 10.240125 |

All energy is AC kWh. At 5 kW solar, 1.95 kW of generation reduces heating imports to 2.75 kW, leaving 3.25 kW for the charger. Another 1.95 kWh goes into storage from solar outside the heating hours. The useful grid target is 12 ÷ 0.95² − 1.95 ≈ 11.3464 kWh. Three hours fall short. Four suffice. Even a 24 kWh tier would cover the four-hour example. No excess price is applied.

[Portable tests](../../test/integration/audit/volume.test.ts) cover the new decisions. Before the [Amber check](#amber-solar-sharer-and-winter-charging), **59** of **64** unmatched imports had independent physical examples and **54** had conditional splits. Five have conflicting hours, two require a managed monthly comparison and the other three (Amber and two Flow Power) retain pilot exclusions. All seven reviewed here still need confirmation. No new catalogue versions, confirmed permissions or bills.
