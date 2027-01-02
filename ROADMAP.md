# Enket product and engineering roadmap

[Current position and next assignment](PROGRESS.md) · [Decisions](DECISIONS.md) · [Architecture](ARCHITECTURE.md) · [Checks](TESTING.md#running-the-checks)

**Which electricity plan makes my battery more useful, and what would I have to do differently?** Show the household when to buy, charge, or sell, what changes in winter, and which conditions could reverse the choice. Show indicative yearly costs where the evidence supports them.

## Phases and completion criteria

**Next · [P13e.7](#p13e7-comparison-clarity-and-usability) · Comparison clarity and usability.**
P13a–d passed locally on dated selections. The national comparison is
private. [January’s reconciliation](audit/market/counts.md) accounted
for 10,838 residential feed revisions. For a home with solar and a
battery, 5,319 reached an annual estimate on at least one supply.
The [sign-up review](audit/market/eligibility.md) kept 2,203 in the
ordinary ranking. Coverage varies by supply.

### P13. Harden and run a public beta

Start with a postcode and two ownership answers. Help the household
compare credible alternatives, understand the routine behind the price,
and see what might reverse the choice. Where switching is limited,
compare feasible tariffs or routines, including finding no benefit.
Report missing answers separately.

| Order | Household question | Status |
| --- | --- | --- |
| [P13a](audit/market/results.md) | Which plans are missing? | Complete locally |
| [P13b](audit/market/website.md) | Which options can I see for my supply? | Complete locally |
| [P13c](audit/market/prices.md) | Can I trust the price and its limits? | Complete locally |
| [P13d](audit/market/experience.md) | Can I explain the shortlist and the routine? | Complete locally |
| [P13e.1 · Eligibility and restricted offers](#p13e1-eligibility-and-restricted-offers) | Can I switch and use the rate behind the estimate? | [Complete locally](audit/market/eligibility.md) |
| [P13e.2 · Battery incentives, VPPs, and ZEROHERO](#p13e2-battery-incentives-vpps-and-zerohero) | Which rewards can I earn while managing my battery? | [Complete locally](audit/market/incentives.md) |
| [P13e.3 · Controlled loads and supply charges](#p13e3-controlled-loads-and-supply-charges) | What does my hot-water circuit add? | [Complete locally](audit/market/circuits.md) |
| [P13e.3b · Controlled load coverage](#p13e3b-controlled-load-coverage) | Could a market offer beat a standing tariff? | [Complete locally](audit/market/sheets.md) |
| [P13e.4 · Subscription plans](#p13e4-subscription-plans) | What if I exceed the allowance? | [Complete locally](audit/market/subscriptions.md) |
| [P13e.5 · Remaining national pricing coverage](#p13e5-remaining-national-pricing-coverage) | Could another tariff cost less after introductory credits end? | [Complete locally](audit/market/switching.md) |
| [P13e.6 · Recommendation quality and sensitivity](#p13e6-recommendation-quality-and-sensitivity) | What would change my choice? | [Complete locally](audit/market/overnight.md) |
| [P13e.7 · Comparison clarity and usability](#p13e7-comparison-clarity-and-usability) | Which offers would I consider, and can I keep my choices? | Next |
| [P13e.8 · Catalogue maintenance and final acceptance](#p13e8-catalogue-maintenance-and-final-acceptance) | Can I rely on the comparison after a price reset? | Planned |
| [P13f · Verify the release candidate](#p13f-verify-the-release-candidate) | Will the comparison work on my phone after an interrupted update? | Planned |
| [P13g · Deploy the public beta](#p13g-deploy-the-public-beta) | Can I reproduce the verified choice from the public link? | Planned |

**P0 · P13e.1–4** covers access, battery benefits, circuit and meter
charges, and subscriptions. **P1 · P13e.5–7** covers remaining prices,
recommendation quality, and comparison clarity. **P13e.8** checks the
private candidate before hosted verification and deployment.

Each numbered P13e milestone, P13f, and P13g is a separate assignment.
Follow the table in order. Verify and commit locally, update the
[handover](PROGRESS.md#next-steps), and stop at the assigned boundary.
Record specific barriers where evidence runs out. Keep
[deferred ideas](BACKLOG.md) outside the beta.

#### P13e. Complete the private comparison

##### Compare every applicable plan

Follow the [coverage decision](DECISIONS.md#regional-evidence-and-rollout).
Account for each revision, supply, and home across market, standing,
regulated, and specialist offers. Include subscriptions. Defer wholesale
pricing, keep those listings visible, and report the exclusion separately.
Preserve the narrower tariff and routine comparisons in WA and the NT.

For each pricing change, check primary evidence for the exact class,
revision, network, and dates. Apply shared rules to every matching offer.
Keep verified benefits, conditional estimates, and unknown terms distinct.
Exercise a supported case and a case where the amount must be withheld.
Compare against independent expectations and the [four first visits](test/plan-comparison.md#four-household-acceptance-cases).
Check a changed household choice through the private site, including
offline edits. Report gains, losses, and remaining gaps by supply and home.

At each milestone [check size and speed](TESTING.md#whole-market-comparison).
Investigate regressions early. Keep hosted budgets and device acceptance
in P13f.

Check [formats](review/editions.md#catalogue-compatibility)
when extending terms or rules. Track
[sources and credits](review/release-readiness.md#independence-and-reuse)
as the catalogue changes, including supplementary tariffs, demand and
solar profiles, and artwork. Recheck the actual output at P13e.8.

##### P13e.1. Eligibility and restricted offers

**Can I switch and use the rate behind the estimate?** Reproduce the
[January picks](audit/market/counts.md#which-picks-need-an-eligibility-check)
for a battery-only home in 2113 and a home with neither system in 2321.
Verify access to the EV overnight rate and the Seniors Card offer.
Check the purchase terms for [Solar Partner Plus](audit/market/eligibility.md#a-purchase-in-5024)
in 5024.
An [installer mention](src/ingest/conditions.ts) cannot prove a purchase.

Audit the inventory for restrictions on joining, using a rate, or earning
a benefit. Distinguish equipment and ordinary address checks. Where a
special rate is uncertain, use an independently verified ordinary rate
on that offer if available. Otherwise withhold the affected result.
Offer [opt-ins](DECISIONS.md#uncertain-offers-and-control) only for common
conditions a household can answer. Put them beside payment discounts in
[Household settings](site/ui/HouseholdSettings.svelte), unchecked by
default. Keep bespoke restrictions visible for inspection.

**Pass when** offers with unresolved sign-up restrictions stay out of
annual and seasonal picks and switching savings. Show an
ordinary alternative or explain why none qualifies. Test confirmed,
unknown, and ineligible cases, including multiple requirements. Check
opting in and out offline. Preserve inspection and exact bill lookup.
Verify a current customer's reference separately from new sign-up access.

##### P13e.2. Battery incentives, VPPs, and ZEROHERO

**In 5024, should I keep ZEROHERO if I manage my own battery?**
Check the [20 new IDs](audit/market/refresh.md#what-changed-overnight)
against their own terms. Compare 10 kW solar and 32 kWh usable storage
with Flow Happy Hour Plus, Origin Battery Earner, Battery Charge,
[AGL Battery Rewards](audit/market/battery-rewards.md), SolarMax,
FOUR4FREE, and ordinary alternatives where available. Use the
[older model](src/home/recurring.md#standard-zerohero) as a regression
reference only.

Model shared free allowances, hourly qualification, daily rewards, and
capped export premiums in the national engine. Verify whether credits
include the base rate or add to it. Separate permission to sell stored
energy, VPP membership, dispatch consent, and event payments. Check which
imports count from 6 pm to 9 pm and which clock applies. Test below,
at, and above 0.03 kWh per hour. Withhold benefits that depend on
[unresolved terms](audit/market/nation.md#remaining-decisions).
The [zero-import example](src/national/dispatch.ts) uses 4 pm to 8 pm.

**Pass when** the same rules work across matching offers. Show which
benefits enter the estimate and which need confirmation in details and
the shortlist. In engine requests only, vary one plan’s reward frequency
on qualifying days, then separately remove its export premium. Check
for a reversal and unchanged costs on other plans. Add no new controls.
Test replacement IDs without carrying over unsupported rights.

**Filter review required for acceptance.** Can a household find plans
that let it manage its own battery using **Matches** alone? In 5024,
compare **Matches**, **Restricted**, and the recommended plan with
**No required VPP** off and on. Check [sign-up conditions](src/national/access.ts)
separately from compulsory or assumed VPP membership and retailer control.
Include optional participation and unknown terms. Missing evidence
cannot establish that the household keeps control.

Record which offers or picks change and why. Recommend keeping,
renaming, or removing the filter based on whether it protects a distinct
household choice. If a preference belongs in Household settings, explain
why and leave any new control for a separate decision.

**Accepted locally on 2 January 2027.** The [replacement review](audit/market/incentives.md)
includes conditional self-managed estimates on two reviewed SA offers.
Event income and the other 18 replacements remain outside the ranking.
The [filter review](audit/market/incentives.md#does-the-vpp-filter-help)
recommends a clearer name. The existing control remains unchanged.

##### P13e.3. Controlled loads and supply charges

**Does switching still save money with off-peak hot water?** Compare
an [omitted circuit fee](audit/market/counts.md#which-daily-charge-is-missing)
with explicit zero and positive fees against tariff and meter schedules.
Distinguish missing main fees, additional circuit fees, and meter fees
that depend on installation, including on general supply. Never infer
a free circuit from an absent field.

Check operating days, dates, and usable hours for single and timed rates.
Test whether choosing the first full-year circuit or diverting half of
midnight–4 am use changes the choice. Keep total household needs fixed.

**Pass when** independent examples agree on whole-home costs with and
without controlled load. Identify the missing term and retain supported
usage costs where totals are uncertain. Reconcile the original 1,294
potential gains for homes with **both** systems, including remaining holds.
Keep the combined private ledger. Report separate **No** and **Yes**
outcomes for each supply and all four homes, including unsupported
circuits. Distinguish newly priced offers from changes to the picks.

##### P13e.3b. Controlled load coverage

**Could a market offer beat the standing tariff?** Prioritise the
five Victorian Origin Battery Earner offers. Review all [440 revisions](audit/market/circuits.md#what-changed-across-the-market)
with only the circuit fee unresolved for a home with both systems.
Apply the [charge policy](DECISIONS.md#uncertain-offers-and-control)
to exact sheets and test a fee that could overturn a close choice.

**Pass when** each revision has a recorded decision. Distinguish
newly comparable offers from changed annual and seasonal picks on
every supply for all four homes. Check an exact bill reference,
a held fee, warnings, and offline reversal. Retain the original
evidence and combined ledger. Track remaining unsupported offers
in the [coverage review](audit/market/sheets.md).

##### P13e.4. Subscription plans

**Would a subscription still save money if I exceeded the allowance?**
Inventory residential subscriptions across all offers. Start with the
[31 revisions flagged in January](audit/market/counts.md#outstanding-terms).
The [mapper](src/ingest/market.ts) recognises zero-priced purchase
schedules. Check for other structures and verify recurring fees, included
energy, reset periods, excess rates, equipment, battery charging, exports,
and control conditions.

**Pass when** comparable subscriptions and conventional plans serve the
same needs. Check costs below, at, and above the limit and across a reset.
Explain the excess cost. Identify the missing terms on subscriptions that
still lack an estimate, including any dependence on wholesale prices.

**Accepted locally on 2 January 2027.** The
[subscription comparison](audit/market/subscriptions.md) tests the
allowance, buffer, and reset. Keep 31 managed revisions visible
without savings until the household balance, retailer dispatch,
and terms after a breach are known. Separate 240 wholesale
memberships. No annual or seasonal pick changed.

##### P13e.5. Remaining national pricing coverage

**Would another plan cost less once the introductory credit ends?**
Start with the [ordinary sign-up review](audit/market/eligibility.md#ordinary-sign-up-follow-up).
At 5024 and 2321 with neither system, check whether a cheaper Sumo
offer is open to an ordinary switch. Include broadly available new
customer and direct online offers in Matches with the actual conditions
under What to check. Verify the exact terms first. Preserve partner,
move-in, and other special restrictions. Test returning customers,
existing accounts, mixed conditions, and exact bill references.
Report changed picks across the four homes. Add no new checkbox.

Work through the [remaining terms](audit/market/counts.md#outstanding-terms)
in household impact order. Prioritise verified solar profiles, export
tiers, conflicting free hours and caps, additional fees, and recurring
discounts. Confirm supply boundaries, clocks, and generation before
assigning a city. Separate one-off credits from ongoing costs.

**Does cheaper usage cover a fixed membership fee?** Check offers
with published usage rates for compulsory monthly or annual fees,
including charges described outside the membership field. Use
[Energy Locals](https://energylocals.com.au/help/what-is-the-membership-fee/)
as a historical example. Verify the exact revision, network, dates,
GST, billing period, and whether supply already includes the fee.
Keep a fee paid with the plan separate from a membership required
before joining. Distinguish both from [included energy and wholesale
access](audit/market/subscriptions.md).

Test the [fee reader](src/ingest/conditions.ts) and
[annual calculation](src/national/recurring.ts) against independent
bills. Count the fee once. Compare identical usage below, at, and
above break-even, including the end of a fee waiver. Test missing
and conflicting terms. Withhold affected totals and savings. Check
an existing customer's exact bill separately from offers open to
switchers. Never transfer an old fee to a replacement plan or infer
availability from a historical bill.

For the [Ausgrid ENGIE offers](#compare-similar-engie-offers), verify
whether 100% GreenPower is compulsory for each revision. Reconcile the
$1/week tier with the 14.28¢/day description. Test the
[fee rule](src/ingest/conditions.ts) against both formats. Count a
compulsory charge once, explain an optional charge, and withhold the
affected total if unresolved.

Check demand units, intervals, resets, expiry, and successor terms.
Apply straightforward supported rules. Keep ambiguous amounts held.
Bring evidence of a widespread change in household choices to the owner
before adding complex demand or expiry calculations.

**Pass when** every revision has a traceable outcome on each supply
for each home. Compare the first year with ongoing costs where a credit
can reverse the choice. Keep supported usage costs separate. Keep
shorter examples in the strict study. On the website, [estimate active
rates for a year](DECISIONS.md#approximate-yearly-costs), show the end
date, and never assume a successor price.
Record the reason, evidence, date, and scope of each exclusion.
Unresolved terms stay open for final reconciliation.

**Accepted locally on 2 January 2027.** The [switching replay](audit/market/switching.md)
includes ordinary direct channels and checks two welcome credit
reversals. Preserve ongoing membership costs and withhold unresolved
GreenPower totals. The [later price review](audit/market/remaining.md)
resolves matching bundles, circuit assumptions, and further tariffs.
Carry the remaining evidence gaps into P13e.8.

##### P13e.6. Recommendation quality and sensitivity

**How much spare solar or overnight charge would change the pick?**
Verify the current-plan revision against the bill or clearly identify
the household’s own rates. A new listing with the same name can have
different terms. For two shortlisted plans, vary only the share of
stored solar sold. Keep [scheduled break-even curves](BACKLOG.md#pricing)
deferred and preserve the [existing tests](src/national/crossover.test.ts).

Separately test the same overnight kWh spread across 8 pm–6 am and
midnight–4 am. Compare against the whole-day profile. Check fallback
profiles and controlled-load allocation separately. Hold needs and
flexibility equal across offers. Start with a sensitivity study, leaving
the existing daily inputs and reserve unchanged.

Keep sensitivity tests in the study. Lead with estimated prices
and list the conditions that could change the bill. For example,
show [Tango’s possible meter fee](audit/market/remaining.md#what-if-the-meter-fee-applies)
beside the price. Add no confidence score, risk label, or extra
controls for close results.

**Pass when** a household can explain a close result and the overnight
charge needed above reserve after evening sales. Count overnight use
once. In the study, record when sales, timing, or reward frequency
changes the plan or timer. [Vary one assumption](DECISIONS.md#modelling-scope) and explain
uncertainty when only the amount changes.

**Passed locally.** On the [5024 shortlist](audit/market/overnight.md),
Flow leads at 50% and Origin at 74%. At 73%, moving the same use
to midnight–4 am reverses a 9¢ lead. Keep the overnight calculation
in the study. Prices, conditions, and controls stay as they are.

##### P13e.7. Comparison clarity and usability

**Which of these similar offers can I use?** Match the circuit first.
Group a retailer’s genuinely identical tariffs only after checking supply,
usage, allowances, discounts, restrictions, and export terms. The two
Origin Battery Earner controlled-load tariffs in 5024 have matching main
price bars, but their circuit rates differ. Keep them separate.

###### Separate unpriced plans

**Which offers could I compare if I knew one more term?** After
matching the supply and circuit, show each offer in one tab.
Apply [access restrictions](src/national/access.ts) first.

- **Matches** has an annual comparison for this home and no known
  barrier to switching. Keep eligibility checks visible.
- **Restricted** explains what prevents switching, including a closed
  offer or an unmet joining condition. Show any missing price as well.
- **Unpriced** explains why an annual estimate is unavailable when
  there is no known switching barrier. Show supported partial costs
  and what the household or Enket would need to confirm.

Keep [ENGIE Extra](audit/market/subscriptions.md) in Restricted.
Wholesale pricing alone belongs in Unpriced. A separate sign-up
restriction takes precedence. Keep access and price reasons distinct
even when both apply. A missing price never means zero.

**Pass when** the three counts reconcile with all visible offers.
Test a restriction clearing with and without an annual estimate,
a missing term being resolved, and a supply with no Matches.
Preserve search, filters, stars, exact bill references, and supported
savings across tabs. Browsing must leave picks unchanged. Check all
four homes offline on desktop and phone.

Use the [private coverage report](audit/market/coverage.mjs) to trace
unpriced offers by reason, revision, supply, and home. Separate
deferred wholesale pricing from missing evidence and unsupported
calculations. Count distinct revisions separately from affected
home and supply combinations. Prioritise gaps that could change a pick or
give a home its first comparison. Include missing prices on Restricted
offers in the review without double-counting them in the tabs.

###### Compare similar ENGIE offers

**Does GreenPower change my bill if I have solar without a battery?**
Replay the 1 January 2027 Ausgrid records for NSW. Everyday
(`ENG1229676MRE1@EME`) and both GreenPower offers
(`ENG1229265MRE2@EME` and `ENG1229177MRE2@EME`) share usage, supply,
discount, and solar export rates. All three displayed $846.76 a year.
Everyday alone lists a possible $3.25 Australia Post counter payment fee.

**Pass when** one expandable ENGIE result shows Everyday and the
GreenPower alternative with the [verified charge or uncertainty](#p13e5-remaining-national-pricing-coverage) visible before
expansion. Show the two matching GreenPower versions together. Keep
payment conditions visible and move long IDs into expanded details.
Search by ID must reveal the exact version for starring, shortlisting,
matching a bill, and opening Energy Made Easy. Keep different tariffs
separate even when annual estimates tie.

###### Catalogue wording and access

Replace the [blanket catalogue labels](site/README.md#catalogue-wording)
and the fixed coverage value in the snapshot and comparison. Distinguish
which offers are listed, which can be priced, and who can switch. Keep
fictional and private labels. Show wholesale exclusions, WA and NT limits,
and missing terms where they affect a choice.

**Pass when** every exact version, restriction, star, offer link, and
shortlist action remains accessible. Check catalogue wording from entry
through recovery, gaps, limited supply, results, and the shortlist.
Verify search, current references, and unpriced alternatives on
desktop and phone. Check keyboard navigation, focus,
touch, reflow, doubled text, and offline return. Keep decision-changing
conditions beside the result.

###### Exclude retailers

**Would I still save by leaving my retailer?** Start with all brands
shown. Add **Retailers** to the [results filters](site/ui/PlanFilters.svelte).
Offer a searchable checklist of local brands with plan counts, a visible
hidden count, and **Show all retailers**. In plan details, offer
**Hide all [brand] plans** with an immediate **Undo**. Both controls
edit the same exclusions. Keep sister brands independent.

**Pass when** hiding the leading brand updates recommendations and
removes its offers from Matches, Restricted, Unpriced, and the
shortlist. Check counts in each view. Preserve stars and keep a
hidden current plan as the savings reference. Search cannot bring
a hidden offer back. Test a single-retailer supply and an empty shortlist.
**Show all retailers** preserves other filters. **Show all plans** clears
exclusions too. Verify that restoring a brand brings back its starred
plans without changing prices or access.

###### Remember preferences on this device

**Can I return without rebuilding my shortlist?** After exclusions work
for one visit, offer **Remember on this device**, off by default. Explain
what another user of this browser could see. Start with hidden brands,
then cover custom rates, household limits, and starred plan versions.
Use versioned `localStorage` for one home. Offer **Forget this home**
to erase saved data and stop saving. Keep the current comparison usable.

Offer to resume the saved home separately from starting fresh. Preserve
[fresh bookmarks](DECISIONS.md#bookmark-a-home) and keep preferences out
of links and requests. Reconfirm supply where needed. Keep eligibility
answers, consent, and results out of storage. Record the opt-in exception
to the [visit-only rule](DECISIONS.md#frontend-and-identity) before
enabling persistence.

**Pass when** a return visit restores opted-in choices offline with the
loaded catalogue. Recalculate against current offers, flag unavailable
stars, and never silently substitute another revision. Test a new brand,
a different home, a shared link, and forgetting followed by reload.
Check that declined, blocked, full, corrupt, or incompatible storage
leaves comparison usable and never reports a failed save as successful.
Verify both milestones on desktop and phone across the
[four household journeys](test/plan-comparison.md#four-household-acceptance-cases).

###### How Enket works

Finalise the existing [guide](site/ui/HowItWorks.svelte) against the
expanded catalogue. Walk through one independently verified reversal,
including effort, equal household needs, and where to find usage and
generation. Explain why old grid readings can hide a new routine and
why no NEM12 file is needed. Cover losses, reserve, export limits,
control, eligibility, average days, missing prices, and limited supply.
Check sources, dates, privacy, corrections, and
[offline return to the same shortlist](test/site/guide.spec.ts).

##### P13e.8. Catalogue maintenance and final acceptance

**Can I trust the same shortlist after a price reset?** At entry, present
actual changes between captures, a multi-retailer reset rehearsal, and
measured human review effort separately. Distinguish scheduled ends from
repricing. Ask the owner then whether the evidence suffices. Until that
decision, retain the real price change requirement. This question does
not block P13e.1–7.

Repeat the [national procedure](review/editions.md#national-edition-pass) on the
expanded candidate for a quiet refresh and a real substantial price
change. The [January refresh](audit/market/refresh.md) and synthetic
reset cover only part of this evidence.

- Give each catalogue edition a permanent snapshot ID. Record the Git
  revision that built it, the calculation rules, the build time, and
  references to the exact private inputs and review decisions.
- In an isolated workspace, restore a previous edition and independently
  rebuild it from those inputs. Match the snapshot and network file
  hashes. With the same household settings and comparison date, verify
  the recorded shortlist, estimates, and warnings without changing the
  active catalogue.
- Document and repeat the [private update procedure](audit/market/processing.md#repeat-a-private-comparison).
  Specify when to advance the baseline, what to retain and for how long,
  and which temporary files can be removed. Demonstrate on a copy that
  cleanup preserves the evidence needed to replay retained editions.
- Reconcile the directory, listings, detail bytes, supplementary sources,
  and gaps. Track new, changed, expired, withdrawn, and returning offers.
  Investigate lost choices even on unchanged records. Measure human review
  minutes and item counts separately from collection, waiting, and engineering.
- Repeat [independent price checks](#p13c-verify-prices-and-household-choices)
  and all four journeys on every supply. Report annual and partial outcomes,
  exclusions, gaps, and changed leaders by network, class, and home.
  Report the opening circuit answer and separate-circuit results
  alongside the combined private study. Recheck opt-ins and bill references.
  Check shared, remote, embedded, and neighbouring supplies. Preserve the
  [distinct study populations](audit/README.md#choose-the-right-comparison).
- Verify dense files, performance, privacy, offline edits, missed updates,
  rejection, retry, and rollback without reviving withdrawals. Confirm
  who handles [collection failures](review/editions.md#when-collection-fails).
- Apply the agreed [independence and source checks](review/release-readiness.md#independence-and-reuse)
  to the actual output. Check credits, assets, exceptions, methodology,
  freshness, and corrections. Recheck coverage after any removal.

**Pass when** the private candidate can be reproduced and maintained,
with every applicable offer compared or specifically excluded under
the agreed scope. Report unresolved evidence or owner decisions as
blockers. A small sample, an unexplained omission, or a list of names
cannot establish acceptance. Stop before hosting or activation.

#### P13f. Verify the release candidate

**Will the same comparison work on a slower phone after a failed update?**
Prefer simple, low-cost static hosting. Choose a host, spending limit,
supported devices, and performance budgets from measured needs. Use the
[hosted checklist](review/release-readiness.md#hosted-verification) in an
authorised non-production environment. Start with synthetic data where
needed. Keep real files private until authorised for the hosted trial.

**Exit evidence**

- Repeat all four homes on every advertised route and boundary. Cover
  each advertised jurisdiction, supported browsers, lower-powered phones,
  and what households outside coverage see.
- Add repeatable browser performance checks for typical and large catalogues.
  Time cold load, submission to first usable comparison, and an offline export
  edit to updated picks. Check responsiveness while filtering and shortlisting
  on a lower-powered phone. Record device, browser, catalogue size, repeated
  timings, and variation before setting regression limits.
- Measure transfer size, memory, and failures.
  Check cache order, old tabs and clients, privacy, logs, alerts, and expiry.
- Rehearse interrupted releases and safe recovery with disposable authority.
  Restore site and catalogue separately. Record outcomes and responsible
  operators. Resolve all launch blockers and obtain the owner’s decision
  on the exact reviewed candidate. Stop before production.

#### P13g. Deploy the public beta

**Can I reproduce the verified choice from the public link?** Require
explicit production authorisation and a [signed decision](DECISIONS.md#manual-static-publication)
for the exact transition. Deploy the verified site and catalogue. Check
the live version, critical journeys, and recovery. Stop or recover
safely on a mismatch. The [beta is public from day one](DECISIONS.md#regional-evidence-and-rollout).
Keep informal feedback separate from visits. Monitor corrections and
distinguish coverage losses from a genuine lack of choice.

#### Source checks throughout P13

Review the [automatic processing report](audit/market/processing.md#when-to-update-the-engine)
at each collection. Record where the engine needs extending, which
household choices could change, and which cases need source evidence.
Check losses on unchanged bytes separately from genuine tariff changes.

The owner expects regular refreshes, possibly monthly, with
[no enforced review interval](DECISIONS.md#catalogue-maintenance).
The [December review](audit/national/20261231-sources.md#independent-baseline-and-deadlines)
is historical. The [January check](audit/market/refresh.md) found new GloBird and
Origin IDs. Review those separately from the retired examples. Check
the 11 January EnergyAustralia ends, the [other recorded ends](audit/market/inventory.md#feed-reconciliation),
Rimfire access, and any same-ID changes or successors against fresh
evidence. Never extend regulated terms beyond their actual period.
The earlier January and February maintenance dates impose no renewal
requirement.

## Effort and open decisions

No launch date, provider, paid plan, or automatic publication is agreed.
Keep [R-25](audit/findings.md#at-the-next-maintenance-pass-on-each-path)
for historical seasonal maintenance. Since the
[December review](audit/20261231-repository-review.md#launch-issues),
[shared terms](audit/market/nation.md#shared-terms),
[repeatable processing](audit/market/processing.md), and the
[current timer display](site/LimitedOffer.svelte) have local evidence.
Recheck scale and recovery on the final candidate. Public wording and
coverage reporting remain open in P13e.7.

## Completed work

Historical checks protect the reasoning behind a decision. Old products, quotes, prices and local counts have no privileged place in national acceptance. Keep [study populations](audit/README.md#choose-the-right-comparison), independent billing, dispatch and private file replay available for investigation.

### P13a–d. Local evidence

These checks passed for the original selections. Repeat the relevant
checks on the expanded catalogue. The [P13c study](audit/market/prices.md#household-results)
found annual comparisons between retailers on 2,559 of 2,981 feed
supplies. On 71 supplies, only unverified listings were available.
Ordinary offers changed 11 prior Victorian solar-only shortlists.
Keep the three additional WA and NT supplies separate.

#### P13a. Measure the whole market

The [inventory](audit/market/inventory.md) and [diagnostic](audit/market/results.md)
separated source revisions from postcode and distributor matches.
Recheck pagination failures, incomplete sources, and unmapped neighbours
before treating a missing listing as a withdrawal.

#### P13b. Expand the website

The [website reconciliation](audit/market/website.md) checked the
private selection by route. Retain [dense network checks](audit/market/results.md#dense-comparisons),
independent builds, bounded downloads, incompatible editions, and local
postcode resolution when adding offers.

#### P13c. Verify prices and household choices

**Would an ordinary offer beat the battery plan once I follow its rules?**
The [independent study](audit/market/prices.md) checked a dated selection.
Repeat the following checks as coverage expands.

1. Give every offer the same needs and flexibility. [Vary one assumption](DECISIONS.md#modelling-scope) before adding household questions or refining dispatch. Test battery sale and grid charging refusals, winter demand, export limits, and cases where a change offers no benefit. Check very low costs, credits, and reversals individually.
2. Verify new and changed terms independently. Derive expected energy, prices, and holds outside the implementation. Reprice observed flows separately from validating dispatch. Use the [test matrix](#p11f-representative-australian-tests), reserve unseen cases, and demonstrate a deliberately wrong answer is detected. Investigate every changed choice and error outside the [±$50 modelling target](DECISIONS.md#approximate-yearly-costs). Keep the separate financial closeness threshold and exact ties.
3. Reconcile all four first visits on every supported route, starting with 10 kW solar and 32 kWh usable storage when installed. Verify annual and seasonal comparisons and exact current references. On limited supply, compare two feasible routines or tariff options with the same needs. Test losses, refusals, and cases with no benefit. Compare Node and Chromium, including calendar boundaries, daylight saving, expiry, withdrawals, and offline edits. Test offers starting after the [fixed timer examples](audit/20261231-repository-review.md#dated-timer-examples).

**Exit evidence.** Report results privately by network, tariff structure, and household. Show how many have multiple comparable offers from different retailers, how many can only compare tariffs or routines, and which estimates remain held. Explain all discrepancies and their effect on a shortlist. Carry forward a dated list of unresolved evidence and owner decisions. No unsupported amounts, silent assumptions of access, or unqualified winners.

#### P13d. Prove the experience with real choices

**Can I make a useful shortlist quickly, even with hundreds of offers?** Test the largest real lists, similarly named variants, empty filters, and single-supplier areas. Check search, sorting, current-plan entry, bookmarks, shortlists, seasonal differences, timers, and recovery. Preserve exact versions and explain what could change a close result. Test keyboard, touch, focus, reflow, doubled text, and offline use on desktop and phone. Follow the [design review process](DECISIONS.md#frontend-and-identity) for changes.

##### Household observation

The [owner will share the beta informally](DECISIONS.md#regional-evidence-and-rollout) in private groups and with friends and coworkers. No separate household or user testing is planned. A useful shortlist in 15 seconds remains a design goal. Automated timings cannot establish it. Revisit selection persistence if feedback warrants it.

**Exit evidence.** Record local results across regions, including limited-choice areas. Show how to check a timer, recognise a restriction, revise one assumption, and explain a close seasonal trade-off. Verify focus and accessible names during routine, filter, and reference edits. Record limitations, fix material issues, and retest. Check the beta wording locally on entry, recovery, coverage, limited supply, results, and shortlist screens. Identify the catalogue, eligibility conditions, and limits of the estimates. Preserve accurate fictional and private labels. Repeat the [release checks](review/release-readiness.md#household-acceptance) on the exact candidate, including device and screen-reader checks under P13f.

### Completed through P8d

[Research and simulation](ARCHITECTURE.md#trace-simulation-and-private-files), [design exploration](design/README.md), [evidence review](audit/p8b.md) and [journey inventory](test/plan-comparison.md).

### P9. Generalise comparison across real plans

[Classification](audit/sapn/revisions.md) linked exact offers to household actions. The [readability survey](audit/sapn/baselines.md#production-survey) informed [current guidance](AGENTS.md#readability).

#### P9 household engine refactor

[Preserved results](src/home/README.md#compatibility) through the behaviour-preserving refactor.

#### Evidence and exit criteria

[Local acceptance at `84b563a`](audit/sapn/study.md#regional-outcomes) covered regional outcomes, household decisions, verification, the consumer API and national gaps.

### P10. Make private review manageable

[Scoped corrections, refresh and workload](audit/regional/refresh.md) with [private review history](review/README.md). Human throughput remains unmeasured.

### P11. Publish the catalogue and comparison API

#### P11a. Data-driven regional catalogues

[Regional catalogues and worker validation](audit/regional/catalogues.md) demonstrated additions and withdrawals.

#### P11b. Reliable collection and refresh

[Recovery and expiry](audit/regional/refresh.md#collection-and-manual-review) tested separate evidence clocks.

#### P11c. Nationwide tariff coverage

[Regional examples](audit/regional/tariffs.md) included all eight jurisdictions with narrow coverage.

#### P11d. Static publication

[Local release rehearsal](audit/regional/publication.md) exercised manual approval and rollback with test keys.

#### P11e. Performance and national acceptance

[Desktop and physical phone checks](audit/regional/browser.md) covered the staged sample and monthly fallback. Real hosting, distribution and national readiness remain open.

### P11f. Representative Australian tests

The [pre-website review](audit/regional/comparison.md#household-gaps-at-the-regional-baseline) found an empty ranked list on 16 of 17 routes. The [frozen draw](audit/national/draw.md#frozen-design) separated portable cases, independent private answers and unseen validation. [Acceptance](audit/national/draw.md#acceptance-review) demonstrated a positive case and a rejection or hold in each jurisdiction and recorded [20 discrepancies](audit/national/draw.md#household-discrepancies-at-p11f).

Keep this matrix for future samples. Before comparison, record the dated inventory, eligible population, grouping, method, seed, exclusions and missing evidence. Compare the mix to the inventory and explain deliberate oversampling. Count revisions once across postcode keys. Keep a stable regression set, rotate a portion on refresh and reserve unseen families or networks. Include separate WA and NT sources. Test intersections that could change a choice.

| Dimension | Required cases |
| --- | --- |
| Location | ACT, NSW, NT, QLD, SA, TAS, VIC and WA. Every network proposed for release. Metro, regional and remote supply, shared postcodes, town confirmation, competing retailers, limited choice and unsupported areas. |
| Household | [Four first visits](test/plan-comparison.md#four-household-acceptance-cases) per route using postcode and ownership alone. Test solar with battery, battery only, solar only and neither. Start both systems at 10 kW solar and 32 kWh usable. Vary size, reserve, inverter, heating, evening use, solar yield, import and export limits and willingness to automate. |
| Tariff | Flat and time-of-use prices, free or cheap windows, controlled loads, caps, excess, discounts, export tiers, rewards and retailer control. Include unknown units, conflicts, closed offers and structures we cannot price. |
| Time and change | Local and fixed clocks, half-hour offsets, daylight saving, midnight, weekends, winter and summer, expiry, changed versions and withdrawal. |

Derive expected energy, costs, reversals and holds independently. Compare Node and Chromium against those answers and demonstrate detection of an incorrect answer. Record expected and actual outcomes, gaps and defects by region and tariff. Keep portable unbranded examples, synthetic boundaries and private [source checks](audit/national/draw.md#independent-source-checks) separate. Behaviour tests cannot measure population coverage.

### P11g. One national comparison engine

[Local acceptance](audit/national/validation.md#acceptance-review) resolved all twenty discrepancies and checked [reserved answers](audit/national/validation.md#reserved-answers) and [real alternatives](audit/national/validation.md#real-alternatives). One worker reads mixed terms, distinguishes inspection from switching and honours equipment limits, control refusals and saved choices. [Portability checks](test/helpers/portability.ts) move the same terms across networks and change membership without a worker change. Keep the [builder and worker isolated](TESTING.md#national-comparison-and-validation).

### P11h. Repeatable catalogue updates

The [local rehearsal](audit/national/editions.md#acceptance-review) reproduced two pairs of editions, compared exact changes and exercised interrupted refresh, withdrawal, expiry, monthly fallback and signed rollback. [Four homes](audit/national/editions.md#recovery-and-household-outcomes) retained the last compatible comparison and its age. Report [network measures](audit/national/editions.md#regional-measures) with separate denominators for mapping, collection, review, actions, seasonal and yearly prices.

### Pre-P12 review

[Six local milestones](audit/findings.md#review-reconciliation) checked reserve, timers, refusals, recovery, available charge and price uncertainty. The [remaining work](#effort-and-open-decisions) has separate triggers.

### P12a. Visual comparison and approximate costs

[Local acceptance](audit/national/annual.md#acceptance-review) covered seasonal bands, limits, excess prices, permissions and [demand and solar reversals](audit/national/annual.md#local-actions). The [independent ledger](audit/national/annual.md#independent-annual-answers) agreed on 81 synthetic estimates and 36 orders. The original twelve in that study have no supported annual amounts. See the [later private comparison](audit/national/private.md) for real yearly estimates.

Retain the [two $50 decisions](DECISIONS.md#approximate-yearly-costs). Match dates, rates, flows, initial and final charge and eligibility. Report errors by group and investigate every error outside ±$50 and every changed choice. Separately test configurable closeness on exact differences, both signs, equality, ties, held values, order, seasonal trade-offs and crossovers.

### P12. Build the website

**Completed locally.** The [integrated streams](audit/findings.md#combined-verification) and [private acceptance](audit/national/private.md#private-acceptance) establish the starting point for P13. The briefs below preserve the original acceptance cases and stopping points. See [P13d](#p13d-prove-the-experience-with-real-choices) for local journey acceptance.

**Which plan would I choose for summer, winter, or the whole year?** Follow the [Eucalyptus design](design/README.md). Review the comparison with the owner in Storybook, using the existing controls and the [prototype](design/prototype.md#try-the-historical-prototype) for reference. Get feedback on changes before implementing them. Reuse the reviewed components in a single accessible static site powered by the [national worker](ARCHITECTURE.md#how-the-comparison-stays-fair). Keep prototype code, synthetic catalogues, and development tools out of production.

**Integration baseline.** The website’s [Vite scripts](package.json) and [Storybook builder](showcase/config/main.ts) share [one Svelte registration](vite.config.ts). Preserve the development server’s file restrictions and verify both live and static stories when changing this setup. Bundle the national module worker with Vite and retain the independent [esbuild checks](test/helpers/bundle.ts). Verify the shipped site and worker exclude review data and Storybook.

**Website acceptance.** The [four household journeys](test/plan-comparison.md#four-household-acceptance-cases) must work end to end on desktop and phone. Verify the [comparison interactions](test/browser.md#comparison-review-checks), exact references, plan conditions, network selection, side-by-side comparisons, offline edits, recovery, accessibility, and [privacy](DECISIONS.md#privacy-and-transparency) in the built site. Use [one website](DECISIONS.md#one-website) and label the data it loads.

#### P12c. Correct the frontend

[All nine fixes passed locally](audit/findings.md#frontend). The original acceptance
criteria below refer to the [reviewed source at `34b2185`](audit/README.md#trace-an-older-decision).

**Can I trust that these plans match my supply, my settings, and the routine I can follow?** Complete all nine milestones in order as one assignment. Use the [triage](audit/20261231-frontend-triage.md) for worked examples and review IDs. Turn the temporary probes into regression tests. Keep the [approved interface](DECISIONS.md#frontend-and-identity), [worker contract](ARCHITECTURE.md#website-visits), and existing prices. No private archives are needed.

**First, protect decisions in the [original interface](audit/20261231-frontend-triage.md#current-preview).**

| Milestone | Acceptance evidence |
| --- | --- |
| 1. Confirm the network · C2 | In [supply tests](test/site/supply.spec.ts), delay Ausgrid at 2113 and attempt Endeavour. Show progress. Disable the choice and submit button together while waiting, or honour the newer answer. The header and offers must match the accepted choice. Verify town confirmation, **Change home**, and late replies. |
| 2. Recover after an edit · A3 | In [recovery tests](test/site/recovery.spec.ts), fail a local rate edit on the Reward and Export shortlist. Restoring the last valid settings clears the error and enables comparison. Identify unapplied edits, end pending announcements, and verify explicit retry online, offline, and after worker loss. Put failure and withdrawal notices in the main content of both layouts. Check focus and a 44 px retry target. |
| 3. Explain the timer · A11 | At 5000, change only winter solar generation from 100% to 0%. [Switch the selected routine](test/site/offers.spec.ts) to check why Balanced costs $420.92 on Base and Set and forget costs $539.68. Only Balanced uses paid top-ups. Neither sells stored solar. The [simplified details](design/comparison.md) supersede paired labels. Check combined actions, Custom sale limits, and withheld costs. Keep advice off blocked plans. |
| 4. Navigate the shortlist · A9 | In [choices](test/site/choices.spec.ts), delay a two-plan comparison and verify pending feedback and stable focus. On a phone, advance through three plans, filter them out, and restore All rates. The visible columns, count, and arrows must agree after restoration and reselection. |

**Next, verify [catalogue changes](audit/20261231-frontend-triage.md#before-the-affected-catalogue-changes) before expanding coverage.** Build fictional editions with the [existing harness](test/site/server.ts). Keep fixtures out of the release.

| Milestone | Acceptance evidence |
| --- | --- |
| 5. Keep offers visible · A4 | After the last recurring offer disappears, both remaining examples appear without reloading. Test each hidden quick filter and the rate menu in [comparison tests](test/site/comparison.test.ts), then exercise a verified edition change in the browser. Preserve saved choices, exact references, stars, and vetoes. |
| 6. Compare feasible routines · A1, C4 | In [limited offers](site/LimitedOffer.svelte), explain why a 1 kW import limit rules out the usual routine while moving 3 kWh to midday allows a $4.80 example day. Test fully constrained days, missing units, and two unavailable dates. For a shift with missing units, explain only the conditional price direction. Withhold unsupported prices, savings, and timer instructions. Check limited pages and mixed lists, including closing details and restoring focus. |
| 7. Explain scheduled rates · A2 | Use the triage’s 11:00–15:00 example. With winter solar at 25%, only the uncapped offer supports a yearly estimate. Distinguish unknown, uncapped, and tiered terms across [bands](site/ui/household.ts), [offer details](site/offers.ts), accessible text, and the [shortlist](site/ui/shortlist-lines.ts). Show when 12¢ replaces 4¢ or flag variation. Check multiple windows, household-only use, and overlapping direct and stored credits. Never extend one example to the year. |

**Finish with bill entry and plan conditions.**

8. **Correct a bill · A13, A6.** On Done and submit, focus the invalid rate, allowance, cap, or time control and associate its error. Update the [existing focus expectation](test/showcase/household.spec.ts#L327). Verify that changing free hours to 15¢ removes a stale **No cap** choice after saving and reopening. Preserve deliberate paid tiers. Returning to free hours requires a valid allowance choice.
9. **Understand the exact offer · A5, A8, D3, A7, A10, C3.** Test [requirements and reasons](site/offers.ts#L190) in both clients. Distinguish equipment limits from refusals, preserve unknown checks, and use natural lists with Oxford commas. Hide empty home sections and zero discount clauses while retaining payment conditions. Distinguish duplicate [source names](site/ui/CatalogueNotice.svelte#L64) by version.

**P12c acceptance · E1–E3.** Reproduce each defect before fixing it. Test independent rules at the [smallest boundary](TESTING.md#choosing-the-test-boundary). Check cancellation, mismatched replies, and exact selections. Run the [required checks](TESTING.md#running-the-checks) for each milestone. At final review, verify the [four journeys](test/plan-comparison.md#four-household-acceptance-cases) offline in Storybook and the built website on desktop and phone. Check privacy, release isolation, keyboard and touch use, focus, and 320 px reflow with doubled text. Add axe checks for supply, coverage gaps, limited plans, shortlists, failures, and withdrawals. Review [site TypeScript coverage](audit/20261231-frontend-triage.md#verification-and-gaps) separately from the existing CI threshold.

Record evidence and remaining uncertainty in [PROGRESS.md](PROGRESS.md) with each local commit. Stop at local verification. Leave narrowed selection persistence (A13) for an owner decision. Keep extra battery examples, optional polish (B2, D1, D2, and D4), and speculative guards (A12) outside this assignment.

#### Private catalogue for beta

[All three milestones passed locally](audit/national/private.md#private-acceptance) through `99563b4`.

**Which real plan could cost less, and what would I have to do?** The [twelve examples](audit/national/validation.md#reserved-answers) test partial answers. Keep that sample intact. Measure progress by the homes that can make a meaningful choice.

1. **Show the first real pair privately.** Start in Adelaide 5000 with two different retailers. Reuse the [earlier worked offers](audit/sapn/study.md) after checking their exact current terms. Compare the same 10 kW solar and 32 kWh usable battery home at [listed rates](DECISIONS.md#approximate-yearly-costs). Show the annual difference, the seasonal trade-off, required actions, and a change that could reverse the choice. Verify prices independently. If an offer lacks the necessary evidence, keep it visible and find another candidate. Label the plans accurately and keep real offers out of public distribution.
2. **Repeat across networks.** Automate common schedules and reuse verified source interpretations. Prioritise accessible, comparable alternatives. Keep an explicit reason for each missing comparison. Test a complete positive example for each new structure and protect the conditions that change a decision. For limited supply compare two feasible routines or tariff options, including refusals and cases with no benefit.
3. **Prove the private handover.** Run all four homes at every supported location. Check neighbouring networks, version changes, unsupported areas, and offline edits. Report actual coverage separately from the frozen samples. Record owner decisions and missing evidence for public release.
