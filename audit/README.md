# P0 · What can a household actually use?

24 December 2026 · Adelaide 5000 · SA Power Networks · Residential electricity

Seven deliberately different offer revisions from four retailers. All include the postcode and distributor. This checks coverage of tariff features, not market share or household eligibility. Public pages may default to other states and change independently of the API. Treat every figure here as dated evidence. No complete bill or automatic recommendation is approved by this audit.

## The decision to support

Ask separately what the hardware **can** do and what the owner **will allow**. For example, take two households with the same compatible inverter, 20 kWh available above reserve and 5 kW export limit.

* An owner who wants to retain control can rule out mandatory VPP participation while keeping self-scheduled evening export offers in view. If control rights are unclear, show a question to verify.
* An owner open to a VPP might care about earning a daily credit without exporting. They need to know whether the battery can cover short bursts of cooking load as well as total evening energy. Show the import threshold and required control arrangements alongside the credit.

For each opportunity show the required action, maximum physical benefit, competing uses of the same energy, and what could prevent the benefit. Let users veto conditions before expressing softer preferences. Unknown consent stays unknown. Neither household should need a meter history to start.

## Support matrix

Each ID below has the suffix `@EME`. [Captured fields and source URLs](sample.json) use the original AUD decimal strings. Times below are local. A supported component can be compared independently while other components remain unresolved.

| Sample and revision | Structured evidence | Retailer cross-check and comparison decision |
| --- | --- | --- |
| Alinta HomeDeal Extra · ALI1164926MRE1 | Single block at 40.01¢/kWh, $1.7187/day, four feed-in entries | [Alinta tariff guide](https://www.alintaenergy.com.au/help-and-support/energy-support-and-tips/tariffs) confirms the tariff concept only. Show import and supply separately. Confirm network tariff and solar customer group before applying credits. |
| GloBird GLOHOME · GLO1221589MRE1 | 46.2¢ peak, 28¢ off-peak and shoulder. Five time segments across three bands. Two conditional discounts. | [Retailer tariff directory](https://www.globirdenergy.com.au/offers-rates/all-tariffs/all-tariffs-resident/) distinguishes distributor and plan variants. Use the revision for windows. Keep payment conditions explicit and check discount stacking and premium scheme entitlement. |
| AGL Three for Free · AGL1175228MRE2 | Noon–3 pm, first 24 kWh free daily then 17.87¢. Export 15¢ 5–9 pm, zero otherwise. Incentive text confirms noon. | [AGL product page](https://www.agl.com.au/residential/energy/compare-plans/three-free-plan) supports battery charging, cap and smart meter requirement but showed 11 am–2 pm. Require SA-specific confirmation before prescribing a schedule. Verify battery-origin exports separately. Supply and controlled load still cost money. |
| AGL Solar Savers · AGL1067273MRE3 | Separate retailer entries at 8¢ and 1¢, first volume 8, both P1Y. Controlled load present. | [AGL](https://www.agl.com.au/residential/energy/compare-plans/solar-savers) describes a daily allowance averaged over the bill. Neither an annual allowance nor independent daily resets are safe. API eligibility prose limits total inverter capacity to 10 kW and excludes government FiT recipients. Confirm billing dates and controlled load. |
| GloBird ZEROHERO VPP · GLO1127666MRE2 | Noon–3 pm, first 50 kWh free, then 28¢. Base export 2¢ 4–11 pm and zero otherwise. Smart meter, PV and battery flags. | [Product conditions](https://www.globirdenergy.com.au/energy-saver/zerohero/) and [VPP FAQ](https://www.globirdenergy.com.au/help-support/faq-vpp/) supplement the API. Review compatible equipment, dispatch rights, charging pauses and add-ons. See below. |
| Alinta SolarBalance Choice · ALI1115536MRE8 | SINGLE_RATE plus two nested demand charges at 4–9 pm weekdays. Same annual parent. Months appear in descriptions only. KWH field conflicts with kW/day label. | [Alinta](https://www.alintaenergy.com.au/help-and-support/energy-support-and-tips/tariffs) discusses half-hour peaks across a billing period. API measurement period says DAY. Require revision-specific units, season and reset rule. Flag peak import risk even when total grid energy is tiny. Block cost. |
| Amber Battery + Solar · AMB1202043MRE3 | SINGLE_RATE, 21.61¢ import and 19.01¢ export. No structural wholesale discriminator in these rate blocks. | [Amber tariffs](https://help.amber.com.au/hc/en-us/articles/4403576456205-Tariffs-Explained) describe moving prices and network charges. Contract prose assumes 8 kW PV, 13 kWh battery, curtailment and a specific load. These are estimate assumptions, not hardware minima. Exclude both estimates from fixed schedules. Require market traces, network costs, subscription and credit terms for simulation. |

### Why ZEROHERO needs a review

**Later confirmation** · [Standard ZEROHERO participation is optional](sapn/README.md#zerohero). The sign-up checkbox, dispatch control and reward access remain distinct. The observations below concern the original capture.

The API's incentive descriptions contain three distinct decisions.

1. A 6–9 pm credit pays 10¢/kWh total on the first 15 kWh exported. The 2¢ base is included. At 5 kW sustained net export, the ceiling is $1.50 for that block, of which $1.20 is incremental. Losses, household load, equipment limits and reserve can reduce it.
2. The $1 daily low-import reward appears again as a $365 conditional discount. Count it once. API prose allows equality at 0.03 kWh/hour, while the web page uses a strict inequality. Confirm interval aggregation and boundary before modelling.
3. Critical event credits depend on event calls. The website describes an optional add-on and possible charging pauses. Do not assume enrolment, events, uninterrupted charging or simultaneous credits. Check the 28-day fair-use wording against the daily block.

A homeowner prioritising backup may prefer to retain the energy needed to cover the evening load. Show how much remains above reserve after an export action before describing the reward as attainable.

## Implications for P1 and P2

* Store exact response bytes first. Preserve terms, variation, incentives, eligibility descriptions, discounts, controlled load and every nested demand field. The reduced fixture alone cannot reconstruct benefits. Amber's brand has trailing whitespace. Use the configured endpoint and opaque plan ID for identity.
* Keep the existing simple internal rate type for resolved schedules only. The adapter needs volume blocks, allowance accrual versus reset, groups of complementary export windows, conditional credits, event overrides and pricing basis (scheduled, indexed, estimate or unknown). Check demand independently of pricingModel. Do not infer a fixed contract from a flat rate.
* Keep a separate reviewed record per feature with retailer URI, plan ID, detail digest, field path, evidence URL, applicable network, reviewedAt, expiresAt, decision and rationale. Require a matching revision and unexpired evidence before enabling a rule. Invalidate on changes. With unresolved evidence suppress only dependent calculations. Never infer consent from hardware or convert an absent rate to zero.
* Next collect revision-specific documents for disputed conditions. Generic pages do not independently verify the quoted prices. Confirm redistribution rights before public release.

## Reproduce

Use the [AER retailer directory](https://www.aer.gov.au/documents/consumer-data-right-energy-retailer-base-uris-and-cdr-brands) and [API guide](https://www.aer.gov.au/energy-product-reference-data). List via GET /cds-au/v1/energy/plans with x-v 1, following pagination. For the exact detail requests use each sample URL with header x-v 3. Revisions can disappear.

The original responses are kept locally under ignored audit/raw/ as ID.json without the @EME suffix. Run `node audit/extract.mjs | diff - audit/sample.json` from the repository root to verify the projection against those files. The committed fixture omits retailer prose, fees and other fields outside the projection. SHA-256 covers original bytes including response metadata. A live refetch can differ even if prices have not changed. Run `npm test` without network or raw files.
