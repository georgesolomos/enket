# Supplementary offers and missing conditions

24 December 2026 · P2b · [Source records](products.json)

Use the [register](register.md) to check where a search by title misses a
condition or a whole plan. [Reproduce the matches](#method-and-replay) before
changing the interpretation.

**Study recommendation.** Keep a small, manually reviewed list of supplementary
offers and conditions. The later
[AGL Battery Rewards quote](../../src/home/recurring.md#agl-battery-rewards)
supplies a separate illustration for Adelaide 5000. It leaves this historical
register and the evidence needed for publication unchanged.

A general crawler would still miss address-specific rates and invitations, and
a title match can hide an important condition. The audit files are discovery
evidence only. They make no changes to eligibility, billing, or the cached
offers.

## Scope and results

We checked 33 public examples from 15 retailers against
[P1a's national archive](../discovery/sample.md). Of 26 separately marketed
plan families, 19 had a candidate title on the retailer's endpoint. Every one
of those 19 also had at least one sampled detail. Seven had neither a title
match nor a name mention in that endpoint's sampled contract fields.

- **Battery and free windows** had 11 candidates from 12 families.
  [AGL Battery Rewards](https://www.agl.com.au/residential/energy/compare-plans/battery-rewards-plan)
  was unmatched.
- **Solar** had four candidates from four families.
- **EV** had four candidates from ten families. The six leads are
  [AGL Night Saver EV](https://www.agl.com.au/residential/energy/compare-plans/night-saver-ev-plan),
  [Alinta HomeEV](https://www.alintaenergy.com.au/residential/electricity-and-gas/products/campaigns/home-ev),
  [EnergyAustralia EV Night Boost](https://www.energyaustralia.com.au/blog/EVNightBoostNSW),
  [Momentum EV Does It](https://www.momentumenergy.com.au/electric-vehicles),
  [Powershop EV Day](https://www.powershop.com.au/p/ev-day), and
  [EV Night](https://www.powershop.com.au/p/ev-night). Check eligibility and
  whether the offer applies to the whole home, metered EV charging, or a credit
  for controlled sessions. Never infer battery charging rights from EV
  advertising.

The other seven observations cover two add-ons, a partner variant, a trial, an
invitation, a closed product, and an unresolved VPP enquiry. For example,
[Origin EV Power Up](https://www.originenergy.com.au/electric-vehicles/plans/)
depends on a qualifying supply plan and excludes Night Shift.

[Tesla Electric Dynamic](https://www.tesla.com/en_au/support/tesla-electric/dynamic)
requires an invitation, while the
[Tesla Energy Plan](https://www.tesla.com/en_au/tep) is closed to new
customers. The Tesla endpoint returned zero listings. A missing name alone
cannot distinguish those situations.

### First supplementary lead

AGL describes self-directed exports from 5–9 pm and separate VPP enrolment. The
[retailer explainer](https://www.agl.com.au/discover/home/home-batteries-rewards)
describes a premium above the state base, with plan documents available on
request. The default landing page displayed 28¢/kWh, while a
[state comparison](https://www.finder.com.au/news/must-know-agl-battery-rewards-2026)
reported 26¢/kWh for SA. Do not add the premium again to a total rate, apply
the default nationally, or assume permission to re-export grid energy.

The earlier live AGL check examined 634 residential electricity listings and
all 76 details covering Adelaide 5000. None showed the Battery Rewards name or
a structured 26¢ rate. That separate read did not retain those 76 payloads. The
reproducible archive below has 32 AGL details nationally. Keep this lead
**partial**.

Show the advertised window, customer control, and a link to the retailer. Obtain
the SA Power Networks Basic Plan Information Document and terms for the
relevant meter and network tariff before using any rates. Verify the plan ID,
supply and import charges, energy origin, export limits, and effective dates.
Never substitute another AGL tariff.

## Conditions that a title search misses

These comparisons identify review questions. Public pages can describe
different locations or revisions. The offline report checks the archived side
of each observation.

[OVO Free 4](https://pages.ovoenergy.com.au/the-free-4-plan) ·
OVO704454MRE25@EME, OVO704475MRE26@EME, OVO803485MR@VEC

The page describes 24 kWh/day. The sampled zero tiers omit volume and the
contract text search found no 24 kWh reference. Keep the window visible. Hold
the allowance and confirm what happens above it.

[ENGIE Battery Set & Forget](https://engie.com.au/residential/energy-efficiency/set-and-forget)
· ENG1225581MRE1@EME, ENG1225598MRE1@EME, ENG1230060MRE1@EME

The page describes a VPP and limited places. The sampled Extra contracts lack
explicit VPP wording. Verify whether these revisions fall under the same
agreement before asserting customer control.

[ENGIE EV Flex Charge](https://engie.com.au/residential/product/engie-ev-flex-charge)
· ENG761366MR@VEC, ENG1209073MRE2@EME, ENG1213485MRE1@EME

The Victorian incentive eligibility field describes the overnight 10¢/kWh
credit. The same wording is absent from the two NSW samples. A charging voucher
alone cannot establish the credit. Keep its AEST clock and verify applicability
independently.

[CovaU SolarMax](https://www.covau.com.au/solar-battery/) · COV1117616MRE3@EME

A positive match. The SA detail has a 50 kWh free tier and a 30 kWh peak export
block at 15¢/kWh. The page also describes how overlapping benefits are handled.
Never combine it with
[EnergyAustralia Solar Max](https://www.energyaustralia.com.au/home/electricity-and-gas/compare-electricity-and-gas-plans/solar-max),
which has the same compact title and different terms.

## Collection decision

1. Keep the AER feed primary. Use [products.json](products.json) as a dated
   private research list. Check unmatched families, resolved aliases, and
   possible missing conditions during review. Record the source URL,
   observation date, retailer, offer identity, region, revision, and evidence
   for each feature when promoting a lead. An unmatched name does not establish
   that a plan is formally restricted.
2. Keep availability independent of data quality. Use **unverified** for leads,
   **partial** for supported features with open questions, **complete** only
   for reviewed inputs to a defined calculation, and **stale** after expiry or
   relevant source change. These are proposed publication rules. This audit
   grants no approvals. Do not fabricate a CDR detail or attach an add-on to
   every plan.
3. Revisit automated monitoring after measuring actual change frequency and
   manual review time. Check per-site terms, access, and reuse first. In a spot
   check,
   [GloBird's crawler policy](https://www.globirdenergy.com.au/robots.txt)
   excluded quote, signup, and PDF paths, and its
   [website terms](https://www.globirdenergy.com.au/legal/web-terms/) limit
   reuse. Direct requests for [AGL](https://www.agl.com.au/robots.txt) and
   [Powershop](https://www.powershop.com.au/robots.txt) crawler policies
   returned HTTP 403. Those policies remain unknown. No retailer automation was
   enabled. No personal details were submitted. Prefer official documents and
   authorised sources for inaccessible offers.
4. If monitoring becomes worthwhile, compare relevant page sections and queue
   material changes for review. A local AI reviewer could propose findings from
   permitted evidence. Keep existing review notes non-executable. Build a
   bespoke adapter only after repeatable, worthwhile missing data and permitted
   access are established.

## Method and replay

This is a purposive sample of retailer product pages, FAQs, marketing, and terms
across jurisdictions. We included free-window offers useful to battery
households and selected EV plans as a comparison group. An observation covers a
marketed family, which can span many network variants. The counts cannot
estimate market-wide omission rates. The goal is to find failure modes.

[report.mjs](report.mjs) validates inputs, checks the archived listing counts
against P1a, and verifies the identity and revision of 981 sampled details
including pilots. It looks for the product name or explicit aliases within
titles at the same endpoint after lowercasing and removing punctuation and
whitespace.

It also looks in individual string fields of other sampled contracts. This can
miss rebranding and embedded benefits and can include unrelated variants.
Counts include listings as captured regardless of expiry. The 5000 column only
checks postcode inclusion and exclusion. No entitlement or rate is inherited.

Run from the repository root with the original ignored captures. The first
check includes P1a's reconciliation of duplicate Origin IDs. The second
reproduces the table without accessing retailer sites. Retailer page
observations are manual, dated, and subject to change.

```sh
mise exec -- node audit/discovery/report.mjs | diff - audit/discovery/summary.json
mise exec -- node audit/coverage/report.mjs | diff - audit/coverage/register.md
```
