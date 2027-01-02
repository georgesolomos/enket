# Enket roadmap

**Can I switch to a cheaper plan and still use my battery the way I want?**
Start with a postcode and two ownership answers. Show the annual and
seasonal costs, the routine behind them, and what could reverse the choice.
Where switching is limited, compare tariffs or routines on the same supply.
Finding no benefit is a useful answer. Missing evidence is a separate gap.

## Phases and completion criteria

**Private comparison · P13e.8 is next.**
In 5024 the separate circuit can change which retailer leads. The
[local comparison](audit/market/experience.md#switching-and-missing-prices)
keeps exact versions and stars separate. The next check is whether a
household can trust that shortlist through a price reset.

### P13. Harden and run a public beta

| Order | Household question | Finish with |
| --- | --- | --- |
| [P13e.7](#p13e7-comparison-clarity-and-usability) | Which offers can I use and keep? | A tested shortlist on desktop and phone |
| [P13e.8](#p13e8-catalogue-maintenance-and-final-acceptance) | Can I trust it after prices change? | A tested update process and a verified private catalogue |
| [P13f](#p13f-verify-the-release-candidate) | Will it work on my phone after a failed update? | An authorised hosted trial and owner decision |
| [P13g](#p13g-deploy-the-public-beta) | Can I repeat the choice from the public link? | A separately authorised release and live checks |

Take one row per assignment. Start with the [handover](PROGRESS.md#next-steps).
Verify and commit locally, record evidence barriers, update the handover,
and stop at that boundary. Keep [deferred work](BACKLOG.md) outside beta.
[Completed studies](#completed-work) establish local results on dated
selections. They grant no authority to host or publish.

### P13e. Complete the private comparison

#### Compare every applicable plan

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

### P13e.7. Comparison clarity and usability

[Offer tabs](#separate-unpriced-plans) · [ENGIE](#compare-similar-engie-offers) ·
[Coverage](#catalogue-wording-and-access) · [Retailers](#exclude-retailers) ·
[Preferences](#remember-preferences-on-this-device) · [Guide](#how-enket-works)

Match the circuit first. Keep the two 5024 circuit tariffs separate.
Group equivalent tariffs from one retailer only after checking supply,
usage, allowances, discounts, restrictions, and export terms.
Complete the six checks below with exclusions before saving.
Use the [approved opt-in exception](DECISIONS.md#frontend-and-identity) only when requested.

#### Separate unpriced plans

**Which offers could I compare if I knew one more term?** After
matching the supply and circuit, show each offer in one tab.
Apply [access restrictions](src/national/access.ts) first. Simplify the
branches touched here separately from changes to the switching rules.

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

#### Compare similar ENGIE offers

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

#### Catalogue wording and access

Replace the [blanket catalogue labels](site/README.md#catalogue-wording)
and the fixed coverage value in the snapshot and comparison. Distinguish
which offers are listed, which can be priced, and who can switch. Keep
fictional and private labels. Show wholesale exclusions, WA and NT limits,
and missing terms where they affect a choice.

While changing the labels, have the site type-check the
[implementation](site/catalogue.ts) directly. Verify that a broken export
fails the check even if a declaration still agrees
with its callers.

**Pass when** every exact version, restriction, star, offer link, and
shortlist action remains accessible. Check catalogue wording from entry
through recovery, gaps, limited supply, results, and the shortlist.
Verify search, current references, and unpriced alternatives on
desktop and phone. Check keyboard navigation, focus,
touch, reflow, doubled text, and offline return. Keep decision-changing
conditions beside the result.

#### Exclude retailers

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

#### Remember preferences on this device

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

#### How Enket works

Finalise the existing [guide](site/ui/HowItWorks.svelte) against the
expanded catalogue. Walk through one independently verified reversal,
including effort, equal household needs, and where to find usage and
generation. Explain why old grid readings can hide a new routine and
why no NEM12 file is needed. Cover losses, reserve, export limits,
control, eligibility, average days, missing prices, and limited supply.
Check sources, dates, privacy, corrections, and
[offline return to the same shortlist](test/site/guide.spec.ts).

### P13e.8. Catalogue maintenance and final acceptance

**Can I trust the same shortlist after a price reset?** At entry, present
actual changes between captures, a multi-retailer reset rehearsal, and
measured human review effort separately. Distinguish scheduled ends from
repricing. Ask the owner then whether the evidence suffices. Until that
decision, retain the real price change requirement. This question does
not block P13e.1–7.

#### Make the catalogue manageable first

**Why is Lumo Basic unpriced in 5024 when the reviewed edition has an
estimate?** An older preview still required a meter fee that the retailer
hadn’t quoted. The [reviewed treatment](audit/market/estimates.md#metering-notices) leaves
that fee unknown and warns the household. A successful build alone cannot
tell the operator which answer a household sees.

- Provide one documented [manual update path](DECISIONS.md#catalogue-maintenance)
  from collection through review to verifying the local preview. Routine
  updates should require no hand-editing of selector files. Show which
  items need a decision, why, and how to resume after resolving them.
- Give the operator one private summary of the last collection, failures,
  missing records, earliest offer end, and changes affecting shortlists.
  Show the comparison baseline, latest completed assessment, intended
  preview, and [edition actually served](audit/market/processing.md#how-enket-picks-up-new-plans)
  by ID and date. Explain any differences and the next action. Evaluate
  whether a dashboard would help once the workflow is tested.
- Trace an [unpriced offer](audit/market/counts.md#review-missing-prices-by-supply)
  to its exact revision, supply, circuit, home, missing terms, and prior
  review. Flag previously resolved gaps that return. Reuse applicable
  decisions on unchanged evidence and surface changed dependencies.
- Keep temporary builds and research replays out of preview selection.
  Test a failed update, restart, and scratch cleanup on an isolated copy.
  The last verified edition must remain usable until a replacement passes
  review. Changing the preview must leave the comparison baseline intact.
- Use strict TypeScript for new or substantially rewritten update steps.
  Validate external records at entry and keep Node file access separate
  from shared browser types. Reuse existing schemas and verify unchanged
  results on the same inputs before changing rules. Leave historical
  scripts alone unless the update procedure depends on them.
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

**Ready for final acceptance when** the operator can detect and correct
a stale preview using the documented path. Reproduce the 5024 mismatch
on a copy, restart with `npm start`, and verify both the snapshot returned
by `/v1/latest.json` and the Lumo Basic estimates and meter warning in the
browser. Record the manual steps and review effort for a routine update.

#### Verify the maintained catalogue

Repeat the [national procedure](review/editions.md#national-edition-pass) on the
expanded candidate for a quiet refresh and a real substantial price
change. The [January refresh](audit/market/refresh.md) and synthetic
reset cover only part of this evidence.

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

### P13f. Verify the release candidate

**Will the same comparison work on a slower phone after a failed update?**
Prefer simple, low-cost static hosting. Choose a host, spending limit,
supported devices, and performance budgets from measured needs. Use the
[hosted checklist](review/release-readiness.md#hosted-verification) in an
authorised non-production environment. Start with synthetic data where
needed. Keep real files private until authorised for the hosted trial.

**Exit evidence**

Repeat the [household checks](review/release-readiness.md#household-acceptance)
on the exact candidate, including screen-reader listening.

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

### P13g. Deploy the public beta

**Can I reproduce the verified choice from the public link?** Require
explicit production authorisation and a [signed decision](DECISIONS.md#manual-static-publication)
for the exact transition. Deploy the verified site and catalogue. Check
the live version, critical journeys, and recovery. Stop or recover
safely on a mismatch. The [beta is public from day one](DECISIONS.md#regional-evidence-and-rollout).
Keep informal feedback separate from visits. Monitor corrections and
distinguish coverage losses from a genuine lack of choice.

### Source checks throughout P13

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
Recheck scale, recovery, catalogue wording, and coverage on the final candidate.

## Completed work

### Tighten static checks

Local verification before P13e.7 covered the shared formatting list,
ordinary lint, [advisory reviews](TESTING.md#type-aware-lint-review),
and [entry points and browser boundaries](TESTING.md#type-checking-scope).
Temporary mistakes demonstrated the checks. The existing CI jobs use
the same commands. Catalogue implementation checks remain part of
[the wording change](#catalogue-wording-and-access).

### P13a–d. Local evidence

#### P13a. Measure the whole market

The [inventory](audit/market/inventory.md) separates revisions from supply
matches. Check pagination, incomplete sources, and unmapped neighbours
before treating a missing listing as a withdrawal. P13b verified
[website coverage](audit/market/website.md). Repeat dense file, independent
build, download limit, compatibility, and local routing checks on expansion.

#### P13c. Verify prices and household choices

Repeat the [independent study](audit/market/prices.md) on expanded coverage.

- Use the [national matrix](test/national.md#representative-household-samples).
  Hold needs and flexibility fixed. Vary refusals, winter demand, and export
  limits separately. Check losses, no benefit, unusually low costs, credits,
  and reversals. Derive expected flows, prices, and holds independently.
  Reprice observed flows separately from testing dispatch.
- Compare Node and Chromium for all four first visits on every route.
  Check exact references, seasons, calendar boundaries, withdrawals, offline
  edits, and starts after [timer examples](audit/20261231-repository-review.md#dated-timer-examples).
  Explain every changed choice and error outside the modelling target.
- Report by network, tariff structure, and home. Separate competing
  retailers, two feasible tariffs or routines, and held estimates. Explain
  shortlist effects and date unresolved evidence and owner decisions.
  Report the three additional WA and NT supplies separately.

#### Household observation

[P13d](audit/market/experience.md) checked large lists, local journeys,
and recovery. Repeat on the final candidate. The owner chose
[informal beta feedback](DECISIONS.md#regional-evidence-and-rollout).
A useful shortlist in 15 seconds is a design goal. Automated timings
cannot establish it. Revisit selection persistence if feedback warrants it.

### P13e. Private studies through P13e.6

#### P13e.1. Eligibility and restricted offers

The [sign-up review](audit/market/eligibility.md) separated inspection
from ordinary switching. Keep exact bill references available.

| Study | What the household still needs to check |
| --- | --- |
| [P13e.2 · Battery rewards](audit/market/incentives.md) | Two SA estimates assume self-management. Check dispatch consent. Event payments and 18 other replacements stay outside ranking. |
| [P13e.3 · Hot water](audit/market/circuits.md) | Confirm the meter, circuit, and any separate supply charge. |
| [P13e.3b · Market offers](audit/market/sheets.md) | Distinguish verified bundles from estimates and missing fees. |

#### P13e.4. Subscription plans

The [allowance replay](audit/market/subscriptions.md) checked excess,
buffers, and resets. Keep 31 managed revisions visible without savings
pending household balances, dispatch, and breach terms. Count the 240
wholesale memberships separately.

#### P13e.5. Remaining national pricing coverage

The [switching study](audit/market/switching.md) checked direct channels
and two welcome-credit reversals. Compare the first year with ongoing
costs. Count compulsory fees once, including after waivers. Verify GST,
billing period, and whether supply includes the fee. Check independent
bills below, at, and above break-even. Keep membership prerequisites
separate. Never transfer fees to a replacement.

The [price review](audit/market/remaining.md) resolved matching GreenPower
bundles at 14.28¢/day. Explain optional charges and withhold unresolved
totals. Carry [remaining evidence gaps](audit/market/remaining.md#remaining-evidence-gaps)
into P13e.8. Check demand units, intervals, resets, and expiry. Seek an
owner decision before complex rules, with evidence of widespread impact.

#### P13e.6. Recommendation quality and sensitivity

At 73% sales in [5024](audit/market/overnight.md), timing alone reversed
a 9¢ lead. Count overnight demand once. Keep sensitivity in the study,
retain existing controls and prices, and explain conditions beside the
estimate. Leave scheduled curves deferred.

### Earlier foundations

[Research through P8d](audit/p8b.md) established the worked examples.
Keep [study populations](audit/README.md#choose-the-right-comparison)
separate so later coverage cannot hide earlier regressions.

| Phase | Local evidence and limits |
| --- | --- |
| P9–10 | [Pilot compatibility](src/home/README.md#compatibility), [regional choices](audit/sapn/study.md#regional-outcomes), and [private review](audit/regional/refresh.md). Human throughput remains unmeasured. |
| P11a–c | [Data-driven catalogues](audit/regional/catalogues.md), [collection recovery](audit/regional/refresh.md#collection-and-manual-review), and [narrow coverage in eight jurisdictions](audit/regional/tariffs.md). |
| P11d–e | [Manual approval and rollback](audit/regional/publication.md) and [desktop and phone checks](audit/regional/browser.md) on a staged sample. |
| P11f–g | The [frozen draw](audit/national/draw.md#acceptance-review) exposed 20 discrepancies. [National validation](audit/national/validation.md#acceptance-review) resolved them. |
| P11h | [Two edition pairs](audit/national/editions.md#acceptance-review) tested recovery. Report mapping, collection, review, actions, seasonal estimates, and annual prices separately. |
| P12a | The [independent ledger](audit/national/annual.md#acceptance-review) checked seasonal estimates. The original twelve had no annual prices. |

#### P12. Build the website

[Local integration](audit/findings.md#combined-verification) and
[private acceptance](audit/national/private.md#private-acceptance)
established the starting point for P13.

#### P12c. Correct the frontend

[All nine fixes](audit/findings.md#frontend) passed locally. Extra battery
examples, polish (B2, D1, D2, D4), and speculative guards (A12) from the
[triage](audit/20261231-frontend-triage.md) remain optional.
