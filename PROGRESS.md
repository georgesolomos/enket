# Enket · current work

**2 January 2027 UTC · [P13e.6](audit/market/overnight.md) passed
locally. [P13e.7](#next-steps) is next. The comparison stays private.**

## Selling solar and keeping enough overnight

**Findings.** From deb7333, a2ad79a traces two changes of leader at
5024. With 10 kW solar, 32 kWh usable, and winter use of 17 kWh/day,
Flow leads by $2.47 at 50%. At 73%, moving the same overnight use
to midnight–4 am puts Origin ahead by $2.30. At 74% Origin already
leads. Check meter fees and July prices. On the May example, leave
about 8.56 kWh at 9.30 pm including backup. Daily use already covers
that night. Actual timing, eligibility, and rewards remain uncertain.

**Implementation.** Study and handover only. The owner chose to keep
the website simple. No new figures, controls, curves, or ranking rules.
Separate Playwright work landed at f8cf410. Both selectors and the
preview stayed unchanged. No activation, publication, push, or pending
implementation edits.

**Verification.** Node 26 via mise passed 43 focused tests including
the original nine. Matched five captured revisions, 101 sale settings
against the two plans, 24 full-year checks at boundaries and endpoints,
and both circuit choices for all four homes at 5024 against the saved
website groups. Checked the [timing, reserve, circuit, fallback, and
reward examples](audit/market/overnight.md#reproduce-the-comparison).
The reference used invented household rates. Verified offline edits,
the shortlist, and conditions including Tango on the existing build
at desktop and emulated phone widths with 320 px reflow. No physical
device, new collection, national sweep, full suites, or rebuild for
this documentation change. Evidence review covered the capture and
terms. Engineering covered the private replays. No human timings.

## Local Playwright checks

From deb7333, [development scripts](test/browser.md#local-development)
use three workers without traces. Standard scripts and CI retain four
workers and failure traces. On the phone entry journeys, including the
solar export reversal, CPU seconds fell from 28.91 to 19.07 for Storybook
and 22.23 to 15.09 for the site. Elapsed seconds were 5.91 to 5.48 and
5.28 to 5.16 respectively. Single local samples with existing builds,
using user plus system time. Full-suite savings remain unknown.

Node 26 check passed (2,304 tests). Fresh development runs passed 11
site and 14 showcase checks including setup. Reusing Storybook with
two workers passed 13. Scripts and guides only. No coverage, full
browser matrix, or private replay. No outstanding edits.

## Local Node checks

From ceb2c14, verified the [zero-export reversal](TESTING.md#focused-node-tests)
by name. A mistyped filter can pass with only the filename. Use
`check:coverage` for source or test changes to avoid a second full run.
Node 26.15.1 passed both `check` and `check:coverage` (2,304 each,
99.42% lines, 95.32% branches). Watch mode hit `EMFILE` in the sandbox.
Outside it, all tests passed and touching the sales test reran only its
three cases. Stopped the watcher. Tooling and guides only. No pricing
changes, browser runs, private replays, or outstanding edits.

## Additional pricing coverage

**2 January 2027 UTC · from e5239e4.** With 10 kW solar, 32 kWh
usable, and general supply, 5024 gained 15 ranked offers and 2113
on Ausgrid gained 18. The annual pick held for every solar case.
At 3061 with neither system, check Tango’s possible $1,003.75 per
meter per year before relying on a $0.69 lead. With a battery alone
and controlled load, an extra 10¢/day reverses Flipped’s lead.

**Implementation.** d7f6ef5 prices matching ENGIE bundles at
14.28¢/day and flags the single controlled-load supply assumption.
fccffaf reconciles free hours and export tiers. The owner excluded
Tango’s conditional communications charge and approved a no-income
scenario on 153 expired flat zero Sumo revisions. A worker isolation
check caught a source ID suffix. Replaced it with scoped review and
offer checks and tested earlier editions. The final step applies the
[70 approved OVO corrections](audit/market/ovo-ev.md#other-october-revisions).
Keep [unresolved terms](audit/market/remaining.md#remaining-evidence-gaps)
open. No new demand, wholesale, or subscription calculations.

**Verification.** Node 26 via mise passed check and coverage (2,304
tests each), eight zones (512 each, seed 47), worker parity, recovery,
both builds, and 260 site checks. Storybook passed 488 with one
desktop-only skip before the final OVO reader addition. Verified all
five retailer examples offline at desktop and emulated phone widths
including 320 px reflow. Checked the archived historical ledger.
No fresh historical browser sweep or physical phone.

The [private comparison](audit/market/remaining.md#results-against-918b1e2a)
reconciled 81,787 combined records, 23,872 website cases, and 808
full-year calculations. Saved .enket/catalogues/8dc38cc5/ and
.enket/remaining/. Reviewed source terms and the pricing table
separately from engineering and replays. No human timings. Preserved
both selectors and the preview. No activation, publication, push,
or outstanding edits.

## Metering notices

**2 January 2027 UTC · from 34e47eb.** At 4000 on Energex with a
battery alone and controlled load, Red Power5 leads Diamond by an
estimated $6.01 a year. An extra 2¢/day on Red would reverse it.
The owner chose to ignore metering notices without an explicit
charge. [Plan details](audit/market/estimates.md#metering-notices)
explain the omission. Preserve quoted fees and unresolved ranges.

**Verification.** Node 26 via mise passed check and coverage (2,292
tests each), eight zones (498 each, seed 47), worker parity and
recovery, and build. Verified exact references in 4000 and offline
search and details at 5024 and 2113 on desktop and emulated phone
including 320 px reflow. No component edits, full site or Storybook
suite, physical device, or historical replay. Evidence review covered
the metering fields. Engineering covered compilation and replay.
No separate human timings.

Compared 81,787 combined records and 23,872 website cases. No lost
prices. Saved .enket/catalogues/918b1e2a/ and .enket/metering/.
Preserved the baseline and preview. No activation, push, or pending
edits. P13e.6 remains next.

## Switching after the welcome credit

**Findings.** At 2000 with neither system on Ausgrid, Winter Saver
Plus could save $20.50 with a fully used $120 credit. Without it,
Summer Saver saves $99.50. Check previous supply, the code, and six
active months. In 3061 on AusNet, the $220 credit can reverse the
choice between Perks and Perks Plus. Check My NRMA eligibility and
the $5 annual fee after year one.

**Implementation.** From 2ead030, 53c04a3 includes direct switches
with the owner’s phone and in-person decision. Sumo leads at 5024
and 2321 with neither system. The fee follow-up counts verified
renewals once and holds 239 GreenPower bundles. All 562 annual pick
changes due to those holds retained the winning amount. Keep the
[open terms](audit/market/switching.md#what-still-needs-evidence)
for reconciliation. No new controls, complex demand model, or
successor assumptions.

**Verification.** Node 26 via mise passed check and coverage (2,291
tests each), eight host zones (492 each, seed 47), and the focused
bill examples. Worker parity, recovery, build, 260 site cases, and
the historical 11,936 comparisons, 124 references, and 112 rendered
checks passed before the last wording clarification. No component
changes, Storybook run, or physical device. Rechecked the final
private comparison offline at desktop and phone widths including
320 px reflow. See [timings and scope](audit/market/switching.md#verification).

Matched all 10,838 revisions across 2,851,730 supply matches per
home. Checked 81,787 combined records, 23,872 website cases, and
4,204 full-year calculations. Saved .enket/catalogues/92a6a633/
and .enket/switching/. Preserved both selectors and the preview.
Evidence review covered joining terms, fees, and holds. Engineering
covered rules, tests, and replays. No separate human times recorded.
No activation, publication, push, or outstanding edits.

## Finding offers without a price

**2 January 2027 UTC · planned from f192a4c.** The owner chose
[Matches, Restricted, and Unpriced](ROADMAP.md#separate-unpriced-plans)
for P13e.7. Review missing prices by cause and household impact.
Access barriers take precedence in the tabs.

Replayed bc172b7c with 10 kW solar, 32 kWh usable, and no controlled
load. The proposed split at 5024 was 132, 152, and 56 respectively.
At 2113 on Ausgrid it was 156, 273, and 100, including five closed
offers in Restricted. These are planning examples. Checked the tab
and access logic, links, and diff. Documentation only. No application
suites, catalogue changes, or outstanding edits.

## Exceeding the subscription allowance

**From af506f6.** At 5024 with 10 kW solar and 32 kWh usable,
Happy Hour Plus leads without a separate circuit. Origin Battery
Earner leads with one. In the worked February comparison at 185 kWh,
the weekly subscription fee alone is 50¢ cheaper than the illustrative
ordinary bill. A $1 extra charge reverses that. Confirm retailer
charging, carry, and the consequences of repeated reminders.

**Evidence.** `eb468aa` matched all 31 January flags and separated
240 wholesale memberships across 11,667 details. The seasonal
allowances add to 4,002 kWh against the stated 4,000. The PDF
excludes controlled load, the HTML omits the exclusion, and 22
revisions list a separate circuit. Evidence review covered the
capture, retailer terms, and worked costs. Engineering covered
mapping, display checks, and replays. No separate human timings.

**Implementation.** [Exact matches](src/ingest/managed-subscription.ts)
require VPP participation and control. Keep subscriptions visible,
remove apparent free charging, flag disputed circuit access, and
withhold savings. Updated Ezi Market membership checks. No new
controls or format. Private bc172b7c preserves all picks and annual
prices. Saved the edition under .enket/catalogues/bc172b7c/ and
the reviewed inputs under .enket/subscriptions/. Left both local
selectors unchanged. No publication, activation, push, or outstanding
edits.

**Verification.** Node 26 via mise passed check and coverage (2,283
tests), eight zones (484 each, seed 47), worker parity and recovery,
the site build, and 260 built-site checks. Verified 220 full-year
comparisons, 81,787 combined records, and 23,872 separate website
cases. Matched the historical 11,936 comparisons, 124 references,
and 112 rendered visits. Verified both circuit choices, both filters,
and the return offline on desktop and emulated phone, including
320 px reflow. See [scope and timings](audit/market/subscriptions.md#verification).
No physical phone or Storybook run. No component changes.

## Comparing controlled load market offers

**2 January 2027 UTC · from 257120c.** With 10 kW solar and 32 kWh
usable on AusNet in 3061, Origin Battery Earner leads the previous
CovaU pick by an estimated $617.18 a year. On the shortlist, keeping
stored solar for home use puts CovaU back in front. Check actual
meter charges, net metering, and export rights. At 3000 with neither
system, a $1.15 lead could disappear with a tiny extra daily fee.

**Evidence.** Reviewed all [440 candidates](audit/market/sheets.md).
Matched 541 retailer sheets to 378 revisions, including the five
Battery Earner offers. Keep 62 unresolved and 718 further sign-up
cases separate. Evidence review and engineering time were not timed
individually. Recheck the sheets before the July reset.

**Implementation.** The [charge policy](DECISIONS.md#uncertain-offers-and-control)
allows a labelled estimate of one daily fee on exact matches. Keep the
warning with the pick, list, details, and shortlist. The private
4a8bd72c edition added 58,947 annual comparisons with both systems.
Across all 784 Victorian supplies with controlled load, three of four
homes changed annual and seasonal picks. Solar-only picks held.
No changes with general supply alone. No lost annual prices or scope.

**Verification.** Node 26 via mise passed check and coverage (2,277
tests), eight host zones (478 each, seed 47), worker parity and
recovery, both builds, 260 site cases, and 488 Storybook checks.
One desktop-only case skipped on phone. Release isolation initially
rejected a new shared file. Moved the warning to national terms and
rechecked the built site. No Svelte edits. Verified the real shortlist
and reversal offline on desktop and emulated phone, including 320 px
reflow. No physical device. See [timings and size](audit/market/sheets.md#size-and-cold-visits).

Matched 1,512 full-year calculations, 81,787 combined records by
scope, and 23,872 website cases. The historical replay matched
11,936 comparisons, 124 references, and 112 rendered checks. Rebuilt
the same edition independently. Preserved private evidence under
.enket/circuit-sheets/ and .enket/catalogues/4a8bd72c/. The refresh
automatically advanced the latest selector during assessment.
Restored its original bytes and kept the default baseline unchanged.
No public activation, publication, push, or outstanding edits.

## Switching with off-peak hot water

The [later sheet review](audit/market/sheets.md) supersedes the
earlier 3061 pick and remaining fee count below.

**2 January 2027 UTC · from f4edad0, checked alongside c348d1b.**
With both systems and a separate circuit in 3061 on AusNet, CovaU
Basics estimates $71.21 a year, saving $308.97 against the exact
EnergyAustralia standing offer. Check eligibility, export credit,
meter timing, and the June tariff reset. At 5024 with neither system,
changing the overnight share alone reverses a close choice.

**Evidence.** The owner approved verified Victorian standing tariffs
only. Reviewed 156 matches and the [original 1,294 holds](audit/market/circuits.md#what-changed-across-the-market).
95 gained a ranking, 41 still need sign-up checks, and 1,158 still
lack a verified circuit fee. No separate human review times recorded.

**Implementation.** Count bundled supply once, distinguish the three
fee questions, and preserve timed usage without guessing a charge.
The private edition 066b96ef adds first annual and seasonal picks
on 784 supplies for all four homes with controlled load. No previous
picks or priced results lost. Preserved 30b7fc4e, both selectors,
and the combined and separate outcomes. No activation or push.

**Verification.** Node 26 via mise passed check and coverage (2,271
tests), eight host zones (475 each, seed 47), and all 624 full-year
checks. Matched 81,787 combined records by scope, 23,872 website
cases, and the original and fresh 11,936 historical comparisons
with 124 references and 112 rendered cases. Worker parity, recovery,
both builds, 260 site cases, and 488 Storybook checks passed, with
one desktop-only case skipped on phone. The [offline test](test/site/scheduled.spec.ts)
checks the worker result and the displayed fee together. Verified the
circuit change and return offline on desktop and emulated phone.
See [sizes and timings](audit/market/circuits.md#size-and-cold-visits).
Browser suites preceded the last timed reader extension. Rechecked
all 6,998 captured circuit details against the earlier reader with
identical results. No physical phone, new collection, or publication.
Concurrent loading and roadmap changes landed separately through
b66308d. No outstanding implementation edits.

## Comparing similar ENGIE offers

**2 January 2027 UTC · planned from 31fb399.**
Added an [Ausgrid solar-only case](ROADMAP.md#compare-similar-engie-offers)
to P13e.7. Compared the three archived contracts and checked the daily
fee rule. The [later review](audit/market/switching.md#does-greenpower-cost-extra)
holds the unresolved weekly amounts.
Reviewed the diff and links. No runtime checks for this planning change.
Separate supply and pricing edits remain outside this commit.

## Choosing retailers and returning later

**2 January 2027 UTC · planned from c348d1b.**
[P13e.7](ROADMAP.md#exclude-retailers) now covers hiding unsuitable
retailers while retaining the current bill comparison, then opt-in
[local preferences](ROADMAP.md#remember-preferences-on-this-device).
Moved the latter from the post-beta backlog. No behaviour changed.
Reviewed the documentation diff, links, and current filter behaviour.
No runtime checks for this planning change. Separate supply and pricing
edits remain outside this commit.

## Checking for plans

**2 January 2027 UTC · from f4edad0.** The [loading screen](site/App.svelte)
no longer offers **Change home**. Households can edit their details
once results, a supply question, or a recovery screen appears.
The [browser test](test/site/suggestions.spec.ts) holds the first lookup
and checks that returning from results retains the postcode.

Node 26 via mise passed check, coverage (2,265 tests), both builds,
and 260 website checks. Separate pricing test edits are outside this change.
Svelte MCP was unavailable. No change to prices or the private catalogue.

## Comparing shortlisted plans

**2 January 2027 UTC · from 5c2ef20.** Choose usage rates on the
[shortlist](design/comparison.md#compare-shortlisted-plans). Both
comparison headings now omit the dropdown. **Back to shortlist**
keeps the rate choice. No changes to prices, filters, or eligibility.

Verified a four-plan comparison offline on the current private catalogue
at desktop and phone widths. Time of use survived the return to the list.
Inspected both headers in Storybook. The older P13d walkthrough remains
outdated. Svelte MCP was unavailable. Node 26 via mise passed check,
coverage (2,265 tests), both builds, 260 website checks, and 488
Storybook checks. The wide-screen search test skips phones by design.

## Selling spare stored solar

**2 January 2027 UTC · from 7722ced.** A household can drag the sale
percentage without queuing a comparison at every step. The draft updates
immediately. [App](site/App.svelte) waits 150 ms after movement and
cancels superseded work. Presets remain immediate. No pricing changes.

On f88605ec offline in 5024 with 10 kW and 32 kWh, a 25-step drag to
21% took 22.2 seconds before and about 1.8 seconds after. Both final
requests used 21%. Desktop and emulated phone picks matched a single
edit. Timings vary by device and plan mix.

Node 26 via mise passed coverage, check including UI and 2,256 tests,
Storybook build, and 258 built site checks including the [offline drag](test/site/choices.spec.ts).
Verified the final build in isolation from concurrent demand edits.
The historical P13d walkthrough stalled at its obsolete Clear filters
button after updating old notice wording in scratch. No Svelte MCP
available. Separate modelling work remains outside this change.

## Evening use and SA battery estimates

**2 January 2027 UTC · from caefe2d through 4e60ce3.** In 5024 with
10 kW solar, 32 kWh usable, Balanced, and no controlled load, Flow
Happy Hour Plus leads at $489.92 estimated annual credit. At a 5 kW
export limit, Origin Battery Earner leads. At the original export
limit and 17 kWh/day in winter, varying evening heating and cooling
puts Origin ahead by just $0.79. Check the real meter fee and export
limit. The [earlier study](audit/market/evening-use.md) predates
these changes.

- `7722ced` uses available battery energy in clock order. An 8 kWh
  June example lasts through 9 pm. Updated the independent Canberra
  check for 7.6133025 kWh carry and first shortfall after 8 am.
  Across 18 ledgers, 2,480 prices changed and annual picks held.
- `4495081` flags a cheaper close alternative under [varying evening use](src/national/calculation.md#close-battery-choices).
  Keep the same average, opening prices, and controls. The weights
  illustrate sensitivity. They do not measure how often a home heats
  or cools. Check and coverage passed at both milestones.
- [Two January SA ZEROHERO offers](audit/market/incentives.md) now
  match with both systems. The general offer estimates $137.35 to pay,
  including $365 in conditional rewards. Check consent, self-scheduling,
  the free allowance, and credit access. Exclude disputed equality
  and event income. The other 18 replacements stay held.

**Local edition.** Recompiled market-jan01 for household-4, keeping
original source dates. Compared all four homes, both circuit choices
in 5024, and all 18 combined ledgers. Gained 666 annual comparisons
across 333 supplies with no lost scope or changed annual picks.
Checked date effects separately. Both local selectors now use 30b7fc4e.
Kept f88605ec and archived the prior selectors. Restarted the private
preview and matched all 20 served files. No public activation or push.

**Checks.** Node 26 via mise passed check and coverage (2,265 tests
each), eight zones (469 each, seed 47), worker parity, catalogue
reset and recovery, both builds, 260 site checks, and 488 Storybook
checks with one desktop-only case skipped on phone. Svelte checks
and autofixer passed. Verified the real comparison offline on desktop
and emulated phone, including 320 px reflow, VPP filtering, shortlist,
winter edits, reset, and dense timings. The site tests exercise the
worker, plan details, and ranking together.

The [historical replay](audit/market/prices.md#reproduction) initially
priced two expiring Ergon offers at 4306. Restored the historical
worker query's strict dates and kept the current website assumption.
The original ledger and fresh 666008b8 replay passed 11,936 cases,
124 current references, and 112 rendered checks. Repeated check and
the 8 and 32 kWh winter examples. No remaining implementation edits.
Evidence review covered the two SA revisions and public terms.
Engineering included dispatch, demand, the catalogue, and verification.
No separate human time measurements.

## P8–P12 replay files

**2 January 2027 UTC · from 23388a3.** Kept p8a3, p10-workload,
p11c, p11f, and p11g for [private replays](test/replays.md). Removed
956 files after matching them to the same-disk backup. Recovery paths
are in .enket/archive/milestones-20270102.json. The P11a sample can
be regenerated with [build-regions.mjs](audit/discovery/build-regions.mjs).

Node 26 via mise passed the workload, current listings, strategies,
dated national study, draw, replay, and validation checks. No broken
symlinks. No browser runs, new collection, or changes to P13 inputs.

## Catalogue maintenance acceptance

**2 January 2027 UTC · from 5ceefd8.** [P13e.8](ROADMAP.md#p13e8-catalogue-maintenance-and-final-acceptance)
now requires an edition history, a restore and rebuild that reproduce
the household shortlist, and a repeatable update and cleanup procedure.
These checks remain planned. P13e.3 stays next. Reviewed the procedures,
links, and diff. Documentation only. No catalogue changes or test runs.

## Local catalogue and refresh

**2 January 2027 UTC · from 719c125.** The local preview and default
refresh baseline now use .enket/catalogues/f88605ec from the 1 January
capture. Compared with 27163223, 20 offer rows changed checks and
retailer control. All 81,787 comparison records matched. This keeps
the battery warnings without changing the recorded household choices.

**Verification.** Node 26 via mise passed three local selector tests.
An isolated [refresh](audit/market/processing.md#repeat-a-private-comparison)
reprocessed 10,838 revisions with no missing details or changed ledger
rows across 18 networks. Regenerated the processing report. Verified
the running pointer and compared every served object with local bytes.
No fresh collection, application suites, public activation, or push.

**2 January 2027 UTC · cleanup from 542759a.** Kept both previous
selectors in .enket/archive. After the earlier dependency cleanup,
removed 19,537 files from old experiments, caches, and intermediate
assessments. Verified each against .enket-backups/20270102T003957Z/.
Use .enket/archive/cleanup-20270102.json for individual restores.
Some historical scripts need those files. The same-disk backup
predates the current selectors and catalogue directory.

**After cleanup.** Node 26 via mise reopened all 20 files for f88605ec
and reprocessed 10,838 January revisions without missing details,
failed endpoints, or processing alerts. Checked paths and ledger
counts for six baselines, including P13e.3. No broken symlinks.
No new household comparisons, application suites, or fresh collection.
Private changes remain ignored.

## Do busy evenings change the plan?

**2 January 2027 UTC · sensitivity review from 4331c95.** With 10 kW
solar and 32 kWh usable in 5024, Flow still leads at the starting
averages. At 17 kWh/day in winter, [varying evening heating and cooling](audit/market/evening-use.md)
turns Flow's $2.47 lead into a $0.79 lead for Origin Battery Earner.
An 8 kWh battery can miss a reward because the model spreads its
remaining charge across 8 pm–midnight. Check discharge order separately.
Recommend a sensitivity check before changing the default estimate.
No decision to change the calculation or add controls.

**Verification.** Node 26 via mise and private copies in
.enket/evening-days/ compared all 131 annual candidates and the
separate held study on f88605ec. Verified six baselines, hourly means,
the SA source rows, weighted results, local links, and the diff. Only
documentation changed. No application suites, site rebuild, deployment,
push, or outstanding edits. The roadmap assignment remains unchanged.

## Can I keep control of my battery?

**Earlier findings from 2caea17, superseded for the two SA offers.** At 5024 with 10 kW solar and 32 kWh usable,
Flow Happy Hour Plus leads at $489.92 estimated annual credit. Reducing
the export limit from 10 to 5 kW puts Battery Earner first. Check the
actual meter fee and export agreement. Confirm any existing GloBird
contract separately. Even with every [tested credit](audit/market/incentives.md),
the replacement ZEROHERO would cost $137.35. Cutting reward frequency in
half or removing just the premium puts it behind FOUR4FREE.

**Implementation from 858fa46.** Keep all 20 replacements held.
Distinguish consent, connection, and control. The
[shortlist and details](design/comparison.md#battery-credits-and-control)
explain included sales and excluded payments. The VPP filter removes
three Restricted offers, leaving 187 Matches and the pick unchanged.
Recommend renaming it to mention control. No filter or preference change.

**Reconciliation.** Replayed the January capture from 754d420b to
f88605ec in .enket/p132/candidate without changing the preview. Reopened
20 files. All 10,838 feed revisions remain. No gains, losses, or changes
in any of the 18 network ledgers for four homes. Only the 20 replacements
changed control or credit warnings. Earlier tariff work accounts for
additional Buy labels. Verified sampled and full-year studies on all 20,
all four 5024 homes with and without separate circuits, the held reference,
opt-ins, and removal. Human review minutes unknown.

**Verification.** Node 26 via mise passed worker parity and 462 cases
per host zone with seed 47. The first coverage run caught the private
study entering the worker. Type-only imports fixed it. Initial formatting
also encountered unrelated edits.
After the separate shortlist commit 26f4ea8, all 256 built-site cases
passed. The phone Storybook check found that a stored sale note pushed
the panel beyond 844 px. Put it under Estimate assumptions in details.
Repeated check and coverage (2,255 tests each), both Svelte checks,
both builds, release isolation, all 487 Storybook cases, and 52 affected
site cases. No Svelte edits for incentives. A [site test](test/site/scheduled.test.ts)
checks the mapping from catalogue terms through to both displays.
Private Chromium checked the reversal, filters, and starred AGL and
GloBird offers offline at 1434 and 390 px, with 320 px reflow.
See [cold visits and sizes](audit/market/incentives.md#replaying-the-comparisons).
No physical device, outstanding edits, activation, publication, or push.

## Save plans while browsing

**2 January 2027 UTC · from 2caea17.** Starring and removing Base
sent two worker requests in 5000 on desktop and phone. Both actions
now stay local while browsing, even during a routine change. Opening
the shortlist or removing a star within it can change the picks, so
those actions still update the comparison. Catalogue age follows the
latest calculation. Prices, eligibility, and supply boundaries are unchanged.

**Verification.** Used an isolated copy of 2caea17 with these edits
to exclude concurrent battery incentive work. The [offline browser
test](test/site/choices.spec.ts) checks the Svelte and worker interaction
directly. Both widths recorded zero extra messages and kept the star.
The [recovery checks](test/site/recovery.spec.ts) now check catalogue age
on opening the shortlist and retry a failed current plan change with
a local star. Node 26 via mise passed check and coverage (2,250 tests
each), both Svelte checks, and both builds. The local Svelte autofixer
reported no issues. Kept the worker effect and focus bindings.
All 256 site cases passed across runs, including four revised recovery
cases and a single-worker Firefox rerun after timeouts. Rechecked the
build and six affected cases on 858fa46. No pricing changes, private
replay, Storybook browser rerun, or push. Separate incentive edits
remain outside this commit.

## Keep shortlist search beside Compare

**1 January 2027 UTC · from 2caea17.** Opening a shortlist with two
or more matching plans forced search onto a separate row. The
[toolbar](site/ComparisonView.svelte) now shares the row on desktop,
pairs Compare with search below the filters on tablets, and preserves
the phone layout. No change to which plans qualify or how they rank.

**Verification.** The [offline layout test](test/showcase/shortlist.spec.ts)
failed on the old build and passed at 1434, 1152, and 768 px. Compared
three starred offers at eight widths from 320 to 1434 px. The toolbar
was 53 px shorter at 1434 px and identical at 390 and 320 px. Node 26
via mise passed check and coverage (2,250 tests each), both Svelte
checks, and both builds. Svelte MCP found no issues. Kept the existing
focus bindings and spacing. Storybook passed 488 checks including setup,
with the wide layout test skipped on the phone project. All 254 site
cases passed, including 12 Firefox desktop timeouts rerun with one
worker. No private catalogue replay, remaining edits, or push.

## Check an offer from the shortlist

**2 January 2027 UTC · from 2caea17.** A household can open the exact
offer in a new tab without leaving the [comparison](design/comparison.md#compare-shortlisted-plans).
The **Plan link** row replaces the shortcut to the timeline. Return to
the shortlist for local details offline. Keep the reviewed AGL exception,
label missing links, and hide the row for examples. The owner removed
the repeated postcode notice from both views. [How it works](site/ui/HowItWorks.svelte)
still explains what opening a link shares. Prices and eligibility are unchanged.

**Verification.** Node 26 via mise passed check and coverage (2,250
tests each), both builds, and 487 Storybook checks. After the copy edit,
rechecked formatting of affected files, lint, types, both Svelte workspaces,
and both builds. All 254 site checks and 14 shortlist reruns passed.
Svelte MCP found no issues. Kept existing focus bindings
and spacing. Updated the [offline journey](test/site/conditions.spec.ts)
that still used the removed shortcut. [Link tests](test/site/catalogue-copy.spec.ts)
intercepted external navigation. Reviewed both layouts with fictional
offers under the private label. No live offer check, private replay,
outstanding edits, publication, or push.

**Local merge of 1f6fe6c into e50c055.** Kept both the responsive search
guidance and the plan link instructions in the only conflict. Both
Svelte workspaces, both builds, release isolation, 54 site cases, and
16 Storybook checks passed on the merge. The wide layout test skips
phones. Full suites above predate integration. P13e.3 remains next.

## Keep Buy labels with the displayed plans

**1 January 2027 UTC · from 89803d8.** Switching from All rates hid
Single and TOU while both Happy Hour Plus offers were still visible.
Keep the selector responsive and use the [completed comparison](site/Plans.svelte)
for the labels until the rows change. No price or filter rule changes.

**Verification.** The [paused comparison](test/site/conditions.spec.ts)
failed before the fix on desktop and phone. Both filters and the return
to All rates passed afterwards. Checked 5024 offline at both widths with
10 kW solar and 32 kWh usable on 27163223. The review server uses this
private snapshot from the 60d5 worktree. Node 26 via mise passed check
and coverage (2,250 tests each), both builds, both Svelte checks, 254
site tests, and 487 Storybook tests. Svelte MCP reported no issues.
Kept existing focus bindings, spacing, and routine loading. No remaining
edits, change to main, or push.

## Feedback while comparing plans

**Review merge · 57f3d57 into 17767f9.** Households can see progress
while filtering the updated Buy tariffs and comparing retailer names.
Only these notes conflicted. Node 26 via mise passed check and coverage
(2,250 tests each), both builds, and 254 site cases, including offline
edits on desktop and phone. Verified the merged assets and 754d420b on
loopback. The timings below predate the merge. No Storybook browser
rerun, outstanding edits, change to local main, or push.

**1 January 2027 UTC · from 813a95f.** Offline in Chromium at 5024
with 10 kW solar and 32 kWh usable, switching to single rates took
1.33 seconds and choosing Set and forget took 1.32 seconds on 754d420b.
The live message occupied one hidden pixel. Timings vary by device.

[Comparison edits](design/comparison.md#first-visit) now show the
existing status and spinner after 120 ms. The household can change its
mind while the previous figures remain visible. Calculation time,
prices, and ranking are unchanged. P13e.2 remains next.

**Verification.** The message appeared within 138–164 ms in four
offline desktop and phone layout checks on the same catalogue.
Node 26 via mise passed check and coverage (2,245 tests each), both
Svelte checks, and both builds. Svelte MCP reported no issues. Kept
the worker effect and focus bindings. An initial test omitted the site
fixture. Reused the [worker pause](test/site/choices.spec.ts) to check
restoration, completion, and focus. All 252 site tests passed on rerun.
No shared component changes, Storybook browser run, outstanding edits,
publication, or push.

## Retailers first in comparison titles

**1 January 2027 UTC · merged ea05fec into d24f564.** A household matching a bill can
scan [comparison titles](design/comparison.md) by retailer. Previously a
brand anywhere in the name suppressed the prefix to avoid repetition.
A state or product could then come first. Keep the bill wording and add
the retailer unless the opening words already give its full or recognised
short name. A later mention can repeat. Prices and rankings are unchanged.

**Findings.** On fresh loads at 5024 with 10 kW solar and 32 kWh usable,
the local preview (27163223) and this build (754d420b) both showed
Flipped · Freedom Switched On 2.3! and CovaU · SolarMax SA Residential TOU.
Could not reproduce the missing prefixes for these two offers. Checked
offline search by listed and displayed names at 1434 and 390 px.
The [naming tests](test/showcase/names.test.ts) reproduced the misplaced
brand for SA - ENGIE Saver before the change.

**Merge verification.** Preserved tariff labels for matching names.
All 27 focused naming, lookup, savings, and shortlist tests passed via
mise and Node 26. Only the progress notes conflicted. Full suites and
private browser checks below were run before the merge.

**Before the merge.** Node 26 via mise passed check and coverage (2,245
tests each), both Svelte checks, both builds, 250 site cases, and
487 Storybook cases. No outstanding edits, activation, or push.

## Retailer and tariff labels on main

**1 January 2027 UTC · merged aa42782 with 813a95f.** Kept the retailer
on real plan titles and distinguished matching names by tariff.
Verified both Happy Hour versions and the Flow Power · 4Free search
offline at 2000 on private preview 27163223. The main checkout still
selects 754d420b locally. Private catalogues stay outside Git.

**Verification.** Node 26 via mise passed check and coverage (2,250
tests each), both builds, release checks, 42 targeted site tests, and
81 Storybook cases. Full browser suites and market replay not repeated
for the merge. No publication or push.

## Milestone review

**1 January 2027 UTC · reviewed 52237b2.** Ready for P13e.2 locally.
With 10 kW solar and 32 kWh usable in 5024, lowering only the export
limit from 10 to 5 kW still changes the annual pick from Flow Happy Hour
Plus to Origin Battery Earner. Test battery incentives next, including
which payments a household managing its own battery can rely on.

**Later follow-up.** The [direct switching review](audit/market/switching.md)
resolved the 181 candidates and retained partner checks.

**Checks in this review.** Passed 87 focused tests via mise and Node 26.
Replayed 754d420b for all four 5024 homes, both opt-ins separately and
together for the solar and battery home, 2113 battery only, and 2321
neither, including a card offer as a bill reference. No blocked sign-up
entered the ranked candidates or seasonal picks in these runs. Checked
the 181 captured details. Prior build, browser, and coverage evidence
below was reviewed, not repeated. No live retailer verification, pricing
or interface changes, publication, push, or outstanding source edits.

## Comparing export windows and identifying retailers

**1 January 2027 UTC · from 77bb944.** A household comparing offers
sees [one Sell row](design/comparison.md#compare-shortlisted-plans).
Each rate window starts on a new line. Shared credits appear once.
Distinct battery prices, limits, and seasonal quantities remain visible.
Real plan titles include the retailer even when unique. Search accepts
the displayed title. No change to the source names, rates, or ranking.

**Verification.** Offline desktop and phone checks on 754d420b compared
AGL Battery Rewards with Flow Power · 4Free at 5024 and Nectr · Battery
Evening Export TOU at 2000. The January SA file lists Nectr GreenPower
only. Checked full titles, access, headings, and export prices.
Node 26 via mise passed check and coverage (2,245 tests each), both
Svelte checks, both builds, and 487 Storybook tests. Svelte MCP reported
no issues. Retained existing bindings and deliberate spaces. The site
run passed 248 cases. Two selectors also matched the selling activity
row. Targeted the rate row and all ten scheduled browser checks passed.
No outstanding edits, activation, publication, or push.

## Buy labels with a tariff selected

**1 January 2027 UTC · from 8f6265c.** Select Single rate or Time of
use to hide the repeated [Buy label](design/eucalyptus.md#price-legend-and-time-axis).
All rates restores it. Plan names, details, prices, and eligibility
stay unchanged. Missing tariff evidence still leaves the label blank.

**Verification.** Node 26 via mise passed check and coverage (2,249
tests each), both builds, release checks, 28 site tests, and 63 Storybook
cases. Svelte MCP reported no issues. Kept existing bindings and spacing.
Checked SOLARPLUS offline on the running 27163223 preview at 1434 and
390 px through both filters and back to All rates. Full browser suites
not repeated. No catalogue changes, outstanding edits, or push.

## Filtering by the Buy tariff

**1 January 2027 UTC · from 8e2655f.** [Usage rates](src/national/access.ts)
previously treated a daily 15 kWh step as timed and equal TOU prices
as single. The listed general tariff now takes precedence. In Ausgrid
choose Time of use for the Two Rate versions of SOLARPLUS, GLOHOME,
and ULTRAEASY. Single rate shows their Flat Rate versions. Happy Hour
Plus follows the listed type even at equal prices. Changing the filter
can change the picks. Eligibility and prices remain unchanged.

**Verification.** Node 26 via mise passed check and coverage (2,249
tests each), worker parity, release checks, and 46 targeted site cases.
Replayed both filters offline at 2000 on the local 27163223 preview
with 10 kW solar and 32 kWh usable. Full browser suites not repeated.
No outstanding source edits, production activation, publication, or push.

## Reviewed tariffs and seasonal estimates

**1 January 2027 UTC · from 4de016a.** Earlier checks covered the
automatically priced Happy Hour pair. Retained reviewed prices bypassed
that path. [Restore the exact source tariff](src/ingest/market.ts) on
74 more rows, including Ausgrid Origin Battery Earner. On the same
network, [AGL Battery Rewards](audit/market/battery-rewards.md) uses
estimated timed purchases even though the April example has one price.
Confirm address terms. Other missing labels remain possible.

**Verification.** Rebuilt market-jan01 in .enket/reviewed-tariffs/
as 27163223, selected by the private local preview. All 18 network
ledgers matched ee0d45a8 for all four homes. No lost scopes or price
changes. Verified the three reported offers offline at 2000. Node 26
via mise passed check and coverage (2,248 tests), both builds, worker
parity, 20 site tests, and 87 Storybook cases. Filter work follows
separately. No production activation, publication, or push.

## Matching a bill to the Buy timeline

**1 January 2027 UTC · from 77bb944.** On Ausgrid, Flow Power Happy
Hour FP11199025MRE2@EME lists a single rate. FP11199026MRE2@EME lists
time of use with equal prices. Check the bill for the applicable tariff.
[Buy](design/eucalyptus.md#price-legend-and-time-axis) shows Single or
TOU within its existing column. The [name](design/comparison.md) can
distinguish tariffs, public IDs, and revisions without numbering offers.
Earlier files and unclassified models retain plain Buy.

**Verification.** Node 26 via mise passed check and coverage (2,246
tests each), both builds, worker parity, and 250 site cases. Storybook
passed 485 cases and exposed two reversed date expectations. Used the
supply calendar and rechecked all 41 savings cases and 20 site cases,
including the added ID fallback. Svelte MCP reported no issues. Kept
existing focus bindings and spaces. Private replay from 754d420b to
ee0d45a8 in .enket/tariffs/ preserved all four household outcomes
across 18 networks with no lost scopes. Only tariff metadata and review
times changed across 13,592 rows. Verified both offers offline at 2000
with 10 kW solar and 32 kWh usable at 1434, 390, and 320 px. Both Buy
tracks stayed 26 px high. Private inputs linked from the main checkout.
No outstanding source edits, activation, publication, or push.

## Checking an offer and its selected cost

**1 January 2027 UTC · from c9ad61c.** [Battery Rewards](audit/market/battery-rewards.md)
has no listing in the January feed. AGL supplies documents on request.
Owner quotes show **Unavailable** for Plan ID and remain searchable by
name. Battery Rewards links to AGL without sending household fields.
Plan info capitalises permissions. [Calculations](design/comparison.md)
retains the daily breakdown and the selected yearly total. Change the
routine to see its effect. Battery-only winter advice still compares
timers. No changes to eligibility, estimates, or ranking.

**Verification.** Node 26 via mise passed check and coverage (2,243
tests each), then static checks and nine targeted tests including the
added lookup case. Both builds and release checks passed. Svelte MCP
reported no issues. Retained the effect for asynchronous winter advice
and existing focus bindings. Full site and Storybook runs exposed stale
lowercase and timer assertions. Corrected them and reran the affected
journeys. All 26 site and four Storybook rechecks passed. Replayed
754d420b offline at 5024 on desktop and phone,
including reflow, the AGL link, and the $394.25 estimated credit.
Address-specific rates still need confirmation. No outstanding edits,
activation, publication, or push.

## Browsing plans and checking rates

**1 January 2027 UTC · from b15c2df.** [Matches and Restricted](design/comparison.md#browsing-plans)
share search, filters, and one sorted list. See ten plans at a time,
then return to ten. The picks still consider every eligible comparison.
At 5024 with 10 kW solar and 32 kWh usable, the opening split stays
187 and 153. EV moves eight offers into Matches, then the Seniors
Card moves four. Neither unlocks Solar Partner Plus. Unclassified
restrictions prompt a check rather than promising access.

**Plan details.** Individual checks stay visible. Expand Estimate
assumptions for the calculation inputs. Sell leads with the rates
and preserves separate battery prices and shared limits. The annual
estimate, ranking, source terms, and daily supply display are unchanged.

**Verification.** Node 26 via mise passed check and coverage (2,244
tests each), Svelte checks, both builds, 250 site tests, and 487
Storybook tests. Svelte MCP reported no issues.
Retained component and focus bindings and deliberate spaces.
The private 754d420b replay checked tab counts, search, paging, EV,
Seniors Card, and plan details offline at 1434 and 390 px. Checked
320 px reflow and doubled text. Narrow search now stacks when needed.
The phone test scrolls to the first result before checking that its
rates, filters, and headings fit together. On shorter screens the
first annual amount can sit below the fold. No worker, catalogue,
or price changes. No publication or push.

## Battery Rewards and legacy feed-in schemes

**1 January 2027 UTC · from ccfba0e.** For 5024 with 10 kW solar,
32 kWh usable, Balanced, and no controlled load, [Battery Rewards](audit/market/battery-rewards.md)
estimates $394.25 annual credit using the 5000 quote. Flow Happy Hour
Plus still leads. Check the address rate and export limit. Added 12
private network entries for 2,498 explicit supplies. Queensland uses
a reported rate card, and NSW and Victorian purchases and supply use
local AGL Smart Saver estimates. [Owner input](review/owner-plans.md)
remains private in .enket/owner-plans.json. Preserve this file on refresh.

The [legacy tariff assumption](audit/market/eligibility.md#legacy-feed-in-schemes)
moves 105 feed revisions into ordinary consideration. In 5024 this adds
Origin Battery Charge and two Solar Max versions. With Battery Rewards,
187 matches, 153 restricted, 131 annual estimates, and 15 priced
evening offers. Solar Partner Plus remains restricted.

**Verification.** Node 26 via mise passed check and coverage (2,244 tests).
Replayed market-jan01 from fe5daaca to 754d420b, retaining all 10,838
feed revisions, unchanged feed prices, and no lost scopes. Reopened
20 files (largest 2,749,024 bytes). Tested all four homes at 5024 and
a battery and solar home on every added network. Private two-tab preview
verified offline at 1320, 390, and 320 px, including the assumptions and
filter counts. No production UI or worker edits. Full browser suites
not repeated. No outstanding source edits, activation, publication, or push.

## Three for Free

**1 January 2027 UTC · from 4c00980.** Removed the historical hours
hold from normalisation and the counteracting national override.
The [API window](audit/market/estimates.md#agl-three-for-free) still
gives $552.99 for the solar and battery example in 5024. Historical
reset evidence keeps its original result. One obsolete integration
expectation failed and was replaced. The updated check and coverage
passed with 2,244 tests including concurrent owner and legacy tariff
work. Preserved the independent compact row merge at cbf2695.

## Evening exports in 5024

**1 January 2027 UTC · from 81b22df.** With 10 kW solar, 32 kWh
usable, Balanced, and no controlled load, [Flow Happy Hour Plus](audit/market/estimates.md)
leads with $489.92 estimated annual credit at 10 kW export. At 5 kW
Battery Earner leads by $7.03. Keeping 10 kW and varying only Flow’s
meter fee to 10¢/day before GST also puts Origin ahead. The published
profile rate cannot predict the monthly adjustment. At that revision the website
had 127 annual estimates among 183 matches, including 13 evening
boost estimates instead of four. AGL Three for Free uses noon–3 pm.

**Verification.** Replayed market-jan01 from cc6b86b7 to fe5daaca
in .enket/estimate/reviewed. All 10,838 feed revisions retained.
Zero lost scopes. Strict dates still hold offers ending during the
study year. Checked the four website homes in 5024, all 20 local
files (largest 2,740,966 bytes), and both sensitivities. The private
two-tab preview passed offline at 1320, 390, and 320 px with Flow
assumptions. Node 26 via mise passed check and coverage (2,238
tests each). No production UI or worker edits, full browser suites
not repeated. Preview and owner file remain private and untracked.
No activation, publication, push, or outstanding source edits.

## Keeping peak export rates and supply in the original row height

**Finding.** At `897f60e`, measuring only Evening Boost missed the
extra space taken by supply in 61 of 273 visible comparison row
measurements against `eb4f2e7`. Timed grew from 70 to 89 px on desktop.
Evening Boost also showed a separate Stored line because its fictional
solar and battery credits differed.

**Change.** [Daily supply](site/ui/PlanRow.svelte) uses space in the
existing name target. [One Sell row](design/eucalyptus.md#price-bands)
shows the battery rate during an overlap. Check both original schedules
and shared limits in details. No billing, ranking, or catalogue change.

**Verification.** No increase across the original 273 measurements or
234 further checks with normal and double text. Evening Boost lost 30 px.
Checked all 12 suggested plans for 5024 with 10 kW solar and 32 kWh
usable storage against the original build at seven widths from 320 to
1434 px using the private 1 January 12:11:30 UTC catalogue. No taller
rows or extra tracks. Other catalogues and physical phones untested.

Node 26 via mise passed check and coverage (2,233 tests each), both
builds, and 487 Storybook cases. The longer rates note overlapped filters.
Shortened it, repeated static and Svelte checks, and verified the release
and all 250 built website cases. Svelte MCP reported no issues. Kept the existing
focus binding and worker effect. No private market replay, outstanding
edits, or push.

**Integration.** Merged `19272d4` with `4c00980`. The combined build,
release check, 22 focused Node tests, and 26 desktop and phone cases
for schedules and limited offers passed. Full suites and the private
row measurements above predate this merge.

## Matches and short offers

**1 January 2027 UTC · owner decision from `5ca6e30`.** In 5024, a
solar and battery home used to see 339 matching plans with or without
the opt-ins. [All matches and Restricted](design/comparison.md#restricted-offers)
now separate them. With both options off, 183 match and 156 are
restricted. The card adds four matches. EV adds eight. After
[the two OVO corrections](audit/market/ovo-ev.md) at `6fcb6c8`,
there are 112 yearly estimates by default and 118 with both options.
The $457.28 Origin Battery Earner credit still leads. Check the
network tariff and terms. A star or exact bill lookup grants no access.

**Website.** [Estimate active rates for a full year](DECISIONS.md#approximate-yearly-costs)
even when the offer or a current export credit ends sooner. Explain
the date in details and the shortlist. At 5024 with a battery alone,
Diamond Everyday - Daylight can now lead at $753.38. Check the July
reset. Keep expired offers out, hold missing rates, and preserve
date-bounded study requests. The [national sensitivity](audit/market/eligibility.md#date-sensitivity)
changed 1,117 general battery-only minima. No previously ranked
amount changed.

**Verification.** Node 26 via mise passed check and coverage (2,228
tests each), both builds, both Svelte workspaces, and worker parity.
452 cases passed in each of eight zones with seed 47. The initial
circuit example assumed equal seasonal demand but used winter heating.
Set 1 kW explicitly to verify $2,248.40. The [browser cases](test/site/conditions.spec.ts)
need offline worker replies, settings, and displayed details together.
Checked opt-ins, search, original end dates, reflow, and accessibility
in private Chromium at 1434 and 390 px. The private script needed
the Australian July label and the Edited state of the settings button.
Svelte MCP reported no issues. Retained focus bindings and explicit
spacing. The separate loading-message work landed at `90e61b2`.

All 485 Storybook checks including setup passed. All 248 website
cases passed before the circuit and OVO changes. On the final build
245 passed and three Firefox phone cases timed out. All 18 Firefox
phone cases passed separately with one worker and unchanged timeouts.
Reopened all 20 catalogue responses and repeated the private
walkthrough, all four first visits, and dense timings on both layouts.
No physical phone, hosted test, publication, push, or pending edits.

## OVO EV credit in South Australia

**1 January 2027 UTC · `6fcb6c8`.** The two
[SA EV revisions](audit/market/ovo-ev.md) in 5024 now use the verified
1¢/kWh retailer credit for direct solar. The owner approved correcting
these two records. Their feed dates ended in June 2024, before either
revision began. OVO's price table matched both base IDs, the supply
charge, and the import bands. Keep the other 70 similarly dated OVO
records separate. No government credit or stored exports assumed.

**Verification.** From `90e61b2`, the [scope tests](src/ingest/ovo-credit.test.ts)
checked both revisions and a $25.54 credit on 2,554 kWh. Compared every
network against `8871a65e`. Only those two rows changed apart from
review timestamps. The private assessment lost no scopes.
Check and coverage passed with the website changes (2,228 tests each).
The [projected year](src/national/results.md) is a separate request
choice. No collection, activation, publication, or push.

**Current inputs.** The private launcher selects `cc6b86b7` at
12:11:30 UTC from `.enket/annual-switch/ovo/store` and `store-id`.
Use `.enket/annual-switch/baseline.json` for new private replays.
The original capture, benefits, feed report, and earlier assessment
remain untouched. The ignored `.enket/annual-switch/ovo.html` preserves
the matching price table. Recheck changed evidence before reusing it.

## Opening a battery plan

At `5ca6e30`, a temporary status pushed the details down until the
second routine arrived. [Plans](site/Plans.svelte) now compares it
quietly and still reports failure. Prices and picks are unchanged.
The [browser test](test/site/choices.spec.ts) pauses the worker to
check the first expansion on desktop and phone. It failed before the
change and passed afterwards.

Verified this change separately on `5ca6e30` with Node 26 via mise.
Check and coverage passed (2,222 tests), as did both builds, Svelte
checks, and all 246 site cases. A shared workspace run had 11 site
failures during concurrent edits. Those edits remain separate.
No private replay or push.

## Ordinary switches and restricted offers

**Findings from `fe4a261`.** The
[January evidence](audit/market/eligibility.md) confirms that a
battery-only home on Ausgrid in 2113 can still model $799.39 on
SolarMax without an EV. Confirm the smart meter, general residential
tariff, and clock. In 2321, neither system, 1st Emerald leads at
$2,253.64 on Essential Energy Standard. A NSW Seniors Card can put
EnergyAustralia ahead by $24.60. Check the exact tariff before acting.
All seven Solar Partner Plus variants in 5024 need a qualifying purchase.

**Implementation.** At `6199db5`, the
[compiler](src/ingest/conditions.ts) separates
joining, overnight rates, and excluded credits. Unknown clauses may
keep ordinary plans out until reviewed. The [worker](src/national/access.ts)
checks every joining condition. Keep restricted rows inspectable,
including the [exact bill reference](src/national/compare.ts).
[Household settings](site/ui/HouseholdSettings.svelte) offers initially
unchecked card and EV scenarios. No extra entry answers, bookmark
fields, inferred consent, or change to consumption.

**Private inputs.** Preserve `.enket/market-baseline.json`,
`.enket/nation/complete/`, and `.enket/nation/confirmed.json`.
The old baseline uses household-2. It cannot seed a current build
directly. Opened and verified the old store before the rules change,
restaged its projections privately with the same commitments, and
matched the old ledger headers to the new seed ID. Recompiled every
automatic source against that seed with the unchanged benefits file.
The `.enket/access/final/` comparison and its baseline predate the
OVO correction. The private launcher follows the latest assessment.
Do not serve the migration seed or use intermediate runs `jan` and
`review`. A future collection needs a compatible baseline selection.

**Engine verification.** Node 26 via mise passed check and coverage
(2,221 tests each with the interface work), worker parity, the two-store
reset, and 449 cases per host zone across eight zones with seed 47.
The first check caught old reset pins. Reproduced both original IDs
independently and updated the pair and diff report for household-3.
The [national replay](audit/market/eligibility.md#what-changed-across-supplies)
matched every price term, source, and supply across 2,851,730 feed
matches for each home. The eligibility assessment was `8871a65e`
at 05:35:36 UTC. No activation, publication, or push.

**Frozen P13c comparison at `bf15b2e`.** The
[private verifier](audit/market/prices.md#reproduction)
can check the rebuilt worker without overwriting the historical study.
From `6199db5`, independently reproduced both snapshot IDs with the
same projections and different rules headers. The original price,
hold, and leader checks passed on all 11,936 household comparisons.
The fresh replay rejected the archived header. Node 26 via mise passed
the verifier, formatting, and lint. This audit command does not change
the site. The historical selection cannot establish January access.

**Interface verification.** Node 26 via mise passed check and coverage
(2,222 tests each), both Svelte workspaces, both builds, worker parity,
244 built site cases, and 485 component checks including setup.
The [shortlist test](test/site/conditions.spec.ts) needs the controls,
worker response, visible picks, and offline requests together. A wider
filter initially hid the missing subscription allowance, then a
supported summer day when winter exceeded the connection limit.
Kept both explanations and repeated the suites. Svelte MCP reported
no issues. Kept existing worker effects, spacing, and focus bindings.

Replayed both circuit answers, all four opening comparisons, and
[offline card and EV changes](audit/market/eligibility.md#what-can-i-change-offline)
on desktop and emulated phone. Checked accessibility and 320 px reflow.
The private walkthrough passed before the fallback adjustments.
Final P13b and P13c replays each checked 2,984 supplies for all four
homes and 112 rendered cases at two widths. The priced run also
checked 124 exact references. See [size and timings](audit/market/eligibility.md#size-and-first-visit).
Repeated the original national selection, frozen studies, and the
discovery, draw, validation, editions, and dense inventory checks.
No fresh collection, physical phone, hosted test, release, or push.
No outstanding edits at handover.

## Parallel browser checks

**From `fe4a261`.** The [nine-job run](https://github.com/georgesolomos/enket/actions/runs/53131136957)
took 2 min 58 s. Chromium took 2 min 55 s, including worker parity.
The [13-job workflow](.github/workflows/check.yml) separates the worker,
desktop Chromium, and phone Chromium, and uses six Storybook shards.
Firefox and WebKit still check both sizes. No change to how households
compare plans or edit them offline.

**Local verification.** Node 26 passed `check` (2,212 tests). The matrix
listings matched all 242 site and 484 component cases exactly, plus
one Storybook setup per shard. Checked the expanded workflow with
actionlint, excluding its outdated runner label check. Left browser
execution and coverage to the branch run. Compare its elapsed time
with the nine-job run before drawing conclusions about the split.

## Public beta roadmap

**Documentation from `49238ee`.** The owner changed the order of the
[first three assignments](ROADMAP.md#phases-and-completion-criteria).
Eligibility moves from second to first, battery incentives from third
to second, and controlled loads from first to third. P13e.4–8 retain
their numbers.
Keep [eligibility opt-ins](DECISIONS.md#uncertain-offers-and-control)
separate from engine-only reward variations. Scheduled export curves
stay in the [backlog](BACKLOG.md#pricing). Revisit
[price-reset evidence](DECISIONS.md#catalogue-maintenance) at P13e.8.
No change to the running comparison.

**Findings.** The earlier order targeted 1,294 possible annual estimates
for homes with both systems. The
[circuit fees](audit/market/counts.md#which-daily-charge-is-missing)
remain unresolved. The
[January picks](audit/market/counts.md#which-picks-need-an-eligibility-check)
already depend on access to an EV rate in 2113 and a Seniors Card offer in
2321. Confirm the actual restrictions before selecting opt-ins.

**Verification.** Node 26 via mise passed 102 focused tests. Repeated
five opening and combined comparisons across all four homes. Rechecked
the ledger, archived details, and largest object. The private coverage
report matched byte for byte. Checked links, anchors, and the diff.
Skipped fresh collection, full engine and browser suites, and phone
timings for this documentation change. The supplied review remains
untracked and the private triage stays ignored. Separate browser CI
edits appeared during verification and are outside this change.
No release or push.

## Settings panels

**1 January 2027 · from `23681a4`.** When checking the battery reserve,
the highlighted [System settings button](site/ui/ComparisonSettings.svelte)
now gives the only panel title, just like Household settings. Reset
settings stays on the right. The [standalone control](site/ui/SystemSettings.svelte)
keeps its label. Keyed the limit summary after a Svelte autofixer
warning. No change to estimates or defaults.

**Verification.** On an isolated copy of `c184863`, Node 26 via mise
passed check and coverage (2,210 tests each), 240 website cases,
and 485 Storybook checks including setup. The website suite preceded
the summary key. Rebuilt, checked release files, and repeated the
private walkthrough at both widths. On `23681a4` with this change,
both builds, both Svelte workspaces, 48 website cases, and 30 component
cases passed. Checked a single label per panel, expansion, alignment,
and accessibility at 1434 and 390 px. Offline reset restored 10% from
30% on a 32 kWh battery. No physical phone, push, or remaining edits.

## Plan names and Energy Made Easy

**1 January 2027 · from `c184863`.** A household in 5024 can open
Origin Battery Earner and check the exact public offer. The ID alone
led to a postcode prompt. The ID and postcode opened the full plan.
Eligibility and the rates available at the address still need checking.

**Website.** [Short titles](design/comparison.md#friendly-names) keep
the retailer, circuit, and option number where needed. Catalogue details
and bill lookup retain exact identifiers. The [external link](site/ui/PlanLink.svelte)
appears on expansion for real Energy Made Easy plans. The owner approved
[sending the postcode](DECISIONS.md#check-an-offer-on-energy-made-easy)
alongside the public plan ID when following the link. No referrer or
system sizes. No change to pricing, enrolment, or the number of offers.

**Verification.** Checked the direct Origin page and the local bookmark
at 1434 and 390 px. The [link test](test/site/catalogue-copy.spec.ts)
needs the catalogue marker, rendered row, and intercepted new tab
together. The [duplicate-name test](test/site/conditions.spec.ts)
follows the exact choice through lookup, stars, comparison, and return.
The private walkthrough passed at both widths with the shorter Nectr
title in an ignored copy. Retained the original ID and price checks.
The first Storybook run passed 483 checks and caught two expectations
for dates in savings titles. Updated the expectations and passed all 97
checks in the affected suites including setup. Node 26 via mise passed
check and coverage (2,212 tests each), and 242 website cases passed.
Checked local links and the diff. Both builds and Svelte
checks passed. Kept the existing worker effect, spacing, and focus
bindings. No physical phone, publication, or push. A separate edit to
SystemSettings.svelte appeared during testing and is outside this change.

## Controlled load

**1 January 2027 · from `abb2e03`.** The [owner’s decision](DECISIONS.md#first-comparison)
restores the **No** default from `d7890bb`. The private comparison
at `5a62a92` introduced an **Unsure** website override where separate
circuits could be modelled. The opening request then used it too.

**Finding.** At 5024 with 10 kW of solar and 32 kWh usable, three
Origin Battery Earner offers share the main rates. **No** leaves the
general offer with an estimated $457.28 annual credit. **Yes** shows
the flat and timed controlled loads with $429.60 and $405.69 credits.
Check the meter and actual overnight use before relying on those amounts.
[P13e.1](ROADMAP.md#p13e1-eligibility-and-restricted-offers) covers sign-up
and [P13e.7](ROADMAP.md#p13e7-comparison-clarity-and-usability) covers grouping.
The January Solar Partner Plus records require a qualifying
purchase through an approved installer. An installer check alone does
not establish that the household can switch.

**Website.** The [opening request](site/comparison.ts) and settings now
start together. Only **Yes** and **No** are available. Where separate
circuits can be modelled, the table and chart omit mismatched plans.
Keep every version available for current-plan lookup. The private engine,
inspection of older examples, and price rules are unchanged.

**Verification.** Node 26 via mise passed check and coverage (2,210
tests each), both builds, both Svelte workspaces, 240 website cases,
and 485 Storybook checks including setup. Ran the Svelte autofixer
offline. Kept existing focus bindings and explicit spaces. The
[browser test](test/site/scheduled.spec.ts) needs the worker response,
settings, and visible rows together. Wait for the first plan before
disconnecting. Verified the 5024 bookmark at 1434 and 390 px, including
offline changes from one to two offers and back. Repeated the private
walkthrough at both widths with the current catalogue wording and daily
controls in an ignored copy. Checked new links and the diff. No physical
device, collection, release, push, or remaining edits. P13e stays open.

## Time to first comparison

**1 January 2027 UTC · from `92a6277`.** This build added progress
on submission and highlighted up to twelve suggestions. The current
[comparison](design/comparison.md#browsing-plans) shows the sorted
list ten at a time. The timings below cover the earlier interface.

**Local Chromium observations.** Fresh pages from submission to picks,
including automated network confirmation. The first revised build and
a follow-up check used the same January data, with 10 kW of solar and
32 kWh usable when installed. These are individual runs on this Mac.
Other checks were running during the follow-up. They do not establish
phone hardware performance or a time limit.

| Supply and home | Before | Revised | Follow-up |
| --- | ---: | ---: | ---: |
| 3056 CitiPower, both | 6.8 s | 1.4 s | 1.4 s |
| 2113 Ausgrid, both | 16.1 s | 3.0 s | 3.5 s |
| 2113 Ausgrid, battery only | 15.1 s | 3.0 s | 3.6 s |
| 2321 Essential Energy Standard, solar only | 12.7 s | 3.4 s | 4.1 s |
| 2321 Essential Energy Standard, neither | 10.0 s | 3.0 s | 3.5 s |

**Implementation.** At `7886dce`, [exact arithmetic](src/national/calculation.md)
avoids repeated decimal parsing and redundant interval operations.
All three Ausgrid results matched byte for byte at the fixed January
instant. Check and coverage passed (2,205 tests each), as did worker
parity and 441 cases per zone across eight zones with seed 47.

The [opening request](site/comparison.ts) now uses the annual order
and household defaults. Reuse its result when the settings and circuit
answer allow it. Opening details can still take several seconds to
compare a second battery routine. Changed settings, a separate circuit,
and exact seasonal differences can need additional work.

**Verification.** Node 26 via mise passed check and coverage (2,210
tests each), both builds, the Svelte checks, 240 website cases, and
485 Storybook checks including setup. Repeated 96 affected Storybook
cases after the last tidy. The opening and explicit default requests
gave identical rows and picks for all five examples above. Checked
links and the diff. Retained effects for
worker communication, explicit spacing, and focus bindings. The
[website cases](test/site/suggestions.spec.ts) need cancellation,
focus, and navigation together. Checked all four households locally,
including desktop and emulated phone layouts, enlarged type, offline
search, a star outside the suggestions, and the 2113 reversal when
declining stored sales. The served page and worker matched the build.
No new price rules, collection, physical phone run, release, or push.
No outstanding edits for this change. P13e remains open.

## One website

**1 January 2027 UTC · from `8e8ded3`.** Run `npm start` and open
[Enket](http://127.0.0.1:4177/). Reload after a site or plan update.
The [frontend prototype](design/prototype.md) stays separate.

**Command cleanup from `34ffc79`.** The owner chose one command
for comparing plans. Removed the four launch aliases and folded the
duplicate national benchmark into `npm run bench`. The [two benchmarks](test/national.md#local-benchmarks)
measure different household decisions. The [Storybook checks](test/browser.md#storybook-development-checks)
still cover both live edits and built components.

Verified the npm scripts against the previous revision, docs, and CI.
Node 26 via mise passed both benchmarks, check, and coverage (2,204
tests each). The running site still served the latest completed plans.
Checked links and the diff. No changes to the launcher, prototype,
prices, or test behaviour. The browser results below are from the
previous milestone.

**Household check.** The earlier website showed four comparison rows
in 3056 on CitiPower. With the January plans the same home can inspect
694. In 2113 on Ausgrid there are 1,549. A matching
plan may still need a specific meter or have no annual price. With
10 kW of panels and 32 kWh usable, declining stored sales in 2113
changed the annual pick from Origin Battery Earner to SOLARPLUS.

**What changed.** [One launcher](audit/market/preview.mjs) rebuilds the
website and follows the [latest completed assessment](audit/market/processing.md#how-enket-picks-up-new-plans).
A fresh checkout uses labelled examples. No dated selection is needed.
The [review baseline](audit/market/local.ts), access restrictions,
pricing, and public release controls remain separate. Starting the
site does not collect offers. See the [guide](README.md#start-enket).

**Checks.** Node 26 via mise passed check and coverage (2,204 tests
each), both builds, 236 website cases, 485 Storybook checks including
setup, and three selection tests in each of eight host zones with
seed 47. The [reload test](test/site/catalogue-copy.spec.ts)
checks the page, label, and plan response together. An isolated
checkout exercised a first update and recovery
after a damaged replacement. Verified the build files, all 20 plan
responses, and all four households on loopback with offline edits.
Repeated the four visits and offline pagination after simplifying the
labels. Checked phone and desktop entry, local links, and the diff.
No physical device, live collection, publication, activation, or push.
No remaining edits for this change. P13e remains open.

## January national comparison

**1 January 2027 UTC · through `5749d7a`.** The private catalogue
[reconciles all 10,838 current revisions](audit/market/nation.md#final-reconciliation).
Annual estimates are incomplete. No publication, activation, or push.

| Household | Annual | Partial | Excluded | Gap |
| --- | ---: | ---: | ---: | ---: |
| Solar and battery | 5,319 | 5,419 | 70 | 30 |
| Battery only | 5,174 | 4,313 | 940 | 411 |
| Solar only | 5,289 | 4,681 | 418 | 450 |
| Neither | 5,166 | 4,298 | 963 | 411 |

**Findings.** At 2113 on Ausgrid a solar-only home can favour
general supply when one quarter of overnight use is separately
metered, and a dedicated tariff at one half. Confirm that register.
With both systems, declining stored sales changes the general leader
and reduces the modelled credit from $602.71 to $6.40. The
[coverage tables](audit/market/counts.md) track the whole inventory
from the [baseline](audit/market/nation.md#baseline) at `25e964a`.
Keep the eight WA and NT conditional days separate. The largest
remaining single question is the second supply charge. Never infer
zero. The [open terms](audit/market/nation.md#remaining-decisions)
need primary evidence or an agreed scenario before further rules.

**Implementation.** The [current processor](audit/market/processing.md#repeat-a-private-comparison)
uses shared terms, explicit locations, independent purchases and
benefits, and conditional rankings. Checked all 2,851,730 feed supply
matches for each household. Equipment and closed enrolment remain
distinct from calculation gaps. The 8,002 lost local scopes since
`0cfbcc6c` all concern confirmed battery requirements. The register
includes both lost partial costs and lost annual estimates.
Unpriced listings in the earlier approved store remain untouched.

**Private inputs.** Use `.enket/market-jan01` and `.enket/nation/`.
`complete/store` and `complete/store-id` hold snapshot `1e8dc5ca`
at 05:35:33 UTC. Read `complete/coverage`, `complete/ledger/`,
`complete/losses.ndjson`, and `complete/why` together. The ignored
`.enket/market-baseline.json` selects this assessment, `jan12`,
and `confirmed.json` for the next comparison. The latter contains
scoped decisions. Retain the original captures and private source
material. Use `repeat.json` with a fresh destination at the same
instant to reproduce the build from `final/store`. The directory
named `final` is an earlier pass. Never promote `resolved`, which
exposed the shared-input defect. No active pointer was written.

**Verification.** Node 26 via mise passed check and coverage (2,201
tests each), both UI checks and builds, worker parity, 440 tests per
zone in eight zones with seed 47, 234 site tests, and 485 Storybook
checks including setup. Svelte MCP found no issues. Retained focus
bindings and explicit whitespace. Inspected desktop and phone reflow,
fixed a desktop circuit overlap, and repeated offline visits, corruption,
retry, and recovery. The display checks run in integration because
the worker choice, controls, and resulting layout must agree.

The January report and independently restaged catalogue matched after
the final source-only refactor. A test caught a return on a separate
line and TypeScript caught missing returns. Corrected both and repeated
checks. Readability still flags some complex rules. Cross-checked
10,146 purchase calendars, 6,696 no-system annual examples, 24 complete
flow calculations, and 35 Battery Charge examples. Confirmed the
[exclusion evidence](audit/market/nation.md#additional-product-evidence).
Historical discovery, study, workload, draw, validation, edition,
private selection, beta, dense, P13b, P13c, and walkthrough checks ran
from the available archives. Older private scripts needed updated
imports, wording, and the existing whole-day slider expectations.
The specific failed selectors and the uncorrected drafts do not count
as passes. Preserved original drivers. No new national collection,
hardware phone run, measured human review, real price reset, or
permission to redistribute. Dense first visits remain slow.

## Unpriced alternatives in approved catalogues

**1 January 2027 · From `a1d71db`.** The [operator](src/ingest/update.ts)
previously rejected a whole edition if any supply had unpriced listings
or a note about another tariff. All 18 private files triggered that rule.
An approved edition can now show both. A household can look up an
alternative that might cost less. Enket withholds its price and ranking.
The [tariff warning](site/ui/OtherTariffs.svelte) stays visible with
annual results, shortlists, and limited routines. The
[independence policy](DECISIONS.md#independent-plan-comparisons) still applies.

Reproduced the rejection with disposable approvals. Also reproduced
a missing warning on annual results and a removed revision returning
as an unpriced listing. The [edition check](src/ingest/edition.test.ts)
now detects that conflict for the exact supply and source revision.
A new revision or a neighbouring postcode can still be listed.
The [operator tests](src/ingest/update.test.ts) cover all four homes,
the offer end, a missing review pin, refresh, and signed rollback.
The [browser tests](test/site/listings.spec.ts) need the worker reply,
layout selection, and offline shortlist together.

### Checks for this change

Node 26 via mise passed `check` and coverage (2,135 tests each),
101 overlapping operator and recovery cases, worker parity, both
UI checks, and both builds. Ten focused cases passed in each of
eight host zones with seed 47. Fixed a Svelte MCP finding about
list keys. Retained the existing focus bindings and explicit spacing.
Checked fictional warnings visually and with axe at 1434 and 390 px,
plus 320 px reflow at doubled text. The private walkthrough passed
at both widths with current display names and the daily controls,
including offline listing search, limited supplies, and retry.

The first site run timed out in the Firefox phone solar-only shortlist.
The trace showed a click before the new reference savings appeared.
Five isolated repeats passed. The [shared journey](test/helpers/households.ts)
now waits for the $586.09 saving before starring Export. This changed
test timing only. All 232 site cases and five further Firefox phone
repeats passed. The 485 Storybook checks including setup passed
before the timing edit. Repeated the affected desktop and phone
stories afterwards. Local browser checks ran outside the filesystem
sandbox with loopback or intercepted data.

Repeated the disposable two-store reset. Rebuilt the two private
[January comparison inputs](audit/market/refresh.md#can-we-reproduce-the-change)
in a fresh store. Both snapshot IDs, the report, and every stored
object matched. No active pointer. No pricing rules or file format
changed. The earlier 11,936 paired comparisons below remain a separate
check. Verified local links and reviewed the diff. No fresh collection,
physical device, real signing, hosting, release, or outstanding edits.

## January refresh

**Keep P13e open.** A family in 5000 still has the same reviewed
options. Twenty new ZEROHERO market IDs across ten networks cannot
inherit earlier decisions about enrolment or battery control. Other
unpriced offers could change the choice. These results predate the
[national comparison](#january-national-comparison). No real signing,
sharing, hosting, or activation.

- **What changed** — [January evidence](audit/market/refresh.md)
  from `4cdc6ab`, with the returning offer regression at `c7a26b8`.
  Matched all 11,667 residential details. The 9,450 reviewed feed rows
  kept their original evidence. Matched independent stores and reports.
  All 11,936 paired comparisons across 2,984 supplies matched outside
  the unpriced lists at the same January instant.
  Verified the twelve actual GloBird ends separately from the invented
  reset. The retained star, reference, and report need the edition and
  comparison together.
- **What can ship** — The [January candidate](review/release-readiness.md#january-distribution-review)
  remains private. George Solomos handles
  [failed collections and corrections](review/editions.md#when-collection-fails).
  Active human review minutes remain unknown. Collection took about
  four minutes. Engineering and test runs are separate.
- **What a household can check** — [How Enket works](design/comparison.md#how-enket-works)
  opens offline from entry or results. The invented 2113 example
  compares a $619.92 timer year with $2,314.10 without grid charging.
  Flat stays at $2,074.68. The guide explains what to check and how to
  contact George without sending household details. No message sent.

### Local verification

From `c7a26b8`, Node 26 via mise passed `check` and coverage (2,134
tests each), both UI checks, both builds, 228 built-site cases, and
the Storybook suite (485 including setup). Chromium, Firefox, and
WebKit restored the form and shortlist offline. Checked the local
links and diff. The release test initially found missing software
notices. Both bundles now carry their applicable licences. Svelte MCP found no issues. Kept existing worker effects and
focus bindings. The [guide tests](test/site/guide.spec.ts) exercise
native focus, the same mounted shortlist, an independent calculation,
and requests together. Keep retry before the guide. The closed guide
now leaves its content out of the document. On a phone the top-left
test tap snapped to the star. Verified the click target and moved
the padding check clear of both controls, with an explicit star check.

The January candidate passed guide, return, and correction-link checks
at 390 and 1434 px in local Chromium at 5000, 6000, 2109, and 0872.
The older walkthrough used private copies of the driver with the
current daily control and Red Energy display name. At 3105, moving
winter consumption from 30.8 to 30.9 kWh/day kept Nectr ahead of
FOUR4FREE by $5.41 in the fixed study. Preserve the historical midday
edit and expectations separately. Local browser runs used loopback
or intercepted files outside the filesystem sandbox. No physical
device, hosted trial, human timing, or release.

At `c2b1af7`, rechecked the report independently and matched the two
stored trees. The six private runs cover all 18 networks and 2,851,730
feed matches. Stopped the duplicate serial run after both builds.
The final roadmap and audit update changes documentation only.
Checked local links, headings, and the diff. No outstanding code edits.

## Daily household estimates

**1 January 2027 · focused change from `5426d34`.** For 3056,
with 10 kW of panels and 40 kWh usable, increasing winter consumption
from 11.1 to 25 kWh/day put CLASSIC ahead of FOUR4FREE by $28.83 a
year in the [December study](audit/market/prices.md#does-winter-consumption-change-the-annual-pick).
Reset restores the original estimate. The owner chose daily averages
and no extra options for moving consumption. The [new controls](design/comparison.md#household-settings)
preserve the timing of demand and sunlight. They cannot isolate a heater
or other load at a particular time. Changing panel size clears solar
edits. See the [later guide](ROADMAP.md#how-enket-works) for the worked example.

Checked all 128 starting comparisons against the previous regional
answers. All picks and priced amounts matched. Verified the 3056
example independently and in local Chromium at 1434 and 390 px with
offline edits, reset, and the same bookmark. Private helpers in
`.enket/daily/` use the previous whole-day inputs and archives.
The [regional browser test](test/site/regional-usage.spec.ts) needs
the supply, controls, worker result, and offline return together.

Node 26 via mise passed `check` and coverage (2,133 tests each), UI
checks, both builds, worker parity, 216 site cases, 485 Storybook
checks including setup, and 453 cases per host zone with seed 47.
Corrected a test using October's spring demand
for September, stale control counts, a routine expectation, and a
hidden calculation table in the constrained connection test.
Svelte MCP found no outstanding issues. Kept the worker effect and
focus bindings. Local browser checks ran outside the filesystem
sandbox. No physical device, live refresh, hosted test, or deployment.

## Friendly plan names

Against `6610ce6`, the [display rules](design/comparison.md#friendly-names)
let a household find its retailer and search by the bill or comparison
title. Keep the full network in supply details. A matching suffix can
disappear from the title, but a partial network name or a date stays.
Unrecognised retailer keys get readable spacing and capitals. Brand
exceptions need review when new retailers appear.

The private comparison at 390 and 1434 px kept the same annual and
winter differences. Both searches found the same GloBird offer offline.
All 20 local catalogue files matched the running site. Pricing,
source records, and selection keys are unchanged.

Passed `check`, coverage (2,130 tests), and Svelte MCP checks. Repeated
static checks, both builds, 216 site cases, and 485 Storybook checks
including setup after fixing the routine key. Two Custom routines can
share a label and differ by action. The [preferences tests](test/showcase/preferences.spec.ts)
exercise that distinction. No engine or catalogue changes required
worker or archive replays. No outstanding edits or blockers for naming.
P13e follows this change.

## Test layout

[Find a test](test/README.md) by household decision. Offer checks now
sit apart from household workflows. Worker parity, benchmarks, and shared
helpers have their own directories. npm commands are unchanged.

Against `766d8c5` (agent guide updated at `c3853a4`), both Playwright
listings and all 119 canonical regional results matched byte for byte.
Passed `check`, coverage (2,127 tests), worker parity, 216 site cases,
and 485 Storybook checks including setup. The combined home and offer
command passed 783 of those Node tests. Ran the three portable benchmarks
to verify imports only.

The private walkthrough passed at 390 and 1434 px using a temporary copy
with the moved Chromium import, current catalogue wording, and 5.42 kWh
display precision. Keep archives intact when adapting
[older drivers](test/replays.md#older-local-drivers). Other private studies,
hosted CI, and physical devices were outside this layout check.

## Browser checks

The [built site](test/browser.md#site) repeats 18 cases on desktop and
emulated phone in both Firefox and WebKit, including all four homes and
the solar-only reversal at zero export. Chromium retains the full suite.
See [failure traces](test/browser.md#finding-a-failure) and the
[stalled bookmark test](test/site/home-link.spec.ts).
[P13f](ROADMAP.md#p13f-verify-the-release-candidate) calls for repeatable
browser timings before choosing limits.

## Agent guidance

Shortened [AGENTS.md](AGENTS.md) from 1,863 to 898 words. At `766d8c5`,
checked the workflow against the original instructions, package scripts,
and testing guide. Verified local links, anchors, and the 80-column
limit. Documentation only. No application tests or phase work.

## Eucalyptus design system

Starting from `ed44106`, reduced [Eucalyptus](design/eucalyptus.md) to
the shared visual rules. The [comparison guide](design/comparison.md)
explains decisions across components. Use the linked controls, stories,
and tests for behaviour. Earlier walkthroughs remain at
`git show ed44106:design/eucalyptus.md`.

Checked the fictional 5000 comparison at 1 kW of export and the
[GST reversal](design/tariff-schedules.md#why-the-gst-reminder-matters)
against the national calculation. All 118 portable site and showcase
tests passed. Checked local links, historical source ranges, Storybook
IDs, and the diff. No UI changes or browser runs for this edit.

## Earlier documentation review

Reviewed all 17 READMEs and their surrounding guides from `146171b` through
`5b8bb9c`.
The baseline had 81 Markdown files (173,640 words), including 40,332
words in READMEs. The same 17 entry points then contained 12,404 words.
There were 96 Markdown files in total. Counts use `wc -w` and include
the separate bookmark work in `c57bda8`.

- **First visit** — The [first comparison](README.md#first-comparison) leads to
  [website development](site/README.md). `6f7bc93` separated interface
  rules, private examples, [solar inputs](audit/national/solar.md), and
  [prototype evidence](design/prototype.md). Site fell from 2,268 to
  359 words, and design from 2,275 to 145.
- **Changing a calculation** — `b90cc00` separated the
  [current worker](src/national/README.md)
  (4,492 to 931) from [earlier comparisons](src/home/README.md)
  (13,472 to 322). Follow [energy and tariffs](src/national/calculation.md)
  or [result fields](src/national/results.md). `cce74df` distinguishes
  [trace studies](ARCHITECTURE.md#trace-simulation-and-private-files)
  from the annual comparison.
- **Investigating a price** — `aa3bd59` separates the
  [review procedure](review/README.md)
  (3,262 to 532) from the collector and national operator instructions.
  `0dfcf94` separates the [discovery sample](audit/discovery/sample.md),
  [market inventory](audit/market/inventory.md), and
  [four-offer pilot](audit/sapn/pilot.md)
  from directory navigation. The final pass distinguishes the
  [current journeys](test/plan-comparison.md#four-household-acceptance-cases)
  from older prices and removes a superseded household observation task.

**Trade-off.** There are 15 more reference files to maintain. The collection
as a whole is roughly 175,000 words. Keep exact examples, historical
assumptions, and source-linked sections intact. Some tables, URLs, and
commands still exceed 80 columns. The
[coverage register](audit/coverage/register.md)
and [SA review findings](audit/sapn/README.md#review-priorities) retain
the paths used by scripts. Earlier development logs are available with
`git show 146171b:PROGRESS.md`.

### Verification

The review commits change Markdown only. The separate bookmark commit
is recorded below. On the sources at `0dfcf94`, all 2,127 portable Node
tests and four probe cases passed. Earlier focused runs overlap.

- Ran all eight offline examples and the report CSV (18 modelled, nine
  unresolved), both pilot snippets, and the
  [disposable update](review/editions.md#rehearse-a-failed-update).
  Matched both snapshots and the report twice without activation.
- Matched the proposal schema, discovery summary, national counts,
  coverage register, and pilot matrix. Replayed interpretation, windows,
  components, timed imports, and exports offline. The 31 December
  inventory matched all 11,664 residential details. In
  [2040](audit/market/prices.md#evening-exports-in-2040),
  setting the sale share to zero changed a $602.71 credit into a $157.35 cost
  at generation and at 00:00 UTC on 1 January.
- Checked 3,160 local Markdown links, including 1,242 heading links and
  114 historical line references. Checked Storybook IDs, scripts,
  and shell syntax. The prototype page,
  illustration, and scripts match `e4d50ff`. Reviewed the diff against
  the demo, contributor workflow, and archived household cases.

No browser suite, full private sweep, live collection, or distribution
review for this documentation assignment. No P13e work or publication.
Separate Playwright configuration edits appeared during verification.
They are outside this review. The browser instructions here were
checked against `0dfcf94`.

## Direct links

The bookmark fix tested against code from `146171b` skips the landing page while
[checking for plans](site/README.md#from-the-form-to-the-worker).
The [built bookmark test](test/site/home-link.spec.ts) holds the catalogue
request open to check the first screen. This covers rendering and worker
timing together. Fragment validation and supply rules are unchanged.
The private 2040 link with 10 kW and 40 kWh reached the comparison without
a visible entry frame at 390 and 1434 px. `check`, coverage (2,127 tests),
the Storybook build, and all 152 built site tests passed.
The [private walkthrough](audit/market/experience.md#local-review) passed
at both widths using a temporary copy with current catalogue wording and
5.42 kWh display precision. Historical files and price expectations stayed
unchanged.

## Regional demand

The [whole-day profiles](audit/market/whole-day.md) at `b05420f` replaced
the midday-only example for 2,910 reviewed supplies. The four home
journeys use the same demand across plans. The ACT, NSW, Queensland,
SA, Tasmania, and Victoria have seasonal estimates. Preserve the WA
and NT routines, unassigned examples, and fixed historical comparisons.
See the [price checks](audit/market/whole-day.md#check-a-new-selection)
for the original selection. The daily controls above supersede that
review's midday edit.

## Earlier results

Use the [evidence index](audit/README.md#choose-the-right-comparison)
to match the study to the household. The production readability review
through `c994f2a` predates the hourly profiles. See
`git show e2db821:PROGRESS.md` for equivalence and replays. The private
CLI had lower portable coverage. Malformed decimals could throw from
`safeParse`, and the historical worker suggested disputed Flow access.
Check the [findings](audit/findings.md) before relying on either path.

### Small tidy

The [repository review](audit/20261231-repository-review.md) at `99563b4`
identified two unused UI exports. The follow-up removed `limits` and
`describePeriod` and shared the 32 kWh example. The 5000 settings
screenshots matched at 390 and 1434 px.

### Private comparisons

The [original local selection](audit/national/private.md#private-acceptance)
through `99563b4` covered 44 revisions on 34 supplies. At least two annual
estimates were available on 27 supplies with solar and 22 without.
This predates the larger private inventory.

### Combined verification

At `ece7eb2`, all three streams passed together. The 2,076 Node tests,
116 built site cases, 482 Storybook cases plus setup, and 24 private
Node output comparisons passed. Release isolation excluded fixtures,
Storybook, and private inputs. Engine coverage was 99.57% of lines and
96.74% of branches.
[Separate site TypeScript coverage](audit/20261231-frontend-triage.md#verification-and-gaps)
was 90.31% and 88.66%, excluding Svelte and browser execution.

### Parallel checkpoints

All three streams are closed. To read the original briefs, run
`git show 3a3674f:STREAMS.md`.

#### Frontend

[All nine P12c corrections](ROADMAP.md#p12c-correct-the-frontend) passed
locally. Verified the four homes offline on desktop and emulated phone,
including keyboard, touch, focus, and 320 px reflow. Keep the
[remaining findings](audit/findings.md) separate from completed fixes.

#### Catalogue

The [31 December source check](audit/national/20261231-sources.md)
covered 76 endpoints. The catalogue stream fixed retained withdrawals,
contradictory VPP requirements, and unsupported import estimates.
The historical replays preserved the independent expectations.

#### Release readiness

`f4fee91` rejected key collisions and oversized editions before storage.
The [release checklist](review/release-readiness.md) records local evidence,
proposed hosted checks, unresolved rights, and owner questions.
Local verification grants no authority to publish.

## Next steps

> Complete [P13e.7](ROADMAP.md#p13e7-comparison-clarity-and-usability).
> Help a household find offers it can use and keep its shortlist.
> First replay 5024 and 2113 with 10 kW solar and 32 kWh usable.
> Reconcile circuit, access, and price in src/national/access.ts,
> site/ComparisonView.svelte, and audit/market/coverage.mjs. Use
> .enket/remaining/baseline.json, the 8dc38cc5 store and ledger,
> .enket/remaining/split/, .enket/market-jan01, .enket/owner-plans.json,
> and .enket/nation/confirmed.json. Preserve selectors and the preview.
>
> Separate Matches, Restricted, and Unpriced. Audit missing prices,
> group equivalent tariffs including ENGIE, and clarify coverage.
> Verify exclusions before opt-in local preferences. Record the
> visit-only exception before enabling storage. Finish How Enket works.
> Check all roadmap criteria, exact references, conditions, privacy,
> recovery, and all four homes offline on desktop and phone. Run
> [local checks](TESTING.md#running-the-checks) and private replays.
> Verify and commit each milestone locally. Stop at P13e.7 acceptance
> or documented blockers after independent work. No scheduled curves,
> P13e.8 work, activation, hosting, publication, or push.
