# P11c · Regional tariff decisions

## Starting point

At `9aa47dc` the [local sample](../../src/ingest/regional-reviews.ts) could show a timer on three networks. With the separate Adelaide pilot it covered four. Of seven reviewed postcode candidate sets, 2250 needed a choice with no Endeavour file, 4870 and 7000 had no reviewed plans, and neither Perth nor Darwin was mapped. The [119 comparisons](../../test/integration/home/region-results.mjs) hashed to `138071ba322423a97a7f20ff41415b37e79ec58a05dcbf36dcb039d070eb4f5a`. Keep this regression population fixed.

On 29 December 2026 03:19 UTC a separate listing pass used the [AER generic APIs](https://www.aer.gov.au/energy-product-reference-data) for Energy Made Easy and Victorian Energy Compare. It requested electricity v1 pages from all 76 [discovery endpoints](../discovery/endpoints.txt), checked declared totals and unique IDs and repeated Red Energy from page one at 950 after one duplicate at 1,000. All 11,674 residential records matched discovery field for field before trimming. This independently reproduces [regional denominators](../discovery/national-counts.md), including 2,221 postcode mentions and 158 shared across network groups. This is directory coverage. It cannot establish directory completeness, current eligibility, or even an in-date offer. Counts include expired listings.

[Private replay](../discovery/current.mjs) checks the new pages, seven candidate sets and the original five v3 projections against current bytes. It rejects two Aurora single-rate candidates on different listing and detail brands. Do not loosen identity checks. Keep the [90 SA window checks](../sapn/workload.mjs) separate from the 71 discovery details and the 92 reduced pilot records. The historical selections include different captures even for matching IDs.

At baseline the remaining [criteria](../../ROADMAP.md#p11c-nationwide-tariff-coverage) required evidence beyond counts. The reviews below address the WA and NT schedules, service checks, choices in limited markets, price coverage and offline journeys. No authority to publish follows from a local review.

Baseline verification at `9aa47dc` plus this replay passed `npm run check` under Node 26.15.1 (1,355 tests), the historical national diff, regional replay, current listing replay and whole-result checksum.

## Household choices

On 29 December the [strategy exercise](../../src/home/strategy-day.ts) compared the same residual purchases after any solar. Each day has 2 kWh from 09:00 to 15:00, 8 from 15:00 to 21:00 and 4 overnight, local time. Move a flexible 6 kWh appliance load from evening to midday, or keep the load in place and charge at 2 kW for three hours. These are alternatives. With 95% efficiency each way, 6 kWh in needs 5.70 kWh of headroom and delivers 5.415 kWh. A grid refill therefore adds 585 Wh of imports. Require room above reserve, sufficient inverter power, a vacant charge window and permission. A third example uses an additional 6 kWh of otherwise spare midday solar. Check actual surplus and what selling it would have earned.

The following are **indicative daily purchases with single-dwelling supply and GST**, rounded here only. No discounts, upgrades, fees, wear, sales, controlled loads or annual extrapolation. The home with both systems starts with 10 kW solar and 32 kWh usable. The fixed import example isolates timing. It does not predict yield or size a system.

| Local example | Original | Move use | Grid refill | Spare solar |
| --- | ---: | ---: | ---: | ---: |
| Perth · A1 | $5.85 | $5.85 | $6.04 | $4.05 |
| Perth · Midday Saver | $6.90 | $4.12 | $4.44 | $3.91 |
| Broome · A2 | $5.85 | $5.85 | $6.04 | $4.05 |
| Darwin · Standard | $5.06 | $5.06 | $5.24 | $3.34 |
| Darwin · Time of Use | $5.13 | $4.68 | $4.88 | $3.33 |

Moving demand directly beats a lossy refill on both timed plans. At the original load both flat alternatives win. With spare solar the Darwin gap is less than two cents before any export credit. Confirm eligibility and test actual loads before switching. A Broome household on A2 can avoid the extra grid purchases by skipping a price-driven refill. Backup needs could justify it. The [first visits](../../test/integration/home/national.test.ts) and [loss and reserve checks](../../src/home/strategy-day.test.ts) protect these distinctions.

### WA review

- [Perth 6000](https://auspost.com.au/postcode/6000), direct Western Power SWIS supply only. Check the [WA network and retail boundaries](https://www.wa.gov.au/organisation/energy-policy-wa/electricity-industry). Compare the residential pair only for an eligible, solely residential household. [Synergy's schedule](https://www.synergy.net.au/-/media/Files/PDF-Library/Standard_Electricity_Prices_Charges_brochure.pdf#page=4) PDF pages 4–5, July 2026 edition downloaded 29 December, is the source for both. Older indexed copies show 2025. Use the July 2026 brochure's four decimal cents, including A1 daily supply, rather than the rounded state summary. No additional dwellings. A1 has no timing requirement. The [Midday Saver page](https://www.synergy.net.au/Your-home/Energy-plans/Midday-Saver) confirms all three prices and daily AWST periods. It restricts sign-up where AMI is unavailable. The brochure also discusses later upgrades. Require AMI available and installed for this comparison. Check opt-in, reprogramming and charges.
- [6725](https://auspost.com.au/postcode/6725) includes ten localities. Require explicit confirmation of **Broome town** on the [Horizon network, table 3](https://www.horizonpower.com.au/globalassets/media/documents/manuals-standards/distribution-design/wa-service-and-installation-requirements-wasir2.pdf#page=102). No inference about remote supply or other localities. [WA's A2 summary](https://www.wa.gov.au/organisation/energy-policy-wa/household-electricity-pricing) at 1 July 2026 agrees with [Horizon A2](https://www.horizonpower.com.au/for-home/home-electricity-solutions/a2-residential-tariff) for one strictly residential dwelling. Use the published dollar supply precision. No timing or smart-meter requirement established for the flat import example. Check metering, approved equipment and any [battery management conditions](https://solar.horizonpower.com.au/contractors-installers/connect-solar-battery-evs/connect-battery/) separately.
- Both WA examples use Australia/Perth from 1 July 2026 local, with no claimed contractual end. Recheck variable prices. [DEBS](https://www.wa.gov.au/organisation/energy-policy-wa/energy-buyback-schemes) can support more than rooftop exports and rates can differ by town. No scheme, inverter qualification, sale value or battery right follows from an import tariff.

### NT review

[Darwin City 0800](https://auspost.com.au/postcode/0800), domestic low-voltage Power and Water network. [Jacana](https://jacanaenergy.com.au/residential/pricing) agrees with the ceilings in the [revised order](https://utilicom.nt.gov.au/__data/assets/pdf_file/0017/1620350/2026-27-revised-electricity-pricing-order.pdf), signed 25 June replacing 10 June, effective 1 July 2026 through 30 June 2027 local. Checked the scanned instrument on pages 1, 4–6 and 9–10. Clauses 3, 4, 9 and 10 distinguish GST, class and usage charges. Both pay the same daily supply. Time of use requires **class 3a**, election, interval metering and agreement to upgrade costs. Apply the lower price 09:00–15:00 daily Australia/Darwin. Standard needs no timed measurement for this example.

Condition both on a billing-period average at most 164 kWh/day. [Treasury](https://treasury.nt.gov.au/dtf/economic-group/electricity-pricing-reforms) confirms averaging. The order allows an excess surcharge on both classes and a replacement rate only on standard. No extrapolation above that threshold. Jacana's higher 15:00–21:00 feed-in period requires qualifying solar and interval metering. No inference about stored exports. Exclude prepayment, caravan parks, high voltage and on-selling. [Power and Water](https://www.powerwater.com.au/customers/power/electricity-retailers) distinguishes the main centres from Jabiru, Alyangula, Nhulunbuy and remote communities. [IES](https://www.powerwater.com.au/remote) and [remote billing](https://www.powerwater.com.au/customers/remote/my-power-bill) need separate supply and prepayment review. Even the other main centres remain unsupported here.

### Feed review

The [nine additional v3 records](../../src/ingest/national-reviews.ts) each have one positive single-rate block, no controlled-load block and no stated import unit. Compare timing and energy only. Direct shifting has no time discount and battery losses still matter. Hold all dollars, including possible flat credits. The [replay](../discovery/strategies.mjs) checks the listing, exact update, eligibility geography, raw digest, dates, meter codes, clock and both rates. Keep source decimals unchanged. Each active offer needs confirmation of network tariff, site equipment, add-ons and separate export rights.

- ActewAGL standing in ACT requires a Type 4 or 4a for this selection. The Essential Standard example lists Types 5 and 6. Check any required meter change before relying on it with solar or a battery. Exclude optional VPP bonuses. The listed AEST clock changes no flat-rate decision.
- CovaU standing at 2250 covers Endeavour separately from the two Ausgrid timers. Its missing clock cannot support a timer. The four Victorian single-rate standing rows list LOCAL, require the appropriate meter configuration and omit both meter codes and export unit. No midday entitlement applied. Keep the [AusNet dispute](../discovery/regional.md#ausnet-services-electricity) open.
- Ergon regulated Tariff 11 lists Type 6 or 4, local time and a dated regional credit. Solstice standing Tariff 31 at Hobart lists Type 4, 4a or 6 and no clock. Neither implies battery resale. The Tasmanian example avoids the two mismatched Aurora records.

### Provenance and reuse

The [AER directory](https://www.aer.gov.au/documents/consumer-data-right-energy-retailer-base-uris-and-cdr-brands) lists the 76 endpoints before its change log. AER expressly provides PRD for application integration. Preserve raw responses and third-party terms privately. [Synergy](https://www.synergy.net.au/-/media/Files/PDF-Library/Standard_Electricity_Prices_Charges_brochure.pdf#page=3) reserves copyright. [WA](https://www.wa.gov.au/terms-of-use) limits reuse, including commercial use. [Horizon](https://www.horizonpower.com.au/utilities/website-disclaimer/) restricts copying to personal use and [Jacana](https://jacanaenergy.com.au/terms-of-use) restricts reproduction without consent. No general licence to redistribute those materials was established. These are independently recorded facts and original calculations for local research. No source prose, original tables or images in the release. **Hold public distribution pending rights and attribution review** for each proposed output. No consent or approval has been obtained.

For manual identities the source hash covers the canonical ordered list of private document hashes. A1 uses the brochure, Midday Saver adds the plan page, A2 uses the state summary, and both NT rows use the revised order then the retailer page. Use the earliest constituent capture for age. Keep the exact bytes under ignored `.enket/p11c/`. The [strategy checks](../../src/home/strategy-region.ts) verify separate commitments to the ordered projections including holds. Review effort comprised nine accepted new feed joins, two rejected Aurora candidates, five manual tariff checks and a recheck of the five dated pins. No independent human time measurement or approval. Engineering and replay time give no operator throughput estimate.

## Regional measures

**Partial coverage at 29 December 2026 03:25:30 UTC.** The [listing replay](../discovery/current.mjs) collected all 11,674 residential electricity records in the selected directory. **10,845** were in date at the decision instant. The other 829 had ended. The in-date rows still mention 2,221 postcodes, 158 shared. No Australian address denominator is available.

- **Routes** count reviewed candidate sets for example postcodes over distinct included postcodes after exclusions. Check every in-date label, including candidates without files. These are verified against source mentions, never proof for a particular meter. At 2250 both networks now have files. At 2537 retain generic, Standard and Far West labels as separate candidates. Only Standard has an exact reviewed offer. A multi-label listing cannot establish all pairings.
- **Collected** gives in-date records over all residential records returned before date filtering. **Reviewed** gives exact selected revisions over in-date records. Each review covers only the decision shown. **Useful** counts revisions supporting a household action over reviewed revisions. **Costs** gives both-season net counts and yearly estimate counts, each over reviewed revisions, for the first visit with both systems. Held bills, import-only days, physical examples and partial credits cannot enter either cost count.
- For WA and NT the denominators are only the three selected localities and five requested tariff checks. No full listing feed or territory-wide postcode denominator. The Broome route is conditional on town supply. Count postcodes once across groups and revisions once across their postcode keys. The [network replay](../discovery/nationwide.mjs) uses the first reviewed postcode per network. The standing pair at Ausgrid also serves 2250.

| Region and reviewed example | Routes | Collected | Reviewed | Useful | Costs, seasonal and yearly |
| --- | ---: | ---: | ---: | ---: | ---: |
| ACT · Evoenergy 2600 | 1/26 | 575/689 | 1/575 | 1/1 | 0/1, 0/1 |
| NSW · Ausgrid 2000, 2250 | 2/228 | 1,549/1,670 | 2/1,549 | 2/2 | 0/2, 0/2 |
| NSW · Endeavour 2250 | 1/155 | 1,432/1,584 | 1/1,432 | 1/1 | 0/1, 0/1 |
| NSW · Essential group 2537 | 1/300 | 1,643/1,799 | 1/1,643 | 1/1 | 0/1, 0/1 |
| QLD · Energex 4000 | 1/201 | 1,423/1,652 | 1/1,423 | 1/1 | 0/1, 0/1 |
| QLD · Ergon 4870 | 1/242 | 74/74 | 1/74 | 1/1 | 0/1, 0/1 |
| SA · SA Power Networks 5000 | 1/333 | 624/681 | 90/624 | 88/90 | 10/90, 4/90 |
| TAS · TasNetworks 7000 | 1/112 | 75/75 | 1/75 | 1/1 | 0/1, 0/1 |
| VIC · AusNet 3075 | 1/262 | 692/692 | 2/692 | 2/2 | 0/2, 0/2 |
| VIC · Citipower 3000 | 1/47 | 694/694 | 1/694 | 1/1 | 0/1, 0/1 |
| VIC · Jemena 3046 | 1/62 | 683/683 | 1/683 | 1/1 | 0/1, 0/1 |
| VIC · Powercor 3220 | 1/314 | 691/691 | 1/691 | 1/1 | 0/1, 0/1 |
| VIC · United Energy 3199 | 1/99 | 690/690 | 1/690 | 1/1 | 0/1, 0/1 |
| **Feed totals** | **13/2,221** | **10,845/11,674** | **104/10,845** | **102/104** | **10/104, 4/104** |
| WA · Western Power 6000 | 1/1 | 2/2 | 2/2 | 2/2 | 0/2, 0/2 |
| WA · Horizon Power 6725 | 1/1 | 1/1 | 1/1 | 1/1 | 0/1, 0/1 |
| NT · Power and Water 0800 | 1/1 | 2/2 | 2/2 | 2/2 | 0/2, 0/2 |

The [private join](../sapn/study.mjs) adds the exact 17 recurring and 73 other window records after matching the [workload](../sapn/workload.mjs) refresh hashes and fresh listing scopes. The two unsupported subscriptions stay visible. Exclude the other two recurring pilot records, supplementary quote and hypothetical correction. Total **109 reviewed, 107 useful, ten with both seasons and four with annual estimates**. The 10,741 other in-date feed listings lack an admitted comparison in this exercise. No national switching or savings estimate follows.

Unmapped postcodes, embedded networks, remote SA supply, Bass Strait Islands and remote WA and NT supply need separate evidence. [Unsupported examples](../../test/integration/home/national.test.ts) must stay visible as coverage gaps. Keep the [historical inventory](../discovery/national.md) unchanged.

## Acceptance

**P11c complete locally at `842291f` against the [roadmap](../../ROADMAP.md#p11c-nationwide-tariff-coverage).** The example in every jurisdiction supports a decision under explicit conditions. Coverage remains narrow. No public release, live approval, scheduling, deployment, frontend change or retailer settlement extension. No claim of P11d or P11e acceptance.

- Node 26.15.1 passed `check`, `test:coverage` (1,387 tests, 99.00% lines and 97.13% branches) and `review:readability`. Both strategy modules had full line coverage. Remaining loader branches include defensive rejection of incompatible descriptors. [Source review tests](../../src/home/strategy-region.test.ts) isolate dates, identity and rates. [Integration tests](../../test/integration/home/national.test.ts) cover mapping, area confirmation, rehashed substitution and worked choices. Membership and worker transport require the real files.
- Seed 47 passed 1,029 cases per host zone in UTC, Adelaide, Brisbane, Melbourne, Sydney, Perth, Darwin and Hobart. Sandboxed Chromium matched Node for 72 new strategy visits, 26 earlier regional visits, eight dated and seven SA refresh steps and 169 direct comparisons. The separate phone and desktop journeys and hypothetical correction passed. No prototype structural changes. No additional private prototype checks required.
- [All nine earlier private replays and the new P11c checks](../../TESTING.md#private-replays) passed, including both historical diffs. All 119 baseline inner results retained the original digest. Repeated local dated builds had manifest SHA-256 `9738a296cd8131c5bd63c5c795b3a412ac93f65d767092d39819da33c8107e49`. The 15-file portable national exercise matched twice including file text and canonical manifest (`124f002796a0cb5fc6ab4fc32327465f9f40c4b8303a63e074368383ae1deacb`). The private join opened all 16 files. The [existing benchmark](../../test/benchmarks/region.ts) measured 124,302 gzip bytes for the regional entry. National device and delivery measurements remain for P11e.
